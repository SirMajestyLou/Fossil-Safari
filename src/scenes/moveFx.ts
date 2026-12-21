// Move animations. Every move has its own look (src/core/moveLook.ts): an action drawn here in chunky pixels, in that
// move's colours, count, tilt, size and finish. An organism's own special move also gets a charge-up and a big finish.
import Phaser from 'phaser';
import { C } from '../core/content';
import { G } from '../state';
import { buildLooks, type MoveLook, type Motif } from '../core/moveLook';
import { FX_DEPTH, burst } from './battleFx';

type Pt = { x: number; y: number };
type Gfx = Phaser.GameObjects.Graphics;
interface Ctx { /** attacker */ f: Pt; /** the other side */ o: Pt; /** where the action plays */ A: Pt; /** +1 when the action faces right */ d: number; L: MoveLook; R: number; r: (i: number) => number }
interface Anim { ms: number; /** part of the run at which the blow lands */ hit: number; draw: (g: Gfx, t: number) => void }

let LOOKS: Record<string, MoveLook> | null = null;
export const lookOf = (id?: string) => (id ? (LOOKS ??= buildLooks(Object.values(C.moves), C.types.colors))[id] : undefined);

const TAU = Math.PI * 2, W = 0xffffff;
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const ez = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const frac = (v: number) => v - Math.floor(v);
/** one hard-edged pixel block */
function sq(g: Gfx, x: number, y: number, s: number, col: number, a = 1) { if (a <= 0.02 || s <= 0) return; const z = Math.max(1, Math.round(s)); g.fillStyle(col, Math.min(1, a)); g.fillRect(Math.round(x - z / 2), Math.round(y - z / 2), z, z); }
function line(g: Gfx, x0: number, y0: number, x1: number, y1: number, s: number, col: number, a = 1, s1 = s) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) { const u = i / n; sq(g, lerp(x0, x1, u), lerp(y0, y1, u), lerp(s, s1, u), col, a); } }
function ell(g: Gfx, cx: number, cy: number, rx: number, ry: number, s: number, col: number, a = 1, a0 = 0, a1 = TAU) { const n = Math.max(6, Math.ceil((rx + ry) * Math.abs(a1 - a0) / 3)); for (let i = 0; i <= n; i++) { const th = lerp(a0, a1, i / n); sq(g, cx + Math.cos(th) * rx, cy + Math.sin(th) * ry, s, col, a); } }
function blob(g: Gfx, cx: number, cy: number, rad: number, col: number, a = 1) { if (a <= 0.02) return; const r = Math.max(1, Math.round(rad)); g.fillStyle(col, Math.min(1, a)); for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); g.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2 + 1, 1); } }
/** a pixel triangle: the tip is at (x, y), the base is h away against dirY */
function tooth(g: Gfx, x: number, y: number, w: number, h: number, dirY: number, col: number, a = 1) { if (a <= 0.02) return; const n = Math.max(1, Math.round(h)); g.fillStyle(col, Math.min(1, a)); for (let k = 0; k <= n; k++) { const ww = Math.max(1, Math.round(w * (k / n))); g.fillRect(Math.round(x - ww / 2), Math.round(y - dirY * k), ww, 1); } }
function star(g: Gfx, x: number, y: number, rays: number, r0: number, r1: number, s: number, col: number, a = 1, rot = 0, sy = 1) { for (let i = 0; i < rays; i++) { const th = rot + i / rays * TAU, k = i % 2 ? 0.7 : 1; line(g, x + Math.cos(th) * r0, y + Math.sin(th) * r0 * sy, x + Math.cos(th) * r1 * k, y + Math.sin(th) * r1 * k * sy, s, col, a, 1); } }
function plus(g: Gfx, x: number, y: number, s: number, col: number, a = 1) { sq(g, x, y, s, col, a); sq(g, x - s, y, s, col, a); sq(g, x + s, y, s, col, a); sq(g, x, y - s, s, col, a); sq(g, x, y + s, s, col, a); }
function diamond(g: Gfx, x: number, y: number, r: number, col: number, a = 1) { if (a <= 0.02) return; const n = Math.max(1, Math.round(r)); g.fillStyle(col, Math.min(1, a)); for (let k = -n; k <= n; k++) { const w = n - Math.abs(k); g.fillRect(Math.round(x) - w, Math.round(y) + k, w * 2 + 1, 1); } }
const out = (t: number, from = 0.7) => 1 - seg(t, from, 1);

