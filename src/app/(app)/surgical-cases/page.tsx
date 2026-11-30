"use client";

import { Elapsed } from "@/components/shared/elapsed";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertTriangle, CheckCircle2, ClipboardList, FileText, MonitorPlay, Plus, Search, Smartphone } from "lucide-react";
import { useOverride } from "@/components/shared/use-override";
import { Button, ButtonLink } from "@/components/ui";
import { caseReadiness } from "@/lib/readiness";
import { useAppData } from "@/lib/store";
import { cn, formatDate, formatTime } from "@/lib/utils";
import type { SurgicalCase } from "@/types";

const PRIORITY: Record<string, string> = { Emergency: "bg-critical/15 text-critical", Urgent: "bg-warn/15 text-warn-ink", Routine: "bg-inset text-ink-2" };

export default function CasesPage() {
  const { cases, patientById, noteForCase, startSession } = useAppData();
  const router = useRouter();
  const { guard, dialog } = useOverride();
  const [query, setQuery] = useState("");

  const term = query.trim().toLowerCase();
  const match = (c: SurgicalCase) => !term || [c.id, c.procedure, c.surgeon, c.orRoom, patientById(c.patientId)?.name ?? ""].some((s) => s.toLowerCase().includes(term));
  const by = (s: SurgicalCase["status"]) => cases.filter((c) => c.status === s && match(c)).sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  const running = by("in_progress"), upcoming = by("scheduled"), done = [...by("completed"), ...by("cancelled")].reverse();

  async function start(c: SurgicalCase) {
    const ok = await guard((reason) => startSession(c.id, reason ? { reason } : undefined), "Some checks are not done", "Start anyway");
    if (ok) router.push(`/theatre/${c.id}/display`);
  }

  const who = (c: SurgicalCase) => {
    const p = patientById(c.patientId);
    return <><span className="font-semibold">{p?.name ?? c.patientId}</span>{p && <span className="text-ink-2"> · {p.allergies.some((a) => a.severity === "severe") && <AlertTriangle className="mr-0.5 inline h-3.5 w-3.5 align-[-2px] text-critical" aria-label="Severe allergy" />}{p.allergies.map((a) => a.allergen).join(", ") || "no allergies"}</span>}</>;
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {dialog}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">Cases</h1>
          <p className="mt-1 text-ink-2">{running.length} in surgery · {upcoming.length} scheduled · {done.length} finished</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <label className="relative">
            <span className="sr-only">Search cases</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Patient, procedure, surgeon"
              className="h-11 w-72 rounded-xl border border-line bg-surface pl-10 pr-4 text-ink placeholder:text-ink-3 focus:border-accent/60 focus:outline-none" />
          </label>
          <ButtonLink href="/surgical-cases/new"><Plus className="h-4 w-4" aria-hidden="true" /> Book a case</ButtonLink>
        </div>
      </div>

      {running.length > 0 && (
        <section aria-label="In surgery now" className="space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-medium text-ok-ink"><span className="h-2 w-2 animate-pulse rounded-full bg-ok" />In surgery now</h2>
          {running.map((c) => {
            const steps = c.plan?.steps ?? c.planSteps ?? [];
            const i = c.stepIndex ?? 0;
            return (
              <article key={c.id} className="rounded-2xl border border-ok/40 bg-surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-lg">{who(c)}</p>
                    <p className="mt-1 text-xl font-semibold">{c.procedure}</p>
                    <p className="mt-1 text-sm text-ink-2">{c.orRoom} · {c.surgeon} · anaesthetist {c.anesthesiologist}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-3xl font-semibold tabular-nums">{c.startedAt ? <Elapsed start={c.startedAt} /> : "–"}</p>
                    <p className="text-xs text-ink-3">since {c.startedAt ? formatTime(c.startedAt) : "start"}</p>
                  </div>
                </div>
                {steps.length > 0 && (
                  <div className="mt-4">
                    <p className="mb-1.5 text-sm text-ink-2">Step {i + 1} of {steps.length}: <span className="font-medium text-ink">{steps[i]}</span></p>
                    <div className="flex gap-1" aria-hidden="true">{steps.map((s, k) => <span key={s} className={cn("h-1.5 flex-1 rounded-full", k < i ? "bg-ok" : k === i ? "bg-accent" : "bg-inset")} />)}</div>
                  </div>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  <ButtonLink href={`/theatre/${c.id}/display`}><MonitorPlay className="h-4 w-4" aria-hidden="true" /> Wall display</ButtonLink>
                  <ButtonLink href={`/theatre/${c.id}/nurse`} variant="secondary"><Smartphone className="h-4 w-4" aria-hidden="true" /> Nurse phone</ButtonLink>
                </div>
              </article>
            );
          })}
        </section>
      )}

      <section aria-label="Scheduled" className="space-y-3">
        <h2 className="text-sm font-medium text-ink-2">Scheduled</h2>
        {upcoming.length === 0 && <p className="rounded-2xl border border-dashed border-line p-6 text-center text-ink-3">Nothing booked{term ? " matches" : ""}.</p>}
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {upcoming.map((c) => {
            const r = caseReadiness(c);
            const ticked = c.checklist.filter((x) => x.completed).length;
            return (
              <li key={c.id} className="flex flex-col rounded-2xl border border-line bg-surface p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="text-center">
                    <p className="font-mono text-2xl font-semibold tabular-nums">{formatTime(c.scheduledAt)}</p>
                    <p className="text-xs text-ink-3">{formatDate(c.scheduledAt)}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate">{who(c)}</p>
                    <p className="mt-0.5 font-medium">{c.procedure}</p>
                    <p className="mt-0.5 text-sm text-ink-2">{c.orRoom} · {c.surgeon}</p>
                  </div>
                  {c.priority && <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-medium", PRIORITY[c.priority])}>{c.priority}</span>}
                </div>
                <p className={cn("mt-4 flex items-center gap-2 rounded-xl px-3 py-2 text-sm", r.state === "ready" ? "bg-ok/10 text-ok-ink" : "bg-warn/10 text-warn-ink")}>
                  {r.state === "ready" ? <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" /> : <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  {r.state === "ready" ? `Ready to start · checklist ${ticked} of ${c.checklist.length}` : `${r.reasons.length} check${r.reasons.length > 1 ? "s" : ""} left: ${r.reasons[0].replace(": not done", "")}`}
                </p>
                <div className="mt-4 flex gap-2">
                  <ButtonLink href={`/planning/${c.id}`} variant="secondary" className="flex-1"><ClipboardList className="h-4 w-4" aria-hidden="true" /> Case prep</ButtonLink>
                  <Button className="flex-1" onClick={() => void start(c)}>Start case</Button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {done.length > 0 && (
        <section aria-label="Finished" className="space-y-3">
          <h2 className="text-sm font-medium text-ink-2">Finished</h2>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
            {done.map((c) => {
              const n = noteForCase(c.id);
              return (
                <li key={c.id} className="flex flex-wrap items-center gap-4 px-5 py-3">
                  <span className="w-28 font-mono text-sm tabular-nums text-ink-2">{c.endedAt ? `${formatTime(c.startedAt ?? c.scheduledAt)}–${formatTime(c.endedAt)}` : formatTime(c.scheduledAt)}</span>
                  <span className="min-w-0 flex-1"><span className="font-medium">{patientById(c.patientId)?.name}</span> <span className="text-ink-2">· {c.procedure}</span></span>
                  {c.status === "cancelled" ? <span className="text-sm text-ink-3">Cancelled</span> : (
                    <Link href={`/documentation/${c.id}`} className="flex items-center gap-1.5 text-sm text-accent hover:underline">
                      <FileText className="h-4 w-4" aria-hidden="true" /> {n?.status === "approved" ? "Note signed" : n?.generatedAt ? "Note to sign" : "Write the note"}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
