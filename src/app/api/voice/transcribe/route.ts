import { HttpError, handle } from "@/server/http";
import { transcribe, warmStt } from "@/server/stt";

/** Raw 16 kHz mono 16-bit PCM in, { text } out. */
export async function POST(req: Request) {
  return handle(async () => {
    const pcm = await req.arrayBuffer();
    if (pcm.byteLength < 3200 || pcm.byteLength > 16000 * 2 * 30) throw new HttpError(400, "invalid_body", "Audio must be 0.1 to 30 seconds");
    try { return { text: await transcribe(pcm) }; } catch (e) { throw new HttpError(503, "stt_unavailable", e instanceof Error ? e.message : "Hearing unavailable"); }
  });
}

/** Starts the hearing process (the page calls this when Tara turns on). */
export async function GET() {
  return handle(async () => {
    const r = await warmStt();
    if (r !== "ok") throw new HttpError(503, "stt_unavailable", r);
    return { ok: true };
  });
}
