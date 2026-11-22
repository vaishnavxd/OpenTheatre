"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  RxActivityLog,
  RxArchive,
  RxArrowRight,
  RxCamera,
  RxCheck,
  RxChevronRight,
  RxClock,
  RxCross2,
  RxDesktop,
  RxEnterFullScreen,
  RxExclamationTriangle,
  RxGear,
  RxLockClosed,
  RxPaperPlane,
  RxPause,
  RxPlay,
  RxPlus,
  RxReader,
  RxSpeakerLoud,
  RxSpeakerOff,
} from "react-icons/rx";
import {
  CaseStatusBadge,
  EventStatusBadge,
} from "@/components/shared/status";
import { useAppData } from "@/lib/store";
import {
  ageFromDob,
  cn,
  formatTime,
  localId,
} from "@/lib/utils";
import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Card,
  CardContent,
  CardHeader,
  Dialog,
  Field,
  Input,
  Select,
  useToast,
} from "@/components/ui";
import { EVENT_CATEGORY_LABELS, type EventCategory, type EventStatus, type SurgicalEvent } from "@/types";

const SURGICAL_PHASES = [
  "1. Induction & Intubation",
  "2. Patient Positioning",
  "3. WHO Time-Out",
  "4. Surgical Incision",
  "5. Primary Procedure",
  "6. Sponge & Needle Count",
  "7. Wound Closure",
  "8. Sign-Out & Transfer",
];

const INITIAL_TRANSCRIPTS = [
  { id: "tr-1", time: "08:12:10", speaker: "Dr. Haddad (Surgeon)", text: "Team ready. Initiating WHO Time-Out for Margaret Thompson, right total knee arthroplasty." },
  { id: "tr-2", time: "08:12:35", speaker: "Dr. Rodriguez (Anesthetist)", text: "Airway secured, patient stable. Cefazolin 2g administered 15 minutes ago." },
  { id: "tr-3", time: "08:14:02", speaker: "Claire Evans (Scrub Nurse)", text: "Instruments and sponges accounted for. Baseline count ten sponges, two needle packs." },
  { id: "tr-4", time: "08:16:45", speaker: "Dr. Haddad (Surgeon)", text: "Mark verified on right knee. Skin incision begun with ten blade." },
  { id: "tr-5", time: "08:24:12", speaker: "Dr. Haddad (Surgeon)", text: "Distal femoral resection guide seated. Oscillating saw requested." },
  { id: "tr-6", time: "08:31:05", speaker: "Dr. Haddad (Surgeon)", text: "Trial femoral component size 4 inserted. Checking patellar tracking." },
];

