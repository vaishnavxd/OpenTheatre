"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Mic, MicOff, Send } from "lucide-react";
import { AnswerVisual } from "@/components/shared/answer-visual";
import { VoiceOrb, type OrbState } from "@/components/shared/voice-orb";
import { Button } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { browserSpeechSupported, listenBrowser } from "@/lib/speech";
import { level as voiceLevel, speak, stopSpeaking } from "@/lib/voice-out";
import { splitWake } from "@/lib/wake";
import type { AskResult } from "@/types";

/** Microphone loudness, for the orb. */
async function micLevel(): Promise<{ level: () => number; stop: () => void }> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const ctx = new AudioContext();
  const an = ctx.createAnalyser();
  an.fftSize = 512;
  ctx.createMediaStreamSource(stream).connect(an);
  const buf = new Uint8Array(an.fftSize);
  return {
    level: () => { an.getByteTimeDomainData(buf); let s = 0; for (const v of buf) { const x = (v - 128) / 128; s += x * x; } return Math.min(1, Math.sqrt(s / buf.length) * 6); },
    stop: () => { stream.getTracks().forEach((t) => t.stop()); void ctx.close(); },
  };
}

const noopSubscribe = () => () => {};
const AWAKE_MS = 8000; // after "Tara" alone, how long she waits for the question
const RESTARTABLE = new Set(["no-speech", "aborted", "network", undefined]);

/**
 * Tara, the theatre assistant. Always listening once on: say "Tara" and ask, or say "Tara", pause, then ask.
 * She answers out loud and shows the answer as pictures (timers, allergy bar, sizes, doses). Saying "Tara" while she talks stops her.
 * Everything else said in the room goes to `onRoom` (the wall display logs it). Without speech support the typed box still works.
 */
