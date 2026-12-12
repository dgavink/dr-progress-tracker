import { useEffect, useRef } from 'react';

/**
 * A holographic 3D eyeball drawn on a canvas: a wireframe globe with the retinal vessel tree mapped onto its
 * curved surface, blood pulses running along the vessels, the optic disc, a targeting reticle on the fovea, and a
 * scan plane that sweeps through the eye and flags DR lesions (MA = microaneurysm, HE = haemorrhage,
 * EX = exudate) as it passes. Decorative only.
 */

type V3 = [number, number, number];
type UV = [number, number];
interface Vessel { pts: V3[]; w: number; main: boolean }

const CREAM = '233, 220, 188';
const RED = '236, 112, 98';
const CAP = 1.2; // angle (radians) from the front pole to the edge of the fundus
const F = 3.4; // camera distance in sphere radii (perspective strength)

/** Map a fundus-photo point (unit disc) onto the front of the unit sphere (+z faces the viewer). */
function toSphere([u, v]: UV): V3 {
  const r = Math.min(1, Math.hypot(u, v));
  const phi = r * CAP;
  const d = Math.atan2(v, u);
  return [Math.sin(phi) * Math.cos(d), Math.sin(phi) * Math.sin(d), Math.cos(phi)];
}

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const DISC: UV = [0.42, 0.04];
const FOVEA: UV = [-0.12, -0.02];

function ring(center: UV, radius: number, n = 40): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return toSphere([center[0] + Math.cos(a) * radius, center[1] + Math.sin(a) * radius]);
  });
}

function buildVessels(): Vessel[] {
  const r = rng(11);
  const out: Vessel[] = [];
  const grow = (x: number, y: number, a: number, steps: number, w: number, curve: number, depth: number) => {
    const pts: V3[] = [toSphere([x, y])];
    for (let i = 0; i < steps; i++) {
      a += curve + (r() - 0.5) * 0.22;
      x += Math.cos(a) * 0.035;
      y += Math.sin(a) * 0.035;
      if (Math.hypot(x, y) > 0.97) break;
      pts.push(toSphere([x, y]));
      if (depth < 2 && i > 2 && r() < 0.16) {
        grow(x, y, a + (r() < 0.5 ? -1 : 1) * (0.55 + r() * 0.4), Math.round(steps * 0.45), w * 0.6, curve * 0.4, depth + 1);
      }
    }
    if (pts.length > 1) out.push({ pts, w, main: depth === 0 });
  };
  // The two temporal arcades bend round the macula; shorter nasal branches leave the other side of the disc.
  grow(DISC[0], DISC[1] + 0.05, 2.0, 26, 2.2, 0.05, 0);
  grow(DISC[0], DISC[1] - 0.05, -2.0, 26, 2.2, -0.05, 0);
  grow(DISC[0] + 0.04, DISC[1] + 0.05, 0.9, 14, 1.6, -0.02, 0);
  grow(DISC[0] + 0.04, DISC[1] - 0.05, -0.9, 14, 1.6, 0.02, 0);
  grow(DISC[0] - 0.05, DISC[1] + 0.02, 2.8, 10, 1.1, 0.03, 1);
  grow(DISC[0] - 0.05, DISC[1] - 0.02, -2.8, 10, 1.1, -0.03, 1);
  return out;
}

const VESSELS = buildVessels();
const LESIONS: { p: V3; label: string }[] = (
  [[[-0.34, 0.3], 'MA'], [[-0.02, -0.36], 'HE'], [[0.1, 0.44], 'EX'], [[-0.5, -0.2], 'MA'], [[0.22, -0.52], 'HE'], [[0.0, 0.2], 'EX']] as [UV, string][]
).map(([uv, label]) => ({ p: toSphere(uv), label }));
const DISC_RIM = ring(DISC, 0.085);
const DISC_CUP = ring(DISC, 0.04);
const FOVEA_RING = ring(FOVEA, 0.13, 48);
const FOVEA_TICKS: [V3, V3][] = [0, 1, 2, 3].map((i) => {
  const a = (i * Math.PI) / 2;
  const at = (rad: number) => toSphere([FOVEA[0] + Math.cos(a) * rad, FOVEA[1] + Math.sin(a) * rad]);
  return [at(0.09), at(0.18)];
});

