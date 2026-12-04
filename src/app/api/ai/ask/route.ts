import { handle, parseBody, requireActor } from "@/server/http";
import { z } from "zod";
import { ask } from "@/server/ai/ask";

export async function POST(req: Request) {
  return handle(async () => {
    const b = await parseBody(req, z.object({ caseId: z.string(), question: z.string().min(2).max(300) }));
    return ask(b.caseId, b.question, requireActor(req));
  });
}