const MOTIFS: Record<Motif, (c: Ctx) => Anim> = {
  // ---- blows that land on the foe ----
  bite: ({ A, R, L }) => ({ ms: 640, hit: L.v === 1 ? 0.62 : 0.4, draw: (g, t) => {
    const nT = 3 + L.n, Wd = R * 2, ph = L.v === 1 ? (t < 0.38 ? seg(t, 0, 0.26) : t < 0.48 ? 1 - seg(t, 0.38, 0.48) * 0.8 : 0.2 + 0.8 * seg(t, 0.48, 0.62)) : seg(t, 0, 0.4);
    const gap = (1 - ez(ph)) * R * 1.3, a = out(t, 0.74), th = R * (L.v === 2 ? 0.8 : 0.62), tw = Wd / nT;
    for (let i = 0; i <= 20; i++) { const u = i / 20, x = A.x - Wd / 2 + u * Wd, bow = Math.sin(u * Math.PI) * 3; sq(g, x, A.y - gap - th - 1 - bow, 3, L.col, a); sq(g, x, A.y + gap + th * 0.8 + 1 + bow, 3, L.dark, a); }
    for (let i = 0; i < nT; i++) { const x = A.x - Wd / 2 + (i + 0.5) * tw, fang = L.v === 2 && (i === 0 || i === nT - 1) ? 1.7 : 1 - 0.22 * Math.abs(Math.sin(i * 1.7 + L.ang * 3));
      tooth(g, x + L.ang * 2, A.y - gap, tw * 0.85, th * fang, 1, i % 2 ? L.light : W, a); if (i < nT - 1) tooth(g, x + tw / 2 - L.ang * 2, A.y + gap, tw * 0.85, th * 0.8 * fang, -1, i % 2 ? W : L.light, a); }
  } }),
  slash: ({ A, R, L, d }) => ({ ms: 540, hit: 0.34, draw: (g, t) => {
    const k = 2 + L.n % 3, a = out(t, 0.55);
    for (let i = 0; i < k; i++) { const rev = seg(t, i * 0.07, 0.34 + i * 0.07), th = L.v === 2 ? L.ang * 0.3 : (L.v === 1 && i % 2 ? -1 : 1) * d * (0.95 + L.ang * 0.35), off = L.v === 1 ? 0 : (i - (k - 1) / 2) * R * 0.55, cs = Math.cos(th), sn = Math.sin(th);
      for (let j = 0; j <= 26; j++) { const u = j / 26; if (u > rev) break; const lx = (u - 0.5) * R * 2.6, ly = Math.sin(u * Math.PI) * R * 0.3 + off, s = 1 + 2.4 * Math.sin(u * Math.PI);
        sq(g, A.x + lx * cs - ly * sn, A.y + lx * sn + ly * cs, s, u > rev - 0.14 ? W : j % 3 ? L.col : L.light, a); } }
  } }),
  stab: ({ A, R, L, d }) => ({ ms: 500, hit: 0.3, draw: (g, t) => {
    const prongs = 1 + L.v, adv = ez(seg(t, 0, 0.3)), a = out(t, 0.6), tilt = L.ang * 0.3, len = R * (2.4 + L.n * 0.12);
    for (let p = 0; p < prongs; p++) { const oy = (p - (prongs - 1) / 2) * R * 0.6, tx = A.x + d * (-R * 2.2 + adv * R * 2.7), ty = A.y + oy * (1 - adv * 0.4);
      for (let j = 0; j <= 24; j++) { const u = j / 24, x = tx - d * len * (1 - u), y = ty - (1 - u) * len * tilt; sq(g, x, y, 1 + (1 - u) * (2.6 + L.n * 0.3), u > 0.82 ? W : u > 0.45 ? L.light : L.col, a); }
      for (let s = 0; s < 3; s++) line(g, tx - d * (len + 4 + s * 5), ty - len * tilt + (s - 1) * 4, tx - d * (len + 12 + s * 5), ty - len * tilt + (s - 1) * 4, 1, L.light, a * (1 - adv) * 0.9); }
    if (t > 0.3) star(g, A.x + d * R * 0.4, A.y, 6, 2, R * 0.9 * seg(t, 0.3, 0.5), 1, W, out(t, 0.45));
  } }),
  sweep: ({ A, R, L, d }) => ({ ms: 580, hit: 0.42, draw: (g, t) => {
    const u = ez(seg(t, 0, 0.72)), full = L.v === 2, rx = R * 1.9, ry = R * (0.45 + 0.08 * L.n), cy = A.y + (L.v === 1 ? -R * 0.25 : R * 0.45), a = out(t, 0.7);
    for (let j = 0; j < 16; j++) { const uu = u - j * 0.03; if (uu < 0) break; const th = full ? uu * TAU * d - Math.PI / 2 : d > 0 ? Math.PI * (1 - uu) : Math.PI * uu, x = A.x + Math.cos(th) * rx, y = cy + Math.sin(th) * ry * (L.v === 1 ? -1 : 1);
      sq(g, x, y + (x - A.x) * L.ang * 0.2, 3.6 - j * 0.2, j < 2 ? W : j < 7 ? L.light : L.col, a * (1 - j / 16)); }
  } }),
  kick: ({ A, R, L, d }) => ({ ms: 480, hit: 0.3, draw: (g, t) => {
    const p = seg(t, 0, 0.3), sy = A.y + (L.v === 0 ? R * 1.3 : L.v === 1 ? -R * 1.3 : 0), sx = A.x - d * R * 2.2;
    for (let j = 0; j < 14; j++) { const u = p - j * 0.035; if (u < 0) break; sq(g, lerp(sx, A.x, u), lerp(sy, A.y, u) - Math.sin(u * Math.PI) * R * 0.25, 3.4 - j * 0.2, j < 2 ? W : L.col, (1 - j / 14) * out(t, 0.3)); }
    if (t > 0.3) { const s = seg(t, 0.3, 0.62); star(g, A.x, A.y, (5 + L.n) * 2, R * 0.3 + s * R * 0.3, R * (0.5 + s * 1.1), 2, s < 0.4 ? W : L.light, out(t, 0.6), L.ang); blob(g, A.x, A.y, R * 0.3 * (1 - s), W, 1 - s); }
  } }),
  stomp: ({ A, R, L }) => ({ ms: 700, hit: 0.32, draw: (g, t) => {
    const fall = seg(t, 0, 0.32) ** 2, gy = A.y + R * 0.9, fa = out(t, 0.5) * (t < 0.32 ? 1 : 1 - seg(t, 0.5, 0.8)), feet = L.v === 1 ? 2 : 1, w = R * (L.v === 2 ? 1.7 : 1.2 + 0.08 * L.n) / (feet === 2 ? 1.5 : 1);
    for (let f = 0; f < feet; f++) { const fx = A.x + (feet === 2 ? (f ? 1 : -1) * R * 0.6 : 0), fl = feet === 2 && f ? seg(t, 0.1, 0.42) ** 2 : fall, fy = gy - 48 * (1 - fl), h = R * 0.9;
      g.fillStyle(L.dark, fa); g.fillRect(Math.round(fx - w / 2), Math.round(fy - h), Math.round(w), Math.round(h)); g.fillStyle(L.col, fa); g.fillRect(Math.round(fx - w / 2), Math.round(fy - h), Math.round(w), 2);
      for (let k = 0; k < 3; k++) blob(g, fx - w / 2 + (k + 0.5) * w / 3, fy - 1, w / 7, L.light, fa); }
    if (t > 0.32) { const rings = 1 + L.n % 3; for (let i = 0; i < rings; i++) { const s = seg(t, 0.32 + i * 0.1, 0.8 + i * 0.07); if (s > 0) ell(g, A.x, gy, R * (0.5 + s * 1.8), R * (0.15 + s * 0.4), 2, i ? L.col : L.light, 1 - s); }
      for (let i = 0; i < 6; i++) { const s = seg(t, 0.32, 0.9), sd = i % 2 ? 1 : -1; blob(g, A.x + sd * R * (0.7 + s * (0.5 + i * 0.2)), gy - s * (4 + i * 3), 2.5 * (1 - s) + 1, L.light, 0.8 * (1 - s)); }
      if (L.v === 2) for (let i = 0; i < 5; i++) { const th = Math.PI + (i + 0.5) / 5 * Math.PI, s = seg(t, 0.32, 0.55); line(g, A.x, gy, A.x + Math.cos(th) * R * 1.5 * s, gy + Math.sin(th) * R * 0.5 * s, 1, L.dark, out(t, 0.75)); } }
  } }),
  ram: ({ f, A, R, L, d, r }) => ({ ms: 540, hit: 0.4, draw: (g, t) => {
    const k = 4 + L.n, p = seg(t, 0, 0.4), a = out(t, 0.4);
    for (let i = 0; i < k; i++) { const y0 = A.y + (r(i) - 0.5) * R * 2.1, y = L.v === 1 ? lerp(y0, A.y, p) : y0, hx = lerp(f.x + d * R, A.x, Math.min(1, p * (0.8 + r(i + 9) * 0.5))), len = 12 + r(i + 4) * 12;
      if (L.v === 2) for (let c2 = 0; c2 < 3; c2++) { const cx = hx - d * c2 * 7; line(g, cx, y, cx - d * 3, y - 3, 2, c2 ? L.col : W, a); line(g, cx, y, cx - d * 3, y + 3, 2, c2 ? L.col : W, a); }
      else line(g, hx, y, hx - d * len, y0, i % 2 ? 2 : 1, i % 3 ? L.col : L.light, a, 1); }
    if (t > 0.4) for (let i = 0; i < 2; i++) { const s = seg(t, 0.4 + i * 0.08, 0.8 + i * 0.08), th = d > 0 ? 0 : Math.PI; if (s > 0) ell(g, A.x - d * R * 0.4, A.y, R * (0.5 + s * 1.3), R * (0.7 + s * 1.1), 3 - i, i ? L.col : W, 1 - s, th - 1.05, th + 1.05); }
  } }),
  squeeze: ({ A, R, L }) => ({ ms: 740, hit: 0.5, draw: (g, t) => {
    const k = 2 + L.n % 3, tight = ez(seg(t, 0, 0.5)), rx = R * (1.75 - 0.85 * tight), a = out(t, 0.78);
    for (let i = 0; i < k; i++) { const off = (i - (k - 1) / 2) * R * 0.6, rot = t * 7 + i * 1.3;
      for (let j = 0; j < 22; j++) { const th = j / 22 * TAU + rot, front = Math.sin(th) > 0, cx = Math.cos(th) * rx, cy = Math.sin(th) * rx * 0.26;
        if (L.v === 2) sq(g, A.x + off + cy, A.y + cx * 0.9, front ? 3 : 2, front ? (j % 4 ? L.col : L.light) : L.dark, a * (front ? 1 : 0.7));
        else sq(g, A.x + cx, A.y + off + cy + (L.v === 1 ? cx * 0.35 * (i % 2 ? 1 : -1) : 0), front ? 3 : 2, front ? (j % 4 ? L.col : L.light) : L.dark, a * (front ? 1 : 0.7)); } }
    if (t > 0.5) star(g, A.x, A.y, 8, R * (0.9 + seg(t, 0.5, 0.7) * 0.3), R * (1.1 + seg(t, 0.5, 0.7) * 0.6), 1, W, out(t, 0.55), 0.3);
  } }),
  dive: ({ A, R, L, d }) => ({ ms: 540, hit: 0.34, draw: (g, t) => {
    const p = seg(t, 0, 0.34) ** 1.5, sx = L.v === 1 ? A.x - d * 52 : A.x - d * R * (1.3 + L.ang), sy = L.v === 1 ? A.y - 30 : A.y - 60, a = out(t, 0.36);
    for (let j = 0; j < 16; j++) { const u = p - j * 0.04; if (u < 0) break; const x = lerp(sx, A.x, u) + (L.v === 2 ? Math.sin(u * 9) * R * 0.5 * (1 - u) : 0), y = lerp(sy, A.y, u); sq(g, x, y, 3.4 - j * 0.18, j < 2 ? W : j < 8 ? L.light : L.col, a * (1 - j / 16));
      if (j === 0) { line(g, x, y, x - d * 7, y - 5, 2, L.light, a, 1); line(g, x, y, x + d * 3, y - 8, 2, L.light, a, 1); } }
    if (t > 0.34) { const k = 5 + L.n, s = seg(t, 0.34, 0.9); for (let i = 0; i < k; i++) { const vx = (i / (k - 1) - 0.5) * R * 3.2; sq(g, A.x + vx * s, A.y + R * 0.5 - Math.sin(s * Math.PI) * R * (1 + (i % 3) * 0.3), 2, i % 2 ? L.light : L.col, 1 - s); } }
  } }),
  pinch: ({ A, R, L }) => ({ ms: 620, hit: 0.4, draw: (g, t) => {
    const close = ez(seg(t, 0, 0.4)), pairs = L.v === 1 ? 2 : 1, a = out(t, 0.72);
    for (let p = 0; p < pairs; p++) for (const s of [-1, 1]) { const cx = A.x + s * (R * 0.75 + (1 - close) * R * 1.3), cy = A.y + (pairs === 2 ? (p ? 1 : -1) * R * 0.5 : 0), rr = R * (pairs === 2 ? 0.6 : 0.95);
      for (let j = 0; j <= 18; j++) { const u = j / 18, th = (s > 0 ? Math.PI * 0.5 : -Math.PI * 0.5) + u * Math.PI * (s > 0 ? 1 : 1), x = cx + s * Math.abs(Math.cos(th)) * rr * 0.7, y = cy + Math.sin(th) * rr, sz = 1.4 + 2.4 * Math.sin(u * Math.PI);
        sq(g, x, y, sz, Math.abs(u - 0.5) > 0.38 ? W : j % 3 ? L.col : L.dark, a); if ((L.v === 2 || L.n > 2) && j % 3 === 1) sq(g, x - s * 2.5, y, 1, L.light, a); } }
    if (t > 0.4) star(g, A.x, A.y, 6, 1, R * 0.8 * seg(t, 0.4, 0.6), 1, W, out(t, 0.5), L.ang);
  } }),
  flurry: ({ A, R, L, r }) => ({ ms: 660, hit: 0.2, draw: (g, t) => {
    const k = 5 + L.n;
    for (let i = 0; i < k; i++) { const t0 = i / k * 0.7, s = seg(t, t0, t0 + 0.24); if (s <= 0 || s >= 1) continue; const x = A.x + (r(i) - 0.5) * R * 2.1, y = A.y + (r(i + 5) - 0.5) * R * 1.7, z = R * 0.5 * Math.sin(s * Math.PI) + 1, col = i % 2 ? L.light : L.col;
      if (L.v === 0) { line(g, x - z, y, x + z, y, 2, col, 1, 1); line(g, x, y - z, x, y + z, 2, col); } else if (L.v === 1) { line(g, x - z, y - z, x + z, y + z, 2, col); line(g, x - z, y + z, x + z, y - z, 2, col); } else ell(g, x, y, z, z, 2, col);
      sq(g, x, y, 2, W, 1 - s); }
  } }),
  smash: ({ A, R, L, d, r }) => ({ ms: 680, hit: 0.38, draw: (g, t) => {
    const p = seg(t, 0, 0.38), x = A.x - d * R * 2.2 * (1 - p), y = A.y - 52 * (1 - p * p), rot = p * 4 * d + L.ang, oa = 1 - seg(t, 0.38, 0.6), gy = A.y + R * 0.8;
    if (L.v === 0) { blob(g, x, y, R * 0.62, L.dark, oa); blob(g, x - 2, y - 2, R * 0.38, L.col, oa); sq(g, x - 3, y - 3, 2, L.light, oa); }
    else { const cs = Math.cos(rot), sn = Math.sin(rot), len = R * (L.v === 1 ? 1.2 : 1); line(g, x - cs * len, y - sn * len, x + cs * len, y + sn * len, L.v === 1 ? 5 : 2, L.dark, oa); if (L.v === 1) line(g, x - cs * len, y - sn * len - 1, x + cs * len, y + sn * len - 1, 2, L.col, oa); else { blob(g, x + cs * len, y + sn * len, R * 0.45, L.col, oa); sq(g, x + cs * len - 2, y + sn * len - 2, 2, L.light, oa); } }
    if (t > 0.38) { const s = seg(t, 0.38, 0.62), k = 4 + L.n; for (let i = 0; i < k; i++) { const th = Math.PI + (i + 0.5) / k * Math.PI + L.ang * 0.2; let px = A.x, py = gy; for (let q = 1; q <= 4; q++) { if (q / 4 > s) break; const nx = A.x + Math.cos(th) * R * 0.45 * q + (r(i * 4 + q) - 0.5) * 4, ny = gy + Math.sin(th) * R * 0.16 * q; line(g, px, py, nx, ny, 1, L.dark, out(t, 0.8)); px = nx; py = ny; } }
      const e = seg(t, 0.38, 0.95); for (let i = 0; i < 7; i++) sq(g, A.x + (r(i + 30) - 0.5) * R * 3 * e, gy - Math.sin(e * Math.PI) * R * (0.8 + r(i + 40)), 2 + (i % 2), i % 2 ? L.col : L.light, 1 - e); }
  } }),
  roll: ({ A, R, L, d }) => ({ ms: 720, hit: 0.4, draw: (g, t) => {
    const arms = 2 + L.n % 2, a = out(t, 0.75) * seg(t, 0, 0.1);
    for (let m = 0; m < arms; m++) for (let j = 0; j < 14; j++) { const th = t * 15 * d + m * TAU / arms - j * 0.2 * d, rad = R * (1.35 - 0.4 * seg(t, 0, 0.6)) * (L.v === 2 ? 1 - j / 22 : 1), x = Math.cos(th) * rad * (L.v === 1 ? 0.45 : 1), y = Math.sin(th) * rad * (L.v === 0 ? 0.4 : 1);
      sq(g, A.x + x, A.y + y + x * L.ang * 0.2, 3.4 - j * 0.18, j < 2 ? W : j < 6 ? L.light : m % 2 ? L.dark : L.col, a * (1 - j / 14)); }
  } }),
  lash: ({ f, A, R, L, d }) => ({ ms: 580, hit: 0.4, draw: (g, t) => {
    const strands = 1 + L.v, ext = ez(seg(t, 0, 0.4)) * (1 - seg(t, 0.62, 1));
    for (let s = 0; s < strands; s++) { const cx = (f.x + A.x) / 2, cy = (f.y + A.y) / 2 - R * (1.4 + s * 0.9) * Math.cos(t * 9 + s * 2.1) - 6, ex = A.x, ey = A.y + (s - (strands - 1) / 2) * R * 0.5;
      for (let j = 0; j <= 40; j++) { const u = j / 40; if (u > ext) break; const iu = 1 - u, x = iu * iu * (f.x + d * R * 0.6) + 2 * iu * u * cx + u * u * ex, y = iu * iu * f.y + 2 * iu * u * cy + u * u * ey; sq(g, x, y, 3 - u * 1.6, j % 5 === 4 ? L.light : s % 2 ? L.dark : L.col); if (L.n > 2 && j % 6 === 3) sq(g, x, y + 2, 1, L.light); } }
    if (t > 0.4 && t < 0.7) star(g, A.x, A.y, 6 + L.n, 1, R * 0.9 * seg(t, 0.4, 0.55), 1, W, 1 - seg(t, 0.5, 0.7), L.ang);
  } }),
  pounce: ({ f, A, R, L, d }) => ({ ms: 580, hit: 0.44, draw: (g, t) => {
    const p = ez(seg(t, 0, 0.44)), hgt = 26 + 9 * L.v, a = out(t, 0.44);
    for (let j = 0; j < 18; j++) { const u = p - j * 0.045; if (u < 0) break; if (j && j % 2) continue; sq(g, lerp(f.x, A.x, u), lerp(f.y, A.y, u) - Math.sin(u * Math.PI) * hgt, j ? 2 : 4, j ? L.light : W, a * (1 - j / 18)); }
    if (t > 0.44) { const k = 3 + L.n % 2, s = seg(t, 0.44, 0.64); for (let i = 0; i < k; i++) { const ox = (i - (k - 1) / 2) * R * 0.5; for (let q = 0; q <= 12; q++) { const u = q / 12; if (u > s) break; sq(g, A.x + ox + d * (u - 0.5) * R * 0.5, A.y - R * 0.8 + u * R * 1.6, 1 + 2 * Math.sin(u * Math.PI), u > s - 0.2 ? W : L.col, out(t, 0.7)); } }
      for (let i = 0; i < 4; i++) { const e = seg(t, 0.44, 0.9); blob(g, A.x + (i - 1.5) * R * 0.7 * (1 + e), A.y + R * 0.9 - e * 5, 2.5 * (1 - e) + 1, L.light, 0.7 * (1 - e)); } }
  } }),
  quake: ({ f, A, R, L, r }) => ({ ms: 680, hit: 0.5, draw: (g, t) => {
    const gy = A.y + R * 0.9, fy = f.y + R * 0.9, p = seg(t, 0, 0.45), a = out(t, 0.8); let px = f.x, py = fy;
    for (let i = 1; i <= 12; i++) { if (i / 12 > p) break; const nx = lerp(f.x, A.x, i / 12), ny = lerp(fy, gy, i / 12) + (r(i) - 0.5) * 5; line(g, px, py, nx, ny, 2, L.dark, a); line(g, px, py - 1, nx, ny - 1, 1, L.light, a * 0.8); px = nx; py = ny; }
    if (t > 0.45) { const s = seg(t, 0.45, 0.7), k = 3 + L.n;
      if (L.v === 0) for (let i = 0; i < k; i++) { const x = A.x + (i - (k - 1) / 2) * R * 2.2 / k, h = R * (0.7 + r(i + 20) * 0.9) * Math.sin(Math.min(1, s * 1.1) * Math.PI / 2); tooth(g, x, gy - h, R * 0.55, h, -1, i % 2 ? L.col : L.light, a); }
      else if (L.v === 1) for (let i = 0; i < 16 + k; i++) { const e = frac(seg(t, 0.45, 1) * 1.4 + r(i + 20)); sq(g, A.x + (r(i + 50) - 0.5) * R * (0.5 + e), gy - e * R * 2.6, 3 - e * 2, i % 3 ? L.col : L.light, a * (1 - e)); }
      else { line(g, A.x - R * 1.2, gy, A.x + R * 1.2, gy, 1 + s * 3, L.light, a); for (let i = 0; i < k + 2; i++) { const e = seg(t, 0.45 + r(i + 20) * 0.2, 0.95); blob(g, A.x + (r(i + 50) - 0.5) * R * 2.4, gy - Math.sin(e * Math.PI) * R * (0.8 + r(i + 60)), 2.5, i % 2 ? L.dark : L.col, e > 0 && e < 1 ? 1 : 0); } } }
  } }),
  // ---- Natural moves: sent across the field ----
  spray: ({ f, A, R, L, d, r }) => ({ ms: 660, hit: 0.55, draw: (g, t) => {
    const k = 16 + L.n * 3, dist = Math.abs(A.x - f.x), spread = L.v === 2 ? 0.55 : 0.16;
    for (let i = 0; i < k; i++) { const t0 = r(i) * 0.42, p = seg(t, t0, t0 + 0.5); if (p <= 0 || p >= 1) continue; const off = (r(i + 3) - 0.5) * spread * dist * p;
      sq(g, lerp(f.x + d * R * 0.5, A.x + d * R * 0.3, p), lerp(f.y, A.y, p) + off - Math.sin(p * Math.PI) * (L.v === 1 ? 28 : 6) + L.ang * 4 * p, 1.5 + r(i + 7) * 2.2, [L.col, L.light, L.dark][i % 3], p > 0.85 ? (1 - p) / 0.15 : 1); }
  } }),
  cloud: ({ f, A, R, L, r }) => ({ ms: 780, hit: 0.52, draw: (g, t) => {
    const k = 4 + L.n, mv = ez(seg(t, 0, 0.5)), grow = seg(t, 0.08, 0.6), a = 0.85 * out(t, 0.72);
    for (let i = 0; i < k; i++) { const x = lerp(f.x, A.x, mv) + Math.cos(i * 2.4 + t * 4) * R * 0.9 * grow, y = lerp(f.y, A.y, mv) + Math.sin(i * 1.7 + t * 5) * R * 0.55 * grow + L.ang * 3, rad = 2 + (2.5 + r(i) * 2.5) * grow;
      if (L.v === 2) ell(g, x, y, rad, rad, 2, i % 2 ? L.col : L.light, a); else { blob(g, x, y, rad, i % 2 ? L.col : L.dark, a); blob(g, x - 1, y - 1, rad * 0.55, L.light, a); }
      if (L.v === 1) for (let q = 0; q < 3; q++) sq(g, x + Math.cos(q * 2.1 + t * 9 + i) * (rad + 3), y + Math.sin(q * 2.1 + t * 9 + i) * (rad + 3), 1, L.light, a); }
  } }),
  wave: ({ f, A, R, L, d, r }) => ({ ms: 720, hit: 0.58, draw: (g, t) => {
    const p = seg(t, 0, 0.58), gy = A.y + R, crests = L.v === 1 ? 3 : 1, a = out(t, 0.6);
    for (let c2 = 0; c2 < crests; c2++) { const front = lerp(f.x + d * R, A.x + d * R * 0.6, clamp(p - c2 * 0.14)), big = R * (0.5 + 0.9 * p) / (crests === 3 ? 1.5 : 1);
      for (let j = 0; j < 18; j++) { const x = front - d * j * 2, u = j / 17, h = big * Math.sin(u * Math.PI) ** 0.7 * (1 + 0.18 * Math.sin(j * 1.3 + t * 22)) * (1 - u * 0.3); if (h < 1) continue;
        g.fillStyle(j % 4 ? L.col : L.dark, a); g.fillRect(Math.round(x), Math.round(gy - h), 2, Math.round(h)); sq(g, x + 1, gy - h, 2, j < 6 ? W : L.light, a); } }
    if (t > 0.58) { const s = seg(t, 0.58, 1), k = 8 + L.n; for (let i = 0; i < k; i++) sq(g, A.x + (r(i) - 0.5) * R * 2.6 * (0.4 + s), (L.v === 2 ? gy - s * R * 3 * r(i + 9) : gy - Math.sin(s * Math.PI) * R * (0.8 + r(i + 9) * 1.2)), 2 + (i % 2), i % 2 ? L.light : L.col, 1 - s); }
  } }),
  gust: ({ f, A, R, L }) => ({ ms: 680, hit: 0.52, draw: (g, t) => {
    const k = 3 + L.n % 3, a = out(t, 0.8);
    for (let i = 0; i < k; i++) { const oy = (i - (k - 1) / 2) * R * 0.65, p = seg(t, i * 0.05, 0.52 + i * 0.05);
      for (let j = 0; j < 22; j++) { const u = p - j * 0.022; if (u < 0) break; const x = lerp(f.x, A.x, u), y = lerp(f.y, A.y, u) + oy + Math.sin(u * TAU * (1 + L.v * 0.5) + i) * R * 0.38;
        if (L.v === 2 && j === 0) ell(g, x, y, R * 0.35, R * 0.5, 2, W, a * (p < 1 ? 1 : 0), -1.1, 1.1); sq(g, x, y, 2.4 - j * 0.08, j < 3 ? W : j % 2 ? L.light : L.col, a * (1 - j / 22) * (p < 1 ? 1 : 1 - seg(t, 0.6, 0.8))); } }
    if (L.v === 1 && t > 0.45) { const s = seg(t, 0.45, 0.95); for (let j = 0; j < 26; j++) { const th = j * 0.45 + t * 16, rad = j * R * 0.07 * (0.6 + s); sq(g, A.x + Math.cos(th) * rad, A.y + Math.sin(th) * rad * 0.6, 2, j % 2 ? L.light : W, 1 - s); } }
  } }),
  sound: ({ f, A, R, L, d }) => ({ ms: 680, hit: 0.55, draw: (g, t) => {
    const k = 3 + L.n % 3, th0 = d > 0 ? 0 : Math.PI, wide = 0.75 + 0.08 * L.n;
    for (let i = 0; i < k; i++) { const p = seg(t, i * 0.1, 0.5 + i * 0.1); if (p <= 0 || p >= 1) continue; const cx = lerp(f.x, A.x, p) - d * R * 0.6, cy = lerp(f.y, A.y, p), rad = R * (0.45 + p * 0.95);
      if (L.v === 2) for (let j = 0; j <= 14; j++) { const th = th0 - wide + j / 14 * wide * 2, rr = rad + (j % 2) * 3; sq(g, cx + Math.cos(th) * rr, cy + Math.sin(th) * rr, 2, i % 2 ? L.light : L.col, 1 - p * 0.6); }
      else ell(g, cx, cy, rad * 0.8, rad, 2 + (i === 0 ? 1 : 0), i % 2 ? L.light : L.col, 1 - p * 0.6, th0 - wide, th0 + wide); }
    if (L.v === 1 && t > 0.5) for (let i = 0; i < 3; i++) { const s = seg(t, 0.5 + i * 0.08, 0.92 + i * 0.04); if (s > 0) ell(g, A.x, A.y, R * (0.3 + s * 1.3), R * (0.3 + s * 1.3), 2, i % 2 ? L.col : L.light, 1 - s); }
  } }),
  rain: ({ A, R, L, r }) => ({ ms: 740, hit: 0.48, draw: (g, t) => {
    const k = 7 + L.n * 2;
    for (let i = 0; i < k; i++) { const t0 = r(i) * 0.45, p = seg(t, t0, t0 + 0.4); if (p <= 0) continue; const x = A.x + (r(i + 2) - 0.5) * R * 2.5 + L.ang * 10 * (1 - p), gy = A.y + R * (0.2 + r(i + 4) * 0.6), y = gy - 62 * (1 - p * p), col = i % 3 ? L.col : L.light;
      if (p >= 1) { const s = seg(t, t0 + 0.4, t0 + 0.6); if (s < 1) { sq(g, x - 3 * s - 1, gy - 3 * Math.sin(s * Math.PI), 1, L.light, 1 - s); sq(g, x + 3 * s + 1, gy - 3 * Math.sin(s * Math.PI), 1, L.light, 1 - s); } continue; }
      if (L.v === 0) { sq(g, x, y, 2, col); sq(g, x + 2, y - 2, 2, col); sq(g, x - 2, y + 2, 1, L.dark); } else if (L.v === 1) { blob(g, x, y, 1.6 + r(i + 6), col); sq(g, x - 1, y - 1, 1, L.light); } else line(g, x, y - 5, x + L.ang * 2, y, 1, col, 1, 2); }
  } }),
  bolt: ({ f, A, R, L, d, r }) => ({ ms: 580, hit: 0.3, draw: (g, t) => {
    if (t > 0.82) return; const fr = Math.floor(t * (G.options.reducedFlashing ? 2 : 11)), a = G.options.reducedFlashing ? 0.9 : fr % 3 === 2 ? 0.55 : 1, n = 8 + L.n; let px = f.x + d * R * 0.5, py = f.y;
    for (let i = 1; i <= n; i++) { const u = i / n, nx = lerp(f.x + d * R * 0.5, A.x, u), ny = lerp(f.y, A.y, u) + (i < n ? (r(i + fr * 13) - 0.5) * 16 : 0); line(g, px, py, nx, ny, 3, L.col, a * 0.8); line(g, px, py, nx, ny, 1, W, a);
      if (i % 3 === 1) line(g, nx, ny, nx + (r(i + fr * 7) - 0.5) * 14, ny + (r(i + fr * 5) - 0.3) * 14, 1, L.light, a); px = nx; py = ny; }
    star(g, A.x, A.y, 6 + L.v * 2, 2, R * (0.7 + r(fr) * 0.5), 1, W, a, r(fr + 3) * 3);
  } }),
  heat: ({ f, A, R, L, r }) => ({ ms: 740, hit: 0.48, draw: (g, t) => {
    const k = 4 + L.n, gy = A.y + R * 0.9, a = out(t, 0.8), ball = L.v === 2 ? seg(t, 0, 0.42) : 1;
    if (L.v === 2 && ball < 1) { for (let j = 0; j < 9; j++) { const u = ball - j * 0.05; if (u < 0) break; blob(g, lerp(f.x, A.x, u), lerp(f.y, A.y, u) - Math.sin(u * Math.PI) * 10, 4 - j * 0.4, j < 2 ? W : j < 5 ? L.light : L.col, 1 - j / 9); } return; }
    for (let i = 0; i < k; i++) { const th = i / k * TAU, x0 = L.v === 1 ? A.x + Math.cos(th) * R * 1.3 : A.x + (i - (k - 1) / 2) * R * 2.2 / k, y0 = L.v === 1 ? gy - R * 0.3 + Math.sin(th) * R * 0.4 : gy, h = R * (1 + r(i) * 1.1) * Math.sin(Math.PI * seg(t, (L.v === 2 ? 0.42 : 0.05) + r(i + 4) * 0.15, 1)) * (L.v === 1 ? 0.7 : 1);
      for (let y = 0; y < h; y++) { const u = y / h; sq(g, x0 + Math.sin(y * 0.45 + t * 20 + i * 2) * 2.2 * u, y0 - y, 1 + 3.2 * (1 - u), u < 0.2 ? W : u < 0.5 ? L.light : u < 0.8 ? L.col : L.dark, a); } }
  } }),
  frost: ({ A, R, L, r }) => ({ ms: 740, hit: 0.48, draw: (g, t) => {
    const grow = ez(seg(t, 0, 0.48)), a = out(t, 0.78), gy = A.y + R * 0.9;
    if (L.v === 0) for (let i = 0; i < 6; i++) { const th = i / 6 * TAU + L.ang * 0.3, len = R * 1.35 * grow, ex = A.x + Math.cos(th) * len, ey = A.y + Math.sin(th) * len; line(g, A.x, A.y, ex, ey, 2, i % 2 ? L.light : W, a);
      for (const s of [-1, 1]) { const bx = A.x + Math.cos(th) * len * 0.6, by = A.y + Math.sin(th) * len * 0.6; line(g, bx, by, bx + Math.cos(th + s * 0.9) * len * 0.3, by + Math.sin(th + s * 0.9) * len * 0.3, 1, L.col, a); } }
    else if (L.v === 1) for (let i = 0; i < 3 + L.n; i++) { const x = A.x + (i - (2 + L.n) / 2) * R * 2.2 / (3 + L.n), h = R * (0.8 + r(i) * 1.1) * grow; tooth(g, x, gy - h, R * 0.5, h, -1, i % 2 ? L.light : W, a); line(g, x, gy - h, x, gy, 1, L.col, a * 0.7); }
    else for (let i = 0; i < 8; i++) { const th = i / 8 * TAU + t * 2, rad = R * (2.1 - 1.3 * grow); diamond(g, A.x + Math.cos(th) * rad, A.y + Math.sin(th) * rad * 0.8, 2 + grow * 2, i % 2 ? L.light : W, a); }
    for (let i = 0; i < 6 + L.n; i++) { const tw2 = Math.sin((t * 4 + r(i)) * TAU); if (tw2 > 0.5) plus(g, A.x + (r(i + 8) - 0.5) * R * 3, A.y + (r(i + 16) - 0.5) * R * 2.4, 1, W, a); }
  } }),
  gulp: ({ f, A, R, L, r }) => ({ ms: 720, hit: 0.5, draw: (g, t) => {
    const a = out(t, 0.8) * seg(t, 0, 0.1);
    for (let i = 0; i < 3; i++) { const p = frac(t * 1.7 + i / 3), rad = R * (1.9 - 1.6 * p); ell(g, A.x, A.y, rad, rad * (L.v === 2 ? 0.4 : 1), 2, i % 2 ? L.light : L.col, a * p); }
    for (let i = 0; i < 9 + L.n * 2; i++) { const p = frac(t * 1.3 + r(i)), sw = L.v === 1 ? Math.sin(p * 9 + i) * R * 0.6 * (1 - p) : 0; sq(g, lerp(A.x + (r(i + 5) - 0.5) * R * 2, f.x, p * p) + sw, lerp(A.y + (r(i + 9) - 0.5) * R * 2, f.y, p * p) + sw * 0.6, 3 - p * 2, i % 2 ? L.col : L.light, a * (1 - p * 0.5)); }
  } }),
  // ---- Display moves: shown on the user ----
  mend: ({ A, R, L, r }) => ({ ms: 680, hit: 0.5, draw: (g, t) => {
    const a = out(t, 0.8) * seg(t, 0, 0.12); ell(g, A.x, A.y + R * 0.9 - t * R * 2, R * 1.2, R * 0.3, 2, L.light, a * 0.8);
    for (let i = 0; i < 5 + L.n; i++) { const p = frac(t * 1.25 + r(i)), x = A.x + (r(i + 1) - 0.5) * R * 2.2 + Math.sin(p * 6 + i) * 2, y = A.y + R * 0.9 - p * R * 2.3, al = a * Math.sin(p * Math.PI), col = i % 2 ? L.light : L.col;
      if (L.v === 0) plus(g, x, y, 2, col, al); else if (L.v === 1) diamond(g, x, y, 3, col, al); else { blob(g, x, y, 2, col, al); sq(g, x, y - 3, 1, col, al); } }
  } }),
  guard: ({ A, R, L, d }) => ({ ms: 660, hit: 0.5, draw: (g, t) => {
    const p = seg(t, 0, 0.42), a = out(t, 0.78);
    if (L.v === 1) for (let i = 0; i < 6 + L.n; i++) { const th = Math.PI + (i + 0.5) / (6 + L.n) * Math.PI, len = R * (0.5 + 0.5 * (i % 2)) * ez(seg(t, i * 0.03, 0.4 + i * 0.03)); line(g, A.x + Math.cos(th) * R * 1.2, A.y + Math.sin(th) * R * 1.2, A.x + Math.cos(th) * (R * 1.2 + len), A.y + Math.sin(th) * (R * 1.2 + len), 3, i % 2 ? L.light : L.col, a, 1); }
    else if (L.v === 2) for (let j = 0; j < 40; j++) { if (j / 40 > p) break; const th = j * 0.42 * d, rad = R * 1.6 * (1 - j / 52); sq(g, A.x + Math.cos(th) * rad, A.y + Math.sin(th) * rad * 0.9, 3 - j * 0.03, j % 5 ? L.col : L.light, a); }
    else for (let ring = 0; ring < 2; ring++) for (let j = 0; j <= 30; j++) { if (j / 30 > p) break; if (j % (5 + L.n) === 0) continue; const th = Math.PI + j / 30 * Math.PI, rad = R * (1.55 - ring * 0.3); sq(g, A.x + Math.cos(th) * rad, A.y + R * 0.4 + Math.sin(th) * rad, 3 - ring, ring ? L.light : L.col, a); }
    const gl = seg(t, 0.4, 0.75); if (gl > 0 && gl < 1) line(g, A.x - R * 1.4 + gl * R * 2.8, A.y - R * 1.1, A.x - R * 1.4 + gl * R * 2.8 - 5, A.y + R * 0.4, 2, W, 0.8);
  } }),
  flare: ({ A, R, L, d }) => ({ ms: 680, hit: 0.5, draw: (g, t) => {
    const k = 5 + L.n, open = ez(seg(t, 0, 0.4)), a = out(t, 0.78);
    if (L.v === 2) { for (const s of [-1, 1]) for (let q = 0; q < 2; q++) ell(g, A.x, A.y, R * (1.2 + q * 0.4) * open, R * (1.3 + q * 0.4), 3 - q, q ? L.light : L.col, a, (s > 0 ? 0 : Math.PI) - 0.9 * open, (s > 0 ? 0 : Math.PI) + 0.9 * open); return; }
    for (let i = 0; i < k; i++) { const th = L.v === 1 ? i / k * TAU + t : (d > 0 ? Math.PI : 0) + (d > 0 ? 1 : -1) * (0.25 + (i / (k - 1) - 0.15) * 1.5 * open), r1 = R * (1.5 + 0.2 * Math.sin(t * 20 + i) + (i % 2) * 0.25) * (L.v === 1 ? open : 1);
      line(g, A.x + Math.cos(th) * R * 0.7, A.y + Math.sin(th) * R * 0.7, A.x + Math.cos(th) * r1, A.y + Math.sin(th) * r1, 3, i % 2 ? L.light : L.col, a, 1); sq(g, A.x + Math.cos(th) * r1, A.y + Math.sin(th) * r1, 2, W, a); }
  } }),
  howl: ({ A, R, L, d }) => ({ ms: 680, hit: 0.5, draw: (g, t) => {
    for (let i = 0; i < 3 + L.n % 2; i++) { const p = seg(t, i * 0.12, 0.6 + i * 0.12); if (p <= 0 || p >= 1) continue; const rad = R * (0.45 + p * 0.9), col = i % 2 ? L.light : L.col, al = 1 - p * 0.7;
      if (L.v === 0) ell(g, A.x + d * R * 0.3, A.y - R * 0.6 - p * R * 1.5, rad, rad * 0.6, 2, col, al, Math.PI + 0.45, TAU - 0.45);
      else if (L.v === 1) ell(g, A.x + d * (R * 0.6 + p * R * 1.6), A.y - R * 0.3, rad * 0.6, rad, 2, col, al, (d > 0 ? 0 : Math.PI) - 0.9, (d > 0 ? 0 : Math.PI) + 0.9);
      else ell(g, A.x, A.y - R * 0.4, rad * 1.5, rad * 1.1, 2, col, al); }
  } }),
  glare: ({ A, o, R, L, d }) => ({ ms: 660, hit: 0.55, draw: (g, t) => {
    const open = Math.sin(Math.PI * seg(t, 0, 0.7)), ex = A.x + d * R * 0.3, ey = A.y - R * 0.5, a = out(t, 0.8);
    if (L.v === 1) { diamond(g, ex, ey, 2 + 4 * open, W, a); line(g, ex, ey - 3 * open, ex, ey + 3 * open, 1, L.dark, a); } else for (const s of [-1, 1]) { diamond(g, ex + s * R * 0.42, ey, 1 + 3 * open, s > 0 ? W : L.light, a); sq(g, ex + s * R * 0.42, ey, 1, L.dark, a); }
    const p = seg(t, 0.18, 0.6);
    if (L.v === 2) { const cl = 1 - ez(p); ell(g, o.x, o.y, R * (0.6 + cl), R * (0.6 + cl), 2, L.col, a); for (let i = 0; i < 4; i++) { const th = i * Math.PI / 2 + L.ang; line(g, o.x + Math.cos(th) * R * (0.9 + cl), o.y + Math.sin(th) * R * (0.9 + cl), o.x + Math.cos(th) * R * (1.4 + cl), o.y + Math.sin(th) * R * (1.4 + cl), 2, L.light, a); } }
    else for (let j = 0; j < 14 + L.n; j++) { const u = j / (14 + L.n); if (u > p) break; if (j % 2) sq(g, lerp(ex, o.x, u), lerp(ey, o.y, u), 2, j % 4 === 1 ? L.light : L.col, a); }
  } }),
  hide: ({ A, R, L, r }) => ({ ms: 680, hit: 0.5, draw: (g, t) => {
    const gy = A.y + R * 0.95, a = out(t, 0.78);
    if (L.v === 1) for (let i = 0; i < 3; i++) { const s = seg(t, i * 0.14, 0.7 + i * 0.1); if (s > 0 && s < 1) ell(g, A.x, gy, R * (0.4 + s * 1.5), R * (0.1 + s * 0.35), 2, i % 2 ? L.light : L.col, 1 - s); }
    else if (L.v === 2) { const s = ez(seg(t, 0, 0.5)); for (let y = -3; y <= 3; y++) { const w = Math.round(R * 1.5 * s * Math.sqrt(1 - (y / 3.5) ** 2)); g.fillStyle(L.dark, 0.55 * a); g.fillRect(Math.round(A.x) - w, Math.round(gy) + y, w * 2, 1); } for (let i = 0; i < 5 + L.n; i++) { const p = frac(t * 1.5 + r(i)); line(g, A.x + (r(i + 3) - 0.5) * R * 2.2, A.y - R + p * R * 1.8, A.x + (r(i + 3) - 0.5) * R * 2.2, A.y - R + p * R * 1.8 + 4, 1, L.light, a * (1 - p)); } }
    else for (let i = 0; i < 6 + L.n; i++) { const s = seg(t, r(i) * 0.25, 0.9), sd = i % 2 ? 1 : -1; blob(g, A.x + sd * R * (0.3 + s * (0.6 + r(i + 4))), gy - s * (2 + r(i + 8) * 9), 3 * (1 - s) + 1, i % 3 ? L.light : L.col, 0.85 * (1 - s)); }
    for (let i = 0; i < 3; i++) { const p = frac(t * 1.4 + i / 3), y = A.y - R * 0.8 + p * R * 1.4; line(g, A.x - 4, y - 3, A.x, y, 2, L.col, a * (1 - p)); line(g, A.x + 4, y - 3, A.x, y, 2, L.col, a * (1 - p)); }
  } }),
  speed: ({ A, R, L, d, r }) => ({ ms: 600, hit: 0.5, draw: (g, t) => {
    const a = out(t, 0.8);
    if (L.v === 1) { let px = A.x - R * 1.4, py = A.y + R * 0.8; for (let i = 1; i <= 8; i++) { if (i / 8 > seg(t, 0, 0.5)) break; const nx = A.x - R * 1.4 + i * R * 0.35, ny = A.y + (i % 2 ? -1 : 1) * R * 0.8; line(g, px, py, nx, ny, 2, i % 2 ? L.light : L.col, a); px = nx; py = ny; } }
    else if (L.v === 2) for (let j = 0; j < 34; j++) { const u = j / 34; if (u > seg(t, 0, 0.6)) break; const th = u * TAU * 2.5 + t * 6; sq(g, A.x + Math.cos(th) * R * (1.2 - u * 0.5), A.y + R * 0.9 - u * R * 2.4, Math.sin(th) > 0 ? 3 : 1, Math.sin(th) > 0 ? L.light : L.col, a); }
    for (let i = 0; i < 6 + L.n; i++) { const p = frac(t * 2 + r(i)), y = A.y + (r(i + 2) - 0.5) * R * 2.2, x = A.x + d * (R * 1.6 - p * R * 3.2); line(g, x, y, x + d * (6 + r(i + 5) * 8), y, 1 + (i % 2), i % 3 ? L.light : W, a * Math.sin(p * Math.PI) * (L.v ? 0.6 : 1)); }
  } }),
  power: ({ A, R, L, r }) => ({ ms: 680, hit: 0.5, draw: (g, t) => {
    const a = out(t, 0.8) * seg(t, 0, 0.1);
    if (L.v === 1) for (let i = 0; i < 8 + L.n; i++) { const th = i / (8 + L.n) * TAU + t * 5, rad = R * (0.6 + seg(t, 0, 0.7) * 1.1); plus(g, A.x + Math.cos(th) * rad, A.y + Math.sin(th) * rad * 0.8, i % 2 ? 1 : 2, i % 2 ? L.light : L.col, a); }
    else if (L.v === 2) for (let i = 0; i < 6 + L.n; i++) { const x = A.x + (i % 2 ? 1 : -1) * R * (0.9 + r(i) * 0.6), p = frac(t * 1.6 + r(i + 3)), h = R * (0.8 + r(i + 6)); line(g, x, A.y + R * 0.9 - p * h, x, A.y + R * 0.9 - p * h - 6, 2, i % 3 ? L.col : L.light, a * (1 - p), 1); }
    for (let i = 0; i < 3; i++) { const p = frac(t * 1.5 + i / 3), y = A.y + R * 0.7 - p * R * 1.8, w = R * (0.5 + (L.v === 0 ? 0.3 : 0)); line(g, A.x - w, y + w * 0.6, A.x, y, 2, i % 2 ? L.light : L.col, a * (1 - p) * (L.v ? 0.7 : 1)); line(g, A.x + w, y + w * 0.6, A.x, y, 2, i % 2 ? L.light : L.col, a * (1 - p) * (L.v ? 0.7 : 1)); }
  } }),
};

