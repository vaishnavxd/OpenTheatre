"use client";

import Link from "next/link";
import { useState } from "react";
import {
  RxActivityLog,
  RxArrowRight,
  RxCalendar,
  RxCheckCircled,
  RxChevronRight,
  RxClock,
  RxDesktop,
  RxExclamationTriangle,
  RxPerson,
  RxPlus,
  RxReader,
} from "react-icons/rx";
import { CaseStatusBadge, EventStatusBadge } from "@/components/shared/status";
import { DEMO_NOW, HOSPITAL_NAME } from "@/lib/mock-data";
import { useAppData } from "@/lib/store";
import { ageFromDob, formatTime, isSameDay } from "@/lib/utils";
import { Badge, ButtonLink } from "@/components/ui";
import { EVENT_CATEGORY_LABELS } from "@/types";

const ROOM_STATUS_CONFIG: Record<
  string,
  { label: string; badge: "success" | "navy" | "warning" | "danger" | "neutral"; dotBg: string }
> = {
  available: { label: "Available", badge: "success", dotBg: "bg-[#10b981]" },
  in_use: { label: "In Progress", badge: "navy", dotBg: "bg-[#0059bb]" },
  preparation: { label: "Preparation", badge: "warning", dotBg: "bg-[#f59e0b]" },
  cleaning: { label: "Cleaning", badge: "neutral", dotBg: "bg-[#8e8a83]" },
  maintenance: { label: "Maintenance", badge: "danger", dotBg: "bg-[#f26a4b]" },
};

const SURGICAL_PHASES = [
  "Check-in",
  "Anesthesia",
  "Prep & Drape",
  "Time Out",
  "Incision & Resection",
  "Counts",
  "Sign-out",
];

