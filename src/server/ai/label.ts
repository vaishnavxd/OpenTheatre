import "server-only";
import { z } from "zod";
import type { Actor, Alert, ImplantComponent, SurgicalEvent } from "@/types";
import { db } from "../db";
import { normaliseSize } from "../rules/parse";
import * as repo from "../repo";
import { addEvent } from "../services";
import { structured } from "./engine";
import { demoLabel } from "./demo";
import { aiMode } from "./mode";

const LabelOut = z.object({
  readable: z.boolean(),
  manufacturer: z.string().nullable(),
  productName: z.string().nullable(),
  component: z.enum(["femoral", "tibial", "insert", "patella"]).nullable(),
  size: z.string().nullable(),
  side: z.enum(["left", "right"]).nullable(),
  ref: z.string().nullable(),
  lot: z.string().nullable(),
  expiry: z.string().nullable(),
  confidence: z.number(),
});
export type LabelFields = z.infer<typeof LabelOut>;

const SYSTEM = `Read the implant box or sticker in the photo. Copy text exactly; do not guess.
If a field is not visible, use null. Size is the size number or the thickness printed on the label (for example "6" or "10 mm").
expiry is the expiry date as YYYY-MM-DD. readable is false if the photo is blurry or is not an implant label.
confidence is how sure you are of the whole reading, from 0 to 1.`;

export interface LabelResult {
  extracted: LabelFields;
  needsManual: boolean;
  comparison?: { component: ImplantComponent; plannedSize?: string; readSize?: string; match: boolean };
  event?: SurgicalEvent;
  alerts?: Alert[];
}

/** The photo is read once and then thrown away; only the extracted fields are kept. */
export async function readLabel(actor: Actor, caseId: string, base64: string, mime: "image/jpeg" | "image/png" | "image/webp"): Promise<LabelResult> {
  const extracted = aiMode() === "demo"
    ? demoLabel()
    : await structured({
        kind: "label", caseId, schema: LabelOut, system: SYSTEM, effort: "low", timeoutMs: 60_000,
        content: [{ type: "image", source: { type: "base64", media_type: mime, data: base64 } }, { type: "text", text: "Read this label." }],
        logInput: { image: `${Math.round(base64.length * 0.75 / 1024)} KB ${mime}` },
      });
  if (!extracted.readable || extracted.confidence < 0.6 || !extracted.component) return { extracted, needsManual: true };
  const c = repo.getCase(db(), caseId);
  const planned = c?.plan?.implants.find((i) => i.component === extracted.component);
  const readSize = extracted.size ? normaliseSize(extracted.size) : undefined;
  const cap = extracted.component[0].toUpperCase() + extracted.component.slice(1);
  const { event, alerts } = await addEvent(actor, caseId, {
    category: "implant", source: "label", confidence: extracted.confidence,
    description: `${cap} component size ${readSize ?? "?"}${extracted.lot ? ` (lot ${extracted.lot})` : ""} from label`,
    payload: { component: extracted.component, size: readSize, lot: extracted.lot ?? undefined, ref: extracted.ref ?? undefined, expiry: extracted.expiry ?? undefined },
  });
  return {
    extracted, needsManual: false, event, alerts,
    comparison: { component: extracted.component, plannedSize: planned?.size, readSize, match: !!planned && !!readSize && normaliseSize(planned.size) === readSize },
  };
}