/** The move's type drawn as its own weather around the action: embers, droplets, crystals, leaves, spores, cracks ...
 *  Every move also varies it by its own count and seed, so two moves of one type still do not look alike. */
function aura(g: Gfx, t: number, c: Ctx, hit: number) {
  const { A, R, L, r, d } = c, a = Math.min(seg(t, 0, 0.14), out(t, 0.78)), n = 7 + L.n * 2 + Math.round(L.pow * 7), gy = A.y + R * 0.9, after = seg(t, hit, Math.min(1, hit + 0.3));
  if (a <= 0.02) return;
  switch (L.type) {
    case 'Fire': {
      for (let i = 0; i < 5 + L.n; i++) { const x = A.x + (i - (4 + L.n) / 2) * R * 0.42, h = R * (0.5 + r(i + 60) * 0.7) * (0.7 + 0.3 * Math.sin(t * 40 + i * 2)) * (0.4 + 0.6 * after); tooth(g, x, gy - h, 5, h, -1, 0xff7a2e, a * 0.8); tooth(g, x, gy - h * 0.6, 3, h * 0.6, -1, 0xffe27a, a * 0.9); }
      for (let i = 0; i < n; i++) { const p = frac(t * 1.6 + r(i)), x = A.x + (r(i + 9) - 0.5) * R * 2.8 + Math.sin(p * 7 + i) * 3; sq(g, x, gy - p * R * 3, p < 0.5 ? 2 : 1, i % 3 === 0 ? 0xffe27a : i % 3 === 1 ? L.col : 0xff5a26, a * (1 - p)); } break; }
    case 'Water': {
      for (let i = 0; i < 3; i++) { const p = frac(t * 1.4 + i / 3); ell(g, A.x, gy, R * (0.4 + p * 1.7), R * (0.12 + p * 0.42), 1, i % 2 ? L.light : L.col, a * (1 - p)); }
      for (let i = 0; i < n; i++) { const p = frac(after * 1.2 + r(i) * 0.5), x = A.x + (r(i + 9) - 0.5) * R * 3.2 * p, y = gy - Math.sin(p * Math.PI) * R * (0.8 + r(i + 5) * 1.6); if (after > 0) { sq(g, x, y, 2, i % 3 ? L.col : L.light, a); sq(g, x, y - 2, 1, W, a * 0.8); } } break; }
    case 'Ice': {
      for (let i = 0; i < n; i++) { const tw = Math.sin(t * 22 + i * 1.9), x = A.x + (r(i) - 0.5) * R * 3.2, y = A.y + (r(i + 9) - 0.5) * R * 2.4; if (tw > 0.2) plus(g, x, y, i % 3 ? 1 : 2, i % 2 ? W : L.light, a * tw); }
      for (let i = 0; i < n; i++) { const p = frac(t * 0.9 + r(i + 30)); sq(g, A.x + (r(i + 40) - 0.5) * R * 3.4 + Math.sin(p * 5 + i) * 2, A.y - R * 1.6 + p * R * 2.6, 1, W, a * 0.8 * (1 - p)); }
      for (let i = 0; i < 4 + L.n; i++) { const x = A.x + (i - (3 + L.n) / 2) * R * 0.5, h = R * (0.3 + r(i + 70) * 0.6) * after; tooth(g, x, gy - h, 3, h, -1, i % 2 ? W : L.light, a * 0.85); } break; }
    case 'Wind': {
      for (let i = 0; i < 4 + (L.n >> 1); i++) { const th = t * (7 + i) * d + i * 1.7; ell(g, A.x, A.y - R * 0.2 + i * 2, R * (1.1 + i * 0.36), R * (0.42 + i * 0.15), 1, i % 2 ? W : L.light, a * 0.75, th, th + 1.3); }
      for (let i = 0; i < n; i++) { const p = frac(t * 2.2 + r(i)), x = A.x - d * R * 2 + d * p * R * 4, y = A.y + (r(i + 9) - 0.5) * R * 2.4 + Math.sin(p * 6 + i) * 3; sq(g, x, y, 1, W, a * (1 - p) * 0.8); } break; }
    case 'Ground': {
      for (let i = 0; i < n; i++) { const p = frac(after * 1.1 + r(i) * 0.4), x = A.x + (r(i + 9) - 0.5) * R * 3.4 * (0.3 + p), y = gy - Math.abs(Math.sin(p * Math.PI)) * R * (0.5 + r(i + 5) * 1.3); if (after > 0) sq(g, x, y, i % 3 ? 2 : 3, i % 2 ? L.dark : L.col, a); }
      for (let i = 0; i < 6; i++) { const p = frac(t * 1.2 + i / 6); blob(g, A.x + (i - 2.5) * R * 0.5, gy - p * 5, 2 + p * 3, L.light, a * 0.35 * (1 - p)); } break; }
    case 'Plant': {
      for (let i = 0; i < n; i++) { const p = frac(t * 0.9 + r(i)), x = A.x - d * R * 1.6 + d * p * R * 3.2 + Math.sin(p * 9 + i) * 4, y = A.y - R * 1.2 + p * R * 2 + Math.cos(p * 7 + i) * 3, flip = Math.sin(p * 14 + i) > 0; if (flip) diamond(g, x, y, 2, i % 2 ? 0x9be36a : L.col, a * (1 - p * 0.6)); else line(g, x - 2, y, x + 2, y, 1, i % 2 ? 0x5fae3c : L.dark, a * (1 - p * 0.6)); }
      for (let i = 0; i < 3 + (L.n >> 1); i++) { const x = A.x + (i - 1 - (L.n >> 2)) * R * 0.7, h = R * (0.6 + r(i + 70) * 0.7) * after; line(g, x, gy, x + Math.sin(i + t * 5) * 3, gy - h, 2, 0x4f9a34, a, 1); if (after > 0.6) diamond(g, x + Math.sin(i + t * 5) * 3, gy - h, 2, 0x9be36a, a); } break; }
    case 'Fungus': {
      for (let i = 0; i < n + 4; i++) { const p = frac(t * 0.7 + r(i)), x = A.x + (r(i + 9) - 0.5) * R * 3.2 + Math.sin(p * 6 + i * 2) * 4, y = gy - p * R * 2.6, glow = Math.sin(t * 16 + i) > 0.3; sq(g, x, y, i % 4 ? 1 : 2, glow ? L.light : L.col, a * (1 - p * 0.7)); if (i % 5 === 0) ell(g, x, y, 3, 3, 1, L.light, a * 0.35 * (1 - p)); }
      for (let i = 0; i < 3; i++) { const x = A.x + (i - 1) * R * 0.8, h = R * 0.5 * after; line(g, x, gy, x, gy - h, 1, L.light, a); if (after > 0.5) ell(g, x, gy - h, 3, 1.6, 1, L.col, a, Math.PI, TAU); } break; }
    case 'Poison': {
      for (let i = 0; i < n; i++) { const p = frac(t * 1.1 + r(i)), x = A.x + (r(i + 9) - 0.5) * R * 2.8 + Math.sin(p * 5 + i) * 2, y = gy - p * R * 2.4, rad = 1.5 + r(i + 5) * 2.5; if (p < 0.82) { ell(g, x, y, rad, rad, 1, i % 2 ? L.col : L.light, a); sq(g, x - rad * 0.4, y - rad * 0.4, 1, W, a * 0.8); } else plus(g, x, y, 1, L.light, a * (1 - seg(p, 0.82, 1))); }
      for (let i = 0; i < 5; i++) { const x = A.x + (i - 2) * R * 0.5; line(g, x, A.y - R * 0.2, x, A.y - R * 0.2 + R * 0.9 * after * (0.5 + r(i + 80) * 0.5), 2, L.dark, a * 0.7, 1); } break; }
    case 'Bug': {
      for (let i = 0; i < n + 4; i++) { const on = frac(t * 9 + r(i)) < 0.34, x = A.x + (r(i + 9) - 0.5) * R * 3.2 + Math.sin(t * 30 + i) * 2, y = A.y + (r(i + 5) - 0.5) * R * 2.2 + Math.cos(t * 26 + i) * 2; if (on) { line(g, x - 2, y - 1, x, y, 1, L.light, a); line(g, x, y, x + 2, y - 1, 1, L.light, a); } else sq(g, x, y, 1, L.dark, a * 0.7); }
      for (let i = 0; i < 2; i++) { const th = t * 14 + i * Math.PI; ell(g, A.x, A.y, R * 1.5, R * 0.7, 1, L.col, a * 0.5, th, th + 0.9); } break; }
    case 'Fang': {
      for (let i = 0; i < n; i++) { const th = r(i) * TAU, r0 = R * (0.5 + after * (0.8 + r(i + 5))), len = 3 + r(i + 9) * 4; if (after > 0 && after < 1) line(g, A.x + Math.cos(th) * r0, A.y + Math.sin(th) * r0 * 0.8, A.x + Math.cos(th) * (r0 + len), A.y + Math.sin(th) * (r0 + len) * 0.8, 1, i % 3 ? W : 0xd8433a, a * (1 - after)); }
      for (let i = 0; i < 3; i++) { const p = seg(t, hit - 0.12 + i * 0.05, hit + 0.1 + i * 0.05); if (p > 0 && p < 1) line(g, A.x - R * 1.2 * d + i * 3, A.y - R + i * 4, A.x - R * 1.2 * d + i * 3 + d * R * 2.2 * p, A.y - R + i * 4 + R * 1.6 * p, 1, 0xd8433a, a * 0.7); } break; }
    case 'Armor': {
      for (let i = 0; i < n; i++) { const th = i / n * TAU + t * 2, tw = Math.sin(t * 26 + i * 2.3); if (tw > 0.1) plus(g, A.x + Math.cos(th) * R * 1.5, A.y + Math.sin(th) * R * 0.9, 1, i % 2 ? W : L.light, a * tw); }
      for (let i = 0; i < n; i++) { const p = after, th = r(i) * TAU, sp = R * (1 + r(i + 5) * 1.4); if (p > 0 && p < 1) { const x = A.x + Math.cos(th) * sp * p, y = A.y + Math.sin(th) * sp * p * 0.7 + p * p * R * 1.2; line(g, x, y, x - Math.cos(th) * 3, y - Math.sin(th) * 3, 1, i % 2 ? 0xffe9a8 : W, a * (1 - p)); } }
      break; }
    case 'Titan': {
      for (let i = 0; i < 5 + L.n; i++) { const th = Math.PI + (i + 0.5) / (5 + L.n) * Math.PI + (r(i) - 0.5) * 0.3, len = R * (1.2 + r(i + 5) * 1.2) * after; let px = A.x, py = gy; for (let k = 1; k <= 4; k++) { const qx = A.x + Math.cos(th) * len * k / 4 + (r(i * 7 + k) - 0.5) * 4, qy = gy - Math.abs(Math.sin(th)) * len * 0.22 * k / 4 + (k % 2 ? 1 : -1); if (after > 0) line(g, px, py, qx, qy, k < 3 ? 2 : 1, L.dark, a); px = qx; py = qy; } }
      for (let i = 0; i < n; i++) { const p = after, x = A.x + (r(i + 9) - 0.5) * R * 3.6, y = gy - Math.sin(p * Math.PI) * R * (0.6 + r(i + 5) * 1.5); if (p > 0 && p < 1) { sq(g, x, y, i % 2 ? 3 : 2, i % 3 ? L.col : L.dark, a); } }
      for (let i = 0; i < 7; i++) { const p = frac(after * 0.9 + i / 7); if (after > 0) blob(g, A.x + (i - 3) * R * 0.55, gy - p * 7, 3 + p * 3, L.light, a * 0.3 * (1 - p)); } break; }
    case 'Swift': {
      for (let i = 0; i < n + 3; i++) { const p = frac(t * 3 + r(i)), y = A.y + (r(i + 9) - 0.5) * R * 2.6, x = A.x - d * R * 2.6 + d * p * R * 5.2, len = 6 + r(i + 5) * 10; line(g, x, y, x - d * len, y, 1, i % 3 ? W : L.light, a * (1 - Math.abs(p - 0.5) * 1.6)); }
      for (let i = 0; i < 3; i++) { const p = seg(t, hit - 0.2 + i * 0.06, hit + i * 0.06); if (p > 0 && p < 1) ell(g, A.x - d * R * (1.4 - p * 1.4), A.y, 3, R * 0.9, 1, L.col, a * (1 - p) * 0.7, -1.2, 1.2); } break; }
    default: { // Primordial and anything new: slow motes circling on two tilted rings, with a faint halo
      for (let i = 0; i < n; i++) { const th = i / n * TAU + t * 5 * (i % 2 ? 1 : -1), rx = R * (1.3 + (i % 2) * 0.5), ry = R * (0.5 + (i % 2) * 0.5); sq(g, A.x + Math.cos(th) * rx, A.y + Math.sin(th) * ry, 2, i % 3 ? L.light : W, a); sq(g, A.x + Math.cos(th - 0.25) * rx, A.y + Math.sin(th - 0.25) * ry, 1, L.col, a * 0.6); }
      ell(g, A.x, A.y, R * (1 + 0.2 * Math.sin(t * 12)), R * (1 + 0.2 * Math.sin(t * 12)), 1, L.col, a * 0.4); }
  }
}

