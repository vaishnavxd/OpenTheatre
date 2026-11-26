import { handle, parseBody, requireActor } from "@/server/http";
import * as svc from "@/server/services";
import { z } from "zod";

const Plan = z.object({
  steps: z.array(z.string()), instruments: z.array(z.string()), tourniquetPressure: z.number().optional(), tourniquetLimitMin: z.number().min(10).max(240),
  medicines: z.array(z.object({ name: z.string(), dose: z.number().positive(), unit: z.enum(["mg", "g", "mcg", "units", "ml"]), route: z.enum(["IV", "IM", "SC", "PO", "topical", "intra-articular", "intrathecal"]), timing: z.enum(["pre_incision", "intra_op", "post_op"]), note: z.string().optional() })),
  implants: z.array(z.object({ component: z.enum(["femoral", "tibial", "insert", "patella"]), size: z.string(), manufacturer: z.string().optional(), ref: z.string().optional() })),
});
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => svc.updatePlan(requireActor(req), (await params).id, await parseBody(req, Plan)));
}
