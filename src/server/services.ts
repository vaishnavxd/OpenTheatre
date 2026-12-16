import "server-only";
import { timerFrom } from "./rules/timers";
import type { DatabaseSync } from "node:sqlite";
import type {
  Actor, Alert, CasePlan, ChecklistItem, EventCategory, EventPayload, EventSource, NewCaseInput, NewPatientInput,
  NoteFlag, NoteSection, OperativeNote, Patient, WhoChecklist, SurgicalCase, SurgicalEvent, TimerKind, Tray,
} from "@/types";
import { CHECKLIST_TEMPLATE } from "@/types";
import { audit, bumpRev, currentRev, db, demoNow, getClock, nextId, resetAll, saveClock, tx } from "./db";
import { publish } from "./bus";
import { HttpError, notFound } from "./http";
import * as repo from "./repo";
import { demoNowMs, freshClock } from "./clock";
import { checkCase, checkEvent, staleAlertKeys, type RuleContext, type RuleHit } from "./rules";
import { computeReadiness } from "./rules/readiness";
import { KNEE_TEMPLATE, planStrings } from "./rules/templates";
import { medicineOf } from "./rules/parse";
import { QUESTIONS, WHO_LABEL, type WhoKind } from "./who";
import { warmUp } from "./ai/engine";
import { buildRecord } from "./ai/record";
import { allowedFacts, checkNote } from "./rules/note-check";
import { countIn, countOut, label, misplaced as misplacedIds, observe, tag, type Layout } from "./rules/instruments";
import { cameraBase, ensureCamera } from "./camera";

/** Run a write in one transaction, bump the revision, then tell every open screen. */
function write<T extends object>(entities: string[], fn: (d: DatabaseSync) => T & { caseId?: string }): T & { rev: number } {
  const out = tx((d) => ({ ...fn(d), rev: bumpRev(d) }));
  publish({ rev: out.rev, entities, caseId: out.caseId });
  return out;
}
const iso = (d: DatabaseSync) => demoNow(d).toISOString();

// ---------- patients ----------
export function addPatient(actor: Actor, input: NewPatientInput & { weightKg?: number; mrn?: string }) {
  return write(["patients"], (d) => {
    const patient: Patient = { ...input, id: nextId(d, "patients", "PT-"), documents: [], updatedAt: iso(d) };
    repo.savePatient(d, patient);
    audit(d, actor, "patient.add", "patient", patient.id, undefined, patient);
    return { patient };
  });
}
export function updatePatient(actor: Actor, id: string, patch: Partial<Patient>) {
  return write(["patients"], (d) => {
    const before = repo.getPatient(d, id) ?? notFound("Patient", id);
    const patient: Patient = { ...before, ...patch, id, updatedAt: iso(d) };
    repo.savePatient(d, patient);
    audit(d, actor, "patient.update", "patient", id, before, patient);
    return { patient };
  });
}

// ---------- cases ----------
const withPlan = (c: SurgicalCase, plan: CasePlan): SurgicalCase => ({ ...c, plan, ...planStrings(plan) });

export function addCase(actor: Actor, input: NewCaseInput & { plan?: CasePlan }) {
  return write(["cases"], (d) => {
    if (!repo.getPatient(d, input.patientId)) notFound("Patient", input.patientId);
    let c: SurgicalCase = {
      ...input,
      plannedInstruments: input.plannedInstruments ?? [],
      plannedMedicines: input.plannedMedicines ?? [],
      plannedImplants: input.plannedImplants ?? [],
      id: nextId(d, "cases", "CASE-"),
      status: "scheduled",
      checklist: CHECKLIST_TEMPLATE.map((i) => ({ ...i, completed: false })),
      createdAt: iso(d),
      stepIndex: 0,
    };
    const plan = input.plan ?? (/knee/i.test(input.procedure) ? KNEE_TEMPLATE : undefined);
    if (plan) c = withPlan(c, plan);
    repo.saveCase(d, c);
    audit(d, actor, "case.add", "case", c.id, undefined, c);
    return { case: c, caseId: c.id };
  });
}

export function updateCase(actor: Actor, id: string, patch: Partial<SurgicalCase>) {
  return write(["cases", "rooms"], (d) => {
    const before = repo.getCase(d, id) ?? notFound("Case", id);
    const c: SurgicalCase = { ...before, ...patch, id };
    repo.saveCase(d, c);
    audit(d, actor, "case.update", "case", id, before, c);
    return { case: c, caseId: id };
  });
}

export function updatePlan(actor: Actor, id: string, plan: CasePlan) {
  return write(["cases", "alerts"], (d) => {
    const before = repo.getCase(d, id) ?? notFound("Case", id);
    const c = withPlan(before, plan);
    repo.saveCase(d, c);
    audit(d, actor, "plan.update", "case", id, before.plan, plan);
    const alerts = rerunPlanRules(d, actor, c);
    return { case: c, alerts, caseId: id };
  });
}

export function tickChecklist(actor: Actor, caseId: string, itemId: string, done: boolean) {
  return write(["cases", "alerts"], (d) => {
    const before = repo.getCase(d, caseId) ?? notFound("Case", caseId);
    if (!before.checklist.some((i) => i.id === itemId)) notFound("Checklist item", itemId);
    const checklist: ChecklistItem[] = before.checklist.map((i) =>
      i.id === itemId ? { ...i, completed: done, doneBy: done ? actor.name : undefined, doneAt: done ? iso(d) : undefined } : i,
    );
    const c = { ...before, checklist };
    repo.saveCase(d, c);
    audit(d, actor, done ? "checklist.tick" : "checklist.untick", "case", caseId, { itemId }, { itemId, done });
    return { case: c, caseId };
  });
}