/** The blow itself: a white flash, two shock rings, sparks thrown outward, a ripple along the ground and chunks that fall in the move's colours. Bigger for harder moves. */
function impact(scene: Phaser.Scene, L: MoveLook, A: Pt, R: number, r: (i: number) => number) {
  const n = 8 + Math.round(L.pow * 10) + (L.sig ? 6 : 0), gy = A.y + R * 0.9, k = 0.8 + L.pow * 0.5 + (L.sig ? 0.25 : 0), calm = G.options.reducedFlashing;
  return run(scene, 420, (g, t) => { const a = 1 - t;
    if (t < 0.2 && !calm) { diamond(g, A.x, A.y, R * k * (0.4 + t * 3.2), W, 0.85 * (1 - t / 0.2)); }
    ell(g, A.x, A.y, R * k * (0.4 + ez(t) * 1.9), R * k * (0.3 + ez(t) * 1.3), 2, L.col, a); ell(g, A.x, A.y, R * k * (0.2 + ez(t) * 1.3), R * k * (0.15 + ez(t) * 0.9), 1, L.light, a);
    ell(g, A.x, gy, R * k * (0.6 + t * 1.8), R * k * (0.14 + t * 0.34), 1, L.dark, a * 0.7);
    for (let i = 0; i < n; i++) { const th = i / n * TAU + r(i + 90) * 0.5, r0 = R * k * (0.3 + ez(t) * (1.2 + r(i + 91) * 0.9)), len = (3 + L.pow * 5) * a; line(g, A.x + Math.cos(th) * r0, A.y + Math.sin(th) * r0 * 0.8, A.x + Math.cos(th) * (r0 + len), A.y + Math.sin(th) * (r0 + len) * 0.8, 1, i % 2 ? W : L.light, a); }
    for (let i = 0; i < n; i++) { const th = r(i + 100) * TAU, sp = R * k * (0.9 + r(i + 101) * 1.5), x = A.x + Math.cos(th) * sp * t, y = A.y + Math.sin(th) * sp * t * 0.7 - R * 0.5 * t + R * 1.6 * t * t; if (y < gy + 2) sq(g, x, y, i % 3 ? 2 : 3, i % 3 === 0 ? L.light : i % 3 === 1 ? L.col : L.dark, a * 1.2); }
    if (L.sig) for (let j = -2; j <= 2; j++) { const h = R * 3.4 * (1 - t * 0.3), w = j === 0 ? 3 : 2; line(g, A.x + j * 4, gy, A.x + j * 4, gy - h * (1 - Math.abs(j) * 0.18), w, j === 0 ? W : L.light, a * (calm ? 0.4 : 0.75) * (1 - Math.abs(j) * 0.28), 1); }
  }, FX_DEPTH + 2);
}

