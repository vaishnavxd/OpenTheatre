import type { SurgicalEvent } from "@/types";
import { normaliseDrug } from "./drugs.ts";
import { medicineOf } from "./parse.ts";
import type { RuleContext, RuleHit } from "./types.ts";

const MIN = 60_000;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const hhmm = (d: Date) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

/** When the incision happened: a confirmed "Incision" milestone, or the incision timer. */
export function incisionAt(ctx: RuleContext): Date | undefined {
  const ev = ctx.events.find((e) => e.payload?.step?.toLowerCase() === "incision" || e.payload?.timer?.kind === "incision");
  if (ev) return new Date(ev.timestamp);
  const t = ctx.timers.find((x) => x.kind === "incision");
  return t ? new Date(t.startedAt) : undefined;
}

const dosesOf = (ctx: RuleContext, drug: string) =>
  ctx.events.filter((e) => medicineOf(e)?.drug?.name === drug).map((e) => new Date(e.timestamp));

/** Prophylactic antibiotic: reminder before incision, check of the window after it. */
export function antibioticTimingRule(ctx: RuleContext): RuleHit[] {
  const c = ctx.surgicalCase;
  if (!c.plan || c.status !== "in_progress") return [];
  const hits: RuleHit[] = [];
  const inc = incisionAt(ctx);
  const steps = c.plan.steps;
  const timeOutAt = steps.findIndex((s) => /time out/i.test(s));
  for (const m of c.plan.medicines.filter((x) => x.timing === "pre_incision")) {
    const drug = normaliseDrug(m.name);
    if (!drug?.prophylaxis) continue;
    const [lo, hi] = drug.prophylaxis.windowMin;
    const key = (k: string) => `antibiotic_timing:${c.id}:${drug.name}:${k}`;
    const doses = dosesOf(ctx, drug.name);
    if (!inc) {
      if (!doses.length && (c.stepIndex ?? 0) >= Math.max(timeOutAt, 0))
        hits.push({ rule: "antibiotic_timing", severity: "warning", needsReason: false, dedupeKey: key("reminder"),
          title: lo === 0 ? `${cap(drug.name)} not given yet: due within ${hi} min before incision` : `${cap(drug.name)} not given yet: due ${lo}–${hi} min before incision`,
          detail: `Planned prophylaxis is ${m.dose} ${m.unit} ${m.route}.` });
      continue;
    }
    const before = doses.filter((d) => d.getTime() <= inc.getTime());
    if (!before.length) {
      hits.push({ rule: "antibiotic_timing", severity: "critical", needsReason: true, dedupeKey: key("missing"),
        title: "Incision without prophylactic antibiotic", detail: `No confirmed ${drug.name} dose before the incision at ${hhmm(inc)}.` });
      continue;
    }
    const last = before[before.length - 1];
    const mins = Math.round((inc.getTime() - last.getTime()) / MIN);
    if (mins < lo || mins > hi)
      hits.push({ rule: "antibiotic_timing", severity: "warning", needsReason: true, dedupeKey: key("window"),
        title: `${cap(drug.name)} given ${mins} min before incision; window is ${lo}–${hi} min`, detail: `Dose at ${hhmm(last)}, incision at ${hhmm(inc)}.` });
  }
  return hits;
}

/** Keys of reminder alerts that no longer apply (the dose has been given or the incision is done). */
export function staleAlertKeys(ctx: RuleContext): string[] {
  const c = ctx.surgicalCase;
  if (!c.plan) return [];
  const inc = incisionAt(ctx);
  const out: string[] = [];
  for (const m of c.plan.medicines.filter((x) => x.timing === "pre_incision")) {
    const drug = normaliseDrug(m.name);
    if (drug && (inc || dosesOf(ctx, drug.name).length)) out.push(`antibiotic_timing:${c.id}:${drug.name}:reminder`);
  }
  return out;
}

/** Redose reminder for prophylactic antibiotics with a redose interval, while the case runs. */
export function antibioticRedoseRule(ctx: RuleContext): RuleHit[] {
  if (ctx.surgicalCase.status !== "in_progress") return [];
  const hits: RuleHit[] = [];
  const meds = ctx.events.map((e) => ({ e, m: medicineOf(e) })).filter((x) => x.m?.drug?.prophylaxis?.redoseMin);
  for (const { e, m } of meds) {
    const interval = m!.drug!.prophylaxis!.redoseMin!;
    const at = new Date(e.timestamp);
    const later = meds.some((o) => o.m!.drug!.name === m!.drug!.name && new Date(o.e.timestamp) > at);
    if (later) continue;
    if ((ctx.now.getTime() - at.getTime()) / MIN >= interval - 15) {
      const due = new Date(at.getTime() + interval * MIN);
      hits.push({ rule: "antibiotic_redose", severity: "warning", needsReason: false, eventId: e.id, dedupeKey: `antibiotic_redose:${e.id}`,
        title: `${cap(m!.drug!.name)} redose due at ${hhmm(due)}`, detail: `Last dose at ${hhmm(at)}; redose interval ${interval / 60} h.` });
    }
  }
  return hits;
}
export type { SurgicalEvent };
