import "server-only";
import type { Actor } from "@/types";
import { db } from "./db";
import * as repo from "./repo";
import { addEvent, confirmEvent, saveWhoChecklist, setClock, setSession, tickChecklist, timerAction, resetDemo, setStep } from "./services";

const SIM: Actor = { name: "OpenTheatre (simulation)", role: "admin" };
const CASE = "CASE-RK01";
const g = globalThis as unknown as { __otSim?: ReturnType<typeof setTimeout>[] };

type Step = { atMin: number; run: () => unknown };
const say = (description: string, transcript: string, category: Parameters<typeof addEvent>[2]["category"], payload?: Parameters<typeof addEvent>[2]["payload"]) =>
  () => addEvent(SIM, CASE, { category, description, source: "audio", transcript, confidence: 0.93, payload });
const confirmLast = (reason?: string) => () => {
  const e = repo.caseEvents(db(), CASE).find((x) => x.status === "pending");
  if (e) return confirmEvent(SIM, e.id, reason ? { reason } : undefined);
};
const TIME_OUT = Object.fromEntries(["team_intro", "identity", "antibiotic", "critical_events", "imaging", "implants"].map((k) => [k, true]));
const SIGN_OUT = { procedure_recorded: true, counts: true, specimen: "none", equipment: "none", recovery: "Routine knee replacement recovery" };

/** The knee replacement from the demo story, in demo minutes after the case starts. */
const SCRIPT: Step[] = [
  { atMin: 0, run: () => { tickChecklist(SIM, CASE, "consent", true); tickChecklist(SIM, CASE, "site", true); return setSession(SIM, CASE, "start"); } },
  { atMin: 2, run: say("Spinal anaesthesia", "Spinal going in now", "medication", { drug: "bupivacaine", dose: 15, unit: "mg", route: "intrathecal" }) },
  { atMin: 3, run: confirmLast() },
  { atMin: 5, run: say("Vancomycin 1 g IV", "Giving one gram of vancomycin", "medication", { drug: "vancomycin", dose: 1, unit: "g", route: "IV" }) },
  { atMin: 6, run: confirmLast() },
  { atMin: 70, run: () => saveWhoChecklist(SIM, CASE, "time_out", TIME_OUT, true) },
  { atMin: 72, run: () => timerAction(SIM, CASE, "tourniquet", "start") },
  { atMin: 75, run: () => timerAction(SIM, CASE, "incision", "start") },
  { atMin: 85, run: () => setStep(SIM, CASE, { stepIndex: 5 }) },
  { atMin: 95, run: say("Femoral component size 6 opened", "Opening the size six femoral", "implant", { component: "femoral", size: "6" }) },
  { atMin: 97, run: confirmLast("Size 5 trial loose in flexion") },
  { atMin: 100, run: say("Tranexamic acid 1 g IV", "Giving tranexamic acid one gram", "medication", { drug: "tranexamic acid", dose: 1, unit: "g", route: "IV" }) },
  { atMin: 101, run: confirmLast() },
  { atMin: 140, run: () => timerAction(SIM, CASE, "tourniquet", "stop") },
  { atMin: 150, run: () => setStep(SIM, CASE, { stepIndex: 9 }) },
  { atMin: 158, run: () => saveWhoChecklist(SIM, CASE, "sign_out", SIGN_OUT, true) },
  { atMin: 160, run: () => setSession(SIM, CASE, "end") },
];

export function stopSimulation() {
  for (const t of g.__otSim ?? []) clearTimeout(t);
  g.__otSim = [];
}

/** Runs the scripted case through the normal services, at `speed` times real time. Starts from a fresh reset. */
export async function startSimulation(speed = 20) {
  stopSimulation();
  await resetDemo();
  setClock({ reset: true, speed });
  const errors: string[] = [];
  g.__otSim = SCRIPT.map((s) => setTimeout(async () => {
    try { await s.run(); } catch (e) { errors.push(`${s.atMin}: ${e instanceof Error ? e.message : e}`); console.error("sim step", s.atMin, e); }
  }, (s.atMin * 60_000) / speed));
  return { started: true, speed, totalMinutes: SCRIPT[SCRIPT.length - 1].atMin, realMinutes: Math.round((SCRIPT[SCRIPT.length - 1].atMin / speed) * 10) / 10 };
}
