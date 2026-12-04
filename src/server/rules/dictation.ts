// Filler words people say before an instruction ("um, add a note ...").
const FILLER = /^(?:(?:um+|uh+|er+|erm|hmm+|okay|ok|so|right|hey|and|please|can you|could you|would you)\b[\s,.]*)+/i;
const VERB = /^(?:(?:take|make|add|write|put|log|record)\s+(?:down\s+)?(?:a\s+|an\s+|the\s+|in\s+a\s+)?notes?|note(?:\s+down)?|write\s+(?:this\s+|that\s+|it\s+)?down|remember)\b/i;
// "for the current time", "for now", "about the patient" ... between the verb and the note itself
const LEAD = /^(?:[\s,:;.-]*(?:this|that|it|down|now|here|(?:for|at|about|on|in)\s+(?:the\s+)?(?:current\s+time|this\s+time|time|now|patient|record|patient'?s\s+record)))*[\s,:;.-]*/i;

/**
 * "Tara, note that the patient has a loose front tooth" -> the note text. Undefined when it is not a dictation.
 * Returns "" for "note this" with nothing after it, so Tara can ask what to note.
 */
export function dictation(question: string): string | undefined {
  const s = question.trim().replace(FILLER, "");
  const v = VERB.exec(s);
  if (!v) return undefined;
  const text = s.slice(v[0].length).replace(LEAD, "").replace(/^(?:that|this)\s+/i, "").replace(/[.\s]+$/, "").trim();
  return text ? text[0].toUpperCase() + text.slice(1) : "";
}

/** Abuse or insults have no place in a patient's legal record: Tara asks for clinical wording instead. */
export const unprofessional = (text: string) =>
  /\b(?:f+u+c+k\w*|shit\w*|bullshit|crap|damn\w*|bitch\w*|bastard\w*|asshole\w*|idiot\w*|stupid\w*|dumb\w*|moron\w*|retard\w*|useless|pathetic|ugly)\b/i.test(text);
