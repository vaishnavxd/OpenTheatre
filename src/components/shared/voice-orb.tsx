"use client";

import { useEffect, useRef } from "react";

export type OrbState = "idle" | "listening" | "thinking" | "speaking";
type RGB = [number, number, number];

// Each state looks clearly different, so the team can tell at a glance from across the room:
//   idle       small, dim slate-blue sphere, almost still, slow breathing
//   listening  bright blue, swells and ripples with the microphone, rings pulse outwards
//   thinking   violet and magenta, twisting fast, a ring arc turning around it
//   speaking   green and teal, big bumps that follow her voice, a soft glow that beats with it
interface Look { a: RGB; b: RGB; c: RGB; scale: number; amp: number; react: number; speed: number; bright: number; rings: number; arc: number; twist: number }
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const LOOK: Record<OrbState, Look> = {
  idle:      { a: hex("#3b4a6b"), b: hex("#6b7fa8"), c: hex("#9aaed6"), scale: 0.78, amp: 0.025, react: 0,    speed: 0.25, bright: 0.6,  rings: 0, arc: 0, twist: 0 },
  listening: { a: hex("#0a5bd6"), b: hex("#0a84ff"), c: hex("#64d2ff"), scale: 0.9,  amp: 0.05,  react: 0.4,  speed: 0.9,  bright: 1.15, rings: 1, arc: 0, twist: 0.2 },
  thinking:  { a: hex("#5e2bd6"), b: hex("#bf5af2"), c: hex("#ff4fa3"), scale: 0.82, amp: 0.13,  react: 0,    speed: 2.2,  bright: 1.0,  rings: 0, arc: 1, twist: 1.6 },
  speaking:  { a: hex("#0b8f5a"), b: hex("#30d158"), c: hex("#5ff2d4"), scale: 0.88, amp: 0.06,  react: 0.55, speed: 1.3,  bright: 1.1,  rings: 0, arc: 0, twist: 0.4 },
};

const FLAT: Record<OrbState, string> = { idle: "#4b5b7d", listening: "#0a84ff", thinking: "#bf5af2", speaking: "#30d158" };
const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
// A sphere bent by 3D noise, ray-marched and lit: diffuse, specular highlight and a coloured rim.
const FRAG = `precision highp float;
uniform vec2 uRes;uniform float uTime,uScale,uAmp,uBright,uSpin,uTwist,uRings,uRingPh,uArc,uArcAng,uDim,uLevel;
uniform vec3 uA,uB,uC;
float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return n3(p)*.72+n3(p*2.03+7.1)*.28;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float map(vec3 p){vec3 q=p;q.xz*=rot(uSpin+q.y*uTwist);q.xy*=rot(uSpin*.6);
 float n=fbm(q*1.45+vec3(0.,uTime*.6,uTime*.3))-.5;return length(p)-uScale-uAmp*n*3.;}
vec3 nor(vec3 p){vec2 e=vec2(.002,0.);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
void main(){
 vec2 uv=(gl_FragCoord.xy*2.-uRes)/uRes.y;
 vec3 ro=vec3(0,0,3.2),rd=normalize(vec3(uv*.5,-1.));
 float t=0.;bool hit=false;
 for(int i=0;i<60;i++){float d=map(ro+rd*t);if(d<.001){hit=true;break;}t+=d*.8;if(t>6.)break;}
 float sr=uScale*.62;float r=length(uv);
 vec3 col=vec3(0.);float a=0.;
 if(hit){vec3 p=ro+rd*t,n=nor(p),l=normalize(vec3(-.5,.75,.6));
  float dif=max(dot(n,l),0.),fres=pow(1.-max(dot(n,-rd),0.),3.),spec=pow(max(dot(reflect(-l,n),-rd),0.),36.);
  float band=.5+.5*sin(dot(n,vec3(2.1,1.3,-1.7))*2.+uTime*.8);
  vec3 base=mix(mix(uA,uB,band),uC,smoothstep(.1,1.,n.y*.5+.5));
  col=(base*(.16+1.05*dif)+fres*uB*.95+spec*.7)*uBright;a=1.;}
 else{
  float halo=exp(-max(r-sr,0.)*7.)*(.28+uLevel*.5)*uBright;col+=uB*halo;a=max(a,halo);
  for(int k=0;k<2;k++){float ph=fract(uRingPh+float(k)*.5);float rr=sr*(1.06+ph*.62);
   float ring=smoothstep(.018,0.,abs(r-rr))*(1.-ph)*uRings;col+=uC*ring;a=max(a,ring);}
  float ang=atan(uv.y,uv.x);float da=mod(ang-uArcAng,6.2831853);
  float arc=smoothstep(.016,0.,abs(r-sr*1.22))*smoothstep(2.4,1.6,da)*smoothstep(0.,.3,da)*uArc;col+=uC*arc;a=max(a,arc);}
 float g=dot(col,vec3(.299,.587,.114));col=mix(col,vec3(g)*.7,uDim);a*=1.-uDim*.45;
 gl_FragColor=vec4(min(col,vec3(a)),a);}`;

