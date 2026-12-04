"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Mic, MicOff, Send } from "lucide-react";
import { AnswerCard } from "@/components/shared/answer-visual";
import { VoiceOrb, type OrbState } from "@/components/shared/voice-orb";
import { Button } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { micSupported, startHearing, type Hearing } from "@/lib/hear";
import { chime, level as voiceLevel, speak, stopSpeaking } from "@/lib/voice-out";
import { splitWake } from "@/lib/wake";
import type { AskResult } from "@/types";

const noopSubscribe = () => () => {};
const AWAKE_MS = 8000; // after "Tara" alone, how long she waits for the question
const ECHO_MS = 2500; // after she stops talking, ignore what the mic hears unless it starts with "Tara"

/**
 * Tara, the theatre assistant. Always listening once on: say "Tara" and ask, or say "Tara", pause, then ask.
 * The microphone is heard by Whisper on the laptop (any browser). She answers out loud and shows the answer as pictures.
 * Saying "Tara" while she talks stops her. Everything else said in the room goes to `onRoom` (the wall display logs it).
 */
export function VoiceAssistant({ caseId, wall = false, onRoom }: { caseId: string; wall?: boolean; onRoom?: (text: string) => void }) {
  const [state, setStateRaw] = useState<OrbState>("idle");
  const [on, setOn] = useState(false);
  const [heard, setHeard] = useState("");
  const [hearing, setHearing] = useState(""); // the last thing the mic picked up, so a misheard "Tara" is visible
  const [talking, setTalking] = useState(false); // someone is speaking right now
  const [answer, setAnswer] = useState<AskResult | null>(null);
  const [error, setError] = useState("");
  const [typed, setTyped] = useState("");
  const canListen = useSyncExternalStore(noopSubscribe, micSupported, () => false);
  const phase = useRef<OrbState>("idle");
  const onRef = useRef(false);
  const paused = useRef(false); // the user pressed Pause: a click elsewhere must not turn her back on
  const hear = useRef<Hearing | null>(null);
  const sleepTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const req = useRef(0);
  const spokeAt = useRef(0); // when she last finished talking
  const session = useRef(0); // each start gets an id, so a stopped mic (React dev mounts twice) is never kept
  const room = useRef(onRoom);
  useEffect(() => { room.current = onRoom; });

  const setState = (s: OrbState) => { phase.current = s; setStateRaw(s); };
  const sleep = () => { clearTimeout(sleepTimer.current); setState("idle"); };
  const armSleep = () => { clearTimeout(sleepTimer.current); sleepTimer.current = setTimeout(() => { if (phase.current === "listening") sleep(); }, AWAKE_MS); };
  const awaken = () => {
    if (phase.current !== "listening") chime();
    setState("listening"); setHeard(""); setError("");
    armSleep();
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
      spokeAt.current = Date.now();
    } catch (e) {
      if (id !== req.current) return;
      setError(e instanceof ApiError ? e.message : "Tara could not answer.");
    }
    if (id === req.current && phase.current !== "listening") sleep();
  }

  // "Tara" while she is thinking or talking: stop, and listen for the next question
  function interrupt() {
    req.current++; stopSpeaking(); spokeAt.current = 0;
    awaken();
  }
  function onPeek(t: string) {
    const ph = phase.current;
    if ((ph === "thinking" || ph === "speaking") && splitWake(t).woke) interrupt();
  }
  function onText(t: string) {
    const w = splitWake(t);
    // the tail of her own voice through the speakers (not once she is listening for a question)
    if (!w.woke && phase.current !== "listening" && Date.now() - spokeAt.current < ECHO_MS) return;
    setHearing(t);
    const ph = phase.current;
    if (ph === "thinking" || ph === "speaking") { // her own voice can come back through the mic: only her name counts
      if (w.woke) { interrupt(); if (w.question) void ask(w.question); }
      return;
    }
    if (ph === "listening") { const q = w.woke ? w.question : t; if (q) void ask(q); else armSleep(); return; }
    if (w.woke) { if (w.question) { chime(); void ask(w.question); } else awaken(); }
    else room.current?.(t);
  }
  function onSpeech(speaking: boolean) {
    setTalking(speaking);
    if (speaking && phase.current === "listening") clearTimeout(sleepTimer.current); // don't fall asleep mid-question
  }

  async function start(manual = false) {
    if (manual) paused.current = false;
    if (!canListen || paused.current) return;
    if (onRef.current) { if (hear.current?.suspended()) await hear.current.resume().catch(() => {}); return; }
    onRef.current = true; setOn(true); setError("");
    const my = ++session.current;
    void fetch("/api/voice/transcribe").catch(() => {}); // start Whisper now, so the first sentence is not slow
    try {
      const h = await startHearing({ onText, onSpeech, onError: (m) => setError(m), onPeek, peek: () => phase.current === "thinking" || phase.current === "speaking" });
      if (my !== session.current) return h.stop();
      hear.current = h;
      // if a browser still holds audio back, the first click or key anywhere resumes it quietly (see firstTouch)
    } catch (e) {
      if (my !== session.current) return;
      onRef.current = false; setOn(false);
      setError(e instanceof DOMException && e.name === "NotAllowedError" ? "Microphone is blocked. Allow it in the address bar, then tap the orb." : "No microphone found.");
    }
  }
  function stop() {
    paused.current = true; session.current++; onRef.current = false; setOn(false);
    hear.current?.stop(); hear.current = null; setTalking(false);
    req.current++; stopSpeaking(); sleep();
  }

  useEffect(() => {
    const first = setTimeout(() => void start(), 0); // after mount, not inside the effect body
    const firstTouch = () => void start();
    document.addEventListener("pointerdown", firstTouch);
    document.addEventListener("keydown", firstTouch);
    return () => {
      clearTimeout(first); document.removeEventListener("pointerdown", firstTouch); document.removeEventListener("keydown", firstTouch);
      session.current++; onRef.current = false; hear.current?.stop(); hear.current = null; stopSpeaking(); clearTimeout(sleepTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- start once per mount
  }, [canListen]);

  function tapOrb() {
    if (!on) return void start(true);
    if (state === "idle") return awaken();
    if (state === "listening") return sleep();
    interrupt(); // tapping her while she thinks or talks works like saying her name
  }

  const level = () => (state === "speaking" ? voiceLevel() : state === "thinking" ? 0 : hear.current?.level() ?? 0);
  const label = !canListen ? "No microphone here: type a question for Tara" : !on ? "Tap to turn on Tara" : state === "idle" ? "Say “Tara” and ask" : state === "listening" ? "Listening…" : state === "thinking" ? "Thinking… say “Tara” to stop" : "Speaking · say “Tara” to interrupt";
  const size = wall ? 240 : 200;

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <button type="button" onClick={tapOrb} aria-label={!on ? "Turn on Tara" : state === "idle" ? "Ask Tara" : "Stop Tara"} className="rounded-full transition-transform active:scale-95 focus-visible:outline-offset-4">
        <VoiceOrb state={state} getLevel={level} size={size} dim={!on} />
      </button>
      <p role="status" className={`${wall ? "text-3xl" : "text-lg"} font-medium`}>{label}</p>
      {on && <p className={`-mt-2 max-w-md truncate text-ink-3 ${wall ? "text-lg" : "text-xs"}`} aria-hidden="true">{talking ? "Hearing you…" : hearing ? `Mic heard: “${hearing}”` : "Mic on, waiting for speech"}</p>}

      <div className="flex min-h-[3rem] w-full max-w-2xl flex-col items-center gap-3" aria-live="polite">
        {heard && <p className={`${wall ? "text-2xl" : "text-sm"} text-ink-3`}>“{heard}”</p>}
        {answer && <AnswerCard caseId={caseId} ask={answer} wall={wall} />}
        {error && <p role="alert" className={`text-critical ${wall ? "text-2xl" : "text-sm"}`}>{error}</p>}
      </div>

      <form className="flex w-full max-w-md gap-2" onSubmit={(e) => { e.preventDefault(); const q = typed.trim(); if (q) { setTyped(""); void ask(q); } }}>
        <input value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="Ask Tara a question" placeholder="Or type a question"
          className={`min-w-0 flex-1 rounded-full border border-line bg-inset px-5 text-ink placeholder:text-ink-3 ${wall ? "h-14 text-xl" : "h-11 text-sm"}`} />
        <Button type="submit" size={wall ? "lg" : "md"} aria-label="Send question" disabled={state === "thinking"}><Send className="h-5 w-5" aria-hidden="true" /></Button>
      </form>
      {canListen && (
        <Button variant="ghost" size="sm" onClick={() => (on ? stop() : void start(true))} aria-pressed={on}>
          {on ? <><MicOff className="h-4 w-4" aria-hidden="true" /> Pause Tara</> : <><Mic className="h-4 w-4" aria-hidden="true" /> Turn on Tara</>}
        </Button>
      )}
    </div>
  );
}