export function setSession(actor: Actor, caseId: string, action: "start" | "end", override?: { reason: string }) {
  return write(["cases", "rooms", "events", "timers"], (d) => {
    const before = repo.getCase(d, caseId) ?? notFound("Case", caseId);
    const now = iso(d);
    let c: SurgicalCase;
    if (action === "start") {
      if (before.status === "in_progress") throw new HttpError(409, "conflict", "Case already started");
      const ready = computeReadiness(before, repo.caseAlerts(d, caseId));
      if (ready.state === "blocked" && !override?.reason) throw new HttpError(422, "rule_blocked", "Case is blocked", { reasons: ready.reasons });
      c = { ...before, status: "in_progress", startedAt: now, endedAt: undefined };
      const room = repo.rooms(d).find((r) => r.id === before.orRoom);
      if (room) repo.saveRoom(d, { ...room, status: "in_use", currentCaseId: caseId });
      repo.startTimer(d, caseId, "anaesthesia", now);
      systemEvent(d, caseId, "Case started" + (override ? ` (override: ${override.reason})` : ""), "milestone", now, actor);
    } else {
      if (before.status !== "in_progress") throw new HttpError(409, "conflict", "Case is not in progress");
      const t = repo.getTray(d, caseId); // instruments counted in must all be counted back out before the case ends
      if (t && (!t.countOutAt || t.missing?.length || t.misplaced?.length) && !override?.reason)
        throw new HttpError(422, "rule_blocked", "Instrument count", {
          reasons: !t.countOutAt ? ["Instruments were counted in but not counted out."] : [
            ...(t.missing?.length ? [`Not back on the tray: ${t.missing.map(label).join(", ")}`] : []),
            ...(t.misplaced?.length ? [`Out of place on the tray: ${t.misplaced.map(label).join(", ")}`] : []),
          ],
        });
      c = { ...before, status: "completed", endedAt: now };
      const room = repo.rooms(d).find((r) => r.currentCaseId === caseId);
      if (room) repo.saveRoom(d, { ...room, status: "cleaning", currentCaseId: undefined });
      for (const k of ["anaesthesia", "incision", "tourniquet"] as TimerKind[]) repo.stopTimer(d, caseId, k, now);
      systemEvent(d, caseId, "Case ended", "milestone", now, actor);
    }
    repo.saveCase(d, c);
    audit(d, actor, `case.${action}`, "case", caseId, { status: before.status }, { status: c.status, override });
    return { case: c, caseId };
  });
}

// ---------- events ----------
function systemEvent(d: DatabaseSync, caseId: string, description: string, category: EventCategory, at: string, actor: Actor, payload?: EventPayload): SurgicalEvent {
  const c = repo.getCase(d, caseId)!;
  const ev: SurgicalEvent = {
    id: nextId(d, "events", "EV-"), caseId, patientId: c.patientId, timestamp: at, description, category, source: "system",
    confidence: 1, status: "confirmed", verifiedBy: actor.name, verifiedAt: at, createdBy: actor.name, revision: 1, alertIds: [], payload,
  };
  repo.saveEvent(d, ev);
  return ev;
}

function ruleContext(d: DatabaseSync, caseId: string): RuleContext {
  const surgicalCase = repo.getCase(d, caseId) ?? notFound("Case", caseId);
  const patient = repo.getPatient(d, surgicalCase.patientId) ?? notFound("Patient", surgicalCase.patientId);
  const events = repo.caseEvents(d, caseId).filter((e) => e.status === "confirmed").reverse()
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  return { patient, surgicalCase, events, timers: repo.caseTimers(d, caseId), alerts: repo.caseAlerts(d, caseId), now: demoNow(d) };
}

function raise(d: DatabaseSync, caseId: string, hits: RuleHit[]): Alert[] {
  const made: Alert[] = [];
  for (const h of hits) {
    const a: Alert = {
      id: nextId(d, "alerts", "AL-"), caseId, rule: h.rule, severity: h.severity, title: h.title, detail: h.detail,
      eventId: h.eventId, status: "open", needsReason: h.needsReason, createdAt: iso(d),
    };
    a.dedupeKey = h.dedupeKey;
    const inserted = repo.insertAlert(d, a, h.dedupeKey);
    if (inserted) made.push(inserted);
  }
  return made;
}

/** Time-based rules (tourniquet, antibiotic reminders). Returns the new alerts. */
export function runCaseRules(d: DatabaseSync, caseId: string): Alert[] {
  const ctx = ruleContext(d, caseId);
  const stale = new Set(staleAlertKeys(ctx));
  for (const a of ctx.alerts) if (a.status === "open" && a.dedupeKey && stale.has(a.dedupeKey)) repo.saveAlert(d, { ...a, status: "resolved" });
  return raise(d, caseId, checkCase(ctx));
}

function rerunPlanRules(d: DatabaseSync, actor: Actor, c: SurgicalCase): Alert[] {
  const made: Alert[] = [];
  const ctx = ruleContext(d, c.id);
  for (const ev of ctx.events) made.push(...raise(d, c.id, checkEvent(ctx, ev)));
  made.push(...runCaseRules(d, c.id));
  void actor;
  return made;
}

