// Cover art for Fossil Safari. Original art drawn in code with the game's own painters.
// usage: npx tsx scripts/_cover.ts out.png [wide]
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'fs';
import { speciesSprite } from './art/render';
import { chunky } from './art/chunky';
import { pixelate } from './art/pixel';
import { unitCanvas, rect, lin, rad, ellipse, polygon, line, rng, rgba, Path2D, type Ctx } from './art/smooth';
/** One palm leaf: a curved spine with short leaflets hanging from it. */
function frond(g: Ctx, x0: number, y0: number, x1: number, y1: number, bend: number, len: number, dark: string, light: string, n = 9, lw = 0.5) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - Math.abs(bend), q = (t: number): [number, number] => [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1];
  for (let i = 1; i <= n; i++) { const t = i / n, [x, y] = q(t), [xb, yb] = q(t - 0.04), dx = x - xb, dy = y - yb, L = Math.hypot(dx, dy) || 1, k = len * Math.sin(Math.PI * (0.15 + 0.8 * t)) * 0.55; for (const sd of [-1, 1]) { const ex = x + (-dy / L) * k * sd * 0.55 + dx / L * k * 0.55, ey = y + Math.abs(dx / L) * k * 0.75 + k * 0.25; g.strokeStyle = sd < 0 ? light : dark; g.lineWidth = lw * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke(); } }
  g.strokeStyle = dark; g.lineWidth = lw * 1.8; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke();
}

const [out, mode] = process.argv.slice(2); const wide = mode === 'wide';
GlobalFonts.registerFromPath('public/fonts/Cinzel.ttf', 'Cinzel');
const W = wide ? 480 : 300, H = wide ? 270 : 400, SC = 6, HOR = wide ? 150 : 215, CX = W / 2;
const { c, g } = unitCanvas(W, H, SC); const r = rng(77);

// ---------- sky ----------
rect(g, 0, 0, W, HOR + 6, lin(g, 0, 0, 0, HOR + 6, 0, '#0c1230', 0.22, '#231a4e', 0.45, '#5e2a62', 0.66, '#c2484e', 0.84, '#f58a3c', 1, '#ffd36e'));
for (let i = 0; i < 160; i++) { const x = r() * W, y = r() * HOR * 0.5; const a = (0.3 + r() * 0.7) * (1 - y / (HOR * 0.5)); ellipse(g, x, y, 0.25 + r() * 0.35, 0.25 + r() * 0.35, `rgba(255,246,225,${a})`); }
const SX = wide ? W * 0.56 : W * 0.5, SY = HOR - 24;
ellipse(g, SX, SY, 150, 110, rad(g, SX, SY, 150, 0, 'rgba(255,232,150,0.9)', 0.25, 'rgba(255,170,80,0.5)', 0.6, 'rgba(240,90,80,0.18)', 1, 'rgba(240,90,80,0)'));
// light rays
g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const a = -Math.PI * (0.08 + 0.84 * (i + r() * 0.5) / 14), w = 0.02 + r() * 0.03, L = 330; polygon(g, lin(g, SX, SY, SX + Math.cos(a) * L, SY + Math.sin(a) * L, 0, 'rgba(255,210,120,0.09)', 1, 'rgba(255,210,120,0)'), SX, SY, SX + Math.cos(a - w) * L, SY + Math.sin(a - w) * L, SX + Math.cos(a + w) * L, SY + Math.sin(a + w) * L); } g.restore();
ellipse(g, SX, SY, 31, 31, rad(g, SX, SY, 31, 0, '#fffdf0', 0.75, '#ffeaa0', 1, 'rgba(255,220,130,0.9)'));
// clouds: long lit bands
const cloud = (x: number, y: number, s: number, top: string, under: string) => { for (let i = 0; i < 7; i++) { const dx = (i - 3) * 9 * s, rr = (7 - Math.abs(i - 3) * 1.3) * s; ellipse(g, x + dx, y + 1.5 * s, rr * 1.5, rr * 0.55, under); } for (let i = 0; i < 7; i++) { const dx = (i - 3) * 9 * s, rr = (7 - Math.abs(i - 3) * 1.3) * s; ellipse(g, x + dx + s, y, rr * 1.35, rr * 0.42, top); } };
for (const [x, y, s] of [[40, HOR - 120, 1.5], [W - 50, HOR - 140, 1.8], [W * 0.3, HOR - 78, 1.1], [W * 0.82, HOR - 70, 1.3], [W * 0.1, HOR - 50, 0.9], [W * 0.62, HOR - 165, 1.0]]) cloud(x, y, s, 'rgba(255,170,110,0.9)', 'rgba(110,50,100,0.85)');

