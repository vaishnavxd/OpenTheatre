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

export const seedPatients: Patient[] = [
  {
    id: "PT-1024",
    name: "Sunita Deshpande",
    dob: "1957-03-14",
    gender: "Female",
    bloodGroup: "O+",
    phone: "+91 98220 01024",
    email: "s.deshpande@example-demo.org",
    status: "admitted",
    weightKg: 68,
    mrn: "DEMO-0002",
    allergies: [
      { id: "AL-1", allergen: "Penicillin", severity: "severe", reaction: "Anaphylaxis", notedAt: "2019-06-12" },
      { id: "AL-2", allergen: "Latex", severity: "moderate", reaction: "Contact dermatitis", notedAt: "2021-02-03" },
    ],
    conditions: [
      { id: "CD-1", name: "Osteoarthritis (right knee)", diagnosedAt: "2018-06-12", status: "managed" },
      { id: "CD-2", name: "Hypertension", diagnosedAt: "2015-01-08", status: "controlled" },
      { id: "CD-3", name: "Type 2 diabetes", diagnosedAt: "2020-03-22", status: "managed" },
    ],
    medications: [
      { id: "MD-1", name: "Metformin", dose: "500 mg", frequency: "Twice daily (held on day of surgery)", route: "Oral", active: true },
      { id: "MD-2", name: "Amlodipine", dose: "5 mg", frequency: "Once daily", route: "Oral", active: true },
    ],
    medicalHistory:
      "69-year-old woman admitted for right total knee replacement. Penicillin anaphylaxis: no beta-lactams, plan uses clindamycin. Latex allergy: latex-free theatre. Type 2 diabetes and hypertension, both controlled. MRI confirms tricompartmental osteoarthritis of the right knee.",
    pastSurgeries: [{ id: "PS-1", procedure: "Cataract surgery (left)", date: "2019-04-15", surgeon: "Dr. R. Menon" }],
    documents: [
      { id: "DOC-P1", name: "Right-knee-MRI-2026-10-18.pdf", uploadedAt: at(-30, "14:20"), sizeKb: 1840, status: "verified", extractedSummary: "Severe medial compartment narrowing. Full-thickness cartilage loss. No ligamentous injury." },
    ],
    updatedAt: at(-1, "16:45"),
  },
  {
    id: "PT-RK01",
    name: "Ravi Kumar",
    dob: "1962-04-11",
    gender: "Male",
    bloodGroup: "B+",
    phone: "+91 98450 00001",
    email: "r.kumar@example-demo.org",
    status: "admitted",
    weightKg: 78,
    mrn: "DEMO-0001",
    allergies: [
      { id: "AL-RK1", allergen: "Penicillin", severity: "severe", reaction: "Anaphylaxis", notedAt: "2011-03-01" },
    ],
    conditions: [
      { id: "CD-RK1", name: "Osteoarthritis (right knee, tricompartmental)", diagnosedAt: "2019-06-10", status: "managed" },
      { id: "CD-RK2", name: "Type 2 diabetes (HbA1c 7.2%)", diagnosedAt: "2016-02-18", status: "controlled" },
      { id: "CD-RK3", name: "Hypertension", diagnosedAt: "2014-09-02", status: "controlled" },
    ],
    medications: [
      { id: "MD-RK1", name: "Metformin", dose: "500 mg", frequency: "Twice daily (held on day of surgery)", route: "Oral", active: true },
      { id: "MD-RK2", name: "Amlodipine", dose: "5 mg", frequency: "Once daily", route: "Oral", active: true },
    ],
    medicalHistory:
      "64-year-old man admitted for right total knee replacement. Penicillin allergy with anaphylaxis in 2011: avoid beta-lactam antibiotics, plan uses vancomycin. Type 2 diabetes, metformin held on the day of surgery. Hypertension stable on amlodipine. BMI 28. X-ray and MRI confirm tricompartmental osteoarthritis of the right knee.",
    pastSurgeries: [{ id: "PS-RK1", procedure: "Appendectomy", date: "1998-07-14", surgeon: "Dr. A. Shah" }],
    documents: [],
    updatedAt: at(-1, "16:00"),
  },
  {
    id: "PT-1031",
    name: "Farhan Shaikh",
    dob: "1979-08-09",
    gender: "Male",
    bloodGroup: "B+",
    phone: "+91 98200 01031",
    email: "f.shaikh@example-demo.org",
    status: "admitted",
    weightKg: 84,
    mrn: "DEMO-0003",
    allergies: [{ id: "AL-3", allergen: "Diclofenac", severity: "moderate", reaction: "Urticaria", notedAt: "2018-04-02" }],
    conditions: [
      { id: "CD-4", name: "Symptomatic gallstones (cholelithiasis)", diagnosedAt: "2026-09-14", status: "managed" },
      { id: "CD-5", name: "Hypothyroidism", diagnosedAt: "2016-01-20", status: "controlled" },
    ],
    medications: [{ id: "MD-3", name: "Levothyroxine", dose: "75 mcg", frequency: "Once daily", route: "Oral", active: true }],
    medicalHistory:
      "47-year-old man with three episodes of biliary colic since September. Ultrasound: multiple gallstones, largest 14 mm, common bile duct 5 mm. Diclofenac causes urticaria: avoid NSAIDs of that class. Hypothyroidism stable on levothyroxine.",
    pastSurgeries: [],
    documents: [
      { id: "DOC-P3", name: "Abdominal-ultrasound-2026-09-14.pdf", uploadedAt: at(-69, "11:05"), sizeKb: 740, status: "verified", extractedSummary: "Multiple gallstones, largest 14 mm. Gallbladder wall 3 mm. Common bile duct 5 mm." },
    ],
    updatedAt: at(-1, "15:40"),
  },
];

