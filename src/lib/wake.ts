// The assistant's name. Speech recognisers often mishear "Tara", so a few close spellings count too.
const WAKE = /\b(tara|tarah|taara|tarra|tera|terra|thara|sitara|tiara|dara|torah|tada)\b[\s,.!?:;-]*/i;

/** Finds "Tara" anywhere in a sentence. `question` is what was said after it (may be empty). */
export function splitWake(text: string): { woke: boolean; question: string } {
  const m = WAKE.exec(text);
  return m ? { woke: true, question: text.slice(m.index + m[0].length).trim() } : { woke: false, question: "" };
}
