"use client";

import { createTimeline, stagger, svg, utils } from "animejs";
import { useEffect, useRef } from "react";

// One knee replacement, 08:50 to 15:40. Times in minutes after 08:50.
const START = 8 * 60 + 50;
const END = 15 * 60 + 40;
const X0 = 200;
const X1 = 970;
const x = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return X0 + ((h * 60 + m - START) / (END - START)) * (X1 - X0);
};

const EVENTS: { t: string; label: string; remembered: boolean }[] = [
  { t: "08:58", label: "Sign-in", remembered: true },
  { t: "09:04", label: "Antibiotic", remembered: false },
  { t: "09:12", label: "Tourniquet on", remembered: false },
  { t: "09:20", label: "Incision", remembered: true },
  { t: "09:48", label: "Femoral cut", remembered: false },
  { t: "10:15", label: "Trial size 4", remembered: false },
  { t: "10:31", label: "Cement", remembered: false },
  { t: "10:40", label: "Implant lot", remembered: false },
  { t: "11:05", label: "Tourniquet off", remembered: false },
  { t: "11:22", label: "Counts", remembered: true },
  { t: "11:40", label: "Closure", remembered: true },
];

const ROW_A = 92;
const ROW_B = 212;

export function CaseTimeline() {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const animated = el.querySelectorAll(".tl-fade");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      utils.set(animated, { opacity: 1 });
      return;
    }
    utils.set(animated, { opacity: 0 });
    let played = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || played) return;
        played = true;
        io.disconnect();
        createTimeline({ defaults: { ease: "outQuart" } })
          .add(svg.createDrawable(el.querySelectorAll(".tl-line")), {
            draw: ["0 0", "0 1"],
            duration: 1600,
            delay: stagger(260),
            ease: "inOutQuad",
          })
          .add(
            el.querySelectorAll(".tl-tick"),
            { opacity: [0, 1], scale: [0.3, 1], duration: 420, delay: stagger(45) },
            "-=1300",
          )
          .add(el.querySelectorAll(".tl-gap"), { opacity: [0, 1], duration: 700 }, "-=200");
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const caseEnd = x("11:40");
  const noteToday = x("15:30");
  const noteCopilot = x("11:46");

  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface">
      <svg
        ref={ref}
        viewBox="0 0 1000 290"
        className="block min-w-[760px]"
        role="img"
        aria-label="Timeline of one knee replacement. Recorded the usual way, only four of eleven events make it into the note, which is written at 15:30. With OpenTheatre, all eleven are captured and a draft note is ready at 11:46."
      >
        <style>{`.tl-tick{transform-box:fill-box;transform-origin:center}`}</style>

        {/* Axis */}
        {["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00"].map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={36} y2={262} stroke="var(--color-line)" strokeDasharray="2 4" />
            <text x={x(t)} y={282} textAnchor="middle" className="fill-ink-3 font-mono" fontSize="11">
              {t}
            </text>
          </g>
        ))}

        {/* Row labels */}
        <text x={24} y={ROW_A - 6} className="fill-ink" fontSize="13" fontWeight="500">
          Recorded today
        </text>
        <text x={24} y={ROW_A + 12} className="fill-ink-3" fontSize="11">
          4 of 11 events in the note
        </text>
        <text x={24} y={ROW_B - 6} className="fill-ink" fontSize="13" fontWeight="500">
          With OpenTheatre
        </text>
        <text x={24} y={ROW_B + 12} className="fill-ink-3" fontSize="11">
          11 of 11 events captured
        </text>

        {/* Row A: case, then a long gap until the note is written */}
        <line className="tl-line" x1={x("08:58")} x2={caseEnd} y1={ROW_A} y2={ROW_A} stroke="var(--color-line-strong)" strokeWidth="2" />
        <g className="tl-gap tl-fade">
          <line x1={caseEnd + 8} x2={noteToday - 8} y1={ROW_A} y2={ROW_A} stroke="var(--color-warn)" strokeOpacity="0.55" strokeWidth="1.5" strokeDasharray="4 5" />
          <text x={(caseEnd + noteToday) / 2} y={ROW_A - 12} textAnchor="middle" className="fill-warn-ink" fontSize="12">
            3 h 50 min between closure and note
          </text>
          <rect x={noteToday - 6} y={ROW_A - 6} width="12" height="12" rx="2" fill="var(--color-warn)" />
          <text x={noteToday} y={ROW_A + 26} textAnchor="middle" className="fill-ink-2" fontSize="11">
            Note written, 15:30
          </text>
        </g>
        {EVENTS.map((e) => (
          <circle
            key={`a-${e.t}`}
            className="tl-tick tl-fade"
            cx={x(e.t)}
            cy={ROW_A}
            r={5}
            fill={e.remembered ? "var(--color-ink-2)" : "var(--color-surface)"}
            stroke={e.remembered ? "var(--color-ink-2)" : "var(--color-line-strong)"}
            strokeWidth="1.5"
            strokeDasharray={e.remembered ? undefined : "2 2"}
          >
            <title>{`${e.t} · ${e.label}${e.remembered ? "" : " (not in the note)"}`}</title>
          </circle>
        ))}

        {/* Row B: every event captured, draft ready minutes after closure */}
        <line className="tl-line" x1={x("08:58")} x2={noteCopilot} y1={ROW_B} y2={ROW_B} stroke="var(--color-accent)" strokeWidth="2" />
        {EVENTS.map((e) => (
          <circle key={`b-${e.t}`} className="tl-tick tl-fade" cx={x(e.t)} cy={ROW_B} r={5} fill="var(--color-accent)">
            <title>{`${e.t} · ${e.label}`}</title>
          </circle>
        ))}
        <g className="tl-gap tl-fade">
          <rect x={noteCopilot + 4} y={ROW_B - 6} width="12" height="12" rx="2" fill="var(--color-accent-ink)" />
          <text x={noteCopilot + 24} y={ROW_B + 4} className="fill-accent-ink" fontSize="12">
            Draft note ready for review, 11:46
          </text>
        </g>
      </svg>
    </div>
  );
}