export const seedCases: SurgicalCase[] = [
  {
    id: "CASE-2401",
    patientId: "PT-1024",
    procedure: "Total knee replacement (right)",
    scheduledAt: at(0, "08:30"),
    orRoom: "OR-3",
    surgeon: "Dr. Arvind Kulkarni",
    anesthesiologist: "Dr. Rohan Bhat",
    team: [
      { id: "TM-1", name: "Dr. Arvind Kulkarni", role: "Lead surgeon" },
      { id: "TM-2", name: "Dr. Neha Joshi", role: "Assistant surgeon" },
      { id: "TM-3", name: "Dr. Rohan Bhat", role: "Anaesthetist" },
      { id: "TM-4", name: "Nurse Kavita Pillai", role: "Scrub nurse" },
      { id: "TM-5", name: "Nurse Suresh Reddy", role: "Circulating nurse" },
    ],
    plannedInstruments: [],
    plannedMedicines: [],
    plannedImplants: [],
    notes: "Penicillin anaphylaxis: no beta-lactams. Latex-free theatre. Metformin held.",
    status: "in_progress",
    checklist: CHECKLIST_TEMPLATE.map((i) => ({ ...i, completed: true })),
    createdAt: at(-7, "10:00"),
    startedAt: at(0, "08:30"),
    estimatedDurationMinutes: 150,
    priority: "Routine",
    anesthesiaType: "Spinal with sedation",
  },
  {
    id: "CASE-RK01",
    patientId: "PT-RK01",
    procedure: "Total knee replacement (right)",
    scheduledAt: at(0, "11:30"),
    orRoom: "OR-4",
    surgeon: "Dr. Meera Iyer",
    anesthesiologist: "Dr. Sanjay Rao",
    team: [
      { id: "TM-RK1", name: "Dr. Meera Iyer", role: "Lead surgeon" },
      { id: "TM-RK2", name: "Dr. Karthik Menon", role: "Assistant surgeon" },
      { id: "TM-RK3", name: "Dr. Sanjay Rao", role: "Anaesthetist" },
      { id: "TM-RK4", name: "Nurse Priya Nair", role: "Scrub nurse" },
      { id: "TM-RK5", name: "Nurse Thomas George", role: "Circulating nurse" },
    ],
    plannedInstruments: ["Oscillating saw", "Femoral cutting guide", "Tibial cutting guide", "Trial components, sizes 3–7", "Cement mixing system", "Tourniquet, 250 mmHg"],
    plannedMedicines: [
      "Vancomycin 1 g IV, 60–120 min before incision (penicillin allergy)",
      "Tranexamic acid 1 g IV",
      "Fentanyl 100 µg IV",
      "Bupivacaine 15 mg, intra-articular",
    ],
    plannedImplants: ["Femoral component, size 5", "Tibial component, size 5", "Insert, 10 mm"],
    planSteps: [
      "Sign in", "Anaesthesia", "Time out", "Tourniquet on", "Incision", "Bone cuts",
      "Trial and sizing", "Cementing and implants", "Tourniquet off", "Closure and counts", "Sign out",
    ],
    notes: "Penicillin anaphylaxis: no beta-lactams. Cemented posterior-stabilised prosthesis. Metformin held.",
    status: "scheduled",
    checklist: CHECKLIST_TEMPLATE.map((i) => ({ ...i, completed: true })),
    createdAt: at(-7, "11:00"),
    estimatedDurationMinutes: 150,
    priority: "Routine",
    anesthesiaType: "Spinal with sedation",
  },
  {
    id: "CASE-2402",
    patientId: "PT-1031",
    procedure: "Laparoscopic cholecystectomy",
    scheduledAt: at(0, "07:45"),
    orRoom: "OR-1",
    surgeon: "Dr. Kavya Rao",
    anesthesiologist: "Dr. Imran Qureshi",
    team: [
      { id: "TM-6", name: "Dr. Kavya Rao", role: "Lead surgeon" },
      { id: "TM-7", name: "Dr. Siddharth Patil", role: "Assistant surgeon" },
      { id: "TM-8", name: "Dr. Imran Qureshi", role: "Anaesthetist" },
      { id: "TM-9", name: "Nurse Anjali Menon", role: "Scrub nurse" },
      { id: "TM-10", name: "Nurse Deepak Yadav", role: "Circulating nurse" },
    ],
    plannedInstruments: ["Laparoscopic stack", "5 mm and 10 mm ports", "Clip applier", "Hook diathermy", "Retrieval bag"],
    plannedMedicines: ["Cefazolin 2 g IV, before incision", "Ondansetron 4 mg IV", "Paracetamol 1 g IV"],
    plannedImplants: [],
    planSteps: [
      "Sign in", "Anaesthesia", "Time out", "Port placement", "Pneumoperitoneum", "Calot's triangle dissection",
      "Clip and divide cystic duct and artery", "Gallbladder dissection", "Retrieval", "Closure and counts", "Sign out",
    ],
    notes: "Diclofenac allergy: no diclofenac for pain. Day-case pathway if comfortable.",
    status: "in_progress",
    checklist: CHECKLIST_TEMPLATE.map((i) => ({ ...i, completed: true })),
    createdAt: at(-10, "12:00"),
    startedAt: at(0, "07:45"),
    estimatedDurationMinutes: 75,
    priority: "Routine",
    anesthesiaType: "General",
  },
];

