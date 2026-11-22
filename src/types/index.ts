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
}

export type EventCategory =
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
  | "protocol_deviation";

export type EventSource = "audio" | "visual" | "video" | "manual" | "telemetry";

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
}

export type DocumentationStatus = "draft" | "in_review" | "approved";

export interface NoteSection {
  id: string;
  title: string;
  content: string;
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
