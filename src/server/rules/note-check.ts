import type { NoteFlag, NoteSection } from "@/types";

// The fact check: every time, dose, size, pressure, duration and lot in a drafted note must also appear in the
// confirmed record. Pure, so it is tested without a database.
type Token = { kind: string; key: string; text: string };

const UNIT_MCG: Record<string, number> = { g: 1e6, gram: 1e6, grams: 1e6, mg: 1e3, mcg: 1, "µg": 1, ug: 1, microgram: 1, micrograms: 1 };

export function tokensOf(text: string): Token[] {
  const out: Token[] = [];
  const push = (kind: string, key: string, raw: string) => out.push({ kind, key: `${kind}:${key}`, text: raw.trim() });
  for (const m of text.matchAll(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g)) push("time", `${m[1].padStart(2, "0")}:${m[2]}`, m[0]);
  for (const m of text.matchAll(/\b(\d+(?:\.\d+)?)\s?(mg|mcg|µg|ug|g|grams?|micrograms?)\b/gi)) push("dose", String(Number(m[1]) * UNIT_MCG[m[2].toLowerCase()]), m[0]);
  for (const m of text.matchAll(/\b(\d+(?:\.\d+)?)\s?(units|ml)\b/gi)) push("dose", `${m[1]}${m[2].toLowerCase()}`, m[0]);
  for (const m of text.matchAll(/\bsize\s?(\d+)\b/gi)) push("size", m[1], m[0]);
  for (const m of text.matchAll(/\b(\d+)\s?mm\b/gi)) push("mm", m[1], m[0]);
  for (const m of text.matchAll(/\b(\d+)\s?mmhg\b/gi)) push("mmhg", m[1], m[0]);
  for (const m of text.matchAll(/\b(\d+)\s?(?:min|mins|minutes)\b/gi)) push("min", m[1], m[0]);
  for (const m of text.matchAll(/\blot\s?([a-z0-9-]*\d[a-z0-9-]*)\b/gi)) push("lot", m[1].toLowerCase(), m[0]); // a lot number has a digit: "Lot numbers" is not one
  return out;
}

export function allowedFacts(record: string): Set<string> {
  return new Set(tokensOf(record).map((t) => t.key));
}

/** One flag per token that the record does not contain. */
export function checkNote(sections: Pick<NoteSection, "id" | "content">[], allowed: Set<string>): NoteFlag[] {
  const flags: NoteFlag[] = [];
  for (const s of sections) {
    const seen = new Set<string>();
    for (const t of tokensOf(s.content)) {
      if (allowed.has(t.key) || seen.has(t.key)) continue;
      seen.add(t.key);
      flags.push({ sectionId: s.id, text: t.text, problem: `No confirmed entry or plan line has this ${t.kind === "mm" ? "thickness" : t.kind === "mmhg" ? "pressure" : t.kind === "min" ? "duration" : t.kind}`, resolved: false });
    }
  }
  return flags;
}
