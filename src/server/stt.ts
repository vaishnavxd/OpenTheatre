import "server-only";
import { ensurePython } from "./py-server";

// Hearing: Whisper on this laptop (scripts/stt/server.py). The first start loads the model (a minute if it must download).
const PORT = Number(process.env.STT_PORT ?? 8767);
const ensureStt = () => ensurePython("hearing", "scripts/stt/server.py", PORT, 90_000);

/** Starts the hearing process early, so the first sentence is not slow. */
export const warmStt = () => ensureStt().then((e) => e ?? "ok");

/** 16 kHz mono 16-bit PCM in, words out. */
export async function transcribe(pcm: ArrayBuffer): Promise<string> {
  const err = await ensureStt();
  if (err) throw new Error(err);
  const res = await fetch(`http://127.0.0.1:${PORT}/transcribe`, { method: "POST", body: pcm, signal: AbortSignal.timeout(20_000) });
  const j = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
  if (!res.ok) throw new Error(j.error ?? `Hearing error ${res.status}`);
  return j.text ?? "";
}
