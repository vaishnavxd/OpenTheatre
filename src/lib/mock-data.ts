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

function at(dayOffset: number, time: string): string {
  const d = new Date(DEMO_NOW);
  d.setDate(d.getDate() + dayOffset);
  const [h, m] = time.split(":").map(Number);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

function checklist(completed: string[]) {
  return CHECKLIST_TEMPLATE.map((item) => ({
    ...item,
    completed: completed.includes(item.id),
  }));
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
    id: "PT-1024",
    name: "Margaret Thompson",
    dob: "1957-03-14",
    gender: "Female",
    bloodGroup: "O+",
    phone: "+44 20 7946 1024",
    email: "m.thompson@example-demo.org",
    status: "admitted",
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
      { id: "MD-1", name: "Metformin", dose: "500 mg", frequency: "Twice daily", route: "Oral", active: true },
      { id: "MD-2", name: "Amlodipine", dose: "5 mg", frequency: "Once daily", route: "Oral", active: true },
      { id: "MD-3", name: "Paracetamol", dose: "1 g", frequency: "As required", route: "Oral", active: true },
    ],
    medicalHistory:
      "Long-standing hypertension and type 2 diabetes, both well controlled. Progressive right knee osteoarthritis with reduced mobility over 18 months. No prior adverse events under anaesthesia.",
    pastSurgeries: [
      { id: "PS-1", procedure: "Total hip replacement (left)", date: "2019-04-15", surgeon: "Mr. R. Miller" },
      { id: "PS-2", procedure: "Appendectomy", date: "2005-02-20", surgeon: "Ms. S. Jenkins" },
    ],
    documents: [
      {
        id: "DOC-P1",
        name: "Right-knee-MRI-2026-10-18.pdf",
        uploadedAt: at(-30, "14:20"),
        sizeKb: 1840,
        status: "verified",
        extractedSummary: "Severe medial compartment narrowing. Full-thickness cartilage loss. No ligamentous injury.",
      },
      {
        id: "DOC-P2",
        name: "Pre-op-blood-panel-2026-11-15.pdf",
        uploadedAt: at(-7, "09:12"),
        sizeKb: 320,
        status: "extracted",
        extractedSummary: "HbA1c 7.1%. Creatinine 88 µmol/L. Potassium 4.2 mmol/L. Hb 121 g/L.",
      },
    ],
    aiBriefing: {
      summary:
        "68-year-old female admitted for right total knee replacement. Severe penicillin allergy — avoid beta-lactams; latex precautions required. Diabetes moderately controlled (HbA1c 7.1%), continue metformin hold per protocol. Hypertension stable on amlodipine. Prior left hip replacement under general anaesthesia without complication. MRI confirms tricompartmental osteoarthritis.",
      generatedAt: at(-1, "16:45"),
      reviewed: false,
    },
    updatedAt: at(-1, "16:45"),
  },
  {
    id: "PT-1027",
    name: "Harold Bennett",
    dob: "1949-01-09",
    gender: "Male",
    bloodGroup: "AB+",
    phone: "+44 20 7946 1027",
    email: "h.bennett@example-demo.org",
    status: "admitted",
    allergies: [{ id: "AL-4", allergen: "Sulfonamides", severity: "moderate", reaction: "Rash", notedAt: "2008-11-30" }],
    conditions: [
      { id: "CD-6", name: "Coronary artery disease", diagnosedAt: "2014-02-17", status: "managed" },
      { id: "CD-7", name: "Atrial fibrillation", diagnosedAt: "2017-09-04", status: "controlled" },
      { id: "CD-8", name: "Chronic kidney disease (stage 2)", diagnosedAt: "2021-04-11", status: "monitoring" },
    ],
    medications: [
      { id: "MD-5", name: "Bisoprolol", dose: "5 mg", frequency: "Once daily", route: "Oral", active: true },
      { id: "MD-6", name: "Apixaban", dose: "5 mg", frequency: "Twice daily", route: "Oral", active: true },
      { id: "MD-7", name: "Atorvastatin", dose: "40 mg", frequency: "Once nightly", route: "Oral", active: true },
    ],
    medicalHistory:
      "Triple-vessel coronary artery disease awaiting bypass grafting. Permanent atrial fibrillation anticoagulated with apixaban; bridging plan documented. Stage 2 CKD with stable creatinine.",
    pastSurgeries: [{ id: "PS-3", procedure: "Coronary angioplasty", date: "2018-03-22", surgeon: "Dr. P. Anand" }],
    documents: [
      {
        id: "DOC-P4",
        name: "Coronary-angiogram-2026-10-29.pdf",
        uploadedAt: at(-24, "08:55"),
        sizeKb: 2210,
        status: "verified",
        extractedSummary: "LAD 80% stenosis, RCA 70% stenosis, circumflex 60% stenosis. LVEF 48%.",
      },
      {
        id: "DOC-P5",
        name: "Echocardiogram-2026-11-06.pdf",
        uploadedAt: at(-16, "13:25"),
        sizeKb: 980,
        status: "uploaded",
      },
    ],
    aiBriefing: {
      summary:
        "76-year-old male scheduled for coronary artery bypass grafting. Triple-vessel disease with LVEF 48%. Atrial fibrillation on apixaban — confirm peri-operative anticoagulation bridging. Sulfonamide allergy. CKD stage 2; dose-check renally cleared drugs.",
      generatedAt: at(-1, "09:30"),
      reviewed: true,
    },
    updatedAt: at(-1, "09:30"),
  },
  {
    id: "PT-1029",
    name: "Marcus Lee",
    dob: "2001-09-30",
    gender: "Male",
    bloodGroup: "A+",
    phone: "+44 20 7946 1029",
    email: "m.lee@example-demo.org",
    status: "active",
    allergies: [{ id: "AL-5", allergen: "Latex", severity: "mild", reaction: "Local irritation", notedAt: "2016-07-19" }],
    conditions: [{ id: "CD-10", name: "ACL rupture (left knee)", diagnosedAt: "2026-08-14", status: "monitoring" }],
    medications: [{ id: "MD-9", name: "Ibuprofen", dose: "400 mg", frequency: "As required", route: "Oral", active: true }],
    medicalHistory: "Sports injury with complete ACL rupture confirmed on MRI. Prehabilitation completed.",
    pastSurgeries: [],
    documents: [
      {
        id: "DOC-P6",
        name: "Left-knee-MRI-2026-08-20.pdf",
        uploadedAt: at(-94, "10:40"),
        sizeKb: 1560,
        status: "verified",
        extractedSummary: "Complete ACL tear. Grade 1 MCL sprain. No meniscal tear.",
      },
    ],
    updatedAt: at(-11, "14:10"),
  },
];