export const seedEvents: SurgicalEvent[] = [
  { id: "EV-901", caseId: "CASE-2402", patientId: "PT-1031", timestamp: at(0, "07:48"), description: "Anaesthesia started (general)", category: "milestone", source: "audio", confidence: 0.94, status: "confirmed", verifiedBy: "Dr. Imran Qureshi", verifiedAt: at(0, "07:48"), payload: { timer: { kind: "anaesthesia", action: "start" }, step: "Anaesthesia" } },
  { id: "EV-902", caseId: "CASE-2402", patientId: "PT-1031", timestamp: at(0, "07:52"), description: "Cefazolin 2 g IV", category: "medication", source: "audio", confidence: 0.94, status: "confirmed", verifiedBy: "Dr. Imran Qureshi", verifiedAt: at(0, "07:52"), payload: { drug: "cefazolin", dose: 2, unit: "g", route: "IV" } },
  { id: "EV-903", caseId: "CASE-2402", patientId: "PT-1031", timestamp: at(0, "07:56"), description: "Time out completed", category: "milestone", source: "audio", confidence: 0.94, status: "confirmed", verifiedBy: "Nurse Deepak Yadav", verifiedAt: at(0, "07:56"), payload: { step: "Time out" } },
  { id: "EV-904", caseId: "CASE-2402", patientId: "PT-1031", timestamp: at(0, "08:01"), description: "Incision, umbilical port placed", category: "milestone", source: "audio", confidence: 0.94, status: "confirmed", verifiedBy: "Dr. Kavya Rao", verifiedAt: at(0, "08:01"), payload: { timer: { kind: "incision", action: "start" }, step: "Port placement" } },
  { id: "EV-905", caseId: "CASE-2402", patientId: "PT-1031", timestamp: at(0, "08:04"), description: "Pneumoperitoneum at 12 mmHg", category: "milestone", source: "audio", confidence: 0.94, status: "confirmed", verifiedBy: "Dr. Kavya Rao", verifiedAt: at(0, "08:04"), payload: { step: "Pneumoperitoneum" } },
  { id: "EV-906", caseId: "CASE-2402", patientId: "PT-1031", timestamp: at(0, "08:19"), description: "Critical view of safety achieved", category: "milestone", source: "audio", confidence: 0.94, status: "confirmed", verifiedBy: "Dr. Kavya Rao", verifiedAt: at(0, "08:19"), payload: { step: "Calot's triangle dissection" } },
  { id: "EV-907", caseId: "CASE-2402", patientId: "PT-1031", timestamp: at(0, "08:24"), description: "Cystic duct and artery clipped and divided", category: "instrument_usage", source: "audio", confidence: 0.94, status: "confirmed", verifiedBy: "Dr. Kavya Rao", verifiedAt: at(0, "08:24"), payload: { step: "Clip and divide cystic duct and artery" } },
  { id: "EV-908", caseId: "CASE-2402", patientId: "PT-1031", timestamp: at(0, "08:28"), description: "Ondansetron 4 mg IV", category: "medication", source: "audio", confidence: 0.88, status: "pending", transcript: "Ondansetron four milligrams going in.", payload: { drug: "ondansetron", dose: 4, unit: "mg", route: "IV" } },
];

