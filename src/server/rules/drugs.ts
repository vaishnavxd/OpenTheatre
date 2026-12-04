// Drug table for the safety rules. Hackathon prototype values: NOT clinical guidance, needs pharmacist review before real use.
export type DrugClass =
  | "penicillin" | "cephalosporin" | "beta_lactam" | "glycopeptide" | "lincosamide" | "aminoglycoside" | "nsaid" | "opioid"
  | "sulfonamide" | "antifibrinolytic" | "local_anaesthetic" | "anaesthetic" | "antiemetic" | "steroid" | "analgesic" | "anticoagulant"
  | "nitroimidazole" | "sedative";
export type Unit = "mg" | "g" | "mcg" | "units" | "ml";

export interface DrugInfo {
  name: string;
  aliases: string[];
  classes: DrugClass[];
  /** single-dose typical range in `unit`; perKg means the numbers are per kg of body weight */
  typical: { min: number; max: number; unit: "mg" | "mcg" | "units"; perKg?: boolean };
  hardMax: { value: number; unit: "mg" | "mcg" | "units" };
  /** prophylactic antibiotic: window in minutes BEFORE incision, and redose interval in minutes */
  prophylaxis?: { windowMin: [number, number]; redoseMin?: number };
}

const d = (name: string, aliases: string[], classes: DrugClass[], min: number, max: number, unit: DrugInfo["typical"]["unit"], hard: number, extra: Partial<DrugInfo> = {}): DrugInfo =>
  ({ name, aliases, classes, typical: { min, max, unit }, hardMax: { value: hard, unit }, ...extra });

export const DRUGS: DrugInfo[] = [
  d("cefazolin", ["ancef", "kefzol", "cef azolin", "cephazolin"], ["cephalosporin", "beta_lactam"], 1000, 2000, "mg", 3000, { prophylaxis: { windowMin: [0, 60], redoseMin: 240 } }),
  d("cefuroxime", ["zinacef"], ["cephalosporin", "beta_lactam"], 750, 1500, "mg", 1500, { prophylaxis: { windowMin: [0, 60], redoseMin: 240 } }),
  d("amoxicillin", [], ["penicillin", "beta_lactam"], 500, 1000, "mg", 2000),
  d("ampicillin", [], ["penicillin", "beta_lactam"], 1000, 2000, "mg", 2000, { prophylaxis: { windowMin: [0, 60], redoseMin: 120 } }),
  d("piperacillin-tazobactam", ["tazocin", "pip-tazo", "piptazo"], ["penicillin", "beta_lactam"], 4500, 4500, "mg", 4500, { prophylaxis: { windowMin: [0, 60], redoseMin: 120 } }),
  d("vancomycin", ["vanc", "vanco"], ["glycopeptide"], 15, 15, "mg", 2000, { prophylaxis: { windowMin: [60, 120] } }),
  d("clindamycin", [], ["lincosamide"], 600, 900, "mg", 900, { prophylaxis: { windowMin: [0, 60], redoseMin: 360 } }),
  d("gentamicin", [], ["aminoglycoside"], 5, 5, "mg", 500, { prophylaxis: { windowMin: [0, 60] } }),
  d("metronidazole", ["flagyl", "metrogyl"], ["nitroimidazole"], 500, 500, "mg", 1500, { prophylaxis: { windowMin: [0, 60] } }),
  d("tranexamic acid", ["txa", "cyklokapron"], ["antifibrinolytic"], 1000, 1000, "mg", 2000),
  d("fentanyl", [], ["opioid"], 25, 200, "mcg", 500),
  d("morphine", [], ["opioid"], 2, 10, "mg", 15),
  d("propofol", ["diprivan"], ["anaesthetic"], 50, 200, "mg", 300),
  d("bupivacaine", ["marcaine"], ["local_anaesthetic"], 10, 150, "mg", 175),
  d("ropivacaine", ["naropin"], ["local_anaesthetic"], 20, 200, "mg", 300),
  d("midazolam", ["versed"], ["sedative"], 1, 2, "mg", 10),
  d("ondansetron", ["zofran"], ["antiemetic"], 4, 8, "mg", 8),
  d("dexamethasone", [], ["steroid"], 4, 8, "mg", 10),
  d("paracetamol", ["acetaminophen", "perfalgan"], ["analgesic"], 1000, 1000, "mg", 1000),
  d("ketorolac", ["toradol"], ["nsaid"], 15, 30, "mg", 30),
  d("diclofenac", ["voveran", "voltaren"], ["nsaid"], 50, 75, "mg", 150),
  d("aspirin", ["asa"], ["nsaid"], 75, 300, "mg", 600),
  d("heparin", [], ["anticoagulant"], 5000, 5000, "units", 5000),
  d("enoxaparin", ["clexane", "lovenox"], ["anticoagulant"], 20, 40, "mg", 150),
];
// per-kg drugs
DRUGS.find((x) => x.name === "vancomycin")!.typical.perKg = true;
DRUGS.find((x) => x.name === "gentamicin")!.typical.perKg = true;

const FACTOR: Record<Unit, number> = { g: 1_000_000, mg: 1000, mcg: 1, ml: NaN, units: NaN };
/** Convert a dose between mg, g and mcg. Returns NaN when the units can't be compared. */
export function convert(dose: number, from: Unit, to: Unit): number {
  if (from === to) return dose;
  return (dose * FACTOR[from]) / FACTOR[to];
}

function lev(a: string, b: string): number {
  const m = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return m[a.length][b.length];
}

/** Find the drug named in free text ("Giving 1 g of vancomyacin IV"). */
export function normaliseDrug(text: string): DrugInfo | null {
  const t = text.toLowerCase().replace(/[^a-z\s-]/g, " ");
  for (const drug of DRUGS) {
    for (const n of [drug.name, ...drug.aliases]) if (new RegExp(`(^|\\s)${n.replace(/[-\s]/g, "[-\\s]")}(\\s|$)`).test(t)) return drug;
  }
  // spoken or typed slips: allow 2 edits on longer words
  for (const word of t.split(/\s+/).filter((w) => w.length > 6))
    for (const drug of DRUGS) if (lev(word, drug.name) <= 2) return drug;
  return null;
}

export const classesOf = (drug: DrugInfo | null) => drug?.classes ?? [];