function applyEventSideEffects(d: DatabaseSync, event: SurgicalEvent) {
  const p = event.payload;
  if (p?.timer) (p.timer.action === "start" ? repo.startTimer : repo.stopTimer)(d, event.caseId, p.timer.kind, event.timestamp);
  if (p?.timer?.action === "stop" && p.timer.kind === "tourniquet") {
    for (const a of repo.caseAlerts(d, event.caseId)) if (a.rule === "tourniquet_time" && a.status === "open") repo.saveAlert(d, { ...a, status: "resolved" });
  }
  const c = repo.getCase(d, event.caseId);
  const steps = c?.plan?.steps ?? c?.planSteps;
  if (c && p?.step && steps) {
    const i = steps.findIndex((s) => s.toLowerCase() === p.step!.toLowerCase());
    if (i >= 0 && (!p.timer || i > (c.stepIndex ?? 0))) repo.saveCase(d, { ...c, stepIndex: i });
    if (p.step.toLowerCase() === "incision") repo.startTimer(d, event.caseId, "incision", event.timestamp);
  }
}

export interface NewEvent {
  category: EventCategory;
  description: string;
  payload?: EventPayload;
  source: EventSource;
  confidence?: number;
  transcript?: string;
  at?: string;
}

/** Shared by the API and the AI listener. Rules run BEFORE the insert so the alerts link to the new event. */
export function createEvent(d: DatabaseSync, actor: Actor, caseId: string, input: NewEvent): { event: SurgicalEvent; alerts: Alert[] } {
  const c = repo.getCase(d, caseId) ?? notFound("Case", caseId);
  const now = demoNow(d);
  const at = input.at ? new Date(input.at) : now;
  if (Number.isNaN(at.getTime()) || at.getTime() > now.getTime() + 60_000) throw new HttpError(400, "invalid_body", "Event time must be a valid time in the past");
  const confirmed = input.source === "manual" || input.source === "system";
  if (!input.payload?.timer) { // "Tourniquet on" typed by hand still runs the timer
    const t = timerFrom(input.description);
    if (t?.timer) input = { ...input, payload: { ...input.payload, timer: t.timer, ...(t.step ? { step: t.step } : {}) } };
  }
  const event: SurgicalEvent = {
    id: nextId(d, "events", "EV-"), caseId, patientId: c.patientId, timestamp: at.toISOString(), description: input.description,
    category: input.category, source: input.source, confidence: input.confidence ?? 1, status: confirmed ? "confirmed" : "pending",
    transcript: input.transcript, payload: input.payload, createdBy: actor.name, revision: 1, alertIds: [],
    ...(confirmed ? { verifiedBy: actor.name, verifiedAt: now.toISOString() } : {}),
  };
  const alerts = raise(d, caseId, checkEvent(ruleContext(d, caseId), event).map((h) => ({ ...h, eventId: event.id })));
  event.alertIds = alerts.map((a) => a.id);
  repo.saveEvent(d, event);
  if (confirmed) {
    // a confirmed manual entry that raised alerts needing a reason is held back as pending until someone confirms with a reason
    const blocking = alerts.some((a) => a.needsReason);
    if (blocking) { event.status = "pending"; delete event.verifiedBy; delete event.verifiedAt; repo.saveEvent(d, event); }
    else { applyEventSideEffects(d, event); alerts.push(...runCaseRules(d, caseId)); }
  }
  // a heard timer runs from the moment it was said; the entry itself still waits for the nurse, and a reject takes it back
  if (event.status === "pending" && event.payload?.timer) (event.payload.timer.action === "start" ? repo.startTimer : repo.stopTimer)(d, caseId, event.payload.timer.kind, event.timestamp);
  audit(d, actor, "event.add", "event", event.id, undefined, event);
  return { event, alerts };
}

export function addEvent(actor: Actor, caseId: string, input: NewEvent) {
  return write(["events", "alerts", "timers", "cases"], (d) => ({ ...createEvent(d, actor, caseId, input), caseId }));
}

export function confirmEvent(actor: Actor, id: string, override?: { reason: string }) {
  return write(["events", "alerts", "timers", "cases"], (d) => {
    const before = repo.getEvent(d, id) ?? notFound("Event", id);
    if (before.status !== "pending") throw new HttpError(409, "conflict", `Event is already ${before.status}`);
    const open = repo.caseAlerts(d, before.caseId).filter((a) => a.eventId === id && a.status === "open" && a.needsReason);
    if (open.length && !override?.reason?.trim()) throw new HttpError(422, "rule_blocked", "A reason is needed to confirm this entry", { alerts: open });
    for (const a of open) repo.saveAlert(d, { ...a, status: "acknowledged", ackBy: actor.name, ackAt: iso(d), ackReason: override!.reason });
    const event: SurgicalEvent = {
      ...before, status: "confirmed", verifiedBy: actor.name, verifiedAt: iso(d),
      payload: open.length ? { ...before.payload, deviationReason: override!.reason } : before.payload,
    };
    repo.saveEvent(d, event);
    applyEventSideEffects(d, event);
    const alerts = runCaseRules(d, before.caseId);
    audit(d, actor, "event.confirm", "event", id, before, event);
    return { event, alerts, caseId: before.caseId };
  });
}

