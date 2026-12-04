import "server-only";
import type { DatabaseSync } from "node:sqlite";
import { at, seedCases, seedEvents, seedNotes, seedNotifications, seedPatients, seedRooms } from "@/lib/mock-data";
import { freshClock } from "./clock";
import { KNEE_TEMPLATE, planStrings } from "./rules/templates";
import type { CasePlan, SurgicalCase, TimerKind } from "@/types";
import { QUESTIONS } from "@/lib/who";

// The knee replacement in OR-3 (penicillin allergy, so clindamycin).
const ONGOING_PLAN: CasePlan = {
  steps: KNEE_TEMPLATE.steps,
  medicines: [
    { name: "clindamycin", dose: 900, unit: "mg", route: "IV", timing: "pre_incision", note: "Penicillin allergy" },
    { name: "tranexamic acid", dose: 1, unit: "g", route: "IV", timing: "intra_op" },
    { name: "fentanyl", dose: 100, unit: "mcg", route: "IV", timing: "intra_op" },
    { name: "morphine", dose: 5, unit: "mg", route: "IV", timing: "post_op" },
  ],
  implants: [
    { component: "femoral", size: "4", manufacturer: "Demo Ortho", ref: "DO-FEM-4R" },
    { component: "tibial", size: "3", manufacturer: "Demo Ortho", ref: "DO-TIB-3" },
    { component: "insert", size: "10 mm", manufacturer: "Demo Ortho" },
    { component: "patella", size: "2", manufacturer: "Demo Ortho" },
  ],
  instruments: ["Oscillating saw", "Rasp motor", "Femoral cutting guide", "Tibial cutting guide", "Trial components, sizes 2–5", "Cement mixing system", "Tourniquet, 250 mmHg"],
  tourniquetPressure: 250,
  tourniquetLimitMin: 60, // alerts at 60 and 90 min, critical at 120 (release)
};

// Where each running operation is at the demo's start (08:30): current step, clocks [kind, from, to?], WHO sign in and time out.
const LIVE: Record<string, { step: string; timers: [TimerKind, string, string?][]; signIn: string; timeOut: [string, string] }> = {
  "CASE-2402": { step: "Closure and counts", timers: [["anaesthesia", "07:07"], ["incision", "07:18", "08:24"]], signIn: "07:06", timeOut: ["07:14", "Nurse Deepak Yadav"] },
  "CASE-2403": { step: "Mesoappendix division", timers: [["anaesthesia", "07:52"], ["incision", "08:02"]], signIn: "07:51", timeOut: ["07:58", "Nurse Thomas George"] },
  "CASE-2401": { step: "Bone cuts", timers: [["anaesthesia", "08:02"], ["tourniquet", "08:10"], ["incision", "08:13"]], signIn: "08:01", timeOut: ["08:07", "Nurse Suresh Reddy"] },
};

/** Fills an empty database with the synthetic demo data. The lists are inserted in reverse so "newest first" reads back in the original order. */
export function seed(d: DatabaseSync) {
  const put = (table: string, rows: { id: string }[], extra?: (r: never) => Record<string, string>) => {
    for (const r of [...rows].reverse()) {
      const x = extra ? extra(r as never) : {};
      const cols = ["id", ...Object.keys(x), "data"];
      d.prepare(`INSERT INTO ${table} (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`).run(r.id, ...Object.values(x), JSON.stringify(r));
    }
  };
  put("patients", seedPatients);
  put("rooms", seedRooms.slice().reverse()); // rooms keep their natural order
  const cases: SurgicalCase[] = seedCases.map((c) => {
    const plan = c.id === "CASE-RK01" ? KNEE_TEMPLATE : c.id === "CASE-2401" ? ONGOING_PLAN : undefined;
    const steps = plan?.steps ?? c.planSteps ?? [];
    return { ...c, ...(plan ? { plan, ...planStrings(plan) } : {}), stepIndex: Math.max(0, steps.indexOf(LIVE[c.id]?.step ?? "")) };
  });
  put("cases", cases);
  put("events", seedEvents, (e: { caseId: string }) => ({ case_id: e.caseId }));
  // the running operations: their clocks and time out were going before the demo starts
  const timer = d.prepare("INSERT INTO timers (case_id,kind,started_at,stopped_at) VALUES (?,?,?,?)");
  const check = d.prepare("INSERT INTO checklists (case_id,kind,data) VALUES (?,?,?)");
  for (const [caseId, live] of Object.entries(LIVE)) {
    for (const [kind, from, to] of live.timers) timer.run(caseId, kind, at(0, from), to ? at(0, to) : null);
    const [t, by] = live.timeOut;
    for (const [kind, time] of [["sign_in", live.signIn], ["time_out", t]] as const) {
      const answers = Object.fromEntries(QUESTIONS[kind].map((q) => [q.id, { value: true, by, at: at(0, time) }]));
      check.run(caseId, kind, JSON.stringify({ caseId, kind, answers, completedBy: by, completedAt: at(0, time) }));
    }
  }
  put("notes", seedNotes, (n: { caseId: string }) => ({ case_id: n.caseId }));
  put("notifications", seedNotifications);
  d.prepare("INSERT INTO meta (key,value) VALUES ('rev','1'), ('clock', ?)").run(JSON.stringify(freshClock()));
}
