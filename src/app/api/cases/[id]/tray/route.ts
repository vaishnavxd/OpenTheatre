import { handle, parseBody, requireActor } from "@/server/http";
import * as svc from "@/server/services";
import { z } from "zod";

/** Instrument count from the tray camera: count_in before surgery, count_out after. watch: this theatre's display is showing the camera. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const b = await parseBody(req, z.object({ action: z.enum(["count_in", "count_out", "watch"]) }));
    const id = (await params).id;
    return b.action === "watch" ? svc.watchTray(id) : svc.trayAction(requireActor(req), id, b.action);
  });
}