export function rejectEvent(actor: Actor, id: string, reason?: string) {
  return write(["events", "alerts", "timers"], (d) => {
    const before = repo.getEvent(d, id) ?? notFound("Event", id);
    if (before.status !== "pending") throw new HttpError(409, "conflict", `Only a pending entry can be rejected (this one is ${before.status}). Edit it instead.`);
    const event: SurgicalEvent = { ...before, status: "rejected", rejectReason: reason, verifiedBy: actor.name, verifiedAt: iso(d) };
    repo.saveEvent(d, event);
    const tm = before.payload?.timer;
    if (tm) repo.undoTimer(d, before.caseId, tm.kind, tm.action, before.timestamp);
    for (const a of repo.caseAlerts(d, before.caseId)) if (a.eventId === id && a.status === "open") repo.saveAlert(d, { ...a, status: "resolved" });
    audit(d, actor, "event.reject", "event", id, before, event);
    return { event, caseId: before.caseId };
  });
}

export function editEvent(actor: Actor, id: string, patch: Partial<Pick<SurgicalEvent, "description" | "category" | "payload">> & { at?: string }, reason?: string) {
  return write(["events", "alerts"], (d) => {
    const before = repo.getEvent(d, id) ?? notFound("Event", id);
    if (before.status === "rejected") throw new HttpError(409, "conflict", "A rejected entry can't be edited");
    if (before.status === "confirmed" && !reason?.trim()) throw new HttpError(400, "invalid_body", "A reason is needed to change a confirmed entry");
    const event: SurgicalEvent = {
      ...before, description: patch.description ?? before.description, category: patch.category ?? before.category,
      payload: patch.payload ?? before.payload, timestamp: patch.at ?? before.timestamp, revision: (before.revision ?? 1) + 1,
    };
    d.prepare("INSERT INTO event_revisions (event_id,revision,before,after,reason,by,at) VALUES (?,?,?,?,?,?,?)")
      .run(id, before.revision ?? 1, JSON.stringify(before), JSON.stringify(event), reason ?? null, actor.name, iso(d));
    // the old alerts described the old text; re-check the edited entry
    for (const a of repo.caseAlerts(d, before.caseId)) if (a.eventId === id && a.status === "open") repo.saveAlert(d, { ...a, status: "resolved" });
    const ctx = ruleContext(d, before.caseId);
    const alerts = raise(d, before.caseId, checkEvent({ ...ctx, events: ctx.events.filter((e) => e.id !== id) }, event).map((h) => ({ ...h, eventId: id })));
    event.alertIds = alerts.map((a) => a.id);
    repo.saveEvent(d, event);
    audit(d, actor, "event.edit", "event", id, before, event);
    return { event, alerts, caseId: before.caseId };
  });
}

// ---------- timers, steps, alerts ----------
// the plan step a timer button means, when the plan has it (moves the step forward, never back)
const TIMER_STEP: Record<string, string> = { "anaesthesia:start": "Anaesthesia", "tourniquet:start": "Tourniquet on", "incision:start": "Incision", "tourniquet:stop": "Tourniquet off", "incision:stop": "Closure and counts" };
const TIMER_LABEL: Record<TimerKind, string> = { anaesthesia: "Anaesthesia", incision: "Incision", tourniquet: "Tourniquet" };
export function timerAction(actor: Actor, caseId: string, kind: TimerKind, action: "start" | "stop") {
  const c = repo.getCase(db(), caseId) ?? notFound("Case", caseId);
  const pressure = kind === "tourniquet" && action === "start" && c.plan?.tourniquetPressure ? `, ${c.plan.tourniquetPressure} mmHg` : "";
  const description = kind === "incision" ? (action === "start" ? "Incision" : "Closure started") : `${TIMER_LABEL[kind]} ${action === "start" ? "on" : "off"}${pressure}`;
  return addEvent(actor, caseId, {
    category: kind === "tourniquet" ? "device" : "milestone", description, source: "manual",
    payload: { timer: { kind, action }, ...(TIMER_STEP[`${kind}:${action}`] ? { step: TIMER_STEP[`${kind}:${action}`] } : {}) },
  });
}

export function setStep(actor: Actor, caseId: string, target: { stepIndex?: number; advance?: boolean }) {
  const c = repo.getCase(db(), caseId) ?? notFound("Case", caseId);
  const steps = c.plan?.steps ?? c.planSteps;
  if (!steps?.length) throw new HttpError(400, "invalid_body", "This case has no procedure steps");
  const index = target.advance ? Math.min((c.stepIndex ?? 0) + 1, steps.length - 1) : target.stepIndex ?? 0;
  if (index < 0 || index >= steps.length) throw new HttpError(400, "invalid_body", "No such step");
  return addEvent(actor, caseId, { category: "milestone", description: `Step: ${steps[index]}`, source: "manual", payload: { step: steps[index] } });
}

export function ackAlert(actor: Actor, id: string, reason?: string) {
  return write(["alerts", "cases"], (d) => {
    const a = repo.getAlert(d, id) ?? notFound("Alert", id);
    if (a.status !== "open") throw new HttpError(409, "conflict", `Alert is already ${a.status}`);
    if (a.needsReason && !reason?.trim()) throw new HttpError(400, "invalid_body", "A reason is needed");
    const alert: Alert = { ...a, status: "acknowledged", ackBy: actor.name, ackAt: iso(d), ackReason: reason };
    repo.saveAlert(d, alert);
    audit(d, actor, "alert.ack", "alert", id, a, alert);
    return { alert, caseId: a.caseId };
  });
}

