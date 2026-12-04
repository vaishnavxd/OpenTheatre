// The assistant's name. Speech recognisers often mishear "Tara", so close spellings count too, anywhere in a sentence.
const WAKE = /\b(tara|tarah|taara|tarra|tahra|tera|terra|terah|thara|tharah|sitara|tiara|tyra|dara|daara|darah|dhara|torah|tora|tada|tadah|tadda|ta-da)\b[\s,.!?:;-]*/i;
// At the start of what was said (after "hey", "okay" ...), any word that sounds like Ta-ra or Ta-da counts:
// t/th/d/dh, a vowel, r or d, a vowel ("Dora", "Tira", "Dera", "Tadda"). Not "today", "tidy", "the", "dear".
const START = /^\s*(?:(?:hey|hi|hello|ok|okay|um+|uh+|so)[\s,.!]+)*((?:t|th|d|dh)[aeiou]{1,2}h?(?:r{1,2}|d{1,2})[aeiou]{1,2}h?)\b[\s,.!?:;-]*/i;

/** Finds "Tara" in a sentence. `question` is what was said after it (may be empty). */
export function splitWake(text: string): { woke: boolean; question: string } {
  const m = START.exec(text) ?? WAKE.exec(text);
  return m ? { woke: true, question: text.slice(m.index + m[0].length).trim() } : { woke: false, question: "" };
}
