"use client";

// Wall display for a TV or projector (design size 1920x1080, read from 3 metres). Everything here is live data.
import { Elapsed } from "@/components/shared/elapsed";
import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Check, WifiOff } from "lucide-react";
import { AllergyBar } from "@/components/shared/allergy-bar";
import { AlertBanner } from "@/components/shared/alert-banner";
import { CameraPanel } from "@/components/shared/camera-panel";
import { InstrumentTray } from "@/components/shared/instrument-tray";
import { TrayCamera } from "@/components/shared/tray-camera";
import { useOverride } from "@/components/shared/use-override";
import { VoiceAssistant } from "@/components/shared/voice-assistant";
import { WhoChecklistDialog } from "@/components/shared/who-checklist";
import { WHO_LABEL, type WhoKind } from "@/lib/who";
import { misplaced, tag as trayTag } from "@/server/rules/instruments";
import { speak } from "@/lib/voice-out";
import { Button, ButtonLink, Dialog } from "@/components/ui";
import { api } from "@/lib/api";
import { useAppData, useDemoNow } from "@/lib/store";
import { ageFromDob, formatTime } from "@/lib/utils";
import type { CaseTimer, TimerKind } from "@/types";

type Said = { heard: string; result: { kind: "logged"; text: string; alerts: string[] } | { kind: "error"; text: string } };

const TIMERS: { kind: TimerKind; label: string }[] = [
  { kind: "anaesthesia", label: "Anaesthesia" },
  { kind: "incision", label: "Incision" },
  { kind: "tourniquet", label: "Tourniquet" },
];