/** Called every few seconds for cases in progress: raises time-based alerts. */
export function tickRules() {
  const d = db();
  if (!repo.cases(d).some((c) => c.status === "in_progress")) return; // nothing running: no write at all
  const out = tx(() => {
    let made = 0;
    for (const c of repo.cases(d)) if (c.status === "in_progress") made += runCaseRules(d, c.id).length;
    return made ? bumpRev(d) : 0;
  });
  if (out) publish({ rev: out, entities: ["alerts"] });
}
// The interval calls through a global pointer so a dev hot reload swaps in the new code instead of keeping the old closure.
const gt = globalThis as unknown as { __otTicker?: ReturnType<typeof setInterval>; __otTick?: () => void; __otTrayTicker?: ReturnType<typeof setInterval>; __otTrayTick?: () => Promise<void> };
export function ensureTicker() {
  warmUp();
  gt.__otTick = tickRules;
  if (!gt.__otTicker) gt.__otTicker = setInterval(() => { try { gt.__otTick?.(); } catch (e) { console.error("ticker", e); } }, 5000);
  gt.__otTrayTick = tickTray;
  if (!gt.__otTrayTicker) gt.__otTrayTicker = setInterval(() => { gt.__otTrayTick?.().catch((e) => console.error("tray", e)); }, 1000);
}

// ---------- instrument tray (camera 2) ----------
const TRAY_CAMERA: Actor = { name: "Tray camera", role: "circulating_nurse" };
/** Three looks about a second apart: a hand passing over the tray hides a marker for a moment, not for a second. */
async function trayVisible(): Promise<{ visible: number[]; layout: Layout; slots: Layout }> {
  const err = await ensureCamera();
  if (err) throw new HttpError(503, "camera_unavailable", err);
  const seen = new Set<number>();
  const layout: Layout = {};
  let slots: Layout = {};
  for (let k = 0; k < 3; k++) {
    if (k) await new Promise((r) => setTimeout(r, 450));
    const r = await fetch(`${cameraBase}/tray/stats`, { signal: AbortSignal.timeout(2000) });
    const j = (await r.json()) as { visible: number[]; layout?: Layout; slots?: Layout };
    for (const id of j.visible) seen.add(id);
    Object.assign(layout, j.layout ?? {});
    slots = j.slots ?? slots;
  }
  return { visible: [...seen].sort((x, y) => x - y), layout, slots };
}

/** Count in (before surgery) or count out (after): what the tray camera sees right now. */
export async function trayAction(actor: Actor, caseId: string, action: "count_in" | "count_out") {
  const { visible, layout, slots } = await trayVisible();
  return write(["trays", "events", "alerts"], (d) => {
    if (!repo.getCase(d, caseId)) notFound("Case", caseId);
    const now = iso(d);
    if (action === "count_in") {
      if (!visible.length) throw new HttpError(409, "conflict", "The tray camera sees no instruments");
      const tray = countIn(caseId, visible, now, actor.name, layout, slots);
      repo.saveTray(d, tray);
      systemEvent(d, caseId, `Instrument count in: ${countLine(tray)}, arrangement recorded`, "milestone", now, actor);
      audit(d, actor, "tray.count_in", "case", caseId, undefined, tray);
      return { tray, missing: [] as number[], misplaced: [] as number[], caseId };
    }
    const before = repo.getTray(d, caseId);
    if (!before) throw new HttpError(409, "conflict", "Count the instruments in first");
    const { tray, missing, misplaced } = countOut(observe(before, visible, now, layout, slots).tray, visible, now, actor.name, layout);
    repo.saveTray(d, tray);
    const n = tray.items.length;
    for (const a of repo.caseAlerts(d, caseId)) if (a.rule === "instrument_layout" && a.status === "open" && !misplaced.length) repo.saveAlert(d, { ...a, status: "resolved" });
    if (misplaced.length) {
      raise(d, caseId, [{
        rule: "instrument_layout", severity: "warning", needsReason: true, dedupeKey: `layout:${caseId}:${misplaced.join(",")}`,
        title: `Tray arrangement differs from the count in: ${misplaced.map(label).join(", ")}`,
        detail: `${misplaced.length === 1 ? "This instrument is" : "These instruments are"} on the tray but not where ${misplaced.length === 1 ? "it was" : "they were"} at the count in. Put ${misplaced.length === 1 ? "it" : "them"} back in place and count out again, so the next count is reliable.`,
      }]);
      systemEvent(d, caseId, `Tray arrangement differs from the count in: ${misplaced.map(label).join(", ")} out of place`, "deviation", now, actor);
    }
    if (missing.length) {
      raise(d, caseId, [{
        rule: "instrument_count", severity: "critical", needsReason: true, dedupeKey: `count:${caseId}:${missing.join(",")}`,
        title: `Instrument not back on the tray: ${missing.map(label).join(", ")}`,
        detail: `${n - missing.length} of ${n} instruments are on the tray. Find the missing one before closing: it may still be in the patient.`,
      }]);
      systemEvent(d, caseId, `Instrument count out: ${n - missing.length} of ${n}. Missing: ${missing.map(label).join(", ")}`, "unexpected", now, actor);
    } else {
      for (const a of repo.caseAlerts(d, caseId)) if (a.rule === "instrument_count" && a.status === "open") repo.saveAlert(d, { ...a, status: "resolved" });
      systemEvent(d, caseId, `Instrument count correct: ${n} of ${n} on the tray`, "milestone", now, actor);
    }
    audit(d, actor, "tray.count_out", "case", caseId, undefined, tray);
    return { tray, missing, misplaced, caseId };
  });
}

