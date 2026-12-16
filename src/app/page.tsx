import type { Metadata } from "next";
import Link from "next/link";
import { Activity, ArrowRight, Clock, Hand, Layers, Lock, Mic, PackageCheck, PenLine, Plug, ShieldCheck, Video } from "lucide-react";
import { AppIcon } from "@/components/shared/app-icon";
import { Brand } from "@/components/shared/brand";
import { TextEffect } from "@/components/motion-primitives/text-effect";
import { InView, AnimatedGroup } from "@/components/motion-primitives/in-view";
import { AiVoice } from "@/components/kokonut/ai-voice";
import { BentoGrid } from "@/components/kokonut/bento-grid";
import { LiveCasePanel } from "@/components/landing/live-case-panel";
import { CaseTimeline } from "@/components/landing/case-timeline";
import { Workflow } from "@/components/landing/workflow";
import { SiteNav } from "@/components/landing/site-nav";

export const metadata: Metadata = {
  title: { absolute: "OpenTheatre · The operating theatre assistant" },
  description:
    "OpenTheatre knows the patient and the surgical plan, follows the procedure through camera and microphone, answers the team's questions, and drafts the operative note at closure.",
};

const EXCHANGES = [
  {
    question: "Is the patient allergic to anything?",
    answer:
      "Yes. Penicillin, with anaphylaxis, and latex, with contact dermatitis. Clindamycin was given at 09:04 in place of a beta-lactam, and the theatre is latex-free.",
    source: "HIMS allergy record · event log 09:04",
  },
  {
    question: "Which implant size did we plan?",
    answer: "Femoral component size 4, tibial size 3 and patellar button size 2, from the pre-operative templating.",
    source: "Surgical plan, CASE-2401",
  },
  {
    question: "How long has the tourniquet been on?",
    answer: "63 minutes. It was inflated at 09:12 to 250 mmHg.",
    source: "Event log 09:12 · camera 1",
  },
];

const PROBLEMS = [
  {
    when: "Before",
    icon: <AppIcon color="orange"><Layers /></AppIcon>,
    title: "Context is scattered",
    body: "History, allergies, scans and the plan sit in different systems. Checking a detail mid-case means someone steps away to search, or the team relies on memory.",
  },
  {
    when: "During",
    icon: <AppIcon color="red"><Video /></AppIcon>,
    title: "Nothing records the room",
    body: "Instruments, medicines, implants and unexpected events move quickly. What happened lives only in the heads of the people who were there.",
  },
  {
    when: "After",
    icon: <AppIcon color="indigo"><Clock /></AppIcon>,
    title: "Notes come hours later",
    body: "The operative note is written between cases. Timings, implant details and small complications are forgotten or recorded vaguely, and later questions have no reliable answer.",
  },
];

function Meter({ items }: { items: [string, string, "ok" | "warn" | "neutral"][] }) {
  return (
    <ul className="space-y-1.5 text-xs">
      {items.map(([t, v, tone]) => (
        <li key={t + v} className="flex items-center gap-2 rounded-md border border-line bg-surface px-2.5 py-1.5">
          <span className="font-mono text-ink-3 tabular-nums">{t}</span>
          <span className="truncate text-ink-2">{v}</span>
          <span
            className={`ml-auto h-1.5 w-1.5 shrink-0 rounded-full ${
              tone === "ok" ? "bg-ok" : tone === "warn" ? "bg-warn" : "bg-line-strong"
            }`}
            aria-hidden="true"
          />
        </li>
      ))}
    </ul>
  );
}

