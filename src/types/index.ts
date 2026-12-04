export type Gender = "Female" | "Male" | "Other";

export type BloodGroup = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";

export type PatientStatus = "active" | "inactive" | "admitted";

export type AllergySeverity = "mild" | "moderate" | "severe";

export interface Allergy {
  id: string;
  allergen: string;
  severity: AllergySeverity;
  reaction: string;
  notedAt: string;
}

export type ConditionStatus = "managed" | "controlled" | "monitoring" | "resolved";

export interface MedicalCondition {
  id: string;
  name: string;
  diagnosedAt: string;
  status: ConditionStatus;
}

export interface Medication {
  id: string;
  name: string;
  dose: string;
  frequency: string;
  route: string;
  active: boolean;
}

export interface PastSurgery {
  id: string;
  procedure: string;
  date: string;
  surgeon: string;
}

export type DocumentStatus = "uploaded" | "extracted" | "verified";

export interface PatientDocument {
  id: string;
  name: string;
  uploadedAt: string;
  sizeKb: number;
  status: DocumentStatus;
  extractedSummary?: string;
}

export interface AiBriefing {
  summary: string;
  generatedAt: string;
  reviewed: boolean;
}

export interface Patient {
  id: string;
  name: string;
  dob: string;
  gender: Gender;
  bloodGroup: BloodGroup;
  phone: string;
  email: string;
  status: PatientStatus;
  allergies: Allergy[];
  conditions: MedicalCondition[];
  medications: Medication[];
  medicalHistory: string;
  pastSurgeries: PastSurgery[];
  documents: PatientDocument[];
  aiBriefing?: AiBriefing;
  weightKg?: number;
  mrn?: string;
  updatedAt: string;
}

export type CaseStatus = "scheduled" | "in_progress" | "completed" | "cancelled";

export type CasePriority = "Routine" | "Urgent" | "Emergency";

export interface TeamMember {
  id: string;
  name: string;
  role: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  completed: boolean;
  required: boolean;
  doneBy?: string;
  doneAt?: string;
}

export interface SurgicalCase {
  id: string;
  patientId: string;
  procedure: string;
  scheduledAt: string;
  orRoom: string;
  surgeon: string;
  anesthesiologist: string;
  team: TeamMember[];
  plannedInstruments: string[];
  plannedMedicines: string[];
  plannedImplants: string[];
  notes: string;
  status: CaseStatus;
  checklist: ChecklistItem[];
  createdAt: string;
  startedAt?: string;
  endedAt?: string;
  estimatedDurationMinutes?: number;
  priority?: CasePriority;
  anesthesiaType?: string;
  planSteps?: string[];
  plan?: CasePlan;
  stepIndex?: number;
  readiness?: Readiness;
}

export type EventCategory =
  | "note"
  | "instrument_request"
  | "instrument_usage"
  | "medication"
  | "implant"
  | "milestone"
  | "deviation"
  | "unexpected"
  | "duration"
  | "surgical_milestone"
  | "medication_administered"
  | "implant_placed"
  | "protocol_deviation"
  | "device";

export type EventSource = "audio" | "visual" | "video" | "manual" | "telemetry" | "label" | "system";

export type EventStatus = "pending" | "confirmed" | "rejected";

export interface SurgicalEvent {
  id: string;
  caseId: string;
  patientId: string;
  timestamp: string;
  description: string;
  category: EventCategory;
  source: EventSource;
  confidence: number;
  status: EventStatus;
  transcript?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  notes?: string;
  payload?: EventPayload;
  createdBy?: string;
  revision?: number;
  rejectReason?: string;
  alertIds?: string[];
}

export type DocumentationStatus = "draft" | "in_review" | "approved";

export interface NoteSection {
  id: string;
  title: string;
  content: string;
  sourceEventIds?: string[];
}

export interface OperativeNote {
  id: string;
  caseId: string;
  patientId: string;
  status: DocumentationStatus;
  sections: NoteSection[];
  updatedAt: string;
  submittedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  author?: string;
  checkFlags?: NoteFlag[];
  generatedAt?: string;
}