// ---------- volcano and far mesas ----------
const VX = wide ? W * 0.84 : W * 0.8;
{ const v = new Path2D(); v.moveTo(VX - 90, HOR + 4); v.quadraticCurveTo(VX - 30, HOR - 30, VX - 9, HOR - 92); v.lineTo(VX + 9, HOR - 92); v.quadraticCurveTo(VX + 30, HOR - 34, VX + 90, HOR + 4); v.closePath(); g.fillStyle = lin(g, 0, HOR - 92, 0, HOR, 0, '#3a2148', 1, '#7a3a54'); g.fill(v);
  g.save(); g.clip(v); polygon(g, 'rgba(255,150,70,0.55)', VX - 9, HOR - 92, VX + 2, HOR - 92, VX - 6, HOR - 60, VX - 30, HOR - 20, VX - 44, HOR - 14); line(g, 'rgba(255,200,90,0.9)', 1.2, VX + 1, HOR - 92, VX + 5, HOR - 70, VX + 2, HOR - 52, VX + 9, HOR - 30); g.restore();
  ellipse(g, VX, HOR - 93, 16, 6, rad(g, VX, HOR - 93, 16, 0, 'rgba(255,190,90,1)', 1, 'rgba(255,120,60,0)'));
  for (const [dx, dy, s] of [[4, -106, 1], [12, -124, 1.5], [26, -146, 2.1], [46, -170, 2.8], [72, -196, 3.6]]) ellipse(g, VX + dx, HOR + dy, 9 * s, 6 * s, rad(g, VX + dx - 3 * s, HOR + dy + 2 * s, 10 * s, 0, 'rgba(210,110,110,0.5)', 0.6, 'rgba(110,60,110,0.38)', 1, 'rgba(60,40,80,0)')); }
const mesa = (x: number, w: number, h: number, base: number, cols: string[], haze: number) => { const p = new Path2D(); p.moveTo(x - w / 2 - h * 0.22, base); p.lineTo(x - w / 2, base - h); p.lineTo(x - w * 0.2, base - h - 2); p.lineTo(x + w * 0.1, base - h); p.lineTo(x + w / 2, base - h - 1); p.lineTo(x + w / 2 + h * 0.2, base); p.closePath(); g.save(); g.clip(p);
  const n = cols.length; for (let i = 0; i < 9; i++) { const y = base - h - 3 + i * (h + 4) / 9; rect(g, x - w, y, w * 2, (h + 4) / 9 + 0.3, cols[i % n]); rect(g, x - w, y, w * 2, 0.5, 'rgba(255,220,170,0.35)'); }
  rect(g, x, base - h - 4, w, h + 8, 'rgba(40,10,40,0.33)'); for (let i = 0; i < 6; i++) { const fx = x - w / 2 + r() * w; line(g, 'rgba(50,14,30,0.22)', 0.5, fx, base - h, fx + (r() - 0.5) * 3, base); }
  rect(g, x - w, base - h - 4, w * 2, h + 8, `rgba(200,90,90,${haze})`); g.restore(); };
