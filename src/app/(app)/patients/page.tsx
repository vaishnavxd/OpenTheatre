"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  RxChevronLeft,
  RxChevronRight,
  RxDownload,
  RxMagnifyingGlass,
  RxMixerVertical,
  RxPerson,
  RxPlus,
} from "react-icons/rx";
import { PageHeader } from "@/components/layout/page-header";
import { PatientStatusBadge } from "@/components/shared/status";
import { useAppData } from "@/lib/store";
import { ageFromDob, formatDate, formatTime } from "@/lib/utils";
import {
  Avatar,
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
import type { PatientStatus } from "@/types";

type StatusFilter = "all" | PatientStatus;
type SortOption = "name" | "id" | "updated" | "cases";

const ITEMS_PER_PAGE = 8;

export default function PatientsPage() {
  const { patients, cases } = useAppData();
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortOption>("updated");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    const list = patients.filter((patient) => {
      const patientCases = cases.filter((c) => c.patientId === patient.id);
      const matchesTerm =
        !term ||
        patient.name.toLowerCase().includes(term) ||
        patient.id.toLowerCase().includes(term) ||
        patientCases.some((c) => c.procedure.toLowerCase().includes(term) || c.surgeon.toLowerCase().includes(term)) ||
        patient.conditions.some((c) => c.name.toLowerCase().includes(term));
      const matchesStatus = status === "all" || patient.status === status;
      return matchesTerm && matchesStatus;
    });

    return [...list].sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "id") return a.id.localeCompare(b.id);
      if (sort === "cases") {
        const aCount = cases.filter((c) => c.patientId === a.id).length;
        const bCount = cases.filter((c) => c.patientId === b.id).length;
        return bCount - aCount;
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [patients, cases, query, status, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const pagedPatients = filtered.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  const handleExportCSV = () => {
    const headers = ["Patient ID", "Name", "DOB", "Gender", "Blood Group", "Status", "Allergies"];
    const rows = filtered.map((p) => [
      p.id,
      `"${p.name}"`,
      p.dob,
      p.gender,
      p.bloodGroup,
      p.status,
      `"${p.allergies.map((a) => a.allergen).join("; ")}"`,
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ot_copilot_patients_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "CSV Export Complete", description: `Exported ${filtered.length} patient records.` });
  };

  return (
    <div className="space-y-7 max-w-[1600px] mx-auto">
      <PageHeader
        eyebrow="Clinical Registry"
        title="Patients"
        description="Patient cohort, active surgical admissions, allergy risk profiles, and assigned theatre teams."
        actions={
          <div className="flex items-center gap-3">
            <Button variant="secondary" size="md" onClick={handleExportCSV} className="rounded-xl">
              <RxDownload className="h-4 w-4 mr-1.5" aria-hidden="true" />
              Export CSV
            </Button>
            <ButtonLink href="/patients/new" size="md" variant="primary" className="rounded-xl font-bold shadow-md shadow-[#0059bb]/20">
              <RxPlus className="h-4 w-4 mr-1.5" aria-hidden="true" />
              Add Patient
            </ButtonLink>
          </div>
        }
      />

      {/* Search and Filters Bar */}
      <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-5">
        <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <RxMagnifyingGlass className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8e8a83]" />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by patient ID, name, procedure, or diagnosed condition..."
              className="pl-10 h-10 text-xs rounded-xl"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs text-[#8e8a83]">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8e8a83]">Status:</span>
              <Select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value as StatusFilter);
                  setPage(1);
                }}
                className="h-10 text-xs py-0 w-40 rounded-xl"
              >
                <option value="all">All Patients</option>
                <option value="admitted">Admitted</option>
                <option value="active">Active Outpatient</option>
                <option value="inactive">Discharged / Inactive</option>
              </Select>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-[#8e8a83]">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8e8a83]">Sort:</span>
              <Select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOption)}
                className="h-10 text-xs py-0 w-44 rounded-xl"
              >
                <option value="updated">Recently Updated</option>
                <option value="name">Patient Name (A-Z)</option>
                <option value="id">Patient ID</option>
                <option value="cases">Number of Cases</option>
              </Select>
            </div>
          </div>
        </div>
      </div>

      {/* Patient Table */}
      <div className="rounded-2xl bg-[#18191d] border border-[#28292e] overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <THead>
              <TR>
                <TH>Patient</TH>
                <TH>Age / Gender</TH>
                <TH>Planned Procedure</TH>
                <TH>Assigned Surgeon</TH>
                <TH>Next Surgery</TH>
                <TH>Status</TH>
                <TH className="text-right">Action</TH>
              </TR>
            </THead>
            <TBody>
              {pagedPatients.map((patient) => {
                const patientCases = cases
                  .filter((c) => c.patientId === patient.id)
                  .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
                const nextCase = patientCases.find((c) => c.status === "scheduled" || c.status === "in_progress") ?? patientCases[0];

                return (
                  <TR key={patient.id}>
                    <TD>
                      <Link
                        href={`/patients/${patient.id}`}
                        className="font-semibold text-[#e8e3da] hover:text-[#0059bb] flex items-center gap-3"
                      >
                        <Avatar name={patient.name} size="sm" />
                        <div>
                          <span className="block font-sans">{patient.name}</span>
                          <span className="font-mono text-[10px] text-[#65625c] tabular-nums font-normal">{patient.id}</span>
                        </div>
                      </Link>
                      {patient.allergies.length > 0 && (
                        <div className="mt-1 flex items-center gap-1">
                          <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#f26a4b]">
                            ⚠ {patient.allergies.length} {patient.allergies.length === 1 ? "Allergy" : "Allergies"}
                          </span>
                        </div>
                      )}
                    </TD>
                    <TD className="text-[#8e8a83] tabular-nums font-mono text-xs">
                      {ageFromDob(patient.dob)} yrs · {patient.gender} ({patient.bloodGroup})
                    </TD>
                    <TD>
                      {nextCase ? (
                        <div>
                          <p className="font-medium text-[#e8e3da] text-xs truncate max-w-[200px] font-sans">{nextCase.procedure}</p>
                          <p className="font-mono text-[10px] text-[#006670] mt-0.5">{nextCase.orRoom}</p>
                        </div>
                      ) : (
                        <span className="text-[#65625c] text-xs font-sans">No active procedure</span>
                      )}
                    </TD>
                    <TD className="text-[#8e8a83] text-xs font-sans">
                      {nextCase?.surgeon ?? "Unassigned"}
                    </TD>
                    <TD>
                      {nextCase ? (
                        <div className="tabular-nums font-mono text-xs">
                          <p className="text-[#e8e3da]">{formatDate(nextCase.scheduledAt)}</p>
                          <p className="text-[11px] text-[#8e8a83]">{formatTime(nextCase.scheduledAt)}</p>
                        </div>
                      ) : (
                        <span className="text-[#65625c] text-xs font-mono">—</span>
                      )}
                    </TD>
                    <TD>
                      <PatientStatusBadge status={patient.status} />
                    </TD>
                    <TD className="text-right">
                      <ButtonLink
                        href={`/patients/${patient.id}`}
                        variant="secondary"
                        size="sm"
                        className="rounded-xl px-3"
                      >
                        View Chart
                      </ButtonLink>
                    </TD>
                  </TR>
                );
              })}
              {pagedPatients.length === 0 && (
                <TR>
                  <TD colSpan={7} className="py-12 text-center">
                    <EmptyState
                      icon={<RxPerson className="h-6 w-6" />}
                      title="No patients found"
                      description="No patient records match the applied search query."
                      action={
                        <Button
                          variant="secondary"
                          size="sm"
                          className="rounded-xl"
                          onClick={() => {
                            setQuery("");
                            setStatus("all");
                            setSort("updated");
                          }}
                        >
                          Clear Search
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
              of <span className="font-semibold text-[#e8e3da]">{filtered.length}</span> patients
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
