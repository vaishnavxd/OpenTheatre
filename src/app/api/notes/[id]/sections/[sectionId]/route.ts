import { handle, parseBody, requireActor } from "@/server/http";
import * as svc from "@/server/services";
import { z } from "zod";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string, sectionId: string }> }) {
  return handle(async () => {
    const { id, sectionId } = await params;
    return svc.editNoteSection(requireActor(req), id, sectionId, (await parseBody(req, z.object({ content: z.string().max(20000) }))).content);
  });
}
