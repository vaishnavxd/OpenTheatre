"use client";

// Today: the next thing to do, the numbers that matter, the live case, the day's list, rooms and recent entries.
import Link from "next/link";
import { ArrowRight, CalendarDays, CheckCircle2, FileText, MonitorDot, Plus } from "lucide-react";
import { AllergyBar } from "@/components/shared/allergy-bar";
import { Stat } from "@/components/shared/stat";
import { CaseStatusBadge, EventStatusBadge } from "@/components/shared/status";
import { Badge, ButtonLink } from "@/components/ui";
import { HOSPITAL_NAME } from "@/lib/mock-data";
import { caseReadiness } from "@/lib/readiness";
import { useAppData, useDemoNow } from "@/lib/store";
import { elapsed } from "@/lib/use-clock";
import { formatTime, isSameDay } from "@/lib/utils";
import { EVENT_CATEGORY_LABELS, type OrRoomStatus, type SurgicalCase } from "@/types";

const ROOM_DOT: Record<OrRoomStatus, string> = { available: "bg-ok", in_use: "bg-accent", preparation: "bg-warn", cleaning: "bg-ink-3", maintenance: "bg-critical" };
const ROOM_LABEL: Record<OrRoomStatus, string> = { available: "Free", in_use: "In use", preparation: "Preparing", cleaning: "Cleaning", maintenance: "Maintenance" };

