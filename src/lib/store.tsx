"use client";

// Client side of the backend. Same hook as before (useAppData), but the data lives on the server:
// every screen shows the latest snapshot from GET /api/state and refetches when the server says something changed.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { SESSION_USER } from "@/lib/mock-data";
import { useLive } from "@/lib/use-live";
import type {
  Alert, AppNotification, AppState, CasePlan, CaseTimer, ClockState, DocumentationStatus, EventStatus, NewCaseInput,
  NewEventInput, NewPatientInput, OperativeNote, OrRoom, Patient, SessionUser, SurgicalCase, SurgicalEvent, TimerKind, Tray, WhoChecklist,
} from "@/types";

type Override = { reason: string };

interface AppDataValue {
  hydrated: boolean;
  online: boolean;
  now: Date;
  clock: ClockState;
  /** Demo time right now, computed from the last snapshot (not from this device's clock, so phone and laptop agree). */
  demoNow: () => Date;
  aiMode: "live" | "demo";
  aiError?: AppState["aiError"];
  user: SessionUser;
  patients: Patient[];
  cases: SurgicalCase[];
  events: SurgicalEvent[];
  notes: OperativeNote[];
  notifications: AppNotification[];
  rooms: OrRoom[];
  alerts: Alert[];
  timers: CaseTimer[];
  checklists: WhoChecklist[];
  trays: Tray[];
  refresh: () => Promise<void>;
  // Writes. They show their own error toast and resolve undefined on failure.
  // A rule_blocked answer (needs a reason) is thrown as ApiError so the screen can ask for one.
  addPatient: (input: NewPatientInput) => Promise<Patient | undefined>;
  updatePatient: (id: string, patch: Partial<Patient>) => Promise<void>;
  addCase: (input: NewCaseInput) => Promise<SurgicalCase | undefined>;
  updateCase: (id: string, patch: Partial<SurgicalCase>) => Promise<void>;
  updatePlan: (caseId: string, plan: CasePlan) => Promise<void>;
  toggleChecklistItem: (caseId: string, itemId: string) => Promise<void>;
  startSession: (caseId: string, override?: Override) => Promise<boolean>;
  endSession: (caseId: string, override?: Override) => Promise<boolean>;
  trayAction: (caseId: string, action: "count_in" | "count_out") => Promise<{ missing: number[] } | undefined>;
  addEvent: (input: NewEventInput & { payload?: SurgicalEvent["payload"] }) => Promise<{ event: SurgicalEvent; alerts: Alert[] } | undefined>;
  setEventStatus: (eventId: string, status: EventStatus, opts?: { reason?: string }) => Promise<boolean>;
  updateEvent: (eventId: string, patch: Partial<SurgicalEvent>, reason?: string) => Promise<void>;
  setStep: (caseId: string, to: { stepIndex?: number; advance?: boolean }) => Promise<void>;
  timerAction: (caseId: string, kind: TimerKind, action: "start" | "stop") => Promise<void>;
  ackAlert: (alertId: string, reason?: string) => Promise<boolean>;
  setClock: (opts: { speed?: number; jumpMinutes?: number; reset?: boolean }) => Promise<void>;
  ensureNote: (caseId: string) => Promise<OperativeNote | undefined>;
  updateNoteSection: (noteId: string, sectionId: string, content: string) => Promise<void>;
  setNoteStatus: (noteId: string, status: DocumentationStatus) => Promise<boolean>;
  resolveNoteFlag: (noteId: string, index: number, reason: string) => Promise<void>;
  saveWhoChecklist: (caseId: string, kind: "time_out" | "sign_out", answers: Record<string, boolean | string>, complete?: boolean) => Promise<{ summary?: string } | undefined>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  resetDemoData: () => Promise<void>;
  patientById: (id: string) => Patient | undefined;
  caseById: (id: string) => SurgicalCase | undefined;
  noteForCase: (caseId: string) => OperativeNote | undefined;
  eventsForCase: (caseId: string) => SurgicalEvent[];
  alertsForCase: (caseId: string) => Alert[];
  timersForCase: (caseId: string) => CaseTimer[];
  whoChecklist: (caseId: string, kind: "time_out" | "sign_out") => WhoChecklist | undefined;
  trayFor: (caseId: string) => Tray | undefined;
}

const AppDataContext = createContext<AppDataValue | null>(null);

// server demo time at the last fetch, so a button can show its result before the server answers
let synced = { now: 0, at: 0, speed: 1 };

