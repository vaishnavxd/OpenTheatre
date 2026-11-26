import { handle, parseBody, requireActor } from "@/server/http";
import * as svc from "@/server/services";
import { z } from "zod";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const b = await parseBody(req, z.object({ override: z.object({ reason: z.string() }).optional() }));
    return svc.confirmEvent(requireActor(req), (await params).id, b.override);
  });
}
