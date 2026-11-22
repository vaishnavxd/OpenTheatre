"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  RxCalendar,
  RxChevronLeft,
  RxChevronRight,
  RxClock,
  RxDesktop,
  RxDownload,
  RxExclamationTriangle,
  RxMagnifyingGlass,
  RxMixerVertical,
  RxPlus,
} from "react-icons/rx";
import { PageHeader } from "@/components/layout/page-header";
import { CaseStatusBadge } from "@/components/shared/status";
import { useAppData } from "@/lib/store";
import { DEMO_NOW } from "@/lib/mock-data";
import { formatDate, formatTime, isSameDay } from "@/lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  Input,
  Select,
  TBody,
  TD,
  TH,
  THead,
  TR,
  Table,
  useToast,
} from "@/components/ui";
import type { CaseStatus } from "@/types";

type StatusFilter = "all" | CaseStatus;
type WhenFilter = "all" | "today" | "upcoming" | "past";
type CategoryFilter = "all" | "Orthopaedic" | "General" | "Vascular" | "Emergency";

const ITEMS_PER_PAGE = 8;

export default function SurgicalCasesPage() {
  const { cases, patientById } = useAppData();
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [when, setWhen] = useState<WhenFilter>("all");
  const [surgeonFilter, setSurgeonFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [page, setPage] = useState(1);

  const surgeons = useMemo(() => {
    return Array.from(new Set(cases.map((c) => c.surgeon)));
  }, [cases]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return cases
      .filter((item) => {
        const patient = patientById(item.patientId);
        const matchesTerm =
          !term ||
          item.procedure.toLowerCase().includes(term) ||
          item.id.toLowerCase().includes(term) ||
          item.surgeon.toLowerCase().includes(term) ||
          item.orRoom.toLowerCase().includes(term) ||
          (patient?.name.toLowerCase().includes(term) ?? false);

        const matchesStatus = status === "all" || item.status === status;

        const matchesWhen =
          when === "all" ||
          (when === "today" && isSameDay(item.scheduledAt, DEMO_NOW)) ||
          (when === "upcoming" && new Date(item.scheduledAt).getTime() > DEMO_NOW.getTime()) ||
          (when === "past" && new Date(item.scheduledAt).getTime() < DEMO_NOW.getTime());

        const matchesSurgeon = surgeonFilter === "all" || item.surgeon === surgeonFilter;

        const matchesCategory =
          categoryFilter === "all" ||
          (categoryFilter === "Orthopaedic" && (item.procedure.includes("Knee") || item.procedure.includes("Hip") || item.procedure.includes("Fracture"))) ||
          (categoryFilter === "General" && (item.procedure.includes("Hernia") || item.procedure.includes("Appendectomy") || item.procedure.includes("Cholecystectomy"))) ||
          (categoryFilter === "Vascular" && (item.procedure.includes("Carotid") || item.procedure.includes("Bypass") || item.procedure.includes("Aneurysm"))) ||
          (categoryFilter === "Emergency" && item.priority === "Emergency");

        return matchesTerm && matchesStatus && matchesWhen && matchesSurgeon && matchesCategory;
      })
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  }, [cases, patientById, query, status, when, surgeonFilter, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const pagedCases = filtered.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  const handleExportCSV = () => {
    const headers = ["Case ID", "Patient", "Procedure", "Surgeon", "OR", "Scheduled At", "Duration (min)", "Priority", "Status"];
    const rows = filtered.map((c) => {
      const p = patientById(c.patientId);
      return [
        c.id,
        `"${p ? p.name : c.patientId}"`,
        `"${c.procedure}"`,
        `"${c.surgeon}"`,
        c.orRoom,
        c.scheduledAt,
        c.estimatedDurationMinutes,
        c.priority,
        c.status,
      ];
    });
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ot_copilot_cases_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "CSV Export Complete", description: `Exported ${filtered.length} surgical cases.` });
  };

  return (
    <div className="space-y-7 max-w-[1600px] mx-auto">
      <PageHeader
        eyebrow="Theatre Operations"
        title="Surgical Cases"
        description="Comprehensive list of operating theatre procedures, scheduled suites, assigned medical teams, and readiness status."
        actions={
          <div className="flex items-center gap-3">
            <Button variant="secondary" size="md" onClick={handleExportCSV} className="rounded-xl">
              <RxDownload className="h-4 w-4 mr-1.5" /> Export CSV
            </Button>
            <ButtonLink href="/surgical-cases/new" size="md" variant="primary" className="rounded-xl font-bold shadow-md shadow-[#0059bb]/20">
              <RxPlus className="h-4 w-4 mr-1.5" /> New Case
            </ButtonLink>
          </div>
        }
      />

      {/* Search and Multi-filter Card */}
      <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <RxMagnifyingGlass className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8e8a83]" />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search procedure, case ID, patient name, room, or surgeon..."
              className="pl-10 h-10 text-xs rounded-xl"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Select
              value={when}
              onChange={(e) => {
                setWhen(e.target.value as WhenFilter);
                setPage(1);
              }}
              className="h-10 text-xs w-36 rounded-xl"
            >
              <option value="all">All Dates</option>
              <option value="today">Today Only</option>
              <option value="upcoming">Upcoming</option>
              <option value="past">Past Cases</option>
            </Select>

            <Select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as StatusFilter);
                setPage(1);
              }}
              className="h-10 text-xs w-36 rounded-xl"
            >
              <option value="all">All Statuses</option>
              <option value="scheduled">Scheduled</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#28292e] pt-3 text-xs text-[#8e8a83]">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8e8a83]">Surgeon:</span>
              <Select
                value={surgeonFilter}
                onChange={(e) => {
                  setSurgeonFilter(e.target.value);
                  setPage(1);
                }}
                className="h-8 text-xs py-0 w-44 rounded-xl"
              >
                <option value="all">All Surgeons</option>
                {surgeons.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8e8a83]">Specialty:</span>
              <Select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value as CategoryFilter);
                  setPage(1);
                }}
                className="h-8 text-xs py-0 w-36 rounded-xl"
              >
                <option value="all">All Specialties</option>
                <option value="Orthopaedic">Orthopaedic</option>
                <option value="General">General</option>
                <option value="Vascular">Vascular</option>
                <option value="Emergency">Emergency</option>
              </Select>
            </div>
          </div>

          <span className="font-mono text-[10px] text-[#65625c] tabular-nums">
            Showing {filtered.length} matching {filtered.length === 1 ? "case" : "cases"}
          </span>
        </div>
      </div>

      {/* Cases Table */}
      <div className="rounded-2xl bg-[#18191d] border border-[#28292e] overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <THead>
              <TR>
                <TH>Case & Room</TH>
                <TH>Patient</TH>
                <TH>Procedure</TH>
                <TH>Surgeon</TH>
                <TH>Scheduled Time</TH>
                <TH>Duration</TH>
                <TH>Priority</TH>
                <TH>Status</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {pagedCases.map((item) => {
                const patient = patientById(item.patientId);
                const isEmergency = item.priority === "Emergency";
                const duration = item.estimatedDurationMinutes || 90;
                return (
                  <TR key={item.id}>
                    <TD>
                      <span className="font-mono font-bold text-xs text-[#0059bb] block">
                        {item.id}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83]">{item.orRoom}</span>
                    </TD>
                    <TD>
                      <Link
                        href={`/patients/${item.patientId}`}
                        className="font-semibold text-[#e8e3da] hover:text-[#0059bb] transition-colors"
                      >
                        {patient?.name ?? item.patientId}
                      </Link>
                      <div className="font-mono text-[10px] text-[#65625c] tabular-nums">{item.patientId}</div>
                    </TD>
                    <TD>
                      <Link
                        href={`/surgical-cases/${item.id}`}
                        className="font-semibold text-[#e8e3da] hover:text-[#0059bb] text-xs block max-w-xs truncate font-sans"
                      >
                        {item.procedure}
                      </Link>
                      <div className="text-[11px] text-[#8e8a83] truncate font-sans">{item.anesthesiaType} anesthesia</div>
                    </TD>
                    <TD className="text-[#8e8a83] text-xs font-sans">{item.surgeon}</TD>
                    <TD className="tabular-nums font-mono text-xs">
                      <div className="text-[#e8e3da]">{formatDate(item.scheduledAt)}</div>
                      <div className="text-[11px] text-[#8e8a83]">{formatTime(item.scheduledAt)}</div>
                    </TD>
                    <TD className="font-mono text-xs text-[#8e8a83] tabular-nums">
                      {duration} min
                    </TD>
                    <TD>
                      <span
                        className={`font-mono text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full inline-block border ${
                          isEmergency
                            ? "bg-[#f26a4b]/15 text-[#f26a4b] border-[#f26a4b]/30"
                            : item.priority === "Urgent"
                            ? "bg-[#f59e0b]/15 text-[#fbbf24] border-[#f59e0b]/30"
                            : "bg-[#141519] text-[#8e8a83] border-[#28292e]"
                        }`}
                      >
                        {item.priority}
                      </span>
                    </TD>
                    <TD>
                      <CaseStatusBadge status={item.status} />
                    </TD>
                    <TD className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <ButtonLink
                          href={`/surgical-cases/${item.id}`}
                          variant="secondary"
                          size="sm"
                          className="h-8 px-3 rounded-xl text-xs"
                        >
                          Details
                        </ButtonLink>
                        {item.status === "in_progress" && (
                          <ButtonLink
                            href={`/operating-room/${item.id}`}
                            variant="primary"
                            size="sm"
                            className="h-8 px-3 rounded-xl text-xs font-bold"
                          >
                            Console
                          </ButtonLink>
                        )}
                      </div>
                    </TD>
                  </TR>
                );
              })}
              {pagedCases.length === 0 && (
                <TR>
                  <TD colSpan={9} className="py-12 text-center">
                    <EmptyState
                      icon={<RxCalendar className="h-6 w-6" />}
                      title="No surgical cases found"
                      description="No cases match your active search filters."
                      action={
                        <Button
                          variant="secondary"
                          size="sm"
                          className="rounded-xl"
                          onClick={() => {
                            setQuery("");
                            setStatus("all");
                            setWhen("all");
                            setSurgeonFilter("all");
                            setCategoryFilter("all");
                          }}
                        >
                          Clear Filters
                        </Button>
                      }
                    />
                  </TD>
                </TR>
              )}
            </TBody>
          </Table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#28292e] px-6 py-4 text-xs text-[#8e8a83]">
            <p className="font-sans">
              Showing <span className="font-semibold text-[#e8e3da]">{(currentPage - 1) * ITEMS_PER_PAGE + 1}</span> to{" "}
              <span className="font-semibold text-[#e8e3da]">
                {Math.min(currentPage * ITEMS_PER_PAGE, filtered.length)}
              </span>{" "}
              of <span className="font-semibold text-[#e8e3da]">{filtered.length}</span> cases
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-8 px-3 rounded-xl text-xs font-mono"
              >
                <RxChevronLeft className="h-3.5 w-3.5 mr-1" /> Previous
              </Button>
              <span className="px-2 font-mono font-bold text-[#e8e3da] tabular-nums">
                {currentPage} / {totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-8 px-3 rounded-xl text-xs font-mono"
              >
                Next <RxChevronRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
