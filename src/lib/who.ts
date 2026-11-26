// WHO Time Out and Sign Out. Questions are fixed; the spoken summary is a code template (instant and never wrong).
export interface Question { id: string; text: string; type: "check" | "text" }
export const QUESTIONS: Record<"time_out" | "sign_out", Question[]> = {
  time_out: [
    { id: "team_intro", text: "All team members have introduced themselves by name and role", type: "check" },
    { id: "identity", text: "Patient name, procedure and site confirmed", type: "check" },
    { id: "antibiotic", text: "Prophylactic antibiotic given in the last 60 to 120 minutes", type: "check" },
    { id: "critical_events", text: "Anticipated critical events reviewed", type: "check" },
    { id: "imaging", text: "Essential imaging displayed", type: "check" },
    { id: "implants", text: "Implants available and sizes checked against the plan", type: "check" },
  ],
  sign_out: [
    { id: "procedure_recorded", text: "Procedure name recorded", type: "check" },
    { id: "counts", text: "Instrument, swab and needle counts are correct", type: "check" },
    { id: "specimen", text: "Specimen labelled (or write none)", type: "text" },
    { id: "equipment", text: "Equipment problems to address (or write none)", type: "text" },
    { id: "recovery", text: "Key concerns for recovery (or write none)", type: "text" },
  ],
};
