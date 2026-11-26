import { HttpError, handle } from "@/server/http";
import { cameraBase, ensureCamera } from "@/server/camera";

export async function GET() {
  return handle(async () => {
    const err = await ensureCamera();
    if (err) throw new HttpError(503, "camera_unavailable", err);
    return (await fetch(`${cameraBase}/stats`)).json();
  });
}
