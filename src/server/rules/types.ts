import type { Alert, AlertRule, AlertSeverity, CaseTimer, Patient, SurgicalCase, SurgicalEvent } from "@/types";

export interface RuleHit {
  rule: AlertRule;
  severity: AlertSeverity;
  title: string;
  detail: string;
  needsReason: boolean;
  /** same situation, same key: running the rules twice never raises a second alert */
  dedupeKey: string;
  eventId?: string;
}

export interface RuleContext {
  patient: Patient;
  surgicalCase: SurgicalCase;
  events: SurgicalEvent[]; // CONFIRMED events for this case, oldest first
  timers: CaseTimer[];
  alerts: Alert[];
  now: Date; // demo time, passed in: rules never read the clock
}
