import { timerFrom } from "./timers.ts";

// Filler words people say before an instruction ("um, add a note ...").
const FILLER = /^(?:(?:um+|uh+|er+|erm|hmm+|okay|ok|so|right|hey|and|please|can you|could you|would you|just)\b[\s,.]*)+/i;
// "note that ...", "jot down ...", "log ...", "for the record ...": the note follows
const VERB = /^(?:(?:take|make|add|write|put|log|record|jot|save|keep)\s+(?:down\s+)?(?:a\s+|an\s+|the\s+|in\s+a\s+)?notes?|note(?:\s+down)?|(?:write|jot|put|set|mark)\s+(?:this\s+|that\s+|it\s+)?down|(?:log|record|document|chart|save|mark)|remember|keep\s+in\s+mind|make\s+sure\s+(?:to\s+)?(?:note|remember)|for\s+the\s+record|add\s+(?:this\s+|that\s+|it\s+)?(?:to|in|into)\s+(?:the\s+)?(?:notes?|record|chart))\b/i;
// "for the current time", "for now", "about the patient" ... between the verb and the note itself
const LEAD = /^(?:[\s,:;.-]*(?:this|that|it|down|now|here|(?:for|at|about|on|in|to)\s+(?:the\s+)?(?:current\s+time|this\s+time|time|now|patient|record|notes?|chart|patient'?s\s+record)))*[\s,:;.-]*/i;
// "..., note that", "..., put that in the notes", "..., keep that in mind": the note came first
const TRAILING = /^(.+?)[\s,;.-]+(?:please\s+)?(?:note\s+(?:that|this|it)(?:\s+down)?|(?:write|jot|put|log|mark|take)\s+(?:that|this|it)\s+down|(?:add|put|save|log|record|write)\s+(?:that|this|it)\s+(?:to|in|into|on)\s+(?:the\s+)?(?:notes?|record|chart)|make\s+a\s+note(?:\s+of\s+(?:that|this|it))?|keep\s+(?:that|this|it)\s+in\s+mind|remember\s+(?:that|this|it)|for\s+the\s+record|noted)[\s.!,]*(?:please)?[\s.!]*$/i;
// questions and requests to Tara are not notes
const QUESTION = /^(?:what|what's|when|where|who|who's|whom|whose|why|how|which|is|isn't|are|was|were|am|do|does|did|can|could|should|would|will|shall|has|have|had|may|might|any|tell|show|give|list|read|check|find|open|start|stop|pause|resume|turn|set|switch|count|help|explain|summari[sz]e|repeat|say|play|mute|cancel|wait|hold|never\s+mind|let\s+me|(?:i|we)\s+(?:need|want|would\s+like|'d\s+like))\b/i;
const ACK = /^(?:thanks?|thank\s+you|ok(?:ay)?|yes|yeah|no|nope|got\s+it|good|great|fine|sorry|hello|hi|hey|bye|cool|sure)\b[\s.!,]*(?:tara)?[\s.!,]*$/i;
// a statement says something happened or is so: a verb, or a number with a unit ("blood loss about 300 ml")
const STATEMENT = /\b(?:is|are|was|were|has|have|had|got|gets|needs|wants|wanted|asked|says|said|left|lost|feels|felt|looks|seems|became|went|came|took|gave|made|kept|bled|bleeding|\w+ed|\w+ing)\b|\d+\s*(?:ml|mg|mcg|g|kg|mm|cm|mmhg|units|%|minutes?|min)\b/i;

const tidy = (t: string) => {
  const s = t.replace(/^(?:that|this)\s+/i, "").replace(/[.\s,]+$/, "").trim();
  return s ? s[0].toUpperCase() + s.slice(1) : "";
};

/**
 * What Tara should note from something said to her, or undefined when it is a question or a request.
 * Asked outright ("note that ...", "..., put that in the notes") or simply told ("the patient's daughter is waiting outside").
 * Returns "" for "note this" with nothing after it, so Tara can ask what to note.
 */
export function dictation(question: string): string | undefined {
  const s = question.trim().replace(FILLER, "");
  const v = VERB.exec(s);
  if (v) return tidy(s.slice(v[0].length).replace(LEAD, ""));
  const t = TRAILING.exec(s);
  if (t) return tidy(t[1]);
  // told something rather than asked: a note, unless it is a question, a request, a thank-you or a timer call
  if (/\?\s*$/.test(s) || QUESTION.test(s) || ACK.test(s) || timerFrom(s) || s.split(/\s+/).length < 3 || !STATEMENT.test(s)) return undefined;
  return tidy(s);
}

/** Abuse or insults have no place in a patient's legal record: Tara asks for clinical wording instead. */
export const unprofessional = (text: string) =>
  /\b(?:f+u+c+k\w*|shit\w*|bullshit|crap|damn\w*|bitch\w*|bastard\w*|asshole\w*|idiot\w*|stupid\w*|dumb\w*|moron\w*|retard\w*|useless|pathetic|ugly)\b/i.test(text);