const CAPABILITIES = [
  {
    title: "Answers on the spot",
    icon: <AppIcon color="blue" size="sm"><Mic /></AppIcon>,
    description:
      "Ask by voice and get a short spoken answer drawn from the patient record, the plan or the live log, with the source named so the team can trust it.",
    meta: "Voice queries",
    className: "md:col-span-3",
    visual: (
      <div className="space-y-2 text-[13px]">
        <p className="w-fit max-w-[85%] rounded-lg rounded-bl-sm border border-line bg-surface px-3 py-2 text-ink">
          When was the tranexamic acid given?
        </p>
        <p className="ml-auto w-fit max-w-[85%] rounded-lg rounded-br-sm bg-accent/15 px-3 py-2 text-accent-ink">
          At 10:31, 1 g IV, announced by Dr. Rodriguez.
        </p>
      </div>
    ),
  },
  {
    title: "Follows the procedure",
    icon: <AppIcon color="purple" size="sm"><Activity /></AppIcon>,
    description:
      "Recognises each step of the operation and compares progress with the plan, so the current phase and anything skipped are always visible.",
    meta: "Phase tracking",
    className: "md:col-span-3",
    visual: (
      <div className="flex h-full flex-col justify-center gap-2">
        {["Bone cuts", "Trial & sizing", "Cementing"].map((p, i) => (
          <div key={p} className="flex items-center gap-3 text-[13px]">
            <span className={`h-2 w-2 rounded-full ${i === 0 ? "bg-accent" : i === 1 ? "bg-accent-ink" : "bg-line-strong"}`} />
            <span className={i === 1 ? "text-ink" : "text-ink-3"}>{p}</span>
            <span className="ml-auto font-mono text-xs text-ink-3 tabular-nums">{["09:48", "10:15", "—"][i]}</span>
          </div>
        ))}
      </div>
    ),
  },
  {
    title: "Logs every item",
    icon: <AppIcon color="orange" size="sm"><PackageCheck /></AppIcon>,
    description: "Instruments, medicines and implants are timestamped as they are seen or announced, with dose, route, size and lot.",
    meta: "Instruments · medicines · implants",
    visual: (
      <Meter
        items={[
          ["10:31", "Tranexamic acid 1 g IV", "ok"],
          ["10:40", "Femoral 4, lot 2291-B", "ok"],
          ["10:42", "Swab count 10 / 10", "neutral"],
        ]}
      />
    ),
  },
  {
    title: "Clinician in the loop",
    icon: <AppIcon color="green" size="sm"><ShieldCheck /></AppIcon>,
    description: "Nothing the system detects enters the record until a member of the team confirms it. Corrections are kept, not overwritten.",
    meta: "Verification",
    visual: (
      <Meter
        items={[
          ["10:15", "Femoral trial size 4", "warn"],
          ["10:02", "Cutting guide returned", "ok"],
          ["09:48", "Distal femoral cut", "ok"],
        ]}
      />
    ),
  },
  {
    title: "A record you can return to",
    icon: <AppIcon color="teal" size="sm"><PenLine /></AppIcon>,
    description: "Months later, “when was the antibiotic given?” or “why was the step changed?” has an answer with a time and a witness.",
    meta: "Audit timeline",
    visual: (
      <div className="flex h-full items-end gap-1" aria-hidden="true">
        {[3, 5, 2, 6, 4, 7, 3, 5, 8, 4, 6, 2, 5, 7, 3, 4].map((h, i) => (
          <span key={i} className={`flex-1 rounded-sm ${i === 9 ? "bg-accent" : "bg-line-strong"}`} style={{ height: `${h * 11}%` }} />
        ))}
      </div>
    ),
  },
];

const PRINCIPLE_ICONS = [
  <AppIcon key="h" color="pink"><Hand /></AppIcon>,
  <AppIcon key="v" color="green"><ShieldCheck /></AppIcon>,
  <AppIcon key="f" color="blue"><Plug /></AppIcon>,
  <AppIcon key="p" color="gray"><Lock /></AppIcon>,
];

