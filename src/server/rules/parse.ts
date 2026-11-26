import type { EventPayload, ImplantComponent, MedicineRoute, MedicineUnit, SurgicalEvent } from "@/types";
import { normaliseDrug, type DrugInfo } from "./drugs.ts";

export interface Medicine { drug: DrugInfo | null; name: string; dose?: number; unit?: MedicineUnit; route?: MedicineRoute }

const UNIT: Record<string, MedicineUnit> = { mg: "mg", g: "g", gram: "g", grams: "g", mcg: "mcg", "µg": "mcg", ug: "mcg", microgram: "mcg", micrograms: "mcg", unit: "units", units: "units", ml: "ml" };

/** What medicine, dose and route an event describes: the structured payload first, then the typed text. */
export function medicineOf(ev: Pick<SurgicalEvent, "description" | "payload" | "category">): Medicine | null {
  const p: EventPayload = ev.payload ?? {};
  const drug = normaliseDrug(p.drug ?? ev.description);
  if (ev.category !== "medication" && !p.drug) return null;
  const m = ev.description.match(/(\d+(?:\.\d+)?)\s*(mg|g|grams?|mcg|µg|ug|micrograms?|units?|ml)\b/i);
  const route = ev.description.match(/\b(IV|IM|SC|PO|intrathecal|intra-articular)\b/i)?.[1];
  return {
    drug,
    name: p.drug ?? drug?.name ?? ev.description,
    dose: p.dose ?? (m ? Number(m[1]) : undefined),
    unit: p.unit ?? (m ? UNIT[m[2].toLowerCase()] : undefined),
    route: p.route ?? (route ? ((/^iv$|^im$|^sc$|^po$/i.test(route) ? route.toUpperCase() : route.toLowerCase()) as MedicineRoute) : undefined),
  };
}

const COMPONENT: [RegExp, ImplantComponent][] = [[/femoral|femur/i, "femoral"], [/tibial|tibia|tray/i, "tibial"], [/insert|poly/i, "insert"], [/patell/i, "patella"]];
/** Normalise "Size 6", "6" and "10mm" to "6" and "10 mm". */
export const normaliseSize = (s: string) => s.toLowerCase().replace(/size/g, "").replace(/\s+/g, "").replace(/(\d)mm$/, "$1 mm").trim();

export function implantOf(ev: Pick<SurgicalEvent, "description" | "payload" | "category">): { component?: ImplantComponent; size?: string } | null {
  const p = ev.payload ?? {};
  if (ev.category !== "implant" && !p.component) return null;
  const component = p.component ?? COMPONENT.find(([re]) => re.test(ev.description))?.[1];
  const sz = p.size ?? ev.description.match(/size\s*(\d+)|(\d+)\s*mm/i)?.[0];
  return { component, size: sz ? normaliseSize(sz) : undefined };
}
