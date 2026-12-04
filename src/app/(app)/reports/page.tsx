"use client";

import Link from "next/link";
import { AlertTriangle, CheckCircle2, ClipboardCheck, FileText, Mic, ShieldCheck, Syringe, XCircle } from "lucide-react";
import { useAppData, useDemoNow } from "@/lib/store";
import { WHO_LABEL, type WhoKind } from "@/lib/who";
import { medicineOf } from "@/server/rules/parse";
import { cn, formatTime } from "@/lib/utils";
import type { SurgicalCase } from "@/types";

const PHASES: WhoKind[] = ["sign_in", "time_out", "sign_out"];
const mins = (a: string, b: Date | string) => Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000));

/**
 * Quality and safety, worked out from the confirmed record: no manual audit, no typed-in numbers.
 * WHO checklist compliance, antibiotic prophylaxis timing, how often the team accepts what the AI heard, safety alerts, and times per case.
 */
export default function ReportsPage() {
  const { cases, events, timers, checklists, alerts, notes, patientById } = useAppData();
  const now = useDemoNow(30_000);

  const started = cases.filter((c) => c.status === "in_progress" || c.status === "completed");
  const done = (c: SurgicalCase, k: WhoKind) => checklists.find((w) => w.caseId === c.id && w.kind === k && w.completedAt);
  const clock = (c: SurgicalCase, kind: string) => timers.filter((t) => t.caseId === c.id && t.kind === kind)[0];

  // antibiotic prophylaxis: the first confirmed prophylactic dose, inside its window before the incision
  const abx = (c: SurgicalCase) => {
    const inc = clock(c, "incision");
    if (!inc) return { state: "waiting" as const, text: "No incision yet" };
    const doses = events.filter((e) => e.caseId === c.id && e.status === "confirmed").map((e) => ({ e, m: medicineOf(e) })).filter((x) => x.m?.drug?.prophylaxis);
    const before = doses.filter((x) => new Date(x.e.timestamp) <= new Date(inc.startedAt));
    if (!before.length) return { state: "missed" as const, text: `None before the incision at ${formatTime(inc.startedAt)}` };
    const last = before[before.length - 1];
    const gap = mins(last.e.timestamp, inc.startedAt);
    const [lo, hi] = last.m!.drug!.prophylaxis!.windowMin;
    const ok = gap >= lo && gap <= hi;
    return { state: ok ? "ok" as const : "late" as const, text: `${last.m!.drug!.name[0].toUpperCase()}${last.m!.drug!.name.slice(1)} ${gap} min before incision (window ${lo}–${hi})` };
  };

  const withIncision = started.filter((c) => clock(c, "incision"));
  const abxOk = withIncision.filter((c) => abx(c).state === "ok").length;
  const heard = events.filter((e) => ["audio", "visual", "video"].includes(e.source));
  const confirmedAi = heard.filter((e) => e.status === "confirmed").length, rejectedAi = heard.filter((e) => e.status === "rejected").length;
  const reviewedAi = confirmedAi + rejectedAi;
  const critical = alerts.filter((a) => a.severity === "critical");
  const withReason = alerts.filter((a) => a.ackReason);
  const openAlerts = alerts.filter((a) => a.status === "open");
  const signed = notes.filter((n) => n.status === "approved").length;
  const finished = cases.filter((c) => c.status === "completed");

  const phaseRate = (k: WhoKind) => {
    const due = k === "sign_out" ? finished : started;
    return { n: due.filter((c) => done(c, k)).length, of: due.length };
  };

  const kpis = [
    { icon: ClipboardCheck, label: "WHO checklist", value: PHASES.map((k) => { const r = phaseRate(k); return `${r.n}/${r.of}`; }).join(" · "), note: "Sign in · Time out · Sign out (sign out counts finished cases)" },
    { icon: Syringe, label: "Antibiotic on time", value: withIncision.length ? `${abxOk} of ${withIncision.length}` : "–", note: "Prophylaxis inside its window before the incision" },
    { icon: Mic, label: "AI entries accepted", value: reviewedAi ? `${Math.round((confirmedAi / reviewedAi) * 100)}%` : "–", note: `${confirmedAi} confirmed, ${rejectedAi} rejected, ${heard.length - reviewedAi} waiting for the nurse` },
    { icon: ShieldCheck, label: "Safety alerts", value: String(alerts.length), note: `${critical.length} critical · ${withReason.length} overridden with a reason · ${openAlerts.length} open` },
    { icon: FileText, label: "Notes signed", value: `${signed} of ${finished.length}`, note: "Operation notes signed for finished cases" },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold">Quality and safety</h1>
        <p className="mt-1 max-w-2xl text-ink-2">Worked out from the confirmed theatre record as it happens: no manual audit and no typed-in figures. Today, {cases.length} cases, {started.length} started.</p>
      </div>

      <section aria-label="Key figures" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border border-line bg-surface p-4">
            <p className="flex items-center gap-2 text-sm text-ink-2"><k.icon className="h-4 w-4 text-accent" aria-hidden="true" />{k.label}</p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">{k.value}</p>
            <p className="mt-1 text-xs leading-snug text-ink-3">{k.note}</p>
          </div>
        ))}
      </section>

      <section aria-label="Cases" className="space-y-3">
        <h2 className="text-sm font-medium text-ink-2">Each case</h2>
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="border-b border-line text-xs text-ink-3">
              <tr>
                <th className="px-4 py-3 font-medium">Patient and procedure</th>
                <th className="px-4 py-3 font-medium">WHO checklist</th>
                <th className="px-4 py-3 font-medium">Antibiotic prophylaxis</th>
                <th className="px-4 py-3 text-right font-medium">Anaesthesia to incision</th>
                <th className="px-4 py-3 text-right font-medium">Incision to closure</th>
                <th className="px-4 py-3 text-right font-medium">Tourniquet</th>
                <th className="px-4 py-3 text-right font-medium">Alerts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {cases.map((c) => {
                const an = clock(c, "anaesthesia"), inc = clock(c, "incision"), tq = clock(c, "tourniquet");
                const a = abx(c);
                const tqMin = tq ? mins(tq.startedAt, tq.stoppedAt ?? now) : undefined;
                const caseAlerts = alerts.filter((x) => x.caseId === c.id);
                return (
                  <tr key={c.id}>
                    <td className="px-4 py-3">
                      <Link href={`/theatre/${c.id}/display`} className="font-medium hover:underline">{patientById(c.patientId)?.name}</Link>
                      <span className="block text-xs text-ink-3">{c.procedure} · {c.orRoom} · {c.status === "in_progress" ? "in theatre" : c.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="flex flex-wrap gap-1">
                        {PHASES.map((k) => (
                          <span key={k} className={cn("rounded-full px-2 py-0.5 text-xs", done(c, k) ? "bg-ok/15 text-ok-ink" : "bg-inset text-ink-3")}>{done(c, k) ? "✓ " : ""}{WHO_LABEL[k]}</span>
                        ))}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("flex items-start gap-1.5 text-xs", a.state === "ok" ? "text-ok-ink" : a.state === "waiting" ? "text-ink-3" : "text-critical")}>
                        {a.state === "ok" ? <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" /> : a.state !== "waiting" ? <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}{a.text}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{an && inc ? `${mins(an.startedAt, inc.startedAt)} min` : "–"}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{inc ? `${mins(inc.startedAt, inc.stoppedAt ?? now)} min${inc.stoppedAt ? "" : " so far"}` : "–"}</td>
                    <td className={cn("px-4 py-3 text-right font-mono tabular-nums", tqMin !== undefined && tqMin >= 120 && "text-critical")}>{tqMin !== undefined ? `${tqMin} min${tq!.stoppedAt ? "" : " on"}` : "–"}</td>
                    <td className="px-4 py-3 text-right">
                      {caseAlerts.length ? <span className="inline-flex items-center gap-1 text-xs"><AlertTriangle className={cn("h-3.5 w-3.5", caseAlerts.some((x) => x.severity === "critical") ? "text-critical" : "text-warn-ink")} aria-hidden="true" />{caseAlerts.length}</span> : <span className="text-ink-3">0</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {alerts.length > 0 && (
        <section aria-label="Alerts" className="space-y-3">
          <h2 className="text-sm font-medium text-ink-2">Safety alerts raised today</h2>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
            {alerts.slice(0, 12).map((a) => (
              <li key={a.id} className="flex flex-wrap items-baseline gap-3 px-4 py-2.5 text-sm">
                <span className={cn("w-16 shrink-0 text-xs font-medium", a.severity === "critical" ? "text-critical" : a.severity === "warning" ? "text-warn-ink" : "text-ink-3")}>{a.severity}</span>
                <span className="min-w-0 flex-1">{a.title}<span className="block text-xs text-ink-3">{patientById(cases.find((c) => c.id === a.caseId)?.patientId ?? "")?.name} · {a.status}{a.ackReason ? ` · reason: “${a.ackReason}”` : ""}</span></span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
