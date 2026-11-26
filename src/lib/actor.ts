import type { Actor, ActorRole } from "@/types";

// Who is using this screen. Sent with every write so the record shows who did what.
// This is a label for the demo, not real security.
export const ROLE_PRESETS: Record<ActorRole, Actor> = {
  surgeon: { name: "Dr. Meera Iyer", role: "surgeon" },
  anaesthetist: { name: "Dr. Sanjay Rao", role: "anaesthetist" },
  scrub_nurse: { name: "Nurse Priya Nair", role: "scrub_nurse" },
  circulating_nurse: { name: "Nurse Thomas George", role: "circulating_nurse" },
  admin: { name: "Theatre admin", role: "admin" },
};
const KEY = "ot_actor";

export function getActor(): Actor {
  try {
    const v = window.localStorage.getItem(KEY);
    if (v) return JSON.parse(v) as Actor;
  } catch {}
  return ROLE_PRESETS.surgeon;
}
export function setActor(a: Actor) {
  try { window.localStorage.setItem(KEY, JSON.stringify(a)); } catch {}
}
