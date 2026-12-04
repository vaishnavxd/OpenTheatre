"use client";

import type { SurgicalCase } from "@/types";
import { useOverride } from "@/components/shared/use-override";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  RxActivityLog,
  RxCalendar,
  RxCheck,
  RxCheckCircled,
  RxChevronRight,
  RxClock,
  RxExclamationTriangle,
  RxLockClosed,
  RxPerson,
  RxPlay,
  RxReader,
  RxScissors,
} from "react-icons/rx";
import { PageHeader } from "@/components/layout/page-header";
import { Stat } from "@/components/shared/stat";
import { useAppData } from "@/lib/store";
import { ageFromDob, cn, formatDate, formatTime, isSameDay } from "@/lib/utils";
import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  EmptyState,
  Progress,
  useToast,
} from "@/components/ui";

type PlanStatus = "Draft" | "Under Review" | "Approved" | "Ready" | "In theatre";

const PLAN_STATUS_CONFIG: Record<PlanStatus, { badge: "neutral" | "warning" | "teal" | "success"; desc: string }> = {
  Draft: { badge: "neutral", desc: "Initial clinical schedule draft" },
  "Under Review": { badge: "warning", desc: "Consultant & Anesthesia review" },
  Approved: { badge: "teal", desc: "Surgical approach & theatre cleared" },
  Ready: { badge: "success", desc: "Pre-op checklist & site verification cleared" },
  "In theatre": { badge: "teal", desc: "Operation under way" },
};

// What the case's own state says: running, cleared by the pre-op checklist, or still being checked
const statusOf = (c: SurgicalCase): PlanStatus => (c.status === "in_progress" ? "In theatre" : c.checklist.every((x) => x.completed) ? "Ready" : "Under Review");
// The approach, from the procedure's own name
const approachOf = (procedure: string) =>
  /laparoscop/i.test(procedure) ? "Laparoscopic" : /arthroscop/i.test(procedure) ? "Arthroscopic" : /knee replacement|arthroplasty/i.test(procedure) ? "Open, medial parapatellar" : /hip/i.test(procedure) ? "Open, posterior or lateral" : "Open";

