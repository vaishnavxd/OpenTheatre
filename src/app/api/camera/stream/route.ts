import { HttpError, handle } from "@/server/http";
import { cameraBase, ensureCamera } from "@/server/camera";

export const dynamic = "force-dynamic";

/** The MJPEG stream from the OpenCV process, passed straight through. */
export async function GET(req: Request) {
  const path = new URL(req.url).searchParams.get("cam") === "tray" ? "/tray/stream" : "/stream";
  let up: Response | undefined;
  const res = await handle(async () => {
    const err = await ensureCamera();
    if (err) throw new HttpError(503, "camera_unavailable", err);
    up = await fetch(`${cameraBase}${path}`, { signal: req.signal });
    return {};
  });
  if (!up) return res;
  return new Response(up.body, { headers: { "Content-Type": up.headers.get("content-type") ?? "multipart/x-mixed-replace; boundary=frame", "Cache-Control": "no-store" } });
}
