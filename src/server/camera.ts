import "server-only";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";

// The OpenCV camera analysis runs as a small Python process (scripts/camera/server.py) started on first use.
const PORT = Number(process.env.CAMERA_PORT ?? 8765);
export const cameraBase = `http://127.0.0.1:${PORT}`;
const VIDEO = process.env.CAMERA_VIDEO ?? "data/camera/demo.ogv";
const g = globalThis as unknown as { __otCam?: { proc?: ChildProcess; err: string } };

async function healthy(): Promise<boolean> {
  try { return ((await (await fetch(`${cameraBase}/health`, { signal: AbortSignal.timeout(800) })).json()) as { ready?: boolean }).ready === true; } catch { return false; }
}

/** Makes sure the camera process is running. Returns an error message to show, or undefined when it is ready. */
export async function ensureCamera(): Promise<string | undefined> {
  const cam = (g.__otCam ??= { err: "" });
  if (await healthy()) return undefined;
  if (!existsSync(VIDEO)) return `The demo video is missing. Run "npm run fetch:video" once.`;
  if (!cam.proc || cam.proc.exitCode !== null) {
    cam.err = "";
    const p = spawn(process.env.PYTHON ?? "python", ["scripts/camera/server.py", VIDEO, String(PORT)], { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    p.stderr?.on("data", (d) => { cam.err = (cam.err + d).slice(-600); });
    p.on("error", () => { cam.err = "python was not found"; });
    cam.proc = p;
  }
  for (let i = 0; i < 40; i++) {
    if (await healthy()) return undefined;
    if (cam.proc.exitCode !== null || /python was not found/.test(cam.err)) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  if (/No module named 'cv2'|ModuleNotFoundError/.test(cam.err)) return `OpenCV is not installed. Run "pip install -r requirements-python.txt".`;
  if (/python was not found/.test(cam.err)) return "Python was not found on PATH (set PYTHON to its path).";
  return `The camera process did not start${cam.err ? `: ${cam.err.trim().split("\n").pop()}` : "."}`;
}
