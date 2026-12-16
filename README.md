# OpenTheatre

**An open-source operating theatre assistant. It knows the patient and the plan, listens to the team, keeps the record as the operation happens, and drafts the operation note at the end. A person confirms every line.**

[![License: Apache 2.0](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE)
![Status: prototype](https://img.shields.io/badge/status-prototype-orange.svg)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

> **Origin.** OpenTheatre started as our entry to the **Srujana Hackathon Series, Batch 3** (Problem 01, The Operating Theatre Assistant), built by Team Offscript under the name *OT Copilot*. It is now an open project and contributions are welcome.

> **Not a medical device.** This is research and prototype software. It has not been clinically validated, the drug table uses prototype values, and it must not be used for real patient care. All demo data is synthetic.

---

## Why

During surgery a lot happens fast: steps, drugs, implants, the unexpected. The information the team needs is scattered across systems, and the operation note is usually written from memory hours later. Times, doses, implant sizes and small complications get lost.

OpenTheatre's idea: **the record writes itself as the operation happens, and a person signs off every line.**

- **It knows the patient and the plan** before the first cut: history, allergies, planned medicines, implants and steps.
- **It listens.** What the team says ("tourniquet on", "one gram of vancomycin going in") becomes a suggested record entry.
- **A nurse confirms each entry** on her phone. Nothing reaches the record without a person.
- **Tara, the voice assistant, answers from the record only** and cites where each answer came from. If it is not in the record, she says so.
- **Code does the arithmetic, not the AI.** Every time, duration and count in the note is worked out by code from the confirmed record, then fact-checked.
- **Safety rules run all the time**: allergies (including cross-reactivity), antibiotic timing and redosing, dose ranges, tourniquet time, the WHO Surgical Safety Checklist, and instrument count and layout.

## Features

| Area | What it does |
|---|---|
| Wall display | Patient, allergies, current step, anaesthesia/tourniquet/incision clocks, Tara, live record, cameras, WHO Sign In / Time Out / Sign Out |
| Nurse phone | Confirm, edit or reject suggested entries; one-tap clocks |
| Tara | Wake word ("Tara"), instant rule-based answers (~10 ms), AI fallback that must cite record lines, spoken notes ("Tara, note that…"), clock commands ("Tara, turn on the tourniquet timer"), interruptions |
| Instrument tray | ArUco-tagged instruments: count in/out, pick-ups and returns, order of use, out-of-place warnings |
| Operation note | Drafted at End case; key timings and timeline written by code; every number fact-checked against the record; surgeon approves and signs; PDF export |
| Quality and safety | WHO compliance, antibiotic timing, AI-entry confirmation rate, overrides, per-case timings |
| Audit | Every change records who, role, when, before and after |

## Quick start

**Requirements:** Node.js 22.13+, Python 3.10+, a microphone. An NVIDIA GPU makes speech recognition faster but is optional.

```bash
git clone https://github.com/vaishnavxd/OpenTheatre.git
cd OpenTheatre
npm install
pip install -r requirements-python.txt
npm run fetch:video      # surgical-field demo video (22 MB, not in git)
npm run dev              # http://localhost:3000
```

Create `.env.local`:

```
AI_MODE=demo             # fully offline, rule-based; no AI needed
# AI_CLI=<path to an AI command-line runner>   # to enable AI entries, answers and note drafts
```

With `AI_MODE=demo` everything except AI-written entries and notes works: instant answers, clocks, safety rules, the tray and the fact check are all plain code.

The speech, voice and camera helpers start on first use (ports 8767, 8766, 8765).

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run dev:lan` | Lets a phone on the same network open the nurse page at `http://<laptop IP>:3000/theatre/<case>/nurse` |
| `npm test` | Safety-rule unit tests |
| `npm run lint` | ESLint |
| `npm run build && npm start` | Production build (much faster for demos) |
| Settings → Reset demonstration data | Puts demo data and the tray back to the start |

Optional environment: `TRAY_SOURCE=0` uses a real webcam for the tray, `STT_DEVICE=cpu` forces speech recognition onto the CPU, `OT_DATA_DIR` moves the SQLite database (default `~/.ot-copilot`).

## Architecture

```
 Browser screens (wall display, nurse phone, desktop)
        │  live updates (server-sent events)
        ▼
 Next.js app ── SQLite (record + audit log)
        │
        ├── Safety rules        src/server/rules/   (pure TypeScript, unit-tested)
        ├── AI                  src/server/ai/      (structured output only, must cite)
        ├── Speech to text      scripts/            (faster-whisper)
        ├── Voice               scripts/            (edge-tts, browser voice fallback)
        └── Cameras             scripts/camera/     (OpenCV: field motion, ArUco tray)
```

| Part | Technology |
|---|---|
| App and API | Next.js 16, React 19, TypeScript, Tailwind CSS |
| Data | SQLite via Node's built-in `node:sqlite`, every change audited |
| Live sync | Server-sent events |
| Validation | zod at every API boundary |
| Speech | faster-whisper (`base.en`), edge-tts |
| Vision | OpenCV, ArUco markers |

**What the AI may do:** turn a spoken sentence into a structured suggestion, answer a question from the record, and draft note sections. It never writes to the record directly, never does time arithmetic, and an answer without valid citations is replaced with "Not in the record."

### Project layout

```
src/app/             pages and API routes (App Router)
src/components/      UI (wall display, nurse phone, Tara, tray, shared UI)
src/lib/             client helpers, demo data, WHO checklist, wake word
src/server/          services, database, rules, AI
src/server/rules/    allergy, antibiotic, dose, tourniquet, WHO, instruments, timers, dictation (+ tests)
scripts/             speech, voice, camera helpers and tooling
```

## Contributing

Contributions of all sizes are welcome: bug reports, clinical feedback, rules, UI, docs and translations. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

**Good places to start:**

1. **Swab and needle counts** on the nurse phone, with the same End case protection as instruments.
2. **Proactive alerts from Tara**: antibiotic redose due, tourniquet time, allergy match, wrong implant size.
3. **Offline voice and AI**: a local TTS engine (e.g. Piper) and a self-hosted open model.
4. **Indian-language voice** for questions and notes.
5. **Structured implant plans beyond knees** (currently `ImplantComponent` only covers knee parts).
6. **HL7 FHIR integration** for patients, plans and signed notes.
7. **Instrument recognition by shape** instead of tags.
8. **Pharmacist-reviewed drug table** with sources.

Clinicians: issues describing real theatre workflow, or where a rule is wrong, are as valuable as code.

## Limitations

- Instruments are recognised by ID tags, not shape. One tray camera serves the whole app.
- Logging general room speech needs the AI and takes a few seconds; timer phrases are instant.
- Login is a role picker with no passwords; there is no encryption at rest yet.
- In the default setup the AI model and the neural voice are online services.
- Instruments are counted; swabs and needles are not yet.

## Acknowledgements

Built by **Team Offscript** for the **Srujana Hackathon Series, Batch 3**. Thanks to the organisers for the problem statement, and to the WHO for the Surgical Safety Checklist this project follows.

## License

[Apache License 2.0](LICENSE).
