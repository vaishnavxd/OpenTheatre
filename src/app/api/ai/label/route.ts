import { handle, HttpError, requireActor } from "@/server/http";
import { readLabel } from "@/server/ai/label";

const TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export async function POST(req: Request) {
  return handle(async () => {
    const actor = requireActor(req);
    const form = await req.formData().catch(() => { throw new HttpError(400, "invalid_body", "Send the photo as form data"); });
    const caseId = form.get("caseId"), image = form.get("image");
    if (typeof caseId !== "string" || !(image instanceof File)) throw new HttpError(400, "invalid_body", "caseId and image are required");
    if (!TYPES.includes(image.type as (typeof TYPES)[number])) throw new HttpError(400, "invalid_body", "The photo must be a JPEG, PNG or WebP image");
    if (image.size > 5 * 1024 * 1024) throw new HttpError(413, "too_large", "The photo is over 5 MB");
    const b64 = Buffer.from(await image.arrayBuffer()).toString("base64");
    return readLabel(actor, caseId, b64, image.type as (typeof TYPES)[number]);
  });
}
