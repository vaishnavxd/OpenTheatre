"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowLeft, Check, Clock, FileText, Loader2, Printer, RotateCcw, ShieldCheck } from "lucide-react";
import { OverrideDialog } from "@/components/shared/override-dialog";
import { DocStatusBadge } from "@/components/shared/status";
import { Button, ButtonLink, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { useAppData } from "@/lib/store";
import { ageFromDob, formatTime } from "@/lib/utils";
import type { NoteSection } from "@/types";

/**
 * The operation note, as one document. After "End case" Tara drafts it from the confirmed record by herself;
 * the key timings and the timeline are worked out in code, so every time is exact. The surgeon reads, fixes and signs.
 */
export default function OperationNotePage() {
  const { caseId } = useParams<{ caseId: string }>();
  const { toast } = useToast();
  const { caseById, patientById, noteForCase, updateNoteSection, setNoteStatus, resolveNoteFlag, refresh, eventsForCase } = useAppData();
  const c = caseById(caseId);
  const p = c && patientById(c.patientId);
  const note = c && noteForCase(caseId);
  const [drafting, setDrafting] = useState(false);
  const [resolving, setResolving] = useState<number | null>(null);
  const [savedAt, setSavedAt] = useState("");
  const auto = useRef(false);

  async function draft() {
    setDrafting(true);
    try {
      const r = await api<{ note: { checkFlags?: unknown[] } }>("/api/ai/note", { body: { caseId } });
      await refresh();
      const n = r.note.checkFlags?.length ?? 0;
      toast({ title: "Note drafted from the record", description: n ? `${n} item${n > 1 ? "s" : ""} to check before signing.` : "Every time, dose and size matches the record.", tone: n ? "info" : "success" });
    } catch (e) {
      toast({ title: "Couldn't draft the note", description: e instanceof Error ? e.message : "Try again", tone: "error" });
    } finally {
      setDrafting(false);
    }
  }

  // a finished case with no written note: draft it straight away, nobody has to ask
  const unwritten = !note?.generatedAt;
  useEffect(() => {
    if (auto.current || c?.status !== "completed" || !unwritten || note?.status === "approved") return;
    const t = setTimeout(() => { if (auto.current) return; auto.current = true; void draft(); }, 0); // guard set inside: dev mode runs effects twice
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per visit
  }, [c?.status, unwritten]);

  if (!c || !p) return <p className="py-10 text-ink-2">No case with id {caseId}.</p>;

  const flags = (note?.checkFlags ?? []).map((f, i) => ({ ...f, i })).filter((f) => !f.resolved);
  const signed = note?.status === "approved";
  const confirmed = eventsForCase(caseId).filter((e) => e.status === "confirmed").length;

  async function saveSection(s: NoteSection, content: string) {
    if (!note || content === s.content) return;
    await updateNoteSection(note.id, s.id, content);
    setSavedAt(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }));
  }
  async function sign() {
    if (!note) return;
    if (await setNoteStatus(note.id, "approved")) toast({ title: "Note signed and locked", tone: "success" });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-16">
      <div className="no-print flex items-center justify-between gap-3">
        <Link href={`/theatre/${caseId}/display`} className="flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to the theatre</Link>
        {savedAt && <span className="text-xs text-ink-3">Saved {savedAt}</span>}
      </div>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-sm text-ink-2"><FileText className="h-4 w-4 text-accent" aria-hidden="true" /> Operation note {note && <DocStatusBadge status={note.status} />}</p>
          <h1 className="mt-1 font-display text-3xl font-semibold">{p.name}</h1>
          <p className="mt-1 text-ink-2">{ageFromDob(p.dob)} y · {p.gender} · {c.procedure} · {c.orRoom} · {c.surgeon}</p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          {note && !signed && <Button variant="secondary" onClick={() => void draft()} disabled={drafting}><RotateCcw className="h-4 w-4" aria-hidden="true" /> Redraft</Button>}
          {note && !signed && <Button onClick={() => void sign()} disabled={drafting || flags.length > 0} title={flags.length ? "Check the flagged items first" : undefined}><ShieldCheck className="h-4 w-4" aria-hidden="true" /> Approve and sign</Button>}
          {signed && <Button variant="secondary" onClick={() => void setNoteStatus(note!.id, "draft")}><RotateCcw className="h-4 w-4" aria-hidden="true" /> Reopen</Button>}
          {signed && <Button onClick={() => window.print()}><Printer className="h-4 w-4" aria-hidden="true" /> Save PDF</Button>}
        </div>
      </header>

      {c.status !== "completed" && !note && (
        <div className="rounded-2xl border border-line bg-surface p-8 text-center">
          <Clock className="mx-auto h-8 w-8 text-ink-3" aria-hidden="true" />
          <p className="mt-3 font-medium">The note is written when the case ends</p>
          <p className="mt-1 text-sm text-ink-2">Press End case on the wall display. Tara then drafts the note here from the {confirmed} confirmed entries.</p>
          <div className="mt-4 flex justify-center gap-2">
            <ButtonLink href={`/theatre/${caseId}/display`}>Open the wall display</ButtonLink>
            <Button variant="secondary" onClick={() => void draft()} disabled={drafting}>Draft it now anyway</Button>
          </div>
        </div>
      )}

      {drafting && (
        <div role="status" className="flex items-center gap-4 rounded-2xl border border-accent/40 bg-accent/10 p-5">
          <Loader2 className="h-6 w-6 shrink-0 animate-spin text-accent" aria-hidden="true" />
          <div>
            <p className="font-medium">Tara is writing the note from the record</p>
            <p className="text-sm text-ink-2">{confirmed} confirmed entries, the timers and the checklists. Times are copied exactly. About 20 seconds.</p>
          </div>
        </div>
      )}

      {flags.length > 0 && (
        <section className="no-print space-y-2 rounded-2xl border border-warn/50 bg-warn/10 p-5" aria-label="Items to check">
          <p className="flex items-center gap-2 font-medium text-warn-ink"><AlertTriangle className="h-5 w-5" aria-hidden="true" /> Check {flags.length} item{flags.length > 1 ? "s" : ""} before signing</p>
          <ul className="space-y-2">
            {flags.map((f) => (
              <li key={f.i} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface px-4 py-2.5 text-sm">
                <span><strong>&ldquo;{f.text}&rdquo;</strong> in {note?.sections.find((s) => s.id === f.sectionId)?.title}: {f.problem.toLowerCase()}.</span>
                <span className="flex gap-2">
                  <a href={`#${f.sectionId}`} className="rounded-lg px-3 py-1.5 text-ink-2 hover:bg-inset">Fix it</a>
                  <Button size="sm" variant="secondary" onClick={() => setResolving(f.i)}>It&rsquo;s correct</Button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {note && (
        <article className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {note.sections.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-24 px-6 py-5">
              <h2 className="text-sm font-semibold text-accent">{s.title}</h2>
              {signed ? (
                <p className="mt-2 whitespace-pre-line leading-relaxed">{s.content || "Not recorded."}</p>
              ) : (
                <textarea key={`${s.id}:${s.content}`} defaultValue={s.content} aria-label={s.title} onBlur={(e) => void saveSection(s, e.target.value)}
                  rows={Math.max(2, s.content.split("\n").length + Math.floor(s.content.length / 90))} placeholder="Not recorded."
                  className="mt-2 w-full resize-y rounded-lg bg-transparent leading-relaxed outline-none placeholder:text-ink-3 focus:bg-inset focus:px-3 focus:py-2" />
              )}
            </section>
          ))}
        </article>
      )}

      {signed && note?.approvedBy && (
        <p className="flex items-center gap-2 text-sm text-ok-ink"><Check className="h-4 w-4" aria-hidden="true" /> Signed by {note.approvedBy}{note.approvedAt ? ` at ${formatTime(note.approvedAt)}` : ""}. The note is locked.</p>
      )}

      <OverrideDialog open={resolving !== null} title="Keep this as written?"
        lines={resolving !== null && note?.checkFlags?.[resolving] ? [`${note.checkFlags[resolving].text}: ${note.checkFlags[resolving].problem}`] : []}
        confirmLabel="Keep it" onCancel={() => setResolving(null)}
        onConfirm={async (reason) => { const i = resolving!; setResolving(null); if (note) await resolveNoteFlag(note.id, i, reason); }} />
    </div>
  );
}
