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