export default function PlanningPage() {
  const router = useRouter();
  const { toast } = useToast();
  const {
    cases,
    patientById,
    toggleChecklistItem,
    startSession,
    rooms,
  } = useAppData();

  const openCases = cases
    .filter((item) => item.status !== "completed" && item.status !== "cancelled")
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());

  const [selectedId, setSelectedId] = useState(openCases[0]?.id ?? "");
  const { guard, dialog } = useOverride();
  const selected = cases.find((item) => item.id === selectedId) ?? openCases[0];
  const patient = selected ? patientById(selected.patientId) : undefined;

  // a status set by hand on this screen, otherwise the case's own state
  const [planStatuses, setPlanStatuses] = useState<Record<string, PlanStatus>>({});
  const planStatus = (c: SurgicalCase) => planStatuses[c.id] ?? statusOf(c);
  const currentPlanStatus: PlanStatus = selected ? planStatus(selected) : "Draft";

  // Planning Overview KPIs
  const plannedCount = cases.length;
  const underReviewCount = openCases.filter((c) => ["Under Review", "Draft"].includes(planStatus(c))).length;
  const readyCount = cases.filter((c) => c.status === "scheduled" && c.checklist.every((chk) => chk.completed)).length;
  const incompleteChecklistCount = cases.filter((c) => c.checklist.some((chk) => chk.required && !chk.completed)).length;

  if (!selected) {
    return (
      <div className="space-y-6 max-w-[1600px] mx-auto">
        <PageHeader title="Surgical planning" description="Checklist status for each case on the list." />
        <div className="rounded-xl bg-surface border border-line p-8 text-center">
          <EmptyState
            icon={<RxCalendar className="h-6 w-6" />}
            title="No cases to plan"
            description="Book a surgical procedure to commence pre-operative planning."
            action={<ButtonLink href="/surgical-cases/new" size="md" className="rounded-xl font-semibold">Schedule Case</ButtonLink>}
          />
        </div>
      </div>
    );
  }

  const completed = selected.checklist.filter((check) => check.completed).length;
  const percent = Math.round((completed / selected.checklist.length) * 100);

  const handleSetPlanStatus = (next: PlanStatus) => {
    setPlanStatuses((prev) => ({ ...prev, [selected.id]: next }));
    toast({
      title: `Plan Status: ${next}`,
      description: `${selected.procedure} is now marked as ${next}.`,
      tone: "success",
    });
  };

  const handleStartSession = async () => {
    const ok = await guard((reason) => startSession(selected.id, reason ? { reason } : undefined), "This case is blocked", "Start anyway");
    if (!ok) return;
    toast({
      title: "Operating Session Initiated",
      description: `${selected.procedure} live in ${selected.orRoom}.`,
      tone: "success",
    });
    router.push(`/theatre/${selected.id}/display`);
  };

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto">
      {dialog}
      <PageHeader
        eyebrow="Pre-operative"
        title="Surgical planning"
        description="Checklist status, team and equipment for each case on the list. A case is ready when every item is cleared."
        actions={
          <div className="flex items-center gap-3">
            <ButtonLink href="/surgical-cases" variant="secondary" size="md" className="rounded-xl">
              All Cases
            </ButtonLink>
            <ButtonLink href="/surgical-cases/new" size="md" variant="primary" className="rounded-xl font-semibold">
              <RxCalendar className="mr-1.5 h-4 w-4" /> Book Case
            </ButtonLink>
          </div>
        }
      />

      {/* Planning Overview KPI Header Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat
          label="Total Planned"
          value={plannedCount}
          hint="Across 5 theatre suites"
          icon={<RxCalendar className="h-4 w-4" />}
          tone="navy"
        />
        <Stat
          label="Awaiting Approval"
          value={underReviewCount}
          hint="Surgeon review needed"
          icon={<RxClock className="h-4 w-4" />}
          tone="warning"
        />
        <Stat
          label="Ready for Induction"
          value={readyCount}
          hint="Checklist & site verified"
          icon={<RxCheckCircled className="h-4 w-4" />}
          tone="success"
        />
        <Stat
          label="Pending Checklists"
          value={incompleteChecklistCount}
          hint="Pre-op safety gates"
          icon={<RxExclamationTriangle className="h-4 w-4" />}
          tone="danger"
        />
      </div>

      {/* Case Selector Carousel */}
      <div>
        <p className="text-xs font-medium text-ink-2 mb-3">Select Active Case</p>
        <div className="flex gap-3 overflow-x-auto pb-1">
          {openCases.map((item) => {
            const isSelected = selected.id === item.id;
            const status = planStatus(item);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={cn(
                  "min-w-64 shrink-0 rounded-xl p-5 text-left transition-all active:scale-[0.98]",
                  isSelected
                    ? "bg-surface border-2 border-accent shadow-xl text-ink"
                    : "bg-surface border border-line hover:border-line-strong text-ink-2",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-accent">{item.id}</span>
                  <Badge variant={PLAN_STATUS_CONFIG[status]?.badge ?? "neutral"}>{status}</Badge>
                </div>
                <p className="mt-2.5 truncate text-sm font-semibold text-ink font-sans">{item.procedure}</p>
                <p className="mt-1 font-mono text-[11px] text-ink-3 tabular-nums">
                  {item.orRoom} · {formatTime(item.scheduledAt)}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Planning Split Layout */}
      <div className="grid grid-cols-1 gap-7 xl:grid-cols-[1.6fr_1fr] items-start">
        <div className="space-y-6">
          {/* Patient Context Panel */}
          {patient && (
            <div className="rounded-xl bg-surface border border-line p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-line">
                <div>
                  <p className="text-xs font-medium text-ink-2">Patient Context</p>
                  <h3 className="font-display text-xl text-ink mt-0.5">{patient.name}</h3>
                  <p className="font-mono text-[11px] text-ink-2 tabular-nums mt-0.5">
                    {patient.id} · {ageFromDob(patient.dob)}y {patient.gender[0]} · Blood {patient.bloodGroup}
                  </p>
                </div>
                <ButtonLink href={`/patients/${patient.id}`} variant="secondary" size="sm" className="rounded-xl">
                  Profile
                </ButtonLink>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="rounded-xl bg-inset border border-line p-4 space-y-1">
                  <span className="text-xs font-medium text-ink-2 block">Medical History</span>
                  <p className="text-ink leading-relaxed font-sans">{patient.medicalHistory}</p>
                </div>
                <div className="rounded-xl bg-inset border border-line p-4 space-y-1">
                  <span className="text-xs font-medium text-ink-2 block">Allergies</span>
                  {patient.allergies.length > 0 ? (
                    <ul className="space-y-1">
                      {patient.allergies.map((a) => (
                        <li key={a.id} className="text-critical font-medium flex items-center gap-1.5 font-sans">
                          <span>⚠ {a.allergen}</span>
                          <span className="font-mono text-[11px] text-ink-2">({a.severity} — {a.reaction})</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-ok text-xs font-medium  ">No drug allergies recorded.</p>
                  )}
                </div>
              </div>

              {selected.notes && (
                <div className="rounded-xl bg-inset border border-line p-4 text-xs">
                  <span className="text-xs font-medium text-ink-2 block">Pre-Operative Surgeon Notes</span>
                  <p className="text-ink mt-1 font-sans">{selected.notes}</p>
                </div>
              )}
            </div>
          )}

          {/* Procedure Plan & Resource Specifications */}
          <div className="rounded-xl bg-surface border border-line p-6 space-y-4">
            <div>
              <p className="text-xs font-medium text-ink-2">Specifications</p>
              <h3 className="font-display text-xl text-ink mt-0.5">Procedure & Resource Allocation</h3>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-4 rounded-xl bg-inset border border-line">
                <span className="font-mono text-[11px] text-ink-3 block">Surgical Approach</span>
                <span className="font-semibold text-ink mt-0.5 block truncate font-sans">{approachOf(selected.procedure)}</span>
              </div>
              <div className="p-4 rounded-xl bg-inset border border-line">
                <span className="font-mono text-[11px] text-ink-3 block">Expected Duration</span>
                <span className="font-mono font-semibold text-ink mt-0.5 block tabular-nums">{selected.estimatedDurationMinutes} Minutes</span>
              </div>
              <div className="p-4 rounded-xl bg-inset border border-line">
                <span className="font-mono text-[11px] text-ink-3 block">Anesthesia Protocol</span>
                <span className="font-semibold text-ink mt-0.5 block truncate font-sans">{selected.anesthesiaType}</span>
              </div>
              <div className="p-4 rounded-xl bg-inset border border-line">
                <span className="font-mono text-[11px] text-ink-3 block">Operating Room</span>
                <span className="font-mono font-semibold text-accent mt-0.5 block">{selected.orRoom}</span>
              </div>
            </div>

            <div className="pt-2">
              <span className="text-xs font-medium text-ink-2 mb-3 block">
                Required Equipment & Implants
              </span>
              <div className="flex flex-wrap gap-2">
                {selected.plannedInstruments.map((item, idx) => (
                  <span key={idx} className="rounded-full bg-inset border border-line px-4 py-1 text-xs text-ink font-sans">
                    {item}
                  </span>
                ))}
                {selected.plannedImplants.map((item, idx) => (
                  <span key={`imp-${idx}`} className="rounded-full bg-accent/15 border border-accent/30 px-4 py-1 text-xs text-accent-ink font-medium font-sans">
                    Prosthetic: {item}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Pre-Operative WHO Checklist */}
          <div className="rounded-xl bg-surface border border-line p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-ink-2">WHO Safety Gate</p>
                <h3 className="font-display text-xl text-ink mt-0.5">
                  Pre-Operative Checklist ({completed} of {selected.checklist.length})
                </h3>
              </div>
              <Badge variant={percent === 100 ? "success" : "warning"} dot>
                {percent === 100 ? "100% Cleared" : `${percent}% Verified`}
              </Badge>
            </div>

            <Progress value={percent} tone={percent === 100 ? "teal" : "warning"} className="h-2" />

            <div className="divide-y divide-line">
              {selected.checklist.map((item) => (
                <label
                  key={item.id}
                  className="flex cursor-pointer items-start gap-3.5 py-3.5 transition-colors hover:bg-elevated rounded-xl px-2"
                >
                  <input
                    type="checkbox"
                    checked={item.completed}
                    onChange={() => toggleChecklistItem(selected.id, item.id)}
                    className="mt-0.5 h-4 w-4 rounded-md border-line bg-inset accent-accent"
                  />
                  <div className="min-w-0 flex-1">
                    <span className={`text-xs ${item.completed ? "line-through text-ink-3 font-normal" : "text-ink font-medium font-sans"}`}>
                      {item.label}
                    </span>
                    {item.required && !item.completed && (
                      <span className="ml-2 text-xs font-medium text-warn">
                        Mandatory
                      </span>
                    )}
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar Column: Approval & Staff */}
        <div className="space-y-6">
          {/* Plan Status Card */}
          <div className="rounded-xl bg-surface border border-line p-6 space-y-4">
            <div>
              <p className="text-xs font-medium text-ink-2">Approval Gate</p>
              <h3 className="font-display text-xl text-ink mt-0.5">Workflow Clearance</h3>
            </div>

            <div className="p-4 rounded-xl bg-inset border border-line space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs text-ink-2  ">Current Status:</span>
                <Badge variant={PLAN_STATUS_CONFIG[currentPlanStatus]?.badge ?? "neutral"} dot>
                  {currentPlanStatus}
                </Badge>
              </div>
              <p className="text-xs text-ink-3 mt-1 font-sans">
                {PLAN_STATUS_CONFIG[currentPlanStatus]?.desc}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              {(["Draft", "Under Review", "Approved", "Ready"] as PlanStatus[]).map((st) => (
                <Button
                  key={st}
                  variant={currentPlanStatus === st ? "primary" : "secondary"}
                  size="sm"
                  className="rounded-xl text-xs font-mono font-semibold"
                  onClick={() => handleSetPlanStatus(st)}
                >
                  {st}
                </Button>
              ))}
            </div>

            {currentPlanStatus === "Ready" && (
              <div className="pt-2 border-t border-line">
                <Button
                  variant="primary"
                  size="md"
                  className="w-full justify-center rounded-xl font-semibold"
                  onClick={handleStartSession}
                >
                  <RxPlay className="mr-1.5" /> Start Theatre Session
                </Button>
              </div>
            )}
          </div>

          {/* Assigned Medical Team */}
          <div className="rounded-xl bg-surface border border-line p-6 space-y-4">
            <div>
              <p className="text-xs font-medium text-ink-2">Team</p>
              <h3 className="font-display text-xl text-ink mt-0.5">Assigned Surgical Staff</h3>
            </div>

            <div className="divide-y divide-line">
              {selected.team.map((m) => (
                <div key={m.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={m.name} size="sm" />
                    <div className="min-w-0">
                      <p className="font-semibold text-ink truncate font-sans">{m.name}</p>
                      <p className="text-xs text-ink-2  ">{m.role}</p>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-ok shrink-0">Confirmed</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
