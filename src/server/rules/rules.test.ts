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
  // asked by name, without the real equipment
  assert.equal(k("turn on the tourniquet timer"), "tourniquet:start");
  assert.equal(k("Turn off the tourniquet timer"), "tourniquet:stop");
  assert.equal(k("switch the tourniquet clock off"), "tourniquet:stop");
  assert.equal(k("start the anesthesia timer"), "anaesthesia:start");
  assert.equal(k("turn on anaesthesia timer"), "anaesthesia:start");
  assert.equal(k("stop the anaesthesia timer"), "anaesthesia:stop");
  assert.equal(k("turn off the anesthesia clock"), "anaesthesia:stop");
  assert.equal(k("start the incision timer"), "incision:start");
  assert.equal(k("stop the incision timer"), "incision:stop");
  assert.equal(k("tourniquet timer on"), "tourniquet:start");
  // questions never start or stop a clock
  assert.equal(k("is the tourniquet on?"), "none");
  assert.equal(k("is the tourniquet timer running"), "none");
  assert.equal(k("how long since anaesthesia started"), "none");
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

test("Tara tells notes from questions without a keyword", async () => {
  const { dictation } = await import("./dictation.ts");
  // told something: a note
  assert.equal(dictation("the patient's daughter is waiting outside"), "The patient's daughter is waiting outside");
  assert.equal(dictation("blood loss about 300 ml"), "Blood loss about 300 ml");
  assert.equal(dictation("family informed about the delay"), "Family informed about the delay");
  assert.equal(dictation("drain left in the right knee"), "Drain left in the right knee");
  // asked to record it, in other words, before or after
  assert.equal(dictation("jot down that the patient is anxious"), "The patient is anxious");
  assert.equal(dictation("log patella not resurfaced"), "Patella not resurfaced");
  assert.equal(dictation("for the record, the surgeon changed the femoral size"), "The surgeon changed the femoral size");
  assert.equal(dictation("small bleed from the lateral genicular artery, put that in the notes"), "Small bleed from the lateral genicular artery");
  assert.equal(dictation("the patient has a loose front tooth, keep that in mind"), "The patient has a loose front tooth");
  assert.equal(dictation("BP dropped to 90 over 60 at cementing, note that"), "BP dropped to 90 over 60 at cementing");
  // asked, requested, thanked or a timer: not a note
  for (const q of ["is the patient allergic to latex", "the patient is allergic to latex?", "tell me the blood group", "I need the blood group",
    "how long has the tourniquet been on", "thank you", "okay thanks Tara", "tourniquet on", "spinal going in", "patient allergies and blood group", "allergies"])
    assert.equal(dictation(q), undefined, q);
});

test("wake word: close pronunciations at the start, no false wake on everyday words", () => {
  for (const t of ["Dora, how long since incision", "Tera any allergies", "Tyra, note that the family was informed", "hey tadah what step are we on",
    "Tira, blood group", "Dhara what step", "okay Tarra any alerts", "Tadda, note this", "Thera, what step"])
    assert.equal(splitWake(t).woke, true, t);
  assert.equal(splitWake("Dora, how long since incision").question, "how long since incision");
  for (const t of ["Today the patient is stable", "the saw please", "Dear god that was close", "tidy the tray", "data looks fine", "tired already", "Door is open"])
    assert.equal(splitWake(t).woke, false, t);
});

test("medical accuracy: NSAID allergy covers the class, common theatre drugs are known, spinal matches the knee plan", () => {
  const nsaid = { ...ravi, allergies: [{ id: "AL-N", allergen: "Diclofenac", severity: "moderate", reaction: "Urticaria", notedAt: "2018-04-02" }] } as unknown as Patient;
  assert.equal(checkEvent(ctx({ patient: nsaid }), med("Ketorolac 30 mg IV")).find((h) => h.rule === "allergy")?.severity, "critical");
  assert.equal(checkEvent(ctx({ patient: nsaid }), med("Paracetamol 1 g IV")).find((h) => h.rule === "allergy"), undefined);
  for (const d of ["Metronidazole 500 mg IV", "Enoxaparin 40 mg SC", "Midazolam 2 mg IV", "Ropivacaine 150 mg"])
    assert.equal(checkEvent(ctx(), med(d)).find((h) => h.rule === "drug_unknown"), undefined, d);
  assert.match(checkEvent(ctx(), med("Cefazolin 2 g IV")).find((h) => h.rule === "allergy")!.detail, /side chain/);
  const spinal = med("Spinal anaesthesia", "09:00", { payload: { drug: "bupivacaine", dose: 15, unit: "mg", route: "intrathecal" } });
  assert.equal(checkEvent(ctx(), spinal).find((h) => h.rule === "plan_drug"), undefined);
});

import { QUESTIONS } from "../../lib/who.ts";
test("WHO checklist has all three phases with the WHO 2009 items", () => {
  assert.deepEqual(Object.keys(QUESTIONS), ["sign_in", "time_out", "sign_out"]);
  assert.ok(QUESTIONS.sign_in.some((q) => /pulse oximeter/i.test(q.text)) && QUESTIONS.sign_in.some((q) => /airway/i.test(q.text)) && QUESTIONS.sign_in.some((q) => /500 ml/.test(q.text)));
  assert.match(QUESTIONS.time_out.find((q) => q.id === "antibiotic")!.text, /within the last 60 minutes/);
  assert.ok(QUESTIONS.sign_out.some((q) => /instrument, swab and needle counts/i.test(q.text)));
});

test("instrument tray: checked against the standard set-up, so a tray already out of order at the count in is caught", () => {
  const slot = (i: number): [number, number] => [92 + (i - 1) * 92, 220];
  const slots = Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map((i) => [i, slot(i)])) as Record<number, [number, number]>;
  // the screenshot: tibial guide (6) in the saw's slot, saw (4) in the femoral guide's slot, femoral guide (5) in use
  const look = { ...slots, 4: slot(5), 6: slot(4) } as Record<number, [number, number]>;
  delete look[5];
  const visible = [1, 2, 3, 4, 6, 7, 8];
  const t = countIn("C1", visible, "t0", "Tray camera", look, slots);
  assert.deepEqual(misplaced(t), [4, 6]);                       // caught at once, though the count in saw it that way
  assert.deepEqual(t.items.find((i) => i.id === 5)?.home, slot(5)); // the one in use still knows its place
  const settled = observe(observe(t, visible, "t1", look, slots).tray, visible, "t2", look, slots).tray;
  assert.deepEqual(misplaced(settled), [4, 6]);
  const tidy = observe(observe(settled, visible, "t3", slots, slots).tray, visible, "t4", slots, slots).tray;
  assert.deepEqual(misplaced(tidy), []);                         // put back: nothing out of place
});
