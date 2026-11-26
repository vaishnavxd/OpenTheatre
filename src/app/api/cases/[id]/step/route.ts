import { handle, parseBody, requireActor } from "@/server/http";
import * as svc from "@/server/services";
import { z } from "zod";

const Body = z.object({ stepIndex: z.number().int().min(0).optional(), advance: z.boolean().optional() });
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => svc.setStep(requireActor(req), (await params).id, await parseBody(req, Body)));
}
