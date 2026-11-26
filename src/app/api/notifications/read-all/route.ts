import { handle, parseBody, requireActor } from "@/server/http";
import * as svc from "@/server/services";
import { z } from "zod";

export async function POST(req: Request) {
  return handle(() => { requireActor(req); return svc.markNotificationsRead("all"); });
}
