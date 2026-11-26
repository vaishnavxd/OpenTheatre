"use client";

// Case prep: the checklist saves who ticked what and when, and starting the case needs the case to be ready (or a reason).
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Circle, ShieldAlert } from "lucide-react";
import { AllergyBar } from "@/components/shared/allergy-bar";
import { AlertBanner } from "@/components/shared/alert-banner";
import { useOverride } from "@/components/shared/use-override";
import { ScreenMenu } from "@/components/layout/screen-menu";
import { Badge, Button, Card, CardContent, CardHeader } from "@/components/ui";
import { caseReadiness } from "@/lib/readiness";
import { useAppData } from "@/lib/store";
import { ageFromDob, formatDate, formatTime } from "@/lib/utils";

const BETA_LACTAM_ALLERGY = /penicillin|cephalosporin|amoxicillin|ampicillin|beta.?lactam/i;

export default function CasePrepPage() {
  const { caseId } = useParams<{ caseId: string }>();
  const { caseById, patientById, toggleChecklistItem, startSession, alertsForCase, ackAlert } = useAppData();
  const router = useRouter();
  const { guard, dialog } = useOverride();
  const c = caseById(caseId);
  const patient = c && patientById(c.patientId);

  if (!c || !patient) {
    return (
      <div className="py-16 text-center">
        <p className="text-lg font-semibold">No case with id {caseId}</p>
        <Link href="/planning" className="mt-3 inline-block text-sm text-accent hover:underline">Back to planning</Link>
      </div>
    );
  }

  const ready = caseReadiness(c);
  const betaLactamAllergy = patient.allergies.find((a) => BETA_LACTAM_ALLERGY.test(a.allergen));
  const antibiotic = c.plannedMedicines.find((m) => /vancomycin|clindamycin|cefazolin|cefuroxime|gentamicin/i.test(m));
  const activeMeds = patient.medications.filter((m) => m.active);

  return (
    <div className="mx-auto max-w-[1200px] space-y-6">
      {dialog}
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Today&rsquo;s surgeries
      </Link>

      <ScreenMenu caseId={c.id} />

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-semibold">{patient.name}</h1>
          <p className="mt-1 text-ink-2">
            {ageFromDob(patient.dob)} y · {patient.gender}
            {patient.weightKg ? ` · ${patient.weightKg} kg` : ""} · blood group {patient.bloodGroup}
            {patient.mrn ? ` · ${patient.mrn}` : ""}
          </p>
          <p className="mt-3 text-lg font-medium">{c.procedure}</p>
          <p className="text-sm text-ink-2">
            {c.orRoom} · {formatDate(c.scheduledAt)}, {formatTime(c.scheduledAt)} · {c.surgeon} · {c.anesthesiaType ?? "Anaesthesia not set"}
          </p>
        </div>
        {c.status === "scheduled" && (
          <div className="flex flex-col items-end gap-3 text-right">
            <Badge variant={ready.state === "ready" ? "success" : "danger"} dot>{ready.state === "ready" ? "Ready" : "Blocked"}</Badge>
            {ready.reasons.length > 0 && (
              <ul className="space-y-0.5 text-xs text-critical">
                {ready.reasons.map((r) => <li key={r}>{r}</li>)}
              </ul>
            )}
            <Button
              variant={ready.state === "ready" ? "primary" : "secondary"}
              onClick={async () => {
                const ok = await guard((reason) => startSession(c.id, reason ? { reason } : undefined), "This case is blocked", "Start anyway");
                if (ok) router.push(`/theatre/${c.id}/display`);
              }}
            >
              Start case
            </Button>
          </div>
        )}
      </header>

      <AllergyBar allergies={patient.allergies} />
      <AlertBanner alerts={alertsForCase(c.id)} onAck={(a, reason) => ackAlert(a.id, reason)} />

      {betaLactamAllergy && (
        <div role="alert" className="flex gap-3 rounded-xl border border-critical/50 bg-critical/10 p-4">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-critical" aria-hidden="true" />
          <div>
            <p className="font-semibold text-[#ff8a80]">Antibiotic prophylaxis: {betaLactamAllergy.allergen.toLowerCase()} allergy</p>
            <p className="mt-1 text-sm text-ink-2">
              {betaLactamAllergy.reaction} on record ({betaLactamAllergy.notedAt.slice(0, 4)}). Planned antibiotic:{" "}
              <span className="font-medium text-ink">{antibiotic ?? "none in the plan: confirm with the anaesthetist"}</span>.
              Do not give beta-lactams, including cefazolin, without the anaesthetist&rsquo;s review.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Surgical plan" description={`Estimated ${c.estimatedDurationMinutes ?? 90} min`} />
          <CardContent className="space-y-5 text-sm">
            {c.planSteps && (
              <section>
                <h3 className="mb-2 text-xs font-medium text-ink-2">Steps</h3>
                <ol className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
                  {c.planSteps.map((s, i) => (
                    <li key={s} className="flex gap-2"><span className="w-5 font-mono text-xs text-ink-3 tabular-nums">{i + 1}</span>{s}</li>
                  ))}
                </ol>
              </section>
            )}
            <PlanList title="Medicines" items={c.plannedMedicines} />
            <PlanList title="Implants" items={c.plannedImplants} />
            <PlanList title="Instruments and equipment" items={c.plannedInstruments} />
            {c.notes && (
              <section>
                <h3 className="mb-1 text-xs font-medium text-ink-2">Notes</h3>
                <p className="text-ink-2">{c.notes}</p>
              </section>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Pre-op checklist"
              description={`${c.checklist.filter((i) => i.completed).length} of ${c.checklist.length} done`}
            />
            <ul className="divide-y divide-line">
              {c.checklist.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={item.completed}
                    onClick={() => toggleChecklistItem(c.id, item.id)}
                    className="flex min-h-12 w-full items-center gap-3 px-5 py-3 text-left text-sm transition-colors hover:bg-elevated"
                  >
                    {item.completed ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-ok" aria-hidden="true" />
                    ) : (
                      <Circle className="h-5 w-5 shrink-0 text-critical" aria-hidden="true" />
                    )}
                    <span className="min-w-0">
                      <span className={`block ${item.completed ? "text-ink-2" : "font-medium text-ink"}`}>{item.label}</span>
                      {item.completed && item.doneBy && <span className="block text-xs text-ink-3">{item.doneBy}{item.doneAt ? `, ${formatTime(item.doneAt)}` : ""}</span>}
                    </span>
                    {!item.completed && item.required && <span className="ml-auto shrink-0 text-xs text-critical">Required</span>}
                  </button>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader title="Patient summary" />
            <CardContent className="space-y-5 text-sm">
              <p className="leading-relaxed text-ink-2">{patient.medicalHistory}</p>
              <PlanList title="Conditions" items={patient.conditions.map((x) => x.name)} />
              <PlanList title="Current medicines" items={activeMeds.map((m) => `${m.name} ${m.dose}, ${m.frequency.toLowerCase()}`)} />
              <PlanList title="Past surgery" items={patient.pastSurgeries.map((s) => `${s.procedure}, ${s.date.slice(0, 4)}`)} empty="None recorded" />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function PlanList({ title, items, empty = "None" }: { title: string; items: string[]; empty?: string }) {
  return (
    <section>
      <h3 className="mb-2 text-xs font-medium text-ink-2">{title}</h3>
      {items.length === 0 ? (
        <p className="text-ink-3">{empty}</p>
      ) : (
        <ul className="space-y-1">
          {items.map((i) => <li key={i} className="flex gap-2"><span className="mt-2 h-1 w-3 shrink-0 rounded-full bg-line-strong" aria-hidden="true" />{i}</li>)}
        </ul>
      )}
    </section>
  );
}