export default function WallDisplay() {
  const { caseId } = useParams<{ caseId: string }>();
  const { caseById, patientById, eventsForCase, alertsForCase, timersForCase, setStep, timerAction, ackAlert, online, endSession, checklists, trayFor } = useAppData();
  const router = useRouter();
  const [cam, setCam] = useState<"tray" | "field">("tray");
  const now = useDemoNow(1000);
  const [said, setSaid] = useState<Said | null>(null);
  const [who, setWho] = useState<WhoKind | null>(null);
  const [ending, setEnding] = useState(false);
  const { guard, dialog } = useOverride();
  const c = caseById(caseId);
  const patient = c && patientById(c.patientId);
  // once this screen ends the case (straight away, or after a reason was given), go to the note
  const endedHere = useRef(false);
  useEffect(() => { if (endedHere.current && c?.status === "completed") router.push(`/documentation/${caseId}`); }, [c?.status, caseId, router]);
  // everything said in the room that is not for Tara: suggested to the nurse as a record entry
  async function logRoom(text: string) {
    try {
      const r = await api<{ action: string; event?: { description: string }; alerts?: { title: string }[] }>("/api/ai/listen", { body: { caseId, utterance: text } });
      if (r.action === "suggested" && r.event) setSaid({ heard: text, result: { kind: "logged", text: r.event.description, alerts: (r.alerts ?? []).map((a) => a.title) } });
    } catch (e) {
      setSaid({ heard: text, result: { kind: "error", text: e instanceof Error ? e.message : "Could not log that" } });
    }
  }

  if (!c || !patient) return <p className="py-10 text-2xl text-ink-2">No case with id {caseId}.</p>;

  const steps = c.plan?.steps ?? c.planSteps ?? [];
  const current = c.stepIndex ?? 0;
  const timers = timersForCase(caseId);
  const latest = (k: TimerKind): CaseTimer | undefined => [...timers].reverse().find((t) => t.kind === k);
  const record = eventsForCase(caseId).filter((e) => e.status !== "rejected").reverse().slice(0, 12);
  const limit = c.plan?.tourniquetLimitMin ?? 60;
  const live = c.status === "in_progress";
  // what Tara raises at End case: instruments not back on the tray, and ones back but out of their place
  const tray = trayFor(caseId);
  const trayIssues = tray ? [
    ...tray.items.filter((i) => !i.onTray).map((i) => `${i.name} (${trayTag(i.id)}) is not back on the tray`),
    ...misplaced(tray).map((id) => `${tray.items.find((i) => i.id === id)?.name} (${trayTag(id)}) is on the tray but out of its place`),
  ] : [];
  function openEnd() {
    if (trayIssues.length) void speak(`Before you end the case: ${trayIssues.map((t) => t.replace(/\s*\(I-\d+\)/g, "")).join(". ")}.`);
    setEnding(true);
  }
  const doneAt = (k: WhoKind) => checklists.find((w) => w.caseId === caseId && w.kind === k && w.completedAt)?.completedAt;
  // the one WHO checklist the team should do next, so nobody has to remember which button:
  // sign in before anaesthesia, time out before the incision, sign out at closure
  const nextCheck: WhoKind | null = !doneAt("sign_in") ? "sign_in" : !doneAt("time_out") ? "time_out" : current >= steps.length - 2 && !doneAt("sign_out") ? "sign_out" : null;

  return (
    <div className="space-y-5 py-2">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-2">
        <div>
          <h1 className="font-display text-6xl font-semibold leading-none">{patient.name}</h1>
          <p className="mt-3 text-3xl text-ink-2">
            {ageFromDob(patient.dob)} y · {patient.gender}
            {patient.weightKg ? ` · ${patient.weightKg} kg` : ""}
            {patient.mrn ? ` · ${patient.mrn}` : ""}
          </p>
        </div>
        <div className="text-right">
          <p className="text-4xl font-medium">{c.procedure}</p>
          <p className="mt-2 text-3xl text-ink-2">{c.orRoom} · {c.surgeon}</p>
          <p className="mt-2 flex items-center justify-end gap-3 text-2xl text-ink-3">
            {!online && <span className="flex items-center gap-1 text-warn-ink"><WifiOff className="h-6 w-6" aria-hidden="true" /> Reconnecting…</span>}
            <span className={live ? "text-ok-ink" : ""}>{live ? "Case running" : c.status === "completed" ? "Case ended" : "Not started"}</span>
            <span className="font-mono tabular-nums">{formatTime(now.toISOString())}:{String(now.getSeconds()).padStart(2, "0")}</span>
          </p>
          <div className="mt-3 flex justify-end gap-3">
            {live && <Button size="lg" variant="secondary" onClick={openEnd}>End case</Button>}
            {c.status === "completed" && <ButtonLink href={`/documentation/${caseId}`} size="lg">Write the note</ButtonLink>}
          </div>
        </div>
      </div>

      <AllergyBar allergies={patient.allergies} size="wall" />
      <AlertBanner alerts={alertsForCase(caseId)} onAck={(a, reason) => ackAlert(a.id, reason)} size="wall" />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <section className="rounded-xl border border-line bg-surface p-5 xl:col-span-3" aria-label="Procedure steps">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-2xl text-ink-2">Step {steps.length ? current + 1 : "–"} of {steps.length || "–"}</h2>
            {live && current < steps.length - 1 && <Button size="sm" variant="secondary" onClick={() => setStep(caseId, { advance: true })}>Next step</Button>}
          </div>
          {live && nextCheck && (
            <Button size="lg" className="mb-3 w-full" onClick={() => setWho(nextCheck)}>Do the {WHO_LABEL[nextCheck].toLowerCase()}</Button>
          )}
          <p className="mb-3 flex flex-wrap gap-x-4 text-lg text-ink-3">
            {(["sign_in", "time_out", "sign_out"] as const).map((k) => (
              <span key={k} className={doneAt(k) ? "text-ok-ink" : ""}>{WHO_LABEL[k]} {doneAt(k) ? `✓ ${formatTime(doneAt(k)!)}` : "not done"}</span>
            ))}
          </p>
          {steps.length === 0 && <p className="text-xl text-ink-3">No steps in the plan.</p>}
          <ol className="space-y-1">
            {steps.map((s, i) => {
              const done = i < current;
              const isNow = i === current;
              return (
                <li key={s} aria-current={isNow ? "step" : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3 py-1.5 ${isNow ? "bg-accent text-2xl font-semibold text-white" : done ? "text-xl text-ink-3" : "text-xl text-ink-2"}`}>
                  {done ? <Check className="h-6 w-6 shrink-0 text-ok" aria-label="Done" /> : <span className="w-6 shrink-0 text-center font-mono text-xl tabular-nums">{i + 1}</span>}
                  {s}
                </li>
              );
            })}
          </ol>
        </section>

        <div className="space-y-5 xl:col-span-5">
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Timers">
            {TIMERS.map(({ kind, label }) => {
              const t = latest(kind);
              const running = !!t && !t.stoppedAt;
              const mins = running ? (now.getTime() - new Date(t!.startedAt).getTime()) / 60000 : 0;
              const tone = kind === "tourniquet" && running ? (mins >= limit ? "text-critical" : mins >= limit - 10 ? "text-warn-ink" : "") : "";
              return (
                <div key={kind} className="rounded-xl border border-line bg-surface p-4">
                  <p className="text-2xl text-ink-2">{label}</p>
                  <p aria-label={`${label} timer`} className={`mt-1 font-mono text-5xl font-semibold tabular-nums ${tone} ${t && !running ? "text-ink-3" : ""}`}>
                    {t ? <Elapsed start={t.startedAt} end={t.stoppedAt} /> : "–"}
                  </p>
                  <p className="mt-1 min-h-6 text-lg text-ink-3">
                    {kind === "tourniquet" ? (running ? `${c.plan?.tourniquetPressure ?? ""} mmHg · alert ${limit} min, release by ${limit + 60}` : t ? "off" : "") : t && !running ? "stopped" : ""}
                  </p>
                  {live && (
                    <Button className="mt-2" size="sm" variant={running ? "secondary" : "primary"} onClick={() => timerAction(caseId, kind, running ? "stop" : "start")}>
                      {running ? (kind === "incision" ? "Closing" : `${label} off`) : t && kind === "incision" ? "Restart" : `${label} ${kind === "incision" ? "now" : "on"}`}
                    </Button>
                  )}
                </div>
              );
            })}
          </section>

          <section className="rounded-xl border border-line bg-surface p-5" aria-label="Answer">
            <VoiceAssistant caseId={caseId} wall onRoom={live ? logRoom : undefined} />
            {said && (
              <div className="mt-5 border-t border-line pt-4" aria-live="polite">
                {said.result.kind === "logged" && <p className="text-2xl text-warn-ink">Suggested to the nurse: {said.result.text}{said.result.alerts.length > 0 && ` · alert: ${said.result.alerts[0]}`}</p>}
                {said.result.kind === "error" && <p className="text-xl text-critical">{said.result.text}</p>}
              </div>
            )}
          </section>
        </div>

        <section className="rounded-xl border border-line bg-surface p-5 xl:col-span-4" aria-label="Live record">
          <h2 className="mb-3 flex items-baseline justify-between text-2xl text-ink-2">
            <span>Record</span>
            <span className="text-xl text-ink-3">{record.length} shown</span>
          </h2>
          <ul className="divide-y divide-line">
            {record.length === 0 && <li className="py-3 text-2xl text-ink-3">Nothing recorded yet.</li>}
            {record.map((r) => {
              const pending = r.status === "pending";
              return (
                <li key={r.id} className="flex items-baseline gap-4 py-2.5">
                  <span className="w-16 shrink-0 font-mono text-2xl tabular-nums text-ink-2">{formatTime(r.timestamp)}</span>
                  <span className={`text-2xl ${pending ? "italic text-warn-ink" : ""}`}>{r.description}</span>
                  {pending && <span className="ml-auto shrink-0 text-lg text-warn-ink">awaiting nurse</span>}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
      <section className="rounded-xl border border-line bg-surface p-5" aria-label="Cameras">
        <div role="tablist" className="mb-4 inline-flex gap-1 rounded-xl border border-line bg-inset p-1">
          {([["tray", "Instrument tray"], ["field", "Surgical field"]] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={cam === k} onClick={() => setCam(k)}
              className={`rounded-lg px-5 py-2 text-xl font-medium ${cam === k ? "bg-surface text-ink shadow-sm" : "text-ink-2"}`}>{l}</button>
          ))}
        </div>
        {cam === "tray" ? (
          <div className="space-y-5">
            <TrayCamera caseId={caseId} wall />
            <InstrumentTray caseId={caseId} wall />
          </div>
        ) : <CameraPanel cam="field" />}
      </section>
      {dialog}
      <Dialog open={ending} onClose={() => setEnding(false)} title="End this case?" size="sm"
        footer={<><Button variant="ghost" onClick={() => setEnding(false)}>Keep going</Button><Button variant="danger" onClick={async () => { setEnding(false); endedHere.current = true; await guard((reason) => endSession(caseId, reason ? { reason } : undefined), "The instrument count is not complete", "End case anyway"); }}>End case</Button></>}>
        {trayIssues.length > 0 && (
          <div role="alert" className="mb-3 rounded-xl border border-warn/50 bg-warn/10 p-3 text-sm">
            <p className="font-medium text-warn-ink">Tara: check the tray before you end the case</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">{trayIssues.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
        )}
        <p className="text-sm text-ink-2">The timers stop and Tara drafts the operation note straight away. Count the instruments out first.</p>
      </Dialog>
      {who && <WhoChecklistDialog caseId={caseId} kind={who} open onClose={() => setWho(null)} large />}
    </div>
  );
}