const countLine = (t: Tray) => {
  const out = t.items.filter((i) => !i.onTray);
  return `${t.items.length} instruments, ${t.items.length - out.length} on the tray${out.length ? `, ${out.length} in use (${out.map((i) => tag(i.id)).join(", ")})` : ""}`;
};

/** The case whose wall display last showed the tray camera: the camera follows that theatre. */
const trayWatch = ((globalThis as unknown as { __otTrayWatch?: { caseId: string; at: number } }).__otTrayWatch ??= { caseId: "", at: 0 });
export function watchTray(caseId: string) {
  if (!repo.getCase(db(), caseId)) notFound("Case", caseId);
  Object.assign(trayWatch, { caseId, at: Date.now() });
  return { caseId };
}

/**
 * Live check of the tray against its set-up: an instrument that has settled out of its own place raises a warning
 * (it shows on every screen and Tara mentions it), and the warning clears when the tray is back in order.
 * Returns true when something changed.
 */
function layoutAlert(d: DatabaseSync, caseId: string, out: number[]): boolean {
  const set = `layout-live:${caseId}:${out.join(",")}:`; // one open alert per set of out-of-place instruments
  let changed = false;
  for (const a of repo.caseAlerts(d, caseId))
    if (a.rule === "instrument_layout" && a.status === "open" && a.dedupeKey?.startsWith(`layout-live:${caseId}:`) && !a.dedupeKey.startsWith(set)) { repo.saveAlert(d, { ...a, status: "resolved" }); changed = true; }
  if (out.length && repo.caseAlerts(d, caseId).every((a) => !(a.dedupeKey?.startsWith(set) && a.status === "open"))) {
    changed = raise(d, caseId, [{
      rule: "instrument_layout", severity: "warning", needsReason: false, dedupeKey: set + Date.now(), // a fresh key: the same move can happen again later
      title: `Out of place on the tray: ${out.map(label).join(", ")}`,
      detail: `${out.length === 1 ? "This instrument is" : "These instruments are"} on the tray but not in ${out.length === 1 ? "its" : "their"} own slot of the standard set-up (left to right in order of use). Put ${out.length === 1 ? "it" : "them"} back so the next pick-up and the count out are reliable.`,
    }]).length > 0 || changed;
  }
  return changed;
}

/** Once a second while a counted-in case runs (until it ends): what left the tray, what came back, and the order of first use. */
let trayBusy = false;
export async function tickTray() {
  const d = db();
  const running = repo.cases(d).filter((c) => c.status === "in_progress");
  if (!running.length || trayBusy) return;
  trayBusy = true;
  try {
    if (await ensureCamera()) return; // camera not available: try again next second
    const r = await fetch(`${cameraBase}/tray/stats`, { signal: AbortSignal.timeout(1500) }).catch(() => null);
    if (!r?.ok) return;
    const { visible, layout = {}, slots = {} } = (await r.json()) as { visible: number[]; layout?: Layout; slots?: Layout };
    // The tray camera follows one case: the most recently started one. If it has no count yet, the camera counts the
    // tray in by itself, so tracking is always saved. Other running cases keep their record but stop getting updates.
    // shortcut: one tray camera for the whole prototype; a real theatre suite needs one camera per room, matched by room.
    const watched = running.find((c) => c.id === trayWatch.caseId && Date.now() - trayWatch.at < 10 * 60_000);
    const active = watched ?? [...running].sort((a, b) => (b.startedAt ?? "").localeCompare(a.startedAt ?? ""))[0];
    const fresh = repo.getTray(d, active.id) ? undefined : active;
    if (fresh && visible.length) {
      const rev = tx(() => {
        const now = iso(d);
        const tray = countIn(fresh.id, visible, now, TRAY_CAMERA.name, layout, slots);
        repo.saveTray(d, tray);
        systemEvent(d, fresh.id, `Instrument count in by the tray camera: ${countLine(tray)}`, "milestone", now, TRAY_CAMERA);
        return bumpRev(d);
      });
      publish({ rev, entities: ["trays", "events"], caseId: fresh.id });
    }
    const live = repo.trays(d).filter((t) => t.caseId === active.id); // after a count out too, so a found instrument shows up
    for (const { caseId } of live) {
      const rev = tx(() => {
        const before = repo.getTray(d, caseId)!;
        const { tray, taken, returned, outOfOrder } = observe(before, visible, iso(d), layout, slots);
        repo.saveTray(d, tray);
        const moved = layoutAlert(d, caseId, misplacedIds(tray)); // an instrument settled out of its place, or went back
        if (!taken.length && !returned.length && !moved) return 0;
        for (const i of taken) if (i.uses === 1) systemEvent(d, caseId, `${label(i.id)} first used`, "instrument_usage", iso(d), TRAY_CAMERA, { instrument: tag(i.id) });
        if (outOfOrder) raise(d, caseId, [{
          rule: "instrument_order", severity: "warning", needsReason: false, dedupeKey: `order:${caseId}:${outOfOrder.used.id}`,
          title: `${outOfOrder.used.name} used before ${outOfOrder.skipped.map((s) => s.name).join(", ")}`,
          detail: `The planned order uses ${outOfOrder.skipped.map((s) => label(s.id)).join(", ")} first. Check this is intended.`,
        }]);
        return bumpRev(d);
      });
      if (rev) publish({ rev, entities: ["trays", "events", "alerts"], caseId });
    }
  } finally { trayBusy = false; }
}