export interface SessionUser {
  id: string;
  name: string;
  role: string;
  email: string;
  department: string;
  hospital: string;
}

export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  at: string;
  read: boolean;
  href?: string;
  body?: string;
  createdAt?: string;
}

export type OrRoomStatus = "available" | "in_use" | "preparation" | "cleaning" | "maintenance";

export interface OrRoom {
  id: string;
  label: string;
  status: OrRoomStatus;
  currentCaseId?: string;
}

export interface NewPatientInput {
  name: string;
  dob: string;
  gender: Gender;
  bloodGroup: BloodGroup;
  phone: string;
  email: string;
  status: PatientStatus;
  allergies: Allergy[];
  conditions: MedicalCondition[];
  medications: Medication[];
  medicalHistory: string;
  pastSurgeries: PastSurgery[];
}

export interface NewCaseInput {
  patientId: string;
  procedure: string;
  scheduledAt: string;
  orRoom: string;
  surgeon: string;
  anesthesiologist: string;
  team: TeamMember[];
  plannedInstruments?: string[];
  plannedMedicines?: string[];
  plannedImplants?: string[];
  notes: string;
  estimatedDurationMinutes?: number;
  priority?: CasePriority;
  anesthesiaType?: string;
  equipment?: string[];
}

export interface NewEventInput {
  caseId: string;
  patientId?: string;
  description: string;
  category: EventCategory;
  source: EventSource;
  confidence: number;
  transcript?: string;
  status?: EventStatus;
}

export const EVENT_CATEGORY_LABELS: Record<EventCategory, string> = {
  device: "Device",
  instrument_request: "Instrument Request",
  instrument_usage: "Instrument Usage",
  medication: "Medication Administered",
  medication_administered: "Medication Administered",
  implant: "Implant Placement",
  implant_placed: "Implant Placement",
  milestone: "Surgical Milestone",
  surgical_milestone: "Surgical Milestone",
  deviation: "Protocol Deviation",
  protocol_deviation: "Protocol Deviation",
  unexpected: "Unexpected Event",
  duration: "Duration-Based Metric",
  note: "Surgeon's note",
};

export const CASE_STATUS_LABELS: Record<CaseStatus, string> = {
  scheduled: "Scheduled",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const DOC_STATUS_LABELS: Record<DocumentationStatus, string> = {
  draft: "Draft",
  in_review: "In review",
  approved: "Approved",
};

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  pending: "Pending verification",
  confirmed: "Confirmed",
  rejected: "Rejected",
};

export const CHECKLIST_TEMPLATE: ReadonlyArray<{ id: string; label: string; required: boolean }> = [
  { id: "identity", label: "Patient identity confirmed", required: true },
  { id: "consent", label: "Consent documented", required: true },
  { id: "procedure", label: "Procedure confirmed", required: true },
  { id: "allergy", label: "Allergies reviewed", required: true },
  { id: "imaging", label: "Imaging reviewed", required: true },
  { id: "equipment", label: "Required equipment available", required: true },
  { id: "anesthesia", label: "Anesthesia plan reviewed", required: true },
  { id: "site", label: "Surgical site verification", required: true },
];

