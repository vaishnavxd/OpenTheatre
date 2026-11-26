import "server-only";
import type { DatabaseSync } from "node:sqlite";
import { seedCases, seedEvents, seedNotes, seedNotifications, seedPatients, seedRooms } from "@/lib/mock-data";
import { freshClock } from "./clock";
import { KNEE_TEMPLATE, planStrings } from "./rules/templates";
import type { SurgicalCase } from "@/types";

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
    c.id === "CASE-RK01" ? { ...c, plan: KNEE_TEMPLATE, ...planStrings(KNEE_TEMPLATE), stepIndex: 0 } : { ...c, stepIndex: 0 },
  );
  put("cases", cases);
  put("events", seedEvents.filter((e) => e.caseId !== "CASE-RK01"), (e: { caseId: string }) => ({ case_id: e.caseId }));
  put("notes", seedNotes, (n: { caseId: string }) => ({ case_id: n.caseId }));
  put("notifications", seedNotifications);
  d.prepare("INSERT INTO meta (key,value) VALUES ('rev','1'), ('clock', ?)").run(JSON.stringify(freshClock()));
}