export const seedCases: SurgicalCase[] = [
  {
    id: "CASE-RK01",
    patientId: "PT-RK01",
    procedure: "Total knee replacement (right)",
    scheduledAt: at(0, "09:00"),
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
    checklist: checklist(["identity", "procedure", "allergy", "imaging", "equipment", "anesthesia"]),
    createdAt: at(-7, "11:00"),
    estimatedDurationMinutes: 150,
    priority: "Routine",
    anesthesiaType: "Spinal with sedation",
  },
  {
    id: "CASE-2401",
    patientId: "PT-1024",
    procedure: "Total knee replacement (right)",
    scheduledAt: at(0, "07:10"),
    orRoom: "OR-3",
    surgeon: "Dr. Marcus Webb",
    anesthesiologist: "Dr. Elena Rodriguez",
    team: [
      { id: "TM-1", name: "Dr. Marcus Webb", role: "Lead surgeon" },
      { id: "TM-2", name: "Dr. Sarah Johnson", role: "Assistant surgeon" },
      { id: "TM-3", name: "Nurse Maria Garcia", role: "Circulating nurse" },
      { id: "TM-4", name: "Nurse Tom Fletcher", role: "Scrub nurse" },
      { id: "TM-5", name: "Dr. Elena Rodriguez", role: "Anaesthesiologist" },
    ],
    plannedInstruments: [
      "Oscillating saw",
      "Rasp motor",
      "Femoral cutting guide",
      "Tibial cutting guide",
      "Trial components (sizes 2–5)",
      "Tourniquet",
    ],
    plannedMedicines: ["Clindamycin 900 mg IV (penicillin allergy)", "Tranexamic acid 1 g IV", "Fentanyl 100 µg IV", "Morphine 5 mg IV"],
    plannedImplants: ["Tibial component — size 3", "Femoral component — size 4", "Patellar button — size 2"],
    notes: "Latex-free theatre. Avoid beta-lactam antibiotics. Cemented posterior-stabilised prosthesis.",
    status: "in_progress",
    checklist: checklist(["identity", "allergy", "history", "reports", "plan", "instruments", "equipment"]),
    createdAt: at(-14, "10:00"),
    startedAt: at(0, "07:10"),
  },
  {
    id: "CASE-2402",
    patientId: "PT-1027",
    procedure: "Coronary artery bypass grafting",
    scheduledAt: at(0, "11:30"),
    orRoom: "OR-1",
    surgeon: "Dr. Elena Rodriguez",
    anesthesiologist: "Dr. Samuel Osei",
    team: [
      { id: "TM-10", name: "Dr. Elena Rodriguez", role: "Lead surgeon" },
      { id: "TM-11", name: "Dr. Peter Anand", role: "Assistant surgeon" },
      { id: "TM-12", name: "Nurse Rachel Green", role: "Circulating nurse" },
      { id: "TM-13", name: "Dr. Samuel Osei", role: "Anaesthesiologist" },
    ],
    plannedInstruments: ["Sternal saw", "Cardiac retractor", "Vessel harvest set", "Cardiopulmonary bypass circuit"],
    plannedMedicines: ["Heparin 300 IU/kg", "Protamine sulfate", "Cefazolin 2 g IV"],
    plannedImplants: [],
    notes: "Bridging anticoagulation plan documented. Confirm blood products available.",
    status: "scheduled",
    checklist: checklist(["identity", "consent", "procedure", "allergy", "imaging", "equipment", "anesthesia", "site"]),
    createdAt: at(-20, "09:10"),
  },
  {
    id: "CASE-2403",
    patientId: "PT-1029",
    procedure: "ACL reconstruction (left)",
    scheduledAt: at(0, "14:00"),
    orRoom: "OR-2",
    surgeon: "Dr. Christopher Davis",
    anesthesiologist: "Dr. Priya Nair",
    team: [
      { id: "TM-14", name: "Dr. Christopher Davis", role: "Lead surgeon" },
      { id: "TM-15", name: "Dr. Sarah Johnson", role: "Assistant surgeon" },
      { id: "TM-16", name: "Nurse Maria Garcia", role: "Circulating nurse" },
      { id: "TM-17", name: "Dr. Priya Nair", role: "Anaesthesiologist" },
    ],
    plannedInstruments: ["Arthroscope 30°", "ACL drill guide", "Hamstring harvest set", "Shavers and burrs"],
    plannedMedicines: ["Cefazolin 2 g IV", "Bupivacaine 0.5%", "Fentanyl 100 µg IV"],
    plannedImplants: ["Hamstring autograft", "Bioabsorbable interference screws"],
    notes: "Latex precautions. Day-case pathway if pain controlled.",
    status: "scheduled",
    checklist: checklist(["identity", "procedure", "allergy", "imaging", "equipment", "anesthesia"]),
    createdAt: at(-8, "11:45"),
  },
];