export default function DashboardPage() {
  const { cases, events, notes, rooms, timers, patientById, caseById, now } = useAppData();
  const liveNow = useDemoNow(1000);

  const today = cases
    .filter((c) => isSameDay(c.scheduledAt, now))
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  const blockedOf = (c: SurgicalCase) => c.status === "scheduled" && caseReadiness(c).state === "blocked";
  const blocked = today.filter(blockedOf);
  const name = (c: SurgicalCase) => patientById(c.patientId)?.name ?? c.patientId;

  const running = today.find((c) => c.status === "in_progress");
  const nextBlocked = blocked[0];
  const nextReady = today.find((c) => c.status === "scheduled" && !blockedOf(c));
  const noteDue = today.find((c) => c.status === "completed" && notes.find((n) => n.caseId === c.id)?.status !== "approved");
  const roomsInUse = rooms.filter((r) => r.status === "in_use" || r.status === "preparation").length;
  const notesToSign = notes.filter((n) => n.status !== "approved").length;
  const doneToday = today.filter((c) => c.status === "completed").length;

  let step: { title: string; detail: string; actions: { label: string; href: string; primary?: boolean }[] } | null = null;
  if (running) {
    const waiting = events.filter((e) => e.caseId === running.id && e.status === "pending").length;
    step = { title: `${name(running)} is in surgery`, detail: `${running.procedure} · ${running.orRoom}${waiting ? ` · ${waiting} waiting for the nurse` : ""}`, actions: [{ label: "Open the wall display", href: `/theatre/${running.id}/display`, primary: true }, { label: "Nurse phone", href: `/theatre/${running.id}/nurse` }] };
  } else if (nextBlocked) {
    const r = caseReadiness(nextBlocked);
    step = { title: `Get ${name(nextBlocked)} ready for ${formatTime(nextBlocked.scheduledAt)}`, detail: `${r.reasons[0]}${r.reasons.length > 1 ? ` and ${r.reasons.length - 1} more` : ""}`, actions: [{ label: "Open the checklist", href: `/planning/${nextBlocked.id}`, primary: true }] };
  } else if (nextReady) {
    step = { title: `${name(nextReady)} is ready`, detail: `${nextReady.procedure} · ${formatTime(nextReady.scheduledAt)} · ${nextReady.orRoom}`, actions: [{ label: "Start the case", href: `/planning/${nextReady.id}`, primary: true }] };
  } else if (noteDue) {
    step = { title: `Write the note for ${name(noteDue)}`, detail: "The operation is finished. The assistant can draft the note from what was recorded.", actions: [{ label: "Open the note", href: `/documentation/${noteDue.id}`, primary: true }] };
  }

  // the live case card
  const liveCase = running ?? today[0];
  const livePatient = liveCase ? patientById(liveCase.patientId) : undefined;
  const liveSteps = liveCase?.plan?.steps ?? liveCase?.planSteps ?? [];
  const liveCur = Math.min(liveCase?.stepIndex ?? 0, Math.max(liveSteps.length - 1, 0));
  const incision = liveCase ? timers.filter((t) => t.caseId === liveCase.id && t.kind === "incision").at(-1) : undefined;

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 pb-16">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] text-ink-2">{HOSPITAL_NAME}</p>
          <h1 className="font-display text-[34px] font-semibold leading-tight">Today</h1>
          <p className="text-[15px] text-ink-2">{now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
        </div>
        <ButtonLink href="/surgical-cases/new" variant="secondary"><Plus className="h-4 w-4" aria-hidden="true" /> Book a case</ButtonLink>
      </header>

      {step && (
        <section aria-label="Next step" className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-accent/30 bg-accent/10 p-5">
          <div className="min-w-0">
            <p className="text-[13px] text-accent-ink">Next</p>
            <h2 className="mt-0.5 text-[20px] font-semibold leading-snug">{step.title}</h2>
            <p className="mt-0.5 text-[15px] text-ink-2">{step.detail}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {step.actions.map((a) => <ButtonLink key={a.href} href={a.href} variant={a.primary ? "primary" : "secondary"} size="lg">{a.label}{a.primary && <ArrowRight className="h-4 w-4" aria-hidden="true" />}</ButtonLink>)}
          </div>
        </section>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Scheduled today" value={today.length} hint={blocked.length ? `${blocked.length} blocked` : "all clear"} tone="danger" icon={<CalendarDays />} />
        <Stat label="Rooms in use" value={`${roomsInUse} of ${rooms.length}`} hint={`${rooms.length - roomsInUse} free`} tone="navy" icon={<MonitorDot />} />
        <Stat label="Completed today" value={doneToday} hint="operations finished" tone="success" icon={<CheckCircle2 />} />
        <Stat label="Notes to sign" value={notesToSign} hint="waiting for a surgeon" tone="warning" icon={<FileText />} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          {liveCase && (
            <section aria-label="Live case" className="rounded-xl bg-surface p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] text-ink-2">{running ? "In surgery now" : "First on the list"} · {liveCase.orRoom}</p>
                  <h2 className="mt-1 font-display text-[26px] font-semibold leading-tight">{liveCase.procedure}</h2>
                  <p className="mt-1 text-[15px] text-ink-2">{livePatient?.name} · {liveCase.surgeon}</p>
                </div>
                {running && (
                  <div className="text-right">
                    <p className="text-[13px] text-ink-2">Since incision</p>
                    <p className="font-mono text-[28px] font-semibold tabular-nums">{incision ? elapsed(incision.startedAt, liveNow, incision.stoppedAt) : "–"}</p>
                  </div>
                )}
              </div>
              {livePatient && livePatient.allergies.length > 0 && <div className="mt-4"><AllergyBar allergies={livePatient.allergies} /></div>}
              {liveSteps.length > 0 && (
                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between text-[13px] text-ink-2"><span>Step {liveCur + 1} of {liveSteps.length}</span><span className="font-medium text-ink">{liveSteps[liveCur]}</span></div>
                  <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${liveSteps.length}, minmax(0, 1fr))` }}>
                    {liveSteps.map((s, i) => <div key={s} title={s} className={`h-2 rounded-full ${running && i <= liveCur ? "bg-accent" : "bg-line"}`} />)}
                  </div>
                </div>
              )}
              <div className="mt-5 flex flex-wrap gap-3">
                <ButtonLink href={running ? `/theatre/${liveCase.id}/display` : `/planning/${liveCase.id}`} size="lg">{running ? "Open the wall display" : "Open the checklist"}<ArrowRight className="h-4 w-4" aria-hidden="true" /></ButtonLink>
              </div>
            </section>
          )}

          <section aria-labelledby="today-list">
            <div className="mb-2 flex items-baseline justify-between px-4">
              <h2 id="today-list" className="text-[13px] text-ink-2">Today&rsquo;s surgeries</h2>
              <p className="text-[13px] text-ink-2">{today.length} {today.length === 1 ? "case" : "cases"}{blocked.length > 0 && <> · <span className="font-medium text-critical">{blocked.length} blocked</span></>}</p>
            </div>
            <ul className="divide-y divide-line overflow-hidden rounded-xl bg-surface">
              {today.length === 0 && <li className="px-4 py-6 text-center text-ink-2">No surgeries today.</li>}
              {today.map((c) => {
                const p = patientById(c.patientId);
                const isBlocked = blockedOf(c);
                return (
                  <li key={c.id}>
                    <Link href={c.status === "in_progress" ? `/theatre/${c.id}/display` : c.status === "scheduled" ? `/planning/${c.id}` : `/surgical-cases/${c.id}`} className="flex min-h-[64px] items-center gap-4 px-4 py-3 transition-colors hover:bg-elevated">
                      <span className="w-14 shrink-0 font-mono text-[17px] font-semibold tabular-nums">{formatTime(c.scheduledAt)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[17px]">{p?.name ?? c.patientId}</span>
                        <span className="block truncate text-[13px] text-ink-2">{c.procedure} · {c.orRoom} · {c.surgeon}</span>
                        {isBlocked && <span className="block text-[13px] text-critical">{caseReadiness(c).reasons[0]}</span>}
                      </span>
                      {p && p.allergies.length > 0 && <span className="hidden text-[13px] text-critical md:inline">{p.allergies.map((a) => a.allergen).join(", ")}</span>}
                      {c.status === "scheduled" ? <Badge variant={isBlocked ? "danger" : "success"} dot>{isBlocked ? "Blocked" : "Ready"}</Badge> : <CaseStatusBadge status={c.status} />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <div className="space-y-6 xl:col-span-4">
          <section aria-labelledby="rooms">
            <div className="mb-2 flex items-baseline justify-between px-4"><h2 id="rooms" className="text-[13px] text-ink-2">Operating rooms</h2><Link href="/operating-room" className="text-[13px] text-accent-ink">All rooms</Link></div>
            <ul className="divide-y divide-line overflow-hidden rounded-xl bg-surface">
              {rooms.map((r) => {
                const c = r.currentCaseId ? caseById(r.currentCaseId) : undefined;
                return (
                  <li key={r.id}>
                    <Link href={c ? `/theatre/${c.id}/display` : "/operating-room"} className="flex min-h-[56px] items-center gap-3 px-4 py-2.5 transition-colors hover:bg-elevated">
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${ROOM_DOT[r.status]}`} aria-hidden="true" />
                      <span className="min-w-0 flex-1"><span className="block font-mono text-[15px] font-semibold">{r.id}</span><span className="block truncate text-[13px] text-ink-2">{c ? c.procedure : "No case"}</span></span>
                      <span className="text-[13px] text-ink-2">{ROOM_LABEL[r.status]}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="recent">
            <div className="mb-2 flex items-baseline justify-between px-4"><h2 id="recent" className="text-[13px] text-ink-2">Recent entries</h2><Link href="/event-timeline" className="text-[13px] text-accent-ink">Event log</Link></div>
            <ul className="divide-y divide-line overflow-hidden rounded-xl bg-surface">
              {events.slice(0, 5).map((e) => (
                <li key={e.id} className="flex items-start justify-between gap-3 px-4 py-3">
                  <span className="min-w-0"><span className="block truncate text-[15px]">{e.description}</span><span className="block text-[13px] text-ink-2"><span className="font-mono tabular-nums">{formatTime(e.timestamp)}</span> · {EVENT_CATEGORY_LABELS[e.category]}</span></span>
                  <EventStatusBadge status={e.status} />
                </li>
              ))}
              {events.length === 0 && <li className="px-4 py-6 text-center text-ink-2">Nothing recorded yet.</li>}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
