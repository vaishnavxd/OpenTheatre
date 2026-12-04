import assert from "node:assert/strict";
import { test } from "node:test";
import { normaliseDrug } from "./drugs.ts";
import { checkCase, checkEvent } from "./index.ts";
import { computeReadiness } from "./readiness.ts";
import { at, ctx, implant, incision, med, ravi } from "./test-helpers.ts";
import type { Patient } from "@/types";

const rules = (hits: { rule: string }[]) => hits.map((h) => h.rule).sort();

test("1 cefazolin for a severe penicillin allergy: warning needing a reason, and not in the plan", () => {
  const hits = checkEvent(ctx(), med("Cefazolin 2 g IV"));
  const a = hits.find((h) => h.rule === "allergy")!;
  assert.equal(a.severity, "warning"); assert.equal(a.needsReason, true);
  assert.ok(rules(hits).includes("plan_drug"));
});
test("2 amoxicillin is critical", () => assert.equal(checkEvent(ctx(), med("Amoxicillin 1 g IV")).find((h) => h.rule === "allergy")!.severity, "critical"));
test("3 vancomycin 1 g IV (78 kg) raises nothing", () => assert.deepEqual(checkEvent(ctx(), med("Vancomycin 1 g IV")), []));
test("4 vancomycin 3 g is critical dose", () => assert.equal(checkEvent(ctx(), med("Vancomycin 3 g IV")).find((h) => h.rule === "dose_range")!.severity, "critical"));
test("5 no weight on record: info", () => {
  const noWeight = { ...ravi, weightKg: undefined } as Patient;
  assert.equal(checkEvent(ctx({ patient: noWeight }), med("Vancomycin 1 g IV")).find((h) => h.rule === "dose_range")!.severity, "info");
});
test("6 speech slip normalises", () => assert.equal(normaliseDrug("giving vancomyacin now")?.name, "vancomycin"));
test("7 aspirin for an aspirin allergy is critical", () => {
  const p = { ...ravi, allergies: [{ id: "A", allergen: "Aspirin", severity: "moderate", reaction: "Bronchospasm", notedAt: "2001-01-01" }] } as Patient;
  assert.equal(checkEvent(ctx({ patient: p, plan: undefined }), med("Aspirin 300 mg PO")).find((h) => h.rule === "allergy")!.severity, "critical");
});
test("8 unknown medicine", () => assert.ok(rules(checkEvent(ctx(), med("Wonderdrug 5 mg IV", "09:00", { payload: { drug: "wonderdrug" } }))).includes("drug_unknown")));
test("9 femoral size 6 vs plan 5", () => {
  const h = checkEvent(ctx(), implant("Femoral component size 6 opened")).find((x) => x.rule === "plan_implant")!;
  assert.equal(h.needsReason, true); assert.match(h.title, /6/); assert.match(h.title, /5/);
});
test("10 femoral size 5 raises nothing", () => assert.deepEqual(checkEvent(ctx(), implant("Femoral component Size 5")), []));
test("11 unplanned patellar component", () => assert.match(checkEvent(ctx(), implant("Patella size 3"))[0].title, /not planned/));
test("12 reminder at time out when no antibiotic given", () => {
  const hits = checkCase(ctx({ stepIndex: 2 }));
  assert.equal(hits[0].rule, "antibiotic_timing"); assert.equal(hits[0].severity, "warning");
});
test("13 vancomycin 75 min before incision is inside the window", () =>
  assert.deepEqual(checkCase(ctx({ events: [med("Vancomycin 1 g IV", "08:45"), incision("10:00")], now: "10:05" })).filter((h) => h.rule === "antibiotic_timing"), []));
test("14 vancomycin 20 min before incision is outside the window", () => {
  const h = checkCase(ctx({ events: [med("Vancomycin 1 g IV", "09:40"), incision("10:00")], now: "10:05" })).find((x) => x.rule === "antibiotic_timing")!;
  assert.equal(h.severity, "warning"); assert.match(h.title, /20 min/);
});
test("15 incision with no antibiotic is critical", () =>
  assert.equal(checkCase(ctx({ events: [incision("10:00")], now: "10:05" })).find((x) => x.rule === "antibiotic_timing")!.severity, "critical"));