export const seedNotes: OperativeNote[] = [];

export const seedRooms: OrRoom[] = [
  { id: "OR-1", label: "Operating Room 1", status: "in_use", currentCaseId: "CASE-2402" },
  { id: "OR-2", label: "Operating Room 2", status: "available" },
  { id: "OR-3", label: "Operating Room 3", status: "in_use", currentCaseId: "CASE-2401" },
  { id: "OR-4", label: "Operating Room 4", status: "available" },
  { id: "OR-5", label: "Operating Room 5", status: "available" },
];

export const seedNotifications: AppNotification[] = [];

/** Aggregated demonstration metrics for dashboards and reports. */
export const analyticsSeries = {
  weeklyCases: [
    { day: "Mon", scheduled: 9, completed: 8 },
    { day: "Tue", scheduled: 12, completed: 11 },
    { day: "Wed", scheduled: 10, completed: 10 },
    { day: "Thu", scheduled: 14, completed: 12 },
    { day: "Fri", scheduled: 11, completed: 10 },
    { day: "Sat", scheduled: 5, completed: 5 },
    { day: "Sun", scheduled: 4, completed: 3 },
  ],
  durations: [
    { week: "W-5", minutes: 118 },
    { week: "W-4", minutes: 112 },
    { week: "W-3", minutes: 109 },
    { week: "W-2", minutes: 104 },
    { week: "W-1", minutes: 98 },
    { week: "This week", minutes: 94 },
  ],
  eventMix: [
    { name: "Milestones", value: 38 },
    { name: "Instruments", value: 26 },
    { name: "Medication", value: 17 },
    { name: "Implants", value: 9 },
    { name: "Deviations", value: 6 },
    { name: "Unexpected", value: 4 },
  ],
  documentation: [
    { week: "W-5", approved: 8, pending: 3 },
    { week: "W-4", approved: 10, pending: 2 },
    { week: "W-3", approved: 9, pending: 4 },
    { week: "W-2", approved: 12, pending: 2 },
    { week: "W-1", approved: 11, pending: 3 },
    { week: "This week", approved: 6, pending: 2 },
  ],
};
