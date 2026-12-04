import { handle, parseBody, requireActor } from "@/server/http";
import { z } from "zod";
import * as svc from "@/server/services";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string; kind: string }> }) {
  return handle(async () => {
    const { id, kind } = await params;
    const b = await parseBody(req, z.object({ answers: z.record(z.string(), z.union([z.boolean(), z.string().max(300)])), complete: z.boolean().optional() }));
    return svc.saveWhoChecklist(requireActor(req), id, z.enum(["sign_in", "time_out", "sign_out"]).parse(kind), b.answers, b.complete);
  });
}
