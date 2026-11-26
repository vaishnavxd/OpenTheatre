import "server-only";
import { spawn, type ChildProcess } from "node:child_process";

// Human-like voice: a small Python process (scripts/tts/server.py, edge-tts neural voices) started on first use.
const PORT = Number(process.env.TTS_PORT ?? 8766);
const base = `http://127.0.0.1:${PORT}`;
type State = { proc?: ChildProcess; err: string; cache: Map<string, Buffer> };
const g = globalThis as unknown as { __otTts?: State };
const state = (): State => (g.__otTts ??= { err: "", cache: new Map() });

async function healthy() {
  try { return (await fetch(`${base}/health`, { signal: AbortSignal.timeout(800) })).ok; } catch { return false; }
}

async function ensureTts(): Promise<string | undefined> {
  const t = state();
  if (await healthy()) return undefined;
  if (!t.proc || t.proc.exitCode !== null) {
    t.err = "";
    const p = spawn(process.env.PYTHON ?? "python", ["scripts/tts/server.py", String(PORT)], { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    p.stderr?.on("data", (d) => { t.err = (t.err + d).slice(-500); });
    p.on("error", () => { t.err = "python was not found"; });
    t.proc = p;
  }
  for (let i = 0; i < 40; i++) {
    if (await healthy()) return undefined;
    if (t.proc.exitCode !== null) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  if (/No module named 'edge_tts'|ModuleNotFoundError/.test(t.err)) return `The voice package is not installed. Run "pip install -r requirements-python.txt".`;
  return `The voice process did not start${t.err ? `: ${t.err.trim().split("\n").pop()}` : "."}`;
}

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
