// Style test (not part of the game build): hand-posed organisms drawn shape by shape, then turned into crisp pixel art with a
// tight palette and an ink outline. usage: npx tsx scripts/_style.ts out.png [id,id...]
import { createCanvas, type SKRSContext2D } from '@napi-rs/canvas';
import fs from 'fs';
import { STYLE_ART } from './_style-art';

export type P = [number, number];
const UP = 6;
export class Pen {
  cols = new Set<string>();
  constructor(public x: SKRSContext2D) {}
  private path(pts: P[], closed: boolean, t = 0.5) {
    const x = this.x, n = pts.length; x.beginPath();
    if (t === 0) { pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); if (closed) x.closePath(); return; }
    const g = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
    x.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < (closed ? n : n - 1); i++) { const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
      x.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * t / 3, p1[1] + (p2[1] - p0[1]) * t / 3, p2[0] - (p3[0] - p1[0]) * t / 3, p2[1] - (p3[1] - p1[1]) * t / 3, p2[0], p2[1]); }
    if (closed) x.closePath();
  }
  /** a filled smooth blob */
  /** a blob with its own ink edge, for scenes where things overlap */
  ob(col: string, pts: P[], t = 0.5, ink = '#1c2a1a', w = 1.7) { this.line(ink, w, [...pts, pts[0], pts[1]], false, t); return this.blob(col, pts, t); }
  blob(col: string, pts: P[], t = 0.5) { this.cols.add(col); this.x.globalCompositeOperation = 'source-over'; this.x.fillStyle = col; this.path(pts, true, t); this.x.fill(); return this; }
  /** a filled sharp polygon */
  poly(col: string, pts: P[]) { return this.blob(col, pts, 0); }
  /** paint only on what is already drawn: shadows, bellies, stripes, highlights */
  on(col: string, pts: P[], t = 0.5) { this.cols.add(col); this.x.globalCompositeOperation = 'source-atop'; this.x.fillStyle = col; this.path(pts, true, t); this.x.fill(); this.x.globalCompositeOperation = 'source-over'; return this; }
  /** a line; `atop` keeps it inside the drawing */
  line(col: string, w: number, pts: P[], atop = true, t = 0.5) { this.cols.add(col); this.x.globalCompositeOperation = atop ? 'source-atop' : 'source-over'; this.x.strokeStyle = col; this.x.lineWidth = w; this.x.lineCap = 'round'; this.x.lineJoin = 'round'; this.path(pts, false, t); this.x.stroke(); this.x.globalCompositeOperation = 'source-over'; return this; }
  dot(col: string, cx: number, cy: number, r: number, atop = true) { this.cols.add(col); this.x.globalCompositeOperation = atop ? 'source-atop' : 'source-over'; this.x.fillStyle = col; this.x.beginPath(); this.x.arc(cx, cy, r, 0, 7); this.x.fill(); this.x.globalCompositeOperation = 'source-over'; return this; }
}
const rgb = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
/** Draw one organism and return crisp pixels: W x H RGBA with a hard edge, only palette colours, and an ink outline. */
export function styleSprite(id: string, W = 128, H = 96): { data: Uint8ClampedArray; w: number; h: number } {
  const art = STYLE_ART[id]; if (!art) throw new Error('no style art for ' + id);
  const big = createCanvas(W * UP, H * UP), bx = big.getContext('2d'); bx.scale(UP, UP); const pen = new Pen(bx); art.draw(pen);
  const src = bx.getImageData(0, 0, W * UP, H * UP).data, pal = [...pen.cols].map(rgb), out = new Uint8ClampedArray(W * H * 4), solid = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { // each pixel takes the colour most of its 6x6 block agrees on
    const votes = new Map<number, number>(); let a = 0;
    for (let j = 0; j < UP; j++) for (let i = 0; i < UP; i++) { const k = ((y * UP + j) * W * UP + x * UP + i) * 4; if (src[k + 3] < 128) continue; a++;
      let bi = 0, bd = 1e9; pal.forEach((c, ci) => { const d = (c[0] - src[k]) ** 2 + (c[1] - src[k + 1]) ** 2 + (c[2] - src[k + 2]) ** 2; if (d < bd) { bd = d; bi = ci; } }); votes.set(bi, (votes.get(bi) ?? 0) + 1); }
    if (a < UP * UP * 0.45) continue; const top = [...votes.entries()].sort((p, q) => q[1] - p[1])[0][0], o = (y * W + x) * 4; out[o] = pal[top][0]; out[o + 1] = pal[top][1]; out[o + 2] = pal[top][2]; out[o + 3] = 255; solid[y * W + x] = 1; }
  const ink = rgb(art.ink); // the outline sits just outside the shape, one pixel thick
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (solid[y * W + x]) continue; const near = (x > 0 && solid[y * W + x - 1]) || (x < W - 1 && solid[y * W + x + 1]) || (y > 0 && solid[(y - 1) * W + x]) || (y < H - 1 && solid[(y + 1) * W + x]); if (near) { const o = (y * W + x) * 4; out[o] = ink[0]; out[o + 1] = ink[1]; out[o + 2] = ink[2]; out[o + 3] = 255; } }
  return { data: out, w: W, h: H };
}
if (process.argv[1]?.endsWith('_style.ts') && !process.env.FINISH) {
  const [out, list, sw, sh] = process.argv.slice(2), ids = list ? list.split(',') : Object.keys(STYLE_ART).filter(k => k !== 'scene'), W = Number(sw ?? 128), H = Number(sh ?? 96), Z = 4, COLS = Math.min(3, ids.length);
  const c = createCanvas(W * Z * COLS, H * Z * Math.ceil(ids.length / COLS)), x = c.getContext('2d'); x.fillStyle = '#8fc070'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = false;
  ids.forEach((id, i) => { const s = styleSprite(id, W, H), t = createCanvas(W, H), tx = t.getContext('2d'); const im = tx.createImageData(W, H); im.data.set(s.data); tx.putImageData(im, 0, 0); x.drawImage(t as any, (i % COLS) * W * Z, Math.floor(i / COLS) * H * Z, W * Z, H * Z); });
  fs.writeFileSync(out, c.toBuffer('image/png'));
}

