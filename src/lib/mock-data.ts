import {
  CHECKLIST_TEMPLATE,
  type AppNotification,
  type OperativeNote,
  type OrRoom,
  type Patient,
  type SessionUser,
  type SurgicalCase,
  type SurgicalEvent,
} from "@/types";

/**
 * Synthetic demonstration data only. No real patient information is used.
 * A fixed demo clock keeps server and client rendering consistent.
 */
export const DEMO_NOW = new Date("2026-11-22T08:30:00");

export function at(dayOffset: number, time: string): string {
  const d = new Date(DEMO_NOW);
  d.setDate(d.getDate() + dayOffset);
  const [h, m] = time.split(":").map(Number);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

export const SESSION_USER: SessionUser = {
  id: "USR-004",
  name: "Dr. Amina Haddad",
  role: "Consultant Surgeon",
  email: "a.haddad@stmartins-demo.hospital",
  department: "General Surgery",
  hospital: "St. Martin's Teaching Hospital",
};

export const HOSPITAL_NAME = "St. Martin's Teaching Hospital";

const done = CHECKLIST_TEMPLATE.map((i) => ({ ...i, completed: true }));

export const seedPatients: Patient[] = [
  {
    id: "PT-2001", name: "Lakshmi Narayanan", dob: "1959-07-02", gender: "Female", bloodGroup: "A+", weightKg: 62, mrn: "DEMO-2001",
    phone: "+91 98410 02001", email: "l.narayanan@example-demo.org", status: "admitted",
    allergies: [{ id: "AL-21", allergen: "Penicillin", severity: "severe", reaction: "Anaphylaxis", notedAt: "2014-05-10" }],
    conditions: [
      { id: "CD-21", name: "Osteoarthritis (right knee, tricompartmental)", diagnosedAt: "2020-02-11", status: "managed" },
      { id: "CD-22", name: "Hypertension", diagnosedAt: "2012-08-30", status: "controlled" },
    ],
    medications: [{ id: "MD-21", name: "Amlodipine", dose: "5 mg", frequency: "Once daily", route: "Oral", active: true }],
    medicalHistory: "67-year-old woman for right total knee replacement. Penicillin anaphylaxis in 2014: no beta-lactams, plan uses clindamycin. Hypertension controlled on amlodipine. X-ray confirms tricompartmental osteoarthritis.",
    pastSurgeries: [{ id: "PS-21", procedure: "Hysterectomy", date: "2006-03-14", surgeon: "Dr. P. Iyer" }],
    documents: [{ id: "DOC-21", name: "Right-knee-X-ray-2026-10-02.pdf", uploadedAt: at(-50, "10:20"), sizeKb: 880, status: "verified", extractedSummary: "Joint space loss in all three compartments, osteophytes, no fracture." }],
    updatedAt: at(-1, "17:00"),
  },
  {
    id: "PT-2002", name: "Imran Shaikh", dob: "1974-03-18", gender: "Male", bloodGroup: "B+", weightKg: 88, mrn: "DEMO-2002",
    phone: "+91 98200 02002", email: "i.shaikh@example-demo.org", status: "admitted",
    allergies: [{ id: "AL-22", allergen: "Diclofenac", severity: "moderate", reaction: "Urticaria", notedAt: "2018-04-02" }],
    conditions: [{ id: "CD-23", name: "Symptomatic gallstones (cholelithiasis)", diagnosedAt: "2026-09-14", status: "managed" }],
    medications: [],
    medicalHistory: "52-year-old man with repeated biliary colic. Ultrasound: multiple gallstones, largest 14 mm, common bile duct 5 mm. Diclofenac causes urticaria: no diclofenac for pain.",
    pastSurgeries: [],
    documents: [{ id: "DOC-22", name: "Abdominal-ultrasound-2026-09-14.pdf", uploadedAt: at(-69, "11:05"), sizeKb: 740, status: "verified", extractedSummary: "Multiple gallstones, largest 14 mm. Gallbladder wall 3 mm. Common bile duct 5 mm." }],
    updatedAt: at(-1, "15:40"),
  },
  {
    id: "PT-2003", name: "Rohan Mehta", dob: "1997-10-05", gender: "Male", bloodGroup: "O+", weightKg: 74, mrn: "DEMO-2003",
    phone: "+91 98330 02003", email: "r.mehta@example-demo.org", status: "admitted",
    allergies: [],
    conditions: [{ id: "CD-24", name: "Acute appendicitis", diagnosedAt: "2026-11-22", status: "monitoring" }],
    medications: [],
    medicalHistory: "29-year-old man admitted at 05:40 with 12 hours of right lower abdominal pain, fever 38.3 °C, white cell count 14.8. CT: acute appendicitis without perforation. Nil by mouth since 02:00. No known allergies.",
    pastSurgeries: [],
    documents: [{ id: "DOC-23", name: "CT-abdomen-2026-11-22.pdf", uploadedAt: at(0, "06:30"), sizeKb: 2950, status: "verified", extractedSummary: "Dilated appendix 11 mm with fat stranding. No free air, no abscess." }],
    updatedAt: at(0, "06:40"),
  },
  {
    id: "PT-2004", name: "Suresh Patil", dob: "1955-01-22", gender: "Male", bloodGroup: "O-", weightKg: 80, mrn: "DEMO-2004",
    phone: "+91 98220 02004", email: "s.patil@example-demo.org", status: "admitted",
    allergies: [{ id: "AL-24", allergen: "Penicillin", severity: "severe", reaction: "Anaphylaxis", notedAt: "2010-11-03" }],
    conditions: [
      { id: "CD-25", name: "Osteoarthritis (right knee)", diagnosedAt: "2019-06-10", status: "managed" },
      { id: "CD-26", name: "Type 2 diabetes (HbA1c 7.0%)", diagnosedAt: "2015-02-18", status: "controlled" },
    ],
    medications: [{ id: "MD-24", name: "Metformin", dose: "500 mg", frequency: "Twice daily (held on day of surgery)", route: "Oral", active: true }],
    medicalHistory: "71-year-old man for right total knee replacement. Penicillin anaphylaxis: plan uses vancomycin. Type 2 diabetes, metformin held today.",
    pastSurgeries: [{ id: "PS-24", procedure: "Inguinal hernia repair", date: "2003-09-21", surgeon: "Dr. A. Shah" }],
    documents: [],
    updatedAt: at(-1, "18:10"),
  },
  {
    id: "PT-2005", name: "Vikram Rathod", dob: "1978-04-11", gender: "Male", bloodGroup: "B+", weightKg: 82, mrn: "DEMO-2005",
    phone: "+91 98230 02005", email: "v.rathod@example-demo.org", status: "admitted",
    allergies: [{ id: "AL-25", allergen: "Latex", severity: "moderate", reaction: "Contact dermatitis", notedAt: "2017-08-19" }],
    conditions: [{ id: "CD-27", name: "Right inguinal hernia (reducible)", diagnosedAt: "2026-08-05", status: "managed" }],
    medications: [],
    medicalHistory: "48-year-old man with an 8-month reducible right inguinal swelling, worse on lifting. Latex causes contact dermatitis: latex-free theatre. No other illness.",
    pastSurgeries: [],
    documents: [{ id: "DOC-25", name: "Groin-ultrasound-2026-08-05.pdf", uploadedAt: at(-109, "09:40"), sizeKb: 610, status: "verified", extractedSummary: "Right indirect inguinal hernia with a 2.1 cm neck, contents reducible. Left side normal." }],
    updatedAt: at(-1, "16:30"),
  },
  {
    id: "PT-2006", name: "Sneha Deshpande", dob: "1988-12-03", gender: "Female", bloodGroup: "A-", weightKg: 58, mrn: "DEMO-2006",
    phone: "+91 98500 02006", email: "s.deshpande@example-demo.org", status: "admitted",
    allergies: [{ id: "AL-26", allergen: "Sulfonamides", severity: "moderate", reaction: "Rash", notedAt: "2012-03-27" }],
    conditions: [{ id: "CD-28", name: "Closed fracture, left distal radius (dorsally displaced)", diagnosedAt: "2026-11-20", status: "monitoring" }],
    medications: [],
    medicalHistory: "37-year-old woman who fell on her outstretched left hand on 20 November. Closed, dorsally displaced distal radius fracture; hand neurovascularly intact. Sulfonamide rash. Fasting from midnight.",
    pastSurgeries: [],
    documents: [{ id: "DOC-26", name: "Left-wrist-X-ray-2026-11-20.pdf", uploadedAt: at(-2, "19:15"), sizeKb: 920, status: "verified", extractedSummary: "Extra-articular distal radius fracture, 20° dorsal tilt, 3 mm shortening. Ulnar styloid intact." }],
    updatedAt: at(-1, "20:05"),
  },
];

export const seedCases: SurgicalCase[] = [
  {
    id: "CASE-2401", patientId: "PT-2001", procedure: "Total knee replacement (right)", scheduledAt: at(0, "08:00"), orRoom: "OR-3",
    surgeon: "Dr. Arvind Kulkarni", anesthesiologist: "Dr. Rohan Bhat",
    team: [
      { id: "TM-1", name: "Dr. Arvind Kulkarni", role: "Lead surgeon" }, { id: "TM-2", name: "Dr. Neha Joshi", role: "Assistant surgeon" },
      { id: "TM-3", name: "Dr. Rohan Bhat", role: "Anaesthetist" }, { id: "TM-4", name: "Nurse Kavita Pillai", role: "Scrub nurse" },
      { id: "TM-5", name: "Nurse Suresh Reddy", role: "Circulating nurse" },
    ],
    plannedInstruments: [], plannedMedicines: [], plannedImplants: [],
    notes: "Penicillin anaphylaxis: no beta-lactams. Cemented posterior-stabilised prosthesis.",
    status: "in_progress", checklist: done, createdAt: at(-7, "10:00"), startedAt: at(0, "08:00"),
    estimatedDurationMinutes: 150, priority: "Routine", anesthesiaType: "Spinal with sedation",
  },
  {
    id: "CASE-2402", patientId: "PT-2002", procedure: "Laparoscopic cholecystectomy", scheduledAt: at(0, "07:00"), orRoom: "OR-1",
    surgeon: "Dr. Kavya Rao", anesthesiologist: "Dr. Farah Siddiqui",
    team: [
      { id: "TM-6", name: "Dr. Kavya Rao", role: "Lead surgeon" }, { id: "TM-7", name: "Dr. Siddharth Patil", role: "Assistant surgeon" },
      { id: "TM-8", name: "Dr. Farah Siddiqui", role: "Anaesthetist" }, { id: "TM-9", name: "Nurse Anjali Menon", role: "Scrub nurse" },
      { id: "TM-10", name: "Nurse Deepak Yadav", role: "Circulating nurse" },
    ],
    plannedInstruments: ["Laparoscopic stack", "5 mm and 10 mm ports", "Clip applier", "Hook diathermy", "Retrieval bag"],
    plannedMedicines: ["Cefazolin 2 g IV, before incision", "Ondansetron 4 mg IV", "Paracetamol 1 g IV"], plannedImplants: [],
    planSteps: ["Sign in", "Anaesthesia", "Time out", "Port placement", "Pneumoperitoneum", "Calot's triangle dissection", "Clip and divide cystic duct and artery", "Gallbladder dissection", "Retrieval", "Closure and counts", "Sign out"],
    notes: "Diclofenac allergy: no diclofenac for pain. Day-case pathway if comfortable.",
    status: "in_progress", checklist: done, createdAt: at(-10, "12:00"), startedAt: at(0, "07:05"),
    estimatedDurationMinutes: 90, priority: "Routine", anesthesiaType: "General",
  },
  {
    id: "CASE-2403", patientId: "PT-2003", procedure: "Laparoscopic appendicectomy", scheduledAt: at(0, "07:45"), orRoom: "OR-2",
    surgeon: "Dr. Neha Joshi", anesthesiologist: "Dr. Sanjay Rao",
    team: [
      { id: "TM-11", name: "Dr. Neha Joshi", role: "Lead surgeon" }, { id: "TM-12", name: "Dr. Karthik Menon", role: "Assistant surgeon" },
      { id: "TM-13", name: "Dr. Sanjay Rao", role: "Anaesthetist" }, { id: "TM-14", name: "Nurse Priya Nair", role: "Scrub nurse" },
      { id: "TM-15", name: "Nurse Thomas George", role: "Circulating nurse" },
    ],
    plannedInstruments: ["Laparoscopic stack", "5 mm and 10 mm ports", "Endoloops", "Retrieval bag", "Suction irrigation"],
    plannedMedicines: ["Cefuroxime 1.5 g IV", "Metronidazole 500 mg IV", "Paracetamol 1 g IV"], plannedImplants: [],
    planSteps: ["Sign in", "Anaesthesia", "Time out", "Port placement", "Pneumoperitoneum", "Find the appendix", "Mesoappendix division", "Base ligation", "Retrieval", "Closure and counts", "Sign out"],
    notes: "Emergency: acute appendicitis, no perforation on CT. Rapid sequence induction.",
    status: "in_progress", checklist: done, createdAt: at(0, "06:45"), startedAt: at(0, "07:50"),
    estimatedDurationMinutes: 60, priority: "Emergency", anesthesiaType: "General",
  },
  {
    id: "CASE-RK01", patientId: "PT-2004", procedure: "Total knee replacement (right)", scheduledAt: at(0, "11:30"), orRoom: "OR-4",
    surgeon: "Dr. Meera Iyer", anesthesiologist: "Dr. Sanjay Rao",
    team: [
      { id: "TM-16", name: "Dr. Meera Iyer", role: "Lead surgeon" }, { id: "TM-17", name: "Dr. Karthik Menon", role: "Assistant surgeon" },
      { id: "TM-18", name: "Dr. Sanjay Rao", role: "Anaesthetist" }, { id: "TM-19", name: "Nurse Priya Nair", role: "Scrub nurse" },
      { id: "TM-20", name: "Nurse Thomas George", role: "Circulating nurse" },
    ],
    plannedInstruments: [], plannedMedicines: [], plannedImplants: [],
    notes: "Penicillin anaphylaxis: no beta-lactams. Metformin held.",
    status: "scheduled", checklist: done, createdAt: at(-7, "11:00"), estimatedDurationMinutes: 150, priority: "Routine", anesthesiaType: "Spinal with sedation",
  },
  {
    id: "CASE-2404", patientId: "PT-2005", procedure: "Laparoscopic inguinal hernia repair (right, TEP)", scheduledAt: at(0, "10:30"), orRoom: "OR-1",
    surgeon: "Dr. Kavya Rao", anesthesiologist: "Dr. Farah Siddiqui",
    team: [
      { id: "TM-21", name: "Dr. Kavya Rao", role: "Lead surgeon" }, { id: "TM-22", name: "Dr. Siddharth Patil", role: "Assistant surgeon" },
      { id: "TM-23", name: "Dr. Farah Siddiqui", role: "Anaesthetist" }, { id: "TM-24", name: "Nurse Anjali Menon", role: "Scrub nurse" },
      { id: "TM-25", name: "Nurse Deepak Yadav", role: "Circulating nurse" },
    ],
    plannedInstruments: ["Laparoscopic stack", "Balloon dissector", "5 mm and 10 mm ports", "Atraumatic graspers", "Tacker"],
    plannedMedicines: ["Cefazolin 2 g IV, before incision", "Ondansetron 4 mg IV", "Paracetamol 1 g IV"],
    plannedImplants: ["Polypropylene mesh 15 × 15 cm"],
    planSteps: ["Sign in", "Anaesthesia", "Time out", "Incision", "Preperitoneal space creation", "Hernia sac reduction", "Mesh placement", "Closure and counts", "Sign out"],
    notes: "Latex allergy: latex-free gloves, catheters and drapes. Day-case pathway.",
    status: "scheduled", checklist: done, createdAt: at(-6, "14:00"), estimatedDurationMinutes: 75, priority: "Routine", anesthesiaType: "General",
  },
  {
    id: "CASE-2405", patientId: "PT-2006", procedure: "Open reduction and internal fixation, left distal radius (volar plate)", scheduledAt: at(0, "12:30"), orRoom: "OR-5",
    surgeon: "Dr. Arvind Kulkarni", anesthesiologist: "Dr. Rohan Bhat",
    team: [
      { id: "TM-26", name: "Dr. Arvind Kulkarni", role: "Lead surgeon" }, { id: "TM-27", name: "Dr. Neha Joshi", role: "Assistant surgeon" },
      { id: "TM-28", name: "Dr. Rohan Bhat", role: "Anaesthetist" }, { id: "TM-29", name: "Nurse Kavita Pillai", role: "Scrub nurse" },
      { id: "TM-30", name: "Nurse Suresh Reddy", role: "Circulating nurse" },
    ],
    plannedInstruments: ["Hand table", "Upper-arm tourniquet, 250 mmHg", "Small fragment set", "Drill and depth gauge", "Image intensifier"],
    plannedMedicines: ["Cefazolin 2 g IV, before incision", "Ropivacaine 0.5% 20 ml, brachial plexus block", "Paracetamol 1 g IV"],
    plannedImplants: ["Volar locking plate, distal radius, left", "2.4 mm locking screws"],
    planSteps: ["Sign in", "Anaesthesia", "Time out", "Tourniquet on", "Incision", "Fracture reduction", "Plate fixation", "Image intensifier check", "Tourniquet off", "Closure and counts", "Sign out"],
    notes: "Sulfonamide rash. Supraclavicular block with sedation; arm tourniquet.",
    status: "scheduled", checklist: done, createdAt: at(-1, "21:00"), estimatedDurationMinutes: 90, priority: "Urgent", anesthesiaType: "Regional block with sedation",
  },
];

// One line per record entry: [id, case, time, what, type, confirmed by (blank = waiting for the nurse), extra]
type Row = [string, string, string, string, SurgicalEvent["category"], string, Partial<SurgicalEvent>?];
const PATIENT_OF: Record<string, string> = { "CASE-2401": "PT-2001", "CASE-2402": "PT-2002", "CASE-2403": "PT-2003" };
const rows: Row[] = [
  // OR-1, cholecystectomy: nearly finished
  ["EV-100", "CASE-2402", "07:06", "Sign in completed", "milestone", "Nurse Deepak Yadav", { payload: { step: "Sign in" } }],
  ["EV-101", "CASE-2402", "07:07", "Anaesthesia started (general)", "milestone", "Dr. Farah Siddiqui", { payload: { timer: { kind: "anaesthesia", action: "start" }, step: "Anaesthesia" } }],
  ["EV-102", "CASE-2402", "07:10", "Cefazolin 2 g IV", "medication", "Dr. Farah Siddiqui", { payload: { drug: "cefazolin", dose: 2, unit: "g", route: "IV" } }],
  ["EV-103", "CASE-2402", "07:14", "Time out completed", "milestone", "Nurse Deepak Yadav", { payload: { step: "Time out" } }],
  ["EV-104", "CASE-2402", "07:18", "Incision, umbilical port placed", "milestone", "Dr. Kavya Rao", { payload: { timer: { kind: "incision", action: "start" }, step: "Port placement" } }],
  ["EV-105", "CASE-2402", "07:21", "Pneumoperitoneum at 12 mmHg", "milestone", "Dr. Kavya Rao", { payload: { step: "Pneumoperitoneum" } }],
  ["EV-106", "CASE-2402", "07:44", "Critical view of safety achieved", "milestone", "Dr. Kavya Rao", { payload: { step: "Calot's triangle dissection" } }],
  ["EV-107", "CASE-2402", "07:50", "Cystic duct and artery clipped and divided", "instrument_usage", "Dr. Kavya Rao", { payload: { step: "Clip and divide cystic duct and artery" } }],
  ["EV-108", "CASE-2402", "08:12", "Gallbladder dissected off the liver bed", "milestone", "Dr. Kavya Rao", { payload: { step: "Gallbladder dissection" } }],
  ["EV-109", "CASE-2402", "08:18", "Gallbladder removed in a retrieval bag", "milestone", "Dr. Kavya Rao", { payload: { step: "Retrieval" } }],
  ["EV-110", "CASE-2402", "08:24", "Ports removed, closure started", "milestone", "Dr. Kavya Rao", { payload: { timer: { kind: "incision", action: "stop" }, step: "Closure and counts" } }],
  ["EV-111", "CASE-2402", "08:28", "Ondansetron 4 mg IV", "medication", "", { transcript: "Ondansetron four milligrams going in.", payload: { drug: "ondansetron", dose: 4, unit: "mg", route: "IV" } }],
  // OR-2, appendicectomy: halfway
  ["EV-200", "CASE-2403", "07:51", "Sign in completed", "milestone", "Nurse Thomas George", { payload: { step: "Sign in" } }],
  ["EV-201", "CASE-2403", "07:52", "Anaesthesia started (general, rapid sequence)", "milestone", "Dr. Sanjay Rao", { payload: { timer: { kind: "anaesthesia", action: "start" }, step: "Anaesthesia" } }],
  ["EV-202", "CASE-2403", "07:54", "Cefuroxime 1.5 g IV", "medication", "Dr. Sanjay Rao", { payload: { drug: "cefuroxime", dose: 1.5, unit: "g", route: "IV" } }],
  ["EV-203", "CASE-2403", "07:55", "Metronidazole 500 mg IV", "medication", "Dr. Sanjay Rao", { payload: { drug: "metronidazole", dose: 500, unit: "mg", route: "IV" } }],
  ["EV-204", "CASE-2403", "07:58", "Time out completed", "milestone", "Nurse Thomas George", { payload: { step: "Time out" } }],
  ["EV-205", "CASE-2403", "08:02", "Incision, ports placed", "milestone", "Dr. Neha Joshi", { payload: { timer: { kind: "incision", action: "start" }, step: "Port placement" } }],
  ["EV-206", "CASE-2403", "08:06", "Pneumoperitoneum at 12 mmHg", "milestone", "Dr. Neha Joshi", { payload: { step: "Pneumoperitoneum" } }],
  ["EV-207", "CASE-2403", "08:15", "Inflamed appendix found, no perforation", "milestone", "Dr. Neha Joshi", { payload: { step: "Find the appendix" } }],
  ["EV-208", "CASE-2403", "08:24", "Mesoappendix divided with diathermy", "milestone", "Dr. Neha Joshi", { payload: { step: "Mesoappendix division" } }],
  // OR-3, knee replacement: early, bone cuts under way
  ["EV-300", "CASE-2401", "08:01", "Sign in completed", "milestone", "Nurse Suresh Reddy", { payload: { step: "Sign in" } }],
  ["EV-301", "CASE-2401", "08:02", "Anaesthesia started (spinal)", "milestone", "Dr. Rohan Bhat", { payload: { timer: { kind: "anaesthesia", action: "start" }, step: "Anaesthesia" } }],
  ["EV-302", "CASE-2401", "08:04", "Clindamycin 900 mg IV", "medication", "Dr. Rohan Bhat", { payload: { drug: "clindamycin", dose: 900, unit: "mg", route: "IV" } }],
  ["EV-303", "CASE-2401", "08:07", "Time out completed", "milestone", "Nurse Suresh Reddy", { payload: { step: "Time out" } }],
  ["EV-304", "CASE-2401", "08:10", "Tourniquet on, 250 mmHg", "device", "Dr. Arvind Kulkarni", { payload: { timer: { kind: "tourniquet", action: "start" }, step: "Tourniquet on" } }],
  ["EV-305", "CASE-2401", "08:13", "Incision", "milestone", "Dr. Arvind Kulkarni", { payload: { timer: { kind: "incision", action: "start" }, step: "Incision" } }],
  ["EV-306", "CASE-2401", "08:21", "Medial parapatellar arthrotomy", "milestone", "Dr. Arvind Kulkarni"],
  ["EV-307", "CASE-2401", "08:26", "Oscillating saw requested, bone cuts started", "instrument_request", "Nurse Kavita Pillai", { payload: { step: "Bone cuts" } }],
  ["EV-308", "CASE-2401", "08:29", "Tranexamic acid 1 g IV", "medication", "", { transcript: "Giving tranexamic acid, one gram.", payload: { drug: "tranexamic acid", dose: 1, unit: "g", route: "IV" } }],
];

export const seedEvents: SurgicalEvent[] = rows.map(([id, caseId, t, description, category, by, extra]) => ({
  id, caseId, patientId: PATIENT_OF[caseId], timestamp: at(0, t), description, category, source: "audio", confidence: by ? 0.95 : 0.88,
  status: by ? "confirmed" : "pending", ...(by ? { verifiedBy: by, verifiedAt: at(0, t) } : {}), ...extra,
}));

export const seedNotes: OperativeNote[] = [];

export const seedRooms: OrRoom[] = [
  { id: "OR-1", label: "Operating Room 1", status: "in_use", currentCaseId: "CASE-2402" },
  { id: "OR-2", label: "Operating Room 2", status: "in_use", currentCaseId: "CASE-2403" },
  { id: "OR-3", label: "Operating Room 3", status: "in_use", currentCaseId: "CASE-2401" },
  { id: "OR-4", label: "Operating Room 4", status: "available" },
  { id: "OR-5", label: "Operating Room 5", status: "available" },
];

export const seedNotifications: AppNotification[] = [];
