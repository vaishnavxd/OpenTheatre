import { handle, parseBody, requireActor } from "@/server/http";
import * as svc from "@/server/services";
import { z } from "zod";

export async function POST(req: Request, { params }: { params: Promise<{ id: string, itemId: string }> }) {
  return handle(async () => {
    const { id, itemId } = await params;
    return svc.tickChecklist(requireActor(req), id, itemId, (await parseBody(req, z.object({ done: z.boolean() }))).done);
  });
}
