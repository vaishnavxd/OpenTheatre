/** "1:03:08" for a timer that started at startIso (use useDemoNow() for `now`). */
export function elapsed(startIso: string, now: Date, endIso?: string): string {
  const s = Math.max(0, Math.floor(((endIso ? new Date(endIso) : now).getTime() - new Date(startIso).getTime()) / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}
