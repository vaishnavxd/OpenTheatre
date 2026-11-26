// Downloads the demo operating-theatre video for the camera screen (not stored in git: 22 MB).
// Source: Wikimedia Commons, "Coronary artery bypass surgery.ogv" by MrArifnajafov, licence CC BY 3.0.
import { createWriteStream, existsSync, mkdirSync, statSync } from "node:fs";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const URL_ = "https://upload.wikimedia.org/wikipedia/commons/5/5c/Coronary_artery_bypass_surgery.ogv";
const OUT = "data/camera/demo.ogv";
if (existsSync(OUT) && statSync(OUT).size > 20_000_000) { console.log(`${OUT} is already there.`); process.exit(0); }
mkdirSync("data/camera", { recursive: true });
const res = await fetch(URL_, { headers: { "User-Agent": "ot-copilot-demo/1.0 (hackathon prototype)" } });
if (!res.ok) { console.error(`Download failed: HTTP ${res.status}`); process.exit(1); }
await pipeline(Readable.fromWeb(res.body), createWriteStream(OUT));
console.log(`Saved ${OUT} (${Math.round(statSync(OUT).size / 1e6)} MB). Credit: MrArifnajafov, CC BY 3.0, Wikimedia Commons.`);