// ---------- notes ----------
export function ensureNote(actor: Actor, caseId: string) {
  return write(["notes"], (d) => {
    const existing = repo.noteForCase(d, caseId);
    if (existing) return { note: existing, caseId };
    const c = repo.getCase(d, caseId) ?? notFound("Case", caseId);
    const patient = repo.getPatient(d, c.patientId);
    const sec = (id: string, title: string, content = "") => ({ id, title, content });
    const note: OperativeNote = {
      id: nextId(d, "notes", "NOTE-"), caseId, patientId: c.patientId, status: "draft", updatedAt: iso(d), checkFlags: [],
      sections: [
        sec("s1", "Patient information", patient ? `${patient.name}, ${patient.gender.toLowerCase()}, blood group ${patient.bloodGroup}. Patient ID ${patient.id}.` : ""),
        sec("s2", "Procedure details", `${c.procedure}. Scheduled ${new Date(c.scheduledAt).toLocaleString("en-GB")}.`),
        sec("s3", "Surgical team", c.team.map((m) => `${m.role}: ${m.name}`).join(". ")),
        sec("s4", "Pre-operative diagnosis"), sec("s5", "Post-operative diagnosis"), sec("s6", "Procedure summary"),
        sec("s7", "Instruments and implants", [c.plannedInstruments.length ? `Instruments: ${c.plannedInstruments.join(", ")}.` : "", c.plannedImplants.length ? `Implants: ${c.plannedImplants.join(", ")}.` : ""].filter(Boolean).join(" ")),
        sec("s8", "Medication records", c.plannedMedicines.join(", ")),
        sec("s9", "Important surgical events"), sec("s10", "Complications"), sec("s11", "Post-operative notes"),
      ],
    };
    repo.saveNote(d, note);
    audit(d, actor, "note.create", "note", note.id);
    return { note, caseId };
  });
}

export function editNoteSection(actor: Actor, noteId: string, sectionId: string, content: string) {
  return write(["notes"], (d) => {
    const before = repo.getNote(d, noteId) ?? notFound("Note", noteId);
    if (!before.sections.some((s) => s.id === sectionId)) notFound("Section", sectionId);
    let checkFlags = before.checkFlags;
    if (before.generatedAt) {
      // the fact check follows the text: re-check this section against the record, keeping reasons already given for the same text
      const old = (before.checkFlags ?? []).filter((f) => f.sectionId === sectionId);
      const fresh = checkNote([{ id: sectionId, content }], allowedFacts(buildRecord(d, before.caseId).text))
        .map((f) => old.find((o) => o.resolved && o.text === f.text) ?? f);
      checkFlags = [...(before.checkFlags ?? []).filter((f) => f.sectionId !== sectionId), ...fresh];
    }
    const note = { ...before, checkFlags, updatedAt: iso(d), sections: before.sections.map((s) => (s.id === sectionId ? { ...s, content } : s)) };
    repo.saveNote(d, note);
    audit(d, actor, "note.edit", "note", noteId, undefined, { sectionId });
    return { note, caseId: before.caseId };
  });
}

export function setNoteStatus(actor: Actor, noteId: string, status: OperativeNote["status"]) {
  return write(["notes"], (d) => {
    const before = repo.getNote(d, noteId) ?? notFound("Note", noteId);
    const open = (before.checkFlags ?? []).filter((f) => !f.resolved);
    if (status === "approved" && open.length) throw new HttpError(422, "rule_blocked", `${open.length} fact-check flag(s) must be resolved before signing`, { flags: open });
    const now = iso(d);
    const note: OperativeNote = {
      ...before, status, updatedAt: now,
      submittedAt: status === "in_review" ? now : before.submittedAt,
      approvedBy: status === "approved" ? actor.name : status === "draft" ? undefined : before.approvedBy,
      approvedAt: status === "approved" ? now : status === "draft" ? undefined : before.approvedAt,
    };
    repo.saveNote(d, note);
    audit(d, actor, `note.${status}`, "note", noteId, { status: before.status }, { status });
    return { note, caseId: before.caseId };
  });
}

export function resolveNoteFlag(actor: Actor, noteId: string, index: number, reason: string) {
  return write(["notes"], (d) => {
    const before = repo.getNote(d, noteId) ?? notFound("Note", noteId);
    const flags = [...(before.checkFlags ?? [])];
    if (!flags[index]) notFound("Flag", String(index));
    flags[index] = { ...flags[index], resolved: true, resolvedReason: reason };
    const note = { ...before, checkFlags: flags };
    repo.saveNote(d, note);
    audit(d, actor, "note.flag.resolve", "note", noteId, undefined, { index, reason });
    return { note, caseId: before.caseId };
  });
}

// ---------- notifications, demo ----------
export function markNotificationsRead(ids: string[] | "all") {
  return write(["notifications"], (d) => {
    for (const n of repo.notifications(d)) if (ids === "all" || ids.includes(n.id)) repo.saveNotification(d, { ...n, read: true });
    return {};
  });
}

export function setClock(opts: { speed?: number; jumpMinutes?: number; reset?: boolean }) {
  return write(["clock"], (d) => {
    let c = opts.reset ? freshClock() : getClock(d);
    c = { anchorReal: Date.now(), anchorDemo: demoNowMs(c), speed: opts.speed ?? c.speed };
    if (opts.jumpMinutes) c.anchorDemo += opts.jumpMinutes * 60_000;
    saveClock(d, c);
    return { clock: c };
  });
}

