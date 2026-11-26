import "server-only";
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
import { db } from "../db";
import { HttpError } from "../http";

// All AI goes through this one function: the local AI command-line tool, run headless with the laptop's own login (no API key).
// Flags and why: docs/backend/06-ai.md section 1.
const BIN = () => process.env.AI_CLI; // set in .env.local (not in git)
const RUN_DIR = join(process.env.OT_DATA_DIR ?? join(homedir(), ".ot-copilot"), "ai-runner");

export type Block =
  | { type: "text"; text: string }
  | { type: "image"; source: { type: "base64"; media_type: "image/jpeg" | "image/png" | "image/webp"; data: string } };

// The AI CLI rejects the "$schema" key that z.toJSONSchema adds.
const toSchema = (s: z.ZodType) => { const { $schema, ...rest } = z.toJSONSchema(s) as Record<string, unknown>; void $schema; return rest; };

// At most 2 AI processes at once; the rest wait in line.
let running = 0;
const waiting: (() => void)[] = [];
async function slot() { if (running >= 2) await new Promise<void>((r) => waiting.push(r)); running++; }
function release() { running--; waiting.shift()?.(); }

function logAi(kind: string, caseId: string | undefined, input: unknown, output: unknown, error: string | null, ms: number, usage?: unknown) {
  try {
    db().prepare("INSERT INTO ai_log (at,kind,case_id,input,output,error,ms,usage) VALUES (?,?,?,?,?,?,?,?)")
      .run(new Date().toISOString(), kind, caseId ?? null, JSON.stringify(input), output ? JSON.stringify(output) : null, error, ms, usage ? JSON.stringify(usage) : null);
  } catch { /* logging must never break a request */ }
}

export async function structured<S extends z.ZodType>(opts: {
  kind: "ask" | "listen" | "label" | "note" | "warmup";
  caseId?: string;
  schema: S;
  system: string;
  content: Block[];
  effort: "low" | "medium";
  timeoutMs?: number;
  logInput: unknown;
}): Promise<z.infer<S>> {
  mkdirSync(RUN_DIR, { recursive: true });
  await slot();
  const t0 = Date.now();
  try {
    const args = [
      "-p", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose",
      "--json-schema", JSON.stringify(toSchema(opts.schema)),
      "--system-prompt", opts.system,
      "--tools", "", "--strict-mcp-config", "--setting-sources", "", "--no-session-persistence",
      "--effort", opts.effort,
      ...(process.env.AI_MODEL ? ["--model", process.env.AI_MODEL] : []),
    ];
    const bin = BIN();
    if (!bin) throw new HttpError(503, "ai_failed", "AI_CLI is not set. Add it to .env.local, or use demo mode.");
    const result = await new Promise<Record<string, unknown>>((resolve, reject) => {
      const p = spawn(bin, args, { cwd: RUN_DIR, stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
      let out = "", err = "";
      const timer = setTimeout(() => { p.kill(); reject(new HttpError(502, "ai_failed", "The assistant took too long")); }, opts.timeoutMs ?? 45_000);
      p.stdout.on("data", (d) => (out += d));
      p.stderr.on("data", (d) => (err += d));
      p.on("error", (e) => { clearTimeout(timer); reject(new HttpError(502, "ai_failed", `Can't start the AI CLI (${(e as NodeJS.ErrnoException).code}). Check AI_CLI in .env.local.`)); });
      p.on("close", () => {
        clearTimeout(timer);
        const line = out.split("\n").reverse().find((l) => l.includes('"type":"result"'));
        if (!line) return reject(new HttpError(502, "ai_failed", "No answer from the AI", err.slice(0, 500)));
        resolve(JSON.parse(line));
      });
      p.stdin.end(JSON.stringify({ type: "user", message: { role: "user", content: opts.content } }) + "\n");
    });
    if (result.is_error || result.subtype !== "success") throw new HttpError(502, "ai_failed", String(result.result ?? "The AI returned an error"));
    const data = opts.schema.parse(result.structured_output); // validate anyway: this is a trust boundary
    logAi(opts.kind, opts.caseId, opts.logInput, data, null, Date.now() - t0, result.usage);
    return data;
  } catch (e) {
    logAi(opts.kind, opts.caseId, opts.logInput, null, String(e instanceof Error ? e.message : e), Date.now() - t0);
    throw e instanceof HttpError ? e : new HttpError(502, "ai_failed", "The assistant's answer didn't match the expected format");
  } finally {
    release();
  }
}

/** One tiny call at server start so the slow first start doesn't happen in front of people. */
export function warmUp() {
  const g = globalThis as unknown as { __otWarm?: boolean };
  if (g.__otWarm || process.env.AI_MODE === "demo") return;
  g.__otWarm = true;
  structured({ kind: "warmup", schema: z.object({ ok: z.boolean() }), system: "Reply ok=true.", content: [{ type: "text", text: "ping" }], effort: "low", logInput: "warmup", timeoutMs: 90_000 }).catch(() => {});
}

export const lastAiError = () => {
  try {
    const r = db().prepare("SELECT at, kind, error FROM ai_log WHERE error IS NOT NULL ORDER BY id DESC LIMIT 1").get() as { at: string; kind: string; error: string } | undefined;
    const ok = db().prepare("SELECT at FROM ai_log WHERE error IS NULL ORDER BY id DESC LIMIT 1").get() as { at: string } | undefined;
    return r && (!ok || r.at > ok.at) ? r : undefined;
  } catch { return undefined; }
};
