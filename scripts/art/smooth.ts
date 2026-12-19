// Smooth-art helpers for the world (tiles, people, backdrops): anti-aliased vector shapes, gradients and seamless noise.
// Everything is drawn in 16-unit tile coordinates on a canvas scaled by S, so one unit is S real pixels.
import { createCanvas, Path2D, type Canvas, type SKRSContext2D } from '@napi-rs/canvas';

export type Ctx = SKRSContext2D;
export type RGB = [number, number, number];
/** Real pixels per layout unit in every world texture (a 16-unit tile is 64px). */
export const S = 4;
export const canvas = (w: number, h: number) => createCanvas(Math.round(w), Math.round(h));
/** A canvas of w x h layout units whose context is already scaled, so drawing code uses units. */
export function unitCanvas(w: number, h: number, scale = S) { const c = canvas(w * scale, h * scale), g = c.getContext('2d'); g.scale(scale, scale); g.lineJoin = 'round'; g.lineCap = 'round'; return { c, g }; }

// ---------------- colour ----------------
export const rgb = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const h2 = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
export const hexOf = (c: RGB) => '#' + h2(c[0]) + h2(c[1]) + h2(c[2]);
export const mix = (a: string, b: string, t: number) => { const A = rgb(a), B = rgb(b); return hexOf([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]); };
export const dk = (c: string, k: number) => mix(c, '#1a1208', k);
export const lt = (c: string, k: number) => mix(c, '#fffbe8', k);
export const rgba = (c: string, a: number) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
export function rng(s: number) { s = (s * 2654435761) >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const TAU = Math.PI * 2;

// ---------------- noise ----------------
const hash = (x: number, y: number, s: number) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
/** Smooth value noise on a lattice of `f` cells that wraps, so the result tiles with period 1 in u and v. Returns 0..1. */
export function wrapNoise(u: number, v: number, f: number, seed: number) {
  const x = u * f, y = v * f, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const w = (i: number) => ((i % f) + f) % f;
  const a = hash(w(x0), w(y0), seed), b = hash(w(x0 + 1), w(y0), seed), c = hash(w(x0), w(y0 + 1), seed), d = hash(w(x0 + 1), w(y0 + 1), seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
/** Three octaves of wrapping noise, 0..1, tiles with period 1. */
export const fbm = (u: number, v: number, f: number, seed: number) => (wrapNoise(u, v, f, seed) * 4 + wrapNoise(u, v, f * 2, seed + 7) * 2 + wrapNoise(u, v, f * 4, seed + 13)) / 7;
/** Per-pixel paint of a w x h pixel block at pixel (px,py). fn gets pixel-centre coordinates in 0..1 across the block. */
export function paint(g: Ctx, px: number, py: number, w: number, h: number, fn: (u: number, v: number, x: number, y: number) => [number, number, number, number]) {
  const d = g.createImageData(w, h), p = d.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = fn((x + 0.5) / w, (y + 0.5) / h, x, y), i = (y * w + x) * 4; p[i] = c[0]; p[i + 1] = c[1]; p[i + 2] = c[2]; p[i + 3] = c[3]; }
  g.putImageData(d, px, py);
}
/** Dark-base-light ramp lookup for t in 0..1. */
export function ramp3(cols: [string, string, string]) { const [D, B, L] = cols.map(rgb); return (t: number): RGB => { t = clamp(t); const a = t < 0.5 ? D : B, b = t < 0.5 ? B : L, k = t < 0.5 ? t * 2 : t * 2 - 2 + 1; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }; }

// ---------------- shapes ----------------
export function ellipse(g: Ctx, cx: number, cy: number, rx: number, ry: number, fill: string | CanvasGradient, rot = 0) { g.fillStyle = fill as string; g.beginPath(); g.ellipse(cx, cy, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU); g.fill(); }
export function polygon(g: Ctx, fill: string | CanvasGradient, ...p: number[]) { g.fillStyle = fill as string; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); }
export function rect(g: Ctx, x: number, y: number, w: number, h: number, fill: string | CanvasGradient) { g.fillStyle = fill as string; g.fillRect(x, y, w, h); }
export function rrectPath(x: number, y: number, w: number, h: number, r: number) { const p = new Path2D(); r = Math.min(r, w / 2, h / 2); p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.quadraticCurveTo(x + w, y, x + w, y + r); p.lineTo(x + w, y + h - r); p.quadraticCurveTo(x + w, y + h, x + w - r, y + h); p.lineTo(x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r); p.lineTo(x, y + r); p.quadraticCurveTo(x, y, x + r, y); p.closePath(); return p; }
export function rrect(g: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient, stroke?: string, lw = 0.3) { const p = rrectPath(x, y, w, h, r); g.fillStyle = fill as string; g.fill(p); if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(p); } return p; }
export function line(g: Ctx, col: string, w: number, ...p: number[]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }
export function curve(g: Ctx, col: string, w: number, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); }
export function lin(g: Ctx, x0: number, y0: number, x1: number, y1: number, ...stops: (string | number)[]) { const gr = g.createLinearGradient(x0, y0, x1, y1); for (let i = 0; i < stops.length; i += 2) gr.addColorStop(stops[i] as number, stops[i + 1] as string); return gr; }
export function rad(g: Ctx, cx: number, cy: number, r: number, ...stops: (string | number)[]) { const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r); for (let i = 0; i < stops.length; i += 2) gr.addColorStop(stops[i] as number, stops[i + 1] as string); return gr; }
/** Soft contact shadow under an object. */
export function shadow(g: Ctx, cx: number, cy: number, rx: number, ry: number, a = 0.3) {
  g.save(); g.translate(cx, cy); g.scale(1, ry / rx); g.fillStyle = rad(g, 0, 0, rx, 0, `rgba(20,14,8,${a})`, 0.55, `rgba(20,14,8,${a * 0.6})`, 1, 'rgba(20,14,8,0)'); g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill(); g.restore();
}
/** Closed smooth path through points (Catmull-Rom). */
export function loop(P: [number, number][]) {
  const n = P.length, p = new Path2D(); p.moveTo(P[0][0], P[0][1]);
  for (let i = 0; i < n; i++) { const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n]; p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); }
  p.closePath(); return p;
}
/** Wobbly organic blob outline (rocks, bushes, canopies). */
export function blob(cx: number, cy: number, rx: number, ry: number, seed: number, wob = 0.16, n = 9) {
  const r = rng(seed), P: [number, number][] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + (r() - 0.5) * 0.3, k = 1 + (r() - 0.5) * 2 * wob; P.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  return loop(P);
}
/** Fill a path with soft form shading: light from the upper left, shade at the lower right, a thin darker outline. */
export function form(g: Ctx, p: Path2D, base: string, box: [number, number, number, number], o: { hi?: number; sh?: number; line?: number | false; lw?: number; rim?: boolean } = {}) {
  const [x, y, w, h] = box;
  g.fillStyle = lin(g, x, y, x + w * 0.35, y + h, 0, lt(base, o.hi ?? 0.28), 0.45, base, 1, dk(base, o.sh ?? 0.38)); g.fill(p);
  g.save(); g.clip(p);
  g.fillStyle = rad(g, x + w * 0.3, y + h * 0.22, Math.max(w, h) * 0.6, 0, rgba('#fffbe8', (o.hi ?? 0.28) * 0.9), 1, rgba('#fffbe8', 0)); g.fillRect(x, y, w, h);
  g.fillStyle = lin(g, x + w * 0.45, y, x + w, y + h * 0.3, 0, 'rgba(20,12,30,0)', 1, `rgba(20,12,30,${(o.sh ?? 0.38) * 0.55})`); g.fillRect(x, y, w, h);
  g.restore();
  if (o.line !== false) { g.strokeStyle = dk(base, o.line ?? 0.55); g.lineWidth = o.lw ?? 0.32; g.stroke(p); }
}
/** A tapered, curved leaf blade from a base point: grass, reeds, fronds. lean is the sideways drift of the tip. */
export function blade(g: Ctx, x: number, y: number, h: number, lean: number, w: number, col: string | CanvasGradient) {
  const tx = x + lean, ty = y - h, mx = x + lean * 0.25, my = y - h * 0.6;
  g.fillStyle = col as string; g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(mx - w / 2, my, tx, ty); g.quadraticCurveTo(mx + w / 2, my, x + w / 2, y); g.closePath(); g.fill();
}
/** A fern frond: a solid tapered leaf with a toothed edge, a lit half, a shaded half and a midrib. Bold enough to read when small. */
export function frond(g: Ctx, x0: number, y0: number, x1: number, y1: number, bend: number, len: number, dark: string, light: string, n = 7, lw = 0.3) {
  const cx = x0 + (x1 - x0) * 0.35, cy = Math.min(y0, y1) - Math.abs(bend) * Math.hypot(x1 - x0, y1 - y0) * 0.6; // rises steeply from the base, then arches over and droops to the tip
  const N = n * 2, Lp: [number, number][] = [], Rp: [number, number][] = [], Mp: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t, px = u * u * x0 + 2 * u * t * cx + t * t * x1, py = u * u * y0 + 2 * u * t * cy + t * t * y1;
    let tx = 2 * u * (cx - x0) + 2 * t * (x1 - cx), ty = 2 * u * (cy - y0) + 2 * t * (y1 - cy); const d = Math.hypot(tx, ty) || 1; tx /= d; ty /= d;
    const env = len * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.7)), 0.75) * (1 - 0.2 * t), tooth = i % 2 ? 1 : 0.6, w = env * tooth, f = i % 2 ? len * 0.28 : 0;
    Mp.push([px, py]); Lp.push([px - ty * w + tx * f, py + tx * w + ty * f]); Rp.push([px + ty * w + tx * f, py - tx * w + ty * f]);
  }
  const half = (side: [number, number][], col: string) => { g.fillStyle = col; g.beginPath(); g.moveTo(Mp[0][0], Mp[0][1]); for (const p of side) g.lineTo(p[0], p[1]); for (let i = N; i >= 0; i--) g.lineTo(Mp[i][0], Mp[i][1]); g.closePath(); g.fill(); };
  // light comes from the upper left: the half whose normal points up or left is the lit one
  const upL = (Lp[n][1] - Mp[n][1]) + (Lp[n][0] - Mp[n][0]) * 0.5 < 0; half(upL ? Lp : Rp, light); half(upL ? Rp : Lp, mix(light, dark, 0.5));
  g.strokeStyle = rgba(dark, 0.55); g.lineWidth = lw * 0.5; g.beginPath(); g.moveTo(Mp[0][0], Mp[0][1]); for (const p of Lp) g.lineTo(p[0], p[1]); for (let i = N; i >= 0; i--) g.lineTo(Rp[i][0], Rp[i][1]); g.closePath(); g.stroke();
  curve(g, dark, lw, x0, y0, cx, cy, x1, y1);
}
/** A rounded stone with form shading, a top-left highlight facet and a ground shadow. */
export function stone(g: Ctx, cx: number, cy: number, rx: number, ry: number, base: string, seed: number, sh = true) {
  if (sh) shadow(g, cx + rx * 0.12, cy + ry * 0.78, rx * 1.12, ry * 0.42, 0.32);
  const p = blob(cx, cy, rx, ry, seed, 0.13, 8); form(g, p, base, [cx - rx, cy - ry, rx * 2, ry * 2], { hi: 0.32, sh: 0.42 });
  g.save(); g.clip(p); g.fillStyle = rgba('#fffbe8', 0.22); g.fill(blob(cx - rx * 0.28, cy - ry * 0.42, rx * 0.46, ry * 0.3, seed + 3, 0.2, 7));
  g.strokeStyle = rgba(dk(base, 0.6), 0.5); g.lineWidth = 0.22; g.beginPath(); g.moveTo(cx + rx * 0.1, cy - ry * 0.2); g.lineTo(cx + rx * 0.35, cy + ry * 0.25); g.lineTo(cx + rx * 0.2, cy + ry * 0.6); g.stroke(); g.restore();
}
/** Wooden plank with grain, for docks, bridges, signs and crates. */
export function plank(g: Ctx, x: number, y: number, w: number, h: number, base: string, seed: number, vertical = false) {
  const r = rng(seed); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = vertical ? lin(g, x, y, x + w, y, 0, lt(base, 0.16), 0.5, base, 1, dk(base, 0.2)) : lin(g, x, y, x, y + h, 0, lt(base, 0.16), 0.5, base, 1, dk(base, 0.2)); g.fillRect(x, y, w, h);
  for (let i = 0; i < 3; i++) { const t = 0.2 + r() * 0.6; g.strokeStyle = rgba(dk(base, 0.5), 0.3); g.lineWidth = 0.14; g.beginPath(); if (vertical) { g.moveTo(x + w * t, y); g.quadraticCurveTo(x + w * t + (r() - 0.5) * 0.8, y + h / 2, x + w * t, y + h); } else { g.moveTo(x, y + h * t); g.quadraticCurveTo(x + w / 2, y + h * t + (r() - 0.5) * 0.8, x + w, y + h * t); } g.stroke(); }
  g.restore();
}
/** Copy a w x h pixel cell out of `src` into `dst` at (dx,dy), repeating its edge pixels `pad` pixels outward, so linear filtering never samples a neighbour. */
export function extrude(dst: Ctx, src: Canvas, sx: number, sy: number, w: number, h: number, dx: number, dy: number, pad: number) {
  const d = (ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number) => dst.drawImage(src as never, ax, ay, aw, ah, bx, by, bw, bh);
  d(sx, sy, w, 1, dx, dy - pad, w, pad); d(sx, sy + h - 1, w, 1, dx, dy + h, w, pad); d(sx, sy, 1, h, dx - pad, dy, pad, h); d(sx + w - 1, sy, 1, h, dx + w, dy, pad, h);
  d(sx, sy, 1, 1, dx - pad, dy - pad, pad, pad); d(sx + w - 1, sy, 1, 1, dx + w, dy - pad, pad, pad); d(sx, sy + h - 1, 1, 1, dx - pad, dy + h, pad, pad); d(sx + w - 1, sy + h - 1, 1, 1, dx + w, dy + h, pad, pad);
  d(sx, sy, w, h, dx, dy, w, h);
}
export { Path2D };
export type { Canvas };
