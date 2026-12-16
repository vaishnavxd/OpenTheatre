"use client";

import { useState } from "react";
import { Eye, FileCheck2, UserRound } from "lucide-react";
import { AppIcon } from "@/components/shared/app-icon";
import { TransitionPanel } from "@/components/motion-primitives/transition-panel";

const STEPS = [
  {
    when: "Before incision",
    title: "Knows the patient and the plan",
    body: "When the case opens, OpenTheatre pulls the patient record from the hospital information system and the surgical plan from pre-operative planning. Allergies, comorbidities, imaging, consent and planned implants are ready before anyone asks.",
    points: [
      "Allergy and medication conflicts raised at sign-in",
      "Planned implant sizes and instrument sets on hand",
      "WHO checklist items pre-filled from the record",
    ],
  },
  {
    when: "During the case",
    title: "Watches, listens and answers",
    body: "Through the room's camera and microphone it follows the procedure step by step. Instruments, medicines, implants and deviations are logged with a timestamp as they happen, and the team can ask questions out loud without leaving the table.",
    points: [
      "Procedure steps tracked against the plan",
      "Medicines with dose, route and time; implants with size and lot",
      "Spoken answers that name their source",
    ],
  },
  {
    when: "At closure",
    title: "Writes the record",
    body: "When the case closes, the confirmed event log becomes a structured operative note. The surgeon reviews and signs it in minutes rather than reconstructing it hours later, and every line links back to the moment it was captured.",
    points: [
      "Draft operative note in the hospital's template",
      "Each AI-detected event confirmed by a clinician",
      "Full timeline kept for audit and later questions",
    ],
  },
];

function Fragment({ i }: { i: number }) {
  if (i === 0)
    return (
      <div className="space-y-2 text-[13px]">
        {[
          ["Allergy", "Penicillin, anaphylaxis · Latex, dermatitis", "critical"],
          ["History", "Type 2 diabetes, HbA1c 7.1% · Hypertension", ""],
          ["Imaging", "MRI: tricompartmental osteoarthritis, right knee", ""],
          ["Plan", "Cemented PS prosthesis · Femoral 4, Tibial 3, Patella 2", ""],
        ].map(([k, v, tone]) => (
          <div key={k} className="grid grid-cols-[72px_1fr] gap-3 rounded-lg border border-line bg-surface px-3 py-2.5">
            <span className="text-ink-3">{k}</span>
            <span className={tone === "critical" ? "text-[#ff8a80]" : "text-ink"}>{v}</span>
          </div>
        ))}
      </div>
    );
  if (i === 1)
    return (
      <div className="space-y-2 text-[13px]">
        {[
          ["10:31", "Medication", "Tranexamic acid 1 g IV", "Heard · Dr. Rodriguez"],
          ["10:40", "Implant", "Femoral component size 4, lot 2291-B", "Seen · camera 2"],
          ["10:44", "Deviation", "Patellar resurfacing deferred", "Heard · Dr. Webb"],
          ["11:05", "Device", "Tourniquet released after 113 min", "Seen · camera 1"],
        ].map(([t, k, v, src]) => (
          <div key={t} className="grid grid-cols-[44px_1fr] gap-3 rounded-lg border border-line bg-surface px-3 py-2.5">
            <span className="font-mono text-xs text-ink-3 tabular-nums">{t}</span>
            <div className="min-w-0">
              <p className="text-ink">
                <span className="text-ink-2">{k} · </span>
                {v}
              </p>
              <p className="mt-0.5 text-xs text-ink-3">{src}</p>
            </div>
          </div>
        ))}
      </div>
    );
  return (
    <div className="rounded-lg border border-line bg-surface p-4 text-[13px] leading-relaxed">
      <div className="flex items-center justify-between border-b border-line pb-3">
        <p className="font-medium text-ink">Operative note · draft</p>
        <span className="rounded-md border border-warn/40 px-1.5 py-0.5 text-xs text-warn-ink">Awaiting signature</span>
      </div>
      <dl className="mt-3 space-y-2.5">
        {[
          ["Procedure", "Right total knee replacement, cemented, posterior-stabilised"],
          ["Tourniquet", "09:12 to 11:05 (113 min) at 250 mmHg"],
          ["Implants", "Femoral 4 (lot 2291-B), tibial 3, 10 mm insert; patella not resurfaced"],
          ["Medicines", "Clindamycin 900 mg IV 09:04 · Tranexamic acid 1 g IV 10:31"],
        ].map(([k, v]) => (
          <div key={k} className="grid grid-cols-[84px_1fr] gap-3">
            <dt className="text-ink-3">{k}</dt>
            <dd className="text-ink">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Workflow() {
  const [active, setActive] = useState(0);
  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
      <div>
        <div role="tablist" aria-label="Case stages" className="flex flex-col gap-1">
          {STEPS.map((s, i) => (
            <button
              key={s.when}
              role="tab"
              aria-selected={active === i}
              aria-controls="workflow-panel"
              onClick={() => setActive(i)}
              className={`group flex items-baseline gap-4 rounded-lg px-4 py-3.5 text-left transition-colors duration-200 ${
                active === i ? "bg-surface" : "hover:bg-surface/60"
              }`}
            >
              <AppIcon color={(["orange", "blue", "green"] as const)[i]} className={`self-center transition-opacity ${active === i ? "" : "opacity-60 group-hover:opacity-100"}`}>
                {[<UserRound key="u" />, <Eye key="e" />, <FileCheck2 key="f" />][i]}
              </AppIcon>
              <span>
                <span className={`block text-xs ${active === i ? "text-ink-2" : "text-ink-3"}`}>{s.when}</span>
                <span className={`mt-0.5 block text-lg font-medium ${active === i ? "text-ink" : "text-ink-2 group-hover:text-ink"}`}>
                  {s.title}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <TransitionPanel activeIndex={active} className="min-h-[420px]">
        {STEPS.map((s, i) => (
          <div key={s.when} id="workflow-panel" role="tabpanel">
            <p className="max-w-[60ch] text-[15px] leading-relaxed text-ink-2">{s.body}</p>
            <ul className="mt-5 space-y-2">
              {s.points.map((p) => (
                <li key={p} className="flex gap-3 text-sm text-ink">
                  <span className="mt-2 h-1 w-3 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                  {p}
                </li>
              ))}
            </ul>
            <div className="mt-6">
              <Fragment i={i} />
            </div>
          </div>
        ))}
      </TransitionPanel>
    </div>
  );
}
