"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  RxArrowLeft,
  RxCalendar,
  RxCheck,
  RxClock,
  RxDesktop,
  RxExclamationTriangle,
  RxLayers,
  RxPerson,
  RxPlus,
  RxReader,
} from "react-icons/rx";
import { PageHeader } from "@/components/layout/page-header";
import { useAppData } from "@/lib/store";
import { DEMO_NOW } from "@/lib/mock-data";
import { ageFromDob, formatDate, formatTime, isoFromDateTime } from "@/lib/utils";
import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Card,
  CardContent,
  CardHeader,
  Field,
  Input,
  Select,
  Textarea,
  useToast,
} from "@/components/ui";

const SURGEONS = [
  "Dr. Amina Haddad",
  "Mr. Ronald Miller",
  "Ms. Sarah Jenkins",
  "Dr. Marcus Bell",
  "Dr. Elena Rodriguez",
];

const ANESTHESIOLOGISTS = [
  "Dr. Elena Rodriguez",
  "Dr. Priya Nair",
  "Dr. Samuel Osei",
  "Dr. Kevin Patel",
];

const OR_ROOMS = [
  { id: "OR-1", name: "Operating Room 1 (Laminar Flow / Ortho)" },
  { id: "OR-2", name: "Operating Room 2 (General & Laparoscopic)" },
  { id: "OR-3", name: "Operating Room 3 (Hybrid Vascular Suite)" },
  { id: "OR-4", name: "Operating Room 4 (Emergency & Trauma)" },
  { id: "OR-5", name: "Operating Room 5 (Day Surgery & Endoscopy)" },
];