// ---------- realistic finishes: the same hand-posed drawing, rendered at double detail with rounded light, hide texture and a colour grade
export interface Finish { name: string; res: number; /** depth of the rounded shading */ form: number; /** hide texture strength */ grain: number; /** tone steps (fewer = bolder bands) */ steps: number; shadow: [number, number, number]; light: [number, number, number]; /** bright edge on the lit side */ rim: number; outline: number; contrast: number; sat: number }
export const FINISHES: Record<string, Finish> = {
  naturalist: { name: 'Naturalist', res: 2, form: 0.55, grain: 0.5, steps: 9, shadow: [40, 30, 40], light: [255, 246, 220], rim: 0, outline: 1, contrast: 1, sat: 0.92 },
  cinematic: { name: 'Cinematic', res: 2, form: 0.95, grain: 0.42, steps: 9, shadow: [18, 20, 52], light: [255, 222, 160], rim: 0.75, outline: 1, contrast: 1.18, sat: 1.05 },
  inked: { name: 'Bold ink', res: 2, form: 0.6, grain: 0.3, steps: 4, shadow: [30, 18, 40], light: [255, 250, 230], rim: 0, outline: 2, contrast: 1.08, sat: 1.25 },
};
const hash2 = (x: number, y: number) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
export function styleFinish(id: string, f: Finish, BW = 128, BH = 96): { data: Uint8ClampedArray; w: number; h: number } {
  const art = STYLE_ART[id]; if (!art) throw new Error('no style art for ' + id);
  const W = BW * f.res, H = BH * f.res, SS = 4, big = createCanvas(W * SS, H * SS), bx = big.getContext('2d'); bx.scale(SS * f.res, SS * f.res); const pen = new Pen(bx); art.draw(pen);
  const src = bx.getImageData(0, 0, W * SS, H * SS).data, hex = [...pen.cols], pal = hex.map(rgb), isSkin = hex.map(h => !art.skin || art.skin.includes(h));
  const idx = new Int16Array(W * H).fill(-1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const votes = new Map<number, number>(); let a = 0;
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { const k = ((y * SS + j) * W * SS + x * SS + i) * 4; if (src[k + 3] < 128) continue; a++; let bi = 0, bd = 1e9; pal.forEach((c, ci) => { const d = (c[0] - src[k]) ** 2 + (c[1] - src[k + 1]) ** 2 + (c[2] - src[k + 2]) ** 2; if (d < bd) { bd = d; bi = ci; } }); votes.set(bi, (votes.get(bi) ?? 0) + 1); }
    if (a >= SS * SS * 0.45) idx[y * W + x] = [...votes.entries()].sort((p, q) => q[1] - p[1])[0][0]; }
  // distance from the silhouette edge, then a rounded height: the body reads as a solid form
  const INF = 1e6, dist = new Float32Array(W * H); for (let i = 0; i < W * H; i++) dist[i] = idx[i] < 0 ? 0 : INF;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : dist[y * W + x]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (dist[i]) dist[i] = Math.min(dist[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.414, at(x + 1, y - 1) + 1.414); }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (dist[i]) dist[i] = Math.min(dist[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.414, at(x - 1, y + 1) + 1.414); }
  const R = 9 * f.res, hgt = new Float32Array(W * H); for (let i = 0; i < W * H; i++) { const t = Math.min(1, dist[i] / R); hgt[i] = Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t))) * R; }
  let cur = hgt; for (let pass = 0; pass < 3; pass++) { const nx = new Float32Array(W * H); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; nx[i] = (cur[i] * 4 + cur[i - 1] + cur[i + 1] + cur[i - W] + cur[i + W]) / 8; } cur = nx; }
  const out = new Uint8ClampedArray(W * H * 4), Lx = -0.55, Ly = -0.83;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x, ci = idx[i]; if (ci < 0) continue;
    const gx = (cur[i + 1] - cur[i - 1]) / 2, gy = (cur[i + W] - cur[i - W]) / 2; let v = Math.max(-1, Math.min(1, -(gx * Lx + gy * Ly) * 1.5)) * f.form;
    v += (dist[i] < R ? -0.12 * (1 - dist[i] / R) : 0.06) * f.form; // edges fall away a little everywhere
    if (isSkin[ci] && f.grain) { let t = 0;
      if (art.tex === 'scales') { const p = 3, row = Math.floor(y / p), xx = x + (row % 2) * 2, cx = xx % 4, cy = y % p; t = cy === 0 || cx === 0 ? -0.75 : cx === 1 && cy === 1 ? 0.55 : 0.05; if (hash2(Math.floor(xx / 4), row) < 0.18) t -= 0.3; }
      else if (art.tex === 'fur') { const lane = x + Math.floor(y / 3), r1 = hash2(lane, Math.floor((y + hash2(lane, 7) * 9) / 5)); t = r1 < 0.3 ? -0.7 : r1 > 0.74 ? 0.55 : 0; }
      else if (art.tex === 'leaf') { t = (x + y) % 5 === 0 ? -0.35 : hash2(x, y) > 0.9 ? 0.35 : 0; }
      else { t = hash2(x >> 1, y >> 1) > 0.93 ? 0.25 : 0; }
      v += t * f.grain * 0.5; }
    v = Math.round(v * f.steps / 2) / (f.steps / 2); // banded tones keep it pixel art
    const c = pal[ci]; let r = c[0], g = c[1], b = c[2]; const k = Math.min(1, Math.abs(v) * 0.62), tint = v < 0 ? f.shadow : f.light, m = v < 0 ? k : k * 0.55;
    r += (tint[0] - r) * m; g += (tint[1] - g) * m; b += (tint[2] - b) * m;
    if (f.rim && dist[i] <= 1.6 * f.res / 2 + 0.5 && -(gx * Lx + gy * Ly) > 0.12) { r += (255 - r) * f.rim; g += (236 - g) * f.rim; b += (190 - b) * f.rim; }
    const lum = 0.3 * r + 0.59 * g + 0.11 * b; r = lum + (r - lum) * f.sat; g = lum + (g - lum) * f.sat; b = lum + (b - lum) * f.sat;
    r = (r - 128) * f.contrast + 128; g = (g - 128) * f.contrast + 128; b = (b - 128) * f.contrast + 128;
    const o = i * 4; out[o] = r; out[o + 1] = g; out[o + 2] = b; out[o + 3] = 255; }
  const ink = rgb(art.ink); let solid = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) solid[i] = out[i * 4 + 3] ? 1 : 0;
  for (let n = 0; n < f.outline; n++) { const next = solid.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (solid[i]) continue; if ((x > 0 && solid[i - 1]) || (x < W - 1 && solid[i + 1]) || (y > 0 && solid[i - W]) || (y < H - 1 && solid[i + W])) { next[i] = 1; const o = i * 4; out[o] = ink[0]; out[o + 1] = ink[1]; out[o + 2] = ink[2]; out[o + 3] = 255; } } solid = next; }
  return { data: out, w: W, h: H };
}
if (process.argv[1]?.endsWith('_style.ts') && process.env.FINISH) {
  const [out, list] = process.argv.slice(2), ids = list.split(','), fins = process.env.FINISH.split(','), Z = 2, W = 256, H = 192;
  const c = createCanvas(W * Z * ids.length, H * Z * fins.length), x = c.getContext('2d'); x.fillStyle = '#8fc070'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = false;
  fins.forEach((fn, j) => ids.forEach((id, i) => { const s = styleFinish(id, FINISHES[fn]), t = createCanvas(s.w, s.h), tx = t.getContext('2d'); const im = tx.createImageData(s.w, s.h); im.data.set(s.data); tx.putImageData(im, 0, 0); x.drawImage(t as any, i * W * Z, j * H * Z, W * Z, H * Z); }));
  fs.writeFileSync(out, c.toBuffer('image/png'));
}
