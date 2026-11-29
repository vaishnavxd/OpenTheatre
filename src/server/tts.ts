import "server-only";
import { ensurePython } from "./py-server";

// Human-like voice: a small Python process (scripts/tts/server.py, edge-tts neural voices) started on first use.
const PORT = Number(process.env.TTS_PORT ?? 8766);
const base = `http://127.0.0.1:${PORT}`;
type State = { cache: Map<string, Buffer> };
const g = globalThis as unknown as { __otTts?: State };
const state = (): State => (g.__otTts ??= { cache: new Map() });
const ensureTts = () => ensurePython("voice", "scripts/tts/server.py", PORT);

/** MP3 of the text in a neural voice. Throws a readable message when it can't (the page then uses the browser voice). */
export async function speak(text: string, voice?: string): Promise<Buffer> {
  const t = state();
  const key = `${voice ?? ""}|${text}`;
  const hit = t.cache.get(key);
  if (hit) return hit;
  const err = await ensureTts();
  if (err) throw new Error(err);
  const res = await fetch(`${base}/speak`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, voice: voice ?? process.env.TTS_VOICE }), signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? `Voice service error ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  t.cache.set(key, buf);
  if (t.cache.size > 60) t.cache.delete(t.cache.keys().next().value!);
  return buf;
}