function makeRefresher(onState: (s: AppState) => void, onFail: () => void) {
  let busy = false;
  let dirty = false;
  return async function refresh() {
    if (busy) { dirty = true; return; }
    busy = true;
    try {
      do {
        dirty = false;
        onState(await api<AppState>("/api/state"));
      } while (dirty);
    } catch {
      onFail();
    } finally {
      busy = false;
    }
  };
}

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const [failed, setFailed] = useState(false);
  const [fetchedAt, setFetchedAt] = useState(0);
  // One fetch at a time; if changes arrive during a fetch, fetch once more after it.
  const [refresh] = useState(() =>
    makeRefresher(
      (s) => { setState(s); setFetchedAt(performance.now()); synced = { now: new Date(s.now).getTime(), at: performance.now(), speed: s.clock.speed }; setFailed(false); },
      () => setFailed(true),
    ),
  );

  // useLive fetches on connect and after every reconnect, so no separate first load is needed.
  const online = useLive(refresh);

  /** Runs a write, refreshes, and keeps the error handling in one place. */
  const run = useCallback(async <T,>(fn: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      const out = await fn();
      await refresh();
      return out;
    } catch (e) {
      if (e instanceof ApiError && e.code === "rule_blocked") throw e;
      toast.error(e instanceof ApiError ? e.message : "Something went wrong");
      return fallback;
    }
  }, [refresh]);

  const actions = useMemo(() => {
    const post = <T,>(path: string, body?: unknown, method = "POST") => api<T>(path, { method, body: body ?? {} });
    return {
      addPatient: (input: NewPatientInput) => run(async () => (await post<{ patient: Patient }>("/api/patients", input)).patient, undefined),
      updatePatient: (id: string, patch: Partial<Patient>) => run(async () => { await post(`/api/patients/${id}`, patch, "PATCH"); }, undefined),
      addCase: (input: NewCaseInput) => run(async () => (await post<{ case: SurgicalCase }>("/api/cases", input)).case, undefined),
      updateCase: (id: string, patch: Partial<SurgicalCase>) => run(async () => { await post(`/api/cases/${id}`, patch, "PATCH"); }, undefined),
      updatePlan: (caseId: string, plan: CasePlan) => run(async () => { await post(`/api/cases/${caseId}/plan`, plan, "PUT"); }, undefined),
      toggleChecklistItem: (caseId: string, itemId: string, done: boolean) => run(async () => { await post(`/api/cases/${caseId}/checklist/${itemId}`, { done }); }, undefined),
      startSession: (caseId: string, override?: Override) => run(async () => { await post(`/api/cases/${caseId}/session`, { action: "start", override }); return true; }, false),
      endSession: (caseId: string, override?: Override) => run(async () => { await post(`/api/cases/${caseId}/session`, { action: "end", override }); return true; }, false),
      trayAction: (caseId: string, action: "count_in" | "count_out") => run(() => post<{ missing: number[] }>(`/api/cases/${caseId}/tray`, { action }), undefined),
      addEvent: (input: NewEventInput & { payload?: SurgicalEvent["payload"] }) =>
        run(() => post<{ event: SurgicalEvent; alerts: Alert[] }>(`/api/cases/${input.caseId}/events`, {
          category: input.category, description: input.description, source: input.source === "video" || input.source === "telemetry" ? "visual" : input.source,
          confidence: input.confidence, transcript: input.transcript, payload: input.payload,
        }), undefined),
      setEventStatus: (id: string, status: EventStatus, opts?: { reason?: string }) =>
        run(async () => {
          if (status === "confirmed") await post(`/api/events/${id}/confirm`, opts?.reason ? { override: { reason: opts.reason } } : {});
          else if (status === "rejected") await post(`/api/events/${id}/reject`, { reason: opts?.reason });
          return true;
        }, false),
      updateEvent: (id: string, patch: Partial<SurgicalEvent>, reason?: string) =>
        run(async () => { await post(`/api/events/${id}`, { description: patch.description, category: patch.category, payload: patch.payload, reason: reason ?? "Corrected on screen" }, "PATCH"); }, undefined),
      setStep: (caseId: string, to: { stepIndex?: number; advance?: boolean }) => run(async () => { await post(`/api/cases/${caseId}/step`, to); }, undefined),
      timerAction: async (caseId: string, kind: TimerKind, action: "start" | "stop") => {
        // show it on this screen at once; the server's reply (about 50 ms later) replaces it with the recorded time
        const at = new Date(synced.now + (performance.now() - synced.at) * synced.speed).toISOString();
        setState((s) => {
          if (!s) return s;
          const running = s.timers.some((t) => t.caseId === caseId && t.kind === kind && !t.stoppedAt);
          if (action === "start" && !running) return { ...s, timers: [...s.timers, { id: -Date.now(), caseId, kind, startedAt: at }] };
          if (action === "stop" && running) return { ...s, timers: s.timers.map((t) => (t.caseId === caseId && t.kind === kind && !t.stoppedAt ? { ...t, stoppedAt: at } : t)) };
          return s;
        });
        const ok = await run(async () => { await post(`/api/cases/${caseId}/timers`, { kind, action }); return true; }, false);
        if (!ok) await refresh(); // the server refused: take the guess back
      },
      ackAlert: (id: string, reason?: string) => run(async () => { await post(`/api/alerts/${id}/ack`, { reason }); return true; }, false),
      setClock: (opts: { speed?: number; jumpMinutes?: number; reset?: boolean }) => run(async () => { await post("/api/demo/clock", opts); }, undefined),
      ensureNote: (caseId: string) => run(async () => (await post<{ note: OperativeNote }>(`/api/cases/${caseId}/note`)).note, undefined),
      updateNoteSection: (noteId: string, sectionId: string, content: string) => run(async () => { await post(`/api/notes/${noteId}/sections/${sectionId}`, { content }, "PATCH"); }, undefined),
      setNoteStatus: (noteId: string, status: DocumentationStatus) => run(async () => { await post(`/api/notes/${noteId}/status`, { status }); return true; }, false),
      resolveNoteFlag: (noteId: string, index: number, reason: string) => run(async () => { await post(`/api/notes/${noteId}/flags/${index}/resolve`, { reason }); }, undefined),
      saveWhoChecklist: (caseId: string, kind: "time_out" | "sign_out", answers: Record<string, boolean | string>, complete?: boolean) =>
        run(() => post<{ summary?: string }>(`/api/cases/${caseId}/checklists/${kind}`, { answers, complete }, "PUT"), undefined),
      markNotificationRead: (id: string) => run(async () => { await post(`/api/notifications/${id}/read`); }, undefined),
      markAllNotificationsRead: () => run(async () => { await post("/api/notifications/read-all"); }, undefined),
      resetDemoData: () => run(async () => { await post("/api/demo/reset"); }, undefined),
    };
  }, [run, refresh]);

  const value = useMemo<AppDataValue | null>(() => {
    if (!state) return null;
    const s = state;
    const byTime = (a: SurgicalEvent, b: SurgicalEvent) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
    return {
      hydrated: true, online, now: new Date(s.now), clock: s.clock,
      demoNow: () => new Date(new Date(s.now).getTime() + (performance.now() - fetchedAt) * s.clock.speed), aiMode: s.aiMode, aiError: s.aiError, user: SESSION_USER,
      patients: s.patients, cases: s.cases, events: s.events, notes: s.notes, notifications: s.notifications, rooms: s.rooms,
      alerts: s.alerts, timers: s.timers, checklists: s.checklists, trays: s.trays ?? [], refresh,
      ...actions,
      toggleChecklistItem: (caseId, itemId) => {
        const item = s.cases.find((c) => c.id === caseId)?.checklist.find((i) => i.id === itemId);
        return actions.toggleChecklistItem(caseId, itemId, !item?.completed);
      },
      patientById: (id) => s.patients.find((p) => p.id === id),
      caseById: (id) => s.cases.find((c) => c.id === id),
      noteForCase: (caseId) => s.notes.find((n) => n.caseId === caseId),
      eventsForCase: (caseId) => s.events.filter((e) => e.caseId === caseId).sort(byTime),
      alertsForCase: (caseId) => s.alerts.filter((a) => a.caseId === caseId),
      timersForCase: (caseId) => s.timers.filter((t) => t.caseId === caseId),
      whoChecklist: (caseId, kind) => s.checklists.find((c) => c.caseId === caseId && c.kind === kind),
      trayFor: (caseId) => s.trays?.find((t) => t.caseId === caseId),
    };
  }, [state, fetchedAt, online, actions, refresh]);

  if (!value) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6 text-center text-ink">
        {failed ? (
          <div>
            <p className="text-lg font-semibold">Can&rsquo;t reach the server</p>
            <p className="mt-1 text-sm text-ink-2">Check that the app is running, then try again.</p>
            <button onClick={() => void refresh()} className="mt-4 h-10 rounded-lg bg-accent px-4 text-sm font-semibold text-white">Try again</button>
          </div>
        ) : (
          <p role="status" className="text-ink-2">Loading theatre data…</p>
        )}
      </div>
    );
  }
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataValue {
  const context = useContext(AppDataContext);
  if (!context) throw new Error("useAppData must be used inside AppDataProvider");
  return context;
}

/** The demo time, re-rendering every `everyMs` (timers on the wall display use 1000). */
export function useDemoNow(everyMs = 1000): Date {
  const { demoNow } = useAppData();
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), everyMs); return () => clearInterval(id); }, [everyMs]);
  return demoNow();
}