export default function DashboardPage() {
  const { cases, events, notes, rooms, patientById, caseById } = useAppData();
  const [dateFilter, setDateFilter] = useState<"today" | "tomorrow" | "week">("today");

  const todayCases = cases
    .filter((item) => isSameDay(item.scheduledAt, DEMO_NOW))
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());

  const activeRooms = rooms.filter((r) => r.status === "in_use" || r.status === "preparation").length;
  const completedToday = todayCases.filter((item) => item.status === "completed").length;
  const pendingDocs = notes.filter((n) => n.status !== "approved").length;
  const upcomingCases = todayCases.filter((item) => item.status === "scheduled").length;

  // Primary live theatre session
  const activeLiveCase = cases.find((c) => c.status === "in_progress") || todayCases[0];
  const activeLivePatient = activeLiveCase ? patientById(activeLiveCase.patientId) : null;
  const activeLiveRoom = rooms.find((r) => r.currentCaseId === activeLiveCase?.id) || rooms[0];

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto">
      {/* 1. Page Header - Ninix Editorial */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 mb-2">
            <span className="size-1.5 rounded-full bg-[#006670]" />
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-[#006670]">
              {HOSPITAL_NAME} · 5 Operating Suites Online
            </p>
          </div>
          <h1 className="text-4xl md:text-5xl font-newsreader italic text-[#e8e3da] font-normal tracking-tight">
            Operating Suite Command
          </h1>
          <p className="mt-1.5 text-sm text-[#8e8a83] max-w-2xl leading-relaxed font-sans">
            Real-time intraoperative workflow monitoring, theatre readiness, and ambient documentation
          </p>
        </div>

        {/* Action Controls & Date Toggles */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 rounded-xl bg-[#141519] border border-[#28292e] p-1 text-xs">
            {(["today", "tomorrow", "week"] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setDateFilter(filter)}
                className={`rounded-lg px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] transition-colors ${
                  dateFilter === filter
                    ? "bg-[#0059bb] text-white shadow-md shadow-[#0059bb]/20 font-bold"
                    : "text-[#8e8a83] hover:text-[#e8e3da]"
                }`}
              >
                {filter === "week" ? "This Week" : filter === "today" ? "Today" : "Tomorrow"}
              </button>
            ))}
          </div>

          <ButtonLink
            href="/surgical-cases/new"
            size="md"
            variant="secondary"
            className="rounded-xl px-4 font-semibold"
          >
            <RxPlus className="h-4 w-4 mr-1 text-[#8e8a83]" />
            Book Case
          </ButtonLink>
          <ButtonLink
            href={`/operating-room/${activeLiveCase?.id ?? "CASE-1021"}`}
            size="md"
            variant="primary"
            className="rounded-xl px-4 font-bold"
          >
            <RxDesktop className="h-4 w-4 mr-1" />
            Live Suite ({activeRooms})
          </ButtonLink>
        </div>
      </div>

      {/* 2. KPI Metric Strip - Ninix Medical Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
        <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 transition-colors hover:border-[#383a42]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#8e8a83]">Scheduled Today</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1f2026] text-[#e8e3da]">
              <RxCalendar className="h-4 w-4 text-[#8e8a83]" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-newsreader italic text-4xl font-normal text-[#e8e3da] tabular-nums">
              {todayCases.length}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83]">cases</span>
          </div>
          <p className="mt-2 text-xs text-[#8e8a83] font-sans">
            {completedToday} completed · {upcomingCases} waiting
          </p>
        </div>

        <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 transition-colors hover:border-[#383a42]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#8e8a83]">Active Suites</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0059bb]/15 text-[#60a5fa]">
              <RxActivityLog className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-newsreader italic text-4xl font-normal text-[#0059bb] tabular-nums">
              {activeRooms}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83]">of {rooms.length} suites</span>
          </div>
          <p className="mt-2 text-xs text-[#10b981] font-sans">
            Suite capacity 80% active
          </p>
        </div>

        <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 transition-colors hover:border-[#383a42]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#8e8a83]">Completed Today</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#10b981]/15 text-[#34d399]">
              <RxCheckCircled className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-newsreader italic text-4xl font-normal text-[#e8e3da] tabular-nums">
              {completedToday}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#10b981]">100% verified</span>
          </div>
          <p className="mt-2 text-xs text-[#8e8a83] font-sans">
            All instrument counts reconciled
          </p>
        </div>

        <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 transition-colors hover:border-[#383a42]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#8e8a83]">Pending Notes</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#f59e0b]/15 text-[#fbbf24]">
              <RxReader className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-newsreader italic text-4xl font-normal text-[#f59e0b] tabular-nums">
              {pendingDocs}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83]">reports</span>
          </div>
          <p className="mt-2 text-xs text-[#8e8a83] font-sans">
            Awaiting surgeon sign-off
          </p>
        </div>
      </div>

      {/* 3. SIGNATURE ACTIVE CASE HERO CARD (Ninix Medical Editorial Style) */}
      {activeLiveCase && (
        <div>
          <div className="flex items-center justify-between mb-3 px-1">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">
              Active Intraoperative Session
            </p>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-[#006670]">
              Operating Suite 1 · Case {activeLiveCase.id}
            </span>
          </div>

          <div className="rounded-2xl bg-[#18191d] border border-[#28292e] border-l-4 border-l-[#006670] p-6 lg:p-8 relative overflow-hidden shadow-xl">
            {/* Top Row: Meta badges & Time */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#28292e]">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#006670]/20 border border-[#006670]/40 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#2dd4bf]">
                  <span className="size-1.5 rounded-full bg-[#2dd4bf]" />
                  {activeLiveRoom.id} · {activeLiveRoom.label}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83]">
                  General Anesthesia (LMA)
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83]">Incision Elapsed</span>
                <span className="font-mono text-2xl font-bold tabular-nums text-[#e8e3da]">
                  01:42:18
                </span>
              </div>
            </div>

            {/* Main Content: Procedure & Live Controls */}
            <div className="grid gap-6 pt-6 lg:grid-cols-12 lg:items-center">
              {/* Left Column: Procedure & Patient */}
              <div className="lg:col-span-6 space-y-3">
                <div>
                  <h2 className="text-3xl lg:text-4xl font-newsreader italic text-[#e8e3da] font-normal tracking-tight">
                    {activeLiveCase.procedure}
                  </h2>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-[#8e8a83]">
                    <span className="font-semibold text-[#e8e3da]">
                      {activeLivePatient?.name ?? activeLiveCase.patientId}
                    </span>
                    <span>·</span>
                    <span className="font-mono text-xs tabular-nums">
                      {activeLivePatient ? `${ageFromDob(activeLivePatient.dob)}y ${activeLivePatient.gender[0]}` : ""} · Blood Group: {activeLivePatient?.bloodGroup ?? "O+"}
                    </span>
                    {activeLivePatient?.allergies && activeLivePatient.allergies.length > 0 && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f26a4b]/15 border border-[#f26a4b]/35 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#f26a4b]">
                        <RxExclamationTriangle className="size-3" />
                        Allergy: {activeLivePatient.allergies.map((a) => a.allergen).join(", ")}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 text-xs text-[#8e8a83] pt-1 font-sans">
                  <span>Lead Surgeon: <strong className="text-[#e8e3da] font-semibold">{activeLiveCase.surgeon}</strong></span>
                  <span>·</span>
                  <span>Anesthesiologist: <strong className="text-[#e8e3da] font-semibold">{activeLiveCase.anesthesiologist}</strong></span>
                </div>
              </div>

              {/* Right Column: Surgical Stepper & Primary CTA */}
              <div className="lg:col-span-6 flex flex-col justify-between gap-5 lg:pl-8 lg:border-l lg:border-[#28292e]">
                <div>
                  <div className="flex items-center justify-between text-xs mb-2.5">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#8e8a83]">Surgical Phase</span>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#006670]">Phase 5 of 7 · Incision & Resection</span>
                  </div>

                  {/* 7-Segment Solid Progress Track */}
                  <div className="grid grid-cols-7 gap-1.5">
                    {SURGICAL_PHASES.map((phase, idx) => (
                      <div
                        key={phase}
                        title={phase}
                        className={`h-2 rounded-full transition-colors ${
                          idx < 4
                            ? "bg-[#006670]"
                            : idx === 4
                            ? "bg-[#0059bb]"
                            : "bg-[#28292e]"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="mt-2 flex justify-between font-mono text-[9px] uppercase tracking-wider text-[#8e8a83]">
                    <span>Induction (Complete)</span>
                    <span>Closure (Pending)</span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-1">
                  <ButtonLink
                    href={`/operating-room/${activeLiveCase.id}`}
                    variant="primary"
                    size="md"
                    className="rounded-xl px-5 py-2.5 font-bold shadow-lg shadow-[#0059bb]/20"
                  >
                    Open Suite Console
                    <RxArrowRight className="h-4 w-4 ml-1" />
                  </ButtonLink>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. Bottom Grid: Today's Schedule & Operating Rooms */}
      <div className="grid gap-8 xl:grid-cols-12 items-start">
        {/* Left: Scheduled Procedures (8 cols) */}
        <div className="xl:col-span-8">
          <div className="flex items-center justify-between mb-3 px-1">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">Today&apos;s Schedule ({todayCases.length})</p>
            <Link
              href="/surgical-cases"
              className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0059bb] hover:underline"
            >
              View All Cases
              <RxChevronRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="rounded-2xl bg-[#18191d] border border-[#28292e] overflow-hidden">
            <div className="divide-y divide-[#28292e]">
              {todayCases.map((item) => {
                const patient = patientById(item.patientId);
                const duration = item.estimatedDurationMinutes || 90;
                return (
                  <Link
                    key={item.id}
                    href={`/surgical-cases/${item.id}`}
                    className="group flex items-center justify-between gap-4 p-5 transition-colors hover:bg-[#202127]"
                  >
                    {/* Time & Room Pill */}
                    <div className="w-24 shrink-0">
                      <span className="font-mono text-sm font-bold tabular-nums text-[#e8e3da] block">
                        {formatTime(item.scheduledAt)}
                      </span>
                      <span className="inline-block mt-1 rounded-md bg-[#141519] border border-[#28292e] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#8e8a83]">
                        {item.orRoom}
                      </span>
                    </div>

                    {/* Patient & Procedure */}
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[#e8e3da] text-[15px] group-hover:text-[#0059bb] transition-colors truncate">
                        {patient?.name ?? item.patientId}
                      </p>
                      <p className="text-xs text-[#8e8a83] truncate mt-0.5 font-sans">
                        {item.procedure}
                      </p>
                    </div>

                    {/* Surgeon */}
                    <div className="hidden md:block w-36 shrink-0 text-xs text-[#8e8a83] truncate font-sans">
                      {item.surgeon}
                    </div>

                    {/* Duration */}
                    <div className="hidden sm:block w-24 shrink-0 font-mono text-xs text-[#65625c] tabular-nums">
                      {duration} min
                    </div>

                    {/* Status Badge */}
                    <div className="shrink-0">
                      <CaseStatusBadge status={item.status} />
                    </div>

                    {/* Chevron Indicator */}
                    <div className="shrink-0 text-[#65625c] group-hover:text-[#0059bb] transition-colors">
                      <RxChevronRight className="h-4 w-4" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Operating Rooms & Milestones (4 cols) */}
        <div className="xl:col-span-4 space-y-7">
          {/* Operating Rooms List */}
          <div>
            <div className="flex items-center justify-between mb-3 px-1">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">Operating Suites ({rooms.length})</p>
              <Link
                href="/operating-room"
                className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0059bb] hover:underline"
              >
                All Consoles
              </Link>
            </div>

            <div className="rounded-2xl bg-[#18191d] border border-[#28292e] overflow-hidden divide-y divide-[#28292e]">
              {rooms.map((room) => {
                const roomCase = room.currentCaseId ? caseById(room.currentCaseId) : undefined;
                const config = ROOM_STATUS_CONFIG[room.status] ?? ROOM_STATUS_CONFIG.available;
                return (
                  <Link
                    key={room.id}
                    href={roomCase ? `/operating-room/${roomCase.id}` : "/operating-room"}
                    className="group flex items-center justify-between gap-3 p-4 transition-colors hover:bg-[#202127]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`h-2 w-2 rounded-full shrink-0 ${config.dotBg}`} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#e8e3da]">{room.id}</span>
                          <span className="text-xs text-[#8e8a83] truncate">({room.label})</span>
                        </div>
                        <p className="text-xs text-[#65625c] truncate mt-0.5 font-sans">
                          {roomCase ? roomCase.procedure : "Available for booking"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={config.badge} dot>
                        {config.label}
                      </Badge>
                      <RxChevronRight className="h-3.5 w-3.5 text-[#65625c] group-hover:text-[#0059bb] transition-colors" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Recent Milestones Feed */}
          <div>
            <div className="flex items-center justify-between mb-3 px-1">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">Recent Milestones</p>
              <Link
                href="/event-timeline"
                className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0059bb] hover:underline"
              >
                Event Log
              </Link>
            </div>

            <div className="rounded-2xl bg-[#18191d] border border-[#28292e] overflow-hidden divide-y divide-[#28292e]">
              {events.slice(0, 4).map((evt) => (
                <div key={evt.id} className="p-4 transition-colors hover:bg-[#202127]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#e8e3da] truncate font-sans">{evt.description}</p>
                      <div className="mt-1 flex items-center gap-2 font-mono text-[10px] text-[#65625c] tabular-nums">
                        <span>{formatTime(evt.timestamp)}</span>
                        <span>·</span>
                        <span>{EVENT_CATEGORY_LABELS[evt.category]}</span>
                        <span>·</span>
                        <span className="text-[#006670]">{evt.caseId}</span>
                      </div>
                    </div>
                    <EventStatusBadge status={evt.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