test("16 cefazolin redose due after 3 h 45 min", () => {
  const hits = checkCase(ctx({ events: [med("Cefazolin 2 g IV", "09:00")], now: "12:50", plan: undefined }));
  assert.ok(rules(hits).includes("antibiotic_redose"));
});
const timer = (from: string) => [{ id: 7, caseId: "CASE-RK01", kind: "tourniquet" as const, startedAt: at(from).toISOString() }];
test("17 tourniquet 59 min: nothing", () => assert.deepEqual(checkCase(ctx({ timers: timer("09:00"), now: "09:59" })), []));
test("18 tourniquet 61 min: one warning", () => {
  const hits = checkCase(ctx({ timers: timer("09:00"), now: "10:01" }));
  assert.equal(hits.length, 1); assert.match(hits[0].dedupeKey, /:60$/);
});
test("19 tourniquet 125 min: three hits, the last critical", () => {
  const hits = checkCase(ctx({ timers: timer("09:00"), now: "11:05" }));
  assert.equal(hits.length, 3); assert.equal(hits[2].severity, "critical");
});
test("20 same input gives the same keys", () => {
  const e = med("Cefazolin 2 g IV");
  assert.deepEqual(checkEvent(ctx(), e).map((h) => h.dedupeKey), checkEvent(ctx(), e).map((h) => h.dedupeKey));
});
const item = (completed: boolean) => ({ id: "consent", label: "Consent documented", completed, required: true });
test("21 readiness: consent unticked is blocked", () => {
  const r = computeReadiness({ checklist: [item(false)] }, []);
  assert.equal(r.state, "blocked"); assert.equal(r.reasons[0], "Consent documented: not done");
});
test("22 readiness: open critical alert blocks", () => {
  const r = computeReadiness({ checklist: [item(true)] }, [{ status: "open", severity: "critical", rule: "allergy", title: "Penicillin allergy" } as never]);
  assert.deepEqual(r, { state: "blocked", reasons: ["Penicillin allergy"] });
});
test("23 readiness: warnings alone are ready", () =>
  assert.equal(computeReadiness({ checklist: [item(true)] }, [{ status: "open", severity: "warning", rule: "plan_drug", title: "x" } as never]).state, "ready"));

import { allowedFacts, checkNote } from "./note-check.ts";
const REC = "[event:EV-1] 09:12 device: Tourniquet on, 250 mmHg\n[event:EV-2] 08:05 medication: Vancomycin 1 g IV\n[event:EV-3] 09:55 implant: Femoral component size 6 (lot 2291-B)\n[timer:tourniquet] tourniquet timer started 09:12, stopped 11:05 after 113 min";
test("note check: a wrong time is flagged", () => {
  const f = checkNote([{ id: "s9", content: "Tourniquet inflated at 09:14." }], allowedFacts(REC));
  assert.equal(f.length, 1); assert.equal(f[0].text, "09:14");
});
test("note check: 1000 mg equals 1 g", () => assert.deepEqual(checkNote([{ id: "s8", content: "Vancomycin 1000 mg IV at 08:05." }], allowedFacts(REC)), []));
test("note check: sizes, lots, pressure and durations that are in the record pass", () =>
  assert.deepEqual(checkNote([{ id: "s7", content: "Femoral size 6, lot 2291-B. Tourniquet 250 mmHg for 113 min." }], allowedFacts(REC)), []));
test("note check: an invented dose and size are flagged", () => {
  const f = checkNote([{ id: "s8", content: "Cefazolin 2 g given. Femoral size 5 implanted." }], allowedFacts(REC));
  assert.deepEqual(f.map((x) => x.text).sort(), ["2 g", "size 5"]);
});

