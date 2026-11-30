import "server-only";
import { z } from "zod";
import type { AskResult } from "@/types";
import { db } from "../db";
import { aiMode } from "./mode";
import { structured } from "./engine";
import { demoAsk } from "./demo";
import { buildRecord } from "./record";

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

export async function ask(caseId: string, question: string): Promise<AskResult> {
  const t0 = Date.now();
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
  return { found, answer, spoken, sources: cited, ms: Date.now() - t0 };
}
