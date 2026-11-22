"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import {
  RxActivityLog,
  RxArchive,
  RxCalendar,
  RxCheck,
  RxChevronRight,
  RxClipboard,
  RxClock,
  RxDesktop,
  RxDotFilled,
  RxExclamationTriangle,
  RxPencil1,
  RxPerson,
  RxPlay,
  RxReader,
  RxScissors,
  RxTrash,
} from "react-icons/rx";
import { PageHeader } from "@/components/layout/page-header";
import {
  CaseStatusBadge,
  DocStatusBadge,
  EventStatusBadge,
} from "@/components/shared/status";
import { useAppData } from "@/lib/store";
import {
  ageFromDob,
  formatDate,
  formatDateTime,
  formatTime,
} from "@/lib/utils";
import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Card,
  CardContent,
  CardHeader,
  Dialog,
  EmptyState,
  Field,
  Input,
  Progress,
  Select,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useToast,
} from "@/components/ui";
import { EVENT_CATEGORY_LABELS, type CaseStatus } from "@/types";

export default function CaseDetailPage() {
  const params = useParams<{ caseId: string }>();
  const caseId = params.caseId;
  const router = useRouter();
  const { toast } = useToast();
  const {
    caseById,
    patientById,
    eventsForCase,
    noteForCase,
    toggleChecklistItem,
    updateCase,
    startSession,
  } = useAppData();

  const surgicalCase = caseById(caseId);
  const patient = surgicalCase ? patientById(surgicalCase.patientId) : undefined;
  const caseEvents = surgicalCase ? eventsForCase(surgicalCase.id) : [];
  const note = surgicalCase ? noteForCase(surgicalCase.id) : undefined;

  const [editOpen, setEditOpen] = useState(false);
  const [editProcedure, setEditProcedure] = useState(surgicalCase?.procedure ?? "");
  const [editRoom, setEditRoom] = useState(surgicalCase?.orRoom ?? "OR-1");
  const [editSurgeon, setEditSurgeon] = useState(surgicalCase?.surgeon ?? "");
  const [editStatus, setEditStatus] = useState<CaseStatus>(surgicalCase?.status ?? "scheduled");

  if (!surgicalCase) {
    return (
      <div className="mx-auto mt-12 max-w-lg rounded-2xl bg-[#18191d] p-8 text-center border border-[#28292e]">
        <RxCalendar className="mx-auto h-8 w-8 text-[#8e8a83]" aria-hidden="true" />
        <h1 className="mt-3 font-newsreader italic text-xl text-[#e8e3da]">Case not found</h1>
        <p className="mt-1 text-sm text-[#8e8a83] font-sans">
          No demonstration case exists for ID <span className="text-[#0059bb] font-mono font-bold">{caseId}</span>.
        </p>
        <ButtonLink href="/surgical-cases" size="md" className="mt-5 rounded-xl font-bold">
          Back to Surgical Cases
        </ButtonLink>
      </div>
    );
  }

  const completedChecks = surgicalCase.checklist.filter((check) => check.completed).length;
  const checklistPercent = Math.round(
    (completedChecks / surgicalCase.checklist.length) * 100,
  );
  const missingRequired = surgicalCase.checklist.filter(
    (check) => check.required && !check.completed,
  ).length;

  const noteComplete = note
    ? Math.round(
        (note.sections.filter((section) => section.content.trim().length > 0).length /
          note.sections.length) *
          100,
      )
    : 0;

  const handleStartSession = () => {
    startSession(surgicalCase.id);
    toast({
      title: "Operating Session Started",
      description: `${surgicalCase.procedure} active in ${surgicalCase.orRoom}. Ambient capture engaged.`,
      tone: "success",
    });
    router.push(`/operating-room/${surgicalCase.id}`);
  };

  const handleSaveEdit = () => {
    updateCase(surgicalCase.id, {
      procedure: editProcedure,
      orRoom: editRoom,
      surgeon: editSurgeon,
      status: editStatus,
    });
    setEditOpen(false);
    toast({ title: "Case Updated", description: "Case schedule and team updated." });
  };

  return (
    <div className="space-y-7 max-w-[1600px] mx-auto">
      {/* Back and quick navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          href="/surgical-cases"
          className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#8e8a83] hover:text-[#e8e3da] transition-colors"
        >
          <RxChevronRight className="rotate-180 h-3.5 w-3.5" /> Back to Case List
        </Link>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)} className="rounded-xl">
            <RxPencil1 className="mr-1.5 h-3.5 w-3.5" /> Edit Case
          </Button>
          <ButtonLink href="/planning" variant="secondary" size="sm" className="rounded-xl">
            <RxClipboard className="mr-1.5 h-3.5 w-3.5" /> Open Planning
          </ButtonLink>
          <ButtonLink href={`/operating-room/${surgicalCase.id}`} variant="primary" size="sm" className="rounded-xl font-bold">
            <RxDesktop className="mr-1.5 h-3.5 w-3.5" /> Live Console
          </ButtonLink>
          <ButtonLink href={`/documentation/${surgicalCase.id}`} variant="secondary" size="sm" className="rounded-xl">
            <RxReader className="mr-1.5 h-3.5 w-3.5" /> Operative Note
          </ButtonLink>
        </div>
      </div>

      {/* Case Overview Header - Ninix Editorial */}
      <div className="rounded-2xl bg-[#18191d] border border-[#28292e] border-l-4 border-l-[#006670] p-6 lg:p-7 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-xs font-bold text-[#0059bb] bg-[#0059bb]/10 border border-[#0059bb]/30 px-3 py-1 rounded-full">
                {surgicalCase.id}
              </span>
              <h1 className="text-3xl lg:text-4xl font-newsreader italic text-[#e8e3da] font-normal tracking-tight">{surgicalCase.procedure}</h1>
              <CaseStatusBadge status={surgicalCase.status} />
              <Badge variant="neutral">{surgicalCase.orRoom}</Badge>
            </div>
            <p className="mt-2 text-xs text-[#8e8a83] font-sans">
              Scheduled {formatDate(surgicalCase.scheduledAt)} at {formatTime(surgicalCase.scheduledAt)} · Est. {surgicalCase.estimatedDurationMinutes} mins · {surgicalCase.anesthesiaType}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {surgicalCase.status === "scheduled" && (
              <Button variant="primary" size="md" onClick={handleStartSession} className="rounded-xl font-bold shadow-md shadow-[#0059bb]/20">
                <RxPlay className="mr-1.5 h-4 w-4" /> Start Theatre Session
              </Button>
            )}
            {surgicalCase.status === "in_progress" && (
              <ButtonLink href={`/operating-room/${surgicalCase.id}`} variant="primary" size="md" className="rounded-xl font-bold shadow-md shadow-[#0059bb]/20">
                <RxDesktop className="mr-1.5 h-4 w-4" /> Live Theatre Console
              </ButtonLink>
            )}
          </div>
        </div>
      </div>

      {/* Patient banner */}
      {patient && (
        <div className="rounded-2xl bg-[#18191d] p-5 border border-[#28292e] flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-4">
            <Avatar name={patient.name} size="md" />
            <div>
              <Link href={`/patients/${patient.id}`} className="font-semibold text-sm text-[#e8e3da] hover:text-[#0059bb] transition-colors font-sans">
                {patient.name}
              </Link>
              <p className="font-mono text-[10px] text-[#8e8a83] mt-0.5">
                ID: {patient.id} · {ageFromDob(patient.dob)} yrs · {patient.gender} · Blood Group: <strong className="text-[#e8e3da]">{patient.bloodGroup}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {patient.allergies.length > 0 ? (
              <div className="flex items-center gap-1.5 rounded-full bg-[#f26a4b]/15 border border-[#f26a4b]/30 px-3 py-1 text-[#f26a4b] font-mono text-[10px] font-bold uppercase tracking-wider">
                <RxExclamationTriangle className="size-3.5" />
                <span>Allergies: {patient.allergies.map((a) => a.allergen).join(", ")}</span>
              </div>
            ) : (
              <span className="text-[#10b981] font-mono text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                <RxCheck /> No known allergies
              </span>
            )}
            <ButtonLink href={`/patients/${patient.id}`} variant="secondary" size="sm" className="h-8 text-xs rounded-xl">
              View Chart
            </ButtonLink>
          </div>
        </div>
      )}

      {/* Main Grid: Checklist & Plan vs Events & Docs */}
      <div className="grid gap-7 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          {/* WHO Pre-operative Checklist */}
          <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-newsreader italic text-xl text-[#e8e3da]">WHO Surgical Safety Checklist</h3>
                <p className="text-xs text-[#8e8a83] mt-0.5 font-sans">Sign-in verification: {completedChecks} of {surgicalCase.checklist.length} items checked ({checklistPercent}%).</p>
              </div>
              {missingRequired > 0 ? (
                <Badge variant="warning" dot>
                  {missingRequired} Required Incomplete
                </Badge>
              ) : (
                <Badge variant="success" dot>
                  Checklist Complete
                </Badge>
              )}
            </div>

            <Progress value={checklistPercent} className="h-2" tone={checklistPercent === 100 ? "teal" : "warning"} />

            <div className="divide-y divide-[#28292e]">
              {surgicalCase.checklist.map((item) => (
                <label
                  key={item.id}
                  className="flex cursor-pointer items-start gap-3 py-3.5 transition-colors hover:bg-[#202127] rounded-xl px-2"
                >
                  <input
                    type="checkbox"
                    checked={item.completed}
                    onChange={() => toggleChecklistItem(surgicalCase.id, item.id)}
                    className="mt-0.5 h-4 w-4 rounded-md border-[#28292e] bg-[#141519] accent-[#0059bb]"
                  />
                  <div className="min-w-0 flex-1">
                    <span className={`text-xs ${item.completed ? "line-through text-[#65625c] font-normal" : "text-[#e8e3da] font-medium font-sans"}`}>
                      {item.label}
                    </span>
                    {item.required && !item.completed && (
                      <span className="ml-2 font-mono text-[9px] font-bold uppercase tracking-wider text-[#f59e0b]">
                        Required for induction
                      </span>
                    )}
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Surgical Plan */}
          <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e]">
            <h3 className="font-newsreader italic text-xl text-[#e8e3da] mb-1">Surgical Plan & Resources</h3>
            <p className="text-xs text-[#8e8a83] mb-4 font-sans">Standard instrumentation, prosthetics, and perioperative drugs.</p>

            <Tabs defaultValue="equipment">
              <TabsList>
                <TabsTrigger value="equipment">Instruments ({surgicalCase.plannedInstruments.length})</TabsTrigger>
                <TabsTrigger value="medicines">Medications ({surgicalCase.plannedMedicines.length})</TabsTrigger>
                <TabsTrigger value="implants">Implants ({surgicalCase.plannedImplants.length})</TabsTrigger>
                <TabsTrigger value="team">Team ({surgicalCase.team.length})</TabsTrigger>
              </TabsList>

              <TabsContent value="equipment" className="pt-4">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  {surgicalCase.plannedInstruments.map((inst, i) => (
                    <div key={i} className="flex items-center gap-2.5 p-3 rounded-xl bg-[#141519] border border-[#28292e]">
                      <RxScissors className="text-[#0059bb] h-4 w-4" />
                      <span className="text-[#e8e3da] font-sans truncate">{inst}</span>
                    </div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="medicines" className="pt-4">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  {surgicalCase.plannedMedicines.map((med, i) => (
                    <div key={i} className="flex items-center gap-2.5 p-3 rounded-xl bg-[#141519] border border-[#28292e]">
                      <RxDotFilled className="text-[#f59e0b] h-4 w-4" />
                      <span className="text-[#e8e3da] font-sans truncate">{med}</span>
                    </div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="implants" className="pt-4">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  {surgicalCase.plannedImplants.map((imp, i) => (
                    <div key={i} className="flex items-center gap-2.5 p-3 rounded-xl bg-[#141519] border border-[#28292e]">
                      <RxArchive className="text-[#10b981] h-4 w-4" />
                      <span className="text-[#e8e3da] font-sans truncate">{imp}</span>
                    </div>
                  ))}
                  {surgicalCase.plannedImplants.length === 0 && (
                    <p className="col-span-2 text-[#8e8a83] py-4 text-center text-xs font-sans">No permanent implants planned for this procedure.</p>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="team" className="pt-4">
                <div className="space-y-2">
                  {surgicalCase.team.map((m) => (
                    <div key={m.id} className="flex items-center justify-between p-3.5 rounded-xl bg-[#141519] border border-[#28292e] text-xs">
                      <div className="flex items-center gap-3">
                        <Avatar name={m.name} size="sm" />
                        <span className="font-semibold text-[#e8e3da] font-sans">{m.name}</span>
                      </div>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#006670]">{m.role}</span>
                    </div>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* Sidebar Column: Events & Documentation */}
        <div className="space-y-6">
          {/* Documentation Status */}
          <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-newsreader italic text-xl text-[#e8e3da]">Operative Note Status</h3>
                <p className="text-xs text-[#8e8a83] font-sans">Drafting and clinician sign-off progress</p>
              </div>
              {note ? <DocStatusBadge status={note.status} /> : <Badge variant="neutral">Not Started</Badge>}
            </div>

            {note ? (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex justify-between font-mono text-[10px] text-[#8e8a83]">
                    <span>SECTIONS COMPLETED</span>
                    <span className="tabular-nums text-[#e8e3da] font-bold">{noteComplete}%</span>
                  </div>
                  <Progress value={noteComplete} className="h-2" />
                </div>
                <p className="text-[11px] text-[#8e8a83] font-sans">
                  Author: <strong className="text-[#e8e3da]">{note.author}</strong> · Last edited {formatDateTime(note.updatedAt)}
                </p>
                <ButtonLink href={`/documentation/${surgicalCase.id}`} variant="primary" size="md" className="w-full rounded-xl font-bold">
                  <RxReader className="mr-1.5" /> Open Operative Note Editor
                </ButtonLink>
              </div>
            ) : (
              <EmptyState
                icon={<RxReader className="h-6 w-6" />}
                title="Operative Note Pending"
                description="A draft note will populate automatically as surgical events are confirmed."
                action={
                  <ButtonLink href={`/documentation/${surgicalCase.id}`} size="sm" variant="secondary" className="rounded-xl">
                    Initialize Operative Note
                  </ButtonLink>
                }
              />
            )}
          </div>

          {/* Event History */}
          <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e]">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-newsreader italic text-xl text-[#e8e3da]">Detected Surgical Events</h3>
                <p className="text-xs text-[#8e8a83] font-sans">{caseEvents.length} events logged by ambient audio & visual sensing</p>
              </div>
              <Link href="/event-timeline" className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0059bb] hover:underline">
                Full audit
              </Link>
            </div>

            <div className="max-h-80 overflow-y-auto space-y-2.5">
              {caseEvents.map((evt) => (
                <div
                  key={evt.id}
                  className="p-3.5 rounded-xl bg-[#141519] border border-[#28292e] text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#e8e3da] truncate font-sans">{evt.description}</span>
                    <EventStatusBadge status={evt.status} />
                  </div>
                  <div className="flex items-center justify-between font-mono text-[10px] text-[#8e8a83]">
                    <span>{formatTime(evt.timestamp)}</span>
                    <span className="text-[#006670] font-bold uppercase">{EVENT_CATEGORY_LABELS[evt.category]}</span>
                  </div>
                </div>
              ))}
              {caseEvents.length === 0 && (
                <p className="text-center text-xs text-[#8e8a83] py-8 font-sans">
                  No intraoperative events recorded yet. Start theatre session to stream ambient intelligence.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Case Modal */}
      <Dialog
        open={editOpen}
        onOpenChange={setEditOpen}
        title={`Edit Case ${surgicalCase.id}`}
        description="Modify theatre room, assigned surgeon, or case status."
        size="md"
        footer={
          <div className="flex gap-2.5">
            <Button variant="secondary" size="sm" onClick={() => setEditOpen(false)} className="rounded-xl">
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSaveEdit} className="rounded-xl font-bold">
              Save Changes
            </Button>
          </div>
        }
      >
        <div className="space-y-4 py-1">
          <Field label="Procedure Name">
            <Input value={editProcedure} onChange={(e) => setEditProcedure(e.target.value)} />
          </Field>
          <Field label="Operating Room">
            <Select value={editRoom} onChange={(e) => setEditRoom(e.target.value)}>
              <option value="OR-1">OR-1 (Laminar Flow / Ortho)</option>
              <option value="OR-2">OR-2 (General & Laparoscopic)</option>
              <option value="OR-3">OR-3 (Hybrid Vascular Suite)</option>
              <option value="OR-4">OR-4 (Emergency & Trauma)</option>
              <option value="OR-5">OR-5 (Day Surgery)</option>
            </Select>
          </Field>
          <Field label="Lead Surgeon">
            <Input value={editSurgeon} onChange={(e) => setEditSurgeon(e.target.value)} />
          </Field>
          <Field label="Case Status">
            <Select value={editStatus} onChange={(e) => setEditStatus(e.target.value as CaseStatus)}>
              <option value="scheduled">Scheduled</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          </Field>
        </div>
      </Dialog>
    </div>
  );
}