import { splitWake } from "../../lib/wake.ts";
test("wake word: Tara and close mishearings, question after it", () => {
  assert.deepEqual(splitWake("Tara, how long has the tourniquet been on"), { woke: true, question: "how long has the tourniquet been on" });
  assert.deepEqual(splitWake("okay terra any allergies?"), { woke: true, question: "any allergies?" });
  assert.deepEqual(splitWake("Tara"), { woke: true, question: "" });
  assert.deepEqual(splitWake("Sitara is he allergic"), { woke: true, question: "is he allergic" });
  assert.equal(splitWake("start the tourniquet").woke, false);
  assert.equal(splitWake("the guitar is loud").woke, false);
});

import { countIn, countOut, observe } from "./instruments.ts";
test("instrument tray: count in, taken after 2 missed looks, out-of-order first use, count out finds missing", () => {
  const t = countIn("C1", [1, 2, 3, 4, 5, 6], "t0", "Nurse");
  assert.equal(t.items.length, 8); // the whole set: 7 and 8 were in use at the count in, still tracked
  assert.deepEqual(t.items.filter((i) => !i.onTray).map((i) => i.id), [7, 8]);
  let r = observe(t, [2, 3, 4, 5, 6], "t1"); // scalpel gone once: not yet taken
  assert.equal(r.taken.length, 0);
  r = observe(r.tray, [2, 3, 4, 5, 6], "t2");
  assert.deepEqual(r.taken.map((i) => i.id), [1]);
  assert.equal(r.outOfOrder, undefined);
  r = observe(r.tray, [1, 2, 3, 4, 5], "t3"); // scalpel back, tibial guide (6) gone
  assert.deepEqual(r.returned.map((i) => i.id), [1]);
  r = observe(r.tray, [1, 2, 3, 4, 5], "t4");
  assert.deepEqual(r.outOfOrder?.skipped.map((i) => i.id), [2, 3, 4, 5]);
  assert.deepEqual(r.tray.order.map((o) => o.id), [1, 6]);
  r = observe(r.tray, [1, 2, 3, 4, 5, 7], "t5"); // one that was in use at the count in comes back
  assert.deepEqual(r.returned.map((i) => i.id), [7]);
  const out = countOut(r.tray, [1, 2, 3, 4, 5, 7], "t6", "Nurse");
  assert.deepEqual(out.missing, [6, 8]);
  assert.deepEqual(countOut(r.tray, [1, 2, 3, 4, 5, 6, 7, 8], "t7", "Nurse").missing, []);
});

import { usage } from "./instruments.ts";
test("instrument tray: the saved history gives times used and minutes away", () => {
  let t = countIn("C1", [1, 2], "2026-11-22T08:00:00.000Z", "Nurse");
  const look = (v: number[], at: string) => { t = observe(t, v, at).tray; };
  look([2], "2026-11-22T08:01:00.000Z"); look([2], "2026-11-22T08:02:00.000Z"); // scalpel taken at 08:02
  look([1, 2], "2026-11-22T08:05:00.000Z");                                     // back at 08:05
  look([2], "2026-11-22T08:10:00.000Z"); look([2], "2026-11-22T08:11:00.000Z"); // taken again 08:11, still out
  const u = usage(t, 1, new Date("2026-11-22T08:15:00.000Z"));
  assert.equal(u.times, 2);
  assert.equal(u.minutes, 3 + 4);
  assert.equal(u.uses[1][1], undefined);
  assert.equal(usage(t, 2, new Date()).times, 0);
});

