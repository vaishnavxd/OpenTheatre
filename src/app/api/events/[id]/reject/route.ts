import { handle, parseBody, requireActor } from "@/server/http";
import * as svc from "@/server/services";
import { z } from "zod";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => svc.rejectEvent(requireActor(req), (await params).id, (await parseBody(req, z.object({ reason: z.string().optional() }))).reason));
}
