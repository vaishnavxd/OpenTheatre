import { handle, parseBody, requireActor } from "@/server/http";
import * as svc from "@/server/services";
import { z } from "zod";

export async function POST(req: Request, { params }: { params: Promise<{ id: string, index: string }> }) {
  return handle(async () => {
    const { id, index } = await params;
    return svc.resolveNoteFlag(requireActor(req), id, Number(index), (await parseBody(req, z.object({ reason: z.string().min(3) }))).reason);
  });
}