import { misplaced } from "./instruments.ts";
test("instrument tray: arrangement at the count out is compared with the count in", () => {
  const t = countIn("C1", [1, 2, 3], "t0", "Nurse", { 1: [100, 200], 2: [200, 200], 3: [300, 200] });
  // scalpel and forceps swapped places, retractor nudged a little (within tolerance)
  const out = countOut(t, [1, 2, 3], "t1", "Nurse", { 1: [200, 200], 2: [100, 200], 3: [310, 205] });
  assert.deepEqual(out.missing, [4, 5, 6, 7, 8]); // the rest of the set was never put on this tray
  assert.deepEqual(out.misplaced, [1, 2]);
  const tidy = countOut(t, [1, 2, 3], "t2", "Nurse", { 1: [102, 199], 2: [200, 201], 3: [300, 200] });
  assert.deepEqual(tidy.misplaced, []);
  // live: a look during surgery updates where each one is
  const look = { 1: [400, 300], 2: [200, 200], 3: [300, 200] } as Record<number, [number, number]>;
  const live = observe(observe(t, [1, 2, 3], "t3", look).tray, [1, 2, 3], "t4", look).tray; // two looks: it has settled there
  assert.deepEqual(misplaced(live), [1]);
});

test("instrument tray: an instrument being carried is not called out of place until it settles", () => {
  let t = countIn("C1", [1], "t0", "Nurse", { 1: [100, 200] });
  t = observe(t, [1], "t1", { 1: [180, 260] }).tray; // moving
  assert.deepEqual(misplaced(t), []);
  t = observe(t, [1], "t2", { 1: [182, 261] }).tray; // settled away from home
  assert.deepEqual(misplaced(t), [1]);
});

test("note check: the words 'Lot numbers' are not a lot number, LOT-4471 is", () => {
  const facts = allowedFacts("Femoral component size 5 opened, lot LOT-4471");
  assert.equal(checkNote([{ id: "s7", content: "Lot numbers: see implant stickers." }], facts).length, 0);
  assert.equal(checkNote([{ id: "s7", content: "Femoral lot LOT-9999." }], facts).length, 1);
});

test("timer phrases start and stop timers without the AI", async () => {
  const { timerFrom } = await import("./timers.ts");
  const k = (s: string) => { const t = timerFrom(s)?.timer; return t ? `${t.kind}:${t.action}` : "none"; };
  assert.equal(k("Tourniquet on, two fifty"), "tourniquet:start");
  assert.equal(k("Tourniquet is off"), "tourniquet:stop");
  assert.equal(k("Releasing the tourniquet now"), "tourniquet:stop");
  assert.equal(k("Spinal going in"), "anaesthesia:start");
  assert.equal(k("Anaesthesia started"), "anaesthesia:start");
  assert.equal(k("Anesthesia is over"), "anaesthesia:stop");
  assert.equal(k("Knife to skin"), "incision:start");
  assert.equal(k("Can I have the saw"), "none");
  assert.equal(k("Anaesthesia only plan reviewed"), "none");
});

test("Tara, note ...: dictations are told apart from questions", async () => {
  const { dictation } = await import("./dictation.ts");
  assert.equal(dictation("note that the patient has a loose front tooth"), "The patient has a loose front tooth");
  assert.equal(dictation("Note this, blood loss about 300 ml."), "Blood loss about 300 ml");
  assert.equal(dictation("please make a note: patella not resurfaced"), "Patella not resurfaced");
  assert.equal(dictation("write this down drain left in"), "Drain left in");
  assert.equal(dictation("remember the family wants a call after surgery"), "The family wants a call after surgery");
  assert.equal(dictation("note this"), "");
  assert.equal(dictation("um, add note for current time that blood loss is 300 ml"), "Blood loss is 300 ml");
  assert.equal(dictation("okay so add a note for the patient: allergic rash on the left arm"), "Allergic rash on the left arm");
  assert.equal(dictation("Uh, put a note in the record that the family was informed"), "The family was informed");
  assert.equal(dictation("um what is the blood group"), undefined);
  const { unprofessional } = await import("./dictation.ts");
  assert.equal(unprofessional("this patient is fucking stupid"), true);
  assert.equal(unprofessional("Blood loss is 300 ml"), false);
  assert.equal(dictation("what notes do we have"), undefined);
  assert.equal(dictation("notable bleeding?"), undefined);
  assert.equal(dictation("was the antibiotic given"), undefined);
});
