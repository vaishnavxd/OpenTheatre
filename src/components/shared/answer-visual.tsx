"use client";

// Turns the record lines an answer cites into pictures: allergy bar, live timers, implant size tiles,
// medicine cards, event times, step progress, checklist rings. Anything without a picture falls back to the text answer.
import { Check, Clock, Pill } from "lucide-react";
import { AllergyBar } from "@/components/shared/allergy-bar";
import { elapsed } from "@/lib/use-clock";
import { useAppData, useDemoNow } from "@/lib/store";
import { ageFromDob, cn, formatTime } from "@/lib/utils";
import type { AskResult, TimerKind } from "@/types";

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

export function AnswerVisual({ caseId, ask, wall = false }: { caseId: string; ask: AskResult; wall?: boolean }) {
  const { caseById, patientById, eventsForCase, timersForCase, checklists } = useAppData();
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

  for (const id of ids) {
    const [kind, a, b] = id.split(":");
    if (kind === "patient") {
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
          <p className={cn("font-mono font-semibold tabular-nums", tone, wall ? "text-8xl" : "text-5xl")}>{t ? elapsed(t.startedAt, now, t.stoppedAt) : "–"}</p>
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
          <div className="text-left"><p className={cn("font-semibold", wall ? "text-3xl" : "text-base")}>{a === "time_out" ? "Time out" : "Sign out"} done</p><p className={cn("tabular-nums text-ink-2", wall ? "text-2xl" : "text-sm")}>{formatTime(w.completedAt)} · {w.completedBy}</p></div>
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
