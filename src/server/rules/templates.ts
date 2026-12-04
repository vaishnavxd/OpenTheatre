import type { CasePlan } from "@/types";

// Pure data (no server-only import) so the rule tests can use it.
export const KNEE_TEMPLATE: CasePlan = {
  steps: [
    "Sign in", "Anaesthesia", "Time out", "Tourniquet on", "Incision", "Bone cuts",
    "Trial and sizing", "Cementing and implants", "Tourniquet off", "Closure and counts", "Sign out",
  ],
  medicines: [
    { name: "vancomycin", dose: 1, unit: "g", route: "IV", timing: "pre_incision", note: "Start 60–120 min before incision (penicillin allergy)" },
    { name: "tranexamic acid", dose: 1, unit: "g", route: "IV", timing: "intra_op" },
    { name: "fentanyl", dose: 100, unit: "mcg", route: "IV", timing: "intra_op" },
    { name: "bupivacaine", dose: 15, unit: "mg", route: "intrathecal", timing: "pre_incision", note: "0.5% heavy, spinal anaesthesia" },
  ],
  implants: [
    { component: "femoral", size: "5", manufacturer: "Demo Ortho", ref: "DO-FEM-5R" },
    { component: "tibial", size: "5", manufacturer: "Demo Ortho", ref: "DO-TIB-5" },
    { component: "insert", size: "10 mm", manufacturer: "Demo Ortho" },
  ],
  instruments: ["Oscillating saw", "Femoral cutting guide", "Tibial cutting guide", "Trial components, sizes 3–7", "Cement mixing system", "Tourniquet, 250 mmHg"],
  tourniquetPressure: 250,
  tourniquetLimitMin: 60,
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** The strings the older screens show, derived from the structured plan. */
export function planStrings(p: CasePlan) {
  return {
    plannedMedicines: p.medicines.map((m) => `${cap(m.name)} ${m.dose} ${m.unit === "mcg" ? "µg" : m.unit} ${m.route}${m.note ? `, ${m.note.toLowerCase()}` : ""}`),
    plannedImplants: p.implants.map((i) => `${cap(i.component)} component, size ${i.size}`),
    plannedInstruments: p.instruments,
    planSteps: p.steps,
  };
}
