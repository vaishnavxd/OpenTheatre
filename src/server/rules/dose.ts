import type { SurgicalEvent } from "@/types";
import { convert } from "./drugs.ts";
import { medicineOf } from "./parse.ts";
import type { RuleContext, RuleHit } from "./types.ts";

export function drugKnownRule(_ctx: RuleContext, ev: SurgicalEvent): RuleHit[] {
  if (ev.category !== "medication" && !ev.payload?.drug) return [];
  const med = medicineOf(ev);
  if (!med || med.drug) return [];
  return [{ rule: "drug_unknown", severity: "warning", needsReason: false, eventId: ev.id, dedupeKey: `drug_unknown:${ev.id}:r${ev.revision ?? 1}`,
    title: `Unknown medicine "${med.name.slice(0, 40)}": check the name`, detail: "The name is not in the drug list, so no dose or allergy check could run." }];
}

export function doseRangeRule(ctx: RuleContext, ev: SurgicalEvent): RuleHit[] {
  const med = medicineOf(ev);
  if (!med?.drug) return [];
  const key = `dose_range:${ev.id}:r${ev.revision ?? 1}`;
  const hit = (severity: RuleHit["severity"], needsReason: boolean, title: string, detail: string): RuleHit[] =>
    [{ rule: "dose_range", severity, needsReason, title, detail, eventId: ev.id, dedupeKey: key }];
  if (med.dose === undefined || !med.unit) return [];
  const { typical, hardMax } = med.drug;
  const dose = convert(med.dose, med.unit, typical.unit);
  if (Number.isNaN(dose)) return hit("warning", false, `${med.drug.name}: unit "${med.unit}" can't be checked`, "Use mg, g or mcg so the dose can be checked.");
  const max = convert(hardMax.value, hardMax.unit, typical.unit);
  let lo = typical.min, hi = typical.max;
  if (typical.perKg) {
    const w = ctx.patient.weightKg;
    if (!w) return hit("info", false, `${med.drug.name}: no weight on record`, "Weight-based dose could not be checked.");
    lo = typical.min * w * 0.8; hi = typical.max * w * 1.2;
  }
  if (dose > max) return hit("critical", true, `${med.drug.name} ${med.dose} ${med.unit} is above the maximum single dose`, `Maximum single dose in the drug list is ${hardMax.value} ${hardMax.unit}.`);
  if (dose < lo - 1e-9 || dose > hi + 1e-9) return hit("warning", true, `${med.drug.name} ${med.dose} ${med.unit} is outside the usual range`, `Usual range ${Math.round(lo)}–${Math.round(hi)} ${typical.unit}${typical.perKg ? ` for ${ctx.patient.weightKg} kg` : ""}.`);
  return [];
}