const PRINCIPLES = [
  ["Hands-free", "Scrubbed staff never touch a screen. Questions are spoken, answers are short and spoken back."],
  ["Verifiable", "Every answer names its source. Every captured event carries a time, a camera or speaker, and a confirming clinician."],
  ["Fits existing systems", "Reads patient context from the hospital information system and writes the note in the hospital's own template."],
  ["Private by design", "Built to run on hospital infrastructure. This prototype uses synthetic patient data only."],
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <SiteNav />

      <main>
        {/* Hero */}
        <section className="mx-auto grid grid-cols-1 max-w-[1240px] items-center gap-12 px-4 pb-20 pt-28 sm:px-6 md:pt-36 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14 lg:pb-28">
          <div>
            <InView y={8}>
              <p className="text-[13px] font-medium text-ink-2">Operating theatre assistant</p>
            </InView>
            <TextEffect
              as="h1"
              className="mt-4 font-display text-[40px] font-semibold leading-[1.04] text-ink sm:text-[52px] lg:text-[60px]"
              delay={0.1}
            >
              Every moment in theatre, on the record.
            </TextEffect>
            <InView delay={0.45}>
              <p className="mt-6 max-w-[52ch] text-[17px] leading-relaxed text-ink-2">
                OpenTheatre comes into the case with the patient&rsquo;s history and the surgical plan. It follows the
                procedure through the room&rsquo;s camera and microphone, answers the team&rsquo;s questions out loud, and
                drafts the operative note when the case closes.
              </p>
            </InView>
            <InView delay={0.6}>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/login"
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-accent-hover active:translate-y-px"
                >
                  Open the theatre console
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#workflow"
                  className="inline-flex h-11 items-center rounded-lg border border-line px-5 text-sm font-medium text-ink transition-colors duration-150 hover:border-line-strong hover:bg-surface"
                >
                  How it works
                </a>
              </div>
              <p className="mt-6 text-xs text-ink-3">Working prototype · synthetic patient data, no PHI</p>
            </InView>
          </div>

          <div className="space-y-3">
            <LiveCasePanel />
            <InView delay={0.9} y={10}>
              <AiVoice exchanges={EXCHANGES} />
            </InView>
          </div>
        </section>

        {/* Problem */}
        <section id="problem" className="border-t border-line bg-inset">
          <div className="mx-auto max-w-[1240px] px-4 py-24 sm:px-6 lg:py-32">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14">
              <InView>
                <p className="text-[13px] font-medium text-ink-2">The problem</p>
                <h2 className="mt-3 font-display text-3xl font-semibold leading-tight text-ink sm:text-[40px]">
                  The record of an operation lives in people&rsquo;s heads.
                </h2>
              </InView>
              <InView delay={0.1}>
                <p className="max-w-[58ch] text-[17px] leading-relaxed text-ink-2 lg:pt-9">
                  A lot happens in theatre, and quickly. The team works through the procedure, calls for instruments,
                  gives medicines, places implants and handles the unexpected. The information it needs is spread across
                  systems, and almost nothing that happens in the room is written down as it happens.
                </p>
              </InView>
            </div>

            <AnimatedGroup className="mt-14 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-3">
              {PROBLEMS.map((p) => (
                <div key={p.title} className="h-full bg-inset p-6 lg:p-8">
                  <div className="flex items-center gap-3">
                    {p.icon}
                    <p className="font-mono text-xs text-ink-3">{p.when}</p>
                  </div>
                  <h3 className="mt-4 text-lg font-medium text-ink">{p.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-2">{p.body}</p>
                </div>
              ))}
            </AnimatedGroup>

            <InView className="mt-14">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-[15px] font-medium text-ink">One knee replacement, two records</h3>
                <p className="text-xs text-ink-3">Illustrative case · hover a point for detail</p>
              </div>
              <CaseTimeline />
            </InView>
          </div>
        </section>

        {/* Workflow */}
        <section id="workflow" className="border-t border-line">
          <div className="mx-auto max-w-[1240px] px-4 py-24 sm:px-6 lg:py-32">
            <InView className="max-w-[640px]">
              <p className="text-[13px] font-medium text-ink-2">How it works</p>
              <h2 className="mt-3 font-display text-3xl font-semibold leading-tight text-ink sm:text-[40px]">
                One assistant, from sign-in to signature.
              </h2>
            </InView>
            <div className="mt-14">
              <Workflow />
            </div>
          </div>
        </section>

        {/* Capabilities */}
        <section id="capabilities" className="border-t border-line bg-inset">
          <div className="mx-auto max-w-[1240px] px-4 py-24 sm:px-6 lg:py-32">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14">
              <InView>
                <p className="text-[13px] font-medium text-ink-2">Capabilities</p>
                <h2 className="mt-3 font-display text-3xl font-semibold leading-tight text-ink sm:text-[40px]">
                  What the team gets in the room.
                </h2>
              </InView>
              <InView delay={0.1}>
                <p className="max-w-[58ch] text-[17px] leading-relaxed text-ink-2 lg:pt-9">
                  Each capability does one job a member of the team does by hand today, and each output is checked by a
                  clinician before it becomes part of the record.
                </p>
              </InView>
            </div>
            <div className="mt-14">
              <BentoGrid items={CAPABILITIES} />
            </div>
          </div>
        </section>

        {/* Principles */}
        <section id="principles" className="border-t border-line">
          <div className="mx-auto grid grid-cols-1 max-w-[1240px] gap-12 px-4 py-24 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14 lg:py-32">
            <InView>
              <p className="text-[13px] font-medium text-ink-2">Designed for theatre</p>
              <h2 className="mt-3 font-display text-3xl font-semibold leading-tight text-ink sm:text-[40px]">
                Built around how surgical teams already work.
              </h2>
            </InView>
            <AnimatedGroup className="grid grid-cols-1 gap-x-10 gap-y-10 sm:grid-cols-2">
              {PRINCIPLES.map(([t, d], i) => (
                <div key={t} className="border-t border-line-strong pt-5">
                  {PRINCIPLE_ICONS[i]}
                  <h3 className="mt-4 text-[15px] font-semibold text-ink">{t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-2">{d}</p>
                </div>
              ))}
            </AnimatedGroup>
          </div>
        </section>

        {/* CTA */}
        <section className="border-t border-line bg-inset">
          <div className="mx-auto flex max-w-[1240px] flex-col items-start gap-8 px-4 py-24 sm:px-6 md:flex-row md:items-end md:justify-between lg:py-28">
            <InView>
              <h2 className="max-w-[18ch] font-display text-3xl font-semibold leading-tight text-ink sm:text-[44px]">
                Walk through a live case.
              </h2>
              <p className="mt-4 max-w-[52ch] text-[17px] leading-relaxed text-ink-2">
                The console runs on a synthetic theatre list: five operating rooms, today&rsquo;s cases, a live event log
                and draft notes waiting for review.
              </p>
            </InView>
            <InView delay={0.1}>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/login"
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-accent-hover active:translate-y-px"
                >
                  Open the theatre console
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/operating-room/CASE-2401"
                  className="inline-flex h-11 items-center rounded-lg border border-line px-5 text-sm font-medium text-ink transition-colors duration-150 hover:border-line-strong hover:bg-surface"
                >
                  Go straight to OR-3
                </Link>
              </div>
            </InView>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-6 px-4 py-10 text-sm sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <Brand />
            <p className="text-ink-3">Srujana Hackathon Series · Batch 3 · Problem 01</p>
          </div>
          <details className="text-xs text-ink-3">
            <summary className="cursor-pointer select-none hover:text-ink-2">Credits</summary>
            <p className="mt-2 max-w-[60ch]">
              Interface components adapted from Motion Primitives and Kokonut UI (MIT). Animation with Motion and anime.js.
              Icons by Lucide and Radix. All patient data shown is synthetic.
            </p>
          </details>
        </div>
      </footer>
    </div>
  );
}