const RED = ['#e8894e', '#c95a34', '#f2a468', '#a8402a', '#dd7444'];
{ const p = new Path2D(); p.moveTo(0, HOR + 5); let y = HOR - 6; for (let x = 0; x <= W; x += 6) { y += (r() - 0.5) * 5; y = Math.max(HOR - 12, Math.min(HOR - 1, y)); p.lineTo(x, y); } p.lineTo(W, HOR + 5); p.closePath(); g.fillStyle = 'rgba(150,60,80,0.75)'; g.fill(p); }
mesa(W * 0.1, 64, 58, HOR + 4, RED, 0.38); mesa(W * 0.3, 40, 30, HOR + 4, RED, 0.5);
// flying reptiles against the sun
const ptero = (x: number, y: number, s: number, col: string) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col; const p = new Path2D(); p.moveTo(0, 0); p.quadraticCurveTo(-6, -7, -15, -4); p.quadraticCurveTo(-8, -3, -3, 1.6); p.lineTo(-1, 3.5); p.lineTo(1.5, 1.5); p.quadraticCurveTo(8, -4, 16, -6); p.quadraticCurveTo(7, -8, 1.5, -1); p.lineTo(5, -4.5); p.lineTo(8.5, -6.5); p.lineTo(4.5, -2.2); p.closePath(); g.fill(p); g.restore(); };
for (const [x, y, s] of [[SX - 46, SY - 50, 1.5], [SX + 30, SY - 74, 1.1], [SX - 8, SY - 96, 0.8], [SX + 78, SY - 112, 0.65], [SX - 96, SY - 86, 0.7]]) ptero(x, y, s, '#3a1730');

// ---------- the oasis: terraced turquoise pools stepping down toward us ----------
rect(g, 0, HOR, W, H - HOR, lin(g, 0, HOR, 0, H, 0, '#e9965a', 0.25, '#cf6f3e', 0.7, '#9c4a2c', 1, '#5c2618'));
for (let i = 0; i < 260; i++) { const y = HOR + 2 + Math.pow(r(), 1.4) * (H - HOR), k = (y - HOR) / (H - HOR), x = r() * W; line(g, r() < 0.5 ? 'rgba(90,30,14,0.22)' : 'rgba(255,205,150,0.2)', 0.3 + k * 0.6, x, y, x + (4 + r() * 14) * (0.4 + k), y + (r() - 0.5) * 1.2); }
const pool = (x: number, y: number, rx: number, ry: number) => { ellipse(g, x, y + ry * 0.5, rx * 1.1, ry * 1.25, 'rgba(70,24,14,0.5)'); ellipse(g, x, y + ry * 0.22, rx * 1.07, ry * 1.12, lin(g, 0, y - ry, 0, y + ry * 1.4, 0, '#fff3d2', 0.6, '#e8c890', 1, '#b98a5a')); ellipse(g, x, y, rx, ry, '#0f8fa0');
  ellipse(g, x, y + ry * 0.06, rx * 0.93, ry * 0.86, rad(g, x - rx * 0.1, y - ry * 0.1, rx, 0, '#d8fff2', 0.3, '#7fe4d0', 0.7, '#2cc0b8', 1, '#12a0a8')); g.save(); g.beginPath(); g.ellipse(x, y, rx * 0.93, ry * 0.86, 0, 0, Math.PI * 2); g.clip(); rect(g, x - rx, y - ry, rx * 2, ry * 0.7, 'rgba(255,170,110,0.28)'); for (let i = 0; i < 5; i++) { const lx = x - rx * 0.7 + r() * rx * 1.4, ly = y - ry * 0.5 + r() * ry; line(g, 'rgba(255,255,255,0.75)', Math.max(0.3, ry * 0.07), lx, ly, lx + rx * 0.22, ly); } g.restore(); };
