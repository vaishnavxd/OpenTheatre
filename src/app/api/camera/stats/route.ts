import { HttpError, handle } from "@/server/http";
import { cameraBase, ensureCamera } from "@/server/camera";

/** ?cam=tray: the instrument tray camera (camera 2); otherwise the surgical field camera. */
export async function GET(req: Request) {
  const path = new URL(req.url).searchParams.get("cam") === "tray" ? "/tray/stats" : "/stats";
  return handle(async () => {
    const err = await ensureCamera();
    if (err) throw new HttpError(503, "camera_unavailable", err);
    return (await fetch(`${cameraBase}${path}`)).json();
  });
}
