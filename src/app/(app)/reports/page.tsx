"use client";

import Link from "next/link";
import { useState } from "react";
import {
  RxActivityLog,
  RxArrowTopRight,
  RxBarChart,
  RxCheckCircled,
  RxClock,
  RxDesktop,
  RxDownload,
  RxMixerVertical,
  RxReader,
} from "react-icons/rx";
import { PageHeader } from "@/components/layout/page-header";
import { Stat } from "@/components/shared/stat";
import {
  CaseVolumeChart,
  CumulativeMinutesChart,
  DurationTrendChart,
  EventMixChart,
  OrUtilizationChart,
} from "@/components/shared/charts";
import { useAppData } from "@/lib/store";
import { analyticsSeries, HOSPITAL_NAME } from "@/lib/mock-data";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  CardContent,
  CardHeader,
  Progress,
  Select,
  useToast,
} from "@/components/ui";

export default function ReportsPage() {
  const { cases, events, notes, rooms } = useAppData();
  const { toast } = useToast();
  const [dateRange, setDateRange] = useState<"7d" | "30d" | "90d" | "ytd">("7d");

  const completedCases = cases.filter((c) => c.status === "completed");
  const pendingDocs = notes.filter((n) => n.status !== "approved").length;
  const avgDurationMins = 95;
  const avgUtilization = 78;

  // Chart data
  const procedureCategoriesData = [
    { name: "Orthopaedic", value: 42 },
    { name: "General / Lap", value: 28 },
    { name: "Vascular", value: 16 },
    { name: "Trauma Emergency", value: 14 },
  ];

  const orUtilizationData = [
    { room: "OR-1", utilization: 86 },
    { room: "OR-2", utilization: 79 },
    { room: "OR-3", utilization: 74 },
    { room: "OR-4", utilization: 82 },
    { room: "OR-5", utilization: 68 },
  ];

  const caseStatusDistribution = [
    { name: "Completed", value: completedCases.length || 6 },
    { name: "Scheduled", value: cases.filter((c) => c.status === "scheduled").length || 3 },
    { name: "In Progress", value: cases.filter((c) => c.status === "in_progress").length || 1 },
    { name: "Cancelled", value: cases.filter((c) => c.status === "cancelled").length || 1 },
  ];

  const plannedVsActualData = [
    { phase: "Induction", planned: 20, actual: 22 },
    { phase: "Positioning", planned: 15, actual: 18 },
    { phase: "Time-Out", planned: 5, actual: 4 },
    { phase: "Incision", planned: 45, actual: 42 },
    { phase: "Closure", planned: 25, actual: 23 },
    { phase: "Sign-Out", planned: 10, actual: 9 },
  ];

  const handleExportCSV = () => {
    const headers = ["Metric", "Value", "Benchmark", "Variance"];
    const rows = [
      ["Total Surgical Cases", cases.length, "20", "+2"],
      ["Completed Procedures", completedCases.length, "15", "+0"],
      ["Average Procedure Duration", `${avgDurationMins} min`, "90 min", "+5 min"],
      ["Operating Room Fleet Utilization", `${avgUtilization}%`, "75%", "+3%"],
      ["Pending Documentation Queue", pendingDocs, "2", "+1"],
    ];
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ot_copilot_analytics_${dateRange}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "CSV Analytics Exported", description: "Metrics file downloaded." });
  };

  const handleExportPDF = () => {
    window.print();
  };

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto">
      <div className="no-print">
        <PageHeader
          eyebrow="Clinical Analytics & Operations Audit"
          title="Theatre Intelligence Reports"
          description={`Statistical throughput, room utilization, and documentation compliance for ${HOSPITAL_NAME}.`}
          actions={
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-1 rounded-xl bg-[#141519] border border-[#28292e] p-1 text-xs">
                {(["7d", "30d", "90d", "ytd"] as const).map((range) => (
                  <button
                    key={range}
                    type="button"
                    onClick={() => setDateRange(range)}
                    className={`rounded-lg px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider transition-all ${
                      dateRange === range
                        ? "bg-[#0059bb] text-white shadow-md shadow-[#0059bb]/20 font-bold"
                        : "text-[#8e8a83] hover:text-[#e8e3da]"
                    }`}
                  >
                    {range === "7d" ? "7 Days" : range === "30d" ? "30 Days" : range === "90d" ? "Quarter" : "YTD"}
                  </button>
                ))}
              </div>

              <Button variant="secondary" size="md" onClick={handleExportCSV} className="rounded-xl">
                <RxDownload className="mr-1.5 h-4 w-4" /> Export CSV
              </Button>
              <Button variant="secondary" size="md" onClick={handleExportPDF} className="rounded-xl">
                <RxReader className="mr-1.5 h-4 w-4" /> Print PDF
              </Button>
            </div>
          }
        />
      </div>

      {/* KPI Section */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <Stat
          label="Total Surgeries"
          value={cases.length}
          hint="+8% vs. prior period"
          icon={<RxCheckCircled className="h-4 w-4" />}
          tone="navy"
        />
        <Stat
          label="Completed"
          value={completedCases.length}
          hint="100% sign-out cleared"
          icon={<RxCheckCircled className="h-4 w-4" />}
          tone="success"
        />
        <Stat
          label="Avg. Duration"
          value={`${avgDurationMins}m`}
          hint="Within 6% target window"
          icon={<RxClock className="h-4 w-4" />}
          tone="navy"
        />
        <Stat
          label="Suite Occupancy"
          value={`${avgUtilization}%`}
          hint="Target benchmark: 75%"
          icon={<RxDesktop className="h-4 w-4" />}
          tone="teal"
        />
        <Stat
          label="Pending Notes"
          value={pendingDocs}
          hint="Awaiting surgeon review"
          icon={<RxReader className="h-4 w-4" />}
          tone="warning"
        />
      </div>

      {/* Recharts Grid (5 Required Charts) */}
      <div className="grid gap-7 md:grid-cols-2">
        {/* Chart 1: Surgeries Over Time */}
        <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 space-y-4">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">Weekly Volume</p>
            <h3 className="font-newsreader italic text-xl text-[#e8e3da] mt-0.5">Surgeries Over Time</h3>
          </div>
          <div>
            <div className="mb-3 flex items-center justify-between font-mono text-[10px] text-[#8e8a83]">
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#1f2026]" /> Scheduled
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#0059bb]" /> Completed
              </span>
            </div>
            <CaseVolumeChart data={analyticsSeries.weeklyCases} height={210} />
          </div>
        </div>

        {/* Chart 2: Procedures by Category */}
        <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 space-y-4">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">Case Mix</p>
            <h3 className="font-newsreader italic text-xl text-[#e8e3da] mt-0.5">Procedures by Specialty</h3>
          </div>
          <div className="grid grid-cols-2 items-center gap-4">
            <EventMixChart data={procedureCategoriesData} height={200} />
            <div className="space-y-2 text-xs">
              {procedureCategoriesData.map((cat, i) => (
                <div key={i} className="flex justify-between items-center text-[#8e8a83]">
                  <span className="truncate font-sans">{cat.name}</span>
                  <span className="tabular-nums font-mono text-[#e8e3da] font-bold">{cat.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Chart 3: Operating Room Utilization */}
        <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 space-y-4">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">Suite Occupancy</p>
            <h3 className="font-newsreader italic text-xl text-[#e8e3da] mt-0.5">Operating Room Fleet Utilization</h3>
          </div>
          <OrUtilizationChart data={orUtilizationData} height={210} />
        </div>

        {/* Chart 4: Case Status Distribution */}
        <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 space-y-4">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">Operational Flow</p>
            <h3 className="font-newsreader italic text-xl text-[#e8e3da] mt-0.5">Case Status Distribution</h3>
          </div>
          <div className="grid grid-cols-2 items-center gap-4">
            <EventMixChart data={caseStatusDistribution} height={200} />
            <div className="space-y-2 text-xs">
              {caseStatusDistribution.map((st, i) => (
                <div key={i} className="flex justify-between items-center text-[#8e8a83]">
                  <span className="truncate font-sans">{st.name}</span>
                  <span className="tabular-nums font-mono text-[#e8e3da] font-bold">{st.value} cases</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Chart 5: Planned vs. Actual Duration (Span 2 Cols) */}
        <div className="md:col-span-2 rounded-2xl bg-[#18191d] border border-[#28292e] p-6 space-y-4">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">Variance Analysis</p>
            <h3 className="font-newsreader italic text-xl text-[#e8e3da] mt-0.5">Planned vs. Actual Phase Duration</h3>
          </div>
          <div>
            <div className="mb-3 flex items-center justify-between text-xs text-[#8e8a83]">
              <div className="flex items-center gap-4 font-mono text-[10px]">
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-[#1f2026]" /> Planned Target
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-[#0059bb]" /> Actual Recorded Minutes
                </span>
              </div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#006670]">High Correlation (R² = 0.94)</span>
            </div>
            <CumulativeMinutesChart data={plannedVsActualData} height={230} />
          </div>
        </div>
      </div>

      {/* Additional Reports */}
      <div className="grid gap-7 md:grid-cols-2">
        {/* Surgeon Caseload */}
        <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 space-y-4">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">Clinicians</p>
            <h3 className="font-newsreader italic text-xl text-[#e8e3da] mt-0.5">Surgeon Caseload Activity</h3>
          </div>
          <div className="divide-y divide-[#28292e]">
            {[
              { name: "Dr. Amina Haddad", specialty: "Orthopaedics", cases: 14, onTime: "96%" },
              { name: "Mr. Ronald Miller", specialty: "General Surgery", cases: 11, onTime: "91%" },
              { name: "Ms. Sarah Jenkins", specialty: "Vascular", cases: 8, onTime: "94%" },
              { name: "Dr. Marcus Bell", specialty: "Trauma", cases: 6, onTime: "88%" },
            ].map((s, idx) => (
              <div key={idx} className="flex items-center justify-between py-3.5 first:pt-0 last:pb-0">
                <div>
                  <p className="font-semibold text-sm text-[#e8e3da] font-sans">{s.name}</p>
                  <p className="text-xs text-[#8e8a83] font-sans">{s.specialty}</p>
                </div>
                <div className="text-right tabular-nums text-xs">
                  <span className="text-[#e8e3da] font-mono font-bold">{s.cases} procedures</span>
                  <p className="text-[#10b981] font-mono text-[10px] font-bold">{s.onTime} on-time</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Documentation Audit */}
        <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 space-y-4">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">Compliance</p>
            <h3 className="font-newsreader italic text-xl text-[#e8e3da] mt-0.5">Operative Documentation Audit</h3>
          </div>
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-[#141519] border border-[#28292e] space-y-2">
              <div className="flex justify-between">
                <span className="text-[#8e8a83] font-sans">Notes completed same-day</span>
                <span className="tabular-nums font-mono font-bold text-[#10b981]">94.2%</span>
              </div>
              <Progress value={94.2} className="h-2" tone="teal" />
            </div>

            <div className="p-4 rounded-xl bg-[#141519] border border-[#28292e] space-y-2">
              <div className="flex justify-between">
                <span className="text-[#8e8a83] font-sans">Checklist sign-in adherence</span>
                <span className="tabular-nums font-mono font-bold text-[#10b981]">100.0%</span>
              </div>
              <Progress value={100} className="h-2" tone="teal" />
            </div>

            <div className="p-4 rounded-xl bg-[#141519] border border-[#28292e] space-y-2">
              <div className="flex justify-between">
                <span className="text-[#8e8a83] font-sans">Event verification rate</span>
                <span className="tabular-nums font-mono font-bold text-[#f59e0b]">92.5%</span>
              </div>
              <Progress value={92.5} className="h-2" tone="warning" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
