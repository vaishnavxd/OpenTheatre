"use client";

import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";

interface Stats { activity: number; regions: number; frame: number; frames: number; history: number[]; width: number; height: number }

/** The OpenCV camera feed: video with motion regions drawn on it, plus the activity level. Demo video, not a live camera. */
export function CameraPanel({ large = false }: { large?: boolean }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try { const s = await api<Stats>("/api/camera/stats"); if (alive) { setStats(s); setError(""); } }
      catch (e) { if (alive) setError(e instanceof ApiError ? e.message : "Camera unavailable"); }
    };
    void tick();
    const id = setInterval(tick, 1000);
    return () => { alive = false; clearInterval(id); };
  }, []);

  const h = stats?.history ?? [];
  const path = h.map((v, i) => `${(i / Math.max(h.length - 1, 1)) * 100},${30 - Math.min(v, 40) / 40 * 28}`).join(" ");
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-line bg-black">
        {stats ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/api/camera/stream" alt="Camera feed with OpenCV motion analysis" className="block aspect-[5/4] w-full object-contain" />
        ) : (
          <div className="flex aspect-[5/4] items-center justify-center p-6 text-center text-sm text-ink-2" role={error ? "alert" : "status"}>{error || "Starting the camera analysis…"}</div>
        )}
      </div>
      {stats && (
        <div className={`grid gap-3 ${large ? "grid-cols-3" : "grid-cols-3"}`}>
          <div><p className="text-xs text-ink-3">Activity in view</p><p className={`font-mono font-semibold tabular-nums ${large ? "text-3xl" : "text-xl"}`} aria-label="Activity">{stats.activity.toFixed(1)}%</p></div>
          <div><p className="text-xs text-ink-3">Moving regions</p><p className={`font-mono font-semibold tabular-nums ${large ? "text-3xl" : "text-xl"}`}>{stats.regions}</p></div>
          <div><p className="text-xs text-ink-3">Frame</p><p className={`font-mono tabular-nums text-ink-2 ${large ? "text-xl" : "text-sm"}`}>{stats.frame} / {stats.frames}</p></div>
          <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="col-span-3 h-10 w-full" aria-hidden="true"><polyline points={path} fill="none" stroke="var(--color-accent)" strokeWidth="1.2" vectorEffect="non-scaling-stroke" /></svg>
        </div>
      )}
      <p className="text-xs leading-relaxed text-ink-3">
        Demo video, not a live camera. OpenCV finds what is moving and how much; it does not identify instruments or steps.
        Video: “Coronary artery bypass surgery” by MrArifnajafov, CC BY 3.0, Wikimedia Commons.
      </p>
    </div>
  );
}
