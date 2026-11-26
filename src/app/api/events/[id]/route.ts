import { handle, parseBody, requireActor } from "@/server/http";
import * as svc from "@/server/services";
import { z } from "zod";

const Body = z.object({ description: z.string().min(3).max(300).optional(), category: z.string().optional(), payload: z.looseObject({}).optional(), at: z.string().optional(), reason: z.string().optional() });
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { reason, ...patch } = await parseBody(req, Body);
    return svc.editEvent(requireActor(req), (await params).id, patch as Parameters<typeof svc.editEvent>[2], reason);
  });
}
