import "server-only";
import { z } from "zod";
import type { Actor, NoteSection } from "@/types";
import { db } from "../db";
import { allowedFacts, checkNote } from "../rules/note-check";
import * as repo from "../repo";
import { ensureNote, saveDraftNote } from "../services";
import { structured } from "./engine";
import { demoNote } from "./demo";
import { aiMode } from "./mode";
import { buildRecord, dictatedNotes, keyTimings, timeline } from "./record";

const NoteOut = z.object({
  sections: z.array(z.object({
    id: z.enum(["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s11"]),
    content: z.string(),
    sourceIds: z.array(z.string()),
  })),
});

const SYSTEM = `Write a surgical operation note from the CASE RECORD only.
- Fill each section id you are given. Plain clinical English, short sentences, past tense.
- Every time, dose, size, lot, pressure and duration must be copied exactly from the record. Do not round, convert or calculate.
- If a section has no information in the record, write "Not recorded." Do not invent findings, complications, blood loss or closure details.
- Mention every acknowledged alert with the reason given (for example a size change) in "Important surgical events".
- In "Complications", write "None recorded." unless the record has an unexpected event.
- "Procedure summary" is 3 to 5 sentences on what was done, in order. The key timings are listed elsewhere: do not repeat timer durations or list every time.
- "Post-operative notes": use the sign out answers (recovery concerns, specimens, equipment problems) if the record has them. Do not repeat the team's dictated notes (entries of type "note"): code lists them under this section word for word.
- Cite the record ids you used in each section in sourceIds, without brackets.
Sections: s4 Pre-operative diagnosis, s5 Post-operative diagnosis, s6 Procedure summary, s7 Instruments and implants, s8 Medication records, s10 Complications, s11 Post-operative notes.
Leave s1, s2, s3 and s9 out: they are filled in code from the booking and the timeline.`;

export async function draftNote(actor: Actor, caseId: string) {
  const { note } = await ensureNote(actor, caseId);
  const d = db();
  const rec = buildRecord(d, caseId);
  const out = aiMode() === "demo"
    ? demoNote(rec.text)
    : await structured({
        kind: "note", caseId, schema: NoteOut, system: SYSTEM, effort: "medium", timeoutMs: 120_000,
        content: [{ type: "text", text: `CASE RECORD\n${rec.text}` }], logInput: { caseId },
      });
  const fresh = repo.getNote(d, note.id)!;
  const c = repo.getCase(d, caseId)!;
  const booking = `${c.procedure}, ${c.orRoom}, ${new Date(c.startedAt ?? c.scheduledAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}. Anaesthesia: ${c.anesthesiaType ?? "as recorded"}.`;
  const times = keyTimings(d, caseId), events = timeline(d, caseId), said = dictatedNotes(d, caseId); // exact times, worked out in code
  const sections: NoteSection[] = fresh.sections.map((s) => {
    const o = out.sections.find((x) => x.id === s.id);
    if (s.id === "s2") return { ...s, content: [booking, "Key timings:", ...times.map((t) => `- ${t}`)].join("\n") };
    if (s.id === "s9") return { ...s, content: events.length ? events.map((t) => `- ${t}`).join("\n") : "None recorded." };
    if (s.id === "s11" && said.length) { // the team's own words, copied as they were said
      const base = o?.content && !/^not recorded\.?$/i.test(o.content.trim()) ? `${o.content}\n\n` : "";
      return { ...s, content: `${base}Notes dictated during the operation:\n${said.map((t) => `- ${t}`).join("\n")}` };
    }
    if (!o || ["s1", "s3"].includes(s.id)) return s;
    return { ...s, content: o.content, sourceEventIds: o.sourceIds.filter((i) => i.startsWith("event:")).map((i) => i.slice(6)) };
  });
  // the skeleton's own lines (instruments, medicines) come from the plan; the record includes the plan, so they pass
  const flags = checkNote(sections, allowedFacts(rec.text));
  return saveDraftNote(actor, note.id, sections, flags);
}
