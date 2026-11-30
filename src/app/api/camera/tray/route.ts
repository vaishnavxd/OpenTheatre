import { z } from "zod";
import { HttpError, handle, parseBody } from "@/server/http";
import { cameraBase, ensureCamera } from "@/server/camera";

const Body = z.object({
  action: z.enum(["pause", "resume", "reset", "hold", "place", "away", "back"]),
  id: z.number().int().min(1).max(49).optional(),
  x: z.number().finite().optional(),
  y: z.number().finite().optional(),
});

/** Controls the instrument tray scene: pause or resume its animation, reset every instrument to its slot, and move instruments by hand while paused. */
export async function POST(req: Request) {
  return handle(async () => {
    const b = await parseBody(req, Body);
    const err = await ensureCamera();
    if (err) throw new HttpError(503, "camera_unavailable", err);
    const r = await fetch(`${cameraBase}/tray/control`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b), signal: AbortSignal.timeout(2000) });
    const j = await r.json();
    if (!r.ok) throw new HttpError(400, "invalid_body", j.error ?? "Camera refused that");
    return j;
  });
}