export async function resetDemo() {
  // the tray camera starts its loop again too (everything on the tray), before the cases come back and it counts in
  for (const action of ["resume", "reset"]) await fetch(`${cameraBase}/tray/control`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action }), signal: AbortSignal.timeout(1500) }).catch(() => null);
  resetAll();
  const rev = tx((d) => bumpRev(d));
  publish({ rev, entities: ["*"] });
  return { rev: currentRev() };
}

// ---------- AI draft note, Time Out / Sign Out ----------
export function saveDraftNote(actor: Actor, noteId: string, sections: NoteSection[], flags: NoteFlag[]) {
  return write(["notes"], (d) => {
    const before = repo.getNote(d, noteId) ?? notFound("Note", noteId);
    const note: OperativeNote = { ...before, sections, checkFlags: flags, status: "draft", generatedAt: iso(d), updatedAt: iso(d), author: "OpenTheatre draft" };
    repo.saveNote(d, note);
    audit(d, actor, "note.draft", "note", noteId, undefined, { flags: flags.length });
    return { note, caseId: before.caseId };
  });
}

const hhmm = (s: string) => new Date(s).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
function caseSummary(d: DatabaseSync, caseId: string, kind: WhoKind, answers?: WhoChecklist["answers"]): string {
  const c = repo.getCase(d, caseId)!;
  const p = repo.getPatient(d, c.patientId)!;
  const age = Math.floor((demoNow(d).getTime() - new Date(p.dob).getTime()) / 31_557_600_000);
  const head = `${p.name}, ${age}, ${c.procedure}.`;
  if (kind === "sign_in") {
    const allergy = p.allergies.length ? `Allergy: ${p.allergies.map((a) => `${a.allergen.toLowerCase()}, ${a.reaction.toLowerCase()}`).join("; ")}.` : "No known allergies.";
    return `Sign in complete. ${head} ${allergy} Anaesthesia: ${c.anesthesiaType ?? "as planned"}. Safe to start anaesthesia.`.replace(/\s+/g, " ").trim();
  }
  if (kind === "sign_out") {
    const say = (id: string) => String(answers?.[id]?.value ?? "none");
    return `Sign out complete. ${head} Counts correct. Specimen: ${say("specimen")}. Equipment problems: ${say("equipment")}. Recovery: ${say("recovery")}.`;
  }
  const allergy = p.allergies.length ? `Allergy: ${p.allergies.map((a) => `${a.allergen.toLowerCase()}, ${a.reaction.toLowerCase()}`).join("; ")}.` : "No known allergies.";
  const events = repo.caseEvents(d, caseId).filter((e) => e.status === "confirmed").reverse();
  const abx = events.map((e) => ({ e, m: medicineOf(e) })).find((x) => x.m?.drug?.prophylaxis);
  const antibiotic = abx ? `${abx.m!.drug!.name[0].toUpperCase()}${abx.m!.drug!.name.slice(1)} given at ${hhmm(abx.e.timestamp)}.` : "No prophylactic antibiotic recorded yet.";
  const implants = c.plan?.implants.length ? `Planned ${c.plan.implants.map((i) => `${i.component} ${i.component === "insert" ? "" : "size "}${i.size}`).join(", ")}.` : "";
  const tq = repo.caseTimers(d, caseId).find((t) => t.kind === "tourniquet" && !t.stoppedAt);
  return `Time out complete. ${head} ${allergy} ${antibiotic} ${implants} ${tq ? `Tourniquet on since ${hhmm(tq.startedAt)}.` : "Tourniquet not yet on."}`.replace(/\s+/g, " ").trim();
}

export function saveWhoChecklist(actor: Actor, caseId: string, kind: WhoKind, given: Record<string, boolean | string>, complete?: boolean) {
  return write(["checklists", "events", "cases"], (d) => {
    if (!repo.getCase(d, caseId)) notFound("Case", caseId);
    const qs = QUESTIONS[kind];
    for (const id of Object.keys(given)) if (!qs.some((q) => q.id === id)) throw new HttpError(400, "invalid_body", `Unknown question ${id}`);
    const before = repo.getChecklist(d, caseId, kind) ?? { caseId, kind, answers: {} };
    const answers = { ...before.answers };
    const now = iso(d);
    for (const [id, value] of Object.entries(given)) answers[id] = { value, by: actor.name, at: now };
    let checklist: WhoChecklist = { ...before, answers };
    let summary: string | undefined;
    if (complete) {
      const missing = qs.filter((q) => { const v = answers[q.id]?.value; return q.type === "check" ? v !== true : typeof v !== "string" || !v.trim(); });
      if (missing.length) throw new HttpError(400, "invalid_body", `Answer every question first (missing: ${missing.map((m) => m.text).join("; ")})`);
      checklist = { ...checklist, completedBy: actor.name, completedAt: now };
      const label = WHO_LABEL[kind];
      const ev = systemEvent(d, caseId, `${label} completed`, "milestone", now, actor, { step: label });
      applyEventSideEffects(d, ev);
      summary = caseSummary(d, caseId, kind, answers);
    }
    repo.saveChecklist(d, checklist);
    audit(d, actor, complete ? `${kind}.complete` : `${kind}.save`, "case", caseId, undefined, checklist);
    return { checklist, summary, caseId };
  });
}
