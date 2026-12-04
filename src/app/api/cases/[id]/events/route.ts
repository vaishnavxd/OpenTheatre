import { handle, parseBody, requireActor } from "@/server/http";
import * as svc from "@/server/services";
import { z } from "zod";

export const EventBody = z.object({
  category: z.enum(["instrument_request", "instrument_usage", "medication", "implant", "milestone", "deviation", "unexpected", "duration", "device", "note"]),
  description: z.string().min(3).max(300),
  source: z.enum(["manual", "audio", "visual", "label"]),
  confidence: z.number().min(0).max(1).optional(),
  transcript: z.string().max(1000).optional(),
  at: z.string().optional(),
  payload: z.looseObject({}).optional(),
});
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => svc.addEvent(requireActor(req), (await params).id, (await parseBody(req, EventBody)) as Parameters<typeof svc.addEvent>[2]));
}
