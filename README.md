# OT Copilot

**An operating theatre assistant that knows the patient and the plan, listens to the team, keeps the record as the operation happens, and writes the operation note at the end.**

Srujana Hackathon Series · Batch 3 · Problem 01 (Medical): The Operating Theatre Assistant · Team Offscript

---

## The problem

During surgery a lot happens quickly: steps, instruments, medicines, implants, the unexpected. The information the team needs (history, allergies, the plan) sits in different places, and checking something means someone steps away to search or relies on memory.

After surgery the note is written from memory, often hours later. Times, doses, implant sizes and small complications get lost or written vaguely, and later nobody can say for certain when a drug was given or why a step changed.

## Our idea

**The record writes itself, and a person signs off every line.**

- **It knows the patient and the plan** before the first cut: history, allergies, planned medicines, implants and steps.
- **It listens.** What the team says ("tourniquet on", "one gram of vancomycin going in") becomes a suggested record entry.
- **A nurse confirms each entry** on her phone. Nothing reaches the record without a person.
- **Tara, the voice assistant, answers from the record only** and names where each answer came from. If it is not in the record, she says so.
- **Code does the arithmetic, not the AI.** Every time, duration and count in the note is worked out by code from the confirmed record, then fact-checked.
- **Safety rules run all the time**: allergies, antibiotic timing, doses, tourniquet time, the WHO checklist, and the instrument count and layout.

The design follows how a real theatre works: the surgeon's hands are sterile, so the surgeon talks; the circulating nurse is the one person who can touch a screen, so she confirms.

---

## Workflow

### 1. Before surgery: book and prepare

| Step | Screen | What happens |
|---|---|---|
| Add the patient | Patients | History, medicines, allergies (severe ones shown in red everywhere) |
| Book the case | Cases → Book a case | Procedure, room, team, time, priority |
| Prepare | Case prep | Surgical plan (steps, medicines, implants, instruments) and the pre-op checklist. **The case cannot start until the required checks are done.** |

### 2. In theatre: the WHO checklist and the live record

The **wall display** (TV or projector) shows the patient, allergies, the current step, three clocks, Tara, the live record and the cameras. One button always shows the next WHO checklist:

1. **Sign In** before anaesthesia: identity and consent, site marked, anaesthesia check, pulse oximeter, allergies, airway and aspiration risk, blood-loss risk.
2. **Time Out** before the incision: team introductions, patient/site/procedure, antibiotic within 60 minutes, surgeon, anaesthesia and nursing reviews, imaging, implants.
3. **Sign Out** before the patient leaves: procedure recorded, counts correct, specimen, equipment problems, recovery concerns.

Tara reads a short summary aloud when each one is completed.

During the operation:

- **Speech becomes record entries.** A room microphone hears the team. Timer phrases ("tourniquet on", "spinal going in", "knife to skin") are recognised instantly by rules; other clinical sentences go to the AI, which turns them into a structured entry (drug, dose, route, implant, size, step).
- **The nurse phone** shows each suggested entry with Confirm, Edit or Reject, plus one-tap buttons for the anaesthesia, tourniquet and incision clocks.
- **Clocks start the moment they are said or tapped** and move the procedure step forward.
- **Safety alerts** appear on every screen (see below). An alert that needs a reason cannot be dismissed without one, and the reason goes into the record.
- **Camera 1 (surgical field)** measures how much is moving in the field.
- **Camera 2 (instrument tray)** follows every instrument by its ID tag: count in, each pick-up and return, the order of first use, how long each one was away, and whether each one is back in its own place on the tray.

### 3. Tara, the voice assistant