function globe(stepDeg: number): V3[][] {
  const lines: V3[][] = [];
  const rad = Math.PI / 180;
  for (let lat = -90 + stepDeg; lat < 90; lat += stepDeg) {
    const y = Math.sin(lat * rad), rr = Math.cos(lat * rad);
    lines.push(Array.from({ length: 49 }, (_, i) => [rr * Math.cos((i / 48) * Math.PI * 2), y, rr * Math.sin((i / 48) * Math.PI * 2)] as V3));
  }
  for (let lon = 0; lon < 180; lon += stepDeg) {
    const c = Math.cos(lon * rad), s = Math.sin(lon * rad);
    lines.push(Array.from({ length: 49 }, (_, i) => {
      const a = (i / 48) * Math.PI * 2;
      return [Math.cos(a) * c, Math.sin(a), Math.cos(a) * s] as V3;
    }));
  }
  return lines;
}
const GLOBE_FINE = globe(15);
const GLOBE_COARSE = globe(30);

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

function drawScene(ctx: CanvasRenderingContext2D, size: number, dpr: number, t: number, seen: number[]) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);
  if (size < 8) return;
  const big = size >= 120;
  const c = size / 2;
  const sil = c * 0.8; // on-screen radius of the eyeball
  const R = (sil * Math.sqrt(F * F - 1)) / F;
  const u = size / 300; // line-width unit

  const yaw = Math.sin(t * 0.32) * 0.42 - 0.05;
  const pitch = 0.12 + Math.sin(t * 0.21) * 0.1;
  const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const proj = (p: V3): V3 => {
    const x1 = p[0] * cyw + p[2] * syw;
    const z1 = -p[0] * syw + p[2] * cyw;
    const y2 = p[1] * cp - z1 * sp;
    const z2 = p[1] * sp + z1 * cp;
    const k = F / (F - z2);
    return [c + x1 * k * R, c - y2 * k * R, z2];
  };
  const depth = (z: number) => clamp01((z + 0.25) / 1.1);

  // Fundus glow, centred on wherever the back of the eye currently faces.
  const pole = proj([0, 0, 1]);
  const g = ctx.createRadialGradient(pole[0], pole[1], 0, c, c, sil);
  g.addColorStop(0, 'rgba(150, 52, 30, 0.55)');
  g.addColorStop(0.55, 'rgba(70, 22, 12, 0.45)');
  g.addColorStop(1, 'rgba(10, 4, 2, 0.2)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c, c, sil, 0, Math.PI * 2);
  ctx.fill();
  // Shading so it reads as a ball: darker towards the rim, a soft highlight up and to the left.
  const shade = ctx.createRadialGradient(c, c, sil * 0.55, c, c, sil);
  shade.addColorStop(0, 'rgba(0, 0, 0, 0)');
  shade.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
  ctx.fillStyle = shade;
  ctx.fill();
  const hi = ctx.createRadialGradient(c - sil * 0.4, c - sil * 0.45, 0, c - sil * 0.4, c - sil * 0.45, sil * 0.7);
  hi.addColorStop(0, `rgba(${CREAM}, 0.16)`);
  hi.addColorStop(1, `rgba(${CREAM}, 0)`);
  ctx.fillStyle = hi;
  ctx.fill();

  // Wireframe globe: far side faint, near side brighter.
  const front = new Path2D(), back = new Path2D();
  for (const line of big ? GLOBE_FINE : GLOBE_COARSE) {
    let a = proj(line[0]!);
    for (let i = 1; i < line.length; i++) {
      const b = proj(line[i]!);
      const path = a[2] + b[2] > 0 ? front : back;
      path.moveTo(a[0], a[1]);
      path.lineTo(b[0], b[1]);
      a = b;
    }
  }
  ctx.lineWidth = Math.max(0.5, 0.8 * u);
  ctx.strokeStyle = `rgba(${CREAM}, 0.07)`;
  ctx.stroke(back);
  ctx.strokeStyle = `rgba(${CREAM}, 0.2)`;
  ctx.stroke(front);
  ctx.lineWidth = Math.max(0.8, 1.2 * u);
  ctx.strokeStyle = `rgba(${CREAM}, 0.45)`;
  ctx.beginPath();
  ctx.arc(c, c, sil, 0, Math.PI * 2);
  ctx.stroke();

  const poly = (pts: V3[]) => {
    const p = pts.map(proj);
    ctx.beginPath();
    p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    return p.reduce((s, q) => s + q[2], 0) / p.length;
  };

  // Vessels, with a soft glow pass on larger sizes.
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const v of VESSELS) {
    const z = poly(v.pts);
    const alpha = 0.15 + 0.75 * depth(z);
    if (big) {
      ctx.lineWidth = v.w * u * 4;
      ctx.strokeStyle = `rgba(${CREAM}, ${alpha * 0.12})`;
      ctx.stroke();
    }
    ctx.lineWidth = Math.max(0.5, v.w * u * 1.3);
    ctx.strokeStyle = `rgba(${CREAM}, ${alpha})`;
    ctx.stroke();
  }

  // Blood pulses travelling out along the main vessels.
  VESSELS.forEach((v, i) => {
    if (!v.main) return;
    for (const off of [0, 0.5]) {
      const pos = ((t * 0.32 + i * 0.23 + off) % 1) * (v.pts.length - 1);
      const a = v.pts[Math.floor(pos)]!, b = v.pts[Math.min(v.pts.length - 1, Math.floor(pos) + 1)]!, f = pos % 1;
      const [x, y, z] = proj([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]);
      ctx.fillStyle = `rgba(255, 248, 230, ${0.25 + 0.75 * depth(z)})`;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0.8, 2.2 * u), 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Optic disc.
  const [dx, dy, dz] = proj(toSphere(DISC));
  const dg = ctx.createRadialGradient(dx, dy, 0, dx, dy, R * 0.16);
  dg.addColorStop(0, `rgba(255, 240, 210, ${0.7 * depth(dz)})`);
  dg.addColorStop(1, 'rgba(255, 240, 210, 0)');
  ctx.fillStyle = dg;
  ctx.beginPath();
  ctx.arc(dx, dy, R * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = Math.max(0.6, 1.3 * u);
  poly(DISC_RIM);
  ctx.strokeStyle = `rgba(${CREAM}, ${0.25 + 0.7 * depth(dz)})`;
  ctx.stroke();
  if (big) {
    poly(DISC_CUP);
    ctx.stroke();
  }

  // Targeting reticle on the fovea.
  if (big) {
    const fz = proj(toSphere(FOVEA))[2];
    const fa = 0.2 + 0.6 * depth(fz);
    ctx.setLineDash([3 * u + 1, 4 * u + 1]);
    ctx.lineDashOffset = -t * 6;
    ctx.lineWidth = Math.max(0.6, 1.1 * u);
    poly(FOVEA_RING);
    ctx.strokeStyle = `rgba(${CREAM}, ${fa})`;
    ctx.stroke();
    ctx.setLineDash([]);
    for (const [a, b] of FOVEA_TICKS) {
      const pa = proj(a), pb = proj(b);
      ctx.beginPath();
      ctx.moveTo(pa[0], pa[1]);
      ctx.lineTo(pb[0], pb[1]);
      ctx.stroke();
    }
  }

  // Scan plane sweeping down through the eye.
  const s = 1.25 - ((t * 0.22) % 1) * 2.5;
  if (Math.abs(s) < 1) {
    const rr = Math.sqrt(1 - s * s);
    const sf = new Path2D(), sb = new Path2D();
    let a = proj([rr, s, 0]);
    for (let i = 1; i <= 64; i++) {
      const th = (i / 64) * Math.PI * 2;
      const b = proj([rr * Math.cos(th), s, rr * Math.sin(th)]);
      const path = a[2] + b[2] > 0 ? sf : sb;
      path.moveTo(a[0], a[1]);
      path.lineTo(b[0], b[1]);
      a = b;
    }
    ctx.lineWidth = Math.max(0.7, 1.4 * u);
    ctx.strokeStyle = `rgba(${CREAM}, 0.18)`;
    ctx.stroke(sb);
    ctx.strokeStyle = `rgba(${CREAM}, 0.85)`;
    ctx.stroke(sf);
  }

  // Lesions: always faintly visible, bracketed and labelled for a moment after the scan passes them.
  const fontPx = Math.max(9, Math.round(10 * u * 1.4));
  ctx.font = `600 ${fontPx}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  LESIONS.forEach((l, i) => {
    if (Math.abs(l.p[1] - s) < 0.05) seen[i] = t;
    const [x, y, z] = proj(l.p);
    const vis = depth(z);
    const hit = clamp01(1 - (t - seen[i]!) / 2.8);
    const r0 = Math.max(1, 2.6 * u);
    ctx.fillStyle = `rgba(${RED}, ${(0.12 + 0.3 * hit) * vis})`;
    ctx.beginPath();
    ctx.arc(x, y, r0 * (2.4 + hit), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(${RED}, ${(0.5 + 0.5 * hit) * vis})`;
    ctx.beginPath();
    ctx.arc(x, y, r0, 0, Math.PI * 2);
    ctx.fill();
    if (!big || hit <= 0 || z < 0.05) return;
    const h = 9 * u + 4, k = 4 * u + 2, alpha = hit * vis;
    ctx.strokeStyle = `rgba(${CREAM}, ${alpha})`;
    ctx.lineWidth = Math.max(0.8, 1.2 * u);
    ctx.beginPath();
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      ctx.moveTo(x + sx * h, y + sy * (h - k));
      ctx.lineTo(x + sx * h, y + sy * h);
      ctx.lineTo(x + sx * (h - k), y + sy * h);
    }
    ctx.stroke();
    ctx.fillStyle = `rgba(${CREAM}, ${alpha})`;
    ctx.fillText(l.label, x + h + 3, y - h + fontPx * 0.8);
  });

  // HUD rings orbiting outside the eye.
  const hr = sil * 1.12;
  ctx.lineWidth = Math.max(0.8, 1.6 * u);
  ctx.strokeStyle = `rgba(${CREAM}, 0.5)`;
  const rot = t * 0.45;
  ctx.beginPath();
  ctx.arc(c, c, hr, rot, rot + 1.3);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(c, c, hr, rot + Math.PI, rot + Math.PI + 0.8);
  ctx.stroke();
  if (big) {
    const tr = -t * 0.12;
    ctx.lineWidth = Math.max(0.5, 0.9 * u);
    ctx.beginPath();
    for (let i = 0; i < 72; i++) {
      const a = tr + (i / 72) * Math.PI * 2;
      const len = i % 6 === 0 ? 7 * u + 2 : 3 * u + 1;
      const r1 = hr + 5 * u + 2;
      ctx.moveTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
      ctx.lineTo(c + Math.cos(a) * (r1 + len), c + Math.sin(a) * (r1 + len));
    }
    ctx.strokeStyle = `rgba(${CREAM}, 0.22)`;
    ctx.stroke();
  }
}

export default function RetinaLive({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext?.('2d');
    if (!canvas || !ctx) return;
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    const seen = LESIONS.map(() => -99);
    let size = 0, dpr = 1, raf = 0, last = 0, visible = true;

    const draw = (now: number) => drawScene(ctx, size, dpr, (now - start) / 1000, seen);
    const fit = () => {
      const w = canvas.getBoundingClientRect().width;
      if (!w) return;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      size = w;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(w * dpr);
      if (reduce) draw(start + 2500);
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || !size || now - last < 33) return; // about 30 fps is plenty, and saves battery
      last = now;
      draw(now);
    };

    fit();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    ro?.observe(canvas);
    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([e]) => { visible = Boolean(e?.isIntersecting); })
      : null;
    io?.observe(canvas);
    if (!reduce) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      io?.disconnect();
    };
  }, []);

  return <canvas ref={ref} className={`retina3d ${className ?? ''}`} aria-hidden="true" />;
}
