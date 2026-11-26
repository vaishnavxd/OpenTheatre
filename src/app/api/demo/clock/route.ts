import { handle, parseBody, requireActor } from "@/server/http";
import * as svc from "@/server/services";
import { z } from "zod";

const Body = z.object({ speed: z.number().min(1).max(120).optional(), jumpMinutes: z.number().min(-600).max(600).optional(), reset: z.boolean().optional() });
export async function POST(req: Request) {
  return handle(async () => svc.setClock(await parseBody(req, Body)));
}
