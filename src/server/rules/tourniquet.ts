import type { RuleContext, RuleHit } from "./types.ts";

/** Alerts at the limit (60 min by default), +30 min, and +60 min (critical) while the tourniquet is on. */
export function tourniquetRule(ctx: RuleContext): RuleHit[] {
  const limit = ctx.surgicalCase.plan?.tourniquetLimitMin ?? 60;
  const hits: RuleHit[] = [];
  for (const t of ctx.timers) {
    if (t.kind !== "tourniquet" || t.stoppedAt) continue;
    const mins = (ctx.now.getTime() - new Date(t.startedAt).getTime()) / 60_000;
    for (const [extra, severity, tail] of [[0, "warning", ""], [30, "warning", ""], [60, "critical", ": consider release"]] as const) {
      const at = limit + extra;
      if (mins >= at) hits.push({ rule: "tourniquet_time", severity, needsReason: false, dedupeKey: `tourniquet_time:${t.id}:${at}`,
        title: `Tourniquet on for ${at} min${tail}`, detail: `Started ${new Date(t.startedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}${ctx.surgicalCase.plan?.tourniquetPressure ? ` at ${ctx.surgicalCase.plan.tourniquetPressure} mmHg` : ""}.` });
    }
  }
  return hits;
}