- **Always listening once on.** Say "Tara" and ask. She also wakes to close pronunciations (Tera, Tyra, Dora, Tadah).
- **Instant answers** (about 10 ms) for the common questions: allergies ("allergic to latex?" is answered for latex, never a blanket yes), antibiotic, step, timers, team, blood group, age, weight, implants, the instrument tray and the checklists. Harder questions go to the AI, which may only use the record.
- **Answers are cards**: a headline, a picture that fits (timer, timeline, tray), the full answer and the record lines it came from.
- **Spoken notes.** "Tara, note that the family was informed", "blood loss about 300 ml, put that in the notes", or simply telling her a fact. She saves it with the time and who said it, and it goes into the operation note. Abusive wording is refused.
- **Interruptions.** Saying "Tara" (or tapping the orb) while she thinks or speaks stops her, and she listens to the next question.
- **She raises problems.** An instrument out of place or missing is mentioned once after the next question, and again when someone presses End case.
- **The orb shows her state at a glance:** grey when idle, blue when listening, magenta when thinking, green when speaking.

### 4. Closing

- **Count out**: the tray camera checks that every instrument is back and in its place. A missing instrument is a critical alert (it may be in the patient); one out of place is a warning.
- **Sign Out** on the wall display.
- **End case is blocked** while the count is not resolved. Ending anyway needs a written reason, which is kept in the audit log.

### 5. The operation note

Pressing End case goes straight to the note, and Tara drafts it from the confirmed record (about 20 seconds):

- **Key timings, worked out by code**: case, anaesthesia, tourniquet with pressure, incision to closure, Sign In, Time Out, Sign Out, instrument count in and out.
- **The full timeline**: every confirmed entry and every acknowledged alert with its reason.
- **Notes dictated during the operation**, word for word, with time and name.
- **Fact check**: every time, dose, size, pressure and lot number in the draft must match the record; anything that does not is flagged for the surgeon.
- The surgeon edits in place, approves and signs. Signed notes are locked and can be saved as a PDF.

### 6. Quality and safety

A live report, worked out from the record with no manual audit: WHO checklist compliance per phase, antibiotics given inside their window before the incision, the share of AI entries the team confirmed, safety alerts and override reasons, and per-case timings.

---

## Safety rules

| Rule | What it checks |
|---|---|
| Allergy | The drug or its class against the patient's allergies, including cross-reactivity (penicillin and cephalosporins, NSAIDs as a class). Severe reactions need a reason to proceed. |
| Antibiotic timing | Prophylaxis given within its window before the incision (most within 60 minutes; vancomycin started 60 to 120 minutes before). A reminder before the incision, a critical alert if the incision happens without it. |
| Antibiotic redose | Reminder before a redose is due (cefazolin and cefuroxime every 4 hours, clindamycin every 6). |
| Dose range | Each dose against a typical range and a hard maximum, per kg where that applies. |
| Plan | A drug, route or implant size that differs from the plan. |
| Tourniquet | Alerts at 60 and 90 minutes, critical at 120 minutes. |
| WHO checklist | Sign In, Time Out and Sign Out, each needing every item answered. |
| Instruments | Missing at count out (critical), out of order of use, out of its place on the tray, ending the case with the count unresolved. |

The rules are plain code with unit tests (`npm test`). The drug table uses prototype values and needs pharmacist review before any real use.

---

## How it is built

```
 Browser screens (wall display, nurse phone, desktop)
        │  live updates (server-sent events)
        ▼
 Next.js app ── SQLite database (record, audit log)
        │
        ├── Safety rules (TypeScript, unit-tested)
        ├── AI model for room speech, hard questions and the note draft (run locally, structured output only)
        ├── Speech to text: Whisper (faster-whisper, on the GPU when there is one)
        ├── Voice: neural text-to-speech
        └── Cameras: OpenCV (motion in the field, ID tags on the tray)
```

