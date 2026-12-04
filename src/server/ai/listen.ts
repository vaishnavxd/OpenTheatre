import "server-only";
import { z } from "zod";
import type { Actor, Alert, AskResult, EventCategory, EventPayload, SurgicalEvent } from "@/types";
import { db } from "../db";
import { normaliseDrug } from "../rules/drugs";
import * as repo from "../repo";
import { addEvent } from "../services";
import { ask } from "./ask";
import { structured } from "./engine";
import { demoListen, timerFrom } from "./demo";
import { aiMode } from "./mode";
import { splitWake } from "@/lib/wake";

export const ListenOut = z.object({
  kind: z.enum(["event", "ignore"]),
  category: z.enum(["medication", "implant", "instrument_request", "instrument_usage", "milestone", "device", "deviation", "unexpected"]).nullable(),
  description: z.string(),
  drug: z.string().nullable(),
  dose: z.number().nullable(),
  unit: z.enum(["mg", "g", "mcg", "units", "ml"]).nullable(),
  route: z.enum(["IV", "IM", "SC", "PO", "topical", "intra-articular", "intrathecal"]).nullable(),
  component: z.enum(["femoral", "tibial", "insert", "patella"]).nullable(),
  size: z.string().nullable(),
  lot: z.string().nullable(),
  timer: z.object({ kind: z.enum(["anaesthesia", "incision", "tourniquet"]), action: z.enum(["start", "stop"]) }).nullable(),
  step: z.string().nullable(),
  confidence: z.number(),
});
export type Listened = z.infer<typeof ListenOut>;

const SYSTEM = `You turn one spoken sentence from an operating theatre into a log entry, or ignore it.
The user message gives the PLAN (steps, medicines, implants) and the UTTERANCE.

Log (kind "event") only clinical facts: medicines given, implants opened or placed, instruments requested or used, procedure steps reached, tourniquet or devices on or off, deviations from the plan, unexpected events.
Ignore (kind "ignore") social chatter, music, jokes, acknowledgements ("okay", "thanks"), and questions to colleagues.

Rules:
- Convert spoken numbers to digits: "one gram" is dose 1, unit "g"; "hundred micrograms" is 100 "mcg"; "two fifty" for a tourniquet is 250.
- drug is the generic name in lowercase (for example "tranexamic acid" for "TXA").
- If a medicine has no route spoken, use the route in the PLAN for that medicine; otherwise null.
- step must be copied exactly from the PLAN steps, or null.
- "Tourniquet on" or "inflated": category device, timer {tourniquet, start}. "Tourniquet off", "released" or "down": timer {tourniquet, stop}.
- "Knife to skin" or "starting the incision": category milestone, step "Incision", timer {incision, start}.
- Never invent a dose, size or lot that was not spoken. Use null.
- confidence is how sure you are this is a real clinical event (not chatter) and the fields are right, from 0 to 1.

Examples:
"Giving one gram of vancomycin" -> event, medication, drug vancomycin, dose 1, unit g, route IV (from plan), description "Vancomycin 1 g IV"
"Tourniquet on" -> event, device, timer {tourniquet, start}, description "Tourniquet on"
"Can I have the oscillating saw" -> event, instrument_request, description "Oscillating saw requested"
"Opening the size six femoral" -> event, implant, component femoral, size "6", description "Femoral component size 6 opened"
"We're not resurfacing the patella" -> event, deviation, description "Patella not resurfaced"
"Nice weather today" -> ignore
"Okay, thanks" -> ignore`;

const recent = new Map<string, number>();
export type ListenResult =
  | { action: "ignored"; reason?: string }
  | { action: "question"; ask: AskResult }
  | { action: "suggested"; event: SurgicalEvent; alerts: Alert[] };

/** What the assistant makes of one spoken sentence (no saving). Used by the accuracy test too. */
export async function classify(caseId: string, utterance: string): Promise<Listened> {
  const c = repo.getCase(db(), caseId)!;
  const plan = c.plan;
  const planText = [
    `steps: ${(plan?.steps ?? c.planSteps ?? []).join("; ") || "none"}`,
    `medicines: ${plan ? plan.medicines.map((m) => `${m.name} ${m.dose} ${m.unit} ${m.route}`).join("; ") : c.plannedMedicines.join("; ")}`,
    `implants: ${plan ? plan.implants.map((i) => `${i.component} ${i.size}`).join("; ") : c.plannedImplants.join("; ")}`,
    `current step: ${(plan?.steps ?? c.planSteps ?? [])[c.stepIndex ?? 0] ?? "none"}`,
  ].join("\n");
  const quick = timerFrom(utterance); // a timer must start now, not after the AI has thought about it
  const raw = quick ? demoListen(utterance, plan?.steps ?? c.planSteps ?? [], plan?.medicines)
    : aiMode() === "demo"
    ? demoListen(utterance, plan?.steps ?? c.planSteps ?? [], plan?.medicines)
    : await structured({
        kind: "listen", caseId, schema: ListenOut, system: SYSTEM, effort: "low", timeoutMs: 30_000,
        content: [{ type: "text", text: `PLAN\n${planText}\n\nUTTERANCE: "${utterance}"` }], logInput: { utterance },
      });
  // code checks on what came back
  const steps = (plan?.steps ?? c.planSteps ?? []).map((s) => s.toLowerCase());
  const step = raw.step && steps.includes(raw.step.toLowerCase()) ? (plan?.steps ?? c.planSteps ?? [])[steps.indexOf(raw.step.toLowerCase())] : null;
  const drug = raw.drug ? normaliseDrug(raw.drug)?.name ?? raw.drug.toLowerCase() : null;
  const bad = raw.kind === "event" && !raw.category;
  return { ...raw, step, drug, kind: bad ? "ignore" : raw.kind };
}

export async function listen(actor: Actor, caseId: string, utterance: string, dryRun = false): Promise<ListenResult | { action: "classified"; result: Listened }> {
  const text = utterance.trim();
  if (text.split(/\s+/).length < 2) return { action: "ignored", reason: "too short" };
  if (!dryRun) {
    const last = recent.get(`${caseId}|${text.toLowerCase()}`);
    if (last && Date.now() - last < 10_000) return { action: "ignored", reason: "heard twice" };
    recent.set(`${caseId}|${text.toLowerCase()}`, Date.now());
  }

  const wake = splitWake(text);
  if (wake.woke) return wake.question ? { action: "question", ask: await ask(caseId, wake.question, actor) } : { action: "ignored", reason: "wake word only" };
  const r = await classify(caseId, text);
  if (dryRun) return { action: "classified", result: r };
  if (r.kind === "ignore" || !r.category || r.confidence < 0.5) return { action: "ignored" };
  const payload: EventPayload = {};
  if (r.drug) payload.drug = r.drug;
  if (r.dose !== null) payload.dose = r.dose;
  if (r.unit) payload.unit = r.unit;
  if (r.route) payload.route = r.route;
  if (r.component) payload.component = r.component;
  if (r.size) payload.size = r.size;
  if (r.lot) payload.lot = r.lot;
  if (r.timer) payload.timer = r.timer;
  if (r.step) payload.step = r.step;
  const { event, alerts } = await addEvent(actor, caseId, {
    category: r.category as EventCategory, description: r.description, source: "audio", confidence: r.confidence, transcript: text, payload,
  });
  return { action: "suggested", event, alerts };
}
