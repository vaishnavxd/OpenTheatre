"use client";

// Patient page: a grid of small cards, each one thing (who, allergies, next operation, conditions, medicines, history,
// contact). Allergies and the next operation come first; colour and shape do the work that long text did before.
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Droplet, FileText, Hash, Mail, Pill, Phone, Plus, Scale, ShieldAlert, Stethoscope, UserRound } from "lucide-react";
import { AppIcon, type AppIconColor } from "@/components/shared/app-icon";
import { Avatar, Badge, Button, ButtonLink, Dialog, Input, Select, useToast } from "@/components/ui";
import { caseReadiness } from "@/lib/readiness";
import { useAppData } from "@/lib/store";
import { ageFromDob, formatDate, formatTime } from "@/lib/utils";
import type { AllergySeverity, ConditionStatus, Patient, PatientStatus } from "@/types";

const STATUS_LABEL: Record<PatientStatus, string> = { admitted: "Admitted", active: "Outpatient", inactive: "Inactive" };
const COND_DOT: Record<ConditionStatus, string> = { managed: "bg-ok", controlled: "bg-accent", monitoring: "bg-warn", resolved: "bg-ink-3" };
const SEV_STYLE: Record<AllergySeverity, string> = { severe: "border-critical/50 bg-critical/15", moderate: "border-warn/40 bg-warn/10", mild: "border-line bg-elevated" };
const PILL_COLORS: AppIconColor[] = ["blue", "purple", "teal", "pink", "orange"];

function Card({ title, icon, action, className = "", children }: { title: string; icon: ReactNode; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={`rounded-xl bg-surface p-4 sm:p-5 ${className}`}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold">{icon}{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Tile({ icon, color, label, value, className = "" }: { icon: ReactNode; color: AppIconColor; label: string; value: ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col justify-between gap-3 rounded-xl bg-surface p-4 ${className}`}>
      <AppIcon color={color} size="md">{icon}</AppIcon>
      <div>
        <p className="font-display text-[26px] font-semibold leading-none tabular-nums">{value}</p>
        <p className="mt-1.5 text-[13px] text-ink-2">{label}</p>
      </div>
    </div>
  );
}

/** Progress ring: how much of the pre-op checklist is done. */
function Ring({ done, total, ok }: { done: number; total: number; ok: boolean }) {
  const r = 30, c = 2 * Math.PI * r, frac = total ? done / total : 0;
  return (
    <div className="relative h-[84px] w-[84px] shrink-0" role="img" aria-label={`${done} of ${total} checklist items done`}>
      <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" stroke="var(--color-line)" strokeWidth="7" />
        <circle cx="40" cy="40" r={r} fill="none" stroke={ok ? "var(--color-ok)" : "var(--color-warn)"} strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="font-display text-[20px] font-semibold leading-none tabular-nums">{done}/{total}</span><span className="mt-0.5 text-[11px] text-ink-3">done</span></div>
    </div>
  );
}

type Adding = "allergy" | "condition" | "medicine" | null;

