"use client";

// Turns the record lines an answer cites into pictures: allergy bar, live timers, implant size tiles,
// medicine cards, event times, step progress, checklist rings. Anything without a picture falls back to the text answer.
import { WHO_LABEL, type WhoKind } from "@/lib/who";
import { Elapsed } from "@/components/shared/elapsed";
import { Check, CircleHelp, ClipboardCheck, Clock, Pill } from "lucide-react";
import { AllergyBar } from "@/components/shared/allergy-bar";
import { elapsed } from "@/lib/use-clock";
import { useAppData, useDemoNow } from "@/lib/store";
import { ageFromDob, cn, formatTime } from "@/lib/utils";
import { misplaced, usage } from "@/server/rules/instruments";
import type { AskResult, TimerKind, Tray } from "@/types";

const tagOf = (id: number) => `I-${String(id).padStart(2, "0")}`;

function Tile({ label, children, wall, className }: { label: string; children: React.ReactNode; wall: boolean; className?: string }) {
  return (
    <div className={cn("min-w-36 rounded-2xl border border-line bg-inset text-left", wall ? "p-5" : "p-3.5", className)}>
      <p className={cn("text-ink-3", wall ? "text-xl" : "text-xs")}>{label}</p>
      <div className={cn("mt-1 font-semibold tabular-nums", wall ? "text-5xl" : "text-2xl")}>{children}</div>
    </div>
  );
}

function Ring({ done, total, wall }: { done: number; total: number; wall: boolean }) {
  const s = wall ? 96 : 64, r = s / 2 - 6, c = 2 * Math.PI * r, f = total ? done / total : 0;
  return (
    <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`} aria-label={`${done} of ${total} done`} role="img">
      <circle cx={s / 2} cy={s / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth="6" />
      <circle cx={s / 2} cy={s / 2} r={r} fill="none" stroke={f === 1 ? "var(--color-ok)" : "var(--color-accent)"} strokeWidth="6" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - f)} transform={`rotate(-90 ${s / 2} ${s / 2})`} />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" fill="currentColor" fontSize={wall ? 22 : 15} fontWeight="600">{done}/{total}</text>
    </svg>
  );
}

/** One instrument: status, how long, how often, and a strip showing each time it was out since the count in. */
function InstrumentCard({ tray, id, now, wall }: { tray: Tray; id: number; now: Date; wall: boolean }) {
  const it = tray.items.find((i) => i.id === id);
  if (!it) return null;
  const u = usage(tray, id, now);
  const start = new Date(tray.countInAt).getTime(), span = Math.max(1, now.getTime() - start);
  const pct = (iso: string) => Math.min(100, Math.max(0, ((new Date(iso).getTime() - start) / span) * 100));
  const mins = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`);
  return (
    <div className={cn("basis-full rounded-2xl border bg-inset text-left", it.onTray ? "border-line" : "border-warn", wall ? "p-5" : "p-4")}>
      <div className="flex items-center gap-4">
        <span className={cn("grid shrink-0 place-items-center rounded-2xl font-mono font-bold", it.onTray ? "bg-ok/15 text-ok-ink" : "bg-warn/20 text-warn-ink", wall ? "h-20 w-20 text-2xl" : "h-14 w-14 text-base")}>{tagOf(id)}</span>
        <div className="min-w-0 flex-1">
          <p className={cn("font-semibold", wall ? "text-3xl" : "text-lg")}>{it.name}</p>
          <span className={cn("mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium", it.onTray ? "bg-ok/15 text-ok-ink" : "bg-warn/20 text-warn-ink", wall ? "text-lg" : "text-xs")}>
            <span className={cn("h-2 w-2 rounded-full", it.onTray ? "bg-ok" : "animate-pulse bg-warn")} aria-hidden="true" />
            {it.onTray ? "On the tray" : `In use · ${elapsed(it.since, now)}`}
          </span>
        </div>
        <div className={cn("grid shrink-0 grid-cols-2 gap-4 text-center", wall ? "text-base" : "text-xs")}>
          <div><p className={cn("font-semibold tabular-nums", wall ? "text-4xl" : "text-2xl")}>{u.times}</p><p className="text-ink-3">times used</p></div>
          <div><p className={cn("font-semibold tabular-nums", wall ? "text-4xl" : "text-2xl")}>{mins(u.seconds)}</p><p className="text-ink-3">in use</p></div>
        </div>
      </div>
      <div className="mt-4">
        <div className="relative h-3 overflow-hidden rounded-full bg-line" role="img" aria-label={`${u.times} uses since the count in`}>
          {u.uses.map(([a, b], k) => <span key={k} className="absolute inset-y-0 rounded-full bg-warn" style={{ left: `${pct(a)}%`, width: `${Math.max(1.5, pct(b ?? now.toISOString()) - pct(a))}%` }} />)}
        </div>
        <div className={cn("mt-1 flex justify-between text-ink-3", wall ? "text-sm" : "text-[11px]")}><span>Counted in {formatTime(tray.countInAt)}</span><span>now</span></div>
      </div>
    </div>
  );
}

