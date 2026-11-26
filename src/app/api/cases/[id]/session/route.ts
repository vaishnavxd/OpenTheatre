import { handle, parseBody, requireActor } from "@/server/http";
import * as svc from "@/server/services";
import { z } from "zod";

const Body = z.object({ action: z.enum(["start", "end"]), override: z.object({ reason: z.string().min(5) }).optional() });
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const b = await parseBody(req, Body);
    return svc.setSession(requireActor(req), (await params).id, b.action, b.override);
  });
}