const PX = wide ? W * 0.52 : W * 0.5;
pool(PX - 6, HOR + 12, 46, 5); pool(PX + 52, HOR + 20, 30, 4.5); pool(PX - 58, HOR + 24, 34, 5); pool(PX + 4, HOR + 34, 58, 8); pool(PX - 74, HOR + 50, 36, 7); pool(PX + 78, HOR + 52, 40, 8);
if (!wide) { pool(PX + 6, HOR + 70, 66, 11); }
// steam
for (let i = 0; i < 16; i++) { const x = PX - 90 + r() * 180, y = HOR + 8 + r() * 46; ellipse(g, x, y - 6, 9 + r() * 10, 4 + r() * 4, 'rgba(255,225,200,0.13)'); }
// palms in the middle distance (dark, rim-lit)
const palm = (x: number, y: number, s: number, dark: string, lite: string) => { g.save(); g.translate(x, y); g.scale(s, s); const tp = new Path2D(); tp.moveTo(-1.4, 0); tp.quadraticCurveTo(1.5, -14, 4.6, -27); tp.lineTo(6.4, -26.6); tp.quadraticCurveTo(4, -13, 1.6, 0); tp.closePath(); g.fillStyle = dark; g.fill(tp); line(g, lite, 0.5, 1.4, -1, 3.6, -13, 6.2, -26);
  for (const [dx, dy, b] of [[-15, -3, 5], [-12, 6, 3], [-6, -11, 6], [4, -13, 6], [13, -8, 6], [16, 2, 4], [11, 9, 3], [-2, 10, 2]]) frond(g, 5.5, -27, 5.5 + dx, -27 + dy, b, 5.5, dark, lite, 9, 0.5); ellipse(g, 5, -26, 1.5, 1.3, dark); g.restore(); };
for (const [x, y, s] of [[W * 0.06, HOR + 22, 1.5], [W * 0.2, HOR + 12, 1.0], [W * 0.93, HOR + 26, 1.6], [W * 0.78, HOR + 10, 0.9], [W * 0.7, HOR + 16, 1.15]]) palm(x, y, s, '#2a1830', '#f08a4c');
// a fossil skeleton half buried by the pools
{ const x = wide ? W * 0.3 : W * 0.24, y = HOR + 40, B = '#f6ead0', D = '#8c6a4c'; g.save(); g.translate(x, y); g.scale(1.25, 1.25); ellipse(g, 6, 2, 22, 2.4, 'rgba(60,20,12,0.4)'); for (let i = 0; i < 8; i++) { const rx = -8 + i * 3.4, hh = 9 - Math.abs(i - 3.5) * 1.3; g.strokeStyle = D; g.lineWidth = 1.5; g.beginPath(); g.moveTo(rx, 1); g.quadraticCurveTo(rx - 2.6, -hh, rx + 1.4, -hh - 2.4); g.stroke(); g.strokeStyle = B; g.lineWidth = 0.9; g.stroke(); } line(g, D, 2.1, -12, -9, 20, -10.4); line(g, B, 1.3, -12, -9, 20, -10.4); ellipse(g, 24, -10.5, 5, 3.3, D); ellipse(g, 24, -10.9, 4.4, 2.8, B); ellipse(g, 25, -11.3, 1, 0.9, '#3a2418'); g.restore(); }

