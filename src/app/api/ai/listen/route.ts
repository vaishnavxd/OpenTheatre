import { handle, parseBody, requireActor } from "@/server/http";
import { z } from "zod";
import { listen } from "@/server/ai/listen";

export async function POST(req: Request) {
  return handle(async () => {
    const actor = requireActor(req);
    const b = await parseBody(req, z.object({ caseId: z.string(), utterance: z.string().min(1).max(400), dryRun: z.boolean().optional() }));
    return listen(actor, b.caseId, b.utterance, b.dryRun);
  });
}