function run(scene: Phaser.Scene, ms: number, draw: (g: Gfx, t: number) => void, depth = FX_DEPTH + 1) {
  const g = scene.add.graphics().setDepth(depth), o = { t: 0 };
  return new Promise<void>(res => scene.tweens.add({ targets: o, t: 1, duration: ms, onUpdate: () => { g.clear(); draw(g, o.t); }, onComplete: () => { g.destroy(); res(); } }));
}
const wait = (scene: Phaser.Scene, ms: number) => new Promise<void>(res => scene.time.delayedCall(ms, () => res()));
const seeded = (L: MoveLook) => { const s = (L.col % 997) * 0.37 + L.n * 3.1 + L.fin * 7.7 + L.v * 1.3 + L.ang; return (i: number) => frac(Math.sin(i * 127.1 + s * 311.7) * 43758.5453); };

/** The finishing touch each move ends on. */
function finish(scene: Phaser.Scene, L: MoveLook, A: Pt, R: number) {
  return run(scene, 260, (g, t) => { const a = 1 - t;
    if (L.fin === 0) ell(g, A.x, A.y, R * (0.4 + t * 1.2), R * (0.4 + t * 1.2), 2, L.light, a);
    else if (L.fin === 1) { line(g, A.x - R * 1.4 * t, A.y, A.x + R * 1.4 * t, A.y, 2, W, a, 1); line(g, A.x, A.y - R * 1.4 * t, A.x, A.y + R * 1.4 * t, 2, W, a, 1); }
    else if (L.fin === 2) star(g, A.x, A.y, 6, R * (0.5 + t * 0.6), R * (0.9 + t * 0.9), 2, L.light, a, L.ang);
    else if (L.fin === 3) for (let i = 0; i < 5; i++) blob(g, A.x + (i - 2) * R * 0.5 * (1 + t), A.y + R * 0.8 - t * (3 + (i % 2) * 4), 3 * a + 1, L.light, 0.8 * a);
    else if (L.fin === 4) { ell(g, A.x, A.y, R * (0.3 + t * 1.3), R * (0.2 + t * 0.6), 2, L.light, a); ell(g, A.x, A.y, R * (0.2 + t * 0.9), R * (0.3 + t * 1.2), 2, L.col, a); }
    else star(g, A.x, A.y, 8, R * 0.3, R * (0.6 + t * 1.1), 2, W, a, Math.PI / 8); }, FX_DEPTH + 2);
}

