"use client";

import { animate, stagger, utils } from "animejs";
import { useEffect, useRef, useState } from "react";
import { AnimatedNumber } from "@/components/motion-primitives/animated-number";

type Row = { time: string; kind: string; text: string; status: "confirmed" | "pending" };

const PHASES = ["Sign-in", "Time out", "Incision", "Bone cuts", "Trial & sizing", "Cementing", "Closure"];
const CURRENT_PHASE = 4;

const INITIAL_ROWS: Row[] = [
  { time: "09:04", kind: "Medication", text: "Clindamycin 900 mg IV, given before incision", status: "confirmed" },
  { time: "09:12", kind: "Device", text: "Tourniquet inflated, 250 mmHg", status: "confirmed" },
  { time: "09:20", kind: "Milestone", text: "Skin incision, medial parapatellar approach", status: "confirmed" },
  { time: "10:02", kind: "Instrument", text: "Femoral cutting guide returned to tray", status: "confirmed" },
];

const NEW_ROW: Row = {
  time: "10:15",
  kind: "Implant",
  text: "Femoral trial size 4 seated, matches plan",
  status: "pending",
};

function useElapsed(startSeconds: number) {
  const [s, setS] = useState(startSeconds);
  useEffect(() => {
    const id = window.setInterval(() => setS((v) => v + 1), 1000);
    return () => window.clearInterval(id);
  }, []);
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export function LiveCasePanel() {
  const root = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState<Row[]>(INITIAL_ROWS);
  const tourniquet = useElapsed(63 * 60 + 8);

  // Entrance: panel rows settle in with anime.js, then one new event arrives.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const parts = el.querySelectorAll("[data-enter]");
    if (reduce) {
      utils.set(parts, { opacity: 1 });
    } else {
      animate(parts, {
        opacity: [0, 1],
        translateY: [10, 0],
        duration: 650,
        delay: stagger(70, { start: 350 }),
        ease: "outQuart",
      });
    }
    const t = window.setTimeout(() => setRows((r) => [...r, NEW_ROW]), reduce ? 600 : 4200);
    return () => window.clearTimeout(t);
  }, []);

  // Animate the arriving row.
  useEffect(() => {
    if (rows.length === INITIAL_ROWS.length) return;
    const el = root.current?.querySelector("[data-new-row]");
    if (!el) return;
    animate(el, {
      opacity: [0, 1],
      translateX: [-12, 0],
      backgroundColor: ["rgba(10,132,255,0.16)", "rgba(10,132,255,0)"],
      duration: 1400,
      ease: "outQuart",
    });
  }, [rows]);

  return (
    <div
      ref={root}
      className="relative w-full overflow-hidden rounded-xl border border-line bg-surface text-left"
      aria-label="Example of a live case in OpenTheatre"
    >
      {/* Header */}
      <div data-enter className="flex items-center gap-3 border-b border-line px-4 py-3 opacity-0">
        <span className="flex items-center gap-1.5 rounded-md bg-ok/15 px-2 py-0.5 text-xs font-medium text-ok-ink">
          <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden="true" />
          Live
        </span>
        <p className="truncate text-[13px] font-medium text-ink">OR-3 · Total knee replacement, right</p>
        <p className="ml-auto hidden font-mono text-xs text-ink-3 sm:block">CASE-2401</p>
      </div>

      {/* Patient strip */}
      <div data-enter className="grid grid-cols-2 gap-px border-b border-line bg-line opacity-0 sm:grid-cols-4">
        {[
          ["Patient", "L. Narayanan, 67 F"],
          ["Allergy", "Penicillin, latex"],
          ["Plan", "Femoral 4 · Tibial 3"],
          ["Tourniquet", tourniquet],
        ].map(([k, v]) => (
          <div key={k} className="bg-surface px-4 py-2.5">
            <p className="text-[11px] text-ink-3">{k}</p>
            <p
              className={`mt-0.5 truncate text-[13px] font-medium ${
                k === "Allergy" ? "text-[#ff8a80]" : k === "Tourniquet" ? "font-mono text-ink tabular-nums" : "text-ink"
              }`}
            >
              {v}
            </p>
          </div>
        ))}
      </div>

      {/* Phase tracker */}
      <div data-enter className="border-b border-line px-4 py-3 opacity-0">
        <div className="flex items-center justify-between text-xs">
          <span className="text-ink-3">Procedure step</span>
          <span className="font-medium text-ink">
            {CURRENT_PHASE + 1} of {PHASES.length} · {PHASES[CURRENT_PHASE]}
          </span>
        </div>
        <div className="mt-2 grid grid-cols-7 gap-1" aria-hidden="true">
          {PHASES.map((p, i) => (
            <span
              key={p}
              className={`h-1 rounded-full ${
                i < CURRENT_PHASE ? "bg-accent" : i === CURRENT_PHASE ? "bg-accent-ink" : "bg-line"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Event log */}
      <div className="px-2 py-2">
        <div data-enter className="flex items-center justify-between px-2 py-1.5 opacity-0">
          <p className="text-xs text-ink-3">Captured from the room</p>
          <p className="text-xs text-ink-3">
            <AnimatedNumber value={rows.length + 19} className="font-mono text-ink-2 tabular-nums" /> events
          </p>
        </div>
        <ul>
          {rows.map((r, i) => {
            const isNew = i >= INITIAL_ROWS.length;
            return (
              <li
                key={r.time + r.kind}
                data-enter={isNew ? undefined : true}
                data-new-row={isNew ? true : undefined}
                className="grid grid-cols-[40px_1fr_auto] sm:grid-cols-[44px_76px_1fr_auto] items-center gap-2 rounded-md px-2 py-2 opacity-0"
              >
                <span className="font-mono text-xs text-ink-3 tabular-nums">{r.time}</span>
                <span className="hidden truncate text-xs text-ink-2 sm:block">{r.kind}</span>
                <span className="truncate text-[13px] text-ink">{r.text}</span>
                {r.status === "confirmed" ? (
                  <span className="text-xs text-ok-ink">Confirmed</span>
                ) : (
                  <span className="rounded-md border border-warn/40 px-1.5 py-0.5 text-xs text-warn-ink">Confirm</span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
