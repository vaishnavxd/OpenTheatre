"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  RxActivityLog,
  RxCalendar,
  RxChatBubble,
  RxCheck,
  RxCheckCircled,
  RxChevronRight,
  RxClock,
  RxCross2,
  RxEnvelopeClosed,
  RxExclamationTriangle,
  RxEyeOpen,
  RxLockClosed,
  RxPencil1,
  RxPerson,
  RxPlus,
  RxReader,
  RxReload,
  RxTrash,
  RxUpload,
} from "react-icons/rx";
import {
  CaseStatusBadge,
  DocumentStatusBadge,
  PatientStatusBadge,
  SeverityBadge,
} from "@/components/shared/status";
import { useAppData } from "@/lib/store";
import { ageFromDob, formatDate, formatDateTime, formatTime, localId, nowIso } from "@/lib/utils";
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
  Select,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useToast,
} from "@/components/ui";
import type { ConditionStatus, PatientDocument, PatientStatus } from "@/types";

const conditionTone: Record<ConditionStatus, string> = {
  managed: "bg-[#006670]/15 text-[#006670] border border-[#006670]/30",
  controlled: "bg-[#10b981]/15 text-[#10b981] border border-[#10b981]/30",
  monitoring: "bg-amber-500/15 text-amber-400 border border-amber-500/30",
  resolved: "bg-white/[0.04] text-[#8e8a83] border border-[#28292e]",
};

