import { handle, parseBody, requireActor } from "@/server/http";
import * as svc from "@/server/services";
import { z } from "zod";

const Body = z.looseObject({ patientId: z.string(), procedure: z.string().min(2), scheduledAt: z.string(), orRoom: z.string(), surgeon: z.string(), anesthesiologist: z.string(), team: z.array(z.unknown()) });
export async function POST(req: Request) {
  return handle(async () => svc.addCase(requireActor(req), (await parseBody(req, Body)) as unknown as Parameters<typeof svc.addCase>[1]));
}
