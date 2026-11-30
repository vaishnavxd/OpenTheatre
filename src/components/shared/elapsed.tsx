"use client";

import { useDemoNow } from "@/lib/store";
import { elapsed } from "@/lib/use-clock";

/** A running clock, "0:12:05". Redraws 4 times a second, so a new timer shows 0:00:01 one second after it starts, not up to 2 later. */
export function Elapsed({ start, end }: { start: string; end?: string }) {
  const now = useDemoNow(250);
  return <>{elapsed(start, now, end)}</>;
}
