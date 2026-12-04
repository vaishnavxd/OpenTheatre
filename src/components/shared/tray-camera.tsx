"use client";

import { useEffect, useRef, useState } from "react";
import { Hand, Pause, Play, RotateCcw, Undo2 } from "lucide-react";
import { Button } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { elapsed } from "@/lib/use-clock";
import { useAppData, useDemoNow } from "@/lib/store";
import { cn } from "@/lib/utils";

type Body = { action: string; id?: number; x?: number; y?: number };
type Pos = { state: "tray" | "held" | "away"; x: number; y: number };
interface TrayStats { visible: number[]; paused?: boolean; positions?: Record<string, Pos>; size?: [number, number]; sprite?: [number, number]; names?: Record<string, string> }
const tag = (id: number) => `I-${String(id).padStart(2, "0")}`;
const TAG_Y = 150; // where the ID tag sits on an instrument, from its top (same as tray_scene.py)

/**
 * Camera 2, the instrument tray, with hands-on control for showing it live: pause the animation, then drag
 * instruments around the tray with the mouse, or drop them outside the picture into "In use" (off the tray).
 * Drag a card from "In use" back onto the picture to return it. Tracking only ever uses what the camera sees.
 */
export function TrayCamera({ caseId, wall = false }: { caseId: string; wall?: boolean }) {
  const { trayFor } = useAppData();
  const now = useDemoNow(1000);
  const [stats, setStats] = useState<TrayStats | null>(null);
  const [error, setError] = useState("");
  const [overZone, setOverZone] = useState(false);
  const [ghost, setGhost] = useState<{ id: number; x: number; y: number } | null>(null);
  const [held, setHeld] = useState<{ id: number; x: number; y: number } | null>(null); // instant outline while dragging (the video lags a little)
  const [streamKey, setStreamKey] = useState(0); // bumping it reconnects the video
  const lastFrame = useRef(0);
  const img = useRef<HTMLImageElement>(null);
  const zone = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; offX: number; offY: number; x: number; y: number } | null>(null);
  const cardDrag = useRef<number | null>(null); // the card being dragged back (a ref: the drop must not wait for a re-render)

  // the one tray camera follows the theatre whose display is showing it (renewed while the display is open)
  useEffect(() => {
    const watch = () => void api(`/api/cases/${caseId}/tray`, { body: { action: "watch" } }).catch(() => {});
    watch();
    const id = setInterval(watch, 60_000);
    return () => clearInterval(id);
  }, [caseId]);

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const s = await api<TrayStats & { frame?: number }>("/api/camera/stats?cam=tray");
        if (alive && (s.frame ?? 0) < lastFrame.current) setStreamKey((k) => k + 1); // the camera restarted: reconnect the video
        lastFrame.current = s.frame ?? 0;
        if (alive && !drag.current) { setStats(s); setError(""); }
      }
      catch (e) { if (alive) setError(e instanceof ApiError ? e.message : "Camera unavailable"); }
    };
    void tick();
    const id = setInterval(tick, 500);
    return () => { alive = false; clearInterval(id); };
  }, []);

  // one request at a time, in order, and only the newest waiting one: a late "hold" can never land after the drop
  const inFlight = useRef(false);
  const queued = useRef<Body | null>(null);
  const control = async (body: Body) => {
    queued.current = body;
    if (inFlight.current) return;
    inFlight.current = true;
    while (queued.current) {
      const b = queued.current;
      queued.current = null;
      try {
        const r = await api<{ paused: boolean; positions: Record<string, Pos> }>("/api/camera/tray", { body: b });
        if (!drag.current) setStats((s) => (s ? { ...s, paused: r.paused, positions: r.positions } : s));
      } catch (e) { setError(e instanceof ApiError ? e.message : "The camera did not respond"); }
    }
    inFlight.current = false;
  };

  const [W, H] = stats?.size ?? [960, 540];
  const [SW, SH] = stats?.sprite ?? [84, 340];
  const paused = !!stats?.paused;
  const inside = (cx: number, cy: number, el: Element | null) => { const r = el?.getBoundingClientRect(); return !!r && cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom; };
  const toFrame = (cx: number, cy: number) => { const r = img.current!.getBoundingClientRect(); return { x: ((cx - r.left) / r.width) * W, y: ((cy - r.top) / r.height) * H }; };

  // ----- dragging an instrument on the picture -----
  function down(e: React.PointerEvent) {
    if (!paused || !stats?.positions) return;
    const f = toFrame(e.clientX, e.clientY);
    const hits = Object.entries(stats.positions)
      .filter(([, p]) => p.state !== "away" && f.x >= p.x + 6 && f.x <= p.x + SW - 6 && f.y >= p.y + 6 && f.y <= p.y + SH - 6)
      .map(([id, p]) => ({ id: Number(id), p, d: Math.abs(f.x - (p.x + SW / 2)) }))
      .sort((a, b) => a.d - b.d);
    if (!hits.length) return;
    const { id, p } = hits[0];
    (e.target as Element).setPointerCapture(e.pointerId);
    drag.current = { id, offX: f.x - p.x, offY: f.y - p.y, x: p.x, y: p.y };
    setHeld({ id, x: p.x, y: p.y });
    void control({ action: "hold", id, x: p.x, y: p.y });
  }
  function move(e: React.PointerEvent) {
    const d = drag.current;
    if (!d) return;
    const f = toFrame(e.clientX, e.clientY);
    d.x = f.x - d.offX; d.y = f.y - d.offY;
    const outside = !inside(e.clientX, e.clientY, img.current);
    setOverZone(outside);
    setHeld(outside ? null : { id: d.id, x: d.x, y: d.y });
    setGhost(outside ? { id: d.id, x: e.clientX, y: e.clientY } : null);
    void control({ action: "hold", id: d.id, x: d.x, y: d.y }); // sent as fast as the camera answers; moves in between are merged
  }
  function up(e: React.PointerEvent) {
    const d = drag.current;
    if (!d) return;
    drag.current = null; setOverZone(false); setHeld(null); setGhost(null);
    void control(inside(e.clientX, e.clientY, img.current) ? { action: "place", id: d.id, x: d.x, y: d.y } : { action: "away", id: d.id });
  }

  // ----- dragging a card from "In use" back onto the picture -----
  function cardDown(e: React.PointerEvent, id: number) {
    if (!paused) return;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    cardDrag.current = id;
    setGhost({ id, x: e.clientX, y: e.clientY });
  }
  function cardUp(e: React.PointerEvent) {
    const id = cardDrag.current;
    cardDrag.current = null;
    setGhost(null);
    if (id === null || !inside(e.clientX, e.clientY, img.current)) return;
    const f = toFrame(e.clientX, e.clientY);
    void control({ action: "place", id, x: f.x - SW / 2, y: f.y - TAG_Y }); // drop it with its tag under the pointer
  }

  // what is out of the picture: confirmed by tracking, or just taken out by hand and not yet confirmed
  const tray = trayFor(caseId);
  const tracked = new Map((tray?.items ?? []).filter((i) => !i.onTray).map((i) => [i.id, i]));
  const sceneAway = paused ? Object.entries(stats?.positions ?? {}).filter(([, p]) => p.state === "away").map(([id]) => Number(id)) : [];
  const out = [...new Set([...tracked.keys(), ...sceneAway])].sort((a, b) => a - b);
  const nameOf = (id: number) => tray?.items.find((i) => i.id === id)?.name ?? stats?.names?.[id] ?? "Instrument";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <Button size={wall ? "lg" : "md"} variant={paused ? "primary" : "secondary"} onClick={() => control({ action: paused ? "resume" : "pause" })} disabled={!stats}>
          {paused ? <><Play className="h-5 w-5" aria-hidden="true" /> Resume animation</> : <><Pause className="h-5 w-5" aria-hidden="true" /> Pause animation</>}
        </Button>
        <Button size={wall ? "lg" : "md"} variant="secondary" onClick={() => control({ action: "reset" })} disabled={!stats}>
          <RotateCcw className="h-5 w-5" aria-hidden="true" /> Reset tray
        </Button>
        <p className={cn("text-ink-2", wall ? "text-lg" : "text-sm")} role="status">
          {paused ? <><Hand className="mr-1 inline h-4 w-4" aria-hidden="true" />Drag an instrument to move it. Drop it outside the picture when it goes into use.</> : "Instruments are picked up and put back automatically."}
        </p>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row">
        <div className="relative min-w-0 flex-1 overflow-hidden rounded-xl border border-line bg-black">
          {stats ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img ref={img} src={`/api/camera/stream?cam=tray&k=${streamKey}`} onError={() => setTimeout(() => setStreamKey((k) => k + 1), 1000)} alt="Instrument tray camera, each instrument boxed with its ID and name" draggable={false} className="block aspect-video w-full select-none object-contain" />
          ) : (
            <div className="flex aspect-video items-center justify-center p-6 text-center text-sm text-ink-2" role={error ? "alert" : "status"}>{error || "Starting the tray camera…"}</div>
          )}
          {held && (
            <div className="pointer-events-none absolute rounded-xl border-2 border-dashed border-warn bg-warn/10" aria-hidden="true"
              style={{ left: `${(held.x / W) * 100}%`, top: `${(held.y / H) * 100}%`, width: `${(SW / W) * 100}%`, height: `${(SH / H) * 100}%` }}>
              <span className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-black/80 px-2 py-0.5 font-mono text-xs text-warn-ink">{tag(held.id)} {nameOf(held.id)}</span>
            </div>
          )}
          {paused && (
            <div className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
              role="application" aria-label="Instrument tray: drag instruments to move them" />
          )}
        </div>

        <div ref={zone} aria-label="In use, off the tray"
          className={cn("flex flex-col rounded-xl border-2 border-dashed p-3 transition-colors lg:w-64", overZone ? "border-warn bg-warn/15" : "border-line bg-inset")}>
          <p className={cn("font-semibold", wall ? "text-xl" : "text-base")}>In use, off the tray</p>
          <p className={cn("mb-2 text-ink-3", wall ? "text-sm" : "text-xs")}>{paused ? "Drop instruments here. Drag one back onto the tray to return it." : "Instruments the camera no longer sees on the tray."}</p>
          {out.length === 0 && <p className={cn("my-auto py-6 text-center text-ink-3", wall ? "text-base" : "text-sm")}>{overZone ? "Release to take it into use" : "Everything is on the tray"}</p>}
          <ul className="space-y-2">
            {out.map((id) => {
              const t = tracked.get(id);
              return (
                <li key={id} onPointerDown={(e) => cardDown(e, id)} onPointerMove={(e) => cardDrag.current !== null && setGhost({ id: cardDrag.current, x: e.clientX, y: e.clientY })} onPointerUp={cardUp} onPointerCancel={cardUp}
                  className={cn("flex touch-none items-center gap-2 rounded-lg border border-warn bg-warn/10 p-2", paused && "cursor-grab active:cursor-grabbing")}>
                  <div className="min-w-0 flex-1">
                    <p className={cn("font-mono font-semibold", wall ? "text-lg" : "text-sm")}>{tag(id)}</p>
                    <p className={cn("truncate", wall ? "text-base" : "text-xs")}>{nameOf(id)}</p>
                    <p className={cn("tabular-nums text-warn-ink", wall ? "text-sm" : "text-xs")}>{t ? `In use ${elapsed(t.since, now)}` : "Camera checking…"}</p>
                  </div>
                  {paused && (
                    <Button size="sm" variant="ghost" aria-label={`Return ${tag(id)} to the tray`} onPointerDown={(e) => e.stopPropagation()} onClick={() => control({ action: "back", id })}>
                      <Undo2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      {ghost && (
        <div className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-lg border border-warn bg-surface px-3 py-2 font-mono text-sm shadow-lg" style={{ left: ghost.x, top: ghost.y }}>
          {tag(ghost.id)} {nameOf(ghost.id)}
        </div>
      )}
      {error && stats && <p role="alert" className="text-sm text-critical">{error}</p>}
      <p className="text-xs leading-relaxed text-ink-3">Each instrument carries an ID tag, like the 2D code etched on real instruments. OpenCV reads the tag to follow the instrument on and off the tray.</p>
    </div>
  );
}
