import type { SurgicalEvent } from "@/types";
import { convert, normaliseDrug } from "./drugs.ts";
import { implantOf, medicineOf, normaliseSize } from "./parse.ts";
import type { RuleContext, RuleHit } from "./types.ts";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function planDrugRule(ctx: RuleContext, ev: SurgicalEvent): RuleHit[] {
  const plan = ctx.surgicalCase.plan;
  const med = medicineOf(ev);
  if (!plan || !med?.drug) return [];
  const key = `plan_drug:${ev.id}:r${ev.revision ?? 1}`;
  const planned = plan.medicines.find((m) => normaliseDrug(m.name)?.name === med.drug!.name);
  const mk = (title: string, detail: string): RuleHit[] =>
    [{ rule: "plan_drug", severity: "warning", needsReason: true, title, detail, eventId: ev.id, dedupeKey: key }];
  if (!planned) return mk(`${cap(med.drug.name)} is not in the plan`, "This medicine was not planned for this case. Confirm with the surgeon or anaesthetist.");
  if (med.dose !== undefined && med.unit) {
    const given = convert(med.dose, med.unit, planned.unit);
    if (!Number.isNaN(given) && Math.abs(given - planned.dose) > 1e-9)
      return mk(`${cap(planned.name)} ${med.dose} ${med.unit}; plan says ${planned.dose} ${planned.unit}`, "The dose differs from the plan.");
  }
  if (med.route && med.route !== planned.route) return mk(`${cap(planned.name)} by ${med.route}; plan says ${planned.route}`, "The route differs from the plan.");
  return [];
}

export function planImplantRule(ctx: RuleContext, ev: SurgicalEvent): RuleHit[] {
  const plan = ctx.surgicalCase.plan;
  const imp = implantOf(ev);
  if (!plan || !imp?.component) return [];
  const key = `plan_implant:${ev.id}:r${ev.revision ?? 1}`;
  const planned = plan.implants.find((i) => i.component === imp.component);
  const mk = (title: string, detail: string): RuleHit[] =>
    [{ rule: "plan_implant", severity: "warning", needsReason: true, title, detail, eventId: ev.id, dedupeKey: key }];
  if (!planned) return mk(`${cap(imp.component)} component was not planned`, "This implant is not in the plan for this case.");
  if (imp.size && normaliseSize(planned.size) !== imp.size)
    return mk(`${cap(imp.component)} size ${imp.size.replace(" mm", " mm")} opened; plan says size ${planned.size}`, "Confirm the size with the surgeon. The reason is kept in the record.");
  return [];
}

/** An implant label whose expiry date has passed. */
export function implantExpiryRule(ctx: RuleContext, ev: SurgicalEvent): RuleHit[] {
  const exp = ev.payload?.expiry;
  if (!exp || new Date(exp).getTime() >= new Date(ctx.now.toDateString()).getTime()) return [];
  return [{ rule: "implant_expiry", severity: "critical", needsReason: true, eventId: ev.id, dedupeKey: `implant_expiry:${ev.id}:r${ev.revision ?? 1}`,
    title: `Implant expired on ${exp}`, detail: "Do not implant an expired device. Check the box and ask the circulating nurse for another." }];
}
