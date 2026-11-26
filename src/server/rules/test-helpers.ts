import type { Alert, CaseTimer, Patient, SurgicalCase, SurgicalEvent } from "@/types";
import { KNEE_TEMPLATE } from "./templates.ts";
import type { RuleContext } from "./types.ts";

export const DAY = "2026-11-22";
export const at = (hhmm: string) => new Date(`${DAY}T${hhmm}:00`);

export const ravi = {
  id: "PT-RK01", name: "Ravi Kumar", weightKg: 78,
  allergies: [{ id: "AL-RK1", allergen: "Penicillin", severity: "severe", reaction: "Anaphylaxis", notedAt: "2011-03-01" }],
} as unknown as Patient;

let n = 0;
export function med(description: string, hhmm = "09:00", extra: Partial<SurgicalEvent> = {}): SurgicalEvent {
  return { id: `EV-T${++n}`, caseId: "CASE-RK01", patientId: "PT-RK01", timestamp: at(hhmm).toISOString(), description, category: "medication",
    source: "manual", confidence: 1, status: "confirmed", revision: 1, ...extra } as SurgicalEvent;
}
export const implant = (description: string, hhmm = "10:00") => med(description, hhmm, { category: "implant" });
export const incision = (hhmm: string) => med("Incision", hhmm, { category: "milestone", payload: { step: "Incision" } });

export function ctx(over: { patient?: Patient; events?: SurgicalEvent[]; timers?: CaseTimer[]; alerts?: Alert[]; now?: string; stepIndex?: number; status?: SurgicalCase["status"]; plan?: SurgicalCase["plan"] } = {}): RuleContext {
  return {
    patient: over.patient ?? ravi,
    surgicalCase: { id: "CASE-RK01", status: over.status ?? "in_progress", stepIndex: over.stepIndex ?? 0, plan: "plan" in over ? over.plan : KNEE_TEMPLATE, checklist: [] } as unknown as SurgicalCase,
    events: over.events ?? [], timers: over.timers ?? [], alerts: over.alerts ?? [], now: at(over.now ?? "09:00"),
  };
}
