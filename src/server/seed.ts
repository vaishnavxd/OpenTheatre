import "server-only";
import type { DatabaseSync } from "node:sqlite";
import { at, seedCases, seedEvents, seedNotes, seedNotifications, seedPatients, seedRooms } from "@/lib/mock-data";
import { freshClock } from "./clock";
import { KNEE_TEMPLATE, planStrings } from "./rules/templates";
import type { CasePlan, SurgicalCase } from "@/types";
import { QUESTIONS } from "@/lib/who";

// The case in OR-3: started at 08:30, nothing done yet (demo clock 08:30).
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
  tourniquetLimitMin: 120,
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
  const cases: SurgicalCase[] = seedCases.map((c) =>
    c.id === "CASE-RK01" ? { ...c, plan: KNEE_TEMPLATE, ...planStrings(KNEE_TEMPLATE), stepIndex: 0 }
    : c.id === "CASE-2401" ? { ...c, plan: ONGOING_PLAN, ...planStrings(ONGOING_PLAN), stepIndex: 0 }
    : c.id === "CASE-2402" ? { ...c, stepIndex: c.planSteps!.indexOf("Gallbladder dissection") }
    : { ...c, stepIndex: 0 },
  );
  put("cases", cases);
  put("events", seedEvents.filter((e) => e.caseId !== "CASE-RK01"), (e: { caseId: string }) => ({ case_id: e.caseId }));
  // OR-1 is mid-operation: its clocks and time out were running before the demo starts
  const timer = d.prepare("INSERT INTO timers (case_id,kind,started_at) VALUES ('CASE-2402',?,?)");
  timer.run("anaesthesia", at(0, "07:48")); timer.run("incision", at(0, "08:01"));
  const answers = Object.fromEntries(QUESTIONS.time_out.map((q) => [q.id, { value: true, by: "Nurse Deepak Yadav", at: at(0, "07:56") }]));
  d.prepare("INSERT INTO checklists (case_id,kind,data) VALUES ('CASE-2402','time_out',?)").run(JSON.stringify({ caseId: "CASE-2402", kind: "time_out", answers, completedBy: "Nurse Deepak Yadav", completedAt: at(0, "07:56") }));
  put("notes", seedNotes, (n: { caseId: string }) => ({ case_id: n.caseId }));
  put("notifications", seedNotifications);
  d.prepare("INSERT INTO meta (key,value) VALUES ('rev','1'), ('clock', ?)").run(JSON.stringify(freshClock()));
}
