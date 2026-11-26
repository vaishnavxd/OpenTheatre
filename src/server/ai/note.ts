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
import { buildRecord } from "./record";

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
- Cite the record ids you used in each section in sourceIds, without brackets.
Sections: s4 Pre-operative diagnosis, s5 Post-operative diagnosis, s6 Procedure summary, s7 Instruments and implants, s8 Medication records, s9 Important surgical events, s10 Complications, s11 Post-operative notes.
Leave s1, s2 and s3 out: they are filled from the booking.`;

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
  const sections: NoteSection[] = fresh.sections.map((s) => {
    const o = out.sections.find((x) => x.id === s.id);
    if (!o || ["s1", "s2", "s3"].includes(s.id)) return s;
    return { ...s, content: o.content, sourceEventIds: o.sourceIds.filter((i) => i.startsWith("event:")).map((i) => i.slice(6)) };
  });
  // the skeleton's own lines (instruments, medicines) come from the plan; the record includes the plan, so they pass
  const flags = checkNote(sections, allowedFacts(rec.text));
  return saveDraftNote(actor, note.id, sections, flags);
}
