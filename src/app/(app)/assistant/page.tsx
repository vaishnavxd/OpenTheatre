"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { AskResult } from "@/types";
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

    // Real answer from the case record (the local AI on this laptop). The server cites every source.
    const caseId = selectedCase?.id;
    void (async () => {
      let responseText: string;
      let citations: string[] = [];
      try {
        if (!caseId) throw new Error("Pick a case first");
        const r = await api<AskResult>("/api/ai/ask", { body: { caseId, question: textToSend } });
        responseText = r.answer;
        citations = r.sources.map((x) => x.label);
      } catch (e) {
        responseText = `The assistant could not answer: ${e instanceof Error ? e.message : "unknown error"}`;
      }
      const assistantMsg: ChatMessage = {
        id: localId("m"), role: "assistant", text: responseText,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), citations, warnings: [],
      };
      setConversations((prev) => prev.map((c) => (c.id === activeConv.id ? { ...c, messages: [...c.messages, assistantMsg] } : c)));
    })();
  };

  const filteredConversations = conversations.filter((c) =>
    c.title.toLowerCase().includes(convSearch.toLowerCase()),
  );

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      {/* Safety Notice */}
      <div className="rounded-xl bg-inset border border-line px-4 py-3 flex items-center justify-between text-xs text-ink-2">
        <div className="flex items-center gap-2.5">
          <RxLockClosed className="text-accent h-4 w-4 shrink-0" />
          <span>
            <strong className="text-ink">Answers come from the case record only</strong> and name the entries they used. If it is not in the record, the assistant says so. Decision support, not a clinician.
          </span>
        </div>
        <Badge variant="teal">Cited answers</Badge>
      </div>

      <PageHeader
        eyebrow="Assistant"
        title="Ask the assistant"
        description="Ask about a patient, a case or what happened in theatre. Every answer cites the record it came from."
      />

      {/* THREE-COLUMN WORKSPACE: Conversations / Chat / Context Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 min-h-[660px] items-start">
        {/* =========================================================================
            LEFT COLUMN (3 COLS): Conversation History & Sessions
           ========================================================================= */}
        <div className="lg:col-span-3 space-y-4">
          <div className="rounded-xl bg-surface border border-line p-4 flex flex-col h-[660px]">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <div>
                <p className="text-xs font-medium text-accent">Sessions</p>
                <h3 className="font-semibold text-xs text-ink mt-0.5">Conversations</h3>
              </div>
              <Button variant="secondary" size="sm" onClick={handleNewConversation} className="h-7 text-xs">
                <RxPlus className="mr-1" /> New
              </Button>
            </div>

            <div className="py-3">
              <div className="relative">
                <RxMagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-2" />
                <Input
                  value={convSearch}
                  onChange={(e) => setConvSearch(e.target.value)}
                  placeholder="Search chats..."
                  className="pl-9 h-9 text-xs rounded-xl bg-inset border-line text-ink"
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
                        ? "bg-elevated border border-line text-ink font-semibold"
                        : "text-ink-2 hover:bg-inset hover:text-ink",
                    )}
                  >
                    <div className="flex items-center justify-between font-mono text-[11px] text-ink-2">
                      <span>{conv.caseId}</span>
                      <span>{conv.updatedAt}</span>
                    </div>
                    <p className="truncate text-xs font-medium leading-snug">{conv.title}</p>
                    <p className="text-[11px] text-ink-2 truncate">
                      {conv.messages[conv.messages.length - 1]?.text.slice(0, 45)}...
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Case Switcher in Bottom */}
            <div className="pt-3 border-t border-line mt-auto">
              <label className="text-xs text-ink-2 block mb-1.5">
                Active Surgical Case Target
              </label>
              <Select
                value={selectedCaseId}
                onChange={(e) => setSelectedCaseId(e.target.value)}
                className="h-9 text-xs font-medium bg-inset border-line text-ink"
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
          <div className="rounded-xl bg-surface border border-line flex flex-col h-[660px] overflow-hidden">
            {/* Header with Case Label */}
            <div className="p-4 border-b border-line flex items-center justify-between bg-inset">
              <div className="flex items-center gap-2.5">
                <RxChatBubble className="text-accent h-4 w-4" />
                <span className="text-sm font-semibold text-ink truncate max-w-sm">{activeConv?.title}</span>
              </div>
              <span className="font-mono text-xs font-semibold text-accent bg-surface border border-line px-3 py-1 rounded-full">
                {selectedCase?.orRoom}
              </span>
            </div>

            {/* Suggested Question Chips */}
            <div className="p-3 border-b border-line bg-inset/50 flex flex-wrap gap-2 text-xs">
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
                  className="rounded-full bg-surface hover:bg-elevated border border-line px-3 py-1 text-xs text-accent font-medium transition-all active:scale-[0.98]"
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
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-mono font-semibold",
                        isAssistant
                          ? "bg-accent/15 border border-accent/30 text-accent"
                          : "bg-white/[0.08] text-ink",
                      )}
                    >
                      {isAssistant ? "AI" : "Dr"}
                    </span>

                    <div
                      className={cn(
                        "max-w-[85%] rounded-xl p-4 space-y-2 leading-relaxed shadow-sm",
                        isAssistant
                          ? "bg-inset border border-accent/30 text-ink"
                          : "bg-elevated border border-line text-ink",
                      )}
                    >
                      <div className="flex items-center justify-between text-[11px] text-ink-2 pb-1 border-b border-line">
                        <span className="text-xs font-medium text-accent">
                          {isAssistant ? "OT Copilot AI" : "Dr. Amina Haddad"}
                        </span>
                        <span className="font-mono text-[11px]">{msg.time}</span>
                      </div>

                      {/* Warnings if any */}
                      {msg.warnings && msg.warnings.length > 0 && (
                        <div className="rounded-xl bg-critical/10 border border-critical/30 p-2.5 text-critical text-xs font-semibold space-y-0.5">
                          {msg.warnings.map((w, idx) => (
                            <p key={idx} className="flex items-center gap-1.5">
                              <RxExclamationTriangle className="h-3.5 w-3.5 shrink-0" /> {w}
                            </p>
                          ))}
                        </div>
                      )}

                      <div className="text-xs space-y-2 whitespace-pre-line text-ink">
                        {msg.text}
                      </div>

                      {/* Source Citations */}
                      {msg.citations && msg.citations.length > 0 && (
                        <div className="pt-2 border-t border-line flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-ink-2">
                          <span>Sources:</span>
                          {msg.citations.map((c, idx) => (
                            <span key={idx} className="text-accent font-semibold underline">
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
            <div className="p-3.5 border-t border-line bg-inset">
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
                  className="h-10 min-w-0 text-xs flex-1 rounded-xl px-4 bg-surface border-line text-ink"
                />
                <Button type="submit" variant="primary" size="icon" aria-label="Send question" className="h-10 w-10 rounded-xl shrink-0">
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
          <div className="rounded-xl bg-surface border border-line p-5 space-y-4">
            <div>
              <p className="text-xs font-medium text-accent">Active Grounding</p>
              <h3 className="font-semibold text-xs text-ink mt-0.5">Case Context</h3>
            </div>

            <div className="space-y-3.5 text-xs">
              {patient && selectedCase ? (
                <>
                  <div className="p-3.5 rounded-xl bg-inset border border-line space-y-1">
                    <span className="text-xs text-ink-2 block">Patient Identity</span>
                    <Link href={`/patients/${patient.id}`} className="font-display text-xl text-ink hover:text-accent block truncate">
                      {patient.name}
                    </Link>
                    <p className="font-mono text-xs text-ink-2 mt-0.5">
                      {patient.id} · {ageFromDob(patient.dob)}y {patient.gender[0]} · {patient.bloodGroup}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-inset border border-line space-y-1">
                    <span className="text-xs text-ink-2 block">Planned Procedure</span>
                    <p className="font-semibold text-xs text-ink">{selectedCase.procedure}</p>
                    <p className="text-[11px] text-ink-2 mt-0.5">
                      Room: {selectedCase.orRoom} · {selectedCase.surgeon}
                    </p>
                  </div>

                  {patient.allergies.length > 0 && (
                    <div className="rounded-xl bg-critical/10 border border-critical/30 p-3 text-xs">
                      <span className="text-xs font-medium text-critical block mb-1">
                        Allergies Alert
                      </span>
                      {patient.allergies.map((a) => (
                        <p key={a.id} className="text-xs text-ink">
                          • {a.allergen} ({a.severity})
                        </p>
                      ))}
                    </div>
                  )}

                  <div className="p-3.5 rounded-xl bg-inset border border-line space-y-1">
                    <span className="text-xs text-ink-2 block">Checklist Readiness</span>
                    <div className="flex items-center justify-between text-xs pt-0.5">
                      <span className="font-mono font-semibold text-ink">
                        {selectedCase.checklist.filter((c) => c.completed).length} / {selectedCase.checklist.length} Verified
                      </span>
                      <Badge variant={selectedCase.checklist.every((c) => c.completed) ? "success" : "warning"}>
                        {selectedCase.checklist.every((c) => c.completed) ? "Cleared" : "Incomplete"}
                      </Badge>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-inset border border-line space-y-1">
                    <span className="text-xs text-ink-2 block">Events Logged</span>
                    <p className="font-mono text-xs text-ink font-semibold">{events.length} detected events</p>
                    <p className="text-[11px] text-ink-2 truncate">Latest: {events[events.length - 1]?.description || "None"}</p>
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
                <p className="text-ink-2 text-xs py-4 text-center">No case selected.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