export default function NewSurgicalCasePage() {
  const router = useRouter();
  const { patients, rooms, addCase } = useAppData();
  const { toast } = useToast();

  // 1. Patient selection
  const [patientId, setPatientId] = useState(patients[0]?.id ?? "");

  // 2. Procedure details
  const [procedure, setProcedure] = useState("");
  const [category, setCategory] = useState("Orthopaedic");
  const [laterality, setLaterality] = useState<"Right" | "Left" | "Bilateral" | "N/A">("Right");

  // 3. Surgeon assignment
  const [leadSurgeon, setLeadSurgeon] = useState(SURGEONS[0]);
  const [assistantSurgeon, setAssistantSurgeon] = useState("Dr. Marcus Bell");

  // 4. Operating room assignment
  const [orRoom, setOrRoom] = useState("OR-1");

  // 5. Scheduling
  const [date, setDate] = useState("2026-11-22");
  const [time, setTime] = useState("09:00");
  const [durationMinutes, setDurationMinutes] = useState(120);
  const [priority, setPriority] = useState<"Routine" | "Urgent" | "Emergency">("Routine");

  // 6. Anesthesia information
  const [anesthesiaType, setAnesthesiaType] = useState("General Anesthesia with ETT");
  const [anesthesiologist, setAnesthesiologist] = useState(ANESTHESIOLOGISTS[0]);

  // 7. Surgical notes
  const [notes, setNotes] = useState("");
  const [equipmentList, setEquipmentList] = useState("Total joint instrumentation, C-arm fluoroscopy, pneumatic tourniquet");

  const [errors, setErrors] = useState<Record<string, string>>({});

  const selectedPatient = useMemo(
    () => patients.find((p) => p.id === patientId),
    [patients, patientId],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!patientId) newErrors.patientId = "Please select a patient.";
    if (!procedure.trim()) newErrors.procedure = "Procedure name is required.";
    if (!date) newErrors.date = "Procedure date is required.";
    if (!time) newErrors.time = "Procedure time is required.";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast({
        title: "Validation error",
        description: "Please complete all required fields.",
        tone: "error",
      });
      return;
    }

    const scheduledAt = isoFromDateTime(date, time);

    const created = addCase({
      patientId,
      procedure: laterality !== "N/A" ? `${procedure.trim()} (${laterality})` : procedure.trim(),
      scheduledAt,
      orRoom,
      surgeon: leadSurgeon,
      anesthesiologist,
      estimatedDurationMinutes: Number(durationMinutes) || 90,
      priority,
      anesthesiaType,
      notes: notes.trim(),
      plannedInstruments: [],
      plannedMedicines: [],
      plannedImplants: [],
      team: [
        { id: "tm-1", name: leadSurgeon, role: "Lead Surgeon" },
        { id: "tm-2", name: assistantSurgeon, role: "Assistant Surgeon" },
        { id: "tm-3", name: anesthesiologist, role: "Anesthesiologist" },
        { id: "tm-4", name: "Sister Claire Evans", role: "Scrub Nurse" },
        { id: "tm-5", name: "Mark Gallagher", role: "Circulating Nurse" },
      ],
      equipment: equipmentList.split(",").map((s) => s.trim()).filter(Boolean),
    });

    toast({
      title: "Surgical Case Created",
      description: `${created.procedure} booked in ${created.orRoom} for ${formatDate(scheduledAt)}.`,
      tone: "success",
    });

    router.push(`/surgical-cases/${created.id}`);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <Link
          href="/surgical-cases"
          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#8e8a83] hover:text-[#e8e3da] transition-colors"
        >
          <RxArrowLeft className="h-3.5 w-3.5" /> Back to Case List
        </Link>
      </div>

      <PageHeader
        eyebrow="Theatre Scheduling"
        title="New Surgical Case Booking"
        description="Configure clinical team assignments, theatre suite reservation, anesthetic protocol, and equipment requirements."
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Patient Selection */}
        <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e] space-y-4">
          <div>
            <h3 className="font-newsreader italic text-xl text-[#e8e3da]">1. Patient Selection & Identification</h3>
            <p className="text-xs text-[#8e8a83]">Select an enrolled clinical candidate. Review baseline demographics and known allergies.</p>
          </div>
          <div className="space-y-4 pt-2">
            <Field label="Candidate Patient" required error={errors.patientId}>
              <Select
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                className="font-medium text-xs bg-[#141519] border-[#28292e] text-[#e8e3da]"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.id}) — {ageFromDob(p.dob)}y {p.gender[0]} · {p.bloodGroup} · {p.status}
                  </option>
                ))}
              </Select>
            </Field>

            {selectedPatient && (
              <div className="rounded-xl bg-[#141519] border border-[#28292e] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <Avatar name={selectedPatient.name} size="sm" />
                  <div>
                    <p className="font-semibold text-[#e8e3da]">{selectedPatient.name}</p>
                    <p className="font-mono text-[11px] text-[#8e8a83] mt-0.5">
                      ID: {selectedPatient.id} · DOB: {formatDate(selectedPatient.dob)} ({ageFromDob(selectedPatient.dob)} yrs)
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83]">Blood Group:</span>
                  <span className="font-mono font-bold text-[#e8e3da]">{selectedPatient.bloodGroup}</span>
                  {selectedPatient.allergies.length > 0 ? (
                    <Badge variant="danger" dot>
                      {selectedPatient.allergies.length} Allergies Documented
                    </Badge>
                  ) : (
                    <Badge variant="success">No Known Allergies</Badge>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Section 2: Procedure Details */}
        <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e] space-y-4">
          <div>
            <h3 className="font-newsreader italic text-xl text-[#e8e3da]">2. Procedure Details & Surgical Site</h3>
            <p className="text-xs text-[#8e8a83]">Operation name, surgical classification, and anatomical laterality.</p>
          </div>
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <Field label="Procedure Name" required error={errors.procedure}>
                  <Input
                    value={procedure}
                    onChange={(e) => {
                      setProcedure(e.target.value);
                      if (errors.procedure) setErrors((prev) => ({ ...prev, procedure: "" }));
                    }}
                    placeholder="e.g. Total Hip Replacement (Arthroplasty)"
                    className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
                  />
                </Field>
              </div>

              <Field label="Specialty Category">
                <Select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
                >
                  <option value="Orthopaedic">Orthopaedic Surgery</option>
                  <option value="General">General & Abdominal</option>
                  <option value="Vascular">Vascular & Endovascular</option>
                  <option value="Trauma">Trauma Surgery</option>
                  <option value="Urology">Urological Surgery</option>
                </Select>
              </Field>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Surgical Laterality / Site Verification" hint="Enforces WHO Safe Surgery surgical mark verification">
                <Select
                  value={laterality}
                  onChange={(e) => setLaterality(e.target.value as any)}
                  className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
                >
                  <option value="Right">Right Side</option>
                  <option value="Left">Left Side</option>
                  <option value="Bilateral">Bilateral (Both Sides)</option>
                  <option value="N/A">Not Applicable (Midline / Systemic)</option>
                </Select>
              </Field>

              <Field label="Scheduled Clinical Priority">
                <Select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                  className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
                >
                  <option value="Routine">Routine Elective</option>
                  <option value="Urgent">Urgent (Within 48 hours)</option>
                  <option value="Emergency">Emergency Threat to Life/Limb</option>
                </Select>
              </Field>
            </div>
          </div>
        </div>

        {/* Section 3: Surgical Team Assignment */}
        <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e] space-y-4">
          <div>
            <h3 className="font-newsreader italic text-xl text-[#e8e3da]">3. Surgical Team Assignment</h3>
            <p className="text-xs text-[#8e8a83]">Consultant operator and assisting surgeon.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <Field label="Lead Consultant Surgeon" required>
              <Select
                value={leadSurgeon}
                onChange={(e) => setLeadSurgeon(e.target.value)}
                className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
              >
                {SURGEONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Assistant Surgeon / Registrar">
              <Select
                value={assistantSurgeon}
                onChange={(e) => setAssistantSurgeon(e.target.value)}
                className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
              >
                {SURGEONS.filter((s) => s !== leadSurgeon).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </div>

        {/* Section 4: Operating Theatre Suite */}
        <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e] space-y-4">
          <div>
            <h3 className="font-newsreader italic text-xl text-[#e8e3da]">4. Operating Theatre Suite</h3>
            <p className="text-xs text-[#8e8a83]">Select designated operating theatre with appropriate laminar flow or imaging capability.</p>
          </div>
          <div className="pt-2">
            <Field label="Assigned Theatre" required>
              <Select
                value={orRoom}
                onChange={(e) => setOrRoom(e.target.value)}
                className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
              >
                {OR_ROOMS.map((r) => {
                  const liveRoom = rooms.find((rm) => rm.id === r.id);
                  return (
                    <option key={r.id} value={r.id}>
                      {r.name} — Status: {liveRoom?.status ?? "Available"}
                    </option>
                  );
                })}
              </Select>
            </Field>
          </div>
        </div>

        {/* Section 5: Timing & Duration */}
        <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e] space-y-4">
          <div>
            <h3 className="font-newsreader italic text-xl text-[#e8e3da]">5. Timing & Expected Duration</h3>
            <p className="text-xs text-[#8e8a83]">Target incision schedule and duration calculation.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <Field label="Scheduled Date" required error={errors.date}>
              <Input
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (errors.date) setErrors((prev) => ({ ...prev, date: "" }));
                }}
                className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
              />
            </Field>

            <Field label="Planned Start Time" required error={errors.time}>
              <Input
                type="time"
                value={time}
                onChange={(e) => {
                  setTime(e.target.value);
                  if (errors.time) setErrors((prev) => ({ ...prev, time: "" }));
                }}
                className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
              />
            </Field>

            <Field label="Estimated Duration (Minutes)">
              <Input
                type="number"
                min={15}
                max={600}
                step={15}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
              />
            </Field>
          </div>
        </div>

        {/* Section 6: Anesthesia Information */}
        <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e] space-y-4">
          <div>
            <h3 className="font-newsreader italic text-xl text-[#e8e3da]">6. Anesthetic Management</h3>
            <p className="text-xs text-[#8e8a83]">Anesthesia methodology and consultant anesthesiologist.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <Field label="Anesthesia Type" required>
              <Select
                value={anesthesiaType}
                onChange={(e) => setAnesthesiaType(e.target.value)}
                className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
              >
                <option value="General Anesthesia with ETT">General Anesthesia with ETT</option>
                <option value="General Anesthesia with LMA">General Anesthesia with LMA</option>
                <option value="Spinal / Epidural Regional Block">Spinal / Epidural Regional Block</option>
                <option value="Peripheral Nerve Block + Sedation">Peripheral Nerve Block + Sedation</option>
                <option value="Local Anesthesia with MAC">Local Anesthesia with MAC (Monitored)</option>
              </Select>
            </Field>

            <Field label="Consultant Anesthesiologist" required>
              <Select
                value={anesthesiologist}
                onChange={(e) => setAnesthesiologist(e.target.value)}
                className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
              >
                {ANESTHESIOLOGISTS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </div>

        {/* Section 7: Surgical Notes & Equipment */}
        <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e] space-y-4">
          <div>
            <h3 className="font-newsreader italic text-xl text-[#e8e3da]">7. Equipment, Implants & Special Requests</h3>
            <p className="text-xs text-[#8e8a83]">Instrument sets, prosthetic components, and crossmatch instructions.</p>
          </div>
          <div className="space-y-4 pt-2">
            <Field label="Required Surgical Equipment / Implants">
              <Input
                value={equipmentList}
                onChange={(e) => setEquipmentList(e.target.value)}
                placeholder="e.g. Titanium plate 3.5mm, C-arm imaging, blood salvage"
                className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
              />
            </Field>

            <Field label="Special Clinical Instructions & Positioning">
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Lateral decubitus position, protect peroneal nerve, tranexamic acid 1g on induction."
                rows={3}
                className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
              />
            </Field>
          </div>
        </div>

        {/* Section 8: Review & Confirmation */}
        <div className="rounded-2xl bg-[#18191d] p-6 border border-[#0059bb]/40 space-y-4">
          <div>
            <h3 className="font-newsreader italic text-xl text-[#e8e3da]">8. Review & Final Confirmation</h3>
            <p className="text-xs text-[#8e8a83]">Summary of case configuration before locking into theatre schedule.</p>
          </div>
          <div className="rounded-xl bg-[#141519] border border-[#28292e] p-4 space-y-3 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83] block">Patient</span>
                <span className="font-semibold text-[#e8e3da]">{selectedPatient?.name ?? "—"}</span>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83] block">Operation</span>
                <span className="font-semibold text-[#e8e3da] truncate block">
                  {procedure || "Unspecified"} ({laterality})
                </span>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83] block">Theatre</span>
                <span className="font-mono font-bold text-[#006670]">{orRoom}</span>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83] block">Schedule</span>
                <span className="font-mono text-[#e8e3da]">{date} {time} ({durationMinutes}m)</span>
              </div>
            </div>

            <div className="border-t border-[#28292e] pt-3 flex items-center justify-between text-[#8e8a83] text-xs">
              <span>Surgeon: <strong className="text-[#e8e3da]">{leadSurgeon}</strong> | Anesthesia: <strong className="text-[#e8e3da]">{anesthesiologist}</strong></span>
              <Badge variant={priority === "Emergency" ? "danger" : priority === "Urgent" ? "warning" : "neutral"}>
                {priority} Priority
              </Badge>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <ButtonLink href="/surgical-cases" variant="secondary" size="md">
              Cancel
            </ButtonLink>
            <Button type="submit" variant="primary" size="md">
              <RxCheck className="mr-1.5 h-4 w-4" /> Book Surgical Case
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
