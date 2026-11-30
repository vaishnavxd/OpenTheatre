"use client";

import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";

interface Stats { activity: number; regions: number; frame: number; frames: number; history: number[]; width: number; height: number }

/**
 * One of the two theatre cameras, analysed by OpenCV.
 * field: the surgical field, with motion regions and the activity level.
 * tray: the instrument tray (simulation), with each instrument's ID read from its marker.
 */
export function CameraPanel({ large = false, cam = "field" }: { large?: boolean; cam?: "field" | "tray" }) {
  const q = cam === "tray" ? "?cam=tray" : "";
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try { const s = await api<Stats>(`/api/camera/stats${q}`); if (alive) { setStats(s); setError(""); } }
      catch (e) { if (alive) setError(e instanceof ApiError ? e.message : "Camera unavailable"); }
    };
    void tick();
    const id = setInterval(tick, 1000);
    return () => { alive = false; clearInterval(id); };
  }, [q]);

  const h = stats?.history ?? [];
  const path = h.map((v, i) => `${(i / Math.max(h.length - 1, 1)) * 100},${30 - Math.min(v, 40) / 40 * 28}`).join(" ");
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-line bg-black">
        {stats ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/camera/stream${q}`} alt={cam === "tray" ? "Instrument tray camera, each instrument boxed with its ID" : "Surgical field camera with OpenCV motion analysis"} className={`block w-full object-contain ${cam === "tray" ? "aspect-video" : "aspect-[5/4]"}`} />
        ) : (
          <div className="flex aspect-[8/5] items-center justify-center p-6 text-center text-sm text-ink-2" role={error ? "alert" : "status"}>{error || "Starting the camera analysis…"}</div>
        )}
      </div>
      {stats && cam === "field" && (
        <div className={`grid gap-3 ${large ? "grid-cols-3" : "grid-cols-3"}`}>
          <div><p className="text-xs text-ink-3">Activity in view</p><p className={`font-mono font-semibold tabular-nums ${large ? "text-3xl" : "text-xl"}`} aria-label="Activity">{stats.activity.toFixed(1)}%</p></div>
          <div><p className="text-xs text-ink-3">Moving regions</p><p className={`font-mono font-semibold tabular-nums ${large ? "text-3xl" : "text-xl"}`}>{stats.regions}</p></div>
          <div><p className="text-xs text-ink-3">Frame</p><p className={`font-mono tabular-nums text-ink-2 ${large ? "text-xl" : "text-sm"}`}>{stats.frame} / {stats.frames}</p></div>
          <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="col-span-3 h-10 w-full" aria-hidden="true"><polyline points={path} fill="none" stroke="var(--color-accent)" strokeWidth="1.2" vectorEffect="non-scaling-stroke" /></svg>
        </div>
      )}
      {cam === "field" ? (
        <p className="text-xs leading-relaxed text-ink-3">
          OpenCV finds what is moving in the surgical field and how much.
          Video: “Coronary artery bypass surgery” by MrArifnajafov, CC BY 3.0, Wikimedia Commons.
        </p>
      ) : (
        <p className="text-xs leading-relaxed text-ink-3">
          Each instrument carries an ID tag, like the 2D code etched on real instruments. OpenCV reads the tag to follow the instrument on and off the tray.
        </p>
      )}
    </div>
  );
}