// ---- Backend types ----
export type MedicineUnit = "mg" | "g" | "mcg" | "units" | "ml";
export type MedicineRoute = "IV" | "IM" | "SC" | "PO" | "topical" | "intra-articular" | "intrathecal";
export interface PlannedMedicine {
  name: string; // generic, lowercase: "vancomycin"
  dose: number;
  unit: MedicineUnit;
  route: MedicineRoute;
  timing: "pre_incision" | "intra_op" | "post_op";
  note?: string;
}
export type ImplantComponent = "femoral" | "tibial" | "insert" | "patella";
export interface PlannedImplant {
  component: ImplantComponent;
  size: string; // "5" or "10 mm"
  manufacturer?: string;
  ref?: string;
}
export interface CasePlan {
  steps: string[];
  medicines: PlannedMedicine[];
  implants: PlannedImplant[];
  instruments: string[];
  tourniquetPressure?: number;
  tourniquetLimitMin: number;
}
export interface Readiness {
  state: "ready" | "blocked";
  reasons: string[];
}
export interface EventPayload {
  drug?: string;
  dose?: number;
  unit?: MedicineUnit;
  route?: MedicineRoute;
  component?: ImplantComponent;
  size?: string;
  lot?: string;
  ref?: string;
  expiry?: string;
  timer?: { kind: TimerKind; action: "start" | "stop" };
  step?: string;
  deviationReason?: string;
  /** tray camera ID of an instrument, e.g. "I-03" */
  instrument?: string;
}
export type TimerKind = "anaesthesia" | "incision" | "tourniquet";
export interface CaseTimer {
  id: number;
  caseId: string;
  kind: TimerKind;
  startedAt: string;
  stoppedAt?: string;
}
export interface ClockState {
  anchorReal: number;
  anchorDemo: number;
  speed: number;
}
export type AlertSeverity = "info" | "warning" | "critical";
export type AlertRule =
  | "allergy" | "drug_unknown" | "dose_range" | "plan_drug" | "plan_implant" | "implant_expiry"
  | "antibiotic_timing" | "antibiotic_redose" | "tourniquet_time" | "readiness" | "instrument_count" | "instrument_order" | "instrument_layout";
export interface Alert {
  id: string;
  caseId: string;
  rule: AlertRule;
  severity: AlertSeverity;
  title: string;
  detail: string;
  eventId?: string;
  status: "open" | "acknowledged" | "resolved";
  needsReason: boolean;
  ackBy?: string;
  ackAt?: string;
  ackReason?: string;
  createdAt: string;
  dedupeKey?: string;
}
/** One instrument the tray camera tracks; `id` is its marker number (shown as I-01). */
export interface TrayItem {
  id: number; name: string; onTray: boolean; since: string; uses: number; missed: number;
  /** where its tag was at the count in, and where the camera sees it now (picture pixels) */
  home?: [number, number]; at?: [number, number];
  /** false while it is moving (a hand is carrying it): not judged as out of place until it settles */
  still?: boolean;
}
/** Instrument tracking for a case: counted in before surgery, watched during it, counted out after. */
export interface Tray {
  caseId: string;
  countInAt: string;
  countInBy: string;
  items: TrayItem[];
  /** first use of each instrument, in order */
  order: { id: number; name: string; at: string }[];
  /** every time an instrument left the tray or came back (latest 500) */
  log?: { id: number; action: "taken" | "returned"; at: string }[];
  countOutAt?: string;
  countOutBy?: string;
  missing?: number[];
  /** back on the tray at the count out, but not where it was at the count in */
  misplaced?: number[];
}
export interface WhoChecklist {
  caseId: string;
  kind: "sign_in" | "time_out" | "sign_out";
  answers: Record<string, { value: boolean | string; by: string; at: string }>;
  completedBy?: string;
  completedAt?: string;
}
export interface NoteFlag {
  sectionId: string;
  text: string;
  problem: string;
  resolved: boolean;
  resolvedReason?: string;
}
export type ActorRole = "surgeon" | "anaesthetist" | "scrub_nurse" | "circulating_nurse" | "admin";
export interface Actor {
  name: string;
  role: ActorRole;
}
export interface AppState {
  rev: number;
  now: string;
  clock: ClockState;
  patients: Patient[];
  rooms: OrRoom[];
  cases: SurgicalCase[];
  events: SurgicalEvent[];
  alerts: Alert[];
  timers: CaseTimer[];
  checklists: WhoChecklist[];
  trays: Tray[];
  notes: OperativeNote[];
  notifications: AppNotification[];
  aiMode: "live" | "demo";
  aiError?: { at: string; kind: string; error: string };
}

export interface AiSource {
  kind: "patient" | "plan" | "event" | "timer" | "checklist";
  id: string;
  label: string;
}
export interface AskResult {
  answer: string;
  spoken: string;
  found: boolean;
  sources: AiSource[];
  ms: number;
}
