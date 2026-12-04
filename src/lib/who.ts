// The WHO Surgical Safety Checklist (2009): Sign In before anaesthesia, Time Out before the skin incision,
// Sign Out before the patient leaves the theatre. Questions are fixed; the spoken summary is a code template.
export interface Question { id: string; text: string; type: "check" | "text" }
export type WhoKind = "sign_in" | "time_out" | "sign_out";
export const WHO_LABEL: Record<WhoKind, string> = { sign_in: "Sign in", time_out: "Time out", sign_out: "Sign out" };
export const QUESTIONS: Record<WhoKind, Question[]> = {
  sign_in: [
    { id: "identity", text: "Patient has confirmed identity, site, procedure and consent", type: "check" },
    { id: "site_marked", text: "Site marked (or not applicable)", type: "check" },
    { id: "anaesthesia_check", text: "Anaesthesia machine and medication check complete", type: "check" },
    { id: "oximeter", text: "Pulse oximeter on the patient and working", type: "check" },
    { id: "allergy", text: "Known allergies reviewed with the team", type: "check" },
    { id: "airway", text: "Difficult airway or aspiration risk assessed; equipment and help available if needed", type: "check" },
    { id: "blood_loss", text: "Risk of more than 500 ml blood loss (7 ml/kg in children) assessed; IV access and fluids planned", type: "check" },
  ],
  time_out: [
    { id: "team_intro", text: "All team members have introduced themselves by name and role", type: "check" },
    { id: "identity", text: "Surgeon, anaesthetist and nurse confirm patient, site and procedure", type: "check" },
    { id: "antibiotic", text: "Antibiotic prophylaxis given within the last 60 minutes (vancomycin: start 60 to 120 minutes before)", type: "check" },
    { id: "surgeon_review", text: "Surgeon: critical or unexpected steps, expected duration and anticipated blood loss reviewed", type: "check" },
    { id: "anaesthesia_review", text: "Anaesthesia: patient-specific concerns reviewed", type: "check" },
    { id: "nursing_review", text: "Nursing: sterility confirmed (indicator results) and equipment issues raised", type: "check" },
    { id: "imaging", text: "Essential imaging displayed", type: "check" },
    { id: "implants", text: "Implants available and sizes checked against the plan (or not applicable)", type: "check" },
  ],
  sign_out: [
    { id: "procedure_recorded", text: "Procedure name recorded", type: "check" },
    { id: "counts", text: "Instrument, swab and needle counts are correct", type: "check" },
    { id: "specimen", text: "Specimen labelled (or write none)", type: "text" },
    { id: "equipment", text: "Equipment problems to address (or write none)", type: "text" },
    { id: "recovery", text: "Key concerns for recovery (or write none)", type: "text" },
  ],
};
