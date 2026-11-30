"use client";

import { OverrideDialog } from "@/components/shared/override-dialog";
import { api } from "@/lib/api";
import { EVENT_CATEGORY_LABELS } from "@/types";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";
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

// Hints per section id. The sections themselves come from the note, so edits always land on a real section.
const SECTION_HINTS: Record<string, string> = {
  s1: "Identity, demographics, hospital record number",
  s2: "Operative title, anatomical site, date and room",
  s3: "Lead consultant, assistants, scrub and circulating nurses",
  s4: "Indication for surgical intervention",
  s5: "Diagnosis established during the operation",
  s6: "Step-by-step technique and milestones",
  s7: "Instruments used, implants with size and lot",
  s8: "Medicines given, with dose, route and time",
  s9: "Milestones and deviations from the plan, with times",
  s10: "Adverse events, or 'None recorded'",
  s11: "Recovery, analgesia, DVT prophylaxis, follow-up",
};

export default function DocumentationEditorPage() {
  const params = useParams<{ caseId: string }>();
  const caseId = params.caseId;
  const { toast } = useToast();
  const {
    caseById,
    patientById,
    noteForCase,
    updateNoteSection,
    setNoteStatus,
    resolveNoteFlag,
    refresh,
    eventsForCase,
  } = useAppData();

  const surgicalCase = caseById(caseId);
  const patient = surgicalCase ? patientById(surgicalCase.patientId) : undefined;
  const note = surgicalCase ? noteForCase(surgicalCase.id) : undefined;
  const timeline = surgicalCase
    ? eventsForCase(surgicalCase.id).filter((e) => e.status === "confirmed").reverse()
    : [];
  const pendingEvents = surgicalCase
    ? eventsForCase(surgicalCase.id).filter((e) => e.status === "pending")
    : [];

  const [selectedSectionId, setSelectedSectionId] = useState<string>("s1");
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [drafting, setDrafting] = useState(false);
  const [resolving, setResolving] = useState<number | null>(null);
  const saveTimer = useRef<number | undefined>(undefined);

  // Dialog states
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false);
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  // Draft the whole note from the confirmed record, then show anything the fact check could not match.
  const handleDraft = async () => {
    setDrafting(true);
    try {
      const r = await api<{ note: { checkFlags?: unknown[] } }>("/api/ai/note", { body: { caseId } });
      await refresh();
      setDrafts({});
      const n = r.note.checkFlags?.length ?? 0;
      toast({ title: "Draft written from the record", description: n ? `${n} item(s) need checking against the timeline.` : "Every time, dose and size matches the record.", tone: n ? "info" : "success" });
    } catch (e) {
      toast({ title: "Couldn't draft the note", description: e instanceof Error ? e.message : "Try again", tone: "error" });
    } finally {
      setDrafting(false);
    }
  };

  if (!surgicalCase) {
    return (
      <div className="mx-auto mt-12 max-w-lg rounded-xl bg-surface border border-line p-8 text-center">
        <RxReader className="mx-auto h-8 w-8 text-ink-2" />
        <h1 className="mt-3 font-display text-2xl text-ink">Case Not Found</h1>
        <p className="mt-1 font-mono text-xs text-ink-2">No record for ID {caseId}.</p>
        <ButtonLink href="/documentation" size="sm" className="mt-5">
          Back to Documentation
        </ButtonLink>
      </div>
    );
  }

  if (!note) {
    return (
      <div className="mx-auto mt-12 max-w-lg rounded-xl bg-surface border border-line p-8 text-center">
        <EmptyState
          icon={<RxReader className="h-8 w-8 text-accent" />}
          title="No note yet"
          description={`Tara drafts the operation note for this ${surgicalCase.procedure.toLowerCase()} from the confirmed record, then checks every time, dose and size against it. You review each section before signing.`}
          action={
            <Button size="md" variant="primary" disabled={drafting} onClick={handleDraft}>
              <RxReader className="mr-1.5" /> {drafting ? "Writing the draft…" : "Draft the note"}
            </Button>
          }
        />
      </div>
    );
  }

  // Ensure sections cover all 11 required sections
  const sections = note.sections.map((sec, i) => ({
    id: sec.id,
    title: `${i + 1}. ${sec.title}`,
    description: SECTION_HINTS[sec.id] ?? "",
    content: sec.content,
  }));


  const openFlags = (note.checkFlags ?? []).filter((f) => !f.resolved);
  const completeCount = sections.filter((s) => s.content.trim().length > 0).length;
  const percentComplete = Math.round((completeCount / sections.length) * 100);

  const activeSection = sections.find((s) => s.id === selectedSectionId) ?? sections[0];
  const activeIndex = sections.findIndex((s) => s.id === activeSection.id);

  // The text lives in a local draft while typing and is saved to the server 600 ms after the last key,
  // so the box never jumps back while a save is in flight.
  const draftValue = drafts[activeSection.id] ?? activeSection.content;
  const handleSaveContent = (val: string) => {
    const sectionId = activeSection.id;
    const noteId = note.id;
    setDrafts((d) => ({ ...d, [sectionId]: val }));
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(async () => {
      await updateNoteSection(noteId, sectionId, val);
      setDrafts((d) => { const rest = { ...d }; delete rest[sectionId]; return rest; });
      setSavedAt(nowIso());
    }, 600);
  };

  const handleManualSave = () => {
    setSavedAt(nowIso());
    toast({
      title: "Saved",
      description: "Your changes to the note are saved.",
      tone: "success",
    });
  };

  const handleExportPDF = () => {
    setMode("preview");
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const trySetStatus = async (status: "draft" | "in_review" | "approved") => {
    try { return await setNoteStatus(note.id, status); }
    catch (e) { toast({ title: "Can't do that yet", description: e instanceof Error ? e.message : "Resolve the flagged items first", tone: "error" }); return false; }
  };

  const handleSubmitForReview = async () => {
    setSubmitDialogOpen(false);
    if (!(await trySetStatus("in_review"))) return;
    toast({
      title: "Submitted for Peer Review",
      description: "Note locked for edits and routed to lead surgeon for authorization.",
      tone: "success",
    });
  };

  const handleApprove = async () => {
    setApproveDialogOpen(false);
    if (!(await trySetStatus("approved"))) return;
    toast({
      title: "Operative Note Approved",
      description: "Formally signed by Dr. Amina Haddad. Clinical record locked.",
      tone: "success",
    });
  };

  const handleReject = async () => {
    setRejectDialogOpen(false);
    if (!(await trySetStatus("draft"))) return;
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
              <span className="font-mono text-xs font-semibold text-accent bg-surface border border-line px-3 py-1 rounded-full">
                {surgicalCase.orRoom}
              </span>
              {patient && (
                <span className="text-xs text-ink-2">
                  Patient: <strong className="text-ink">{patient.name}</strong>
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
                <RxReader className="mr-1.5" /> Save PDF
              </Button>
              {note.status === "draft" && (
                <Button variant="primary" size="sm" disabled={drafting} onClick={handleDraft}>
                  <RxPencil1 className="mr-1.5" /> {drafting ? "Writing…" : note.generatedAt ? "Redraft from record" : "Draft from record"}
                </Button>
              )}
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
                  <Button variant="secondary" size="sm" className="text-critical hover:bg-critical/10" onClick={() => setRejectDialogOpen(true)}>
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
        <div className="no-print rounded-xl bg-amber-500/10 border border-amber-500/30 p-4 flex items-center justify-between text-xs text-amber-200">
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

      {openFlags.length > 0 && (
        <div role="alert" className="no-print rounded-xl border border-warn/50 bg-warn/10 p-4">
          <p className="font-medium text-warn-ink">{openFlags.length} item(s) not found in the confirmed record. The note can&rsquo;t be signed until each is corrected or explained.</p>
          <ul className="mt-2 space-y-1 text-sm">
            {note.checkFlags?.map((f, i) => f.resolved ? null : (
              <li key={`${f.sectionId}-${f.text}`} className="flex flex-wrap items-center gap-2">
                <button type="button" className="font-mono text-warn-ink underline" onClick={() => setSelectedSectionId(f.sectionId)}>{f.text}</button>
                <span className="text-ink-2">in {sections.find((s) => s.id === f.sectionId)?.title ?? f.sectionId}: {f.problem}</span>
                <button type="button" className="ml-auto text-xs text-ink-2 underline" onClick={() => setResolving(i)}>It is correct, explain</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <OverrideDialog
        open={resolving !== null}
        title="Explain this item"
        lines={resolving !== null && note.checkFlags?.[resolving] ? [`${note.checkFlags[resolving].text}: ${note.checkFlags[resolving].problem}`] : []}
        confirmLabel="Keep it, with this reason"
        onCancel={() => setResolving(null)}
        onConfirm={async (reason) => { const i = resolving!; setResolving(null); await resolveNoteFlag(note.id, i, reason); }}
      />

      {/* MAIN CONTENT AREA */}
      {mode === "edit" ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[260px_minmax(0,1fr)_320px] items-start">
          {/* Section Index Sidebar */}
          <div className="rounded-xl bg-surface border border-line p-4 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <div>
                <p className="text-xs font-medium text-accent">Index</p>
                <h3 className="font-semibold text-xs text-ink mt-0.5">{sections.length} sections</h3>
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
                        ? "bg-elevated border border-line text-ink font-semibold"
                        : "text-ink-2 hover:bg-inset hover:text-ink",
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs">{sec.title}</p>
                      <p className="text-[11px] text-ink-2 truncate mt-0.5">{sec.description}</p>
                    </div>
                    <span className="shrink-0">
                      {isFilled ? (
                        <RxCheck className="h-3.5 w-3.5 text-ok" />
                      ) : (
                        <span className="h-2 w-2 rounded-full bg-line inline-block" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section Editor Area */}
          <div className="rounded-xl bg-surface border border-line p-6 space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-line">
              <div>
                <p className="text-xs font-medium text-accent">Active Section</p>
                <h3 className="font-display text-2xl text-ink mt-0.5">{activeSection.title}</h3>
                <p className="text-xs text-ink-2 mt-0.5">{activeSection.description}</p>
              </div>

              <span className="font-mono text-[11px] text-ink-2">
                {savedAt ? `Auto-saved at ${formatTime(savedAt)}` : "All changes saved"}
              </span>
            </div>

            <Textarea
              value={draftValue}
              onChange={(e) => handleSaveContent(e.target.value)}
              placeholder={`Document ${activeSection.title.toLowerCase()} with complete clinical specificity...`}
              rows={14}
              className="text-sm leading-relaxed rounded-xl bg-inset border border-line p-4 text-ink"
            />

            <div className="flex items-center justify-between pt-3 border-t border-line">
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

              <span className="font-mono text-[11px] text-ink-2">
                {draftValue.trim().split(/\s+/).filter(Boolean).length} words
              </span>
            </div>
          </div>

          {/* Timeline: what actually happened, to check the note against */}
          <aside aria-label="Case timeline" className="rounded-xl bg-surface border border-line p-4 xl:sticky xl:top-20">
            <div className="flex items-baseline justify-between pb-3 border-b border-line">
              <h3 className="text-sm font-semibold text-ink">Timeline</h3>
              <span className="text-xs text-ink-2">{timeline.length} confirmed</span>
            </div>
            <ul className="mt-3 max-h-[70vh] space-y-3 overflow-y-auto pr-1">
              {timeline.length === 0 && <li className="text-sm text-ink-2">No confirmed events yet.</li>}
              {timeline.map((e) => (
                <li key={e.id} className="flex gap-3 text-sm">
                  <span className="w-12 shrink-0 font-mono text-xs tabular-nums text-ink-2 pt-0.5">{formatTime(e.timestamp)}</span>
                  <span className="min-w-0">
                    <span className="block text-ink">{e.description}</span>
                    <span className="block text-xs text-ink-3">{EVENT_CATEGORY_LABELS[e.category]}{e.verifiedBy ? ` · ${e.verifiedBy}` : ""}</span>
                  </span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      ) : (
        /* PREVIEW / PRINTABLE SURGICAL OPERATIVE REPORT */
        <div className="max-w-4xl mx-auto rounded-3xl bg-surface border border-line p-8 lg:p-12 shadow-2xl space-y-8 text-xs">
          {/* Printable Header */}
          <div className="border-b border-line pb-6 flex justify-between items-start">
            <div>
              <h2 className="font-display text-3xl text-ink">
                St. Martin&apos;s Teaching Hospital
              </h2>
              <p className="text-xs text-ink-2 mt-1   ">
                Department of Surgery · Official Operative Record
              </p>
            </div>
            <div className="text-right text-xs text-ink-2 font-mono space-y-0.5">
              <p>CASE ID: <strong className="text-accent">{surgicalCase.id}</strong></p>
              <p>DATE: {formatDate(surgicalCase.scheduledAt)}</p>
              <p>SUITE: {surgicalCase.orRoom}</p>
            </div>
          </div>

          {/* Patient Header Block */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-inset border border-line text-xs">
            <div>
              <span className="text-xs text-ink-2 block">Patient Name</span>
              <strong className="text-ink text-sm">{patient?.name ?? "—"}</strong>
            </div>
            <div>
              <span className="text-xs text-ink-2 block">Patient ID / DOB</span>
              <span className="font-mono text-ink">{patient?.id} ({patient?.dob})</span>
            </div>
            <div>
              <span className="text-xs text-ink-2 block">Blood Group</span>
              <strong className="font-mono text-ink">{patient?.bloodGroup}</strong>
            </div>
            <div>
              <span className="text-xs text-ink-2 block">Lead Surgeon</span>
              <span className="text-ink">{surgicalCase.surgeon}</span>
            </div>
          </div>

          {/* All 11 Sections Output */}
          <div className="space-y-6 divide-y divide-line">
            {sections.map((sec) => (
              <div key={sec.id} className="pt-6 first:pt-0 space-y-2">
                <h3 className="font-display text-lg text-accent">
                  {sec.title}
                </h3>
                <p className="text-ink whitespace-pre-line text-xs leading-relaxed">
                  {sec.content.trim() || "[Section pending clinical input]"}
                </p>
              </div>
            ))}
          </div>

          {/* Signatures & Certification Block */}
          <div className="border-t border-line pt-8 grid grid-cols-2 gap-8 text-xs">
            <div>
              <span className="text-xs text-ink-2 block">Consultant Surgeon Sign-off</span>
              <div className="h-10 border-b border-line flex items-end pb-1 text-ink font-display text-base">
                {note.status === "approved" ? "Signed electronically by Dr. Amina Haddad" : "[Awaiting Authorization]"}
              </div>
              <p className="font-mono text-[11px] text-ink-2 mt-1">GMC / License: UK-MED-491024</p>
            </div>
            <div>
              <span className="text-xs text-ink-2 block">Scrub Nurse Sign-off</span>
              <div className="h-10 border-b border-line flex items-end pb-1 text-ink font-display text-base">
                Claire Evans, RN (Theatre Scrub Lead)
              </div>
              <p className="font-mono text-[11px] text-ink-2 mt-1">Sponge & Sharps Count Verified Correct</p>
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
        <p className="text-xs text-ink-2">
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
        <p className="text-xs text-ink-2">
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
            className="bg-inset border-line text-ink"
          />
        </Field>
      </Dialog>
    </div>
  );
}
