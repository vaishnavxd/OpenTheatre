import { handle, parseBody, requireActor } from "@/server/http";
import * as svc from "@/server/services";
import { z } from "zod";

const Body = z.looseObject({ name: z.string().min(2), dob: z.string().min(4), gender: z.enum(["Female", "Male", "Other"]), allergies: z.array(z.unknown()), conditions: z.array(z.unknown()), medications: z.array(z.unknown()), pastSurgeries: z.array(z.unknown()) });
export async function POST(req: Request) {
  return handle(async () => svc.addPatient(requireActor(req), (await parseBody(req, Body)) as unknown as Parameters<typeof svc.addPatient>[1]));
}
