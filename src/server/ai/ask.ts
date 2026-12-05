import "server-only";
import { z } from "zod";
import type { Actor, AskResult } from "@/types";
import { addEvent, timerAction } from "../services";
import { timerFrom } from "../rules/timers";
import { dictation, unprofessional } from "../rules/dictation";
import { splitWake } from "@/lib/wake";
import { db } from "../db";
import { aiMode } from "./mode";
import { structured } from "./engine";
import { demoAsk } from "./demo";
import { buildRecord } from "./record";
import * as repo from "../repo";

// Tray alerts Tara has already told the team about (kept across reloads of the server code)
const told = ((globalThis as unknown as { __otTrayTold?: Set<string> }).__otTrayTold ??= new Set<string>());
/** Open tray problems not yet mentioned, in plain words; marks them as mentioned. `answered`: the answer was about the tray. */
function trayProblems(caseId: string, answered: boolean): string | undefined {
  const open = repo.caseAlerts(db(), caseId).filter((a) => a.status === "open" && (a.rule === "instrument_layout" || a.rule === "instrument_count") && !told.has(a.id));
  open.forEach((a) => told.add(a.id));
  if (answered || !open.length) return undefined;
  return open.map((a) => a.title.replace(/\s*\(I-0\d\)/g, "").replace(/^./, (c) => c.toLowerCase())).join("; ");
}

const AskOut = z.object({
  found: z.boolean(),
  answer: z.string(),
  spoken: z.string(),
  sourceIds: z.array(z.string()),
});

const SYSTEM = `You are the operating theatre assistant. You answer questions from the surgical team using ONLY the CASE RECORD in the user message.

Rules:
- Use only facts written in the record. Never use general medical knowledge to fill gaps.
- If the record does not contain the answer, set found=false, answer "Not in the record.", spoken "That is not in the record.", sourceIds [].
- Cite every record line you used by its bracketed id without brackets, for example "allergy:AL-RK1", "event:EV-1004", "timer:tourniquet".
- Copy times, doses and sizes exactly as written in the record. Do not calculate new times or durations: durations are already given.
- Answer in at most two short sentences. Start with the answer itself, for example "Yes. Penicillin, anaphylaxis."
- spoken is the same answer in at most 20 words, natural for text-to-speech. Say "I V" for IV.
- The record holds only confirmed entries. If asked about something not yet confirmed, say it is not in the record.`;

export async function ask(caseId: string, question: string, actor?: Actor): Promise<AskResult> {
  const t0 = Date.now();
  const w = splitWake(question); // typed "Tara, ..." reads the same as spoken
  if (w.woke && w.question) question = w.question;
  if (/^(?:ok(?:ay)?[\s,]+)?(?:thanks?|thank you)\b[\s\w,.!]{0,12}$/i.test(question.trim())) return { found: false, answer: "You're welcome.", spoken: "You're welcome.", sources: [], ms: Date.now() - t0 };
  // "Tara, note that ..." is not a question: it goes into the record as the surgeon's note, and into the operation note
  const note = dictation(question);
  if (note !== undefined && actor) {
    if (!note) return { found: false, answer: "What should I note? Say, for example: Tara, note that the patient has a loose front tooth.", spoken: "What should I note?", sources: [], ms: Date.now() - t0 };
    if (unprofessional(note)) return { found: false, answer: "I can't put that in the patient's record. Please say it in clinical terms.", spoken: "I can't put that in the record. Please say it in clinical terms.", sources: [], ms: Date.now() - t0 };
    const { event } = await addEvent(actor, caseId, { category: "note", description: note, source: "manual", transcript: question });
    return { found: true, answer: `Noted: ${note}`, spoken: "Noted.", sources: [{ kind: "event", id: `event:${event.id}`, label: "Surgeon's note" }], ms: Date.now() - t0 };
  }
  // "Tara, tourniquet on" / "Tara, spinal going in": a clock command, done at once like the buttons
  const clock = timerFrom(question);
  if (clock && actor) {
    const running = repo.caseTimers(db(), caseId).some((x) => x.kind === clock.timer.kind && x.startedAt && !x.stoppedAt);
    const name = clock.timer.kind;
    if (running === (clock.timer.action === "start")) {
      const msg = running ? `The ${name} clock is already running.` : `The ${name} clock isn't running.`;
      return { found: false, answer: msg, spoken: msg, sources: [], ms: Date.now() - t0 };
    }
    const { event } = await timerAction(actor, caseId, clock.timer.kind, clock.timer.action);
    return { found: true, answer: `${clock.description}. Clock ${clock.timer.action === "start" ? "started" : "stopped"}.`, spoken: `${clock.description}.`, sources: [{ kind: "event", id: `event:${event.id}`, label: clock.description }], ms: Date.now() - t0 };
  }
  const { text, sources } = buildRecord(db(), caseId);
  // Common questions (allergies, tourniquet, planned sizes, step, antibiotic) are answered by rules in milliseconds;
  // the AI (about 7 s) only handles the rest. "Was the femoral placed?" is not a plan question, so it goes to the AI.
  const quick = demoAsk(text, question);
  const q = question.toLowerCase();
  const quickOk = quick.found && (quick.sourceIds.some((s) => s.startsWith("tray")) || !(/implant|femoral|tibial|insert|component/.test(q) && !/plan|size/.test(q)));
  const out = aiMode() === "demo" || quickOk
    ? quick
    : await structured({
        kind: "ask", caseId, schema: AskOut, system: SYSTEM, effort: "low",
        content: [{ type: "text", text: `CASE RECORD\n${text}` }, { type: "text", text: `QUESTION: ${question}` }],
        logInput: { question },
      });
  let cited = out.sourceIds.map((id) => sources.get(id.replace(/^\[|\]$/g, ""))).filter((s): s is NonNullable<typeof s> => !!s);
  let { found, answer, spoken } = out;
  if (found && cited.length === 0) { found = false; answer = "Not in the record."; spoken = "That is not in the record."; } // never answer without a source
  if (!found) cited = [];
  // every clock time in the answer must come from the record
  const bad = (answer.match(/\b\d{1,2}:\d{2}\b/g) ?? []).filter((t) => !text.includes(t.padStart(5, "0")) && !text.includes(t));
  if (bad.length) answer += " (check: time not found in the record)";
  // an open tray problem (an instrument out of place, or not back) is raised once, after whatever was asked
  const tray = trayProblems(caseId, cited.some((x) => x.id.startsWith("tray")));
  if (tray) { answer = `${answer} Also: ${tray}.`; spoken = `${spoken} Also, ${tray}.`; }
  return { found, answer, spoken, sources: cited, ms: Date.now() - t0 };
}
