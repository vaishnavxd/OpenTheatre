import { handle } from "@/server/http";
import { currentRev, demoNow } from "@/server/db";
import { aiMode } from "@/server/ai/mode";
import { ensureTicker } from "@/server/services";

export async function GET() {
  return handle(() => { ensureTicker(); return { ok: true, rev: currentRev(), aiMode: aiMode(), now: demoNow().toISOString() }; });
}
