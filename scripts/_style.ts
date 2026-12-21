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
if (process.argv[1]?.endsWith('_style.ts')) {
  const [out, list, sw, sh] = process.argv.slice(2), ids = list ? list.split(',') : Object.keys(STYLE_ART).filter(k => k !== 'scene'), W = Number(sw ?? 128), H = Number(sh ?? 96), Z = 4, COLS = Math.min(3, ids.length);
  const c = createCanvas(W * Z * COLS, H * Z * Math.ceil(ids.length / COLS)), x = c.getContext('2d'); x.fillStyle = '#8fc070'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = false;
  ids.forEach((id, i) => { const s = styleSprite(id, W, H), t = createCanvas(W, H), tx = t.getContext('2d'); const im = tx.createImageData(W, H); im.data.set(s.data); tx.putImageData(im, 0, 0); x.drawImage(t as any, (i % COLS) * W * Z, Math.floor(i / COLS) * H * Z, W * Z, H * Z); });
  fs.writeFileSync(out, c.toBuffer('image/png'));
}