let dim: Phaser.GameObjects.Rectangle | null = null;
/** Charge-up for an organism's own special move: the field darkens and power gathers on the attacker. */
export async function chargeFx(scene: Phaser.Scene, L: MoveLook, at: Pt) {
  const R = 15 * L.size, r = seeded(L);
  dim?.destroy(); dim = scene.add.rectangle(120, 80, 240, 160, 0x06040a, 1).setDepth(3).setAlpha(0); scene.tweens.add({ targets: dim, alpha: 0.4, duration: 220 });
  await run(scene, 430, (g, t) => { const gy = at.y + R * 0.9;
    for (let i = 0; i < 2; i++) { const p = frac(t * 1.5 + i / 2); ell(g, at.x, gy, R * (1.9 - 1.3 * p), R * (0.55 - 0.35 * p), 2, i ? L.light : L.col, p); }
    for (let i = 0; i < 14; i++) { const p = seg(t, r(i) * 0.4, 0.6 + r(i) * 0.4), th = r(i + 20) * TAU + p * 2.5, rad = R * 2.6 * (1 - p); if (p > 0 && p < 1) sq(g, at.x + Math.cos(th) * rad, at.y + Math.sin(th) * rad * 0.8, 3 - p * 2, i % 3 ? L.col : L.light); }
    for (let i = 0; i < 7; i++) { const p = frac(t * 2 + r(i + 40)), x = at.x + (r(i + 50) - 0.5) * R * 2.4; line(g, x, gy - p * R * 2.6, x, gy - p * R * 2.6 - 7, 1 + (i % 2), i % 2 ? W : L.light, (1 - p) * seg(t, 0, 0.15)); }
    if (t > 0.75) star(g, at.x, at.y, 10, R * 0.4, R * (0.6 + seg(t, 0.75, 1) * 1.6), 2, W, 1 - seg(t, 0.8, 1)); });
}

