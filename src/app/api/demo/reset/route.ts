import { handle, parseBody, requireActor } from "@/server/http";
import * as svc from "@/server/services";
import { z } from "zod";
export async function POST() { return handle(() => svc.resetDemo()); }
