"use client";

import { useState } from "react";
import { ShieldAlert, TriangleAlert } from "lucide-react";
import { OverrideDialog } from "@/components/shared/override-dialog";
import { Button } from "@/components/ui";
import type { Alert } from "@/types";

/** Open alerts for a case, critical first. "Acknowledge" asks for a reason when the rule needs one. */
export function AlertBanner({
  alerts, onAck, size = "md",
}: {
  alerts: Alert[];
  onAck?: (alert: Alert, reason?: string) => void | Promise<unknown>;
  size?: "md" | "wall";
}) {
  const [asking, setAsking] = useState<Alert | null>(null);
  const open = alerts.filter((a) => a.status === "open" && a.severity !== "info").sort((a, b) => (a.severity === b.severity ? 0 : a.severity === "critical" ? -1 : 1));
  if (!open.length && !asking) return null;
  const wall = size === "wall";
  return (
    <div className="space-y-2" aria-label="Alerts">
      {open.map((a) => {
        const critical = a.severity === "critical";
        const Icon = critical ? ShieldAlert : TriangleAlert;
        return (
          <div key={a.id} role="alert" className={`flex items-start gap-3 rounded-xl border p-4 ${critical ? "border-critical/60 bg-critical/10" : "border-warn/50 bg-warn/10"}`}>
            <Icon className={`mt-0.5 shrink-0 ${wall ? "h-8 w-8" : "h-5 w-5"} ${critical ? "text-critical" : "text-warn"}`} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className={`font-semibold ${wall ? "text-3xl" : "text-[15px]"} ${critical ? "text-[#ff8a80]" : "text-warn-ink"}`}>{a.title}</p>
              <p className={`mt-0.5 text-ink-2 ${wall ? "text-2xl" : "text-sm"}`}>{a.detail}</p>
            </div>
            {onAck && (
              <Button size={wall ? "lg" : "sm"} variant="secondary" onClick={() => (a.needsReason ? setAsking(a) : void onAck(a))}>Acknowledge</Button>
            )}
          </div>
        );
      })}
      <OverrideDialog
        open={!!asking}
        title="Acknowledge alert"
        lines={asking ? [asking.title] : []}
        confirmLabel="Acknowledge"
        onCancel={() => setAsking(null)}
        onConfirm={async (reason) => { const a = asking!; setAsking(null); await onAck?.(a, reason); }}
      />
    </div>
  );
}