/** The whole tray: a ring of how many are back, chips for what is in use, and the order instruments were first used. */
function TraySummary({ tray, now, wall }: { tray: Tray; now: Date; wall: boolean }) {
  const out = tray.items.filter((i) => !i.onTray);
  const moved = misplaced(tray).map((id) => tray.items.find((i) => i.id === id)!);
  return (
    <div className={cn("basis-full rounded-2xl border border-line bg-inset text-left", wall ? "p-5" : "p-4")}>
      <div className="flex flex-wrap items-center gap-5">
        <Ring done={tray.items.length - out.length} total={tray.items.length} wall={wall} />
        <div className="min-w-0 flex-1">
          <p className={cn("text-ink-3", wall ? "text-base" : "text-xs")}>In use now</p>
          {out.length === 0 ? <p className={cn("font-medium text-ok-ink", wall ? "text-2xl" : "text-base")}>Nothing, all on the tray</p> : (
            <div className="mt-1 flex flex-wrap gap-2">
              {out.map((i) => (
                <span key={i.id} className={cn("inline-flex items-center gap-2 rounded-full bg-warn/20 px-3 py-1 text-warn-ink", wall ? "text-xl" : "text-sm")}>
                  <span className="font-mono font-semibold">{tagOf(i.id)}</span>{i.name}<span className="tabular-nums opacity-80">{elapsed(i.since, now)}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className={cn("mt-4 flex flex-wrap items-center gap-2", wall ? "text-lg" : "text-sm")}>
        <span className="text-ink-3">Arrangement</span>
        {moved.length === 0 ? <span className="rounded-full bg-ok/15 px-3 py-0.5 text-ok-ink">As at the count in</span>
          : moved.map((i) => <span key={i.id} className="rounded-full border border-warn px-3 py-0.5 text-warn-ink"><span className="font-mono">{tagOf(i.id)}</span> {i.name} out of place</span>)}
      </div>
      {tray.order.length > 0 && (
        <div className="mt-4">
          <p className={cn("mb-2 text-ink-3", wall ? "text-base" : "text-xs")}>Order of first use</p>
          <ol className="flex flex-wrap items-start gap-y-3">
            {tray.order.map((o, k) => (
              <li key={o.id} className="flex items-start">
                <div className={cn("flex flex-col items-center text-center", wall ? "w-28" : "w-20")}>
                  <span className={cn("grid place-items-center rounded-full bg-accent font-semibold text-white", wall ? "h-9 w-9 text-lg" : "h-7 w-7 text-xs")}>{k + 1}</span>
                  <span className={cn("mt-1 leading-tight", wall ? "text-sm" : "text-[11px]")}>{o.name}</span>
                  <span className={cn("tabular-nums text-ink-3", wall ? "text-xs" : "text-[10px]")}>{formatTime(o.at)}</span>
                </div>
                {k < tray.order.length - 1 && <span className={cn("h-0.5 bg-line", wall ? "mt-4 w-6" : "mt-3.5 w-3")} aria-hidden="true" />}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

/** A short first line for the answer: built from live data where there is a picture, else the answer's first sentence. */
function headline(ask: AskResult, tray: Tray | undefined): string {
  const ids = ask.sources.map((s) => s.id);
  const one = ids.find((i) => /^tray:I-\d+$/.test(i));
  if (tray && one) {
    const it = tray.items.find((i) => tagOf(i.id) === one.split(":")[1]);
    if (it) return `${it.name} is ${it.onTray ? "on the tray" : "in use"}`;
  }
  if (tray && ids.includes("tray")) {
    const out = tray.items.filter((i) => !i.onTray).length, moved = misplaced(tray).length;
    return `${tray.items.length - out} of ${tray.items.length} instruments on the tray${out ? `, ${out} in use` : ""}${moved ? `, ${moved} out of place` : ", arranged as at the count in"}`;
  }
  // the first sentence, or the first two when the first is only "Yes." or "No."
  const parts = ask.answer.split(/(?<=[.!?])\s+/);
  return parts[0].length < 12 && parts[1] ? `${parts[0]} ${parts[1]}` : parts[0];
}

/**
 * Tara's answer, laid out to be read at a glance: a short headline, the picture that fits the question,
 * the full answer folded under "More detail", and the record lines it came from.
 */
export function AnswerCard({ caseId, ask, wall = false }: { caseId: string; ask: AskResult; wall?: boolean }) {
  const { trayFor } = useAppData();
  const head = ask.found ? headline(ask, trayFor(caseId)) : ask.answer;
  const more = ask.found && ask.answer.trim() !== head.trim() ? ask.answer : ""; // the full answer, folded away
  return (
    <div className={cn("w-full rounded-3xl border border-line bg-surface text-left shadow-sm", wall ? "space-y-5 p-6" : "space-y-4 p-5")}>
      <div className="flex items-start gap-3">
        <span className={cn("grid shrink-0 place-items-center rounded-full", ask.found ? "bg-accent/15 text-accent-ink" : "bg-line text-ink-3", wall ? "h-12 w-12" : "h-9 w-9")}>
          {ask.found ? <ClipboardCheck className={wall ? "h-6 w-6" : "h-5 w-5"} aria-hidden="true" /> : <CircleHelp className={wall ? "h-6 w-6" : "h-5 w-5"} aria-hidden="true" />}
        </span>
        <p className={cn("font-semibold leading-tight", ask.found ? "text-ink" : "text-ink-2", wall ? "text-4xl" : "text-2xl")}>{head}</p>
      </div>
      <AnswerVisual caseId={caseId} ask={ask} wall={wall} />
      {more && (
        <details className="group rounded-xl bg-inset px-4 py-2">
          <summary className={cn("cursor-pointer list-none text-ink-3 marker:hidden", wall ? "text-lg" : "text-sm")}>
            <span className="group-open:hidden">More detail</span><span className="hidden group-open:inline">Less detail</span>
          </summary>
          <p className={cn("mt-2 leading-relaxed text-ink-2", wall ? "text-xl" : "text-sm")}>{more}</p>
        </details>
      )}
      {ask.sources.length > 0 && (
        <div className={cn("flex flex-wrap items-center gap-2 text-ink-3", wall ? "text-base" : "text-xs")}>
          <span>From the record</span>
          {ask.sources.slice(0, 4).map((s) => <span key={s.id} className="rounded-full border border-line px-2.5 py-0.5">{s.label}</span>)}
          {ask.sources.length > 4 && <span>+{ask.sources.length - 4} more</span>}
        </div>
      )}
    </div>
  );
}

export function AnswerVisual({ caseId, ask, wall = false }: { caseId: string; ask: AskResult; wall?: boolean }) {
  const { caseById, patientById, eventsForCase, timersForCase, checklists, trayFor } = useAppData();
  const now = useDemoNow(1000);
  const c = caseById(caseId);
  const p = c && patientById(c.patientId);
  if (!c || !p || !ask.found) return null;
  const ids = ask.sources.map((s) => s.id);
  const out: React.ReactNode[] = [];

  const allergyIds = ids.filter((i) => i.startsWith("allergy:"));
  if (allergyIds.length) {
    const list = p.allergies.filter((a) => allergyIds.includes(`allergy:${a.id}`));
    out.push(<AllergyBar key="allergy" allergies={list} size={wall ? "wall" : "md"} className="basis-full" />);
  }

  const tray = trayFor(caseId);
  for (const id of ids) {
    const [kind, a, b] = id.split(":");
    if (kind === "tray" && tray) {
      if (!a) out.push(<TraySummary key={id} tray={tray} now={now} wall={wall} />);
      else out.push(<InstrumentCard key={id} tray={tray} id={Number(a.slice(2))} now={now} wall={wall} />);
    } else if (kind === "patient") {
      out.push(
        <Tile key="age" label="Age" wall={wall}>{ageFromDob(p.dob)} <span className="text-base font-normal text-ink-3">y</span></Tile>,
        p.weightKg ? <Tile key="wt" label="Weight" wall={wall}>{p.weightKg} <span className="text-base font-normal text-ink-3">kg</span></Tile> : null,
        <Tile key="bg" label="Blood group" wall={wall}>{p.bloodGroup}</Tile>,
      );
    } else if (kind === "history") {
      out.push(
        <div key="hist" className="basis-full flex flex-wrap gap-2">
          {p.conditions.map((x) => <span key={x.name} className={cn("rounded-full border border-line px-3 py-1", wall ? "text-2xl" : "text-sm")}>{x.name}</span>)}
          {p.medications.filter((m) => m.active).map((m) => <span key={m.name} className={cn("flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 text-accent-ink", wall ? "text-2xl" : "text-sm")}><Pill className="h-4 w-4" aria-hidden="true" />{m.name} {m.dose}</span>)}
        </div>,
      );
    } else if (kind === "timer") {
      const t = [...timersForCase(caseId)].reverse().find((x) => x.kind === (a as TimerKind));
      const limit = c.plan?.tourniquetLimitMin ?? 60;
      const mins = t && !t.stoppedAt ? (now.getTime() - new Date(t.startedAt).getTime()) / 60000 : 0;
      const tone = a === "tourniquet" && t && !t.stoppedAt ? (mins >= limit ? "text-critical" : mins >= limit - 10 ? "text-warn-ink" : "text-ok-ink") : t?.stoppedAt ? "text-ink-3" : "";
      out.push(
        <div key={id} className={cn("basis-full rounded-2xl border border-line bg-inset text-center", wall ? "p-6" : "p-4")}>
          <p className={cn("capitalize text-ink-3", wall ? "text-2xl" : "text-sm")}>{a} {t?.stoppedAt ? "· stopped" : "· running"}</p>
          <p className={cn("font-mono font-semibold tabular-nums", tone, wall ? "text-8xl" : "text-5xl")}>{t ? <Elapsed start={t.startedAt} end={t.stoppedAt} /> : "–"}</p>
          {a === "tourniquet" && t && !t.stoppedAt && (
            <div className="mx-auto mt-3 h-2 max-w-xs overflow-hidden rounded-full bg-line" aria-hidden="true">
              <div className={cn("h-full rounded-full", mins >= limit ? "bg-critical" : mins >= limit - 10 ? "bg-warn" : "bg-ok")} style={{ width: `${Math.min(100, (mins / limit) * 100)}%` }} />
            </div>
          )}
        </div>,
      );
    } else if (kind === "plan" && a === "implant") {
      const imp = c.plan?.implants.find((x) => x.component === b);
      if (imp) out.push(<Tile key={id} label={`${imp.component[0].toUpperCase()}${imp.component.slice(1)}${imp.component === "insert" ? " thickness" : " size"}`} wall={wall}>{imp.size}</Tile>);
    } else if (kind === "plan" && a === "med") {
      const m = c.plan?.medicines.find((x) => x.name === b);
      if (m) out.push(
        <div key={id} className={cn("flex items-center gap-3 rounded-2xl border border-line bg-inset", wall ? "p-5" : "p-3.5")}>
          <span className={cn("grid shrink-0 place-items-center rounded-full bg-accent/15 text-accent-ink", wall ? "h-16 w-16" : "h-10 w-10")}><Pill className={wall ? "h-8 w-8" : "h-5 w-5"} aria-hidden="true" /></span>
          <div className="text-left">
            <p className={cn("font-semibold capitalize", wall ? "text-3xl" : "text-base")}>{m.name}</p>
            <p className={cn("tabular-nums text-ink-2", wall ? "text-2xl" : "text-sm")}>{m.dose} {m.unit} {m.route} · {m.timing.replace("_", "-")}</p>
          </div>
        </div>,
      );
    } else if (kind === "plan" && a === "tourniquet") {
      out.push(<Tile key={id} label="Tourniquet" wall={wall}>{c.plan?.tourniquetPressure ?? "–"} <span className="text-base font-normal text-ink-3">mmHg · {c.plan?.tourniquetLimitMin} min</span></Tile>);
    } else if (kind === "step") {
      const steps = c.plan?.steps ?? c.planSteps ?? [];
      const i = c.stepIndex ?? 0;
      out.push(
        <div key={id} className={cn("basis-full rounded-2xl border border-line bg-inset text-left", wall ? "p-5" : "p-3.5")}>
          <p className={cn("text-ink-3", wall ? "text-xl" : "text-xs")}>Step {i + 1} of {steps.length}</p>
          <p className={cn("font-semibold", wall ? "text-4xl" : "text-xl")}>{steps[i]}</p>
          <div className="mt-3 flex gap-1" aria-hidden="true">{steps.map((s, k) => <span key={s} className={cn("h-2 flex-1 rounded-full", k < i ? "bg-ok" : k === i ? "bg-accent" : "bg-line")} />)}</div>
        </div>,
      );
    } else if (kind === "event") {
      const e = eventsForCase(caseId).find((x) => x.id === a);
      if (e) out.push(
        <div key={id} className={cn("basis-full flex items-center gap-4 rounded-2xl border border-line bg-inset text-left", wall ? "p-5" : "p-3.5")}>
          <span className={cn("flex shrink-0 items-center gap-1.5 font-mono font-semibold tabular-nums text-accent-ink", wall ? "text-5xl" : "text-2xl")}><Clock className={wall ? "h-8 w-8" : "h-5 w-5"} aria-hidden="true" />{formatTime(e.timestamp)}</span>
          <span className={wall ? "text-3xl" : "text-base"}>{e.description}</span>
        </div>,
      );
    } else if (kind === "checklist") {
      const w = checklists.find((x) => x.caseId === caseId && x.kind === a);
      if (w?.completedAt) out.push(
        <div key={id} className={cn("flex items-center gap-3 rounded-2xl border border-line bg-inset", wall ? "p-5" : "p-3.5")}>
          <span className={cn("grid shrink-0 place-items-center rounded-full bg-ok/20 text-ok-ink", wall ? "h-16 w-16" : "h-10 w-10")}><Check className={wall ? "h-8 w-8" : "h-5 w-5"} aria-hidden="true" /></span>
          <div className="text-left"><p className={cn("font-semibold", wall ? "text-3xl" : "text-base")}>{WHO_LABEL[a as WhoKind] ?? "Checklist"} done</p><p className={cn("tabular-nums text-ink-2", wall ? "text-2xl" : "text-sm")}>{formatTime(w.completedAt)} · {w.completedBy}</p></div>
        </div>,
      );
    } else if (kind === "prep") {
      const done = c.checklist.filter((x) => x.completed).length;
      out.push(
        <div key={id} className={cn("flex items-center gap-4 rounded-2xl border border-line bg-inset text-left", wall ? "p-5" : "p-3.5")}>
          <Ring done={done} total={c.checklist.length} wall={wall} />
          <p className={wall ? "text-3xl font-semibold" : "text-base font-semibold"}>Pre-op checklist</p>
        </div>,
      );
    }
  }
  const shown = out.filter(Boolean);
  if (!shown.length) return null;
  return <div className="flex w-full flex-wrap justify-center gap-3">{shown}</div>;
}