/**
 * Tara's orb: a 3D shape drawn on the graphics card, with a different look for each state (see LOOK).
 * `getLevel` returns 0 to 1 and is read every frame: the microphone while listening, her voice while speaking.
 * `dim` greys it out when the microphone is off. Without WebGL it falls back to a flat coloured circle.
 */
export function VoiceOrb({ state, getLevel, size = 220, label, dim = false }: { state: OrbState; getLevel: () => number; size?: number; label?: string; dim?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ state, getLevel, dim });
  useEffect(() => { live.current = { state, getLevel, dim }; });

  useEffect(() => {
    const el = canvas.current!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    el.width = Math.round(size * dpr); el.height = Math.round(size * dpr);
    const gl = el.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: true });
    if (!gl) { el.dataset.fallback = "1"; return; }
    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn("Orb shader:", gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { el.dataset.fallback = "1"; return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n: string) => gl.getUniformLocation(prog, n);
    const u = { res: U("uRes"), time: U("uTime"), scale: U("uScale"), amp: U("uAmp"), bright: U("uBright"), spin: U("uSpin"), twist: U("uTwist"),
      rings: U("uRings"), ringPh: U("uRingPh"), arc: U("uArc"), arcAng: U("uArcAng"), dim: U("uDim"), level: U("uLevel"), a: U("uA"), b: U("uB"), c: U("uC") };
    gl.viewport(0, 0, el.width, el.height);
    gl.uniform2f(u.res, el.width, el.height);

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cur: Look = { ...LOOK.idle, a: [...LOOK.idle.a], b: [...LOOK.idle.b], c: [...LOOK.idle.c] };
    let raf = 0, lv = 0, spin = 0, ringPh = 0, arcAng = 0, dimV = 1, time = 0, last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const { state: st, getLevel: level, dim: off } = live.current;
      const L = LOOK[st];
      const k = Math.min(1, dt * 5); // states blend in about a fifth of a second: different, but never a jump
      for (const key of ["scale", "amp", "react", "speed", "bright", "rings", "arc", "twist"] as const) cur[key] += (L[key] - cur[key]) * k;
      for (const key of ["a", "b", "c"] as const) for (let i = 0; i < 3; i++) cur[key][i] += (L[key][i] - cur[key][i]) * k;
      const target = st === "listening" || st === "speaking" ? Math.min(1, level()) : 0;
      lv += (target - lv) * Math.min(1, dt * (target > lv ? 16 : 6)); // quick attack, slow release, like a VU meter
      dimV += ((off ? 1 : 0) - dimV) * k;
      const motion = reduce ? 0 : 1;
      time += dt * cur.speed * motion;
      spin += dt * (0.15 + cur.twist * 0.6) * motion;
      ringPh += dt * (0.45 + lv * 1.6) * motion;
      arcAng -= dt * 3.2 * motion;
      const breathe = st === "idle" ? 0.015 * Math.sin(now / 900) : 0;
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.scale, cur.scale + breathe + lv * cur.react * 0.18);
      gl.uniform1f(u.amp, (cur.amp + lv * cur.react * 0.25) * motion);
      gl.uniform1f(u.bright, cur.bright * (1 + lv * 0.25));
      gl.uniform1f(u.spin, spin); gl.uniform1f(u.twist, cur.twist);
      gl.uniform1f(u.rings, cur.rings * (0.35 + lv)); gl.uniform1f(u.ringPh, ringPh);
      gl.uniform1f(u.arc, cur.arc); gl.uniform1f(u.arcAng, arcAng);
      gl.uniform1f(u.dim, dimV); gl.uniform1f(u.level, lv);
      gl.uniform3fv(u.a, cur.a); gl.uniform3fv(u.b, cur.b); gl.uniform3fv(u.c, cur.c);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf); // the canvas keeps its context: React may run this effect again on the same canvas
  }, [size]);

  // no WebGL: a flat circle in the state's colour
  useEffect(() => {
    const el = canvas.current;
    if (el?.dataset.fallback) el.style.background = `radial-gradient(circle, ${FLAT[state]} 0 30%, transparent 31%)`;
  }, [state]);

  return (
    <canvas ref={canvas} role="img" aria-label={label ?? `Tara is ${state === "idle" ? "waiting" : state}`} data-state={state}
      style={{ width: size, height: size, borderRadius: "50%" }} />
  );
}
