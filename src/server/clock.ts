import "server-only";
import type { ClockState } from "@/types";

// The demo day is fixed (same as the sample data); the clock runs from 08:30 and can be sped up.
export const DEMO_START = new Date("2026-11-22T08:30:00").getTime();

export const freshClock = (): ClockState => ({ anchorReal: Date.now(), anchorDemo: DEMO_START, speed: 1 });
export const demoNowMs = (c: ClockState, real = Date.now()) => c.anchorDemo + (real - c.anchorReal) * c.speed;
