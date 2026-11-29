import "server-only";
import { spawn, type ChildProcess } from "node:child_process";

// The small Python helpers (voice, hearing) are started on first use and kept running.
type Proc = { proc?: ChildProcess; err: string };
const g = globalThis as unknown as { __otPy?: Record<string, Proc> };

async function healthy(base: string) {
  try { return (await fetch(`${base}/health`, { signal: AbortSignal.timeout(800) })).ok; } catch { return false; }
}

/** Starts `script` on `port` unless it already answers /health. Returns an error message, or undefined when it is up. */
export async function ensurePython(name: string, script: string, port: number, waitMs = 10_000): Promise<string | undefined> {
  const base = `http://127.0.0.1:${port}`;
  const t = ((g.__otPy ??= {})[name] ??= { err: "" });
  if (await healthy(base)) return undefined;
  if (!t.proc || t.proc.exitCode !== null) {
    t.err = "";
    const p = spawn(process.env.PYTHON ?? "python", [script, String(port)], { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    p.stderr?.on("data", (d) => { t.err = (t.err + d).slice(-500); });
    p.on("error", () => { t.err = "python was not found"; });
    t.proc = p;
  }
  for (let i = 0; i < waitMs / 250; i++) {
    if (await healthy(base)) return undefined;
    if (t.proc.exitCode !== null) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  if (/ModuleNotFoundError/.test(t.err)) return `A Python package is missing. Run "pip install -r requirements-python.txt".`;
  return `The ${name} process did not start${t.err ? `: ${t.err.trim().split("\n").pop()}` : "."}`;
}
