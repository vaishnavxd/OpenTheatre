import type { TimerKind } from "@/types";

/**
 * Timer events said or typed in plain words: tourniquet on/off, anaesthesia started/finished, incision.
 * Plain rules, so a timer starts the moment it is said instead of waiting for the AI.
 */
export function timerFrom(text: string): { category: "device" | "milestone"; description: string; timer: { kind: TimerKind; action: "start" | "stop" }; step: string | null } | undefined {
  if (/\?\s*$/.test(text)) return undefined; // "is the tourniquet on?" asks; it must not start a clock
  const t = text.toLowerCase().replace(/[.,!?]/g, "").trim();
  if (/^(is|isn't|are|was|were|has|have|did|does|do|how|when|what|why|which|who)\b/.test(t)) return undefined;
  // "turn on the tourniquet timer", "start the anaesthesia clock", "switch off the tourniquet", "stop the incision timer"
  const kind = /\b(tourniquet|an(?:a)?esthe\w*|incision|surgery|surgical|operation|operating)(?:\s+(?:timer|clock))?\b/.exec(t);
  const verb = /\b(?:turn|switch|put|set)\b.*\b(on|off)\b|\b(?:turn|switch)\s+(on|off)\b|\b(start|begin|resume|stop|end|pause|finish|halt)\w*\b|\b(?:timer|clock)\s+(?:is\s+)?(on|off)\b/.exec(t);
  if (kind && verb && (/\b(timer|clock)\b/.test(t) || verb.index < kind.index)) {
    const action = /^(off|stop|end|pause|finish|halt)/.test(verb[1] ?? verb[2] ?? verb[3] ?? verb[4]) ? "stop" : "start";
    if (kind[1] === "tourniquet") return { category: "device", description: action === "start" ? "Tourniquet on" : "Tourniquet off", timer: { kind: "tourniquet", action }, step: action === "start" ? "Tourniquet on" : "Tourniquet off" };
    if (kind[1].startsWith("an")) return { category: "milestone", description: action === "start" ? "Anaesthesia started" : "Anaesthesia finished", timer: { kind: "anaesthesia", action }, step: action === "start" ? "Anaesthesia" : null };
    return { category: "milestone", description: action === "start" ? "Incision" : "Closure started", timer: { kind: "incision", action }, step: action === "start" ? "Incision" : null };
  }
  if (/tourniquet (is )?(on|inflated|up)|inflat\w* the tourniquet|tourniquet.*(inflated|up) to/.test(t)) return { category: "device", description: "Tourniquet on", timer: { kind: "tourniquet", action: "start" }, step: "Tourniquet on" };
  if (/tourniquet (is )?(off|down|released|deflated)|(releas|deflat)\w* the tourniquet/.test(t)) return { category: "device", description: "Tourniquet off", timer: { kind: "tourniquet", action: "stop" }, step: "Tourniquet off" };
  if (/an(a)?esthe\w* (is )?(start|begun|began|going in|given|induc|on\b)|(start\w*|begin\w*|giving) (the )?(an(a)?esthe|spinal)|induction (start|begun|done)|spinal (is )?(in|going in|given)/.test(t)) return { category: "milestone", description: "Anaesthesia started", timer: { kind: "anaesthesia", action: "start" }, step: "Anaesthesia" };
  if (/an(a)?esthe\w* (is )?(off|over|finished|stopped|ended|reversed)|stop\w* (the )?an(a)?esthe|patient (is )?awake/.test(t)) return { category: "milestone", description: "Anaesthesia finished", timer: { kind: "anaesthesia", action: "stop" }, step: null };
  if (/knife to skin|(start\w*|making) the incision|incision (made|start)/.test(t)) return { category: "milestone", description: "Incision", step: "Incision", timer: { kind: "incision", action: "start" } };
  return undefined;
}

