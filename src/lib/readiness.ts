import type { Readiness, SurgicalCase } from "@/types";

/** The server computes readiness (checklist and open critical alerts). The fallback only covers a case that arrived without it. */
export function caseReadiness(c: SurgicalCase): Readiness {
  if (c.readiness) return c.readiness;
  const reasons = c.checklist.filter((i) => i.required && !i.completed).map((i) => `${i.label}: not done`);
  return { state: reasons.length ? "blocked" : "ready", reasons };
}
