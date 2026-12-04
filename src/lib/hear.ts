// Hearing, in the browser: the microphone, a simple loudness-based speech detector, and Whisper on the laptop for the words.
// Works in any browser with a microphone (Chrome, Edge, Firefox, Zen). Speaking is in voice-out.ts.

export const micSupported = () => typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && window.isSecureContext;

export type Hearing = { stop: () => void; level: () => number; resume: () => Promise<void>; suspended: () => boolean };

const PREROLL_MS = 300;   // keep the start of the first word
const START_MS = 120;     // this much loud sound starts a sentence
const END_MS = 600;       // this much quiet ends it
const MIN_SPEECH_MS = 250;
const MAX_MS = 15_000;
const PEEK_MS = 700;      // while `peek()` is on, check the sentence so far this often (her name while she talks)

/** Turns a sentence of 48 kHz float audio into 16 kHz 16-bit PCM for Whisper. */
export function toPcm16k(chunks: Float32Array[], rate: number): Int16Array {
  const total = chunks.reduce((n, c) => n + c.length, 0);
  const all = new Float32Array(total);
  let o = 0;
  for (const c of chunks) { all.set(c, o); o += c.length; }
  const ratio = rate / 16000, out = new Int16Array(Math.floor(total / ratio));
  for (let i = 0; i < out.length; i++) {
    const a = Math.floor(i * ratio), b = Math.min(total, Math.floor((i + 1) * ratio));
    let s = 0;
    for (let j = a; j < b; j++) s += all[j];
    const v = s / Math.max(1, b - a);
    out[i] = Math.max(-1, Math.min(1, v)) * 32767;
  }
  return out;
}

export async function startHearing(o: {
  onText: (text: string) => void;
  onSpeech?: (speaking: boolean) => void;
  onError?: (message: string) => void;
  /** True while a sentence should be checked before it ends (Tara is talking): `onPeek` gets the words so far. */
  peek?: () => boolean;
  onPeek?: (textSoFar: string) => void;
}): Promise<Hearing> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
  const ctx = new AudioContext();
  // Browsers allow audio without a click once the page is using the microphone, but the context can start
  // "suspended" for a moment: ask it to run and give it a second.
  if (ctx.state !== "running") await Promise.race([ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
  const src = ctx.createMediaStreamSource(stream);
  // shortcut: ScriptProcessor is deprecated but works in every browser without a separate worklet file; move to AudioWorklet if it is ever removed.
  const proc = ctx.createScriptProcessor(2048, 1, 1);
  src.connect(proc); proc.connect(ctx.destination); // outputs silence; connecting keeps it running

  const frameMs = (2048 / ctx.sampleRate) * 1000;
  let floor = 0.008, lv = 0, loudMs = 0, quietMs = 0, speechMs = 0, inSpeech = false, peekAt = 0, peeking = false;
  let pre: Float32Array[] = [], cur: Float32Array[] = [];
  let queue = Promise.resolve();

  const send = (chunks: Float32Array[]) => {
    const pcm = toPcm16k(chunks, ctx.sampleRate);
    queue = queue.then(async () => { // in order, one at a time
      try {
        const r = await fetch("/api/voice/transcribe", { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: pcm.buffer as ArrayBuffer });
        const j = await r.json();
        if (!r.ok) return o.onError?.(j?.error?.message ?? "Hearing is unavailable");
        if (j.text) o.onText(j.text);
      } catch { o.onError?.("Hearing is unavailable"); }
    });
  };

  // the words so far, straight away and outside the queue: used to hear "Tara" while she is still talking
  const peekNow = (chunks: Float32Array[]) => {
    peeking = true;
    const pcm = toPcm16k(chunks, ctx.sampleRate);
    fetch("/api/voice/transcribe", { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: pcm.buffer as ArrayBuffer })
      .then((r) => (r.ok ? r.json() : null)).then((j) => { if (j?.text) o.onPeek?.(j.text); }).catch(() => {}).finally(() => { peeking = false; });
  };

  proc.onaudioprocess = (e) => {
    const x = new Float32Array(e.inputBuffer.getChannelData(0));
    let s = 0;
    for (const v of x) s += v * v;
    const rms = Math.sqrt(s / x.length);
    lv = lv * 0.6 + rms * 0.4;
    const thr = Math.max(0.012, floor * 3);
    if (!inSpeech) {
      if (rms < thr) floor = floor * 0.97 + rms * 0.03; // follow the room's background noise
      pre.push(x);
      if (pre.length * frameMs > PREROLL_MS) pre.shift();
      loudMs = rms > thr ? loudMs + frameMs : 0;
      if (loudMs >= START_MS) { inSpeech = true; cur = [...pre]; pre = []; quietMs = 0; speechMs = loudMs; peekAt = 0; o.onSpeech?.(true); }
      return;
    }
    cur.push(x);
    if (rms > thr * 0.7) { quietMs = 0; speechMs += frameMs; } else quietMs += frameMs;
    if (o.peek?.() && !peeking && speechMs - peekAt >= PEEK_MS) { peekAt = speechMs; peekNow(cur.slice()); }
    if (quietMs >= END_MS || cur.length * frameMs >= MAX_MS) {
      inSpeech = false; loudMs = 0; o.onSpeech?.(false);
      if (speechMs >= MIN_SPEECH_MS) send(cur);
      cur = [];
    }
  };

  return {
    level: () => Math.min(1, lv * 6),
    suspended: () => ctx.state === "suspended",
    resume: () => ctx.resume(),
    stop: () => { proc.disconnect(); src.disconnect(); stream.getTracks().forEach((t) => t.stop()); void ctx.close(); },
  };
}
