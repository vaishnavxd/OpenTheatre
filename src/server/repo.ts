import "server-only";
import type { DatabaseSync } from "node:sqlite";
import type { Alert, AppNotification, CaseTimer, OperativeNote, OrRoom, Patient, SurgicalCase, SurgicalEvent, TimerKind, Tray, WhoChecklist } from "@/types";

type Row = { data: string };
const parse = <T>(r: Row) => JSON.parse(r.data) as T;
const list = <T>(d: DatabaseSync, table: string, order = "rowid DESC") =>
  (d.prepare(`SELECT data FROM ${table} ORDER BY ${order}`).all() as Row[]).map((r) => parse<T>(r));
const one = <T>(d: DatabaseSync, table: string, id: string) => {
  const r = d.prepare(`SELECT data FROM ${table} WHERE id=?`).get(id) as Row | undefined;
  return r ? parse<T>(r) : undefined;
};
// ON CONFLICT keeps the row's position, so a save never reorders the lists.
const save = (d: DatabaseSync, table: string, id: string, data: unknown, extra: Record<string, string> = {}) => {
  const cols = ["id", ...Object.keys(extra), "data"];
  d.prepare(`INSERT INTO ${table} (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")}) ON CONFLICT(id) DO UPDATE SET data=excluded.data`)
    .run(id, ...Object.values(extra), JSON.stringify(data));
};

export const patients = (d: DatabaseSync) => list<Patient>(d, "patients");
export const getPatient = (d: DatabaseSync, id: string) => one<Patient>(d, "patients", id);
export const savePatient = (d: DatabaseSync, p: Patient) => save(d, "patients", p.id, p);

export const rooms = (d: DatabaseSync) => list<OrRoom>(d, "rooms", "rowid ASC");
export const saveRoom = (d: DatabaseSync, r: OrRoom) => save(d, "rooms", r.id, r);

export const cases = (d: DatabaseSync) => list<SurgicalCase>(d, "cases");
export const getCase = (d: DatabaseSync, id: string) => one<SurgicalCase>(d, "cases", id);
export const saveCase = (d: DatabaseSync, c: SurgicalCase) => save(d, "cases", c.id, c);

export const events = (d: DatabaseSync) => list<SurgicalEvent>(d, "events");
export const caseEvents = (d: DatabaseSync, caseId: string) =>
  (d.prepare("SELECT data FROM events WHERE case_id=? ORDER BY rowid DESC").all(caseId) as Row[]).map((r) => parse<SurgicalEvent>(r));
export const getEvent = (d: DatabaseSync, id: string) => one<SurgicalEvent>(d, "events", id);
export const saveEvent = (d: DatabaseSync, e: SurgicalEvent) => save(d, "events", e.id, e, { case_id: e.caseId });

export const alerts = (d: DatabaseSync) => list<Alert>(d, "alerts");
export const caseAlerts = (d: DatabaseSync, caseId: string) =>
  (d.prepare("SELECT data FROM alerts WHERE case_id=? ORDER BY rowid DESC").all(caseId) as Row[]).map((r) => parse<Alert>(r));
export const getAlert = (d: DatabaseSync, id: string) => one<Alert>(d, "alerts", id);
export const saveAlert = (d: DatabaseSync, a: Alert) => d.prepare("UPDATE alerts SET data=? WHERE id=?").run(JSON.stringify(a), a.id);
/** Insert only if this situation has no alert yet. Returns the alert if it was new. */
export function insertAlert(d: DatabaseSync, a: Alert, dedupeKey: string): Alert | undefined {
  const r = d.prepare("INSERT INTO alerts (id,case_id,dedupe_key,data) VALUES (?,?,?,?) ON CONFLICT(dedupe_key) DO NOTHING").run(a.id, a.caseId, dedupeKey, JSON.stringify(a));
  return Number(r.changes) ? a : undefined;
}

