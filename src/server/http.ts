import "server-only";
import { z } from "zod";
import type { Actor } from "@/types";

export class HttpError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) {
    super(message);
  }
}
export const notFound = (what: string, id: string): never => {
  throw new HttpError(404, "not_found", `${what} ${id} not found`);
};

export async function parseBody<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
  let raw: unknown;
  try { raw = await req.json(); } catch { throw new HttpError(400, "invalid_body", "Body must be JSON"); }
  const r = schema.safeParse(raw);
  if (!r.success) throw new HttpError(400, "invalid_body", "Invalid request", z.treeifyError(r.error));
  return r.data;
}

/** Runs a handler and turns thrown HttpErrors into the JSON error shape { error: { code, message } }. */
export async function handle(fn: () => Promise<unknown> | unknown): Promise<Response> {
  try {
    return Response.json(await fn());
  } catch (e) {
    if (e instanceof HttpError) {
      return Response.json({ error: { code: e.code, message: e.message, details: e.details } }, { status: e.status });
    }
    console.error(e);
    return Response.json({ error: { code: "internal", message: "Something went wrong" } }, { status: 500 });
  }
}

const ActorSchema = z.object({
  name: z.string().min(2).max(80),
  role: z.enum(["surgeon", "anaesthetist", "scrub_nurse", "circulating_nurse", "admin"]),
});
/** Every write needs to know who did it (header x-ot-actor, URL-encoded JSON). */
export function requireActor(req: Request): Actor {
  const h = req.headers.get("x-ot-actor");
  try {
    const r = h ? ActorSchema.safeParse(JSON.parse(decodeURIComponent(h))) : null;
    if (r?.success) return r.data;
  } catch {}
  throw new HttpError(401, "actor_required", "Pick a role on the login screen first");
}
