"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ArrowUp, Bone, HeartPulse, ListChecks, Mic, MicOff, PanelLeft, Plus, Scissors, ShieldAlert, Stethoscope, Syringe, Timer, Trash2, Volume2, VolumeX } from "lucide-react";
import { AnswerCard } from "@/components/shared/answer-visual";
import { VoiceOrb, type OrbState } from "@/components/shared/voice-orb";
import { api, ApiError } from "@/lib/api";
import { micSupported, startHearing, type Hearing } from "@/lib/hear";
import { useAppData } from "@/lib/store";
import { level as voiceLevel, speak, stopSpeaking } from "@/lib/voice-out";
import { splitWake } from "@/lib/wake";
import { ageFromDob, cn, localId } from "@/lib/utils";
import type { AskResult, SurgicalCase } from "@/types";

type Msg = { id: string; role: "doctor"; text: string } | { id: string; role: "tara"; ask?: AskResult; error?: string };
type Chat = { id: string; caseId: string; title: string; at: number; messages: Msg[] };

const KEY = "ot_copilot_tara_chats";
const noop = () => () => {};
const load = (): Chat[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]") as Chat[]; } catch { return []; } };
const save = (c: Chat[]) => { try { localStorage.setItem(KEY, JSON.stringify(c.slice(0, 40))); } catch { /* private window: chats last this visit only */ } };

const SUGGEST = [
  { icon: ShieldAlert, title: "Allergies", q: "What is the patient allergic to?" },
  { icon: Syringe, title: "Antibiotic", q: "Was the antibiotic given, and when?" },
  { icon: Timer, title: "Tourniquet", q: "How long has the tourniquet been on?" },
  { icon: ListChecks, title: "Where we are", q: "What step are we on?" },
  { icon: Scissors, title: "Instrument tray", q: "Are all instruments back on the tray?" },
  { icon: Bone, title: "Implants", q: "Which implant sizes are planned?" },
];

/** A heartbeat trace, drawn once: the page's quiet nod to the monitor in every theatre. */
function Ecg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 40" fill="none" aria-hidden="true" className={className}>
      <path d="M0 20h110l8-10 8 20 10-34 10 44 8-20h20l6-6 6 6h134" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="ecg-trace" />
      <style>{`.ecg-trace{stroke-dasharray:1;stroke-dashoffset:1;animation:ecg 2.6s ease-in-out infinite}@keyframes ecg{0%{stroke-dashoffset:1}60%,100%{stroke-dashoffset:0}}@media (prefers-reduced-motion:reduce){.ecg-trace{animation:none;stroke-dashoffset:0}}`}</style>
    </svg>
  );
}

