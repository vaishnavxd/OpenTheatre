import type { SurgicalEvent } from "@/types";
import { classesOf, type DrugClass } from "./drugs.ts";
import { medicineOf } from "./parse.ts";
import type { RuleContext, RuleHit } from "./types.ts";

interface Cover { direct: DrugClass[]; cross: DrugClass[]; nameOnly?: boolean }
function coverFor(allergen: string): Cover {
  const a = allergen.toLowerCase();
  if (/penicillin|amoxicillin|ampicillin/.test(a)) return { direct: ["penicillin"], cross: ["cephalosporin"] };
  if (/cephalosporin|cefazolin|\bceph/.test(a)) return { direct: ["cephalosporin"], cross: [] };
  if (/sulfa|sulfonamide/.test(a)) return { direct: ["sulfonamide"], cross: [] };
  // NSAID hypersensitivity is usually a class effect (COX-1), so any non-selective NSAID counts
  if (/aspirin|nsaid|ibuprofen|diclofenac|ketorolac|naproxen/.test(a)) return { direct: ["nsaid"], cross: [] };
  if (/codeine|morphine|opioid/.test(a)) return { direct: [], cross: ["opioid"], nameOnly: true };
  return { direct: [], cross: [], nameOnly: true };
}

export function allergyRule(ctx: RuleContext, ev: SurgicalEvent): RuleHit[] {
  const med = medicineOf(ev);
  if (!med?.drug) return [];
  const classes = classesOf(med.drug);
  const hits: RuleHit[] = [];
  for (const al of ctx.patient.allergies) {
    const cover = coverFor(al.allergen);
    const nameMatch = med.drug.name.includes(al.allergen.toLowerCase()) || al.allergen.toLowerCase().includes(med.drug.name);
    const directClass = classes.find((c) => cover.direct.includes(c));
    const key = `allergy:${ev.id}:r${ev.revision ?? 1}:${al.id}`;
    const name = med.drug.name;
    if (directClass || nameMatch) {
      hits.push({ rule: "allergy", severity: "critical", needsReason: true, dedupeKey: key, eventId: ev.id,
        title: directClass ? `${al.allergen} allergy: ${name} is a ${directClass.replace("_", "-")}` : `${al.allergen} allergy: ${name} matches the allergy`,
        detail: `${al.severity} allergy on record (${al.reaction}). Do not give ${name} unless the anaesthetist confirms.` });
    } else if (classes.some((c) => cover.cross.includes(c))) {
      if (al.severity === "severe") {
        hits.push({ rule: "allergy", severity: "warning", needsReason: true, dedupeKey: key, eventId: ev.id,
          title: `${al.allergen} allergy (${al.reaction.toLowerCase()}): check before giving ${name}`,
          detail: name === "cefazolin"
            ? `Cefazolin has a different side chain from penicillins and current guidance allows it in most penicillin-allergic patients, but this patient had ${al.reaction.toLowerCase()}. Confirm with the anaesthetist.`
            : `Cross-reactivity is low, but this patient had ${al.reaction.toLowerCase()}. Confirm with the anaesthetist.` });
      } else {
        hits.push({ rule: "allergy", severity: "info", needsReason: false, dedupeKey: key, eventId: ev.id,
          title: `${al.allergen} allergy on record: ${name} is usually tolerated`, detail: `${al.severity} reaction (${al.reaction.toLowerCase()}).` });
      }
    }
  }
  return hits;
}
