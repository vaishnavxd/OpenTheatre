import { handle, parseBody, requireActor } from "@/server/http";
import * as svc from "@/server/services";
import { z } from "zod";

const Body = z.object({ kind: z.enum(["anaesthesia", "incision", "tourniquet"]), action: z.enum(["start", "stop"]) });
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => { const b = await parseBody(req, Body); return svc.timerAction(requireActor(req), (await params).id, b.kind, b.action); });
}