export const seedEvents: SurgicalEvent[] = [
  { id: "EV-1000", caseId: "CASE-2401", patientId: "PT-1024", timestamp: at(0, "07:05"), description: "Clindamycin 900 mg IV given", category: "medication", source: "audio", confidence: 0.95, status: "confirmed", transcript: "Clindamycin nine hundred going in.", verifiedBy: "Dr. Elena Rodriguez", verifiedAt: at(0, "07:06"), payload: { drug: "clindamycin", dose: 900, unit: "mg", route: "IV" } },
  // CASE-2401 — in progress
  { id: "EV-1001", caseId: "CASE-2401", patientId: "PT-1024", timestamp: at(0, "07:12"), description: "Spinal anaesthesia administered", category: "medication", source: "audio", confidence: 0.96, status: "confirmed", transcript: "Spinal anaesthetic going in now, patient comfortable.", verifiedBy: "Dr. Elena Rodriguez", verifiedAt: at(0, "07:14") },
  { id: "EV-1002", caseId: "CASE-2401", patientId: "PT-1024", timestamp: at(0, "07:18"), description: "WHO surgical safety checklist completed", category: "milestone", source: "manual", confidence: 1, status: "confirmed", verifiedBy: "Nurse Maria Garcia", verifiedAt: at(0, "07:18") },
  { id: "EV-1003", caseId: "CASE-2401", patientId: "PT-1024", timestamp: at(0, "07:24"), description: "Tourniquet applied to right thigh", category: "instrument_usage", source: "visual", confidence: 0.93, status: "confirmed", verifiedBy: "Dr. Marcus Webb", verifiedAt: at(0, "07:26"), payload: { timer: { kind: "tourniquet", action: "start" }, step: "Tourniquet on" } },
  { id: "EV-1004", caseId: "CASE-2401", patientId: "PT-1024", timestamp: at(0, "07:31"), description: "Skin incision made — midline approach", category: "milestone", source: "visual", confidence: 0.97, status: "confirmed", verifiedBy: "Dr. Marcus Webb", verifiedAt: at(0, "07:33"), payload: { timer: { kind: "incision", action: "start" }, step: "Incision" } },
  { id: "EV-1005", caseId: "CASE-2401", patientId: "PT-1024", timestamp: at(0, "07:38"), description: "Medial parapatellar arthrotomy performed", category: "milestone", source: "audio", confidence: 0.91, status: "confirmed", transcript: "Opening the joint through a medial parapatellar approach.", verifiedBy: "Dr. Marcus Webb", verifiedAt: at(0, "07:40") },
  { id: "EV-1006", caseId: "CASE-2401", patientId: "PT-1024", timestamp: at(0, "07:47"), description: "Oscillating saw requested", category: "instrument_request", source: "audio", confidence: 0.89, status: "confirmed", transcript: "Saw please, oscillating blade.", verifiedBy: "Nurse Tom Fletcher", verifiedAt: at(0, "07:48") },
  { id: "EV-1007", caseId: "CASE-2401", patientId: "PT-1024", timestamp: at(0, "07:55"), description: "Distal femoral resection completed", category: "milestone", source: "visual", confidence: 0.95, status: "confirmed", verifiedBy: "Dr. Marcus Webb", verifiedAt: at(0, "07:57") },
  { id: "EV-1008", caseId: "CASE-2401", patientId: "PT-1024", timestamp: at(0, "08:03"), description: "Tranexamic acid 1 g IV administered", category: "medication", source: "audio", confidence: 0.94, status: "confirmed", transcript: "Giving tranexamic acid one gram.", verifiedBy: "Dr. Elena Rodriguez", verifiedAt: at(0, "08:05"), payload: { drug: "tranexamic acid", dose: 1, unit: "g", route: "IV" } },
  { id: "EV-1009", caseId: "CASE-2401", patientId: "PT-1024", timestamp: at(0, "08:11"), description: "Trial femoral component size 4 inserted", category: "implant", source: "visual", confidence: 0.88, status: "pending", transcript: "Trial four feels stable, checking range.", payload: { component: "femoral", size: "4", step: "Trial and sizing" } },
  { id: "EV-1010", caseId: "CASE-2401", patientId: "PT-1024", timestamp: at(0, "08:18"), description: "Cement mixing begun", category: "instrument_usage", source: "audio", confidence: 0.81, status: "pending", transcript: "Start the cement, please." },
  { id: "EV-1011", caseId: "CASE-2401", patientId: "PT-1024", timestamp: at(0, "08:23"), description: "Minor bleeding at lateral genicular artery", category: "unexpected", source: "visual", confidence: 0.74, status: "pending", transcript: "Small bleed laterally — suction and diathermy." },
  { id: "EV-1012", caseId: "CASE-2401", patientId: "PT-1024", timestamp: at(0, "08:28"), description: "Tibial component size 3 cemented", category: "implant", source: "visual", confidence: 0.86, status: "pending", transcript: "Tibial three going in with cement.", payload: { component: "tibial", size: "3", step: "Cementing and implants" } },




];

