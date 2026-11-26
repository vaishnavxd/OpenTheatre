import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import type { Actor, ClockState } from "@/types";
import { SCHEMA, TABLES } from "./schema";
import { demoNowMs, freshClock } from "./clock";
import { seed } from "./seed";

const g = globalThis as unknown as { __otDb?: DatabaseSync };
// Outside the project folder on purpose: the dev server watches the project, and a database that changes every few
// seconds inside it makes the page reload in a loop.
export const DATA_DIR = process.env.OT_DATA_DIR ?? join(homedir(), ".ot-copilot");
const path = () => process.env.OT_DB_PATH ?? join(DATA_DIR, "ot.db");

export function db(): DatabaseSync {
  if (!g.__otDb) {
    if (path() !== ":memory:") mkdirSync(dirname(path()), { recursive: true });
    const d = new DatabaseSync(path());
    d.exec(SCHEMA);
    if (!d.prepare("SELECT 1 FROM patients LIMIT 1").get()) seed(d);
    g.__otDb = d;
  }
  return g.__otDb;
}

/** One transaction. Throw to roll back. */
export function tx<T>(fn: (d: DatabaseSync) => T): T {
  const d = db();
  d.exec("BEGIN IMMEDIATE");
  try { const out = fn(d); d.exec("COMMIT"); return out; } catch (e) { d.exec("ROLLBACK"); throw e; }
}

/** Wipe everything and seed again, in one transaction (a Windows file with an open WAL can't be deleted). */
export function resetAll() {
  const d = db();
  d.exec("BEGIN IMMEDIATE");
  try {
    for (const t of TABLES) d.exec(`DELETE FROM ${t}`);
    d.exec("DELETE FROM sqlite_sequence");
    seed(d);
    d.exec("COMMIT");
  } catch (e) { d.exec("ROLLBACK"); throw e; }
}

const metaGet = (d: DatabaseSync, k: string) => (d.prepare("SELECT value FROM meta WHERE key=?").get(k) as { value: string } | undefined)?.value;
export const metaSet = (d: DatabaseSync, k: string, v: string) =>
  d.prepare("INSERT INTO meta (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(k, v);

export const currentRev = (d = db()) => Number(metaGet(d, "rev") ?? 0);
export function bumpRev(d: DatabaseSync): number {
  const n = currentRev(d) + 1;
  metaSet(d, "rev", String(n));
  return n;
}

export const getClock = (d = db()): ClockState => (metaGet(d, "clock") ? JSON.parse(metaGet(d, "clock")!) : freshClock());
export const saveClock = (d: DatabaseSync, c: ClockState) => metaSet(d, "clock", JSON.stringify(c));
export const demoNow = (d = db()): Date => new Date(demoNowMs(getClock(d)));

/** EV-1013 style ids: next number after the highest one in the table. */
export function nextId(d: DatabaseSync, table: string, prefix: string): string {
  const rows = d.prepare(`SELECT id FROM ${table}`).all() as { id: string }[];
  const max = rows.reduce((m, r) => Math.max(m, Number(r.id.match(/(\d+)$/)?.[1] ?? 0)), 0);
  return `${prefix}${max + 1}`;
}

export function audit(d: DatabaseSync, actor: Actor, action: string, entity: string, entityId: string, before?: unknown, after?: unknown) {
  d.prepare("INSERT INTO audit (real_at,demo_at,actor_name,actor_role,action,entity,entity_id,before,after) VALUES (?,?,?,?,?,?,?,?,?)").run(
    new Date().toISOString(), demoNow(d).toISOString(), actor.name, actor.role, action, entity, entityId,
    before === undefined ? null : JSON.stringify(before), after === undefined ? null : JSON.stringify(after),
  );
}