export function VoiceAssistant({ caseId, wall = false, onRoom }: { caseId: string; wall?: boolean; onRoom?: (text: string) => void }) {
  const [state, setStateRaw] = useState<OrbState>("idle");
  const [on, setOn] = useState(false);
  const [heard, setHeard] = useState("");
  const [answer, setAnswer] = useState<AskResult | null>(null);
  const [error, setError] = useState("");
  const [typed, setTyped] = useState("");
  const canListen = useSyncExternalStore(noopSubscribe, browserSpeechSupported, () => false);
  const phase = useRef<OrbState>("idle");
  const onRef = useRef(false);
  const stopRec = useRef<() => void>(() => {});
  const mic = useRef<{ level: () => number; stop: () => void } | null>(null);
  const sleepTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const req = useRef(0);
  const session = useRef(0); // each start gets an id, so a stopped listener (React dev mounts twice) can never restart itself
  const room = useRef(onRoom);
  useEffect(() => { room.current = onRoom; });

  const setState = (s: OrbState) => { phase.current = s; setStateRaw(s); };
  const sleep = () => { clearTimeout(sleepTimer.current); setState("idle"); };
  const awaken = () => {
    setState("listening"); setHeard(""); setError("");
    clearTimeout(sleepTimer.current);
    sleepTimer.current = setTimeout(() => { if (phase.current === "listening") sleep(); }, AWAKE_MS);
  };

  async function ask(question: string) {
    const id = ++req.current;
    clearTimeout(sleepTimer.current);
    stopSpeaking();
    setHeard(question); setAnswer(null); setError(""); setState("thinking");
    try {
      const r = await api<AskResult>("/api/ai/ask", { body: { caseId, question } });
      if (id !== req.current) return;
      setAnswer(r); setState("speaking");
      await speak(r.spoken);
    } catch (e) {
      if (id !== req.current) return;
      setError(e instanceof ApiError ? e.message : "Tara could not answer.");
    }
    if (id === req.current && phase.current !== "listening") sleep();
  }

  function onFinal(t: string) {
    const w = splitWake(t);
    const ph = phase.current;
    if (ph === "thinking" || ph === "speaking") { // her own voice comes back through the mic: only her name counts
      if (w.woke) { req.current++; stopSpeaking(); if (w.question) void ask(w.question); else awaken(); }
      return;
    }
    if (ph === "listening") { const q = w.woke ? w.question : t; if (q) void ask(q); return; }
    if (w.woke) { if (w.question) void ask(w.question); else awaken(); }
    else room.current?.(t);
  }
  function onInterim(t: string) {
    if (phase.current === "idle" && splitWake(t).woke) awaken();
    if (phase.current === "listening") setHeard(splitWake(t).question || t);
  }

  async function start() {
    if (!canListen || onRef.current) return;
    onRef.current = true; setOn(true); setError("");
    const my = ++session.current;
    const begin = () => {
      if (my !== session.current) return;
      stopRec.current = listenBrowser({
        onFinal, onInterim,
        onEnd: (err) => {
          if (my !== session.current) return;
          if (onRef.current && RESTARTABLE.has(err)) return void setTimeout(begin, 150); // the browser stops after silence: keep going
          onRef.current = false; setOn(false); mic.current?.stop(); mic.current = null;
          if (err) setError(/not-allowed|service-not-allowed/.test(err) ? "Microphone is blocked. Allow it, then tap the orb." : `Microphone: ${err}`);
        },
      });
    };
    begin();
    const m = await micLevel().catch(() => null);
    if (my === session.current) mic.current = m; else m?.stop();
  }
  function stop() {
    session.current++; onRef.current = false; setOn(false); stopRec.current(); mic.current?.stop(); mic.current = null;
    req.current++; stopSpeaking(); sleep();
  }

  useEffect(() => {
    void start();
    return () => { session.current++; onRef.current = false; stopRec.current(); mic.current?.stop(); stopSpeaking(); clearTimeout(sleepTimer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- start once per mount
  }, [canListen]);

  function tapOrb() {
    if (!on) return void start();
    if (state === "idle") return awaken();
    req.current++; stopSpeaking(); sleep();
  }

  const level = () => (state === "speaking" ? voiceLevel() : state === "thinking" ? 0 : mic.current?.level() ?? 0);
  const label = !canListen ? "Type a question for Tara" : !on ? "Tap to turn on Tara" : state === "idle" ? "Say “Tara” and ask" : state === "listening" ? "Listening…" : state === "thinking" ? "Thinking…" : "Tara";
  const size = wall ? 240 : 200;

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <button type="button" onClick={tapOrb} aria-label={!on ? "Turn on Tara" : state === "idle" ? "Ask Tara" : "Stop Tara"} className="rounded-full transition-transform active:scale-95 focus-visible:outline-offset-4">
        <VoiceOrb state={state} getLevel={level} size={size} dim={!on} />
      </button>
      <p role="status" className={`${wall ? "text-3xl" : "text-lg"} font-medium`}>{label}</p>

      <div className="flex min-h-[3rem] w-full max-w-2xl flex-col items-center gap-3" aria-live="polite">
        {heard && <p className={`${wall ? "text-2xl" : "text-sm"} text-ink-3`}>“{heard}”</p>}
        {answer && (
          <>
            <AnswerVisual caseId={caseId} ask={answer} wall={wall} />
            <p className={`font-semibold ${wall ? "text-3xl" : "text-lg"} ${answer.found ? "text-ink" : "text-ink-2"}`}>{answer.answer}</p>
            {answer.sources.length > 0 && <p className={`flex flex-wrap justify-center gap-2 text-ink-3 ${wall ? "text-lg" : "text-xs"}`}>{answer.sources.map((s) => <span key={s.id} className="rounded-md border border-line px-2 py-0.5">{s.label}</span>)}</p>}
          </>
        )}
        {error && <p role="alert" className={`text-critical ${wall ? "text-2xl" : "text-sm"}`}>{error}</p>}
      </div>

      <form className="flex w-full max-w-md gap-2" onSubmit={(e) => { e.preventDefault(); const q = typed.trim(); if (q) { setTyped(""); void ask(q); } }}>
        <input value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="Ask Tara a question" placeholder="Or type a question"
          className={`min-w-0 flex-1 rounded-full border border-line bg-inset px-5 text-ink placeholder:text-ink-3 ${wall ? "h-14 text-xl" : "h-11 text-sm"}`} />
        <Button type="submit" size={wall ? "lg" : "md"} aria-label="Send question" disabled={state === "thinking"}><Send className="h-5 w-5" aria-hidden="true" /></Button>
      </form>
      {canListen && (
        <Button variant="ghost" size="sm" onClick={() => (on ? stop() : void start())} aria-pressed={on}>
          {on ? <><MicOff className="h-4 w-4" aria-hidden="true" /> Pause Tara</> : <><Mic className="h-4 w-4" aria-hidden="true" /> Turn on Tara</>}
        </Button>
      )}
    </div>
  );
}
