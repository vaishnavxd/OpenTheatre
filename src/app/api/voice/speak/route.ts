import { handle, HttpError, parseBody } from "@/server/http";
import { speak } from "@/server/tts";
import { z } from "zod";

/** Text in, MP3 out. A 503 tells the page to use the browser voice instead. */
export async function POST(req: Request) {
  let audio: Buffer | undefined;
  const res = await handle(async () => {
    const b = await parseBody(req, z.object({ text: z.string().min(1).max(700) }));
    try { audio = await speak(b.text); } catch (e) { throw new HttpError(503, "tts_unavailable", e instanceof Error ? e.message : "Voice unavailable"); }
    return {};
  });
  if (!audio) return res;
  return new Response(new Uint8Array(audio), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
}
