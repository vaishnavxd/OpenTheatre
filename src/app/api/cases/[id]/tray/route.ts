import { handle, parseBody, requireActor } from "@/server/http";
import * as svc from "@/server/services";
import { z } from "zod";

/** Instrument count from the tray camera: count_in before surgery, count_out after. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const b = await parseBody(req, z.object({ action: z.enum(["count_in", "count_out"]) }));
    return svc.trayAction(requireActor(req), (await params).id, b.action);
  });
}