// ---------- heroes ----------
const NOSM = (ctx: any) => { ctx.imageSmoothingEnabled = false; };
type H = { id: string; x: number; footY: number; size: number; flip: boolean; tint?: [string, number]; glow?: string; keep: boolean }; const HEROES: H[] = [], KEEP = new Set(['chameleon', 'brachiosaurus']);
function hero(id: string, x: number, footY: number, size: number, flip = false, tint?: [string, number], glow?: string) {
  if (!process.env.OLDART) { HEROES.push({ id, x, footY, size, flip, tint, glow, keep: KEEP.has(id) }); return; }
  const sp = speciesSprite(id, 2, 256); const d = sp.getContext('2d').getImageData(0, 0, 256, 256).data; let x0 = 256, x1 = 0, y0 = 256, y1 = 0; for (let y = 0; y < 256; y++) for (let xx = 0; xx < 256; xx++) if (d[(y * 256 + xx) * 4 + 3] > 20) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, k = size / Math.max(bw, bh), w = bw * k, h = bh * k;
  const t = createCanvas(256, 256), tg = t.getContext('2d'); tg.drawImage(sp as never, 0, 0);
  // warm sunset rim from behind and a cool shade toward the viewer
  tg.globalCompositeOperation = 'source-atop'; const gr = tg.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(255,170,90,0.30)'); gr.addColorStop(0.55, 'rgba(120,40,70,0.10)'); gr.addColorStop(1, 'rgba(40,12,50,0.42)'); tg.fillStyle = gr; tg.fillRect(0, 0, 256, 256);
  if (tint) { tg.fillStyle = rgba(tint[0], tint[1]); tg.fillRect(0, 0, 256, 256); }
  ellipse(g, x, footY - 0.5, w * 0.46, Math.max(2, w * 0.055), 'rgba(40,10,20,0.5)');
  if (glow) ellipse(g, x, footY - h / 2, w * 0.9, h * 0.9, rad(g, x, footY - h / 2, w * 0.9, 0, rgba(glow, 0.55), 0.5, rgba(glow, 0.18), 1, rgba(glow, 0)));
  g.save(); NOSM(g); g.translate(x - w / 2, footY - h); if (flip) { g.translate(w, 0); g.scale(-1, 1); } g.drawImage(t as never, x0, y0, bw, bh, 0, 0, w, h); g.restore();
}
if (wide) {
  hero('brachiosaurus', W * 0.13, HOR + 34, 96, false, ['#5a2a50', 0.25]);
  hero('pteranodon', W * 0.26, HOR - 30, 54, false, ['#3a1730', 0.2]);
  hero('triceratops', W * 0.87, HOR + 66, 88, true);
  hero('stegosaurus', W * 0.13, HOR + 92, 92, true);
  hero('mammuthus', W * 0.34, HOR + 116, 108, false);
  hero('smilodon', W * 0.9, HOR + 116, 78, true);
  hero('tyrannosaurus', W * 0.66, HOR + 118, 132, true);
  { const cx = W * 0.5, cy = H - 18; ellipse(g, cx, cy + 3, 26, 6, 'rgba(30,8,16,0.55)'); ellipse(g, cx, cy, 22, 5, lin(g, 0, cy - 5, 0, cy + 5, 0, '#d9834c', 1, '#7a341e')); } hero('chameleon', W * 0.5, H - 18, 30, false, undefined, '#ffe27a');
} else {
  hero('brachiosaurus', W * 0.17, HOR + 34, 78, false, ['#5a2a50', 0.35]);
  hero('pteranodon', W * 0.2, HOR - 70, 44, false, ['#3a1730', 0.3]);
  hero('triceratops', W * 0.84, HOR + 74, 70, true);
  hero('stegosaurus', W * 0.2, HOR + 104, 84, false);
  hero('mammuthus', W * 0.25, HOR + 150, 112, false);
  hero('tyrannosaurus', W * 0.68, HOR + 158, 170, true);
  hero('smilodon', W * 0.86, HOR + 172, 60, true);
  { const cx = W * 0.47, cy = H - 20; ellipse(g, cx, cy + 3, 30, 7, 'rgba(30,8,16,0.55)'); ellipse(g, cx, cy, 26, 6, lin(g, 0, cy - 6, 0, cy + 6, 0, '#d9834c', 1, '#7a341e')); ellipse(g, cx - 4, cy - 1.6, 18, 2.6, 'rgba(255,200,140,0.35)'); } hero('chameleon', W * 0.47, H - 20, 36, false, undefined, '#ffe27a');
}
// foreground: dark fronds framing the corners, embers in the air
const FG = '#1c0d1e', FL = '#b8502e';
for (const [x, y, s, fl] of [[-4, H + 2, 2.3, 1], [W + 4, H + 2, 2.3, -1]] as const) { g.save(); g.translate(x, y); g.scale(s * fl, s); for (const [dx, dy, b] of [[5, -30, 3], [14, -26, 5], [22, -17, 6], [26, -7, 5]]) frond(g, 0, 0, dx, dy, b, 7, FG, FL, 11, 0.45); g.restore(); }
for (let i = 0; i < 70; i++) { const x = r() * W, y = HOR - 30 + r() * (H - HOR + 30), s = 0.3 + r() * 0.7; ellipse(g, x, y, s * 2.4, s * 2.4, 'rgba(255,190,90,0.10)'); ellipse(g, x, y, s * 0.7, s * 0.7, 'rgba(255,230,160,0.85)'); }
// vignette
rect(g, 0, 0, W, H, rad(g, CX, H * 0.52, Math.max(W, H) * 0.78, 0, 'rgba(0,0,0,0)', 0.62, 'rgba(10,2,20,0)', 1, 'rgba(10,2,20,0.62)'));
rect(g, 0, 0, W, wide ? 70 : 110, lin(g, 0, 0, 0, wide ? 70 : 110, 0, 'rgba(8,6,24,0.6)', 1, 'rgba(8,6,24,0)'));

