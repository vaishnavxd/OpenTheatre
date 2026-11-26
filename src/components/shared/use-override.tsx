"use client";

import { useState, type ReactNode } from "react";
import { OverrideDialog } from "@/components/shared/override-dialog";
import { ApiError } from "@/lib/api";
import type { Alert } from "@/types";

function linesFrom(details: unknown): string[] {
  const d = (details ?? {}) as { reasons?: string[]; alerts?: Alert[]; flags?: { text: string; problem: string }[] };
  return d.reasons ?? d.alerts?.map((a) => a.title) ?? d.flags?.map((f) => `${f.text}: ${f.problem}`) ?? ["A safety rule needs a reason."];
}

/**
 * guard(run, title): calls run(). If the server answers "rule_blocked", opens a dialog asking for a reason
 * and calls run(reason). Render `dialog` once in the page.
 */
export function useOverride(): {
  guard: <T>(run: (reason?: string) => Promise<T>, title: string, confirmLabel?: string) => Promise<T | undefined>;
  dialog: ReactNode;
} {
  const [pending, setPending] = useState<{ title: string; lines: string[]; confirmLabel?: string; run: (reason: string) => Promise<unknown> } | null>(null);

  async function guard<T>(run: (reason?: string) => Promise<T>, title: string, confirmLabel?: string): Promise<T | undefined> {
    try {
      return await run();
    } catch (e) {
      if (e instanceof ApiError && e.code === "rule_blocked") {
        setPending({ title, lines: linesFrom(e.details), confirmLabel, run: (r) => run(r) });
        return undefined;
      }
      throw e;
    }
  }

  const dialog = (
    <OverrideDialog
      open={!!pending}
      title={pending?.title ?? ""}
      lines={pending?.lines ?? []}
      confirmLabel={pending?.confirmLabel}
      onCancel={() => setPending(null)}
      onConfirm={async (reason) => { const p = pending; setPending(null); await p?.run(reason); }}
    />
  );
  return { guard, dialog };
}