export default function AssistantPage() {
  const { cases, patientById, caseById, user, demoNow } = useAppData();
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [caseId, setCaseId] = useState(() => cases.find((c) => c.status === "in_progress")?.id ?? cases[0]?.id ?? "");
  const [text, setText] = useState("");
  const [state, setState] = useState<OrbState>("idle");
  const [mic, setMic] = useState(false);
  const [voice, setVoice] = useState(true);
  const [heardLive, setHeardLive] = useState("");
  const [sideOpen, setSideOpen] = useState(false);
  const canListen = useSyncExternalStore(noop, micSupported, () => false);
  const hear = useRef<Hearing | null>(null);
  const phase = useRef<OrbState>("idle");
  const req = useRef(0);
  const voiceRef = useRef(voice);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => { voiceRef.current = voice; });

  useEffect(() => { const t = setTimeout(() => setChats(load()), 0); return () => clearTimeout(t); }, []); // saved chats live in this browser only
  useEffect(() => () => { hear.current?.stop(); stopSpeaking(); }, []);

  const chat = chats.find((c) => c.id === activeId);
  const currentCaseId = chat?.caseId ?? caseId;
  const c = caseById(currentCaseId);
  const p = c && patientById(c.patientId);
  const messages = chat?.messages ?? [];

  useEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" }); }, [messages.length, state]);

  const groups = useMemo(() => {
    const by = (s: SurgicalCase["status"]) => cases.filter((x) => x.status === s);
    return [["In surgery", by("in_progress")], ["Scheduled", by("scheduled")], ["Completed", by("completed")]] as const;
  }, [cases]);

  const setPhase = (s: OrbState) => { phase.current = s; setState(s); };
  const update = (fn: (all: Chat[]) => Chat[]) => setChats((all) => { const next = fn(all); save(next); return next; });

  async function ask(question: string) {
    const q = question.trim();
    if (q.length < 2 || !currentCaseId) return;
    const id = ++req.current;
    stopSpeaking();
    let chatId = activeId;
    const doctor: Msg = { id: localId("m"), role: "doctor", text: q };
    if (!chatId) {
      chatId = localId("chat");
      const fresh: Chat = { id: chatId, caseId: currentCaseId, title: q.length > 48 ? `${q.slice(0, 46)}…` : q, at: Date.now(), messages: [doctor] };
      update((all) => [fresh, ...all]);
      setActiveId(chatId);
    } else {
      update((all) => all.map((x) => (x.id === chatId ? { ...x, at: Date.now(), messages: [...x.messages, doctor] } : x)));
    }
    setPhase("thinking");
    let reply: Msg;
    try {
      const r = await api<AskResult>("/api/ai/ask", { body: { caseId: currentCaseId, question: q.slice(0, 300) } });
      reply = { id: localId("m"), role: "tara", ask: r };
    } catch (e) {
      reply = { id: localId("m"), role: "tara", error: e instanceof ApiError ? e.message : "Tara could not answer just now." };
    }
    if (id !== req.current) return;
    update((all) => all.map((x) => (x.id === chatId ? { ...x, messages: [...x.messages, reply] } : x)));
    if (reply.role === "tara" && reply.ask && voiceRef.current) {
      setPhase("speaking");
      await speak(reply.ask.spoken).catch(() => {});
    }
    if (id === req.current) setPhase("idle");
  }
  const askRef = useRef(ask);
  useEffect(() => { askRef.current = ask; });

  async function toggleMic() {
    if (mic) { hear.current?.stop(); hear.current = null; setMic(false); setHeardLive(""); return; }
    setMic(true);
    void fetch("/api/voice/transcribe").catch(() => {}); // wake Whisper so the first sentence is quick
    try {
      hear.current = await startHearing({
        onText: (t) => {
          const w = splitWake(t);
          const busy = phase.current === "thinking" || phase.current === "speaking";
          if (busy && !w.woke) return; // her own voice through the speakers: only her name interrupts
          const q = w.woke ? w.question : t;
          setHeardLive(t);
          if (q) void askRef.current(q);
        },
        onSpeech: (s) => { if (s) setHeardLive("Hearing you…"); },
        // "Tara" while she thinks or talks: stop her; the full sentence then arrives as the next question
        peek: () => phase.current === "thinking" || phase.current === "speaking",
        onPeek: (t) => { if ((phase.current === "thinking" || phase.current === "speaking") && splitWake(t).woke) { req.current++; stopSpeaking(); setPhase("listening"); } },
        onError: () => {},
      });
    } catch (e) {
      setMic(false);
      setHeardLive(e instanceof DOMException && e.name === "NotAllowedError" ? "Microphone is blocked in the address bar." : "No microphone found.");
    }
  }

  const newChat = () => { req.current++; stopSpeaking(); setPhase("idle"); setActiveId(null); setSideOpen(false); };
  const hour = demoNow().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const surname = user.name.split(" ").slice(-1)[0];
  const orbLevel = () => (state === "speaking" ? voiceLevel() : hear.current?.level() ?? 0);

  return (
    <div className="-mx-4 -my-6 flex h-[calc(100dvh-4rem)] md:-mx-8 md:-my-8">
      {/* Chats */}
      <aside className={cn("absolute inset-y-0 left-0 z-30 w-72 shrink-0 flex-col border-r border-line bg-surface md:static md:flex", sideOpen ? "flex" : "hidden")}>
        <div className="flex items-center gap-2 px-4 pt-4">
          <Stethoscope className="h-5 w-5 text-accent" aria-hidden="true" />
          <span className="font-semibold">Tara</span>
          <span className="text-xs text-ink-3">theatre assistant</span>
        </div>
        <button type="button" onClick={newChat} className="mx-3 mt-4 flex items-center gap-2 rounded-xl border border-line px-3 py-2.5 text-sm font-medium hover:bg-inset">
          <Plus className="h-4 w-4" aria-hidden="true" /> New chat
        </button>
        <label className="mx-3 mt-4 text-xs text-ink-3" htmlFor="tara-case">Patient and case</label>
        <select id="tara-case" value={currentCaseId} onChange={(e) => { setCaseId(e.target.value); setActiveId(null); }}
          className="mx-3 mt-1 h-10 rounded-xl border border-line bg-inset px-3 text-sm text-ink">
          {groups.map(([label, list]) => list.length > 0 && (
            <optgroup key={label} label={label}>
              {list.map((x) => <option key={x.id} value={x.id}>{patientById(x.patientId)?.name ?? x.id} · {x.procedure}</option>)}
            </optgroup>
          ))}
        </select>
        <p className="mx-4 mt-5 text-xs text-ink-3">Recent</p>
        <nav className="mt-1 flex-1 space-y-0.5 overflow-y-auto px-2 pb-3" aria-label="Recent chats">
          {chats.length === 0 && <p className="px-2 py-2 text-sm text-ink-3">Your questions will appear here.</p>}
          {chats.map((x) => (
            <div key={x.id} className={cn("group flex items-center rounded-lg", x.id === activeId ? "bg-inset" : "hover:bg-inset/60")}>
              <button type="button" onClick={() => { setActiveId(x.id); setSideOpen(false); }} className="min-w-0 flex-1 px-2.5 py-2 text-left">
                <span className="block truncate text-sm">{x.title}</span>
                <span className="block truncate text-xs text-ink-3">{patientById(caseById(x.caseId)?.patientId ?? "")?.name ?? x.caseId}</span>
              </button>
              <button type="button" aria-label={`Delete chat: ${x.title}`} onClick={() => { update((all) => all.filter((y) => y.id !== x.id)); if (x.id === activeId) setActiveId(null); }}
                className="mr-1 rounded-md p-1.5 text-ink-3 opacity-0 hover:text-critical focus-visible:opacity-100 group-hover:opacity-100">
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </nav>
        <p className="border-t border-line px-4 py-3 text-xs leading-relaxed text-ink-3">Tara answers only from this case&rsquo;s record and names where each answer came from. Check before acting.</p>
      </aside>

      {/* Conversation */}
      <section className="relative flex min-w-0 flex-1 flex-col bg-canvas">
        <header className="flex items-center gap-3 border-b border-line px-4 py-2.5">
          <button type="button" className="rounded-lg p-1.5 hover:bg-inset md:hidden" aria-label="Show chats" onClick={() => setSideOpen((v) => !v)}><PanelLeft className="h-5 w-5" aria-hidden="true" /></button>
          {c && p ? (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{p.name} <span className="text-ink-3">· {ageFromDob(p.dob)} y · {c.procedure} · {c.orRoom}</span></p>
              {p.allergies.length > 0 && (
                <p className="truncate text-xs text-critical"><ShieldAlert className="mr-1 inline h-3.5 w-3.5 align-[-2px]" aria-hidden="true" />Allergy: {p.allergies.map((a) => `${a.allergen} (${a.severity})`).join(", ")}</p>
              )}
            </div>
          ) : <div className="flex-1" />}
          <button type="button" onClick={() => { setVoice((v) => !v); stopSpeaking(); }} aria-pressed={voice} className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-ink-2 hover:bg-inset">
            {voice ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />} {voice ? "Spoken replies on" : "Spoken replies off"}
          </button>
        </header>

        <div ref={scroller} className="flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <div className="mx-auto flex max-w-3xl flex-col items-center px-4 pt-10 pb-6 text-center md:pt-16">
              <VoiceOrb state={state} getLevel={orbLevel} size={120} dim={!mic && state === "idle"} />
              <h1 className="mt-6 text-3xl font-semibold tracking-tight">{greet}, Dr. {surname}</h1>
              <Ecg className="mt-2 h-6 w-56 text-accent/70" />
              <p className="mt-2 max-w-md text-ink-2">{p ? <>Ask about <strong className="font-medium text-ink">{p.name}</strong>&rsquo;s {c?.status === "in_progress" ? "operation in progress" : "case"}. Type, or turn on the mic and say &ldquo;Tara&rdquo;.</> : "Pick a case to begin."}</p>
              <div className="mt-8 grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {SUGGEST.map((s) => (
                  <button key={s.title} type="button" onClick={() => void ask(s.q)} className="flex items-start gap-3 rounded-2xl border border-line bg-surface p-4 text-left transition-colors hover:border-accent/50 hover:bg-inset">
                    <s.icon className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                    <span><span className="block text-sm font-medium">{s.title}</span><span className="block text-sm text-ink-3">{s.q}</span></span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <ol className="mx-auto max-w-3xl space-y-6 px-4 py-6" aria-live="polite">
              {messages.map((m) => m.role === "doctor" ? (
                <li key={m.id} className="flex justify-end">
                  <p className="max-w-[80%] rounded-3xl rounded-br-lg bg-accent px-4 py-2.5 text-white">{m.text}</p>
                </li>
              ) : (
                <li key={m.id} className="flex gap-3">
                  <span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent/15 text-accent"><HeartPulse className="h-4 w-4" aria-hidden="true" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="mb-1.5 text-xs text-ink-3">Tara{m.ask ? ` · ${(m.ask.ms / 1000).toFixed(1)} s` : ""}</p>
                    {m.ask ? <AnswerCard caseId={currentCaseId} ask={m.ask} /> : <p role="alert" className="text-critical">{m.error}</p>}
                  </div>
                </li>
              ))}
              {state === "thinking" && (
                <li className="flex items-center gap-3 text-ink-3">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-accent/15 text-accent"><HeartPulse className="h-4 w-4 animate-pulse" aria-hidden="true" /></span>
                  Checking the record…
                </li>
              )}
            </ol>
          )}
        </div>

        {/* Composer */}
        <div className="px-4 pb-4">
          <form className="mx-auto flex max-w-3xl items-end gap-2 rounded-3xl border border-line bg-surface p-2 shadow-sm focus-within:border-accent/60"
            onSubmit={(e) => { e.preventDefault(); const q = text; setText(""); void ask(q); }}>
            {canListen && (
              <button type="button" onClick={() => void toggleMic()} aria-pressed={mic} aria-label={mic ? "Turn the mic off" : "Turn the mic on"}
                className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors", mic ? "bg-accent text-white" : "text-ink-2 hover:bg-inset")}>
                {mic ? <Mic className="h-5 w-5" aria-hidden="true" /> : <MicOff className="h-5 w-5" aria-hidden="true" />}
              </button>
            )}
            <textarea value={text} rows={1} onChange={(e) => setText(e.target.value)} aria-label="Ask Tara"
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
              placeholder={mic ? "Listening. Speak, or type here" : "Ask Tara about this patient"} maxLength={300}
              className="max-h-40 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-ink outline-none placeholder:text-ink-3" />
            <button type="submit" aria-label="Send" disabled={!text.trim() || state === "thinking"}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-canvas transition-opacity disabled:opacity-30">
              <ArrowUp className="h-5 w-5" aria-hidden="true" />
            </button>
          </form>
          <p className="mx-auto mt-2 max-w-3xl truncate text-center text-xs text-ink-3" role="status">
            {mic ? (heardLive ? `Heard: ${heardLive}` : "Mic on. Ask directly, or say “Tara” to interrupt her.") : heardLive || "Decision support from the case record. It does not replace clinical judgement."}
          </p>
        </div>
      </section>
    </div>
  );
}
