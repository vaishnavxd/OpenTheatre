import { handle, parseBody, requireActor } from "@/server/http";
import { z } from "zod";
import { draftNote } from "@/server/ai/note";

export async function POST(req: Request) {
  return handle(async () => {
    const actor = requireActor(req);
    return draftNote(actor, (await parseBody(req, z.object({ caseId: z.string() }))).caseId);
  });
}
