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
import { elapsedClock, formatTime } from "@/lib/utils";

const roomStatusConfig = {
  in_use: { label: "In Surgery", badge: "navy" as const, dot: "bg-accent" },
  preparation: { label: "Preparation", badge: "warning" as const, dot: "bg-warn" },
  cleaning: { label: "Turnover Cleaning", badge: "neutral" as const, dot: "bg-ink-2" },
  available: { label: "Available", badge: "success" as const, dot: "bg-ok" },
  maintenance: { label: "Maintenance", badge: "danger" as const, dot: "bg-critical" },
};

export default function OperatingRoomBoardPage() {
  const { cases, rooms, eventsForCase, patientById, now } = useAppData();
  const liveCases = cases.filter((item) => item.status === "in_progress");

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto">
      <PageHeader
        eyebrow="Theatres"
        title="Operating rooms"
        description="What is happening in each room right now, and which cases are being captured."
        actions={
          <div className="flex items-center gap-3">
            <ButtonLink href="/surgical-cases" variant="secondary" size="md" className="rounded-xl">
              All Cases
            </ButtonLink>
            <ButtonLink href="/surgical-cases/new" size="md" variant="primary" className="rounded-xl font-semibold">
              <RxPlus className="mr-1.5" /> Book Case
            </ButtonLink>
          </div>
        }
      />

      {/* Live Active Suites */}
      <div>
        <p className="text-xs font-medium text-ink-2 mb-3">
          Active Intraoperative Consoles ({liveCases.length})
        </p>

        {liveCases.length === 0 ? (
          <div className="rounded-xl bg-surface border border-line p-8 text-center">
            <EmptyState
              icon={<RxDesktop className="h-8 w-8" />}
              title="No active surgeries right now"
              description="Open a scheduled case to start the intraoperative sensor console."
              action={
                <ButtonLink href="/surgical-cases" size="md" variant="primary" className="rounded-xl font-semibold">
                  View Scheduled Cases
                </ButtonLink>
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {liveCases.map((item) => {
              const patient = patientById(item.patientId);
              const events = eventsForCase(item.id);
              const pending = events.filter((e) => e.status === "pending").length;

              return (
                <div
                  key={item.id}
                  className="rounded-xl bg-surface border border-line p-6 space-y-5 transition-all hover:border-line-strong"
                >
                  {/* Top Bar */}
                  <div className="flex items-center justify-between pb-4 border-b border-line">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center gap-2 rounded-full bg-accent/15 border border-accent/30 px-3 py-1 text-xs font-medium text-accent-ink">
                        <span className="h-2 w-2 rounded-full bg-accent-ink animate-pulse" />
                        {item.orRoom} · Active Session
                      </span>
                    </div>
                    <span className="font-mono text-xl font-semibold tabular-nums text-ink">
                      {item.startedAt ? elapsedClock(item.startedAt, now.toISOString()) : "00:45:00"}
                    </span>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <h4 className="font-display text-2xl font-semibold text-ink tracking-tight">{item.procedure}</h4>
                      <p className="text-xs text-ink-2 mt-1 font-sans">
                        Patient: <strong className="text-ink font-semibold">{patient?.name ?? item.patientId}</strong> ({item.patientId}) · Blood {patient?.bloodGroup ?? "O+"}
                      </p>
                    </div>

                    {patient && patient.allergies.length > 0 && (
                      <div className="rounded-xl bg-critical/15 border border-critical/35 px-3.5 py-2 text-xs text-critical font-medium flex items-center gap-2">
                        <RxExclamationTriangle className="h-3.5 w-3.5 shrink-0" />
                        <span className="font-mono text-[11px]">Allergy Alert: {patient.allergies.map((a) => a.allergen).join(", ")}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-3 border-t border-line pt-4 text-xs text-ink-2">
                      <div>
                        <span className="text-xs text-ink-3 block">Surgeon</span>
                        <span className="font-semibold text-ink truncate block mt-0.5 font-sans">{item.surgeon}</span>
                      </div>
                      <div>
                        <span className="text-xs text-ink-3 block">Anesthesia</span>
                        <span className="font-semibold text-ink truncate block mt-0.5 font-sans">{item.anesthesiologist}</span>
                      </div>
                      <div>
                        <span className="text-xs text-ink-3 block">Pending Events</span>
                        <span className="font-mono text-xs font-semibold text-warn block mt-0.5">{pending} to verify</span>
                      </div>
                    </div>

                    <div className="pt-2">
                      <ButtonLink
                        href={`/operating-room/${item.id}`}
                        variant="primary"
                        size="md"
                        className="w-full justify-center rounded-xl font-semibold"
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
        <p className="text-xs font-medium text-ink-2 mb-3">Operating Suites (5 Rooms)</p>
        <div className="rounded-xl bg-surface border border-line overflow-hidden divide-y divide-line">
          {rooms.map((room) => {
            const config = roomStatusConfig[room.status] ?? roomStatusConfig.available;
            const currentCase = cases.find((c) => c.orRoom === room.id && c.status === "in_progress");
            const scheduledNext = cases.find((c) => c.orRoom === room.id && c.status === "scheduled");

            return (
              <div key={room.id} className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors hover:bg-elevated">
                <div className="flex items-center gap-3.5">
                  <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${config.dot}`} />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-ink">{room.id}</span>
                      <span className="text-xs text-ink-2">({room.label})</span>
                      <Badge variant={config.badge} dot>
                        {config.label}
                      </Badge>
                    </div>
                    {currentCase ? (
                      <p className="text-xs text-accent font-semibold mt-0.5 font-sans">
                        Active: {currentCase.procedure} ({currentCase.surgeon})
                      </p>
                    ) : scheduledNext ? (
                      <p className="text-xs text-ink-2 mt-0.5 font-sans">
                        Next: {scheduledNext.procedure} at {formatTime(scheduledNext.scheduledAt)}
                      </p>
                    ) : (
                      <p className="text-xs text-ink-3 mt-0.5 font-sans">Available for scheduling</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {currentCase ? (
                    <ButtonLink href={`/operating-room/${currentCase.id}`} variant="primary" size="sm" className="rounded-xl font-semibold">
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