export default function PatientPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const { patientById, updatePatient, cases } = useAppData();
  const { toast } = useToast();
  const patient = patientById(patientId);
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState<Adding>(null);
  const [f, setF] = useState({ a: "", b: "", c: "", sev: "moderate" as AllergySeverity, st: "managed" as ConditionStatus, phone: "", email: "", status: "active" as PatientStatus });

  if (!patient) {
    return (
      <div className="mx-auto max-w-[640px] py-16 text-center">
        <p className="text-lg font-semibold">No patient with id {patientId}</p>
        <Link href="/patients" className="mt-3 inline-block text-sm text-accent hover:underline">Back to patients</Link>
      </div>
    );
  }

  const mine = cases.filter((c) => c.patientId === patient.id).sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  const next = mine.find((c) => c.status === "scheduled" || c.status === "in_progress");
  const ready = next ? caseReadiness(next) : null;
  const done = next ? next.checklist.filter((i) => i.completed).length : 0;
  const meds = patient.medications.filter((m) => m.active);
  const severe = patient.allergies.some((a) => a.severity === "severe");
  const patch = (p: Partial<Patient>, message: string) => { void updatePatient(patient.id, p); toast({ title: message, tone: "success" }); };

  // the timeline: past surgeries first, then every operation booked in this system
  const timeline = [
    ...patient.pastSurgeries.map((s) => ({ key: s.id, title: s.procedure, when: s.date.slice(0, 4), note: s.surgeon, href: undefined as string | undefined, now: false })),
    ...mine.map((c) => ({ key: c.id, title: c.procedure, when: formatDate(c.scheduledAt), note: c.status === "scheduled" ? "Booked" : c.status.replace("_", " "), href: c.status === "scheduled" ? `/planning/${c.id}` : `/surgical-cases/${c.id}`, now: c.id === next?.id })),
  ];

  function openEdit() { setF((s) => ({ ...s, phone: patient!.phone, email: patient!.email, status: patient!.status })); setEditing(true); }
  function open(kind: Exclude<Adding, null>) { setF((s) => ({ ...s, a: "", b: "", c: "", sev: "moderate", st: "managed" })); setAdding(kind); }
  function saveAdd() {
    if (!adding || f.a.trim().length < 2) return;
    const id = `${adding.slice(0, 2).toUpperCase()}-${f.a.trim().toLowerCase().replace(/\W+/g, "-")}`;
    const today = new Date().toISOString().slice(0, 10);
    if (adding === "allergy") patch({ allergies: [...patient!.allergies, { id, allergen: f.a.trim(), severity: f.sev, reaction: f.b.trim() || "Reaction not recorded", notedAt: today }] }, "Allergy added");
    if (adding === "condition") patch({ conditions: [...patient!.conditions, { id, name: f.a.trim(), diagnosedAt: today, status: f.st }] }, "Condition added");
    if (adding === "medicine") patch({ medications: [...patient!.medications, { id, name: f.a.trim(), dose: f.b.trim() || "Dose not recorded", frequency: f.c.trim() || "As directed", route: "Oral", active: true }] }, "Medicine added");
    setAdding(null);
  }
  const addBtn = (kind: Exclude<Adding, null>) => (
    <button type="button" onClick={() => open(kind)} className="flex h-8 items-center gap-1 rounded-full bg-elevated px-3 text-[13px] text-accent-ink transition-colors hover:bg-line" aria-label={`Add ${kind}`}><Plus className="h-3.5 w-3.5" aria-hidden="true" />Add</button>
  );

  return (
    <div className="mx-auto max-w-[1100px] space-y-4 pb-16">
      <Link href="/patients" className="inline-flex items-center gap-1 text-[15px] text-accent-ink">‹ Patients</Link>

      <header className="flex items-center gap-4 pb-1">
        <Avatar name={patient.name} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[28px] font-semibold leading-tight sm:text-[32px]">{patient.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-[15px] text-ink-2">{patient.gender} <Badge variant={patient.status === "admitted" ? "navy" : "neutral"} dot>{STATUS_LABEL[patient.status]}</Badge></p>
        </div>
        <Button variant="secondary" size="sm" onClick={openEdit}>Edit</Button>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-6 md:gap-4 lg:grid-cols-12">
        <Tile className="lg:col-span-3 md:col-span-3" icon={<UserRound />} color="orange" label="Age" value={ageFromDob(patient.dob)} />
        <Tile className="lg:col-span-3 md:col-span-3" icon={<Scale />} color="teal" label="Weight" value={patient.weightKg ? <>{patient.weightKg}<span className="ml-1 text-[15px] font-normal text-ink-2">kg</span></> : "–"} />
        <Tile className="lg:col-span-3 md:col-span-3" icon={<Droplet />} color="red" label="Blood group" value={patient.bloodGroup} />
        <Tile className="lg:col-span-3 md:col-span-3" icon={<Hash />} color="gray" label="Record number" value={<span className="text-[20px]">{patient.mrn ?? patient.id}</span>} />

        <Card className={`col-span-2 md:col-span-6 lg:col-span-5 ${severe ? "border border-critical/50" : ""}`} title="Allergies" icon={<AppIcon color={severe ? "red" : "green"} size="sm"><ShieldAlert /></AppIcon>} action={addBtn("allergy")}>
          {patient.allergies.length === 0 ? <p className="text-[15px] text-ink-2">No known allergies</p> : (
            <ul className="flex flex-wrap gap-2">
              {patient.allergies.map((a) => (
                <li key={a.id} className={`rounded-xl border px-3 py-2 ${SEV_STYLE[a.severity]}`}>
                  <p className="text-[15px] font-semibold">{a.allergen}</p>
                  <p className="text-[13px] text-ink-2"><span className={a.severity === "severe" ? "font-medium text-critical" : ""}>{a.severity[0].toUpperCase() + a.severity.slice(1)}</span> · {a.reaction}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="col-span-2 md:col-span-6 lg:col-span-7" title="Next operation" icon={<AppIcon color="indigo" size="sm"><Stethoscope /></AppIcon>}>
          {next && ready ? (
            <div className="flex flex-wrap items-center gap-4 sm:flex-nowrap">
              <Ring done={done} total={next.checklist.length} ok={ready.state === "ready"} />
              <div className="min-w-0 flex-1">
                <p className="text-[17px] font-semibold leading-snug">{next.procedure}</p>
                <p className="mt-0.5 text-[13px] text-ink-2">{formatDate(next.scheduledAt)}, {formatTime(next.scheduledAt)} · {next.orRoom} · {next.surgeon}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {next.status === "in_progress" ? <Badge variant="navy" dot>In surgery</Badge> : <Badge variant={ready.state === "ready" ? "success" : "danger"} dot>{ready.state === "ready" ? "Ready" : "Blocked"}</Badge>}
                  {next.status === "scheduled" && ready.reasons[0] && <span className="text-[13px] text-critical">{ready.reasons[0]}{ready.reasons.length > 1 && ` +${ready.reasons.length - 1}`}</span>}
                </div>
              </div>
              <ButtonLink href={next.status === "in_progress" ? `/theatre/${next.id}/display` : `/planning/${next.id}`} className="w-full sm:w-auto">{next.status === "in_progress" ? "Open display" : "Open checklist"}</ButtonLink>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3"><p className="text-[15px] text-ink-2">Nothing booked.</p><ButtonLink href="/surgical-cases/new" variant="secondary">Book an operation</ButtonLink></div>
          )}
        </Card>

        <Card className="col-span-2 md:col-span-3 lg:col-span-4" title="Conditions" icon={<AppIcon color="pink" size="sm"><Stethoscope /></AppIcon>} action={addBtn("condition")}>
          {patient.conditions.length === 0 ? <p className="text-[15px] text-ink-2">None recorded</p> : (
            <ul className="flex flex-wrap gap-2">
              {patient.conditions.map((c) => (
                <li key={c.id} className="flex items-center gap-2 rounded-full bg-elevated py-1.5 pl-3 pr-3.5 text-[14px]"><span className={`h-2 w-2 rounded-full ${COND_DOT[c.status]}`} aria-hidden="true" />{c.name}<span className="text-[12px] text-ink-3">{c.status}</span></li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="col-span-2 md:col-span-3 lg:col-span-4" title="Medicines" icon={<AppIcon color="purple" size="sm"><Pill /></AppIcon>} action={addBtn("medicine")}>
          {meds.length === 0 ? <p className="text-[15px] text-ink-2">None</p> : (
            <ul className="space-y-2">
              {meds.map((m, i) => (
                <li key={m.id} className="flex items-center gap-3 rounded-xl bg-elevated px-3 py-2.5">
                  <AppIcon color={PILL_COLORS[i % PILL_COLORS.length]} size="sm"><Pill /></AppIcon>
                  <span className="min-w-0"><span className="block truncate text-[15px] font-medium">{m.name} <span className="font-normal text-ink-2">{m.dose}</span></span><span className="block truncate text-[13px] text-ink-2">{m.frequency}</span></span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="col-span-2 md:col-span-6 lg:col-span-4" title="Operations" icon={<AppIcon color="orange" size="sm"><Stethoscope /></AppIcon>}>
          {timeline.length === 0 ? <p className="text-[15px] text-ink-2">None yet</p> : (
            <ol className="relative ml-2 space-y-4 border-l border-line pl-5">
              {timeline.map((t) => (
                <li key={t.key} className="relative">
                  <span className={`absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-surface ${t.now ? "bg-accent" : "bg-ink-3"}`} aria-hidden="true" />
                  {t.href ? <Link href={t.href} className="text-[15px] font-medium hover:text-accent-ink">{t.title}</Link> : <p className="text-[15px] font-medium">{t.title}</p>}
                  <p className="text-[13px] text-ink-2">{t.when} · {t.note}</p>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card className="col-span-2 md:col-span-6 lg:col-span-8" title="Background" icon={<AppIcon color="teal" size="sm"><FileText /></AppIcon>}>
          <p className="max-w-[70ch] text-[15px] leading-relaxed text-ink-2">{patient.medicalHistory}</p>
          {patient.documents.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {patient.documents.map((d) => <li key={d.id} className="flex items-center gap-2 rounded-lg bg-elevated px-3 py-2 text-[13px]"><FileText className="h-4 w-4 text-ink-3" aria-hidden="true" />{d.name}<span className="text-ink-3">{d.status === "verified" ? "checked" : d.status === "extracted" ? "read" : "uploaded"}</span></li>)}
            </ul>
          )}
        </Card>

        <Card className="col-span-2 md:col-span-6 lg:col-span-12" title="Contact" icon={<AppIcon color="blue" size="sm"><Phone /></AppIcon>} action={<button type="button" onClick={openEdit} className="text-[13px] text-accent-ink">Edit</button>}>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-3"><Phone className="h-4 w-4 text-ink-3" aria-hidden="true" /><div><dt className="text-[12px] text-ink-3">Phone</dt><dd className="text-[15px]">{patient.phone}</dd></div></div>
            <div className="flex items-center gap-3"><Mail className="h-4 w-4 text-ink-3" aria-hidden="true" /><div className="min-w-0"><dt className="text-[12px] text-ink-3">Email</dt><dd className="truncate text-[15px]">{patient.email}</dd></div></div>
            <div className="flex items-center gap-3"><UserRound className="h-4 w-4 text-ink-3" aria-hidden="true" /><div><dt className="text-[12px] text-ink-3">Status</dt><dd className="text-[15px]">{STATUS_LABEL[patient.status]}</dd></div></div>
          </dl>
        </Card>
      </div>

      <Dialog open={editing} onClose={() => setEditing(false)} title="Edit contact" size="sm"
        footer={<><Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button><Button onClick={() => { patch({ phone: f.phone, email: f.email, status: f.status }, "Saved"); setEditing(false); }}>Save</Button></>}>
        <div className="space-y-3">
          <Input aria-label="Phone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className="h-12" />
          <Input aria-label="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className="h-12" />
          <Select aria-label="Status" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as PatientStatus })} className="h-12">
            {(Object.keys(STATUS_LABEL) as PatientStatus[]).map((k) => <option key={k} value={k}>{STATUS_LABEL[k]}</option>)}
          </Select>
        </div>
      </Dialog>

      <Dialog open={!!adding} onClose={() => setAdding(null)} title={adding === "allergy" ? "Add allergy" : adding === "condition" ? "Add condition" : "Add medicine"} size="sm"
        footer={<><Button variant="ghost" onClick={() => setAdding(null)}>Cancel</Button><Button disabled={f.a.trim().length < 2} onClick={saveAdd}>Add</Button></>}>
        <div className="space-y-3">
          <Input autoFocus aria-label="Name" placeholder={adding === "allergy" ? "What are they allergic to?" : adding === "condition" ? "Condition" : "Medicine"} value={f.a} onChange={(e) => setF({ ...f, a: e.target.value })} className="h-12" />
          {adding === "allergy" && (<>
            <Select aria-label="How severe" value={f.sev} onChange={(e) => setF({ ...f, sev: e.target.value as AllergySeverity })} className="h-12"><option value="mild">Mild</option><option value="moderate">Moderate</option><option value="severe">Severe</option></Select>
            <Input aria-label="Reaction" placeholder="What happens (for example anaphylaxis)" value={f.b} onChange={(e) => setF({ ...f, b: e.target.value })} className="h-12" />
          </>)}
          {adding === "condition" && (
            <Select aria-label="How is it" value={f.st} onChange={(e) => setF({ ...f, st: e.target.value as ConditionStatus })} className="h-12"><option value="managed">Managed</option><option value="controlled">Controlled</option><option value="monitoring">Monitoring</option><option value="resolved">Resolved</option></Select>
          )}
          {adding === "medicine" && (<>
            <Input aria-label="Dose" placeholder="Dose (for example 5 mg)" value={f.b} onChange={(e) => setF({ ...f, b: e.target.value })} className="h-12" />
            <Input aria-label="How often" placeholder="How often (for example once daily)" value={f.c} onChange={(e) => setF({ ...f, c: e.target.value })} className="h-12" />
          </>)}
        </div>
      </Dialog>
    </div>
  );
}
