import { handle, parseBody, requireActor } from "@/server/http";
import { startSimulation, stopSimulation } from "@/server/sim";
import { z } from "zod";

export async function POST(req: Request) {
  return handle(async () => {
    requireActor(req);
    const b = await parseBody(req, z.object({ action: z.enum(["start", "stop"]), speed: z.number().min(1).max(120).optional() }));
    if (b.action === "stop") { stopSimulation(); return { stopped: true }; }
    return startSimulation(b.speed ?? 20);
  });
}