// pixel finish on the painting, then the lettering on top so it stays razor sharp
const px = pixelate(c, 3, { step: 5, dark: 0, colors: 96 });
const o = createCanvas(c.width, c.height), og = o.getContext('2d'); og.drawImage(px as never, 0, 0); og.scale(SC, SC);
// the organisms go on after the pixel finish, in the game's own chunky pixels (each big pixel a whole number of screen pixels)
for (const h of HEROES) { const { data, n } = chunky(h.id, 2, 64); const raw = (i: number) => data[i * 4 + 3] > 20 && (h.keep || data[i * 4 + 3] < 250 || data[i * 4 + 3] === 255);
  // with the scenery gone, drop the outline that ran round it: an ink pixel stays only beside a body pixel
  const ink = (i: number) => data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2] < 90, body = (x: number, y: number) => x >= 0 && y >= 0 && x < n && y < n && raw(y * n + x) && !ink(y * n + x);
  const on = (i: number) => { if (!raw(i)) return false; if (h.keep || !ink(i)) return true; const x = i % n, y = (i / n) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (body(x + dx, y + dy)) return true; return false; };
  let x0 = n, x1 = 0, y0 = n, y1 = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (on(y * n + x)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, k = Math.max(1, Math.round(h.size / Math.max(bw, bh) * SC)) / SC, w = bw * k, hh = bh * k;
  const t = createCanvas(n, n), tg = t.getContext('2d'), im = tg.createImageData(n, n); for (let i = 0; i < n * n; i++) if (on(i)) { im.data[i * 4] = data[i * 4]; im.data[i * 4 + 1] = data[i * 4 + 1]; im.data[i * 4 + 2] = data[i * 4 + 2]; im.data[i * 4 + 3] = 255; } tg.putImageData(im, 0, 0);
  tg.globalCompositeOperation = 'source-atop'; const gr = tg.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(255,170,90,0.16)'); gr.addColorStop(0.6, 'rgba(120,40,70,0.04)'); gr.addColorStop(1, 'rgba(40,12,50,0.26)'); tg.fillStyle = gr; tg.fillRect(0, 0, n, n); if (h.tint) { tg.fillStyle = rgba(h.tint[0], h.tint[1]); tg.fillRect(0, 0, n, n); }
  const X = Math.round((h.x - w / 2) * SC) / SC, Y = Math.round((h.footY - hh) * SC) / SC;
  if (h.id !== 'pteranodon') { og.fillStyle = 'rgba(40,10,20,0.45)'; og.beginPath(); og.ellipse(h.x, h.footY - 0.5, w * 0.46, Math.max(2, w * 0.05), 0, 0, Math.PI * 2); og.fill(); }
  og.save(); og.imageSmoothingEnabled = false; og.translate(X, Y); if (h.flip) { og.translate(w, 0); og.scale(-1, 1); } og.drawImage(t as never, x0, y0, bw, bh, 0, 0, w, hh); og.restore(); }
