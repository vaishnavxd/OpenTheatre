import "server-only";
import type { DatabaseSync } from "node:sqlite";
import type { AiSource } from "@/types";
import { demoNow } from "../db";
import * as repo from "../repo";

const hhmm = (iso: string | Date) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const mins = (from: string, to: Date) => Math.max(0, Math.round((to.getTime() - new Date(from).getTime()) / 60000));

/**
 * The plain-text case record the assistant answers from. Built in a fixed order, one id per line.
 * Code works out every duration, so the model never does date arithmetic. Only CONFIRMED events are included.
 */
export function buildRecord(d: DatabaseSync, caseId: string): { text: string; sources: Map<string, AiSource> } {
  const c = repo.getCase(d, caseId);
  if (!c) throw new Error(`No case ${caseId}`);
  const p = repo.getPatient(d, c.patientId)!;
  const now = demoNow(d);
  const lines: string[] = [];
  const sources = new Map<string, AiSource>();
  const add = (id: string, kind: AiSource["kind"], label: string, text: string) => { lines.push(`[${id}] ${text}`); sources.set(id, { kind, id, label }); };

  lines.push(`CASE ${c.id} · ${c.procedure} · ${c.orRoom} · scheduled ${hhmm(c.scheduledAt)} · status ${c.status.replace("_", " ")} · now ${hhmm(now)}`);
  const age = Math.floor((now.getTime() - new Date(p.dob).getTime()) / 31_557_600_000);
  add("patient", "patient", "Patient", `${p.name}, ${age} y, ${p.gender.toLowerCase()}${p.weightKg ? `, ${p.weightKg} kg` : ""}, blood group ${p.bloodGroup}${p.mrn ? `, MRN ${p.mrn}` : ""}`);
  if (!p.allergies.length) add("allergy:none", "patient", "Allergies", "No known allergies on record");
  for (const a of p.allergies) add(`allergy:${a.id}`, "patient", `Allergy: ${a.allergen}`, `Allergy: ${a.allergen}, ${a.severity}, ${a.reaction} (noted ${a.notedAt.slice(0, 4)})`);
  add("history", "patient", "History", `${p.conditions.map((x) => x.name).join("; ") || "No conditions recorded"}. Current medicines: ${p.medications.filter((m) => m.active).map((m) => `${m.name} ${m.dose}`).join("; ") || "none"}`);
  if (c.plan) {
    for (const m of c.plan.medicines) add(`plan:med:${m.name}`, "plan", `Plan: ${m.name}`, `Planned ${m.name} ${m.dose} ${m.unit} ${m.route}, ${m.timing.replace("_", "-")}${m.note ? ` (${m.note})` : ""}`);
    for (const i of c.plan.implants) add(`plan:implant:${i.component}`, "plan", `Plan: ${i.component}`, `Planned ${i.component} ${i.component === "insert" ? "thickness" : "component size"} ${i.size}${i.ref ? ` (${i.ref})` : ""}`);
    add("plan:tourniquet", "plan", "Plan: tourniquet", `Planned tourniquet ${c.plan.tourniquetPressure ?? "?"} mmHg, alert at ${c.plan.tourniquetLimitMin} min`);
  } else {
    c.plannedMedicines.forEach((m, i) => add(`plan:med:${i + 1}`, "plan", "Plan: medicine", `Planned medicine: ${m}`));
    c.plannedImplants.forEach((m, i) => add(`plan:implant:${i + 1}`, "plan", "Plan: implant", `Planned implant: ${m}`));
  }
  const steps = c.plan?.steps ?? c.planSteps;
  if (steps?.length) add("step", "plan", "Current step", `Current step ${(c.stepIndex ?? 0) + 1} of ${steps.length}: ${steps[c.stepIndex ?? 0]}`);
  for (const t of repo.caseTimers(d, caseId)) {
    const end = t.stoppedAt ? new Date(t.stoppedAt) : now;
    add(`timer:${t.kind}`, "timer", `${t.kind} timer`, `${t.kind} timer started ${hhmm(t.startedAt)}, ${t.stoppedAt ? `stopped ${hhmm(t.stoppedAt)} after` : "running for"} ${mins(t.startedAt, end)} min`);
  }
  const events = repo.caseEvents(d, caseId).filter((e) => e.status === "confirmed").sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  for (const e of events) add(`event:${e.id}`, "event", `${hhmm(e.timestamp)} ${e.description}`, `${hhmm(e.timestamp)} ${e.category.replace("_", " ")}: ${e.description} (confirmed by ${e.verifiedBy ?? "staff"})`);
  for (const a of repo.caseAlerts(d, caseId).filter((x) => x.status === "acknowledged"))
    add(`alert:${a.id}`, "event", a.title, `Alert acknowledged: ${a.title}${a.ackReason ? `. Reason given: "${a.ackReason}"` : ""}`);
  for (const w of repo.checklists(d).filter((x) => x.caseId === caseId && x.completedAt))
    add(`checklist:${w.kind}`, "checklist", w.kind === "time_out" ? "Time out" : "Sign out", `${w.kind === "time_out" ? "Time out" : "Sign out"} completed ${hhmm(w.completedAt!)} by ${w.completedBy}`);
  const tick = c.checklist.filter((i) => i.completed);
  if (c.checklist.length) add("prep", "checklist", "Pre-op checklist", `Pre-op checklist: ${tick.length} of ${c.checklist.length} done. Not done: ${c.checklist.filter((i) => !i.completed).map((i) => i.label).join("; ") || "none"}`);
  return { text: lines.join("\n"), sources };
}
