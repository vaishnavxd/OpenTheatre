"use client";

import { useEffect, useRef } from "react";

export type OrbState = "idle" | "listening" | "thinking" | "speaking";
type RGB = [number, number, number];

// Each state has its own colours; the orb blends between them so changes feel fluid, not switched.
const PALETTE: Record<OrbState, RGB[]> = {
  idle: [[64, 120, 255], [90, 200, 250], [120, 110, 255], [48, 209, 200]],
  listening: [[10, 132, 255], [100, 210, 255], [48, 209, 200], [94, 92, 230]],
  thinking: [[191, 90, 242], [255, 69, 160], [94, 92, 230], [255, 120, 80]],
  speaking: [[10, 132, 255], [191, 90, 242], [255, 69, 120], [48, 209, 200]],
};
const BLOBS = [
  { speed: 1.0, phase: 0.0, scale: 1.0 },
  { speed: 1.35, phase: 2.1, scale: 0.92 },
  { speed: 0.8, phase: 4.2, scale: 0.86 },
  { speed: 1.65, phase: 1.1, scale: 0.78 },
];
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/**
 * A soft, glowing orb that moves with the voice. Idle: slow breathing. Listening: follows the microphone, with ripples.
 * Thinking: a swirl of warm colours and a turning ring. Speaking: pulses with the assistant's voice.
 * `getLevel` returns 0 to 1 and is read every frame. `dim` greys it out when the microphone is off.
 */
export function VoiceOrb({ state, getLevel, size = 220, label, dim = false }: { state: OrbState; getLevel: () => number; size?: number; label?: string; dim?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ state, getLevel, dim });
  useEffect(() => { live.current = { state, getLevel, dim }; });

  useEffect(() => {
    const el = canvas.current!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    el.width = size * dpr; el.height = size * dpr;
    const g = el.getContext("2d")!;
    g.scale(dpr, dpr);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const C = size / 2, R = size * 0.27;
    const cols: RGB[] = PALETTE.idle.map((c) => [...c] as RGB);
    const ripples: { r: number; a: number }[] = [];
    let raf = 0, lv = 0, spin = 0, fade = 1, lastRipple = 0, last = performance.now();

    const blobPath = (b: (typeof BLOBS)[number], i: number, t: number, amp: number) => {
      const N = 48, pts: [number, number][] = [];
      for (let j = 0; j < N; j++) {
        const th = (j / N) * Math.PI * 2;
        const w = reduce ? 0 : Math.sin(2 * th + t * b.speed * 1.7 + b.phase) * 0.5 + Math.sin(3 * th - t * b.speed * 1.2 + b.phase * 1.7) * 0.32 + Math.sin(5 * th + t * b.speed * 2.3) * 0.18;
        const r = R * b.scale * (1 + amp * w);
        const a = th + spin * (i % 2 ? -1 : 1) * (0.6 + i * 0.2);
        pts.push([C + Math.cos(a) * r, C + Math.sin(a) * r]);
      }
      // smooth closed curve through the midpoints, so the edge never looks faceted
      g.beginPath();
      const mid = (p: [number, number], q: [number, number]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] as const;
      const m0 = mid(pts[N - 1], pts[0]);
      g.moveTo(m0[0], m0[1]);
      for (let j = 0; j < N; j++) { const p = pts[j], m = mid(p, pts[(j + 1) % N]); g.quadraticCurveTo(p[0], p[1], m[0], m[1]); }
      g.closePath();
    };

    const draw = (now: number) => {
      const t = now / 1000, dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const { state: st, getLevel: level, dim: off } = live.current;
      const target = st === "thinking" ? 0.28 + 0.1 * Math.sin(t * 3.2) : st === "idle" ? 0.05 + 0.035 * Math.sin(t * 1.2) : Math.max(level(), 0.06);
      lv += (target - lv) * Math.min(1, dt * (target > lv ? 14 : 6)); // quick attack, slow release, like a VU meter
      spin += dt * (st === "thinking" ? 1.8 : 0.22);
      fade += ((off ? 0.35 : 1) - fade) * Math.min(1, dt * 5);
      const k = Math.min(1, dt * 3);
      PALETTE[st].forEach((c, i) => { for (let n = 0; n < 3; n++) cols[i][n] = mix(cols[i][n], c[n], k); });
      const amp = 0.05 + lv * 0.42;

      g.clearRect(0, 0, size, size);
      g.globalAlpha = fade;

      // outer glow
      const [gr, gg, gb] = cols[0];
      const glow = g.createRadialGradient(C, C, R * 0.6, C, C, R * (1.75 + lv * 0.5));
      glow.addColorStop(0, `rgba(${gr | 0},${gg | 0},${gb | 0},${0.32 + lv * 0.3})`);
      glow.addColorStop(1, `rgba(${gr | 0},${gg | 0},${gb | 0},0)`);
      g.fillStyle = glow;
      g.fillRect(0, 0, size, size);

      // ripples while someone is talking
      if (!reduce && (st === "listening" || st === "speaking") && lv > 0.28 && now - lastRipple > 380) { ripples.push({ r: R * 1.02, a: 0.5 }); lastRipple = now; }
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += dt * R * 1.1; rp.a -= dt * 0.7;
        if (rp.a <= 0) { ripples.splice(i, 1); continue; }
        g.beginPath(); g.arc(C, C, rp.r, 0, Math.PI * 2);
        g.strokeStyle = `rgba(${cols[1][0] | 0},${cols[1][1] | 0},${cols[1][2] | 0},${rp.a})`; g.lineWidth = 2; g.stroke();
      }

      // the colour blobs, blended and softly blurred
      g.save();
      g.globalCompositeOperation = "lighter";
      g.filter = `blur(${Math.max(2, size * 0.018)}px)`;
      BLOBS.forEach((b, i) => {
        blobPath(b, i, t, amp);
        const [r, gg2, bl] = cols[i];
        const grad = g.createRadialGradient(C, C, R * 0.1, C, C, R * (1.15 + amp));
        grad.addColorStop(0, `rgba(${r | 0},${gg2 | 0},${bl | 0},0.62)`);
        grad.addColorStop(1, `rgba(${r | 0},${gg2 | 0},${bl | 0},0.1)`);
        g.fillStyle = grad; g.fill();
      });
      g.restore();

      // glassy highlight and rim
      const hl = g.createRadialGradient(C - R * 0.3, C - R * 0.38, 0, C - R * 0.3, C - R * 0.38, R * 0.9);
      hl.addColorStop(0, `rgba(255,255,255,${0.22 + lv * 0.2})`);
      hl.addColorStop(1, "rgba(255,255,255,0)");
      g.beginPath(); g.arc(C, C, R * (0.98 + lv * 0.08), 0, Math.PI * 2);
      g.fillStyle = hl; g.fill();
      g.strokeStyle = "rgba(255,255,255,0.08)"; g.lineWidth = 1; g.stroke();

      // thinking: a turning arc
      if (st === "thinking") {
        g.beginPath(); g.arc(C, C, R * 1.28, spin * 1.4, spin * 1.4 + Math.PI * 0.7);
        g.strokeStyle = `rgba(${cols[1][0] | 0},${cols[1][1] | 0},${cols[1][2] | 0},0.75)`; g.lineWidth = 3; g.lineCap = "round"; g.stroke();
      }
      g.globalAlpha = 1;
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [size]);

  return <canvas ref={canvas} role="img" aria-label={label ?? `Tara is ${state === "idle" ? "waiting" : state}`} style={{ width: size, height: size }} data-state={state} />;
}