| Part | Technology |
|---|---|
| App and API | Next.js 16, React 19, TypeScript, Tailwind CSS |
| Data | SQLite (Node's built-in module), every change in an audit log |
| Live sync between screens | Server-sent events |
| Validation | zod at every API boundary |
| Speech to text | faster-whisper (`base.en`), about 0.2 s per sentence on a laptop GPU |
| Voice | edge-tts, with the browser's own voice as a fallback |
| Cameras | OpenCV: background subtraction for the field, ArUco markers for instruments |
| Tara's orb | WebGL shader (a ray-marched 3D shape) |

**What the AI is allowed to do:** turn a spoken sentence into a structured suggestion, answer a question from the record, and draft note sections. It never writes to the record directly, never does date or time arithmetic, and every answer must cite record lines or it is replaced with "Not in the record."

---

## Running it

**You need:** Node.js 22.13 or newer, Python 3.10 or newer, a microphone, and optionally an NVIDIA GPU for faster speech recognition.

```bash
npm install
pip install -r requirements-python.txt
npm run fetch:video      # the surgical-field demo video (22 MB, not in git)
npm run dev              # http://localhost:3000
```

Create `.env.local` with the path to the AI runner:

```
AI_CLI=<path to the AI command-line runner>
```

Without it, or with `AI_MODE=demo`, everything except AI-written entries and notes still works (instant answers, timers, rules, the tray and the fact check are all code).

The speech, voice and camera helpers start by themselves on first use (ports 8767, 8766 and 8765).

| Command | What it does |
|---|---|
| `npm run dev:lan` | Lets a phone on the same network open the nurse page at `http://<laptop IP>:3000/theatre/<case>/nurse` |
| `npm test` | Runs the rule tests |
| Settings → Reset demonstration data | Puts the demo data and the tray back to the start |

Optional settings: `TRAY_SOURCE=0` uses a real webcam for the tray, `STT_DEVICE=cpu` forces speech recognition onto the CPU, `OT_DATA_DIR` moves the database (default `~/.ot-copilot`).

### Demo data

All synthetic. At the demo's start (08:30) three operations are running, each at a different stage, and one is waiting:

| Room | Patient | Operation | State |
|---|---|---|---|
| OR-1 | Imran Shaikh, 52 | Laparoscopic cholecystectomy | Closing |
| OR-2 | Rohan Mehta, 29 (emergency) | Laparoscopic appendicectomy | Halfway |
| OR-3 | Lakshmi Narayanan, 67, penicillin anaphylaxis | Total knee replacement | Bone cuts |
| OR-4 | Suresh Patil, 71, penicillin anaphylaxis | Total knee replacement | Scheduled, ready to start |

---

## Limitations

- Instruments are recognised by their ID tags (like the 2D codes etched on real instruments), not by their shape.
- One tray camera for the whole prototype: it follows the theatre whose wall display is open.
- Logging general room speech uses the AI and takes a few seconds per sentence; timer phrases are instant.
- Instruments are counted; swabs and needles are not yet.
- Patient data is typed in; there is no hospital system (HIMS) connection yet.

# Future Plans

1. **Swab and Needle Tracking:** Introduce a swab and needle counting feature on the nurse's mobile device. It will follow the same End Case safety checks as surgical instruments to ensure all items are accounted for before completing surgery.

2. **Smart Alerts from Tara:** Enable Tara to automatically monitor important surgical events and notify the team about upcoming antibiotic doses, tourniquet time limits, allergy-related medication risks, and incorrect implant sizes.

3. **AI-Based Vital Signs Monitoring:** Integrate an intelligent monitoring system that tracks patient vital signs and identifies unusual changes. For example, it can alert the surgical team if the patient's blood pressure drops after bone cementing.

4. **Automated Post-Surgery Handover:** Generate a complete handover report after End Case. This will include a spoken SBAR report for the recovery team, allergy-aware draft post-operative orders, and a simple family update in Hindi or Marathi.

5. **AI-Based Blood Loss Estimation:** Develop a system that estimates blood loss using swab counts and suction records. It can also remind the team about repeat medication doses when required.

6. **Hospital System Integration:** Connect the platform with hospital management systems using HL7 FHIR standards. This will allow patient information, treatment plans, and signed clinical notes to be shared automatically.

7. **Advanced Surgical Instrument Recognition:** Use AI-based image and shape recognition to identify and track surgical instruments, including those without tags. Cameras installed in operating theatres will support this process.

8. **Multilingual Voice Assistance:** Add voice-based interaction in Indian languages so healthcare professionals can give commands, ask questions, and prepare clinical notes using their preferred language.

9. **Clinical Testing and Data Security:** Develop a pharmacist-verified medication database and test the system with real operating theatre teams. Ensure that all patient information is handled securely and follows India's Digital Personal Data Protection Act (DPDP Act).
10. # umm 