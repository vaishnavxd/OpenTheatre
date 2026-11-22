"use client";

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
import { DEMO_NOW } from "@/lib/mock-data";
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

type PlanStatus = "Draft" | "Under Review" | "Approved" | "Ready";

const PLAN_STATUS_CONFIG: Record<PlanStatus, { badge: "neutral" | "warning" | "teal" | "success"; desc: string }> = {
  Draft: { badge: "neutral", desc: "Initial clinical schedule draft" },
  "Under Review": { badge: "warning", desc: "Consultant & Anesthesia review" },
  Approved: { badge: "teal", desc: "Surgical approach & theatre cleared" },
  Ready: { badge: "success", desc: "Pre-op checklist & site verification cleared" },
};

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
  const selected = cases.find((item) => item.id === selectedId) ?? openCases[0];
  const patient = selected ? patientById(selected.patientId) : undefined;

  // Local simulated plan approval status per case
  const [planStatuses, setPlanStatuses] = useState<Record<string, PlanStatus>>({
    "CASE-2026-0891": "Ready",
    "CASE-2026-0892": "Approved",
    "CASE-2026-0893": "Under Review",
    "CASE-2026-0894": "Draft",
  });

  const currentPlanStatus: PlanStatus =
    selected ? (planStatuses[selected.id] ?? (selected.checklist.every((c) => c.completed) ? "Ready" : "Under Review")) : "Draft";

  // Planning Overview KPIs
  const plannedCount = cases.length;
  const underReviewCount = Object.values(planStatuses).filter((s) => s === "Under Review" || s === "Draft").length;
  const readyCount = cases.filter((c) => c.checklist.every((chk) => chk.completed)).length;
  const incompleteChecklistCount = cases.filter((c) => c.checklist.some((chk) => chk.required && !chk.completed)).length;

  if (!selected) {
    return (
      <div className="space-y-6 max-w-[1600px] mx-auto">
        <PageHeader title="Surgical Planning" description="Pre-operative readiness across theatre list." />
        <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-8 text-center">
          <EmptyState
            icon={<RxCalendar className="h-6 w-6" />}
            title="No cases to plan"
            description="Book a surgical procedure to commence pre-operative planning."
            action={<ButtonLink href="/surgical-cases/new" size="md" className="rounded-xl font-bold">Schedule Case</ButtonLink>}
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

  const handleStartSession = () => {
    startSession(selected.id);
    toast({
      title: "Operating Session Initiated",
      description: `${selected.procedure} live in ${selected.orRoom}.`,
      tone: "success",
    });
    router.push(`/operating-room/${selected.id}`);
  };

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto">
      <PageHeader
        eyebrow="Clinical Planning Suite"
        title="Surgical Planning"
        description="Pre-operative checklist clearance, team resource allocation, and surgical plan approval."
        actions={
          <div className="flex items-center gap-3">
            <ButtonLink href="/surgical-cases" variant="secondary" size="md" className="rounded-xl">
              All Cases
            </ButtonLink>
            <ButtonLink href="/surgical-cases/new" size="md" variant="primary" className="rounded-xl font-bold shadow-md shadow-[#0059bb]/20">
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
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83] mb-3">Select Active Case</p>
        <div className="flex gap-3 overflow-x-auto pb-1">
          {openCases.map((item) => {
            const isSelected = selected.id === item.id;
            const status = planStatuses[item.id] ?? "Under Review";
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={cn(
                  "min-w-64 shrink-0 rounded-2xl p-5 text-left transition-all active:scale-[0.98]",
                  isSelected
                    ? "bg-[#18191d] border-2 border-[#0059bb] shadow-xl text-[#e8e3da]"
                    : "bg-[#18191d] border border-[#28292e] hover:border-[#383a42] text-[#8e8a83]",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#0059bb]">{item.id}</span>
                  <Badge variant={PLAN_STATUS_CONFIG[status]?.badge ?? "neutral"}>{status}</Badge>
                </div>
                <p className="mt-2.5 truncate text-sm font-semibold text-[#e8e3da] font-sans">{item.procedure}</p>
                <p className="mt-1 font-mono text-[10px] text-[#65625c] tabular-nums">
                  {item.orRoom} · {formatTime(item.scheduledAt)}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Planning Split Layout */}
      <div className="grid gap-7 xl:grid-cols-[1.6fr_1fr] items-start">
        <div className="space-y-6">
          {/* Patient Context Panel */}
          {patient && (
            <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#28292e]">
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">Patient Context</p>
                  <h3 className="font-newsreader italic text-xl text-[#e8e3da] mt-0.5">{patient.name}</h3>
                  <p className="font-mono text-[10px] text-[#8e8a83] tabular-nums mt-0.5">
                    {patient.id} · {ageFromDob(patient.dob)}y {patient.gender[0]} · Blood {patient.bloodGroup}
                  </p>
                </div>
                <ButtonLink href={`/patients/${patient.id}`} variant="secondary" size="sm" className="rounded-xl">
                  Profile
                </ButtonLink>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="rounded-xl bg-[#141519] border border-[#28292e] p-4 space-y-1">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8e8a83] block">Medical History</span>
                  <p className="text-[#e8e3da] leading-relaxed font-sans">{patient.medicalHistory}</p>
                </div>
                <div className="rounded-xl bg-[#141519] border border-[#28292e] p-4 space-y-1">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8e8a83] block">Allergies</span>
                  {patient.allergies.length > 0 ? (
                    <ul className="space-y-1">
                      {patient.allergies.map((a) => (
                        <li key={a.id} className="text-[#f26a4b] font-medium flex items-center gap-1.5 font-sans">
                          <span>⚠ {a.allergen}</span>
                          <span className="font-mono text-[10px] text-[#8e8a83]">({a.severity} — {a.reaction})</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[#10b981] font-mono text-[10px] font-bold uppercase tracking-wider">No drug allergies recorded.</p>
                  )}
                </div>
              </div>

              {selected.notes && (
                <div className="rounded-xl bg-[#141519] border border-[#28292e] p-4 text-xs">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8e8a83] block">Pre-Operative Surgeon Notes</span>
                  <p className="text-[#e8e3da] mt-1 font-sans">{selected.notes}</p>
                </div>
              )}
            </div>
          )}

          {/* Procedure Plan & Resource Specifications */}
          <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 space-y-4">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">Specifications</p>
              <h3 className="font-newsreader italic text-xl text-[#e8e3da] mt-0.5">Procedure & Resource Allocation</h3>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-4 rounded-xl bg-[#141519] border border-[#28292e]">
                <span className="font-mono text-[10px] uppercase text-[#65625c] block">Surgical Approach</span>
                <span className="font-semibold text-[#e8e3da] mt-0.5 block truncate font-sans">Standard Open / Fluoro</span>
              </div>
              <div className="p-4 rounded-xl bg-[#141519] border border-[#28292e]">
                <span className="font-mono text-[10px] uppercase text-[#65625c] block">Expected Duration</span>
                <span className="font-mono font-bold text-[#e8e3da] mt-0.5 block tabular-nums">{selected.estimatedDurationMinutes} Minutes</span>
              </div>
              <div className="p-4 rounded-xl bg-[#141519] border border-[#28292e]">
                <span className="font-mono text-[10px] uppercase text-[#65625c] block">Anesthesia Protocol</span>
                <span className="font-semibold text-[#e8e3da] mt-0.5 block truncate font-sans">{selected.anesthesiaType}</span>
              </div>
              <div className="p-4 rounded-xl bg-[#141519] border border-[#28292e]">
                <span className="font-mono text-[10px] uppercase text-[#65625c] block">Operating Room</span>
                <span className="font-mono font-bold text-[#006670] mt-0.5 block">{selected.orRoom}</span>
              </div>
            </div>

            <div className="pt-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8e8a83] mb-3 block">
                Required Equipment & Implants
              </span>
              <div className="flex flex-wrap gap-2">
                {selected.plannedInstruments.map((item, idx) => (
                  <span key={idx} className="rounded-full bg-[#141519] border border-[#28292e] px-4 py-1 text-xs text-[#e8e3da] font-sans">
                    {item}
                  </span>
                ))}
                {selected.plannedImplants.map((item, idx) => (
                  <span key={`imp-${idx}`} className="rounded-full bg-[#006670]/15 border border-[#006670]/30 px-4 py-1 text-xs text-[#2dd4bf] font-medium font-sans">
                    Prosthetic: {item}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Pre-Operative WHO Checklist */}
          <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">WHO Safety Gate</p>
                <h3 className="font-newsreader italic text-xl text-[#e8e3da] mt-0.5">
                  Pre-Operative Checklist ({completed} of {selected.checklist.length})
                </h3>
              </div>
              <Badge variant={percent === 100 ? "success" : "warning"} dot>
                {percent === 100 ? "100% Cleared" : `${percent}% Verified`}
              </Badge>
            </div>

            <Progress value={percent} tone={percent === 100 ? "teal" : "warning"} className="h-2" />

            <div className="divide-y divide-[#28292e]">
              {selected.checklist.map((item) => (
                <label
                  key={item.id}
                  className="flex cursor-pointer items-start gap-3.5 py-3.5 transition-colors hover:bg-[#202127] rounded-xl px-2"
                >
                  <input
                    type="checkbox"
                    checked={item.completed}
                    onChange={() => toggleChecklistItem(selected.id, item.id)}
                    className="mt-0.5 h-4 w-4 rounded-md border-[#28292e] bg-[#141519] accent-[#0059bb]"
                  />
                  <div className="min-w-0 flex-1">
                    <span className={`text-xs ${item.completed ? "line-through text-[#65625c] font-normal" : "text-[#e8e3da] font-medium font-sans"}`}>
                      {item.label}
                    </span>
                    {item.required && !item.completed && (
                      <span className="ml-2 font-mono text-[9px] font-bold uppercase tracking-wider text-[#f59e0b]">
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
          <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 space-y-4">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">Approval Gate</p>
              <h3 className="font-newsreader italic text-xl text-[#e8e3da] mt-0.5">Workflow Clearance</h3>
            </div>

            <div className="p-4 rounded-xl bg-[#141519] border border-[#28292e] space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-[#8e8a83] uppercase tracking-wider">Current Status:</span>
                <Badge variant={PLAN_STATUS_CONFIG[currentPlanStatus]?.badge ?? "neutral"} dot>
                  {currentPlanStatus}
                </Badge>
              </div>
              <p className="text-xs text-[#65625c] mt-1 font-sans">
                {PLAN_STATUS_CONFIG[currentPlanStatus]?.desc}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              {(["Draft", "Under Review", "Approved", "Ready"] as PlanStatus[]).map((st) => (
                <Button
                  key={st}
                  variant={currentPlanStatus === st ? "primary" : "secondary"}
                  size="sm"
                  className="rounded-xl text-xs font-mono font-bold"
                  onClick={() => handleSetPlanStatus(st)}
                >
                  {st}
                </Button>
              ))}
            </div>

            {currentPlanStatus === "Ready" && (
              <div className="pt-2 border-t border-[#28292e]">
                <Button
                  variant="primary"
                  size="md"
                  className="w-full justify-center rounded-xl font-bold shadow-md shadow-[#0059bb]/20"
                  onClick={handleStartSession}
                >
                  <RxPlay className="mr-1.5" /> Start Theatre Session
                </Button>
              </div>
            )}
          </div>

          {/* Assigned Medical Team */}
          <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 space-y-4">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">Team</p>
              <h3 className="font-newsreader italic text-xl text-[#e8e3da] mt-0.5">Assigned Surgical Staff</h3>
            </div>

            <div className="divide-y divide-[#28292e]">
              {selected.team.map((m) => (
                <div key={m.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={m.name} size="sm" />
                    <div className="min-w-0">
                      <p className="font-semibold text-[#e8e3da] truncate font-sans">{m.name}</p>
                      <p className="font-mono text-[10px] text-[#8e8a83] uppercase tracking-wider">{m.role}</p>
                    </div>
                  </div>
                  <span className="font-mono text-[10px] font-bold text-[#10b981] uppercase tracking-wider shrink-0">Confirmed</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
