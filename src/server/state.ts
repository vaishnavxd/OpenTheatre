import "server-only";
import type { AppState } from "@/types";
import { aiMode } from "./ai/mode";
import { lastAiError } from "./ai/engine";
import { currentRev, db, demoNow, getClock } from "./db";
import * as repo from "./repo";
import { computeReadiness } from "./rules/readiness";

/** The whole app state in one snapshot. Small data, so every screen just refetches this. */
export function buildState(): AppState {
  const d = db();
  const alerts = repo.alerts(d);
  const cases = repo.cases(d).map((c) => ({ ...c, readiness: computeReadiness(c, alerts.filter((a) => a.caseId === c.id)) }));
  return {
    rev: currentRev(d),
    now: demoNow(d).toISOString(),
    clock: getClock(d),
    patients: repo.patients(d),
    rooms: repo.rooms(d),
    cases,
    events: repo.events(d),
    alerts,
    timers: repo.timers(d),
    checklists: repo.checklists(d),
    trays: repo.trays(d),
    notes: repo.notes(d),
    notifications: repo.notifications(d),
    aiMode: aiMode(),
    aiError: lastAiError(),
  };
}
