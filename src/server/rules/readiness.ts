import type { Alert, Readiness, SurgicalCase } from "@/types";

/** Ready when every required checklist item is done and no critical alert is open. Pure. */
export function computeReadiness(c: Pick<SurgicalCase, "checklist">, alerts: Alert[]): Readiness {
  const reasons = c.checklist.filter((i) => i.required && !i.completed).map((i) => `${i.label}: not done`);
  for (const a of alerts) {
    if (a.status === "open" && (a.severity === "critical" || a.rule === "readiness")) reasons.push(a.title);
  }
  return { state: reasons.length ? "blocked" : "ready", reasons };
}
