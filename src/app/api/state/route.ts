import { handle } from "@/server/http";
import { buildState } from "@/server/state";
import { ensureTicker } from "@/server/services";

export async function GET() {
  return handle(() => { ensureTicker(); return buildState(); });
}
