"use client";

import Link from "next/link";
import {
  RxActivityLog,
  RxArrowRight,
  RxCheckCircled,
  RxClock,
  RxDesktop,
  RxExclamationTriangle,
  RxPerson,
  RxPlus,
} from "react-icons/rx";
import { PageHeader } from "@/components/layout/page-header";
import { Badge, ButtonLink, EmptyState } from "@/components/ui";
import { useAppData } from "@/lib/store";
import { DEMO_NOW } from "@/lib/mock-data";
import { elapsedClock, formatTime } from "@/lib/utils";

const roomStatusConfig = {
  in_use: { label: "In Surgery", badge: "navy" as const, dot: "bg-[#0059bb]" },
  preparation: { label: "Preparation", badge: "warning" as const, dot: "bg-[#f59e0b]" },
  cleaning: { label: "Turnover Cleaning", badge: "neutral" as const, dot: "bg-[#8e8a83]" },
  available: { label: "Available", badge: "success" as const, dot: "bg-[#10b981]" },
  maintenance: { label: "Maintenance", badge: "danger" as const, dot: "bg-[#f26a4b]" },
};

export default function OperatingRoomBoardPage() {
  const { cases, rooms, eventsForCase, patientById } = useAppData();
  const liveCases = cases.filter((item) => item.status === "in_progress");

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto">
      <PageHeader
        eyebrow="Theatre Operations"
        title="Operating Suites"
        description="Real-time surgical suite occupancy, ambient telemetry status, and active procedures."
        actions={
          <div className="flex items-center gap-3">
            <ButtonLink href="/surgical-cases" variant="secondary" size="md" className="rounded-xl">
              All Cases
            </ButtonLink>
            <ButtonLink href="/surgical-cases/new" size="md" variant="primary" className="rounded-xl font-bold shadow-md shadow-[#0059bb]/20">
              <RxPlus className="mr-1.5" /> Book Case
            </ButtonLink>
          </div>
        }
      />

      {/* Live Active Suites */}
      <div>
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83] mb-3">
          Active Intraoperative Consoles ({liveCases.length})
        </p>

        {liveCases.length === 0 ? (
          <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-8 text-center">
            <EmptyState
              icon={<RxDesktop className="h-8 w-8" />}
              title="No active surgeries right now"
              description="Open a scheduled case to start the intraoperative sensor console."
              action={
                <ButtonLink href="/surgical-cases" size="md" variant="primary" className="rounded-xl font-bold">
                  View Scheduled Cases
                </ButtonLink>
              }
            />
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            {liveCases.map((item) => {
              const patient = patientById(item.patientId);
              const events = eventsForCase(item.id);
              const pending = events.filter((e) => e.status === "pending").length;

              return (
                <div
                  key={item.id}
                  className="rounded-2xl bg-[#18191d] border border-[#28292e] border-l-4 border-l-[#006670] p-6 space-y-5 transition-all hover:border-[#383a42] shadow-xl"
                >
                  {/* Top Bar */}
                  <div className="flex items-center justify-between pb-4 border-b border-[#28292e]">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center gap-2 rounded-full bg-[#006670]/15 border border-[#006670]/30 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#2dd4bf]">
                        <span className="h-2 w-2 rounded-full bg-[#2dd4bf] animate-pulse" />
                        {item.orRoom} · Active Session
                      </span>
                    </div>
                    <span className="font-mono text-xl font-bold tabular-nums text-[#e8e3da]">
                      {item.startedAt ? elapsedClock(item.startedAt, DEMO_NOW.toISOString()) : "00:45:00"}
                    </span>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <h4 className="font-newsreader italic text-2xl font-normal text-[#e8e3da] tracking-tight">{item.procedure}</h4>
                      <p className="text-xs text-[#8e8a83] mt-1 font-sans">
                        Patient: <strong className="text-[#e8e3da] font-semibold">{patient?.name ?? item.patientId}</strong> ({item.patientId}) · Blood {patient?.bloodGroup ?? "O+"}
                      </p>
                    </div>

                    {patient && patient.allergies.length > 0 && (
                      <div className="rounded-xl bg-[#f26a4b]/15 border border-[#f26a4b]/35 px-3.5 py-2 text-xs text-[#f26a4b] font-medium flex items-center gap-2">
                        <RxExclamationTriangle className="h-3.5 w-3.5 shrink-0" />
                        <span className="font-mono text-[11px]">Allergy Alert: {patient.allergies.map((a) => a.allergen).join(", ")}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-3 border-t border-[#28292e] pt-4 text-xs text-[#8e8a83]">
                      <div>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#65625c] block">Surgeon</span>
                        <span className="font-semibold text-[#e8e3da] truncate block mt-0.5 font-sans">{item.surgeon}</span>
                      </div>
                      <div>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#65625c] block">Anesthesia</span>
                        <span className="font-semibold text-[#e8e3da] truncate block mt-0.5 font-sans">{item.anesthesiologist}</span>
                      </div>
                      <div>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#65625c] block">Pending Events</span>
                        <span className="font-mono text-xs font-bold text-[#f59e0b] block mt-0.5">{pending} to verify</span>
                      </div>
                    </div>

                    <div className="pt-2">
                      <ButtonLink
                        href={`/operating-room/${item.id}`}
                        variant="primary"
                        size="md"
                        className="w-full justify-center rounded-xl font-bold shadow-lg shadow-[#0059bb]/20"
                      >
                        <RxDesktop className="mr-2" /> Open Operating Room Console
                      </ButtonLink>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Operating Suite Fleet Overview */}
      <div>
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83] mb-3">Operating Suites (5 Rooms)</p>
        <div className="rounded-2xl bg-[#18191d] border border-[#28292e] overflow-hidden divide-y divide-[#28292e]">
          {rooms.map((room) => {
            const config = roomStatusConfig[room.status] ?? roomStatusConfig.available;
            const currentCase = cases.find((c) => c.orRoom === room.id && c.status === "in_progress");
            const scheduledNext = cases.find((c) => c.orRoom === room.id && c.status === "scheduled");

            return (
              <div key={room.id} className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors hover:bg-[#202127]">
                <div className="flex items-center gap-3.5">
                  <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${config.dot}`} />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#e8e3da]">{room.id}</span>
                      <span className="text-xs text-[#8e8a83]">({room.label})</span>
                      <Badge variant={config.badge} dot>
                        {config.label}
                      </Badge>
                    </div>
                    {currentCase ? (
                      <p className="text-xs text-[#0059bb] font-semibold mt-0.5 font-sans">
                        Active: {currentCase.procedure} ({currentCase.surgeon})
                      </p>
                    ) : scheduledNext ? (
                      <p className="text-xs text-[#8e8a83] mt-0.5 font-sans">
                        Next: {scheduledNext.procedure} at {formatTime(scheduledNext.scheduledAt)}
                      </p>
                    ) : (
                      <p className="text-xs text-[#65625c] mt-0.5 font-sans">Available for scheduling</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {currentCase ? (
                    <ButtonLink href={`/operating-room/${currentCase.id}`} variant="primary" size="sm" className="rounded-xl font-bold">
                      Open Console <RxArrowRight className="ml-1" />
                    </ButtonLink>
                  ) : scheduledNext ? (
                    <ButtonLink href={`/surgical-cases/${scheduledNext.id}`} variant="secondary" size="sm" className="rounded-xl">
                      View Next Case
                    </ButtonLink>
                  ) : (
                    <ButtonLink href="/surgical-cases/new" variant="secondary" size="sm" className="rounded-xl">
                      Book Room
                    </ButtonLink>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