const SECTION_TITLES = [
  "Patient information",
  "Procedure details",
  "Surgical team",
  "Pre-operative diagnosis",
  "Post-operative diagnosis",
  "Procedure summary",
  "Instruments and implants",
  "Medication records",
  "Important surgical events",
  "Complications",
  "Post-operative notes",
] as const;

function sections(content: Partial<Record<(typeof SECTION_TITLES)[number], string>>): OperativeNote["sections"] {
  return SECTION_TITLES.map((title, index) => ({
    id: `s${index + 1}`,
    title,
    content: content[title] ?? "",
  }));
}

export const seedNotes: OperativeNote[] = [
  {
    id: "NOTE-304",
    caseId: "CASE-2401",
    patientId: "PT-1024",
    status: "draft",
    sections: sections({
      "Patient information":
        "Margaret Thompson, 69-year-old female (PT-1024). Blood group O+. Allergies: penicillin (severe, anaphylaxis) and latex (moderate).",
      "Procedure details": "Total knee replacement (right) in progress.",
      "Surgical team":
        "Lead surgeon: Dr. Marcus Webb. Assistant: Dr. Sarah Johnson. Anaesthesiologist: Dr. Elena Rodriguez. Scrub nurse: Tom Fletcher.",
      "Pre-operative diagnosis": "Severe tricompartmental osteoarthritis of the right knee.",
      "Post-operative diagnosis": "",
      "Procedure summary": "",
      "Instruments and implants": "",
      "Medication records": "",
      "Important surgical events": "",
      "Complications": "",
      "Post-operative notes": "",
    }),
    updatedAt: at(0, "08:10"),
  },
];

export const seedRooms: OrRoom[] = [
  { id: "OR-1", label: "Operating Room 1", status: "available" },
  { id: "OR-2", label: "Operating Room 2", status: "cleaning" },
  { id: "OR-3", label: "Operating Room 3", status: "in_use", currentCaseId: "CASE-2401" },
  { id: "OR-4", label: "Operating Room 4", status: "available" },
  { id: "OR-5", label: "Operating Room 5", status: "available" },
];

export const seedNotifications: AppNotification[] = [
  {
    id: "NT-1",
    title: "Unverified events require review",
    detail: "CASE-2401 has 4 AI-detected events awaiting confirmation.",
    at: at(0, "08:24"),
    read: false,
    href: "/event-timeline",
  },
  {
    id: "NT-2",
    title: "Pre-operative checklist incomplete",
    detail: "CASE-RK01 has 2 of 8 checklist items outstanding.",
    at: at(0, "08:05"),
    read: false,
    href: "/planning/CASE-RK01",
  },
];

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
