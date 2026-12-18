// Pixel-art helpers shared by every art generator. Runs in Node via @napi-rs/canvas.
import { createCanvas, Path2D, type Canvas, type SKRSContext2D } from '@napi-rs/canvas';

export type Ctx = SKRSContext2D;
export const mk = (w: number, h: number) => createCanvas(w, h);
export const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const shade = (c: string, k: number) => '#' + hex(c).map(v => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0')).join('');
export const mix = (a: string, b: string, t: number) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export function rng(s: number) { return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.5);

let USED = new Set<string>();
export const F = (x: Ctx, c: string) => { USED.add(c); x.fillStyle = c; };
export const use = (c: string) => USED.add(c);

function bbox(s: string) {
  const n = (s.match(/-?\d+(\.\d+)?/g) || []).map(Number); let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  for (let i = 0; i + 1 < n.length; i += 2) { a = Math.min(a, n[i]); c = Math.max(c, n[i]); b = Math.min(b, n[i + 1]); d = Math.max(d, n[i + 1]); }
  return [a, b, c, d];
}
export interface PartOpts { lx?: number; flip?: boolean; fn?: (x: Ctx) => void; line?: boolean; lw?: number }
/** Fill an SVG path with a ramp R (dark..light): top-left light, right/bottom shade, outline in R[0]. */
export function part(x: Ctx, s: string, R: string[], o: PartOpts = {}) {
  R.forEach(c => USED.add(c));
  const p = new Path2D(s), [a, b, c, d] = bbox(s), n = R.length;
  const g = x.createLinearGradient(0, b, 0, d); for (let i = 0; i < n - 1; i++) g.addColorStop(i / Math.max(1, n - 2), R[n - 1 - i]);
  x.fillStyle = g; x.fill(p);
  x.save(); x.clip(p);
  const hx = a + (c - a) * (o.lx ?? 0.35), hy = b + (d - b) * 0.2;
  const rg = x.createRadialGradient(hx, hy, 0, hx, hy, Math.max(c - a, d - b) * 0.55);
  rg.addColorStop(0, R[n - 1] + '99'); rg.addColorStop(1, R[n - 1] + '00'); x.fillStyle = rg; x.fillRect(a, b, c - a, d - b);
  const sg = x.createLinearGradient(o.flip ? c : a, 0, o.flip ? a : c, 0); sg.addColorStop(0.55, R[1] + '00'); sg.addColorStop(1, R[1] + 'aa'); x.fillStyle = sg; x.fillRect(a, b, c - a, d - b);
  if (o.fn) { x.globalAlpha = 1; o.fn(x); }
  x.restore(); x.globalAlpha = 1;
  if (o.line !== false) { x.strokeStyle = R[0]; x.lineWidth = o.lw || 0.9; x.stroke(p); }
  return p;
}
/** Quantize to the colours actually used (max 16), Bayer-dither, then add a dark coloured 1px outline. */
export function quant(c: Canvas, pal: string[], dither: number, outline: boolean) {
  const x = c.getContext('2d'), w = c.width, h = c.height, d = x.getImageData(0, 0, w, h), p = d.data;
  let P = pal.map(hex);
  if (P.length > 15) { // reduce to 15 by merging closest luminance neighbours; outline adds the 16th family
    P = P.sort((A, B) => (A[0] * .3 + A[1] * .59 + A[2] * .11) - (B[0] * .3 + B[1] * .59 + B[2] * .11));
    while (P.length > 15) { let bi = 0, bd = 1e9; for (let i = 0; i < P.length - 1; i++) { const q = P[i], r = P[i + 1], dd = (q[0] - r[0]) ** 2 + (q[1] - r[1]) ** 2 + (q[2] - r[2]) ** 2; if (dd < bd) { bd = dd; bi = i; } } const q = P[bi], r = P[bi + 1]; P.splice(bi, 2, [(q[0] + r[0]) >> 1, (q[1] + r[1]) >> 1, (q[2] + r[2]) >> 1]); }
  }
  for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
    const i = (y * w + X) * 4; if (p[i + 3] < 128) { p[i + 3] = 0; continue; }
    const o = BAY[(y & 3) * 4 + (X & 3)] * dither; let b = 0, bd = 1e9;
    for (let k = 0; k < P.length; k++) { const q = P[k], dd = (p[i] + o - q[0]) ** 2 * .3 + (p[i + 1] + o - q[1]) ** 2 * .59 + (p[i + 2] + o - q[2]) ** 2 * .11; if (dd < bd) { bd = dd; b = k; } }
    p[i] = P[b][0]; p[i + 1] = P[b][1]; p[i + 2] = P[b][2]; p[i + 3] = 255;
  }
  if (outline) {
    const a = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) a[i] = p[i * 4 + 3] ? 1 : 0;
    for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
      const i = y * w + X; if (a[i]) continue; let n = -1;
      if (y < h - 1 && a[i + w]) n = i + w; else if (y > 0 && a[i - w]) n = i - w; else if (X > 0 && a[i - 1]) n = i - 1; else if (X < w - 1 && a[i + 1]) n = i + 1;
      if (n >= 0) { const j = i * 4, k = n * 4; p[j] = Math.round(p[k] * .3); p[j + 1] = Math.round(p[k + 1] * .27); p[j + 2] = Math.round(p[k + 2] * .27); p[j + 3] = 255; }
    }
  }
  x.putImageData(d, 0, 0);
}
export function sprite(w: number, h: number, draw: (x: Ctx) => void, o: { dither?: number; outline?: boolean; mono?: string } = {}) {
  USED = new Set(); const c = mk(w, h), x = c.getContext('2d'); draw(x);
  if (o.mono) quant(c, [o.mono], 0, false); else quant(c, [...USED], o.dither ?? 12, o.outline !== false);
  return c;
}
export function shp(x: Ctx) {
  return {
    E: (cx: number, cy: number, rx: number, ry: number, r = 0, a0 = 0, a1 = 7) => { x.beginPath(); x.ellipse(cx, cy, Math.max(0.01, rx), Math.max(0.01, ry), r, a0, a1); x.fill(); },
    P: (...a: number[]) => { x.beginPath(); x.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) x.lineTo(a[i], a[i + 1]); x.closePath(); x.fill(); },
  };
}
export const rr = (g: Ctx, x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export function pixmap(rows: string[], pal: Record<string, string>) {
  const c = mk(rows[0].length, rows.length), x = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, X) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(X, y, 1, 1); } }));
  return c;
}
export function vgrad(g: Ctx, x0: number, y0: number, w: number, h: number, cols: string[]) {
  const n = cols.length - 1;
  for (let y = 0; y < h; y++) { const t = y / h * n, i = Math.min(n - 1, Math.floor(t)), f = t - i; for (let x = 0; x < w; x++) { g.fillStyle = f > .5 + BAY[(y & 3) * 4 + (x & 3)] * .9 ? cols[i + 1] : cols[i]; g.fillRect(x0 + x, y0 + y, 1, 1); } }
}
/** Hard-threshold any canvas alpha (removes anti-aliasing from fills/strokes on tiles). */
export function crisp(c: Canvas) {
  const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height);
  for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] < 110 ? 0 : 255;
  x.putImageData(d, 0, 0); return c;
}
export function flipH(c: Canvas) { const o = mk(c.width, c.height), x = o.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return o; }