export default function OperatingRoomCommandInterface() {
  const params = useParams<{ caseId: string }>();
  const caseId = params.caseId;
  const router = useRouter();
  const { toast } = useToast();
  const {
    caseById,
    patientById,
    eventsForCase,
    noteForCase,
    setEventStatus,
    addEvent,
    startSession,
    endSession,
    updateCase,
  } = useAppData();

  const surgicalCase = caseById(caseId);
  const patient = surgicalCase ? patientById(surgicalCase.patientId) : undefined;
  const caseEvents = surgicalCase ? eventsForCase(surgicalCase.id) : [];
  const note = surgicalCase ? noteForCase(surgicalCase.id) : undefined;

  // Live ticking timer
  const [elapsedSeconds, setElapsedSeconds] = useState(2745); // ~45 mins
  const [recordingState, setRecordingState] = useState<"recording" | "paused" | "stopped">("recording");
  const [currentPhaseIndex, setCurrentPhaseIndex] = useState(4); // Primary Procedure
  const [cameraFeed, setCameraFeed] = useState<"overhead" | "field" | "laparoscopic">("overhead");

  // Audio transcription streaming state
  const [transcripts, setTranscripts] = useState(INITIAL_TRANSCRIPTS);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  // Event modal & filtering
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [addEventOpen, setAddEventOpen] = useState(false);
  const [newEventDesc, setNewEventDesc] = useState("");
  const [newEventCategory, setNewEventCategory] = useState<EventCategory>("surgical_milestone");

  // Contextual Assistant State
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<
    Array<{ sender: "user" | "assistant"; text: string; time: string; citations?: string[] }>
  >([
    {
      sender: "assistant",
      text: "OT Copilot connected to Operating Suite 1. Ambient microphone & video sensors active. How can I assist with this procedure?",
      time: "08:12",
    },
  ]);

  // Timer interval
  useEffect(() => {
    if (recordingState !== "recording") return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((sec) => sec + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [recordingState]);

  // Format seconds to HH:MM:SS
  const formattedElapsed = useMemo(() => {
    const hrs = Math.floor(elapsedSeconds / 3600);
    const mins = Math.floor((elapsedSeconds % 3600) / 60);
    const secs = elapsedSeconds % 60;
    return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }, [elapsedSeconds]);

  if (!surgicalCase) {
    return (
      <div className="mx-auto mt-12 max-w-md rounded-2xl bg-[#18191d] border border-[#28292e] p-8 text-center">
        <RxDesktop className="mx-auto h-8 w-8 text-[#8e8a83]" />
        <h2 className="mt-3 font-newsreader italic text-xl text-[#e8e3da]">Operating Suite Not Found</h2>
        <p className="mt-1 text-xs text-[#8e8a83] font-sans">No active theatre record for case {caseId}.</p>
        <ButtonLink href="/operating-room" size="md" className="mt-5 rounded-xl font-bold">
          Back to Live Board
        </ButtonLink>
      </div>
    );
  }

  // Filtered timeline events
  const filteredEvents = caseEvents.filter((e) => {
    const matchCat = filterCategory === "all" || e.category === filterCategory;
    const matchStat = filterStatus === "all" || e.status === filterStatus;
    return matchCat && matchStat;
  });

  const pendingEventsCount = caseEvents.filter((e) => e.status === "pending").length;

  // Add simulated manual event
  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventDesc.trim()) return;
    addEvent({
      caseId: surgicalCase.id,
      patientId: surgicalCase.patientId,
      description: newEventDesc.trim(),
      category: newEventCategory,
      confidence: 1.0,
      status: "confirmed",
      source: "manual",
    });
    setNewEventDesc("");
    setAddEventOpen(false);
    toast({
      title: "Event Added",
      description: "Clinician manually logged event into intraoperative record.",
      tone: "success",
    });
  };

  // Assistant query handling
  const handleSendChat = (question?: string) => {
    const query = question || chatInput.trim();
    if (!query) return;

    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const userMsg = { sender: "user" as const, text: query, time };
    setChatMessages((prev) => [...prev, userMsg]);
    if (!question) setChatInput("");

    setTimeout(() => {
      let reply = "";
      let citations: string[] = [];

      if (query.toLowerCase().includes("count") || query.toLowerCase().includes("sponge")) {
        reply = "Sponge & Needle Count Status:\n• Sponges (Ray-Tec 4x4): 10 allocated, 10 verified accounted in sterile field.\n• Lap Sponges: 4 allocated, 4 placed & accounted.\n• Suture Needles: 2 packs (4 needles) accounted.\n• Visual sensor telemetry: 100% concordance with scrub nurse baseline count.";
        citations = ["Optical Sensor Rig 1", "Scrub Nurse Baseline Record"];
      } else if (query.toLowerCase().includes("antibiotic") || query.toLowerCase().includes("cefazolin")) {
        reply = "Prophylactic Antibiotic Verification:\n• Cefazolin 2g IV administered at 07:57:30 (15 min prior to skin incision).\n• Recommended re-dosing interval: 4 hours (due at 11:57:30).\n• Allergy check: Patient has Penicillin anaphylaxis; beta-lactam cephalosporin tolerance documented on pre-op chart.";
        citations = ["Pre-Op Anesthesia Record", "Intraoperative Medication Log"];
      } else if (query.toLowerCase().includes("event") || query.toLowerCase().includes("summarize")) {
        reply = `Intraoperative Summary for ${patient?.name ?? "Patient"}:\n• Elapsed Duration: ${formattedElapsed}\n• Total Events Logged: ${caseEvents.length} (${caseEvents.filter(e => e.status === "confirmed").length} confirmed, ${pendingEventsCount} awaiting verification).\n• Current Operating Phase: ${SURGICAL_PHASES[currentPhaseIndex]}.\n• No protocol deviations or critical unexpected events flagged.`;
        citations = ["Event Intelligence Stream", "Operating Suite 1 Telemetry"];
      } else {
        reply = `Clinical Intelligence response for: "${query}"\nBased on case records for ${surgicalCase.procedure}, all telemetry feeds and vital signs remain within expected hemodynamic parameters. Note that all AI responses are decision support aids and must be validated by the attending surgical team.`;
        citations = ["Surgical Case Plan", "Ambient Sensing Model"];
      }

      setChatMessages((prev) => [
        ...prev,
        {
          sender: "assistant",
          text: reply,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          citations,
        },
      ]);
    }, 400);
  };

  return (
    <div className="space-y-7 max-w-[1700px] mx-auto">
      {/* Clinician-In-The-Loop Safety Notice */}
      <div className="rounded-2xl bg-[#006670]/10 border border-[#006670]/30 px-5 py-3.5 flex items-center justify-between text-xs text-[#2dd4bf]">
        <div className="flex items-center gap-3">
          <RxExclamationTriangle className="size-4 text-[#006670] shrink-0" />
          <span className="font-sans">
            <strong className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2dd4bf] mr-1">CLINICIAN-IN-THE-LOOP STANDARD:</strong> Ambient audio transcription and sensor detection are clinical decision-support aids. All events and documentation require attending verification.
          </span>
        </div>
        <span className="hidden sm:inline-block rounded-full bg-[#006670]/20 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#2dd4bf]">
          Sensors Active
        </span>
      </div>

      {/* TOP SECTION: Command Header with Live Timer - Ninix Editorial */}
      <div className="rounded-2xl bg-[#18191d] border border-[#28292e] border-l-4 border-l-[#006670] p-6 lg:p-7 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-wrap items-center gap-5">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0059bb]/15 border border-[#0059bb]/30 text-[#0059bb] font-mono font-bold text-base">
              {surgicalCase.orRoom}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono text-xs font-bold text-[#8e8a83]">{surgicalCase.id}</span>
                <h1 className="text-2xl lg:text-3xl font-newsreader italic text-[#e8e3da] font-normal tracking-tight">
                  {surgicalCase.procedure}
                </h1>
                <CaseStatusBadge status={surgicalCase.status} />
              </div>
              <p className="mt-1.5 text-xs text-[#8e8a83] font-sans">
                Patient: <strong className="text-[#e8e3da] font-semibold">{patient?.name}</strong> ({patient?.id}) · Lead Surgeon: <strong className="text-[#e8e3da] font-semibold">{surgicalCase.surgeon}</strong> · Anesthetist: {surgicalCase.anesthesiologist}
              </p>
            </div>
          </div>

          {/* Right Timer & Status Controls */}
          <div className="flex flex-wrap items-center gap-5 bg-[#141519] border border-[#28292e] px-6 py-3 rounded-2xl">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#8e8a83] block">Incision Elapsed</span>
              <span className="font-mono text-2xl font-bold tabular-nums text-[#e8e3da] flex items-center gap-2 mt-0.5">
                <span className="size-2 rounded-full bg-[#0059bb] animate-pulse" />
                {formattedElapsed}
              </span>
            </div>

            <div className="h-8 w-px bg-[#28292e] hidden sm:block" />

            <div className="flex items-center gap-3">
              {recordingState === "recording" ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setRecordingState("paused");
                    toast({ title: "Capture Paused", tone: "info" });
                  }}
                  className="rounded-xl h-9 px-4 text-xs text-[#f59e0b] border-[#f59e0b]/30 hover:bg-[#f59e0b]/10 font-bold"
                >
                  <RxPause className="mr-1.5" /> Pause Capture
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setRecordingState("recording");
                    toast({ title: "Capture Resumed", tone: "success" });
                  }}
                  className="rounded-xl h-9 px-4 text-xs font-bold"
                >
                  <RxPlay className="mr-1.5" /> Resume Capture
                </Button>
              )}

              <ButtonLink
                href={`/documentation/${surgicalCase.id}`}
                variant="secondary"
                size="sm"
                className="rounded-xl h-9 px-4 text-xs font-semibold"
              >
                <RxReader className="mr-1.5" /> Operative Note
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>

      {/* THREE-COLUMN MULTI-PANEL COMMAND WORKSPACE */}
      <div className="grid gap-7 xl:grid-cols-12 items-start">
        {/* =========================================================================
            LEFT COLUMN (3 COLS): Patient Context & Operating Room Status
           ========================================================================= */}
        <div className="xl:col-span-3 space-y-6">
          {/* Patient Context Panel */}
          <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 space-y-4">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">Patient Context</p>
              <h3 className="font-newsreader italic text-lg text-[#e8e3da] mt-0.5">Clinical Alerts</h3>
            </div>

            {patient && (
              <div className="space-y-4 text-xs">
                <div className="flex items-center gap-3 pb-3 border-b border-[#28292e]">
                  <Avatar name={patient.name} size="sm" />
                  <div>
                    <p className="font-semibold text-[#e8e3da] text-sm font-sans">{patient.name}</p>
                    <p className="font-mono text-[10px] text-[#8e8a83] tabular-nums mt-0.5">
                      {patient.id} · {ageFromDob(patient.dob)}y {patient.gender[0]} · Blood: <strong className="text-[#e8e3da]">{patient.bloodGroup}</strong>
                    </p>
                  </div>
                </div>

                {/* Severe Allergy Alerts */}
                {patient.allergies.length > 0 ? (
                  <div className="rounded-xl bg-[#f26a4b]/15 border border-[#f26a4b]/35 p-3.5 space-y-1">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#f26a4b] flex items-center gap-1.5">
                      <RxExclamationTriangle className="size-3.5" /> Documented Allergies
                    </span>
                    {patient.allergies.map((a) => (
                      <p key={a.id} className="text-xs text-[#f26a4b] font-sans">
                        • <strong className="text-[#e8e3da]">{a.allergen}</strong>: {a.reaction} ({a.severity})
                      </p>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-[#10b981] flex items-center gap-1.5 font-medium font-sans">
                    <RxCheck className="h-4 w-4" /> No drug allergies recorded
                  </div>
                )}

                {/* Medical History */}
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8e8a83] block">Medical History</span>
                  <p className="text-[#e8e3da] text-xs mt-1 leading-relaxed font-sans">{patient.medicalHistory}</p>
                </div>

                {/* Active Medications */}
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8e8a83] block">Active Therapeutics</span>
                  <ul className="mt-1 space-y-1 text-xs text-[#8e8a83] font-sans">
                    {patient.medications.slice(0, 3).map((m) => (
                      <li key={m.id}>• {m.name} {m.dose} ({m.frequency})</li>
                    ))}
                  </ul>
                </div>

                {/* Pre-Op Notes */}
                {surgicalCase.notes && (
                  <div className="pt-3 border-t border-[#28292e]">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8e8a83] block">Surgeon Notes</span>
                    <p className="text-xs text-[#8e8a83] mt-1 leading-relaxed font-sans">{surgicalCase.notes}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Operating Room Status Panel */}
          <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 space-y-4">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">Room Status</p>
              <h3 className="font-newsreader italic text-lg text-[#e8e3da] mt-0.5">Surgical Phase & Equipment</h3>
            </div>

            <div className="space-y-4 text-xs">
              {/* Surgical Phases Stepper */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8e8a83]">Operating Phase</span>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#006670]">Phase {currentPhaseIndex + 1} of 8</span>
                </div>
                <div className="p-3.5 rounded-xl bg-[#141519] border border-[#28292e] space-y-3">
                  <p className="font-semibold text-sm text-[#e8e3da] font-sans">
                    {SURGICAL_PHASES[currentPhaseIndex]}
                  </p>
                  <div className="grid grid-cols-8 gap-1.5">
                    {SURGICAL_PHASES.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCurrentPhaseIndex(idx)}
                        className={`h-2 rounded-full transition-all ${
                          idx < currentPhaseIndex
                            ? "bg-[#006670]"
                            : idx === currentPhaseIndex
                            ? "bg-[#0059bb] shadow-sm shadow-[#0059bb]/50"
                            : "bg-[#28292e]"
                        }`}
                        title={SURGICAL_PHASES[idx]}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Environmental Telemetry */}
              <div className="rounded-xl bg-[#141519] border border-[#28292e] p-3.5 space-y-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8e8a83] block">Suite Environmental Telemetry</span>
                <div className="grid grid-cols-2 gap-2 text-xs tabular-nums text-[#8e8a83] font-mono">
                  <div>Pressure: <strong className="text-[#e8e3da]">+24.8 Pa</strong></div>
                  <div>Airflow: <strong className="text-[#10b981]">Laminar Active</strong></div>
                  <div>Temp: <strong className="text-[#e8e3da]">19.4°C</strong></div>
                  <div>Humidity: <strong className="text-[#e8e3da]">48% RH</strong></div>
                </div>
              </div>

              {/* Scrubbed Team Members */}
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8e8a83] block mb-2">Scrubbed Team</span>
                <div className="space-y-1.5">
                  {surgicalCase.team.map((m) => (
                    <div key={m.id} className="flex justify-between items-center text-xs text-[#8e8a83]">
                      <span className="text-[#e8e3da] font-medium truncate font-sans">{m.name}</span>
                      <span className="font-mono text-[10px] text-[#65625c] shrink-0 uppercase tracking-wider">{m.role}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* =========================================================================
            MIDDLE COLUMN (5 COLS): Visual Intelligence & Audio Transcription
           ========================================================================= */}
        <div className="xl:col-span-5 space-y-6">
          {/* Visual Monitoring Panel */}
          <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 space-y-4 overflow-hidden">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">Visual Intelligence</p>
                <h3 className="font-newsreader italic text-lg text-[#e8e3da] mt-0.5">Instrument & Sponge Tracking</h3>
              </div>
              <div className="flex items-center gap-1.5 rounded-full bg-[#10b981]/15 border border-[#10b981]/30 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#34d399]">
                <span className="size-1.5 rounded-full bg-[#10b981]" />
                1080p 60FPS
              </div>
            </div>

            {/* Simulated Surgical Camera Viewfinder */}
            <div className="relative aspect-video w-full rounded-2xl border border-[#28292e] bg-[#0c0d10] overflow-hidden select-none flex flex-col justify-between p-4 shadow-inner">
              {/* HUD Overlay Top */}
              <div className="flex items-center justify-between z-10 font-mono text-[10px] font-bold uppercase tracking-wider text-[#e8e3da] bg-[#101114]/80 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-[#28292e]">
                <span className="text-[#0059bb]">CAM-01 · OVERHEAD FIELD</span>
                <span className="flex items-center gap-1.5 text-[#f26a4b] tabular-nums">
                  <span className="size-1.5 rounded-full bg-[#f26a4b] animate-pulse" />
                  REC [{formattedElapsed}]
                </span>
                <span className="text-[#8e8a83]">FOV: 85° AUTO-TRACK</span>
              </div>

              {/* Center Crosshairs & Simulated Instrument Bounding Boxes */}
              <div className="relative flex-1 flex items-center justify-center">
                {/* Subtle Grid crosshairs */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
                  <div className="w-full h-px bg-[#0059bb]" />
                  <div className="h-full w-px bg-[#0059bb]" />
                </div>

                {/* Bounding Box 1: Surgical Scissors */}
                <div className="absolute top-1/4 left-1/4 border border-[#0059bb] bg-[#0059bb]/15 backdrop-blur-sm p-2.5 rounded-xl text-xs text-[#e8e3da] shadow-lg">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#60a5fa]">
                    <RxGear className="size-3" /> MAYO SCISSORS (98.4%)
                  </div>
                  <span className="font-mono text-[9px] text-[#8e8a83] block mt-0.5">Trajectory: In sterile field</span>
                </div>

                {/* Bounding Box 2: Lap Sponge */}
                <div className="absolute bottom-1/4 right-1/4 border border-[#f59e0b] bg-[#f59e0b]/15 backdrop-blur-sm p-2.5 rounded-xl text-xs text-[#e8e3da] shadow-lg">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#fbbf24]">
                    <RxArchive className="size-3" /> LAP SPONGE #04 (99.1%)
                  </div>
                  <span className="font-mono text-[9px] text-[#8e8a83] block mt-0.5">Radiopaque ribbon detected</span>
                </div>

                {/* Live Watermark Center */}
                <p className="text-center font-mono text-[10px] font-bold uppercase text-[#65625c] tracking-[0.2em]">
                  OPTICAL SENSING HUD
                </p>
              </div>

              {/* HUD Overlay Bottom */}
              <div className="flex items-center justify-between z-10 font-mono text-[10px] text-[#8e8a83] bg-[#101114]/80 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-[#28292e] tabular-nums">
                <span>LATENCY: 12ms</span>
                <span className="text-[#0059bb] font-bold uppercase">14 INSTRUMENTS DETECTED</span>
                <span>TIME-OUT: CLEARED</span>
              </div>
            </div>

            {/* Feed Switcher Controls */}
            <div className="flex items-center justify-between text-xs pt-1">
              <div className="inline-flex items-center gap-1 rounded-xl bg-[#141519] border border-[#28292e] p-1">
                <button
                  type="button"
                  onClick={() => setCameraFeed("overhead")}
                  className={cn(
                    "px-3 py-1 rounded-lg font-mono text-[10px] font-bold uppercase tracking-wider transition-all",
                    cameraFeed === "overhead" ? "bg-[#0059bb] text-white" : "text-[#8e8a83] hover:text-[#e8e3da]",
                  )}
                >
                  Overhead
                </button>
                <button
                  type="button"
                  onClick={() => setCameraFeed("field")}
                  className={cn(
                    "px-3 py-1 rounded-lg font-mono text-[10px] font-bold uppercase tracking-wider transition-all",
                    cameraFeed === "field" ? "bg-[#0059bb] text-white" : "text-[#8e8a83] hover:text-[#e8e3da]",
                  )}
                >
                  Close Field
                </button>
                <button
                  type="button"
                  onClick={() => setCameraFeed("laparoscopic")}
                  className={cn(
                    "px-3 py-1 rounded-lg font-mono text-[10px] font-bold uppercase tracking-wider transition-all",
                    cameraFeed === "laparoscopic" ? "bg-[#0059bb] text-white" : "text-[#8e8a83] hover:text-[#e8e3da]",
                  )}
                >
                  Rig Cam 2
                </button>
              </div>
              <span className="font-mono text-[10px] text-[#65625c]">Simulated Optical Stream</span>
            </div>
          </div>

          {/* Audio & Live Transcription Panel */}
          <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">Ambient Audio Stream</p>
                <h3 className="font-newsreader italic text-lg text-[#e8e3da] mt-0.5">Speech Diarization</h3>
              </div>
              {recordingState === "recording" ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f26a4b]/15 border border-[#f26a4b]/30 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#f26a4b]">
                  <span className="size-1.5 rounded-full bg-[#f26a4b] animate-pulse" />
                  MIC LIVE
                </span>
              ) : (
                <span className="rounded-full bg-[#141519] border border-[#28292e] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#8e8a83]">
                  PAUSED
                </span>
              )}
            </div>

            {/* Waveform Visualizer */}
            <div className="flex items-center justify-between rounded-xl bg-[#141519] border border-[#28292e] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <RxSpeakerLoud className="h-4 w-4 text-[#0059bb]" />
                <span className="font-mono text-xs font-bold text-[#e8e3da]">Array Mic 4</span>
              </div>

              {/* Animated Waveform Bars */}
              <div className="flex items-center gap-1 h-5">
                {[12, 24, 16, 32, 20, 28, 14, 30, 18, 22, 10, 26, 15, 34, 21, 17, 29, 13].map((h, i) => (
                  <span
                    key={i}
                    className={cn(
                      "w-1 rounded-full transition-all duration-300",
                      recordingState === "recording" ? "bg-[#0059bb]" : "bg-[#28292e]",
                    )}
                    style={{
                      height: recordingState === "recording" ? `${(h * 0.5) + (i % 3) * 3}px` : "4px",
                    }}
                  />
                ))}
              </div>

              <span className="font-mono text-[10px] text-[#65625c] tabular-nums">48 kHz · 24-bit</span>
            </div>

            {/* Streaming Transcript Log */}
            <div className="max-h-64 overflow-y-auto space-y-3 rounded-2xl bg-[#141519] border border-[#28292e] p-4 text-xs">
              {transcripts.map((t) => (
                <div key={t.id} className="space-y-1 pb-3 border-b border-[#28292e] last:border-0 last:pb-0">
                  <div className="flex items-center justify-between text-xs text-[#8e8a83]">
                    <span className="font-mono text-[11px] font-bold text-[#006670]">{t.speaker}</span>
                    <span className="font-mono text-[10px] text-[#65625c] tabular-nums">{t.time}</span>
                  </div>
                  <p className="text-[#e8e3da] text-xs leading-relaxed font-sans">{t.text}</p>
                </div>
              ))}
              <div ref={transcriptEndRef} />
            </div>

            {/* Utterance Simulator */}
            <div className="flex items-center justify-between text-xs text-[#65625c] pt-1">
              <span className="font-mono text-[10px]">Theatre acoustic capture active</span>
              <Button
                variant="secondary"
                size="sm"
                className="h-8 text-xs px-3 rounded-xl font-medium"
                onClick={() => {
                  const newTr = {
                    id: localId("tr"),
                    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
                    speaker: "Dr. Haddad (Surgeon)",
                    text: "Check component alignment with trial rod. Pulsatile lavage irrigation ready.",
                  };
                  setTranscripts((prev) => [...prev, newTr]);
                  toast({ title: "Speech Ingested", description: "Audio transcript updated." });
                }}
              >
                <RxPlus className="mr-1" /> Simulate Utterance
              </Button>
            </div>
          </div>
        </div>

        {/* =========================================================================
            RIGHT COLUMN (4 COLS): Detected Events & AI Assistant
           ========================================================================= */}
        <div className="xl:col-span-4 space-y-6">
          {/* Detected Events Panel */}
          <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">Intraoperative Events</p>
                <h3 className="font-newsreader italic text-lg text-[#e8e3da] mt-0.5">
                  {pendingEventsCount} Pending Verification
                </h3>
              </div>
              <Button
                variant="secondary"
                size="sm"
                className="h-8 text-xs rounded-xl font-medium"
                onClick={() => setAddEventOpen(true)}
              >
                <RxPlus className="mr-1" /> Log Event
              </Button>
            </div>

            {/* Event Filter Pills */}
            <div className="flex items-center justify-between gap-2">
              <Select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="h-8 text-xs py-0"
              >
                <option value="all">All Categories</option>
                <option value="instrument_usage">Instruments</option>
                <option value="medication_administered">Medications</option>
                <option value="implant_placed">Implants</option>
                <option value="surgical_milestone">Milestones</option>
              </Select>

              <Select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="h-8 text-xs py-0"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="rejected">Rejected</option>
              </Select>
            </div>

            {/* Event Cards List */}
            <div className="max-h-72 overflow-y-auto space-y-2.5">
              {filteredEvents.map((evt) => {
                const isPending = evt.status === "pending";
                return (
                  <div
                    key={evt.id}
                    className={cn(
                      "rounded-xl p-3.5 transition-all space-y-2",
                      isPending
                        ? "bg-[#f59e0b]/10 border border-[#f59e0b]/30"
                        : "bg-[#141519] border border-[#28292e]",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-[#e8e3da] leading-snug font-sans">
                        {evt.description}
                      </span>
                      <EventStatusBadge status={evt.status} />
                    </div>

                    <div className="flex items-center justify-between text-xs text-[#8e8a83] font-mono text-[10px] tabular-nums">
                      <span>{formatTime(evt.timestamp)} · {EVENT_CATEGORY_LABELS[evt.category]}</span>
                      <span className="text-[#0059bb] font-bold">{Math.round(evt.confidence * 100)}% conf</span>
                    </div>

                    {/* Actions */}
                    {isPending && (
                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#28292e]">
                        <Button
                          variant="secondary"
                          size="sm"
                          className="h-7 text-xs px-3 rounded-xl text-[#f26a4b] hover:bg-[#f26a4b]/15"
                          onClick={() => {
                            setEventStatus(evt.id, "rejected");
                            toast({ title: "Event Rejected", description: "Excluded from surgical note." });
                          }}
                        >
                          <RxCross2 className="mr-1" /> Reject
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          className="h-7 text-xs px-3 rounded-xl font-bold"
                          onClick={() => {
                            setEventStatus(evt.id, "confirmed");
                            toast({ title: "Event Confirmed", description: "Added to surgical record." });
                          }}
                        >
                          <RxCheck className="mr-1" /> Confirm
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}

              {filteredEvents.length === 0 && (
                <p className="text-center text-xs text-[#8e8a83] py-6 font-sans">No events match filter criteria.</p>
              )}
            </div>
          </div>

          {/* Contextual AI Assistant Panel */}
          <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-6 space-y-4">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">Intraoperative Copilot</p>
              <h3 className="font-newsreader italic text-lg text-[#e8e3da] mt-0.5">Clinical Inquiries</h3>
            </div>

            {/* Quick Chips */}
            <div className="flex flex-wrap gap-2">
              {[
                "Sponge & needle count",
                "Antibiotic timing",
                "Summarize events",
              ].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleSendChat(chip)}
                  className="rounded-full bg-[#141519] hover:bg-[#1f2026] border border-[#28292e] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0059bb] transition-all active:scale-[0.98]"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Chat Message Window */}
            <div className="max-h-60 overflow-y-auto space-y-2.5 rounded-2xl bg-[#141519] border border-[#28292e] p-4 text-xs">
              {chatMessages.map((msg, i) => (
                <div
                  key={i}
                  className={cn(
                    "p-3 rounded-xl space-y-1.5 text-xs",
                    msg.sender === "user"
                      ? "bg-[#1f2026] text-[#e8e3da] ml-4 border border-[#28292e]"
                      : "bg-[#0059bb]/10 text-[#e8e3da] border border-[#0059bb]/30 mr-2",
                  )}
                >
                  <div className="flex justify-between font-mono text-[10px] text-[#8e8a83]">
                    <span className={msg.sender === "assistant" ? "text-[#0059bb] font-bold uppercase tracking-wider" : "text-[#8e8a83]"}>
                      {msg.sender === "assistant" ? "OT Copilot" : "You (Dr. Haddad)"}
                    </span>
                    <span className="tabular-nums">{msg.time}</span>
                  </div>
                  <p className="whitespace-pre-line leading-relaxed text-xs font-sans">{msg.text}</p>
                  {msg.citations && msg.citations.length > 0 && (
                    <div className="mt-1.5 pt-1.5 border-t border-[#28292e] font-mono text-[9px] text-[#65625c] flex flex-wrap gap-1.5">
                      <span>Sources:</span>
                      {msg.citations.map((c, idx) => (
                        <span key={idx} className="text-[#0059bb] font-bold underline">{c}</span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Chat Input Field */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendChat();
              }}
              className="flex items-center gap-2"
            >
              <Input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask about counts, timing, dosages..."
                className="h-10 text-xs flex-1 rounded-xl px-4"
              />
              <Button type="submit" variant="primary" size="icon" className="h-10 w-10 rounded-xl shrink-0 font-bold">
                <RxPaperPlane className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </div>
      </div>

      {/* Manual Event Modal */}
      <Dialog
        open={addEventOpen}
        onOpenChange={setAddEventOpen}
        title="Manual Event Entry"
        description="Log an event directly into the intraoperative record."
        size="md"
        footer={
          <div className="flex gap-2.5">
            <Button variant="secondary" size="sm" onClick={() => setAddEventOpen(false)} className="rounded-xl">
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleCreateEvent} className="rounded-xl font-bold">
              Confirm Entry
            </Button>
          </div>
        }
      >
        <div className="space-y-4 py-2">
          <Field label="Event Description" required>
            <Input
              value={newEventDesc}
              onChange={(e) => setNewEventDesc(e.target.value)}
              placeholder="e.g. Tourniquet inflated to 250 mmHg"
            />
          </Field>

          <Field label="Event Category">
            <Select
              value={newEventCategory}
              onChange={(e) => setNewEventCategory(e.target.value as EventCategory)}
            >
              <option value="surgical_milestone">Surgical Milestone</option>
              <option value="instrument_usage">Instrument Usage</option>
              <option value="medication_administered">Medication Administered</option>
              <option value="implant_placed">Implant Placed</option>
              <option value="protocol_deviation">Protocol Deviation</option>
              <option value="unexpected_event">Unexpected Clinical Event</option>
            </Select>
          </Field>
        </div>
      </Dialog>
    </div>
  );
}
