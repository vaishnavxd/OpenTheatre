"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, ScanLine, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui";
import { elapsed } from "@/lib/use-clock";
import { useAppData, useDemoNow } from "@/lib/store";
import { cn, formatTime } from "@/lib/utils";
import { misplaced as outOfPlace } from "@/server/rules/instruments";

const tag = (id: number) => `I-${String(id).padStart(2, "0")}`;

/**
 * What the tray camera knows for a case: every instrument by ID, on the tray or in use (and for how long),
 * the order they were first used, and the count in before surgery and count out after.
 */
export function InstrumentTray({ caseId, wall = false }: { caseId: string; wall?: boolean }) {
  const { trayFor, trayAction, caseById } = useAppData();
  const now = useDemoNow(1000);
  const [busy, setBusy] = useState(false);
  const tray = trayFor(caseId);
  const c = caseById(caseId);
  const act = async (a: "count_in" | "count_out") => { setBusy(true); await trayAction(caseId, a); setBusy(false); };
  const big = wall ? "text-xl" : "text-sm", small = wall ? "text-base" : "text-xs";

  if (!tray) return (
    <div className="space-y-3">
      <p className={cn("text-ink-2", big)}>Before the first cut, count the instruments in. The tray camera gives each one an ID and watches it until it is counted back out.</p>
      <Button size={wall ? "lg" : "md"} onClick={() => act("count_in")} disabled={busy || c?.status === "completed"}><ScanLine className="h-5 w-5" aria-hidden="true" /> Count instruments in</Button>
    </div>
  );

  const missing = new Set(tray.missing ?? []);
  const moved = new Set(outOfPlace(tray)); // live: on the tray but not where it was at the count in
  const onTray = tray.items.filter((i) => i.onTray).length;
  const done = !!tray.countOutAt;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className={cn("font-semibold tabular-nums", wall ? "text-3xl" : "text-xl")}>{onTray} of {tray.items.length} <span className={cn("font-normal text-ink-3", big)}>on the tray</span></p>
        <p className={cn("text-ink-3", small)}>Counted in {formatTime(tray.countInAt)} by {tray.countInBy}</p>
      </div>

      <ul className={cn("grid gap-2", wall ? "grid-cols-2 md:grid-cols-4" : "grid-cols-2 sm:grid-cols-4")}>
        {[...tray.items].sort((a, b) => a.id - b.id).map((i) => {
          const lost = missing.has(i.id) && !i.onTray; // found again after the count out: on the tray, count out again to clear
          return (
            <li key={i.id} className={cn("rounded-xl border p-2.5", lost ? "border-critical bg-critical/15" : i.onTray ? "border-line bg-inset" : "border-warn bg-warn/10")}>
              <p className={cn("flex items-center justify-between font-mono font-semibold", big)}>
                {tag(i.id)}
                <span className={cn("h-2.5 w-2.5 rounded-full", lost ? "bg-critical" : i.onTray ? "bg-ok" : "bg-warn")} aria-hidden="true" />
              </p>
              <p className={cn("truncate", small)}>{i.name}</p>
              <p className={cn("tabular-nums", small, lost ? "font-semibold text-critical" : moved.has(i.id) ? "text-warn-ink" : i.onTray ? "text-ok-ink" : "text-warn-ink")}>
                {lost ? "Missing" : moved.has(i.id) ? "On tray, out of place" : i.onTray ? "On tray" : `In use ${elapsed(i.since, now)}`}
              </p>
            </li>
          );
        })}
      </ul>

      <p className={cn("flex items-center gap-2 rounded-lg px-3 py-2", big, moved.size ? "bg-warn/15 text-warn-ink" : "bg-ok/10 text-ok-ink")} role="status">
        {moved.size ? <TriangleAlert className="h-5 w-5 shrink-0" aria-hidden="true" /> : <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />}
        {moved.size ? `Arrangement changed: ${[...moved].map((id) => tray.items.find((i) => i.id === id)?.name).join(", ")} not in ${moved.size === 1 ? "its" : "their"} count-in place` : "Arrangement matches the count in"}
      </p>

      <div>
        <p className={cn("mb-1 text-ink-3", small)}>Order of first use</p>
        {tray.order.length === 0 ? <p className={cn("text-ink-3", small)}>Nothing used yet.</p> : (
          <ol className="flex flex-wrap items-center gap-1.5">
            {tray.order.map((o, k) => (
              <li key={o.id} className={cn("flex items-center gap-1.5", small)}>
                {k > 0 && <ArrowRight className="h-3.5 w-3.5 text-ink-3" aria-hidden="true" />}
                <span className="rounded-md border border-line px-2 py-0.5"><span className="font-mono">{tag(o.id)}</span> {o.name} <span className="text-ink-3">{formatTime(o.at)}</span></span>
              </li>
            ))}
          </ol>
        )}
      </div>

      {done ? (
        <p role={missing.size || tray.misplaced?.length ? "alert" : "status"} className={cn("flex items-center gap-2 rounded-lg px-3 py-2 font-semibold", big, missing.size ? "bg-critical text-white" : tray.misplaced?.length ? "bg-warn/25 text-warn-ink" : "bg-ok/15 text-ok-ink")}>
          {missing.size || tray.misplaced?.length ? <TriangleAlert className="h-5 w-5" aria-hidden="true" /> : <CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
          {missing.size ? `Count out ${formatTime(tray.countOutAt!)}: ${[...missing].map(tag).join(", ")} not on the tray${tray.misplaced?.length ? `; ${tray.misplaced.map(tag).join(", ")} out of place` : ""}`
            : tray.misplaced?.length ? `Count out ${formatTime(tray.countOutAt!)}: all present, ${tray.misplaced.map(tag).join(", ")} out of place`
            : `Count out ${formatTime(tray.countOutAt!)}: all ${tray.items.length} present and in place`}
        </p>
      ) : null}
      <Button size={wall ? "lg" : "md"} variant={done && !missing.size ? "secondary" : "primary"} onClick={() => act("count_out")} disabled={busy}>
        <ScanLine className="h-5 w-5" aria-hidden="true" /> {done ? "Count out again" : "Count instruments out"}
      </Button>
    </div>
  );
}
