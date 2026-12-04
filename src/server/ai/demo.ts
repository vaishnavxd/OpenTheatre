import type { CasePlan } from "@/types";
import { normaliseDrug } from "../rules/drugs";
import type { Listened } from "./listen";
import { timerFrom } from "../rules/timers";
export { timerFrom };

// AI_MODE=demo: the same four functions as the live assistant, but rule-based and offline. Deterministic, so a demo never fails.
const ids = (record: string, prefix: string) => record.split("\n").filter((l) => l.startsWith(`[${prefix}`));
const idOf = (line: string) => line.slice(1, line.indexOf("]"));
const textOf = (line: string) => line.slice(line.indexOf("]") + 2);
// "08:03 medication: TXA 1 g IV (confirmed by X)" → "TXA 1 g IV"
const what = (line: string) => textOf(line).replace(/^\d{2}:\d{2} [a-z ]+: /, "").replace(/ \(confirmed by [^)]*\)$/, "");
const NOT_FOUND = { found: false, answer: "Not in the record.", spoken: "That is not in the record.", sourceIds: [] as string[] };

export function demoAsk(record: string, question: string) {
  const q = question.toLowerCase();
  if (/allerg/.test(q)) {
    const lines = ids(record, "allergy:");
    const named = lines.filter((l) => !l.startsWith("[allergy:none"));
    const all = named.map((l) => textOf(l).replace(/^Allergy: /, "")).join("; ");
    // "allergic to latex?" / "any latex allergy?": answer for that substance, never a blanket "yes"
    const asked = (q.match(/allergic to ([a-z][a-z -]*?)\s*(?:\?|$|\bor\b|,)/) ?? q.match(/(?:any |an? )?([a-z][a-z-]*) allerg/))?.[1]?.replace(/^(the|any|a|an)\s+/, "");
    const general = !asked || /^(anything|any|what|which|known|drug|drugs|medicine|medicines|patient|he|she|they|is|are|does)$/.test(asked);
    const hit = !general && named.find((l) => textOf(l).toLowerCase().includes(asked!.split(" ")[0]));
    const answer = !named.length ? "No known allergies."
      : general ? `${all}.`
      : hit ? `Yes. ${textOf(hit).replace(/^Allergy: /, "")}.`
      : `No ${asked} allergy on record. Recorded allergies: ${all}.`;
    return { found: true, answer, spoken: answer.replace(/\bIV\b/g, "I V"), sourceIds: lines.map(idOf) };
  }
  if ((/implant|femoral|tibial|insert|component/.test(q) || (/size/.test(q) && /plan/.test(q))) && !/guide|tray|instrument/.test(q)) { // "femoral guide" is an instrument, not the implant
    const all = ids(record, "plan:implant");
    const named = all.filter((l) => q.includes(idOf(l).split(":")[2])); // "which tibial size" → only the tibial line
    const lines = named.length ? named : all;
    if (lines.length) { const a = lines.map((l) => textOf(l).replace(/^Planned /, "")).join("; ") + "."; return { found: true, answer: a, spoken: a, sourceIds: lines.map(idOf) }; }
  }
  // who is in the room, and the patient basics: read straight off the record, no AI needed
  if (/surgeon|an(a)?esthet|nurse|\bteam\b|who is (operating|in the room|assisting)|assistant/.test(q) && !/\bnotes?\b/.test(q)) {
    const line = ids(record, "team")[0];
    if (line) {
      const roles = textOf(line).replace(/^Team: /, "").replace(/\. Anaesthesia: .*$/, "").split("; ");
      const want = /an(a)?esthet/.test(q) ? /an(a)?esthet/i : /nurse/.test(q) ? /nurse/i : /assist/.test(q) ? /assist/i : /surgeon/.test(q) ? /lead surgeon/i : null;
      const pick = want ? roles.filter((r) => want.test(r)) : roles;
      if (pick.length) { const a = pick.join("; ") + "."; return { found: true, answer: a, spoken: a, sourceIds: [idOf(line)] }; }
    }
  }
  const pat = ids(record, "patient")[0];
  if (pat && /blood (group|type)/.test(q)) { const m = textOf(pat).match(/blood group (\S+?)(,|$)/); if (m) return { found: true, answer: `${m[1]}.`, spoken: `${m[1].replace("+", " positive").replace("-", " negative")}.`, sourceIds: [idOf(pat)] }; }
  if (pat && /how old|\bage\b/.test(q)) { const m = textOf(pat).match(/, (\d+) y,/); if (m) return { found: true, answer: `${m[1]} years old.`, spoken: `${m[1]} years old.`, sourceIds: [idOf(pat)] }; }
  if (pat && /weigh/.test(q)) { const m = textOf(pat).match(/(\d+) kg/); if (m) return { found: true, answer: `${m[1]} kg.`, spoken: `${m[1]} kilograms.`, sourceIds: [idOf(pat)] }; }
  const clock = /incision|cut|skin/.test(q) && /how long|since|time|when/.test(q) ? "incision" : /an(a)?esthe/.test(q) && /how long|since|time|when/.test(q) ? "anaesthesia" : null;
  if (clock) {
    const line = ids(record, `timer:${clock}`)[0];
    if (line) {
      const m = textOf(line).match(/(running for|after) (\d+) min/);
      const a = `${textOf(line).replace(/^\w+ timer started/, "Started at")}.`;
      return { found: true, answer: a, spoken: m ? `${m[2]} minute${m[2] === "1" ? "" : "s"}.` : a, sourceIds: [idOf(line)] };
    }
  }
  if (/\bnotes?\b/.test(q)) {
    const lines = ids(record, "event:").filter((l) => / note: /.test(l));
    const a = lines.length ? lines.map((l) => textOf(l).replace(/ note: /, " ").replace(/ \(confirmed by [^)]*\)$/, "")).join("; ") + "." : "No notes yet.";
    return { found: true, answer: a, spoken: lines.length ? `${lines.length} note${lines.length > 1 ? "s" : ""}. ${a}` : a, sourceIds: lines.length ? lines.map(idOf) : [] };
  }
  if (/tourniquet/.test(q)) {
    const line = ids(record, "timer:tourniquet")[0];
    if (line) {
      const m = textOf(line).match(/(running for|after) (\d+) min/);
      const a = m ? `${m[2]} minute${m[2] === "1" ? "" : "s"}. ${textOf(line).replace(/^tourniquet timer started/, "Started at").replace(/, running for \d+ min$/, "")}.` : textOf(line);
      return { found: true, answer: a, spoken: m ? `${m[2]} minute${m[2] === "1" ? "" : "s"}.` : a, sourceIds: [idOf(line)] };
    }
    return NOT_FOUND;
  }
  if (/\bstep\b|where are we|what stage|which stage/.test(q)) {
    const line = ids(record, "step")[0];
    if (line) { const a = textOf(line) + "."; return { found: true, answer: a, spoken: a, sourceIds: [idOf(line)] }; }
  }
  if (/time ?out|sign ?out|sign ?in\b/.test(q)) {
    const line = ids(record, `checklist:${/sign ?out/.test(q) ? "sign_out" : /sign ?in/.test(q) ? "sign_in" : "time_out"}`)[0];
    if (line) { const a = `Yes. ${textOf(line)}.`; return { found: true, answer: a, spoken: a, sourceIds: [idOf(line)] }; }
  }
  if (/arrangement|layout|out of place|in place|instrument|equipment|\bkit\b|tray|\bcount\b|\btools?\b|scalpel|forceps|retractor|\bsaw\b|guide|cement gun|needle holder/.test(q)) {
    // a named instrument gets its own line: the line whose name shares the most words with the question ("retractor", "femoral guide")
    const scored = ids(record, "tray:").map((l) => [l, textOf(l).split(" (")[0].toLowerCase().split(/[\s-]+/).filter((w) => w.length > 2 && q.includes(w)).length] as const);
    const best = Math.max(0, ...scored.map(([, n]) => n));
    const top = scored.filter(([, n]) => n === best);
    const one = best > 0 && top.length === 1 ? top[0][0] : undefined;
    const line = one ?? ids(record, "tray]")[0] ?? ids(record, "tray")[0];
    if (one) { const a = textOf(one); return { found: true, answer: a, spoken: a.replace(/\s*\(I-0\d\)/, ""), sourceIds: [idOf(one)] }; }
    if (line) {
      const a = textOf(line);
      const away = a.match(/out of place: ([^.]+)\./)?.[1];
      const spoken = a.split(". ").slice(1, 2).join(". ") + "." + (away ? ` Out of place: ${away.replace(/\s*\(I-0\d\)/g, "")}.` : " Everything on the tray is in its place.");
      return { found: true, answer: a, spoken, sourceIds: [idOf(line)] };
    }
  }
  if (/antibiotic/.test(q)) {
    const line = ids(record, "event:").reverse().find((l) => normaliseDrug(what(l))?.prophylaxis);
    if (line) { const t = line.match(/\] (\d{2}:\d{2})/)![1]; return { found: true, answer: `Yes, at ${t}. ${what(line)}.`, spoken: `Yes, at ${t}.`, sourceIds: [idOf(line)] }; }
  }
  const drug = normaliseDrug(q);
  if (drug && /when|what time|given|started|gave/.test(q)) {
    const line = ids(record, "event:").reverse().find((l) => new RegExp(drug.name, "i").test(l));
    if (line) { const t = line.match(/\] (\d{2}:\d{2})/)![1]; return { found: true, answer: `At ${t}. ${what(line)}.`, spoken: `At ${t}.`, sourceIds: [idOf(line)] }; }
  }
  return NOT_FOUND;
}

const NUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100 };
const num = (w: string) => (/^\d+(\.\d+)?$/.test(w) ? Number(w) : NUM[w.toLowerCase()]);
const blank = (): Listened => ({ kind: "ignore", category: null, description: "", drug: null, dose: null, unit: null, route: null, component: null, size: null, lot: null, timer: null, step: null, confidence: 0 });

export function demoListen(utterance: string, steps: string[], planMeds?: CasePlan["medicines"]): Listened {
  const t = utterance.toLowerCase().replace(/[.,!?]/g, "");
  const ev = (p: Partial<Listened>): Listened => ({ ...blank(), kind: "event", confidence: 0.9, ...p });
  const timer = timerFrom(t);
  if (timer) return ev(timer);
  const med = t.match(/(\w+)\s+(?:grams?|g|milligrams?|mg|micrograms?|mcg)\b/);
  const drug = normaliseDrug(t);
  if (drug && med) {
    const unit = /micrograms?|\bmcg\b/.test(t) ? "mcg" : /milligrams?|\bmg\b/.test(t) ? "mg" : "g";
    const dose = num(med[1]);
    if (dose !== undefined) {
      const route = planMeds?.find((m) => m.name === drug.name)?.route ?? null;
      return ev({ category: "medication", drug: drug.name, dose, unit, route, description: `${drug.name[0].toUpperCase()}${drug.name.slice(1)} ${dose} ${unit}${route ? ` ${route}` : ""}` });
    }
  }
  const imp = t.match(/(femoral|tibial|insert|patell\w*)/);
  const size = t.match(/size (\w+)/);
  if (imp && size && num(size[1]) !== undefined) {
    const component = imp[1].startsWith("patell") ? "patella" : (imp[1] as "femoral" | "tibial" | "insert");
    return ev({ category: "implant", component, size: String(num(size[1])), description: `${component[0].toUpperCase()}${component.slice(1)} component size ${num(size[1])}` });
  }
  const step = steps.find((s) => t.includes(s.toLowerCase()));
  if (step) return ev({ category: "milestone", step, description: step });
  if (/saw|suction|diathermy|cutting guide|retractor/.test(t)) return ev({ category: /back|returned|done/.test(t) ? "instrument_usage" : "instrument_request", description: utterance.trim().slice(0, 80) });
  return blank();
}

export const demoLabel = () => ({ readable: true, manufacturer: "Demo Ortho", productName: "Knee femoral component", component: "femoral" as const, size: "6", side: "right" as const, ref: "DO-FEM-6R", lot: "2291-B", expiry: "2028-03-31", confidence: 0.95 });

export function demoNote(record: string) {
  const ev = ids(record, "event:");
  const pick = (re: RegExp) => ev.filter((l) => re.test(l));
  const sec = (id: string, lines: string[], fallback = "Not recorded.") => ({
    id, content: lines.length ? lines.map((l) => textOf(l).replace(/ \(confirmed by [^)]*\)$/, "")).join(". ") + "." : fallback, sourceIds: lines.map(idOf),
  });
  return { sections: [
    { id: "s4", content: "Not recorded.", sourceIds: [] },
    { id: "s5", content: "Not recorded.", sourceIds: [] },
    sec("s6", pick(/milestone|device/)),
    sec("s7", pick(/implant|instrument/)),
    sec("s8", pick(/medication/)),
    sec("s9", pick(/deviation|milestone|device|implant/)),
    sec("s10", pick(/unexpected/), "None recorded."),
    { id: "s11", content: "Not recorded.", sourceIds: [] },
  ] };
}
