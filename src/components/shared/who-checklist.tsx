"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { speak } from "@/lib/voice-out";
import { useAppData } from "@/lib/store";
import { QUESTIONS } from "@/lib/who";
import { formatTime } from "@/lib/utils";

const PROPHYLAXIS = /vancomycin|cefazolin|cefuroxime|clindamycin|gentamicin|ampicillin|piperacillin/i;

/** WHO Time Out / Sign Out. Complete needs every question answered; the spoken summary is built by the server from the record. */
export function WhoChecklistDialog({ caseId, kind, open, onClose, large = false }: { caseId: string; kind: "time_out" | "sign_out"; open: boolean; onClose: () => void; large?: boolean }) {
  const { whoChecklist, saveWhoChecklist, eventsForCase } = useAppData();
  const saved = whoChecklist(caseId, kind);
  const qs = QUESTIONS[kind];
  const given = eventsForCase(caseId).some((e) => e.status === "confirmed" && PROPHYLAXIS.test(e.description));
  const [local, setLocal] = useState<Record<string, boolean | string>>({});
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  const value = (id: string) => local[id] ?? saved?.answers[id]?.value ?? (id === "antibiotic" && given ? true : id === "counts" ? false : kind === "sign_out" && qs.find((q) => q.id === id)?.type === "text" ? "" : false);
  const title = kind === "time_out" ? "Time out" : "Sign out";
  const text = large ? "text-2xl" : "text-sm";

  async function complete() {
    setBusy(true);
    const answers = Object.fromEntries(qs.map((q) => [q.id, value(q.id)]));
    const r = await saveWhoChecklist(caseId, kind, answers as Record<string, boolean | string>, true);
    setBusy(false);
    if (r?.summary) { setSummary(r.summary); speak(r.summary); }
  }

  return (
    <Dialog open={open} onClose={() => { setSummary(""); onClose(); }} title={`${title} checklist`} size="lg"
      footer={summary || saved?.completedAt
        ? <Button onClick={() => { setSummary(""); onClose(); }}>Close</Button>
        : <><Button variant="ghost" onClick={onClose}>Cancel</Button><Button disabled={busy} onClick={complete}>Complete {title.toLowerCase()}</Button></>}>
      {saved?.completedAt && !summary ? (
        <p className={text}>Completed by {saved.completedBy} at {formatTime(saved.completedAt)}.</p>
      ) : summary ? (
        <p role="status" className={`${text} font-medium`}>{summary}</p>
      ) : (
        <ul className="space-y-3">
          {qs.map((q) => (
            <li key={q.id}>
              {q.type === "check" ? (
                <label className={`flex min-h-12 cursor-pointer items-start gap-3 ${text}`}>
                  <input type="checkbox" className="mt-1 h-5 w-5 accent-[var(--color-accent)]" checked={value(q.id) === true} onChange={(e) => setLocal((s) => ({ ...s, [q.id]: e.target.checked }))} />
                  <span>{q.text}{q.id === "antibiotic" && given && <span className="ml-2 text-ok-ink"> (found in the record)</span>}</span>
                </label>
              ) : (
                <label className={`block ${text}`}>
                  <span className="mb-1 block">{q.text}</span>
                  <input className="h-12 w-full rounded-lg border border-line bg-inset px-3" value={String(value(q.id) || "")} onChange={(e) => setLocal((s) => ({ ...s, [q.id]: e.target.value }))} />
                </label>
              )}
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
