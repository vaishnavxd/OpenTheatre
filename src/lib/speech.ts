// Listening, in the browser. (Speaking is in voice-out.ts.) Chrome and Edge only; Firefox has no speech recognition.

type SR = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null; start: () => void; stop: () => void; abort: () => void;
};
type SRCtor = new () => SR;
const recogniser = (): SRCtor | undefined => {
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
export const browserSpeechSupported = () => typeof window !== "undefined" && !!recogniser() && window.isSecureContext;

/** Continuous listening: calls onFinal for every finished sentence. Returns a stop function. */
export function listenBrowser(opts: { onFinal: (text: string) => void; onEnd: (error?: string) => void; onInterim?: (text: string) => void }): () => void {
  const Ctor = recogniser();
  if (!Ctor) { opts.onEnd("not supported"); return () => {}; }
  const r = new Ctor();
  r.lang = "en-IN"; r.continuous = true; r.interimResults = !!opts.onInterim;
  let error: string | undefined;
  r.onresult = (e) => {
    let interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript.trim();
      if (e.results[i].isFinal) { if (t) opts.onFinal(t); } else interim += ` ${t}`;
    }
    if (interim.trim()) opts.onInterim?.(interim.trim());
  };
  r.onerror = (e) => { error = e.error; };
  r.onend = () => opts.onEnd(error);
  r.start();
  return () => r.stop();
}