type TimerRow = { id: number; case_id: string; kind: TimerKind; started_at: string; stopped_at: string | null };
const toTimer = (r: TimerRow): CaseTimer => ({ id: r.id, caseId: r.case_id, kind: r.kind, startedAt: r.started_at, stoppedAt: r.stopped_at ?? undefined });
export const timers = (d: DatabaseSync) => (d.prepare("SELECT * FROM timers ORDER BY id").all() as TimerRow[]).map(toTimer);
export const caseTimers = (d: DatabaseSync, caseId: string) => (d.prepare("SELECT * FROM timers WHERE case_id=? ORDER BY id").all(caseId) as TimerRow[]).map(toTimer);
export const startTimer = (d: DatabaseSync, caseId: string, kind: TimerKind, at: string) => {
  if (d.prepare("SELECT 1 FROM timers WHERE case_id=? AND kind=? AND stopped_at IS NULL").get(caseId, kind)) return;
  d.prepare("INSERT INTO timers (case_id,kind,started_at) VALUES (?,?,?)").run(caseId, kind, at);
};
export const stopTimer = (d: DatabaseSync, caseId: string, kind: TimerKind, at: string) =>
  d.prepare("UPDATE timers SET stopped_at=? WHERE case_id=? AND kind=? AND stopped_at IS NULL").run(at, caseId, kind);

/** Takes back a timer change made from an entry the nurse rejected. */
export const undoTimer = (d: DatabaseSync, caseId: string, kind: TimerKind, action: "start" | "stop", at: string) =>
  action === "start" ? d.prepare("DELETE FROM timers WHERE case_id=? AND kind=? AND started_at=?").run(caseId, kind, at)
    : d.prepare("UPDATE timers SET stopped_at=NULL WHERE case_id=? AND kind=? AND stopped_at=?").run(caseId, kind, at);

export const checklists = (d: DatabaseSync) => (d.prepare("SELECT data FROM checklists").all() as Row[]).map((r) => parse<WhoChecklist>(r));
export const getChecklist = (d: DatabaseSync, caseId: string, kind: string) => {
  const r = d.prepare("SELECT data FROM checklists WHERE case_id=? AND kind=?").get(caseId, kind) as Row | undefined;
  return r ? parse<WhoChecklist>(r) : undefined;
};
export const saveChecklist = (d: DatabaseSync, c: WhoChecklist) =>
  d.prepare("INSERT INTO checklists (case_id,kind,data) VALUES (?,?,?) ON CONFLICT(case_id,kind) DO UPDATE SET data=excluded.data").run(c.caseId, c.kind, JSON.stringify(c));

export const trays = (d: DatabaseSync) => (d.prepare("SELECT data FROM trays").all() as Row[]).map((r) => parse<Tray>(r));
export const getTray = (d: DatabaseSync, caseId: string) => {
  const r = d.prepare("SELECT data FROM trays WHERE case_id=?").get(caseId) as Row | undefined;
  return r ? parse<Tray>(r) : undefined;
};
export const saveTray = (d: DatabaseSync, t: Tray) =>
  d.prepare("INSERT INTO trays (case_id,data) VALUES (?,?) ON CONFLICT(case_id) DO UPDATE SET data=excluded.data").run(t.caseId, JSON.stringify(t));

export const notes = (d: DatabaseSync) => list<OperativeNote>(d, "notes");
export const getNote = (d: DatabaseSync, id: string) => one<OperativeNote>(d, "notes", id);
export const noteForCase = (d: DatabaseSync, caseId: string) => {
  const r = d.prepare("SELECT data FROM notes WHERE case_id=?").get(caseId) as Row | undefined;
  return r ? parse<OperativeNote>(r) : undefined;
};
export const saveNote = (d: DatabaseSync, n: OperativeNote) => save(d, "notes", n.id, n, { case_id: n.caseId });

export const notifications = (d: DatabaseSync) => list<AppNotification>(d, "notifications");
export const saveNotification = (d: DatabaseSync, n: AppNotification) => save(d, "notifications", n.id, n);
