import type { TimerKind } from "@/types";

/**
 * Timer events said or typed in plain words: tourniquet on/off, anaesthesia started/finished, incision.
 * Plain rules, so a timer starts the moment it is said instead of waiting for the AI.
 */
export function timerFrom(text: string): { category: "device" | "milestone"; description: string; timer: { kind: TimerKind; action: "start" | "stop" }; step: string | null } | undefined {
  const t = text.toLowerCase().replace(/[.,!?]/g, "");
  if (/tourniquet (is )?(on|inflated|up)|inflat\w* the tourniquet|tourniquet.*(inflated|up) to/.test(t)) return { category: "device", description: "Tourniquet on", timer: { kind: "tourniquet", action: "start" }, step: "Tourniquet on" };
  if (/tourniquet (is )?(off|down|released|deflated)|(releas|deflat)\w* the tourniquet/.test(t)) return { category: "device", description: "Tourniquet off", timer: { kind: "tourniquet", action: "stop" }, step: "Tourniquet off" };
  if (/an(a)?esthe\w* (is )?(start|begun|began|going in|given|induc|on\b)|(start\w*|begin\w*|giving) (the )?(an(a)?esthe|spinal)|induction (start|begun|done)|spinal (is )?(in|going in|given)/.test(t)) return { category: "milestone", description: "Anaesthesia started", timer: { kind: "anaesthesia", action: "start" }, step: "Anaesthesia" };
  if (/an(a)?esthe\w* (is )?(off|over|finished|stopped|ended|reversed)|stop\w* (the )?an(a)?esthe|patient (is )?awake/.test(t)) return { category: "milestone", description: "Anaesthesia finished", timer: { kind: "anaesthesia", action: "stop" }, step: null };
  if (/knife to skin|(start\w*|making) the incision|incision (made|start)/.test(t)) return { category: "milestone", description: "Incision", step: "Incision", timer: { kind: "incision", action: "start" } };
  return undefined;
}