export default function PatientDetailPage() {
  const params = useParams<{ patientId: string }>();
  const patientId = params.patientId;
  const router = useRouter();
  const { patientById, updatePatient, cases, events } = useAppData();
  const { toast } = useToast();

  const patient = patientById(patientId);
  const patientCases = cases
    .filter((item) => item.patientId === patientId)
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());

  const patientEvents = events.filter((e) => e.patientId === patientId);

  const [activeTab, setActiveTab] = useState("overview");
  const [editOpen, setEditOpen] = useState(false);
  const [phone, setPhone] = useState(patient?.phone ?? "");
  const [email, setEmail] = useState(patient?.email ?? "");
  const [status, setStatus] = useState<PatientStatus>(patient?.status ?? "active");
  const [previewDoc, setPreviewDoc] = useState<PatientDocument | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const openEdit = () => {
    if (!patient) return;
    setPhone(patient.phone);
    setEmail(patient.email);
    setStatus(patient.status);
    setEditOpen(true);
  };

  const saveEdit = () => {
    if (!patient) return;
    updatePatient(patient.id, { phone, email, status });
    setEditOpen(false);
    toast({
      title: "Patient Record Updated",
      description: `${patient.name} contact and status updated.`,
      tone: "success",
    });
  };

  const uploadDocument = (file: File | undefined) => {
    if (!patient || !file) return;
    const document: PatientDocument = {
      id: localId("DOC"),
      name: file.name,
      uploadedAt: nowIso(),
      sizeKb: Math.max(1, Math.round(file.size / 1024)),
      status: "extracted",
      extractedSummary: "AI text extraction completed: Pre-operative blood chemistry normal, ECG sinus rhythm with left ventricular hypertrophy.",
    };
    updatePatient(patient.id, { documents: [document, ...patient.documents] });
    toast({
      title: "Document Uploaded & Parsed",
      description: `${file.name} simulated text extraction completed. Unverified until clinician sign-off.`,
      tone: "info",
    });
  };

  const removeDocument = (docId: string) => {
    if (!patient) return;
    updatePatient(patient.id, {
      documents: patient.documents.filter((d) => d.id !== docId),
    });
    toast({ title: "Document Removed", description: "Record removed from demo index." });
  };

  const verifyDocument = (docId: string) => {
    if (!patient) return;
    updatePatient(patient.id, {
      documents: patient.documents.map((d) => (d.id === docId ? { ...d, status: "verified" } : d)),
    });
    setPreviewDoc(null);
    toast({
      title: "Document Verified",
      description: "Clinician confirmed AI extracted clinical metrics into official record.",
      tone: "success",
    });
  };

  const generateBriefing = () => {
    if (!patient) return;
    const age = ageFromDob(patient.dob);
    const allergies = patient.allergies.length
      ? patient.allergies.map((item) => `${item.allergen} (${item.severity})`).join(", ")
      : "No known adverse drug reactions";
    const conditions = patient.conditions.length
      ? patient.conditions.map((item) => item.name).join(", ")
      : "No chronic conditions documented";
    const medications = patient.medications.filter((item) => item.active).length;

    updatePatient(patient.id, {
      aiBriefing: {
        summary: `${patient.name}, ${age}-year-old ${patient.gender.toLowerCase()}, blood group ${patient.bloodGroup}. Allergies: ${allergies}. Comorbidities: ${conditions}. ${medications} active regular medications. Pre-operative checklist and airway assessment recommended prior to induction.`,
        generatedAt: nowIso(),
        reviewed: false,
      },
    });
    toast({ title: "AI Briefing Generated", description: "Synthetic briefing ready for surgical review.", tone: "info" });
  };

  if (!patient) {
    return (
      <div className="mx-auto mt-12 max-w-lg rounded-2xl bg-[#18191d] p-8 text-center border border-[#28292e]">
        <RxReader className="mx-auto h-8 w-8 text-[#8e8a83]" aria-hidden="true" />
        <h1 className="mt-3 font-newsreader italic text-2xl text-[#e8e3da]">Patient not found</h1>
        <p className="mt-1 text-sm text-[#8e8a83]">
          No demonstration record exists for ID <span className="text-[#0059bb] font-mono">{patientId}</span>.
        </p>
        <ButtonLink href="/patients" size="sm" className="mt-5">
          Back to Patients
        </ButtonLink>
      </div>
    );
  }

  const age = ageFromDob(patient.dob);
  const hasSevereAllergy = patient.allergies.some((allergy) => allergy.severity === "severe");

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      {/* Back button & top bar */}
      <div className="flex items-center justify-between">
        <Link
          href="/patients"
          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#8e8a83] hover:text-[#e8e3da] transition-colors"
        >
          <RxChevronRight className="rotate-180 h-3.5 w-3.5" /> Back to Patients
        </Link>
        <div className="flex items-center gap-2.5">
          <Button variant="secondary" size="sm" onClick={openEdit}>
            <RxPencil1 className="mr-1.5 h-3.5 w-3.5" /> Edit Record
          </Button>
          <ButtonLink href="/surgical-cases/new" size="sm" variant="primary">
            <RxPlus className="mr-1.5 h-3.5 w-3.5" /> Schedule Surgery
          </ButtonLink>
        </div>
      </div>

      {/* Patient Identity Header */}
      <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <Avatar name={patient.name} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-newsreader italic text-3xl md:text-4xl text-[#e8e3da]">{patient.name}</h1>
                <PatientStatusBadge status={patient.status} />
                <Badge variant="neutral" className="font-mono">
                  {patient.id}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-[#8e8a83]">
                {age} yrs · Born {formatDate(patient.dob)} · {patient.gender} · Blood Group:{" "}
                <span className="font-mono font-bold text-[#e8e3da]">{patient.bloodGroup}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[#8e8a83] border-t border-[#28292e] pt-4 md:border-t-0 md:pt-0">
            <div>
              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#8e8a83]">Phone</span>
              <span className="font-medium text-[#e8e3da] flex items-center gap-1.5 mt-0.5">
                <RxChatBubble className="h-3.5 w-3.5 text-[#006670]" /> {patient.phone}
              </span>
            </div>
            <div>
              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#8e8a83]">Email</span>
              <span className="font-medium text-[#e8e3da] flex items-center gap-1.5 mt-0.5">
                <RxEnvelopeClosed className="h-3.5 w-3.5 text-[#006670]" /> {patient.email}
              </span>
            </div>
            <div>
              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#8e8a83]">Active Cases</span>
              <span className="font-mono font-bold text-[#0059bb] mt-0.5 block">{patientCases.length} scheduled</span>
            </div>
          </div>
        </div>
      </div>

      {/* Allergy Alert Banner */}
      {patient.allergies.length > 0 ? (
        <div className="rounded-2xl bg-[#f26a4b]/10 p-4 border border-[#f26a4b]/30">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#f26a4b]">
              <RxExclamationTriangle className="h-4 w-4" />
              <span>{hasSevereAllergy ? "HIGH-RISK ALLERGY WARNING" : "DOCUMENTED ALLERGIES"}</span>
            </div>
            <div className="flex flex-1 flex-wrap items-center gap-2">
              {patient.allergies.map((allergy) => (
                <div
                  key={allergy.id}
                  className="flex items-center gap-1.5 rounded-full bg-[#18191d] border border-[#28292e] px-3 py-1 text-xs"
                >
                  <span className="font-semibold text-[#e8e3da]">{allergy.allergen}</span>
                  <SeverityBadge severity={allergy.severity} />
                  <span className="font-mono text-[11px] text-[#8e8a83]">({allergy.reaction})</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-2xl bg-[#141519] border border-[#28292e] p-3 text-xs text-[#8e8a83]">
          <RxCheck className="h-4 w-4 text-[#10b981]" />
          <span>No known drug or environmental allergies on record.</span>
        </div>
      )}

      {/* Tabs Interface */}
      <Tabs defaultValue="overview" value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="history">Medical History</TabsTrigger>
          <TabsTrigger value="cases">Surgical Cases ({patientCases.length})</TabsTrigger>
          <TabsTrigger value="documents">Documents ({patient.documents.length})</TabsTrigger>
          <TabsTrigger value="activity">Activity & Audit</TabsTrigger>
        </TabsList>

        {/* TAB 1: OVERVIEW */}
        <TabsContent value="overview">
          <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
            <div className="space-y-6">
              {/* AI Briefing */}
              <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e] space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-newsreader italic text-xl text-[#e8e3da]">Pre-Operative Briefing</h3>
                    <p className="text-xs text-[#8e8a83]">Clinical summary synthesized from chart history and medications</p>
                  </div>
                  {patient.aiBriefing && (
                    <Badge variant={patient.aiBriefing.reviewed ? "success" : "warning"} dot>
                      {patient.aiBriefing.reviewed ? "Clinician Verified" : "Awaiting Verification"}
                    </Badge>
                  )}
                </div>

                {patient.aiBriefing ? (
                  <div className="rounded-xl bg-[#141519] border border-[#28292e] p-4 space-y-3">
                    <p className="text-xs leading-relaxed text-[#e8e3da]">
                      {patient.aiBriefing.summary}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#28292e] pt-3 text-[11px] text-[#8e8a83]">
                      <span className="flex items-center gap-1.5 font-mono text-[10px]">
                        <RxClock className="h-3 w-3" /> Generated {formatDateTime(patient.aiBriefing.generatedAt)}
                      </span>
                      <div className="flex items-center gap-2">
                        {!patient.aiBriefing.reviewed && (
                          <Button
                            variant="primary"
                            size="sm"
                            className="h-7 text-xs"
                            onClick={() => {
                              updatePatient(patient.id, {
                                aiBriefing: { ...patient.aiBriefing!, reviewed: true },
                              });
                              toast({
                                title: "Briefing Verified",
                                description: "Marked pre-op briefing as reviewed by clinician.",
                                tone: "success",
                              });
                            }}
                          >
                            <RxCheck className="mr-1" /> Mark Clinician Reviewed
                          </Button>
                        )}
                        <Button variant="secondary" size="sm" className="h-7 text-xs" onClick={generateBriefing}>
                          <RxReload className="mr-1" /> Regenerate
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <EmptyState
                    icon={<RxReader className="h-5 w-5" />}
                    title="No briefing generated"
                    description="Create an instant pre-op briefing from patient history and medications."
                    action={
                      <Button variant="secondary" size="sm" onClick={generateBriefing}>
                        <RxReload className="mr-1.5" /> Generate Briefing
                      </Button>
                    }
                  />
                )}
                <p className="font-mono text-[10px] text-[#8e8a83]">
                  Safety Notice: Pre-operative briefings are generated for demonstration purposes only. Clinical decision-making must rely on primary source documents.
                </p>
              </div>

              {/* Quick Summary of Conditions & Meds */}
              <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e]">
                <h3 className="font-newsreader italic text-xl text-[#e8e3da] mb-1">Clinical Snapshot</h3>
                <p className="text-xs text-[#8e8a83] mb-4">Immediate surgical clearance indicators</p>
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl bg-[#141519] border border-[#28292e]">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83]">Active Conditions</span>
                    <p className="font-newsreader italic text-3xl text-[#e8e3da] mt-1">{patient.conditions.length}</p>
                    <p className="text-[11px] text-[#8e8a83] mt-1 truncate">
                      {patient.conditions.map((c) => c.name).join(", ") || "None"}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#141519] border border-[#28292e]">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83]">Prescribed Medications</span>
                    <p className="font-newsreader italic text-3xl text-[#e8e3da] mt-1">
                      {patient.medications.filter((m) => m.active).length}
                    </p>
                    <p className="text-[11px] text-[#8e8a83] mt-1 truncate">
                      {patient.medications.filter((m) => m.active).map((m) => m.name).join(", ") || "None"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar Overview Column */}
            <div className="space-y-6">
              <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e]">
                <h3 className="font-newsreader italic text-xl text-[#e8e3da] mb-3">Scheduled Procedures</h3>
                {patientCases.length === 0 ? (
                  <p className="text-xs text-[#8e8a83] py-2">No procedures currently booked.</p>
                ) : (
                  <div className="space-y-2.5">
                    {patientCases.map((c) => (
                      <Link
                        key={c.id}
                        href={`/surgical-cases/${c.id}`}
                        className="block p-3.5 rounded-xl bg-[#141519] border border-[#28292e] hover:border-[#383a42] transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-[#e8e3da] truncate">{c.procedure}</span>
                          <CaseStatusBadge status={c.status} />
                        </div>
                        <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-[#8e8a83]">
                          <span>{formatDate(c.scheduledAt)}</span>
                          <span className="text-[#006670] font-bold">{c.orRoom}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e]">
                <h3 className="font-newsreader italic text-xl text-[#e8e3da] mb-3">Next of Kin & Emergency</h3>
                <div className="space-y-2.5 text-xs text-[#8e8a83]">
                  <div className="flex justify-between py-1.5 border-b border-[#28292e]">
                    <span>Emergency Contact</span>
                    <span className="text-[#e8e3da]">Primary Caregiver</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-[#28292e]">
                    <span>Consent on File</span>
                    <span className="text-[#10b981] font-medium">Verified Signed</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-[#28292e]">
                    <span>Biometric Verification</span>
                    <span className="text-[#0059bb] font-medium">Wristband Matched</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* TAB 2: MEDICAL HISTORY */}
        <TabsContent value="history">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e]">
              <h3 className="font-newsreader italic text-xl text-[#e8e3da] mb-1">Diagnosed Medical Conditions</h3>
              <p className="text-xs text-[#8e8a83] mb-4">Active and past comorbidities</p>
              <ul className="space-y-2">
                {patient.conditions.map((cond) => (
                  <li
                    key={cond.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#141519] border border-[#28292e]"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#e8e3da]">{cond.name}</p>
                      <p className="font-mono text-[11px] text-[#8e8a83]">Diagnosed: {formatDate(cond.diagnosedAt)}</p>
                    </div>
                    <span className={`font-mono text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${conditionTone[cond.status]}`}>
                      {cond.status}
                    </span>
                  </li>
                ))}
                {patient.conditions.length === 0 && (
                  <p className="text-xs text-[#8e8a83] py-4 text-center">No conditions recorded.</p>
                )}
              </ul>
            </div>

            <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e]">
              <h3 className="font-newsreader italic text-xl text-[#e8e3da] mb-1">Past Surgical Interventions</h3>
              <p className="text-xs text-[#8e8a83] mb-4">Previous operative notes and complications</p>
              <ul className="space-y-2">
                {patient.pastSurgeries.map((surg) => (
                  <li
                    key={surg.id}
                    className="p-3 rounded-xl bg-[#141519] border border-[#28292e] flex items-center justify-between"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#e8e3da]">{surg.procedure}</p>
                      <p className="text-[11px] text-[#8e8a83]">Surgeon: {surg.surgeon}</p>
                    </div>
                    <span className="font-mono text-[11px] text-[#8e8a83]">{formatDate(surg.date)}</span>
                  </li>
                ))}
                {patient.pastSurgeries.length === 0 && (
                  <p className="text-xs text-[#8e8a83] py-4 text-center">No prior surgeries reported.</p>
                )}
              </ul>
            </div>

            <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e] md:col-span-2">
              <h3 className="font-newsreader italic text-xl text-[#e8e3da] mb-4">Active Therapeutics & Medications</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#28292e] font-mono text-[10px] uppercase tracking-wider text-[#8e8a83]">
                      <th className="pb-3">Medication</th>
                      <th className="pb-3">Dose</th>
                      <th className="pb-3">Frequency</th>
                      <th className="pb-3">Route</th>
                      <th className="pb-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#28292e]">
                    {patient.medications.map((med) => (
                      <tr key={med.id}>
                        <td className="py-3 font-medium text-[#e8e3da]">{med.name}</td>
                        <td className="py-3 text-[#8e8a83]">{med.dose}</td>
                        <td className="py-3 text-[#8e8a83]">{med.frequency}</td>
                        <td className="py-3 text-[#8e8a83]">{med.route}</td>
                        <td className="py-3 text-right">
                          <Badge variant={med.active ? "success" : "neutral"}>
                            {med.active ? "Active" : "Held Pre-Op"}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                    {patient.medications.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-4 text-center text-[#8e8a83]">
                          No medications documented.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* TAB 3: SURGICAL CASES */}
        <TabsContent value="cases">
          <div className="rounded-2xl bg-[#18191d] border border-[#28292e] overflow-hidden">
            <div className="p-6 flex items-center justify-between border-b border-[#28292e]">
              <div>
                <h3 className="font-newsreader italic text-xl text-[#e8e3da]">Theatre Case History</h3>
                <p className="text-xs text-[#8e8a83]">Associated surgical procedures, operative episodes, and theatre assignments.</p>
              </div>
              <ButtonLink href="/surgical-cases/new" size="sm" variant="primary">
                <RxPlus className="mr-1" /> New Case
              </ButtonLink>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#28292e] font-mono text-[10px] uppercase tracking-wider text-[#8e8a83]">
                    <th className="p-4">Case ID</th>
                    <th className="p-4">Procedure</th>
                    <th className="p-4">Surgeon</th>
                    <th className="p-4">Theatre Suite</th>
                    <th className="p-4">Scheduled Time</th>
                    <th className="p-4">Checklist</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#28292e]">
                  {patientCases.map((c) => {
                    const checklistComplete = c.checklist.filter((item) => item.completed).length;
                    return (
                      <tr key={c.id} className="hover:bg-[#141519] transition-colors">
                        <td className="p-4 font-mono font-bold text-[#0059bb]">{c.id}</td>
                        <td className="p-4 font-medium text-[#e8e3da]">{c.procedure}</td>
                        <td className="p-4 text-[#8e8a83]">{c.surgeon}</td>
                        <td className="p-4 font-mono font-semibold text-[#006670]">{c.orRoom}</td>
                        <td className="p-4 font-mono text-[#8e8a83]">{formatDateTime(c.scheduledAt)}</td>
                        <td className="p-4 font-mono text-[11px] text-[#8e8a83]">
                          {checklistComplete}/{c.checklist.length} items
                        </td>
                        <td className="p-4">
                          <CaseStatusBadge status={c.status} />
                        </td>
                        <td className="p-4 text-right">
                          <ButtonLink href={`/surgical-cases/${c.id}`} variant="secondary" size="sm">
                            Open Case
                          </ButtonLink>
                        </td>
                      </tr>
                    );
                  })}
                  {patientCases.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-[#8e8a83]">
                        No surgical cases recorded for this patient.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* TAB 4: DOCUMENTS & AI EXTRACTION */}
        <TabsContent value="documents">
          <div className="space-y-6">
            <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e]">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-newsreader italic text-xl text-[#e8e3da]">Clinical Document Upload & Intelligent OCR</h3>
                  <p className="text-xs text-[#8e8a83]">Upload referral letters, lab blood panels, MRI imaging notes (PDF format).</p>
                </div>
                <Button size="sm" variant="primary" onClick={() => fileRef.current?.click()}>
                  <RxUpload className="mr-1.5" /> Upload PDF
                </Button>
              </div>

              <div
                onClick={() => fileRef.current?.click()}
                className="cursor-pointer rounded-2xl border-2 border-dashed border-[#28292e] hover:border-[#0059bb] bg-[#141519] p-8 text-center transition-all"
              >
                <RxUpload className="mx-auto h-8 w-8 text-[#0059bb]" />
                <p className="mt-2 text-xs font-semibold text-[#e8e3da]">
                  Click to select or drag and drop pre-operative PDFs here
                </p>
                <p className="mt-1 font-mono text-[11px] text-[#8e8a83]">
                  Accepts PDF files up to 25 MB. Text extraction occurs automatically via mock AI.
                </p>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="application/pdf"
                className="sr-only"
                onChange={(e) => {
                  uploadDocument(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>

            {/* Document List */}
            <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e]">
              <h3 className="font-newsreader italic text-xl text-[#e8e3da] mb-1">Ingested Records & Extraction Status</h3>
              <p className="text-xs text-[#8e8a83] mb-4">All documents require clinician confirmation before entering the medical record.</p>

              <div className="space-y-3">
                {patient.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-4 rounded-xl bg-[#141519] border border-[#28292e] space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0059bb]/15 border border-[#0059bb]/30 text-[#0059bb] shrink-0">
                          <RxReader className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#e8e3da] truncate">{doc.name}</p>
                          <p className="font-mono text-[11px] text-[#8e8a83]">
                            {doc.sizeKb} KB · Uploaded {formatDate(doc.uploadedAt)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <DocumentStatusBadge status={doc.status} />
                        <Button
                          variant="secondary"
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => setPreviewDoc(doc)}
                        >
                          <RxEyeOpen className="mr-1" /> Preview Extracted Data
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-[#f26a4b] hover:bg-[#f26a4b]/10"
                          onClick={() => removeDocument(doc.id)}
                        >
                          <RxTrash className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* AI Extraction Preview */}
                    {doc.extractedSummary && (
                      <div className="rounded-xl bg-[#18191d] border border-[#28292e] p-3 text-xs">
                        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#006670] mb-1.5">
                          <span>Simulated AI Extraction (Confidence: 94%)</span>
                          {doc.status === "verified" ? (
                            <span className="text-[#10b981] flex items-center gap-1 font-bold">
                              <RxCheck className="h-3 w-3" /> Clinician Verified
                            </span>
                          ) : (
                            <span className="text-amber-400 flex items-center gap-1 font-bold">
                              <RxExclamationTriangle className="h-3 w-3" /> Unverified Draft
                            </span>
                          )}
                        </div>
                        <p className="text-[#8e8a83] leading-relaxed">{doc.extractedSummary}</p>
                        {doc.status !== "verified" && (
                          <div className="mt-2.5 flex items-center justify-between pt-2.5 border-t border-[#28292e]">
                            <span className="font-mono text-[10px] text-[#8e8a83]">
                              Safety protocol: Manually confirm extraction against original scan.
                            </span>
                            <Button
                              variant="primary"
                              size="sm"
                              className="h-6 text-[10px] px-2.5"
                              onClick={() => verifyDocument(doc.id)}
                            >
                              Confirm & Verify
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}

                {patient.documents.length === 0 && (
                  <p className="text-center text-xs text-[#8e8a83] py-8">
                    No documents uploaded yet. Upload MRI scans or laboratory PDFs above.
                  </p>
                )}
              </div>
            </div>
          </div>
        </TabsContent>

        {/* TAB 5: ACTIVITY & AUDIT */}
        <TabsContent value="activity">
          <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e]">
            <h3 className="font-newsreader italic text-xl text-[#e8e3da] mb-1">Audit Log & Patient Timeline</h3>
            <p className="text-xs text-[#8e8a83] mb-6">Complete chronological trace of all admissions, edits, and clinical actions.</p>

            <div className="space-y-4">
              <div className="flex items-start gap-3.5 text-xs border-l-2 border-[#0059bb] pl-4 py-1">
                <RxCheckCircled className="h-4 w-4 text-[#0059bb] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#e8e3da]">Record Hydrated / Verified</p>
                  <p className="text-[#8e8a83] text-[11px]">Demographic & allergy profile accessed in session.</p>
                  <p className="text-[10px] text-[#8e8a83] font-mono mt-0.5">{formatDateTime(patient.updatedAt)}</p>
                </div>
              </div>

              {patient.documents.map((d) => (
                <div key={d.id} className="flex items-start gap-3.5 text-xs border-l-2 border-[#28292e] pl-4 py-1">
                  <RxReader className="h-4 w-4 text-[#8e8a83] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#e8e3da]">Document Processed: {d.name}</p>
                    <p className="text-[#8e8a83] text-[11px]">
                      Status: {d.status === "verified" ? "Confirmed by clinician" : "AI text extraction completed"}
                    </p>
                    <p className="text-[10px] text-[#8e8a83] font-mono mt-0.5">{formatDateTime(d.uploadedAt)}</p>
                  </div>
                </div>
              ))}

              {patientCases.map((c) => (
                <div key={c.id} className="flex items-start gap-3.5 text-xs border-l-2 border-[#006670] pl-4 py-1">
                  <RxCalendar className="h-4 w-4 text-[#006670] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#e8e3da]">Surgery Scheduled: {c.procedure}</p>
                    <p className="text-[#8e8a83] text-[11px]">Booked for {c.orRoom} under {c.surgeon}.</p>
                    <p className="text-[10px] text-[#8e8a83] font-mono mt-0.5">{formatDateTime(c.scheduledAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Document Preview & Verification Dialog */}
      {previewDoc && (
        <Dialog
          open={Boolean(previewDoc)}
          onOpenChange={(open) => !open && setPreviewDoc(null)}
          title={`Document Preview: ${previewDoc.name}`}
          description={`Size: ${previewDoc.sizeKb} KB · Ingested ${formatDate(previewDoc.uploadedAt)}`}
          size="lg"
          footer={
            <div className="flex items-center justify-between w-full">
              <Button variant="ghost" size="sm" onClick={() => setPreviewDoc(null)}>
                Close Preview
              </Button>
              {previewDoc.status !== "verified" ? (
                <Button variant="primary" size="sm" onClick={() => verifyDocument(previewDoc.id)}>
                  <RxCheck className="mr-1.5" /> Verify & Incorporate into Record
                </Button>
              ) : (
                <span className="font-mono text-xs text-[#10b981] font-bold flex items-center gap-1.5">
                  <RxCheckCircled /> Verified by Clinician
                </span>
              )}
            </div>
          }
        >
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#141519] border border-[#28292e] p-6 text-xs leading-relaxed text-[#8e8a83]">
              <div className="border-b border-[#28292e] pb-3 mb-3 text-[#e8e3da] flex justify-between font-mono text-[11px]">
                <span>ST. MARTIN&apos;S TEACHING HOSPITAL · PATHOLOGY & RADIOLOGY</span>
                <span className="text-[#f26a4b] font-bold">CONFIDENTIAL PHI</span>
              </div>
              <p>PATIENT: {patient.name} ({patient.id})</p>
              <p>DOB: {patient.dob} | BLOOD: {patient.bloodGroup}</p>
              <p className="mt-3 text-[#e8e3da] font-semibold">DIAGNOSTIC FINDINGS SUMMARY:</p>
              <p className="mt-1">{previewDoc.extractedSummary || "Biochemical panel and pre-op clearance tests within normal limits."}</p>
              <p className="mt-2 text-[#f26a4b] font-bold">
                ALLERGY CAUTION: {patient.allergies.map((a) => a.allergen).join(", ") || "NIL"}
              </p>
            </div>

            <div className="rounded-xl bg-[#18191d] border border-[#28292e] p-3.5 text-xs">
              <h4 className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#006670] flex items-center gap-1.5">
                <RxExclamationTriangle /> Human-in-the-Loop Review Standard
              </h4>
              <p className="mt-1 text-[#8e8a83] leading-relaxed">
                Extracted fields have been highlighted above. Please confirm that laboratory results match the certified pathology report before accepting into the patient chart.
              </p>
            </div>
          </div>
        </Dialog>
      )}

      {/* Edit Record Modal */}
      <Dialog
        open={editOpen}
        onOpenChange={setEditOpen}
        title={`Edit Patient: ${patient.name}`}
        description="Update demographic details and active admission status."
        size="md"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={saveEdit}>
              Save Changes
            </Button>
          </div>
        }
      >
        <div className="space-y-4 py-1">
          <Field label="Phone Contact">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} className="bg-[#141519] border-[#28292e] text-[#e8e3da]" />
          </Field>
          <Field label="Email Address">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-[#141519] border-[#28292e] text-[#e8e3da]" />
          </Field>
          <Field label="Admission Status">
            <Select value={status} onChange={(e) => setStatus(e.target.value as PatientStatus)} className="bg-[#141519] border-[#28292e] text-[#e8e3da]">
              <option value="active">Active Outpatient</option>
              <option value="admitted">Admitted Inpatient</option>
              <option value="inactive">Inactive / Discharged</option>
            </Select>
          </Field>
        </div>
      </Dialog>
    </div>
  );
}
