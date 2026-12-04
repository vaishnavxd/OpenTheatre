import type { Tray, TrayItem } from "@/types";

// The instruments the tray camera knows, by marker number, in the order a knee replacement normally uses them.
export const INSTRUMENTS: Record<number, string> = {
  1: "Scalpel", 2: "Toothed forceps", 3: "Self-retaining retractor", 4: "Oscillating saw",
  5: "Femoral cutting guide", 6: "Tibial cutting guide", 7: "Cement gun", 8: "Needle holder",
};
export const tag = (id: number) => `I-${String(id).padStart(2, "0")}`;
export const label = (id: number) => `${INSTRUMENTS[id] ?? "Instrument"} (${tag(id)})`;
const MISSES_TO_TAKE = 2; // a marker must be gone for 2 looks in a row: one missed frame is not "taken"
const MOVED_PX = 45;      // further than this from its count-in spot: out of place
export type Layout = Record<number, [number, number]>;

/**
 * Before surgery: the whole instrument set is counted in. One the camera can't see on the tray right now is
 * counted as in use, so it is still tracked and must be back on the tray at the count out.
 * `slots` is the standard set-up (each instrument's own place, in order of use): when the camera knows it, that is where
 * each instrument belongs, so a tray already out of order at the count in is caught too. Otherwise, where it was at the count in.
 */
export function countIn(caseId: string, visible: number[], at: string, by: string, layout: Layout = {}, slots: Layout = {}): Tray {
  const ids = [...new Set([...Object.keys(INSTRUMENTS).map(Number), ...visible])].sort((a, b) => a - b);
  const seen = new Set(visible);
  return { caseId, countInAt: at, countInBy: by, order: [], items: ids.map((id) => {
    const i = item(id, at, layout[id]);
    return { ...i, ...(slots[id] ? { home: slots[id] } : {}), ...(seen.has(id) ? {} : { onTray: false }) };
  }) };
}
const item = (id: number, at: string, home?: [number, number]): TrayItem =>
  ({ id, name: INSTRUMENTS[id] ?? "Instrument", onTray: true, since: at, uses: 0, missed: 0, ...(home ? { home, at: home } : {}) });

/** On the tray but away from where it was at the count in. */
export function misplaced(t: Tray): number[] {
  return t.items.filter((i) => i.onTray && i.still !== false && i.home && i.at && Math.hypot(i.at[0] - i.home[0], i.at[1] - i.home[1]) > MOVED_PX).map((i) => i.id);
}

/**
 * One look at the tray during surgery. Returns what was taken and returned, and an out-of-order use:
 * an instrument used for the first time while one planned before it has not been used yet.
 */
export function observe(t: Tray, visible: number[], at: string, layout: Layout = {}, slots: Layout = {}) {
  const seen = new Set(visible);
  const taken: TrayItem[] = [], returned: TrayItem[] = [];
  let outOfOrder: { used: TrayItem; skipped: TrayItem[] } | undefined;
  const items = t.items.map((i) => {
    const now = layout[i.id];
    const home = slots[i.id] ?? i.home; // the standard set-up, when the camera knows it
    if (!now) return { ...i, ...(home ? { home } : {}) };
    const still = !i.at || Math.hypot(now[0] - i.at[0], now[1] - i.at[1]) < 10; // moved since the last look: being carried
    return { ...i, at: now, still, home: home ?? now };
  });
  for (const id of visible) if (!items.some((i) => i.id === id)) items.push(item(id, at, layout[id])); // added during the case: counted too
  const order = [...t.order];
  for (const i of items) {
    if (seen.has(i.id)) {
      if (!i.onTray) { i.onTray = true; i.since = at; returned.push(i); }
      i.missed = 0;
    } else if (i.onTray && ++i.missed >= MISSES_TO_TAKE) {
      i.onTray = false; i.since = at; i.uses += 1; taken.push(i);
      if (i.uses === 1) {
        const skipped = items.filter((o) => o.id < i.id && o.uses === 0 && o.onTray);
        if (skipped.length && !outOfOrder) outOfOrder = { used: i, skipped };
        order.push({ id: i.id, name: i.name, at });
      }
    }
  }
  const log = [...(t.log ?? []), ...taken.map((i) => ({ id: i.id, action: "taken" as const, at })), ...returned.map((i) => ({ id: i.id, action: "returned" as const, at }))].slice(-500);
  return { tray: { ...t, items, order, log }, taken, returned, outOfOrder };
}

/** Each instrument's history from the log: times taken, total minutes away, and each use as [taken, returned?]. */
export function usage(t: Tray, id: number, now: Date) {
  const uses: [string, string | undefined][] = [];
  for (const e of t.log ?? []) if (e.id === id) {
    if (e.action === "taken") uses.push([e.at, undefined]);
    else if (uses.length && !uses[uses.length - 1][1]) uses[uses.length - 1][1] = e.at;
  }
  const ms = uses.reduce((m, [a, b]) => m + ((b ? new Date(b) : now).getTime() - new Date(a).getTime()), 0);
  return { times: uses.length, minutes: Math.round(ms / 60000), seconds: Math.round(ms / 1000), uses };
}

/** After surgery: anything counted in that is not on the tray now is missing (possibly left in the patient). */
export function countOut(t: Tray, visible: number[], at: string, by: string, layout: Layout = {}) {
  const seen = new Set(visible);
  const items = t.items.map((i) => ({ ...i, onTray: seen.has(i.id), still: true, ...(layout[i.id] ? { at: layout[i.id] } : {}) })); // the count out is what the camera sees now
  const missing = t.items.filter((i) => !seen.has(i.id)).map((i) => i.id);
  const out = misplaced({ ...t, items }).filter((id) => seen.has(id));
  return { tray: { ...t, items, countOutAt: at, countOutBy: by, missing, misplaced: out }, missing, misplaced: out };
}
