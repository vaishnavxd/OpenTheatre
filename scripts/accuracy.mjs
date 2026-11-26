// Accuracy test: runs the 50 phrases in tests/fixtures/phrases.json through the listener (dry run, nothing is saved)
// and prints the score and every mistake. Needs `npm run dev` (or start) running. Usage: node scripts/accuracy.mjs [baseUrl]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const BASE = process.argv[2] ?? "http://localhost:3000";
const ACTOR = encodeURIComponent(JSON.stringify({ name: "Accuracy test", role: "admin" }));
const phrases = JSON.parse(readFileSync("tests/fixtures/phrases.json", "utf8"));
const norm = (v) => (v === null || v === undefined ? null : typeof v === "object" ? JSON.stringify(v) : String(v).toLowerCase());

async function ask(utterance) {
  const r = await fetch(`${BASE}/api/ai/listen`, { method: "POST", headers: { "content-type": "application/json", "x-ot-actor": ACTOR }, body: JSON.stringify({ caseId: "CASE-RK01", utterance, dryRun: true }) });
  return { status: r.status, json: await r.json() };
}

function judge(p, res) {
  const j = res.json;
  if (res.status !== 200) return `HTTP ${res.status}: ${j.error?.message ?? ""}`;
  if (p.expect.action === "question") return j.action === "question" ? null : `expected a question, got ${j.action}`;
  if (j.action !== "classified") return `expected a classification, got ${j.action}`;
  const r = j.result;
  const isIgnore = r.kind === "ignore" || r.confidence < 0.5;
  if (p.expect.kind === "ignore") return isIgnore ? null : `should have been ignored, logged as ${r.category}: ${r.description}`;
  if (isIgnore) return `should have been logged, was ignored`;
  const bad = Object.entries(p.expect).filter(([k, v]) => k !== "kind" && norm(r[k]) !== norm(v)).map(([k, v]) => `${k}: want ${JSON.stringify(v)}, got ${JSON.stringify(r[k])}`);
  return bad.length ? bad.join("; ") : null;
}

const results = new Array(phrases.length);
let next = 0;
async function worker() {
  while (next < phrases.length) {
    const i = next++;
    try { results[i] = { ...phrases[i], mistake: judge(phrases[i], await ask(phrases[i].utterance)) }; }
    catch (e) { results[i] = { ...phrases[i], mistake: `error: ${e.message}` }; }
    process.stdout.write(results[i].mistake ? "x" : ".");
  }
}
const t0 = Date.now();
await Promise.all([worker(), worker()]); // the server runs at most two assistant calls at once
console.log("");
const wrong = results.filter((r) => r.mistake);
for (const r of wrong) console.log(`  ✗ "${r.utterance}"\n      ${r.mistake}`);
const score = `${results.length - wrong.length}/${results.length}`;
console.log(`\nScore: ${score} (${Math.round(((results.length - wrong.length) / results.length) * 100)}%) in ${Math.round((Date.now() - t0) / 1000)} s`);
mkdirSync("data", { recursive: true });
const file = `data/accuracy-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
writeFileSync(file, JSON.stringify({ at: new Date().toISOString(), score, results }, null, 1));
console.log(`Saved ${file}`);
