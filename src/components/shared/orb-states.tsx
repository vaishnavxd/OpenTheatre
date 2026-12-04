"use client";

import { VoiceOrb, type OrbState } from "@/components/shared/voice-orb";

// The four looks of Tara's orb side by side, with a pretend voice level for the two that move with sound.
const fake = () => 0.35 + 0.3 * Math.abs(Math.sin(Date.now() / 160)) * (0.6 + 0.4 * Math.sin(Date.now() / 610));
const STATES: [OrbState, string][] = [["idle", "Idle"], ["listening", "Listening"], ["thinking", "Thinking"], ["speaking", "Speaking"]];

export function OrbStates() {
  return (
    <div className="flex flex-wrap gap-6">
      {STATES.map(([s, label]) => (
        <figure key={s} className="text-center">
          <VoiceOrb state={s} getLevel={s === "listening" || s === "speaking" ? fake : () => 0} size={160} />
          <figcaption className="mt-1 text-sm text-ink-2">{label}</figcaption>
        </figure>
      ))}
    </div>
  );
}
