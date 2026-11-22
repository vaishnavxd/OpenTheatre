"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  RxCheckCircled,
  RxChevronRight,
  RxClock,
  RxDownload,
  RxEyeOpen,
  RxMagnifyingGlass,
  RxMixerVertical,
  RxPencil1,
  RxPlus,
  RxReader,
} from "react-icons/rx";
import { PageHeader } from "@/components/layout/page-header";
import { DocStatusBadge } from "@/components/shared/status";
import { Stat } from "@/components/shared/stat";
import { useAppData } from "@/lib/store";
import { formatDate, formatDateTime, formatTime } from "@/lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  EmptyState,
  Input,
  Progress,
  Select,
  TBody,
  TD,
  TH,
  THead,
  TR,
  Table,
  useToast,
} from "@/components/ui";
import type { DocumentationStatus } from "@/types";

type StatusFilter = "all" | DocumentationStatus;
type DocTypeFilter = "all" | "Operative Note" | "Anesthesia Record" | "WHO Checklist Summary";

export default function DocumentationPage() {
  const { cases, patientById, noteForCase } = useAppData();
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [docTypeFilter, setDocTypeFilter] = useState<DocTypeFilter>("all");
  const [caseFilter, setCaseFilter] = useState("all");
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    return [...cases]
      .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())
      .map((surgicalCase) => {
        const note = noteForCase(surgicalCase.id);
        const patient = patientById(surgicalCase.patientId);
        const docType = "Operative Note";
        const complete = note
          ? Math.round(
              (note.sections.filter((s) => s.content.trim().length > 0).length /
                note.sections.length) *
                100,
            )
          : 0;
        return { surgicalCase, note, patient, docType, complete };
      })
      .filter(({ surgicalCase, patient, note, docType }) => {
        const currentStatus = note ? note.status : "draft";
        const matchesStatus = statusFilter === "all" || currentStatus === statusFilter;
        const matchesType = docTypeFilter === "all" || docType === docTypeFilter;
        const matchesCase = caseFilter === "all" || surgicalCase.id === caseFilter;
        const matchesTerm =
          !term ||
          surgicalCase.procedure.toLowerCase().includes(term) ||
          surgicalCase.id.toLowerCase().includes(term) ||
          (patient?.name.toLowerCase().includes(term) ?? false) ||
          Boolean(note?.author && note.author.toLowerCase().includes(term));
        return matchesStatus && matchesType && matchesCase && matchesTerm;
      });
  }, [cases, patientById, noteForCase, statusFilter, docTypeFilter, caseFilter, query]);

  const allNotes = cases.map((c) => noteForCase(c.id)).filter(Boolean);
  const draftCount = allNotes.filter((n) => n!.status === "draft").length;
  const inReviewCount = allNotes.filter((n) => n!.status === "in_review").length;
  const approvedCount = allNotes.filter((n) => n!.status === "approved").length;

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto">
      <PageHeader
        eyebrow="Clinical Documentation"
        title="Operative Documentation"
        description="Structured 11-section operative notes synthesized from verified theatre events and signed by attending consultant surgeons."
        actions={
          <ButtonLink href="/surgical-cases" variant="secondary" size="md" className="rounded-xl">
            <RxReader className="mr-1.5" /> All Surgical Cases
          </ButtonLink>
        }
      />

      {/* KPI Status Row */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat
          label="Total Records"
          value={cases.length}
          hint="Operative notes scheduled"
          icon={<RxReader className="h-4 w-4" />}
          tone="navy"
        />
        <Stat
          label="Drafts in Progress"
          value={draftCount}
          hint="Sections being edited"
          icon={<RxPencil1 className="h-4 w-4" />}
          tone="warning"
        />
        <Stat
          label="Awaiting Peer Review"
          value={inReviewCount}
          hint="Submitted for sign-off"
          icon={<RxClock className="h-4 w-4" />}
          tone="teal"
        />
        <Stat
          label="Approved Notes"
          value={approvedCount}
          hint="Clinically verified & locked"
          icon={<RxCheckCircled className="h-4 w-4" />}
          tone="success"
        />
      </div>

      {/* Multi-Filter Bar */}
      <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <RxMagnifyingGlass className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8e8a83]" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by procedure, case ID, patient name, or surgeon..."
              className="pl-10 h-10 text-xs rounded-xl"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="h-10 text-xs w-40 rounded-xl"
            >
              <option value="all">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="in_review">Pending Review</option>
              <option value="approved">Approved</option>
            </Select>

            <Select
              value={docTypeFilter}
              onChange={(e) => setDocTypeFilter(e.target.value as DocTypeFilter)}
              className="h-10 text-xs w-44 rounded-xl"
            >
              <option value="all">All Document Types</option>
              <option value="Operative Note">Operative Note</option>
              <option value="Anesthesia Record">Anesthesia Record</option>
              <option value="WHO Checklist Summary">Checklist Summary</option>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between border-t border-[#28292e] pt-3 text-xs text-[#8e8a83]">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8e8a83]">Filter Case:</span>
            <Select
              value={caseFilter}
              onChange={(e) => setCaseFilter(e.target.value)}
              className="h-8 text-xs py-0 w-48 rounded-xl"
            >
              <option value="all">All Cases</option>
              {cases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id} — {c.procedure.slice(0, 20)}...
                </option>
              ))}
            </Select>
          </div>

          <span className="font-mono text-[10px] text-[#65625c] tabular-nums">
            Showing {rows.length} operative records
          </span>
        </div>
      </div>

      {/* Documents Table */}
      <div className="rounded-2xl bg-[#18191d] border border-[#28292e] overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <THead>
              <TR>
                <TH>Case & Room</TH>
                <TH>Patient</TH>
                <TH>Document Type</TH>
                <TH>Procedure</TH>
                <TH>Lead Author</TH>
                <TH>Completion</TH>
                <TH>Last Modified</TH>
                <TH>Status</TH>
                <TH className="text-right">Action</TH>
              </TR>
            </THead>
            <TBody>
              {rows.map(({ surgicalCase, note, patient, docType, complete }) => (
                <TR key={surgicalCase.id}>
                  <TD>
                    <span className="font-mono font-bold text-xs text-[#0059bb] block">
                      {surgicalCase.id}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83]">{surgicalCase.orRoom}</span>
                  </TD>
                  <TD>
                    <Link
                      href={`/patients/${surgicalCase.patientId}`}
                      className="font-semibold text-[#e8e3da] hover:text-[#0059bb] transition-colors font-sans"
                    >
                      {patient?.name ?? surgicalCase.patientId}
                    </Link>
                    <div className="font-mono text-[10px] text-[#65625c] tabular-nums">{surgicalCase.patientId}</div>
                  </TD>
                  <TD>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83] font-bold">{docType}</span>
                  </TD>
                  <TD>
                    <span className="text-xs font-semibold text-[#e8e3da] block max-w-[200px] truncate font-sans">
                      {surgicalCase.procedure}
                    </span>
                  </TD>
                  <TD className="text-[#8e8a83] text-xs font-sans">
                    {note?.author ?? surgicalCase.surgeon}
                  </TD>
                  <TD>
                    <div className="w-28 space-y-1.5">
                      <div className="flex justify-between font-mono text-[9px] tabular-nums text-[#8e8a83]">
                        <span>{complete}%</span>
                        <span>{note ? `${note.sections.filter(s => s.content.trim()).length}/11` : "0/11"}</span>
                      </div>
                      <Progress value={complete} className="h-1.5" tone={complete === 100 ? "teal" : "warning"} />
                    </div>
                  </TD>
                  <TD className="text-xs text-[#8e8a83] tabular-nums font-mono">
                    {note?.updatedAt ? formatDateTime(note.updatedAt) : formatDate(surgicalCase.scheduledAt)}
                  </TD>
                  <TD>
                    <DocStatusBadge status={note ? note.status : "draft"} />
                  </TD>
                  <TD className="text-right">
                    <ButtonLink
                      href={`/documentation/${surgicalCase.id}`}
                      variant="primary"
                      size="sm"
                      className="h-8 px-3.5 rounded-xl text-xs font-bold"
                    >
                      Open Editor
                    </ButtonLink>
                  </TD>
                </TR>
              ))}

              {rows.length === 0 && (
                <TR>
                  <TD colSpan={9} className="py-12 text-center">
                    <EmptyState
                      icon={<RxReader className="h-6 w-6" />}
                      title="No documentation found"
                      description="No operative records match your query filters."
                    />
                  </TD>
                </TR>
              )}
            </TBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
