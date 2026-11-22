"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import {
  RxCheck,
  RxCheckCircled,
  RxChevronLeft,
  RxChevronRight,
  RxClock,
  RxCross2,
  RxCrossCircled,
  RxDownload,
  RxExclamationTriangle,
  RxEyeOpen,
  RxLockClosed,
  RxPaperPlane,
  RxPencil1,
  RxReader,
} from "react-icons/rx";
import { PageHeader } from "@/components/layout/page-header";
import { DocStatusBadge } from "@/components/shared/status";
import { useAppData } from "@/lib/store";
import { cn, formatDate, formatDateTime, formatTime, nowIso } from "@/lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  Dialog,
  EmptyState,
  Field,
  Input,
  Progress,
  Textarea,
  useToast,
} from "@/components/ui";

const REQUIRED_SECTIONS = [
  { id: "sec-1", title: "1. Patient Details", description: "Identity, demographics, hospital record number" },
  { id: "sec-2", title: "2. Procedure Details", description: "Operative title, ICD/OPCS coding, anatomical site" },
  { id: "sec-3", title: "3. Pre-Operative Diagnosis", description: "Indication for surgical intervention" },
  { id: "sec-4", title: "4. Post-Operative Diagnosis", description: "Pathological diagnosis established intraoperatively" },
  { id: "sec-5", title: "5. Surgical Team", description: "Lead consultant, assistants, scrub & circulating nurses" },
  { id: "sec-6", title: "6. Anesthesia Details", description: "Method, agents administered, airway management" },
  { id: "sec-7", title: "7. Procedure Description", description: "Step-by-step surgical technique & milestones" },
  { id: "sec-8", title: "8. Intraoperative Findings", description: "Tissue condition, implant placement, visual findings" },
  { id: "sec-9", title: "9. Complications", description: "Adverse events, unintended tissue trauma, or 'Nil'" },
  { id: "sec-10", title: "10. Estimated Blood Loss", description: "Quantified suction volume, sponge weights & transfusion" },
  { id: "sec-11", title: "11. Post-Operative Plan", description: "Recovery monitoring, analgesia, DVT prophylaxis, follow-up" },
];

