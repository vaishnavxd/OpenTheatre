"use client";

import { useState } from "react";
import { Button, Dialog, Textarea } from "@/components/ui";

/** Asks for a typed reason before an action that a safety rule or a blocked case would normally stop. */
export function OverrideDialog({
  open, title, lines, confirmLabel = "Continue anyway", onConfirm, onCancel,
}: {
  open: boolean;
  title: string;
  lines: string[];
  confirmLabel?: string;
  onConfirm: (reason: string) => void | Promise<void>;
  onCancel: () => void;
}) {
  const [reason, setReason] = useState("");
  const ok = reason.trim().length >= 5;
  return (
    <Dialog
      open={open}
      onClose={() => { setReason(""); onCancel(); }}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={() => { setReason(""); onCancel(); }}>Cancel</Button>
          <Button variant="danger" disabled={!ok} onClick={async () => { await onConfirm(reason.trim()); setReason(""); }}>{confirmLabel}</Button>
        </>
      }
    >
      <div className="space-y-3">
        <ul className="space-y-1 text-sm text-critical">{lines.map((l) => <li key={l}>{l}</li>)}</ul>
        <label className="block text-sm text-ink-2" htmlFor="override-reason">Reason (kept in the record)</label>
        <Textarea id="override-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} placeholder="e.g. Size 5 trial loose in flexion, using size 6" />
      </div>
    </Dialog>
  );
}
