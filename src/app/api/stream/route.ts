import { currentRev } from "@/server/db";
import { subscribe } from "@/server/bus";

export const dynamic = "force-dynamic";

/** Server-sent events: "hello" on connect, "change" after every committed write, a ping comment every 15 s. */
export async function GET(req: Request) {
  const enc = new TextEncoder();
  let stop = () => {};
  const stream = new ReadableStream({
    start(c) {
      const send = (ev: string, data: unknown) => c.enqueue(enc.encode(`event: ${ev}\ndata: ${JSON.stringify(data)}\n\n`));
      send("hello", { rev: currentRev() });
      const off = subscribe((ch) => send("change", ch));
      const ping = setInterval(() => c.enqueue(enc.encode(": ping\n\n")), 15_000);
      stop = () => { off(); clearInterval(ping); };
      req.signal.addEventListener("abort", () => { stop(); try { c.close(); } catch {} });
    },
    cancel() { stop(); },
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" },
  });
}