export default function DocumentationEditorPage() {
  const params = useParams<{ caseId: string }>();
  const caseId = params.caseId;
  const { toast } = useToast();
  const {
    caseById,
    patientById,
    noteForCase,
    ensureNote,
    updateNoteSection,
    setNoteStatus,
    eventsForCase,
  } = useAppData();

  const surgicalCase = caseById(caseId);
  const patient = surgicalCase ? patientById(surgicalCase.patientId) : undefined;
  const note = surgicalCase ? noteForCase(surgicalCase.id) : undefined;
  const pendingEvents = surgicalCase
    ? eventsForCase(surgicalCase.id).filter((e) => e.status === "pending")
    : [];

  const [selectedSectionId, setSelectedSectionId] = useState<string>("sec-1");
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [savedAt, setSavedAt] = useState<string | null>(null);

  // Dialog states
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false);
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  if (!surgicalCase) {
    return (
      <div className="mx-auto mt-12 max-w-lg rounded-2xl bg-[#18191d] border border-[#28292e] p-8 text-center">
        <RxReader className="mx-auto h-8 w-8 text-[#8e8a83]" />
        <h1 className="mt-3 font-newsreader italic text-2xl text-[#e8e3da]">Case Not Found</h1>
        <p className="mt-1 font-mono text-xs text-[#8e8a83]">No record for ID {caseId}.</p>
        <ButtonLink href="/documentation" size="sm" className="mt-5">
          Back to Documentation
        </ButtonLink>
      </div>
    );
  }

  if (!note) {
    return (
      <div className="mx-auto mt-12 max-w-lg rounded-2xl bg-[#18191d] border border-[#28292e] p-8 text-center">
        <EmptyState
          icon={<RxReader className="h-8 w-8 text-[#0059bb]" />}
          title="Operative Note Not Initialized"
          description={`Initialize the standard 11-section operative note for ${surgicalCase.procedure}.`}
          action={
            <Button size="md" variant="primary" onClick={() => ensureNote(surgicalCase.id)}>
              <RxReader className="mr-1.5" /> Initialize Operative Note
            </Button>
          }
        />
      </div>
    );
  }

  // Ensure sections cover all 11 required sections
  const sections = REQUIRED_SECTIONS.map((reqSec) => {
    const existing = note.sections.find((s) => s.id === reqSec.id || s.title.toLowerCase().includes(reqSec.title.slice(3).toLowerCase()));
    return {
      id: reqSec.id,
      title: reqSec.title,
      description: reqSec.description,
      content: existing?.content ?? "",
    };
  });

  const completeCount = sections.filter((s) => s.content.trim().length > 0).length;
  const percentComplete = Math.round((completeCount / sections.length) * 100);

  const activeSection = sections.find((s) => s.id === selectedSectionId) ?? sections[0];
  const activeIndex = sections.findIndex((s) => s.id === activeSection.id);

  const handleSaveContent = (val: string) => {
    updateNoteSection(note.id, activeSection.id, val);
    setSavedAt(nowIso());
  };

  const handleManualSave = () => {
    setSavedAt(nowIso());
    toast({
      title: "Draft Saved",
      description: "Operative note changes persisted to demo storage.",
      tone: "success",
    });
  };

  const handleExportPDF = () => {
    setMode("preview");
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const handleSubmitForReview = () => {
    setNoteStatus(note.id, "in_review");
    setSubmitDialogOpen(false);
    toast({
      title: "Submitted for Peer Review",
      description: "Note locked for edits and routed to lead surgeon for authorization.",
      tone: "success",
    });
  };

  const handleApprove = () => {
    setNoteStatus(note.id, "approved");
    setApproveDialogOpen(false);
    toast({
      title: "Operative Note Approved",
      description: "Formally signed by Dr. Amina Haddad. Clinical record locked.",
      tone: "success",
    });
  };

  const handleReject = () => {
    setNoteStatus(note.id, "draft");
    setRejectDialogOpen(false);
    toast({
      title: "Returned to Draft",
      description: `Note returned with peer review comment: "${rejectReason || "Additional intraoperative findings requested."}"`,
      tone: "info",
    });
    setRejectReason("");
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      {/* Editor Page Header */}
      <div className="no-print">
        <PageHeader
          eyebrow={`Operative Note · ${surgicalCase.id}`}
          title={surgicalCase.procedure}
          meta={
            <>
              <DocStatusBadge status={note.status} />
              <span className="font-mono text-xs font-bold text-[#006670] bg-[#18191d] border border-[#28292e] px-3 py-1 rounded-full">
                {surgicalCase.orRoom}
              </span>
              {patient && (
                <span className="text-xs text-[#8e8a83]">
                  Patient: <strong className="text-[#e8e3da]">{patient.name}</strong>
                </span>
              )}
            </>
          }
          description={`Lead Consultant: ${surgicalCase.surgeon} · ${completeCount} of ${sections.length} required sections completed (${percentComplete}%).`}
          actions={
            <div className="flex flex-wrap items-center gap-2.5">
              <Button variant="secondary" size="sm" onClick={() => setMode(mode === "edit" ? "preview" : "edit")}>
                {mode === "edit" ? <><RxEyeOpen className="mr-1.5" /> Preview</> : <><RxPencil1 className="mr-1.5" /> Edit Mode</>}
              </Button>
              <Button variant="secondary" size="sm" onClick={handleExportPDF}>
                <RxReader className="mr-1.5" /> Print PDF
              </Button>
              <Button variant="secondary" size="sm" onClick={handleManualSave}>
                <RxCheck className="mr-1.5" /> Save Draft
              </Button>

              {note.status === "draft" && (
                <Button variant="primary" size="sm" onClick={() => setSubmitDialogOpen(true)}>
                  <RxPaperPlane className="mr-1.5" /> Submit Review
                </Button>
              )}

              {note.status === "in_review" && (
                <>
                  <Button variant="secondary" size="sm" className="text-[#f26a4b] hover:bg-[#f26a4b]/10" onClick={() => setRejectDialogOpen(true)}>
                    <RxCrossCircled className="mr-1.5" /> Revision
                  </Button>
                  <Button variant="primary" size="sm" onClick={() => setApproveDialogOpen(true)}>
                    <RxCheckCircled className="mr-1.5" /> Authorize & Sign
                  </Button>
                </>
              )}

              {note.status === "approved" && (
                <Button variant="secondary" size="sm" onClick={() => setNoteStatus(note.id, "draft")}>
                  <RxPencil1 className="mr-1.5" /> Reopen Draft
                </Button>
              )}
            </div>
          }
        />
      </div>

      {/* Pending Events Warning Banner */}
      {pendingEvents.length > 0 && (
        <div className="no-print rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 flex items-center justify-between text-xs text-amber-200">
          <div className="flex items-center gap-2.5">
            <RxExclamationTriangle className="h-4 w-4 text-amber-400 shrink-0" />
            <span>
              <strong className="text-amber-300 font-mono">{pendingEvents.length} detected surgical events</strong> remain unverified in the live timeline.
            </span>
          </div>
          <ButtonLink href="/event-timeline" size="sm" variant="secondary" className="h-7 text-xs">
            Review Timeline
          </ButtonLink>
        </div>
      )}

      {/* MAIN CONTENT AREA */}
      {mode === "edit" ? (
        <div className="grid gap-6 xl:grid-cols-[300px_1fr] items-start">
          {/* Section Index Sidebar */}
          <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-4 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#28292e]">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#006670]">Index</p>
                <h3 className="font-semibold text-xs text-[#e8e3da] mt-0.5">11 Required Sections</h3>
              </div>
              <Badge variant={percentComplete === 100 ? "success" : "warning"}>{percentComplete}%</Badge>
            </div>

            <Progress value={percentComplete} tone={percentComplete === 100 ? "teal" : "warning"} className="h-1.5" />

            <div className="space-y-1">
              {sections.map((sec) => {
                const isCurrent = sec.id === activeSection.id;
                const isFilled = sec.content.trim().length > 0;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setSelectedSectionId(sec.id)}
                    className={cn(
                      "w-full text-left p-3 rounded-xl text-xs transition-all flex items-center justify-between gap-2.5 active:scale-[0.98]",
                      isCurrent
                        ? "bg-[#202127] border border-[#28292e] text-[#e8e3da] font-semibold"
                        : "text-[#8e8a83] hover:bg-[#141519] hover:text-[#e8e3da]",
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs">{sec.title}</p>
                      <p className="text-[11px] text-[#8e8a83] truncate mt-0.5">{sec.description}</p>
                    </div>
                    <span className="shrink-0">
                      {isFilled ? (
                        <RxCheck className="h-3.5 w-3.5 text-[#10b981]" />
                      ) : (
                        <span className="h-2 w-2 rounded-full bg-[#28292e] inline-block" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section Editor Area */}
          <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-[#28292e]">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#006670]">Active Section</p>
                <h3 className="font-newsreader italic text-2xl text-[#e8e3da] mt-0.5">{activeSection.title}</h3>
                <p className="text-xs text-[#8e8a83] mt-0.5">{activeSection.description}</p>
              </div>

              <span className="font-mono text-[11px] text-[#8e8a83]">
                {savedAt ? `Auto-saved at ${formatTime(savedAt)}` : "All changes saved"}
              </span>
            </div>

            <Textarea
              value={activeSection.content}
              onChange={(e) => handleSaveContent(e.target.value)}
              placeholder={`Document ${activeSection.title.toLowerCase()} with complete clinical specificity...`}
              rows={14}
              className="text-sm leading-relaxed rounded-2xl bg-[#141519] border border-[#28292e] p-4 text-[#e8e3da]"
            />

            <div className="flex items-center justify-between pt-3 border-t border-[#28292e]">
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={activeIndex <= 0}
                  onClick={() => setSelectedSectionId(sections[activeIndex - 1].id)}
                >
                  <RxChevronLeft className="mr-1" /> Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={activeIndex >= sections.length - 1}
                  onClick={() => setSelectedSectionId(sections[activeIndex + 1].id)}
                >
                  Next <RxChevronRight className="ml-1" />
                </Button>
              </div>

              <span className="font-mono text-[11px] text-[#8e8a83]">
                {activeSection.content.trim().split(/\s+/).filter(Boolean).length} words
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* PREVIEW / PRINTABLE SURGICAL OPERATIVE REPORT */
        <div className="max-w-4xl mx-auto rounded-3xl bg-[#18191d] border border-[#28292e] p-8 lg:p-12 shadow-2xl space-y-8 text-xs">
          {/* Printable Header */}
          <div className="border-b border-[#28292e] pb-6 flex justify-between items-start">
            <div>
              <h2 className="font-newsreader italic text-3xl text-[#e8e3da]">
                St. Martin&apos;s Teaching Hospital
              </h2>
              <p className="text-xs text-[#8e8a83] mt-1 font-mono uppercase tracking-wider">
                Department of Surgery · Official Operative Record
              </p>
            </div>
            <div className="text-right text-xs text-[#8e8a83] font-mono space-y-0.5">
              <p>CASE ID: <strong className="text-[#0059bb]">{surgicalCase.id}</strong></p>
              <p>DATE: {formatDate(surgicalCase.scheduledAt)}</p>
              <p>SUITE: {surgicalCase.orRoom}</p>
            </div>
          </div>

          {/* Patient Header Block */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-2xl bg-[#141519] border border-[#28292e] text-xs">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83] block">Patient Name</span>
              <strong className="text-[#e8e3da] text-sm">{patient?.name ?? "—"}</strong>
            </div>
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83] block">Patient ID / DOB</span>
              <span className="font-mono text-[#e8e3da]">{patient?.id} ({patient?.dob})</span>
            </div>
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83] block">Blood Group</span>
              <strong className="font-mono text-[#e8e3da]">{patient?.bloodGroup}</strong>
            </div>
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83] block">Lead Surgeon</span>
              <span className="text-[#e8e3da]">{surgicalCase.surgeon}</span>
            </div>
          </div>

          {/* All 11 Sections Output */}
          <div className="space-y-6 divide-y divide-[#28292e]">
            {sections.map((sec) => (
              <div key={sec.id} className="pt-6 first:pt-0 space-y-2">
                <h3 className="font-newsreader italic text-lg text-[#006670]">
                  {sec.title}
                </h3>
                <p className="text-[#e8e3da] whitespace-pre-line text-xs leading-relaxed">
                  {sec.content.trim() || "[Section pending clinical input]"}
                </p>
              </div>
            ))}
          </div>

          {/* Signatures & Certification Block */}
          <div className="border-t border-[#28292e] pt-8 grid grid-cols-2 gap-8 text-xs">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83] block">Consultant Surgeon Sign-off</span>
              <div className="h-10 border-b border-[#28292e] flex items-end pb-1 text-[#e8e3da] font-newsreader italic text-base">
                {note.status === "approved" ? "Signed electronically by Dr. Amina Haddad" : "[Awaiting Authorization]"}
              </div>
              <p className="font-mono text-[10px] text-[#8e8a83] mt-1">GMC / License: UK-MED-491024</p>
            </div>
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83] block">Scrub Nurse Sign-off</span>
              <div className="h-10 border-b border-[#28292e] flex items-end pb-1 text-[#e8e3da] font-newsreader italic text-base">
                Claire Evans, RN (Theatre Scrub Lead)
              </div>
              <p className="font-mono text-[10px] text-[#8e8a83] mt-1">Sponge & Sharps Count Verified Correct</p>
            </div>
          </div>
        </div>
      )}

      {/* SUBMIT FOR REVIEW DIALOG */}
      <Dialog
        open={submitDialogOpen}
        onOpenChange={setSubmitDialogOpen}
        title="Submit Note for Peer Review?"
        description="This will lock the operative draft and notify the lead surgeon for final authorization."
        size="sm"
        footer={
          <div className="flex gap-2.5">
            <Button variant="secondary" size="sm" onClick={() => setSubmitDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSubmitForReview}>
              Confirm Submission
            </Button>
          </div>
        }
      >
        <p className="text-xs text-[#8e8a83]">
          Ensure that all 11 mandatory clinical sections accurately depict tissue resections, implant serial numbers, and estimated blood loss.
        </p>
      </Dialog>

      {/* APPROVE & SIGN DIALOG */}
      <Dialog
        open={approveDialogOpen}
        onOpenChange={setApproveDialogOpen}
        title="Authorize Operative Note"
        description="Formal clinical sign-off as Consultant Surgeon Dr. Amina Haddad."
        size="sm"
        footer={
          <div className="flex gap-2.5">
            <Button variant="secondary" size="sm" onClick={() => setApproveDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleApprove}>
              Authorize & Lock Note
            </Button>
          </div>
        }
      >
        <p className="text-xs text-[#8e8a83]">
          By signing, you certify that this operative note accurately describes the surgical intervention performed in Theatre Suite 1 on Margaret Thompson.
        </p>
      </Dialog>

      {/* REJECT / REVISE DIALOG */}
      <Dialog
        open={rejectDialogOpen}
        onOpenChange={setRejectDialogOpen}
        title="Request Revisions"
        description="Return operative note to draft status with instructions for the surgical registrar."
        size="sm"
        footer={
          <div className="flex gap-2.5">
            <Button variant="secondary" size="sm" onClick={() => setRejectDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={handleReject}>
              Return to Draft
            </Button>
          </div>
        }
      >
        <Field label="Revision Comments / Required Changes">
          <Input
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g. Please clarify tourniquet duration and component size."
            className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
          />
        </Field>
      </Dialog>
    </div>
  );
}
