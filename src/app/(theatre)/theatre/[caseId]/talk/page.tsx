"use client";

import { useParams } from "next/navigation";
import { AllergyBar } from "@/components/shared/allergy-bar";
import { VoiceAssistant } from "@/components/shared/voice-assistant";
import { useAppData } from "@/lib/store";

/** Full-screen talk: just the orb and the answer, for the phone or the laptop. */
export default function TalkScreen() {
  const { caseId } = useParams<{ caseId: string }>();
  const { caseById, patientById } = useAppData();
  const c = caseById(caseId);
  const p = c && patientById(c.patientId);
  if (!c || !p) return <p className="py-10 text-ink-2">No case with id {caseId}.</p>;
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center gap-6 py-6">
      <div className="text-center">
        <h1 className="font-display text-2xl font-semibold">{p.name}</h1>
        <p className="text-sm text-ink-2">{c.procedure} · {c.orRoom}</p>
      </div>
      <AllergyBar allergies={p.allergies} />
      <VoiceAssistant caseId={caseId} />
    </div>
  );
}