function gold(text: string, y: number, size: number, track = 0) {
  og.font = `900 ${size}px Cinzel`; og.textAlign = 'center'; og.textBaseline = 'alphabetic'; (og as any).letterSpacing = `${track}px`;
  og.lineJoin = 'round'; og.fillStyle = 'rgba(0,0,0,0.55)'; og.fillText(text, CX + track / 2, y + size * 0.09);
  og.strokeStyle = '#1a0c04'; og.lineWidth = size * 0.17; og.strokeText(text, CX + track / 2, y); og.strokeStyle = '#6b3d10'; og.lineWidth = size * 0.09; og.strokeText(text, CX + track / 2, y);
  const gr = og.createLinearGradient(0, y - size * 0.78, 0, y + size * 0.04); gr.addColorStop(0, '#fff6c4'); gr.addColorStop(0.3, '#ffd45a'); gr.addColorStop(0.52, '#e59a1c'); gr.addColorStop(0.56, '#fbd766'); gr.addColorStop(0.8, '#c9781a'); gr.addColorStop(1, '#8a4a10'); og.fillStyle = gr; og.fillText(text, CX + track / 2, y);
  og.save(); og.globalCompositeOperation = 'source-atop'; og.restore(); og.strokeStyle = 'rgba(255,250,210,0.55)'; og.lineWidth = size * 0.012; og.strokeText(text, CX + track / 2, y - size * 0.012);
}
if (!process.env.NOLOGO) {
if (wide) { gold('FOSSIL SAFARI', 50, 44, 2); } else { gold('FOSSIL', 58, 54, 2); gold('SAFARI', 108, 54, 2); }
const subY = wide ? 68 : 126; og.font = `700 ${wide ? 10.5 : 10.5}px Cinzel`; og.textAlign = 'center'; (og as any).letterSpacing = '1.8px';
og.fillStyle = 'rgba(0,0,0,0.6)'; og.fillText('EXPLORERS OF THE STRATA ISLES', CX + 1.1, subY + 0.9); og.fillStyle = '#ffe6ae'; og.fillText('EXPLORERS OF THE STRATA ISLES', CX + 1.1, subY);
{ const lw = wide ? 150 : 104; for (const s of [-1, 1]) { const gr = og.createLinearGradient(CX + s * 8, 0, CX + s * lw, 0); gr.addColorStop(0, '#ffd45a'); gr.addColorStop(1, 'rgba(255,212,90,0)'); og.fillStyle = gr; og.fillRect(Math.min(CX + s * 8, CX + s * lw), subY + 5, lw - 8, 0.8); } og.fillStyle = '#ffd45a'; og.beginPath(); og.moveTo(CX, subY + 2.6); og.lineTo(CX + 3.4, subY + 5.4); og.lineTo(CX, subY + 8.2); og.lineTo(CX - 3.4, subY + 5.4); og.closePath(); og.fill(); }
og.font = `700 ${wide ? 8 : 6.6}px Cinzel`; (og as any).letterSpacing = '1px'; og.fillStyle = 'rgba(0,0,0,0.6)'; og.fillText('151 REAL ORGANISMS  ·  12 STRATA TRIALS  ·  9 ISLANDS', CX + 0.8, H - 9.2); og.fillStyle = '#ffdf9a'; og.fillText('151 REAL ORGANISMS  ·  12 STRATA TRIALS  ·  9 ISLANDS', CX + 0.8, H - 10);
}
fs.writeFileSync(out, o.toBuffer('image/png')); console.log('cover', out, o.width, o.height);
