import type { SurgicalEvent } from "@/types";
import { allergyRule } from "./allergy.ts";
import { antibioticRedoseRule, antibioticTimingRule, staleAlertKeys } from "./antibiotic.ts";
import { doseRangeRule, drugKnownRule } from "./dose.ts";
import { implantExpiryRule, planDrugRule, planImplantRule } from "./plan.ts";
import { tourniquetRule } from "./tourniquet.ts";
import type { RuleContext, RuleHit } from "./types.ts";

export type { RuleContext, RuleHit } from "./types.ts";
export { staleAlertKeys };

/** Run on a candidate event BEFORE it is saved (add, or edit). Pure. */
export function checkEvent(ctx: RuleContext, ev: SurgicalEvent): RuleHit[] {
  return [allergyRule, drugKnownRule, doseRangeRule, planDrugRule, planImplantRule, implantExpiryRule].flatMap((r) => r(ctx, ev));
}

/** Time-based rules: antibiotic timing and redose, tourniquet. Run on every tick and after every confirm. Pure. */
export function checkCase(ctx: RuleContext): RuleHit[] {
  return [antibioticTimingRule, antibioticRedoseRule, tourniquetRule].flatMap((r) => r(ctx));
}
