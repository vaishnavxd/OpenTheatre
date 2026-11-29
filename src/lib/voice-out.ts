// The assistant's voice. A human-like neural voice from the server when it can be reached, the best voice the browser
// has otherwise. `level()` is how loud it is right now (0 to 1), which drives the moving orb.

let audio: HTMLAudioElement | null = null;
let analyser: AnalyserNode | null = null;
let ctx: AudioContext | null = null;
let fallbackUntil = 0;
const data = new Uint8Array(256);

function pickBrowserVoice(): SpeechSynthesisVoice | undefined {
  const voices = speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang));
  const score = (v: SpeechSynthesisVoice) => (/natural|neural|online/i.test(v.name) ? 4 : 0) + (/^en-(IN|GB|US)/i.test(v.lang) ? 1 : 0) + (/google/i.test(v.name) ? 2 : 0);
  return voices.sort((a, b) => score(b) - score(a))[0];
}

/** 0 to 1: how loud the voice is right now. */
export function level(): number {
  if (analyser && audio && !audio.paused) {
    analyser.getByteTimeDomainData(data);
    let sum = 0;
    for (const v of data) { const x = (v - 128) / 128; sum += x * x; }
    return Math.min(1, Math.sqrt(sum / data.length) * 4);
  }
  // the browser voice can't be measured: breathe in rhythm while it talks
  if (Date.now() < fallbackUntil) return 0.35 + 0.3 * Math.abs(Math.sin(Date.now() / 140)) * (0.6 + 0.4 * Math.sin(Date.now() / 530));
  return 0;
}

export function stopSpeaking() {
  if (audio) { audio.pause(); audio = null; }
  fallbackUntil = 0;
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
}

function speakWithBrowser(text: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof speechSynthesis === "undefined") return resolve();
    const u = new SpeechSynthesisUtterance(text);
    const v = pickBrowserVoice();
    if (v) u.voice = v;
    u.rate = 1.0;
    u.onstart = () => { fallbackUntil = Date.now() + Math.max(2000, text.length * 85); };
    u.onend = u.onerror = () => { fallbackUntil = 0; resolve(); };
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  });
}

/** Says the text out loud. Resolves when it has finished. `voice` tells which one was used. */
export async function speak(text: string, hooks: { onStart?: (voice: "neural" | "browser") => void } = {}): Promise<"neural" | "browser"> {
  stopSpeaking();
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "browser";
  try {
    const res = await fetch("/api/voice/speak", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: clean.slice(0, 700) }) });
    if (!res.ok) throw new Error("voice unavailable");
    const url = URL.createObjectURL(await res.blob());
    const a = new Audio(url);
    audio = a;
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") await ctx.resume();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    const src = ctx.createMediaElementSource(a);
    src.connect(analyser);
    analyser.connect(ctx.destination);
    const ended = new Promise<void>((resolve) => { a.onended = () => resolve(); a.onerror = () => resolve(); a.onpause = () => resolve(); });
    await a.play();
    hooks.onStart?.("neural");
    await ended;
    URL.revokeObjectURL(url);
    if (audio === a) audio = null;
    return "neural";
  } catch {
    hooks.onStart?.("browser");
    await speakWithBrowser(clean);
    return "browser";
  }
}

/** A short soft two-note sound: "I heard my name". */
export function chime() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    const t = ctx.currentTime;
    [880, 1320].forEach((f, i) => {
      const o = ctx!.createOscillator(), g = ctx!.createGain();
      o.frequency.value = f; o.type = "sine";
      g.gain.setValueAtTime(0, t + i * 0.09);
      g.gain.linearRampToValueAtTime(0.12, t + i * 0.09 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.09 + 0.25);
      o.connect(g).connect(ctx!.destination);
      o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.3);
    });
  } catch { /* no audio: the orb still changes */ }
}
