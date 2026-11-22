"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  RxActivityLog,
  RxChatBubble,
  RxCheckCircled,
  RxChevronRight,
  RxEnter,
  RxExclamationTriangle,
  RxLightningBolt,
  RxLockClosed,
  RxMagnifyingGlass,
  RxPaperPlane,
  RxPerson,
  RxPlus,
  RxReader,
  RxReload,
} from "react-icons/rx";
import { PageHeader } from "@/components/layout/page-header";
import { CaseStatusBadge } from "@/components/shared/status";
import { useAppData } from "@/lib/store";
import { ageFromDob, formatDateTime, formatTime, localId, cn } from "@/lib/utils";
import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Card,
  CardContent,
  CardHeader,
  Input,
  Select,
  useToast,
} from "@/components/ui";

interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
  time: string;
  citations?: string[];
  warnings?: string[];
}

interface ConversationSession {
  id: string;
  title: string;
  updatedAt: string;
  caseId: string;
  messages: ChatMessage[];
}

export default function AssistantPage() {
  const { cases, patients, patientById, caseById, eventsForCase, noteForCase } = useAppData();
  const { toast } = useToast();

  const orderedCases = useMemo(
    () => [...cases].sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime()),
    [cases],
  );

  const [selectedCaseId, setSelectedCaseId] = useState(
    cases.find((item) => item.status === "in_progress")?.id ?? orderedCases[0]?.id ?? "",
  );

  const selectedCase = caseById(selectedCaseId);
  const patient = selectedCase ? patientById(selectedCase.patientId) : undefined;
  const events = selectedCase ? eventsForCase(selectedCase.id) : [];
  const note = selectedCase ? noteForCase(selectedCase.id) : undefined;

  // Conversations list
  const [conversations, setConversations] = useState<ConversationSession[]>([
    {
      id: "conv-1",
      title: "Knee Arthroplasty Briefing & Antibiotic Protocol",
      updatedAt: "08:30",
      caseId: "CASE-2026-0891",
      messages: [
        {
          id: "m-1",
          role: "assistant",
          text: "Good morning, Dr. Haddad. I am grounded in Margaret Thompson's operative chart for CASE-2026-0891 (Right Total Knee Replacement). You can query allergies, WHO checklist readiness, surgical equipment, or ambient event verification.",
          time: "08:30",
          citations: ["Theatre 1 Live Record", "Pre-Op Assessment Protocol"],
        },
      ],
    },
    {
      id: "conv-2",
      title: "Hernia Repair Pre-Op Checklist Review",
      updatedAt: "Yesterday",
      caseId: "CASE-2026-0892",
      messages: [
        {
          id: "m-2",
          role: "assistant",
          text: "Inguinal hernia case review ready for Arthur Davies (PT-1025). Consent and pre-op fasting verified.",
          time: "14:15",
        },
      ],
    },
  ]);

  const [activeConvId, setActiveConvId] = useState("conv-1");
  const [convSearch, setConvSearch] = useState("");
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const activeConv = conversations.find((c) => c.id === activeConvId) ?? conversations[0];

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeConv?.messages]);

  const handleNewConversation = () => {
    const newId = localId("conv");
    const newSession: ConversationSession = {
      id: newId,
      title: `Consultation: ${selectedCase?.procedure ?? "Clinical Inquiry"}`,
      updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      caseId: selectedCaseId,
      messages: [
        {
          id: localId("m"),
          role: "assistant",
          text: `Initialized clinical consultation regarding ${selectedCase?.procedure ?? "theatre case"}. How can I assist with this operative session?`,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          citations: ["Active Clinical Chart", "Synthetic Data Index"],
        },
      ],
    };
    setConversations((prev) => [newSession, ...prev]);
    setActiveConvId(newId);
    toast({ title: "New Conversation Started" });
  };

  const handleSendMessage = (customText?: string) => {
    const textToSend = customText || input.trim();
    if (!textToSend || !activeConv) return;

    const userMsg: ChatMessage = {
      id: localId("m"),
      role: "user",
      text: textToSend,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setConversations((prev) =>
      prev.map((c) => (c.id === activeConv.id ? { ...c, messages: [...c.messages, userMsg] } : c)),
    );
    if (!customText) setInput("");

    // Simulate structured clinical response
    setTimeout(() => {
      const q = textToSend.toLowerCase();
      let responseText = "";
      let citations: string[] = [];
      let warnings: string[] = [];

      if (q.includes("history") || q.includes("summary")) {
        responseText = `Patient Clinical Summary: ${patient?.name ?? "Patient"}\n\n` +
          `• Demographics: ${ageFromDob(patient?.dob ?? "1960-01-01")} yrs, ${patient?.gender}, Blood Group ${patient?.bloodGroup}\n` +
          `• Medical History: ${patient?.medicalHistory}\n` +
          `• Comorbidities: ${patient?.conditions.map((c) => `${c.name} (${c.status})`).join(", ") || "None"}\n` +
          `• Active Therapeutics: ${patient?.medications.map((m) => `${m.name} ${m.dose}`).join(", ") || "None"}`;
        citations = ["Electronic Patient Record", "Pre-Admission Clinic Note"];
        if (patient?.allergies.some((a) => a.severity === "severe")) {
          warnings = ["CRITICAL: Severe penicillin allergy documented. Beta-lactam antibiotics strictly contraindicated."];
        }
      } else if (q.includes("checklist") || q.includes("incomplete")) {
        const incomplete = selectedCase?.checklist.filter((c) => !c.completed) ?? [];
        responseText = `WHO Pre-Operative Checklist Status\n\n` +
          `Completion: ${selectedCase?.checklist.filter((c) => c.completed).length} / ${selectedCase?.checklist.length} items checked.\n\n` +
          (incomplete.length > 0
            ? `Pending Items:\n${incomplete.map((item) => `• ${item.label} ${item.required ? "(REQUIRED)" : ""}`).join("\n")}`
            : "• All WHO Surgical Safety Checklist criteria have been formally confirmed.");
        citations = ["WHO Surgical Checklist", "Theatre 1 Safety Gate"];
        if (incomplete.some((i) => i.required)) {
          warnings = ["Sign-in cannot proceed until all required safety items are completed."];
        }
      } else if (q.includes("plan") || q.includes("approach")) {
        responseText = `Surgical Plan: ${selectedCase?.procedure}\n\n` +
          `• Surgeon: ${selectedCase?.surgeon}\n` +
          `• Operating Suite: ${selectedCase?.orRoom}\n` +
          `• Expected Duration: ${selectedCase?.estimatedDurationMinutes} minutes\n` +
          `• Anesthesia Type: ${selectedCase?.anesthesiaType}\n` +
          `• Planned Instruments: ${selectedCase?.plannedInstruments.join(", ")}\n` +
          `• Implants: ${selectedCase?.plannedImplants.join(", ") || "None"}`;
        citations = ["Surgical Case Booking", "Equipment Preference Card"];
      } else if (q.includes("event") || q.includes("recent")) {
        responseText = `Intraoperative Event Intelligence Stream\n\n` +
          `Total events logged: ${events.length} (${events.filter((e) => e.status === "confirmed").length} confirmed, ${events.filter((e) => e.status === "pending").length} pending).\n\n` +
          events.slice(0, 4).map((e) => `• [${formatTime(e.timestamp)}] ${e.description} — Status: ${e.status} (${Math.round(e.confidence * 100)}% conf, Source: ${e.source})`).join("\n");
        citations = ["Ambient Audio NLP Log", "Optical Computer Vision HUD"];
      } else if (q.includes("document") || q.includes("note")) {
        responseText = `Operative Note Status\n\n` +
          `• Status: ${note ? note.status.toUpperCase() : "DRAFT PENDING"}\n` +
          `• Lead Author: ${note?.author ?? selectedCase?.surgeon}\n` +
          `• Completeness: ${note ? Math.round((note.sections.filter((s) => s.content.trim().length > 0).length / note.sections.length) * 100) : 0}% of 11 required sections populated.\n` +
          `• Verified events from theatre are automatically synthesized into Section 7 (Procedure Description).`;
        citations = ["Surgical Documentation Workspace", "Operative Note Template"];
      } else {
        responseText = `Clinical Response\n\n` +
          `Regarding your inquiry: "${textToSend}"\n\n` +
          `In the current clinical session for ${selectedCase?.procedure}, all patient monitoring feeds, vital signs, and equipment readiness checks are within established safe parameters. Please refer to primary laboratory and surgical documentation for definitive confirmation.`;
        citations = ["OT Copilot Synthetic Knowledge Base"];
      }

      const assistantMsg: ChatMessage = {
        id: localId("m"),
        role: "assistant",
        text: responseText,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        citations,
        warnings,
      };

      setConversations((prev) =>
        prev.map((c) => (c.id === activeConv.id ? { ...c, messages: [...c.messages, assistantMsg] } : c)),
      );
    }, 400);
  };

  const filteredConversations = conversations.filter((c) =>
    c.title.toLowerCase().includes(convSearch.toLowerCase()),
  );

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      {/* Safety Notice */}
      <div className="rounded-2xl bg-[#141519] border border-[#28292e] px-4 py-3 flex items-center justify-between text-xs text-[#8e8a83]">
        <div className="flex items-center gap-2.5">
          <RxLockClosed className="text-[#0059bb] h-4 w-4 shrink-0" />
          <span>
            <strong className="text-[#e8e3da]">CLINICAL AI COPILOT:</strong> Grounded strictly in demo case records and synthetic electronic charts. Responses are simulated decision aids.
          </span>
        </div>
        <Badge variant="teal">Demo LLM</Badge>
      </div>

      <PageHeader
        eyebrow="Clinical Decision Support"
        title="AI Assistant Workspace"
        description="Context-grounded clinical assistant for surgical history, checklist audits, instrument counts, and operative documentation."
      />

      {/* THREE-COLUMN WORKSPACE: Conversations / Chat / Context Panel */}
      <div className="grid gap-6 lg:grid-cols-12 min-h-[660px] items-start">
        {/* =========================================================================
            LEFT COLUMN (3 COLS): Conversation History & Sessions
           ========================================================================= */}
        <div className="lg:col-span-3 space-y-4">
          <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-4 flex flex-col h-[660px]">
            <div className="flex items-center justify-between pb-3 border-b border-[#28292e]">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#006670]">Sessions</p>
                <h3 className="font-semibold text-xs text-[#e8e3da] mt-0.5">Conversations</h3>
              </div>
              <Button variant="secondary" size="sm" onClick={handleNewConversation} className="h-7 text-xs">
                <RxPlus className="mr-1" /> New
              </Button>
            </div>

            <div className="py-3">
              <div className="relative">
                <RxMagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8e8a83]" />
                <Input
                  value={convSearch}
                  onChange={(e) => setConvSearch(e.target.value)}
                  placeholder="Search chats..."
                  className="pl-9 h-9 text-xs rounded-xl bg-[#141519] border-[#28292e] text-[#e8e3da]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
              {filteredConversations.map((conv) => {
                const isActive = conv.id === activeConvId;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => setActiveConvId(conv.id)}
                    className={cn(
                      "w-full text-left p-3 rounded-xl transition-all text-xs space-y-1 block",
                      isActive
                        ? "bg-[#202127] border border-[#28292e] text-[#e8e3da] font-semibold"
                        : "text-[#8e8a83] hover:bg-[#141519] hover:text-[#e8e3da]",
                    )}
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] text-[#8e8a83]">
                      <span>{conv.caseId}</span>
                      <span>{conv.updatedAt}</span>
                    </div>
                    <p className="truncate text-xs font-medium leading-snug">{conv.title}</p>
                    <p className="text-[11px] text-[#8e8a83] truncate">
                      {conv.messages[conv.messages.length - 1]?.text.slice(0, 45)}...
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Case Switcher in Bottom */}
            <div className="pt-3 border-t border-[#28292e] mt-auto">
              <label className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83] block mb-1.5">
                Active Surgical Case Target
              </label>
              <Select
                value={selectedCaseId}
                onChange={(e) => setSelectedCaseId(e.target.value)}
                className="h-9 text-xs font-medium bg-[#141519] border-[#28292e] text-[#e8e3da]"
              >
                {orderedCases.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} — {c.procedure}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </div>

        {/* =========================================================================
            MIDDLE COLUMN (6 COLS): Main Chat Conversation Area
           ========================================================================= */}
        <div className="lg:col-span-6 flex flex-col">
          <div className="rounded-2xl bg-[#18191d] border border-[#28292e] flex flex-col h-[660px] overflow-hidden">
            {/* Header with Case Label */}
            <div className="p-4 border-b border-[#28292e] flex items-center justify-between bg-[#141519]">
              <div className="flex items-center gap-2.5">
                <RxChatBubble className="text-[#0059bb] h-4 w-4" />
                <span className="text-sm font-semibold text-[#e8e3da] truncate max-w-sm">{activeConv?.title}</span>
              </div>
              <span className="font-mono text-xs font-bold text-[#006670] bg-[#18191d] border border-[#28292e] px-3 py-1 rounded-full">
                {selectedCase?.orRoom}
              </span>
            </div>

            {/* Suggested Question Chips */}
            <div className="p-3 border-b border-[#28292e] bg-[#141519]/50 flex flex-wrap gap-2 text-xs">
              {[
                "Summarize patient history",
                "Show surgical plan",
                "Check incomplete checklist items",
                "Summarize recent case events",
                "Show pending documentation",
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSendMessage(q)}
                  className="rounded-full bg-[#18191d] hover:bg-[#202127] border border-[#28292e] px-3 py-1 text-xs text-[#0059bb] font-medium transition-all active:scale-[0.98]"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Messages Scroll Area */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
              {activeConv?.messages.map((msg) => {
                const isAssistant = msg.role === "assistant";
                return (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex gap-3 text-xs",
                      isAssistant ? "items-start" : "items-start flex-row-reverse",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-mono font-bold",
                        isAssistant
                          ? "bg-[#0059bb]/15 border border-[#0059bb]/30 text-[#0059bb]"
                          : "bg-white/[0.08] text-[#e8e3da]",
                      )}
                    >
                      {isAssistant ? "AI" : "Dr"}
                    </span>

                    <div
                      className={cn(
                        "max-w-[85%] rounded-2xl p-4 space-y-2 leading-relaxed shadow-sm",
                        isAssistant
                          ? "bg-[#141519] border border-[#0059bb]/30 text-[#e8e3da]"
                          : "bg-[#202127] border border-[#28292e] text-[#e8e3da]",
                      )}
                    >
                      <div className="flex items-center justify-between text-[11px] text-[#8e8a83] pb-1 border-b border-[#28292e]">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0059bb]">
                          {isAssistant ? "OT Copilot AI" : "Dr. Amina Haddad"}
                        </span>
                        <span className="font-mono text-[10px]">{msg.time}</span>
                      </div>

                      {/* Warnings if any */}
                      {msg.warnings && msg.warnings.length > 0 && (
                        <div className="rounded-xl bg-[#f26a4b]/10 border border-[#f26a4b]/30 p-2.5 text-[#f26a4b] text-xs font-semibold space-y-0.5">
                          {msg.warnings.map((w, idx) => (
                            <p key={idx} className="flex items-center gap-1.5">
                              <RxExclamationTriangle className="h-3.5 w-3.5 shrink-0" /> {w}
                            </p>
                          ))}
                        </div>
                      )}

                      <div className="text-xs space-y-2 whitespace-pre-line text-[#e8e3da]">
                        {msg.text}
                      </div>

                      {/* Source Citations */}
                      {msg.citations && msg.citations.length > 0 && (
                        <div className="pt-2 border-t border-[#28292e] flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-[#8e8a83]">
                          <span>Sources:</span>
                          {msg.citations.map((c, idx) => (
                            <span key={idx} className="text-[#006670] font-semibold underline">
                              {c}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Input Bar */}
            <div className="p-3.5 border-t border-[#28292e] bg-[#141519]">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-2"
              >
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask a clinical question regarding the patient or theatre events..."
                  className="h-10 text-xs flex-1 rounded-xl px-4 bg-[#18191d] border-[#28292e] text-[#e8e3da]"
                />
                <Button type="submit" variant="primary" size="icon" className="h-10 w-10 rounded-xl shrink-0">
                  <RxPaperPlane className="h-4 w-4" />
                </Button>
              </form>
            </div>
          </div>
        </div>

        {/* =========================================================================
            RIGHT COLUMN (3 COLS): Current Patient & Case Context Panel
           ========================================================================= */}
        <div className="lg:col-span-3 space-y-4">
          <div className="rounded-2xl bg-[#18191d] border border-[#28292e] p-5 space-y-4">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#006670]">Active Grounding</p>
              <h3 className="font-semibold text-xs text-[#e8e3da] mt-0.5">Case Context</h3>
            </div>

            <div className="space-y-3.5 text-xs">
              {patient && selectedCase ? (
                <>
                  <div className="p-3.5 rounded-xl bg-[#141519] border border-[#28292e] space-y-1">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83] block">Patient Identity</span>
                    <Link href={`/patients/${patient.id}`} className="font-newsreader italic text-xl text-[#e8e3da] hover:text-[#0059bb] block truncate">
                      {patient.name}
                    </Link>
                    <p className="font-mono text-xs text-[#8e8a83] mt-0.5">
                      {patient.id} · {ageFromDob(patient.dob)}y {patient.gender[0]} · {patient.bloodGroup}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#141519] border border-[#28292e] space-y-1">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83] block">Planned Procedure</span>
                    <p className="font-semibold text-xs text-[#e8e3da]">{selectedCase.procedure}</p>
                    <p className="text-[11px] text-[#8e8a83] mt-0.5">
                      Room: {selectedCase.orRoom} · {selectedCase.surgeon}
                    </p>
                  </div>

                  {patient.allergies.length > 0 && (
                    <div className="rounded-xl bg-[#f26a4b]/10 border border-[#f26a4b]/30 p-3 text-xs">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#f26a4b] block mb-1">
                        Allergies Alert
                      </span>
                      {patient.allergies.map((a) => (
                        <p key={a.id} className="text-xs text-[#e8e3da]">
                          • {a.allergen} ({a.severity})
                        </p>
                      ))}
                    </div>
                  )}

                  <div className="p-3.5 rounded-xl bg-[#141519] border border-[#28292e] space-y-1">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83] block">Checklist Readiness</span>
                    <div className="flex items-center justify-between text-xs pt-0.5">
                      <span className="font-mono font-bold text-[#e8e3da]">
                        {selectedCase.checklist.filter((c) => c.completed).length} / {selectedCase.checklist.length} Verified
                      </span>
                      <Badge variant={selectedCase.checklist.every((c) => c.completed) ? "success" : "warning"}>
                        {selectedCase.checklist.every((c) => c.completed) ? "Cleared" : "Incomplete"}
                      </Badge>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#141519] border border-[#28292e] space-y-1">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83] block">Events Logged</span>
                    <p className="font-mono text-xs text-[#e8e3da] font-semibold">{events.length} detected events</p>
                    <p className="text-[11px] text-[#8e8a83] truncate">Latest: {events[events.length - 1]?.description || "None"}</p>
                  </div>

                  <div className="pt-2">
                    <ButtonLink
                      href={`/operating-room/${selectedCase.id}`}
                      variant="primary"
                      size="sm"
                      className="w-full justify-center"
                    >
                      Open Live Console
                    </ButtonLink>
                  </div>
                </>
              ) : (
                <p className="text-[#8e8a83] text-xs py-4 text-center">No case selected.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