/** Play a move's own animation. `contact` resolves when the blow lands; `done` when the picture has cleared. */
export function moveFx(scene: Phaser.Scene, L: MoveLook, from: Pt, to: Pt): { contact: Promise<void>; done: Promise<void> } {
  const self = L.cat === 'Display', A = self ? from : to, R = 15 * L.size, d = to.x >= from.x ? 1 : -1;
  const c: Ctx = { f: from, o: to, A, d, L, R, r: seeded(L) }, M = MOTIFS[L.motif](c), ms = M.ms * L.pace * (L.sig ? 1.22 : 1);
  // the field dims a little behind every move so its colours stand out (all inside the battle picture)
  if (!dim || !dim.scene) { dim = scene.add.rectangle(120, 80, 240, 160, 0x06040a, 1).setDepth(3).setAlpha(0); scene.tweens.add({ targets: dim, alpha: self ? 0.14 : 0.2 + L.pow * 0.12, duration: 140 }); }
  const main = run(scene, ms, (g, t) => { aura(g, t, c, M.hit); M.draw(g, t); });
  const contact = (async () => {
    await wait(scene, ms * M.hit);
    if (!self) impact(scene, L, A, R, c.r);
    finish(scene, L, A, R);
    if (self && L.onFoe) await run(scene, 240, (g, t) => { for (let i = 0; i < 3; i++) { const p = clamp(t * 1.3 - i * 0.15); if (p > 0 && p < 1) ell(g, lerp(from.x, to.x, p), lerp(from.y, to.y, p), 3 + p * 4, 5 + p * 6, 2, i % 2 ? L.light : L.col, 1 - p * 0.5); } });
    if (L.sig) { // the big finish: rays, a second ring and a shower in the move's type
      burst(scene, A.x, A.y, L.type, 10, 1.2);
      run(scene, 420, (g, t) => { star(g, A.x, A.y, 12 + L.n * 2, R * (0.5 + t * 0.8), R * (1.2 + t * 1.6), 2, t < 0.3 ? W : L.light, 1 - t, L.ang + t * 0.4); ell(g, A.x, A.y, R * (0.6 + t * 2), R * (0.4 + t * 1.3), 2, L.col, 1 - t); ell(g, A.x, A.y, R * (0.3 + t * 1.4), R * (0.2 + t * 0.9), 2, W, 1 - t); }, FX_DEPTH + 2);
    }
  })();
  const done = Promise.all([main, contact]).then(() => { if (dim) { const dm = dim; dim = null; scene.tweens.add({ targets: dm, alpha: 0, duration: 260, onComplete: () => dm.destroy() }); } });
  return { contact, done };
}
