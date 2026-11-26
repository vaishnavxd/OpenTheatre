"use client";

// Adapted from Kokonut UI (kokonutui.com, MIT) — AI Voice.
// Reworked as a theatre voice query: listening state with a level meter, then a sourced answer.
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Mic } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

export interface VoiceExchange {
  question: string;
  answer: string;
  source: string;
}

type Phase = "idle" | "listening" | "answer";

export function AiVoice({ exchanges }: { exchanges: VoiceExchange[] }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const timers = useRef<number[]>([]);

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  const ask = useCallback(
    (i: number) => {
      clear();
      setIndex(i);
      setPhase("listening");
      timers.current.push(window.setTimeout(() => setPhase("answer"), reduce ? 200 : 1800));
    },
    [reduce],
  );

  // Play the first exchange once, shortly after load.
  useEffect(() => {
    timers.current.push(window.setTimeout(() => ask(0), 1400));
    return clear;
  }, [ask]);

  const current = exchanges[index];
  const listening = phase === "listening";

  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => ask((index + (phase === "idle" ? 0 : 1)) % exchanges.length)}
          aria-label="Ask the next example question"
          className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 ${
            listening ? "border-accent bg-accent text-white" : "border-line-strong bg-elevated text-ink-2 hover:text-ink"
          }`}
        >
          <Mic className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex h-10 items-center gap-3">
            <p className="truncate text-[13px] text-ink-3">
              {phase === "idle" ? "Say “Copilot” or tap to ask" : listening ? "Listening" : "Asked by Dr. Webb"}
            </p>
            {/* Level meter: only moves while listening */}
            <div className="ml-auto flex h-5 items-center gap-[3px]" aria-hidden="true">
              {Array.from({ length: 18 }).map((_, i) => (
                <motion.span
                  key={i}
                  className={`w-[3px] rounded-full ${listening ? "bg-accent-ink" : "bg-line-strong"}`}
                  animate={
                    listening && !reduce
                      ? { height: [4, 6 + ((i * 7) % 13), 4] }
                      : { height: 4 }
                  }
                  transition={
                    listening && !reduce
                      ? { duration: 0.6, repeat: Infinity, delay: i * 0.04, ease: "easeInOut" }
                      : { duration: 0.2 }
                  }
                />
              ))}
            </div>
          </div>

          <AnimatePresence mode="wait">
            {phase !== "idle" && (
              <motion.div
                key={`${index}-${phase === "answer"}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.3, ease: [0.25, 1, 0.5, 1] }}
                className="mt-1"
                aria-live="polite"
              >
                <p className="text-[15px] font-medium text-ink">“{current.question}”</p>
                {phase === "answer" && (
                  <>
                    <p className="mt-2 text-sm leading-relaxed text-ink-2">{current.answer}</p>
                    <p className="mt-2 font-mono text-[11px] text-ink-3">Source · {current.source}</p>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5 border-t border-line pt-3">
        {exchanges.map((ex, i) => (
          <button
            key={ex.question}
            type="button"
            onClick={() => ask(i)}
            className={`rounded-md border px-2 py-1 text-xs transition-colors ${
              i === index && phase !== "idle"
                ? "border-accent/50 bg-accent/10 text-accent-ink"
                : "border-line text-ink-3 hover:border-line-strong hover:text-ink-2"
            }`}
          >
            {ex.question}
          </button>
        ))}
      </div>
    </div>
  );
}
