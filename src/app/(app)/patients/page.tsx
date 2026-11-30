"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CalendarClock, ChevronRight, Droplet, Plus, Search, ShieldAlert, Stethoscope } from "lucide-react";
import { ButtonLink } from "@/components/ui";
import { useAppData } from "@/lib/store";
import { ageFromDob, cn, formatDate, formatTime } from "@/lib/utils";
import type { Patient, SurgicalCase } from "@/types";

const FILTERS = [["all", "All"], ["in_surgery", "In surgery"], ["admitted", "Admitted"], ["active", "Outpatients"]] as const;
type Filter = (typeof FILTERS)[number][0];

const initials = (name: string) => name.split(" ").map((w) => w[0]).slice(0, 2).join("");
const CASE_LABEL: Record<SurgicalCase["status"], string> = { in_progress: "In surgery now", scheduled: "Next operation", completed: "Last operation", cancelled: "Cancelled" };

export default function PatientsPage() {
  const { patients, cases } = useAppData();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  // each patient's case that matters most right now: the running one, else the next booked, else the latest
  const caseOf = useMemo(() => {
    const rank = { in_progress: 0, scheduled: 1, completed: 2, cancelled: 3 } as const;
    const m = new Map<string, SurgicalCase>();
    for (const c of [...cases].sort((a, b) => rank[a.status] - rank[b.status] || a.scheduledAt.localeCompare(b.scheduledAt)))
      if (!m.has(c.patientId)) m.set(c.patientId, c);
    return m;
  }, [cases]);

  const term = query.trim().toLowerCase();
  const shown = patients.filter((p) => {
    const c = caseOf.get(p.id);
    const hit = !term || [p.name, p.id, p.mrn ?? "", c?.procedure ?? "", c?.surgeon ?? "", ...p.conditions.map((x) => x.name)].some((s) => s.toLowerCase().includes(term));
    const f = filter === "all" || (filter === "in_surgery" ? c?.status === "in_progress" : p.status === filter);
    return hit && f;
  });
  const count = (f: Filter) => patients.filter((p) => f === "all" || (f === "in_surgery" ? caseOf.get(p.id)?.status === "in_progress" : p.status === f)).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">Patients</h1>
          <p className="mt-1 text-ink-2">{patients.length} patient{patients.length === 1 ? "" : "s"} under the surgical team</p>
        </div>
        <ButtonLink href="/patients/new"><Plus className="h-4 w-4" aria-hidden="true" /> Add patient</ButtonLink>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-64 flex-1">
          <span className="sr-only">Search patients</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, ID, procedure or condition"
            className="h-11 w-full rounded-xl border border-line bg-surface pl-10 pr-4 text-ink placeholder:text-ink-3 focus:border-accent/60 focus:outline-none" />
        </label>
        <div role="tablist" aria-label="Filter patients" className="flex gap-1 rounded-xl border border-line bg-surface p-1">
          {FILTERS.map(([k, l]) => (
            <button key={k} role="tab" aria-selected={filter === k} onClick={() => setFilter(k)}
              className={cn("rounded-lg px-3 py-1.5 text-sm", filter === k ? "bg-inset font-medium text-ink" : "text-ink-2 hover:text-ink")}>
              {l} <span className="text-ink-3">{count(k)}</span>
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line p-10 text-center text-ink-2">No patient matches. Try another name, or clear the filter.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {shown.map((p) => <PatientCard key={p.id} p={p} c={caseOf.get(p.id)} />)}
        </ul>
      )}
    </div>
  );
}

function PatientCard({ p, c }: { p: Patient; c?: SurgicalCase }) {
  const live = c?.status === "in_progress";
  return (
    <li>
      <Link href={`/patients/${p.id}`} className={cn("group flex h-full flex-col rounded-2xl border bg-surface p-5 transition-colors hover:border-accent/50", live ? "border-accent/40" : "border-line")}>
        <div className="flex items-start gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent/15 text-base font-semibold text-accent" aria-hidden="true">{initials(p.name)}</span>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 text-lg font-semibold">
              <span className="truncate">{p.name}</span>
              {live && <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-ok/15 px-2 py-0.5 text-xs font-medium text-ok-ink"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ok" />In surgery</span>}
            </p>
            <p className="mt-0.5 text-sm text-ink-2">
              {ageFromDob(p.dob)} y · {p.gender} · <Droplet className="inline h-3.5 w-3.5 align-[-2px] text-critical" aria-hidden="true" /> {p.bloodGroup}{p.weightKg ? ` · ${p.weightKg} kg` : ""}
            </p>
            <p className="mt-0.5 font-mono text-xs text-ink-3">{p.mrn ?? p.id}</p>
          </div>
          <ChevronRight className="mt-1 h-5 w-5 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {p.allergies.length === 0 && <span className="rounded-full border border-line px-2.5 py-1 text-xs text-ink-2">No known allergies</span>}
          {p.allergies.map((a) => (
            <span key={a.id} className={cn("flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium", a.severity === "severe" ? "bg-critical/15 text-critical" : "bg-warn/15 text-warn-ink")}>
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" /> {a.allergen}{a.severity === "severe" ? ", severe" : ""}
            </span>
          ))}
          {p.conditions.slice(0, 2).map((x) => <span key={x.id} className="rounded-full bg-inset px-2.5 py-1 text-xs text-ink-2">{x.name}</span>)}
        </div>

        {c && (
          <div className="mt-auto pt-4">
            <div className="flex items-center gap-3 rounded-xl bg-inset px-4 py-3">
              {live ? <Stethoscope className="h-5 w-5 shrink-0 text-ok" aria-hidden="true" /> : <CalendarClock className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />}
              <div className="min-w-0">
                <p className="text-xs text-ink-3">{CASE_LABEL[c.status]}</p>
                <p className="truncate text-sm font-medium">{c.procedure}</p>
                <p className="text-xs text-ink-2">{formatDate(c.scheduledAt)}, {formatTime(c.scheduledAt)} · {c.orRoom} · {c.surgeon}</p>
              </div>
            </div>
          </div>
        )}
      </Link>
    </li>
  );
}
