import "server-only";
import type { DatabaseSync } from "node:sqlite";
import type { AiSource } from "@/types";
import { demoNow } from "../db";
import * as repo from "../repo";
import { label, misplaced, tag, usage } from "../rules/instruments";
import { QUESTIONS, WHO_LABEL } from "@/lib/who";

const hms = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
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
  add("team", "patient", "Team", `Team: ${c.team.map((m) => `${m.name} (${m.role.toLowerCase()})`).join("; ") || `surgeon ${c.surgeon}, anaesthetist ${c.anesthesiologist}`}. Anaesthesia: ${c.anesthesiaType ?? "not recorded"}`);
  if (c.startedAt) add("case:times", "event", "Case times", `Case started ${hhmm(c.startedAt)}${c.endedAt ? `, ended ${hhmm(c.endedAt)} after ${mins(c.startedAt, new Date(c.endedAt))} min` : `, running for ${mins(c.startedAt, now)} min`}`);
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
  {
    const said = QUESTIONS[w.kind].filter((q) => typeof w.answers[q.id]?.value === "string" && String(w.answers[q.id].value).trim()).map((q) => `${q.text.replace(/\s*\(or write none\)/i, "")}: ${w.answers[q.id].value}`);
    add(`checklist:${w.kind}`, "checklist", WHO_LABEL[w.kind], `${WHO_LABEL[w.kind]} completed ${hhmm(w.completedAt!)} by ${w.completedBy}${said.length ? `. ${said.join(". ")}` : ""}`);
  }
  const tick = c.checklist.filter((i) => i.completed);
  const tray = repo.getTray(d, caseId);
  if (tray) {
    const out = tray.items.filter((i) => !i.onTray);
    add("tray", "checklist", "Instrument tray", `Instruments counted in at ${hhmm(tray.countInAt)}: ${tray.items.length}. On the tray now: ${tray.items.length - out.length} of ${tray.items.length}.`
      + ` In use: ${out.map((i) => `${label(i.id)} since ${hhmm(i.since)}`).join("; ") || "none"}.`
      + ` First used, in order: ${tray.order.map((o) => `${label(o.id)} ${hhmm(o.at)}`).join("; ") || "none yet"}.`
      + (tray.countOutAt ? ` Counted out at ${hhmm(tray.countOutAt)}: ${tray.missing?.length ? `missing ${tray.missing.map(label).join(", ")}` : "all present"}.` : " Not counted out yet.")
      + ` Arrangement against the standard set-up: ${misplaced(tray).length ? `out of place: ${misplaced(tray).map(label).join(", ")}` : "every instrument on the tray is in its own place"}.`);
    const outOfPlace = new Set(misplaced(tray));
    for (const i of tray.items) { // one line per instrument, from the saved tracking history
      const u = usage(tray, i.id, now);
      const last = u.uses.slice(-3).map(([a, b]) => `${hms(a)} to ${b ? hms(b) : "now"}`).join(", ");
      const away = u.seconds >= 60 ? `${Math.floor(u.seconds / 60)} min ${u.seconds % 60} s` : `${u.seconds} s`;
      add(`tray:${tag(i.id)}`, "checklist", label(i.id), `${label(i.id)}: ${i.onTray ? `on the tray since ${hms(i.since)}${outOfPlace.has(i.id) ? ", but not in its own place" : ""}` : `in use, off the tray since ${hms(i.since)}`}. `
        + (u.times ? `Taken from the tray ${u.times} time${u.times > 1 ? "s" : ""}, ${away} in use in total (latest: ${last}).` : "Not used yet."));
    }
  }
  if (c.checklist.length) add("prep", "checklist", "Pre-op checklist", `Pre-op checklist: ${tick.length} of ${c.checklist.length} done. Not done: ${c.checklist.filter((i) => !i.completed).map((i) => i.label).join("; ") || "none"}`);
  return { text: lines.join("\n"), sources };
}

const TIMER_NAME = { anaesthesia: "Anaesthesia", tourniquet: "Tourniquet", incision: "Incision to closure" } as const;

/**
 * The key times of an operation, worked out in code from the record (never by the AI), one line each.
 * Every time and duration here also appears in buildRecord, so the note's fact check passes them.
 */
export function keyTimings(d: DatabaseSync, caseId: string): string[] {
  const c = repo.getCase(d, caseId);
  if (!c) return [];
  const out: string[] = [];
  if (c.startedAt) out.push(c.endedAt ? `Case: ${hhmm(c.startedAt)} to ${hhmm(c.endedAt)} (${mins(c.startedAt, new Date(c.endedAt))} min)` : `Case: started ${hhmm(c.startedAt)}, still running`);
  for (const t of repo.caseTimers(d, caseId)) {
    const p = t.kind === "tourniquet" && c.plan?.tourniquetPressure ? ` at ${c.plan.tourniquetPressure} mmHg` : "";
    out.push(`${TIMER_NAME[t.kind]}${p}: ${hhmm(t.startedAt)} to ${t.stoppedAt ? `${hhmm(t.stoppedAt)} (${mins(t.startedAt, new Date(t.stoppedAt))} min)` : "not stopped"}`);
  }
  for (const w of repo.checklists(d).filter((x) => x.caseId === caseId && x.completedAt))
    out.push(`${WHO_LABEL[w.kind]}: ${hhmm(w.completedAt!)}`);
  const tray = repo.getTray(d, caseId);
  if (tray) out.push(`Instrument count: in ${hhmm(tray.countInAt)}${tray.countOutAt ? `, out ${hhmm(tray.countOutAt)}${tray.missing?.length ? ` (missing ${tray.missing.map(label).join(", ")})` : " (all present)"}` : ", not counted out"}`);
  return out;
}

/** What the team asked Tara to note ("Tara, note that ..."), with the time and who said it. */
export function dictatedNotes(d: DatabaseSync, caseId: string): string[] {
  return repo.caseEvents(d, caseId).filter((e) => e.category === "note" && e.status === "confirmed")
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp)).map((e) => `${hhmm(e.timestamp)} ${e.description} (${e.createdBy ?? e.verifiedBy ?? "team"})`);
}

/** Every confirmed entry and acknowledged alert, in time order: the note's timeline, copied straight from the record. */
export function timeline(d: DatabaseSync, caseId: string): string[] {
  const events = repo.caseEvents(d, caseId).filter((e) => e.status === "confirmed").sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  const lines = events.map((e) => `${hhmm(e.timestamp)} ${e.description}`);
  for (const a of repo.caseAlerts(d, caseId).filter((x) => x.status === "acknowledged")) lines.push(`Alert acknowledged: ${a.title}${a.ackReason ? `. Reason given: "${a.ackReason}"` : ""}`);
  return lines;
}
