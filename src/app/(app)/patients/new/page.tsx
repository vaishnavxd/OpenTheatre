"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  RxArrowLeft,
  RxCheck,
  RxCross2,
  RxExclamationTriangle,
  RxPerson,
  RxPlus,
  RxTrash,
} from "react-icons/rx";
import { PageHeader } from "@/components/layout/page-header";
import { useAppData } from "@/lib/store";
import { ageFromDob, localId } from "@/lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  CardContent,
  CardHeader,
  Checkbox,
  Dialog,
  Field,
  Input,
  Select,
  Textarea,
  useToast,
} from "@/components/ui";
import type {
  AllergySeverity,
  BloodGroup,
  ConditionStatus,
  Gender,
  PatientStatus,
} from "@/types";

interface AllergyDraft {
  id: string;
  allergen: string;
  severity: AllergySeverity;
  reaction: string;
}

interface ConditionDraft {
  id: string;
  name: string;
  diagnosedAt: string;
  status: ConditionStatus;
}

interface MedicationDraft {
  id: string;
  name: string;
  dose: string;
  frequency: string;
  route: string;
  active: boolean;
}

const DRAFT_STORAGE_KEY = "ot_copilot_new_patient_draft";

export default function NewPatientPage() {
  const router = useRouter();
  const { addPatient } = useAppData();
  const { toast } = useToast();

  // Personal Information
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState<Gender>("Female");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");

  // Medical Information
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>("O+");
  const [medicalHistory, setMedicalHistory] = useState("");
  const [allergies, setAllergies] = useState<AllergyDraft[]>([]);
  const [conditions, setConditions] = useState<ConditionDraft[]>([]);
  const [medications, setMedications] = useState<MedicationDraft[]>([]);

  // Surgical Information
  const [procedure, setProcedure] = useState("");
  const [surgeon, setSurgeon] = useState("Dr. Amina Haddad");
  const [department, setDepartment] = useState("General & Orthopaedic Surgery");
  const [priority, setPriority] = useState<"Routine" | "Urgent" | "Emergency">("Routine");
  const [surgicalNotes, setSurgicalNotes] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);

  // Restore draft if available
  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.name) setName(parsed.name);
        if (parsed.dob) setDob(parsed.dob);
        if (parsed.gender) setGender(parsed.gender);
        if (parsed.phone) setPhone(parsed.phone);
        if (parsed.email) setEmail(parsed.email);
        if (parsed.address) setAddress(parsed.address);
        if (parsed.bloodGroup) setBloodGroup(parsed.bloodGroup);
        if (parsed.medicalHistory) setMedicalHistory(parsed.medicalHistory);
        if (parsed.procedure) setProcedure(parsed.procedure);
        if (parsed.allergies) setAllergies(parsed.allergies);
        if (parsed.conditions) setConditions(parsed.conditions);
        if (parsed.medications) setMedications(parsed.medications);
        toast({ title: "Draft restored", description: "Loaded unsaved draft from local storage." });
      }
    } catch {}
  }, []);

  const calculatedAge = dob ? ageFromDob(dob) : null;

  const handleAddAllergy = () => {
    setAllergies((prev) => [
      ...prev,
      { id: localId("ALG"), allergen: "", severity: "moderate", reaction: "" },
    ]);
  };

  const handleRemoveAllergy = (id: string) => {
    setAllergies((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddCondition = () => {
    setConditions((prev) => [
      ...prev,
      { id: localId("CND"), name: "", diagnosedAt: new Date().toISOString().slice(0, 10), status: "managed" },
    ]);
  };

  const handleRemoveCondition = (id: string) => {
    setConditions((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddMedication = () => {
    setMedications((prev) => [
      ...prev,
      { id: localId("MED"), name: "", dose: "", frequency: "Once daily", route: "Oral", active: true },
    ]);
  };

  const handleRemoveMedication = (id: string) => {
    setMedications((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSaveDraft = () => {
    const draft = {
      name,
      dob,
      gender,
      phone,
      email,
      address,
      bloodGroup,
      medicalHistory,
      procedure,
      allergies,
      conditions,
      medications,
    };
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
      toast({ title: "Draft saved", description: "Draft persisted locally in this browser." });
    } catch {
      toast({ title: "Save failed", description: "Could not save draft to local storage.", tone: "error" });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!name.trim()) newErrors.name = "Full name is required.";
    if (!dob) newErrors.dob = "Date of birth is required.";
    if (!phone.trim()) newErrors.phone = "Phone number is required.";
    if (!email.trim()) newErrors.email = "Email is required.";
    if (!procedure.trim()) newErrors.procedure = "Planned procedure is required.";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast({
        title: "Validation error",
        description: "Please fill in all required fields indicated in red.",
        tone: "error",
      });
      return;
    }

    const created = addPatient({
      name: name.trim(),
      dob,
      gender,
      bloodGroup,
      phone: phone.trim(),
      email: email.trim(),
      status: "admitted",
      allergies: allergies
        .filter((a) => a.allergen.trim())
        .map((a) => ({
          id: a.id,
          allergen: a.allergen.trim(),
          severity: a.severity,
          reaction: a.reaction.trim() || "Observed sensitivity",
          notedAt: new Date().toISOString().slice(0, 10),
        })),
      conditions: conditions
        .filter((c) => c.name.trim())
        .map((c) => ({
          id: c.id,
          name: c.name.trim(),
          diagnosedAt: c.diagnosedAt,
          status: c.status,
        })),
      medications: medications
        .filter((m) => m.name.trim())
        .map((m) => ({
          id: m.id,
          name: m.name.trim(),
          dose: m.dose.trim() || "Standard",
          frequency: m.frequency,
          route: m.route,
          active: m.active,
        })),
      medicalHistory: medicalHistory.trim() || "No prior adverse surgical events reported.",
      pastSurgeries: [],
    });

    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {}

    toast({
      title: "Patient Registered",
      description: `Assigned ID ${created.id} to ${created.name}.`,
      tone: "success",
    });

    router.push(`/patients/${created.id}`);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <Link
          href="/patients"
          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#8e8a83] hover:text-[#e8e3da] transition-colors"
        >
          <RxArrowLeft className="h-3.5 w-3.5" /> Back to Patient List
        </Link>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleSaveDraft}>
            <RxCheck className="mr-1.5 h-3.5 w-3.5" /> Save Draft
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setCancelDialogOpen(true)}>
            Cancel
          </Button>
        </div>
      </div>

      <PageHeader
        eyebrow="Clinical Intake"
        title="Patient Registration"
        description="Enroll a surgical candidate with comprehensive medical history, verified allergies, and scheduled procedure details."
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Personal Information */}
        <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e] space-y-4">
          <div>
            <h3 className="font-newsreader italic text-xl text-[#e8e3da]">1. Personal & Demographic Information</h3>
            <p className="text-xs text-[#8e8a83]">Official identity details for theatre wristband and biometric matching.</p>
          </div>
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Full Legal Name" required error={errors.name}>
                <Input
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
                  }}
                  placeholder="e.g. Eleanor Vance"
                  className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
                />
              </Field>

              <Field label="Date of Birth" required error={errors.dob}>
                <Input
                  type="date"
                  value={dob}
                  onChange={(e) => {
                    setDob(e.target.value);
                    if (errors.dob) setErrors((prev) => ({ ...prev, dob: "" }));
                  }}
                  className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
                />
              </Field>

              <Field label="Calculated Age & Gender">
                <div className="flex items-center gap-2">
                  <div className="h-10 flex-1 flex items-center px-3.5 rounded-xl bg-[#141519] border border-[#28292e] text-xs text-[#e8e3da] font-mono">
                    {calculatedAge !== null ? `${calculatedAge} years` : "—"}
                  </div>
                  <Select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as Gender)}
                    className="w-28 h-10 text-xs bg-[#141519] border-[#28292e] text-[#e8e3da]"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </Select>
                </div>
              </Field>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Primary Contact Number" required error={errors.phone}>
                <Input
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (errors.phone) setErrors((prev) => ({ ...prev, phone: "" }));
                  }}
                  placeholder="+44 7911 123456"
                  className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
                />
              </Field>

              <Field label="Email Address" required error={errors.email}>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
                  }}
                  placeholder="e.vance@example.org"
                  className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
                />
              </Field>

              <Field label="Residential Address">
                <Input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, City, Postal Code"
                  className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
                />
              </Field>
            </div>
          </div>
        </div>

        {/* Section 2: Medical Information */}
        <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e] space-y-5">
          <div>
            <h3 className="font-newsreader italic text-xl text-[#e8e3da]">2. Clinical History & Medical Risk Profile</h3>
            <p className="text-xs text-[#8e8a83]">Blood group, anaphylaxis warnings, pre-existing comorbidities, and active therapeutics.</p>
          </div>
          <div className="space-y-5 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="ABO / Rh Blood Group" required>
                <Select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                  className="font-mono font-bold text-xs bg-[#141519] border-[#28292e] text-[#e8e3da]"
                >
                  <option value="A+">A Positive (A+)</option>
                  <option value="A-">A Negative (A-)</option>
                  <option value="B+">B Positive (B+)</option>
                  <option value="B-">B Negative (B-)</option>
                  <option value="AB+">AB Positive (AB+)</option>
                  <option value="AB-">AB Negative (AB-)</option>
                  <option value="O+">O Positive (O+)</option>
                  <option value="O-">O Negative (O-)</option>
                </Select>
              </Field>

              <div className="md:col-span-2">
                <Field label="Clinical Summary & Relevant History">
                  <Input
                    value={medicalHistory}
                    onChange={(e) => setMedicalHistory(e.target.value)}
                    placeholder="e.g. Hypertension 5 yrs; prior cholecystectomy without anesthetic incident."
                    className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
                  />
                </Field>
              </div>
            </div>

            {/* Allergies sub-section */}
            <div className="rounded-xl bg-[#141519] border border-[#28292e] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-[#e8e3da] flex items-center gap-1.5">
                    <RxExclamationTriangle className="text-[#f26a4b] h-3.5 w-3.5" />
                    Documented Allergies & Drug Reactions
                  </h4>
                  <p className="text-[11px] text-[#8e8a83]">Critical for surgical prophylaxis & anesthesia.</p>
                </div>
                <Button variant="secondary" size="sm" onClick={handleAddAllergy} className="h-7 text-xs">
                  <RxPlus className="mr-1" /> Add Allergy
                </Button>
              </div>

              {allergies.map((allergy) => (
                <div key={allergy.id} className="flex flex-wrap items-center gap-2 bg-[#18191d] p-2.5 rounded-xl border border-[#28292e]">
                  <Input
                    value={allergy.allergen}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAllergies((prev) => prev.map((a) => (a.id === allergy.id ? { ...a, allergen: val } : a)));
                    }}
                    placeholder="Allergen (e.g. Penicillin, Latex)"
                    className="flex-1 min-w-[140px] h-9 text-xs bg-[#141519] border-[#28292e] text-[#e8e3da]"
                  />
                  <Select
                    value={allergy.severity}
                    onChange={(e) => {
                      const val = e.target.value as AllergySeverity;
                      setAllergies((prev) => prev.map((a) => (a.id === allergy.id ? { ...a, severity: val } : a)));
                    }}
                    className="w-28 h-9 text-xs bg-[#141519] border-[#28292e] text-[#e8e3da]"
                  >
                    <option value="mild">Mild</option>
                    <option value="moderate">Moderate</option>
                    <option value="severe">Severe / Anaphylaxis</option>
                  </Select>
                  <Input
                    value={allergy.reaction}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAllergies((prev) => prev.map((a) => (a.id === allergy.id ? { ...a, reaction: val } : a)));
                    }}
                    placeholder="Observed Reaction"
                    className="flex-1 min-w-[140px] h-9 text-xs bg-[#141519] border-[#28292e] text-[#e8e3da]"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveAllergy(allergy.id)}
                    className="h-9 w-9 text-[#f26a4b] hover:bg-[#f26a4b]/10"
                  >
                    <RxTrash className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
              {allergies.length === 0 && (
                <p className="text-xs text-[#8e8a83] italic py-1">No known drug allergies reported.</p>
              )}
            </div>

            {/* Current Medications sub-section */}
            <div className="rounded-xl bg-[#141519] border border-[#28292e] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-[#e8e3da]">Current Medications</h4>
                  <p className="text-[11px] text-[#8e8a83]">Therapeutics being taken prior to surgery admission.</p>
                </div>
                <Button variant="secondary" size="sm" onClick={handleAddMedication} className="h-7 text-xs">
                  <RxPlus className="mr-1" /> Add Medication
                </Button>
              </div>

              {medications.map((med) => (
                <div key={med.id} className="flex flex-wrap items-center gap-2 bg-[#18191d] p-2.5 rounded-xl border border-[#28292e]">
                  <Input
                    value={med.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMedications((prev) => prev.map((m) => (m.id === med.id ? { ...m, name: val } : m)));
                    }}
                    placeholder="Medication Name (e.g. Amlodipine)"
                    className="flex-1 min-w-[140px] h-9 text-xs bg-[#141519] border-[#28292e] text-[#e8e3da]"
                  />
                  <Input
                    value={med.dose}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMedications((prev) => prev.map((m) => (m.id === med.id ? { ...m, dose: val } : m)));
                    }}
                    placeholder="Dose (e.g. 5 mg)"
                    className="w-24 h-9 text-xs bg-[#141519] border-[#28292e] text-[#e8e3da]"
                  />
                  <Input
                    value={med.frequency}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMedications((prev) => prev.map((m) => (m.id === med.id ? { ...m, frequency: val } : m)));
                    }}
                    placeholder="Frequency"
                    className="w-28 h-9 text-xs bg-[#141519] border-[#28292e] text-[#e8e3da]"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveMedication(med.id)}
                    className="h-9 w-9 text-[#f26a4b] hover:bg-[#f26a4b]/10"
                  >
                    <RxTrash className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
              {medications.length === 0 && (
                <p className="text-xs text-[#8e8a83] italic py-1">No chronic medications documented.</p>
              )}
            </div>
          </div>
        </div>

        {/* Section 3: Surgical Information */}
        <div className="rounded-2xl bg-[#18191d] p-6 border border-[#28292e] space-y-4">
          <div>
            <h3 className="font-newsreader italic text-xl text-[#e8e3da]">3. Surgical Intent & Department Assignment</h3>
            <p className="text-xs text-[#8e8a83]">Initial procedure booking details and consultant assignment.</p>
          </div>
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Planned Procedure" required error={errors.procedure}>
                <Input
                  value={procedure}
                  onChange={(e) => {
                    setProcedure(e.target.value);
                    if (errors.procedure) setErrors((prev) => ({ ...prev, procedure: "" }));
                  }}
                  placeholder="e.g. Right Total Knee Arthroplasty"
                  className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
                />
              </Field>

              <Field label="Assigned Lead Surgeon" required>
                <Select
                  value={surgeon}
                  onChange={(e) => setSurgeon(e.target.value)}
                  className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
                >
                  <option value="Dr. Amina Haddad">Dr. Amina Haddad (Consultant Orthopaedic)</option>
                  <option value="Mr. Ronald Miller">Mr. Ronald Miller (Consultant General)</option>
                  <option value="Ms. Sarah Jenkins">Ms. Sarah Jenkins (Vascular)</option>
                  <option value="Dr. Marcus Bell">Dr. Marcus Bell (Trauma)</option>
                </Select>
              </Field>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Clinical Department">
                <Select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
                >
                  <option value="General & Orthopaedic Surgery">General & Orthopaedic Surgery</option>
                  <option value="Vascular & Endovascular">Vascular & Endovascular</option>
                  <option value="Colorectal Surgery">Colorectal Surgery</option>
                  <option value="Trauma & Emergency">Trauma & Emergency</option>
                </Select>
              </Field>

              <Field label="Surgical Priority">
                <Select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                  className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
                >
                  <option value="Routine">Routine Elective</option>
                  <option value="Urgent">Urgent Priority (Next 48 hrs)</option>
                  <option value="Emergency">Emergency Threat to Life/Limb</option>
                </Select>
              </Field>

              <Field label="Initial Admission Status">
                <div className="h-10 flex items-center px-3.5 rounded-xl bg-[#141519] border border-[#28292e] text-xs text-[#006670] font-medium font-mono">
                  Direct Inpatient Admission
                </div>
              </Field>
            </div>

            <Field label="Pre-operative Special Instructions & Notes">
              <Textarea
                value={surgicalNotes}
                onChange={(e) => setSurgicalNotes(e.target.value)}
                placeholder="Include implant requirements, anatomical anomalies, blood crossmatch requests, or specific positioning needs..."
                rows={3}
                className="bg-[#141519] border-[#28292e] text-[#e8e3da]"
              />
            </Field>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="secondary" size="md" onClick={() => setCancelDialogOpen(true)}>
            Cancel
          </Button>
          <Button variant="primary" size="md" type="submit">
            <RxPerson className="mr-2 h-4 w-4" />
            Complete Registration
          </Button>
        </div>
      </form>

      {/* Cancel Confirmation Dialog */}
      <Dialog
        open={cancelDialogOpen}
        onOpenChange={setCancelDialogOpen}
        title="Discard Patient Registration?"
        description="Are you sure you want to cancel? Any unsaved changes in this form will be discarded."
        size="sm"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => setCancelDialogOpen(false)}>
              Keep Editing
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                setCancelDialogOpen(false);
                router.push("/patients");
              }}
            >
              Discard Changes
            </Button>
          </div>
        }
      >
        <p className="text-xs text-[#8e8a83]">
          If you want to continue later, click <strong className="text-[#e8e3da]">Keep Editing</strong> and then click <strong className="text-[#e8e3da]">Save Draft</strong>.
        </p>
      </Dialog>
    </div>
  );
}
