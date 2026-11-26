// Offline copy: the production build, demo-mode assistant (no internet, no AI login), reachable from the phone.
// Run `npm run build` once, then `npm run start:offline`.
import { spawn } from "node:child_process";

const env = { ...process.env, AI_MODE: process.env.AI_MODE ?? "demo" };
console.log(`Starting the offline copy on port ${process.env.PORT ?? 3000} (assistant mode: ${env.AI_MODE}).`);
const p = spawn("npx", ["next", "start", "-H", "0.0.0.0", "-p", process.env.PORT ?? "3000"], { stdio: "inherit", shell: true, env });
p.on("exit", (code) => process.exit(code ?? 0));
