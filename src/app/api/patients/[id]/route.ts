import { handle, parseBody, requireActor } from "@/server/http";
import * as svc from "@/server/services";
import { z } from "zod";

const Body = z.looseObject({});
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => svc.updatePatient(requireActor(req), (await params).id, (await parseBody(req, Body)) as Parameters<typeof svc.updatePatient>[2]));
}
