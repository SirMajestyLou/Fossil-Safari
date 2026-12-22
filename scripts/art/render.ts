// Draws any species from its spec, auto-fitted into a square frame. Smooth path: no quantising, no dithering.
import { pixelate } from './pixel';
import { createCanvas, type Canvas } from '@napi-rs/canvas';
import { type Ctx } from './lib';
import { SPEC } from './species';
import { skinOf, skinRelief, SKIN_LOOK, type Skin } from './skin';
import { LOOKS } from './looks';
import { applyCoat } from './coat';
import * as A from './plans-a';
import * as B from './plans-b';
import * as C from './plans-c';
import * as D from './plans-d';
import * as E from './plans-e';
import * as F from './plans-f';
import * as Gp from './plans-g';
import * as Hp from './plans-h';
import * as Ip from './plans-i';
import * as Jp from './plans-j';
import * as Kp from './plans-k';
import * as Lp from './plans-l';
import * as Mp from './plans-m';
import * as Np from './plans-n';
import * as Op from './plans-o';
import * as Pp from './plans-p';
import * as Qp from './plans-q';
import { ID } from './geom';
const PLANS: Record<string, (x: Ctx, st: number, s: any) => void> = {
  theropod: A.theropod, sauropod: A.sauropod, ornithopod: A.ornithopod, quadDino: A.quadDino, sprawler: A.sprawler,
  mammal: B.mammal, bird: B.bird, pterosaur: B.pterosaur, bat: B.bat, marine: B.marine, fish: B.fish,
  arthropod: C.arthropod, plant: C.plant, ...D.PLANS, ...E.PLANS, ...F.PLANS, ...Gp.PLANS, ...Hp.PLANS, ...Ip.PLANS, ...Jp.PLANS, ...Kp.PLANS, ...Lp.PLANS, ...Mp.PLANS, ...Np.PLANS, ...Op.PLANS, ...Pp.PLANS, ...Qp.PLANS,
};
export const hasSpec = (id: string) => !!SPEC[id] && !!PLANS[SPEC[id].p];
/** The spec for one life stage: the species' own spec, then its look for all stages, then that stage's own changes. */
export function specFor(id: string, st: number) { const s = SPEC[id], L = LOOKS[id]; return L ? { ...s, ...(L.all ?? {}), ...(L.S?.[st] ?? {}) } : s; }
export function drawSpecies(x: Ctx, id: string, st: number, plain = false) {
  const s0 = SPEC[id]; if (!s0 || !PLANS[s0.p]) throw new Error(`no creature art for "${id}"`);
  const s = specFor(id, st); PLANS[s.p](x, st, s);
  const L = LOOKS[id], coat = L?.S?.[st]?.coat ?? L?.coat;
  if (!plain && coat?.length && !s.ownCoat) applyCoat(x, coat, measure(id, st), id + st);
}
const BOX = new Map<string, number[]>();
/** Bounding box of a stage drawing in plan units, measured from a test render. */
export function measure(id: string, st: number) {
  const key = id + st; if (BOX.has(key)) return BOX.get(key)!;
  const S = 2, W = 900, H = 640, OX = 340, OY = 420, c = createCanvas(W, H), x = c.getContext('2d') as unknown as Ctx;
  x.translate(OX, OY); x.scale(S, S); drawSpecies(x, id, st, true);
  const d = c.getContext('2d').getImageData(0, 0, W, H).data; let a = W, b = H, e = -1, f = -1;
  for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) if (d[(y * W + X) * 4 + 3] > 40) { if (X < a) a = X; if (X > e) e = X; if (y < b) b = y; if (y > f) f = y; }
  if (e < 0) throw new Error(`creature art for "${id}" stage ${st} drew nothing`);
  const r = [(a - OX) / S, (b - OY) / S, (e + 1 - OX) / S, (f + 1 - OY) / S]; BOX.set(key, r); return r;
}
/** Daylight on the finished drawing: light from above and in front, a shaded belly and far side, and a fine grain so skin and
 *  fur do not look like flat fills. Applied inside the silhouette only. This is what gives the bodies weight. */
function light(c: Canvas, skin: Skin = 'none', seed = 1, grain = 1) {
  const w = c.width, h = c.height, g = c.getContext('2d'), d = g.getImageData(0, 0, w, h), p = d.data;
  // per column: top and bottom of the body, to shade each part by its own height
  const top = new Int32Array(w).fill(-1), bot = new Int32Array(w).fill(-1); let x0 = w, x1 = 0;
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (p[(y * w + x) * 4 + 3] > 128) { if (top[x] < 0) top[x] = y; bot[x] = y; if (x < x0) x0 = x; if (x > x1) x1 = x; }
  let s = 12345; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (p[i + 3] < 8 || top[x] < 0) continue;
    const t = (y - top[x]) / Math.max(8, bot[x] - top[x]), u = (x - x0) / Math.max(1, x1 - x0);
    let k = 1.16 - 0.5 * t * t - 0.1 * (1 - u); // bright back, dark belly, far (tail) end slightly darker
    if (t < 0.12) k += 0.12 * (1 - t / 0.12); // rim of sky light along the top line
    k *= 0.97 + rnd() * 0.06;
    const warm = k > 1 ? (k - 1) * 30 : 0, cool = k < 1 ? (1 - k) * 22 : 0;
    p[i] = Math.max(0, Math.min(255, p[i] * k + warm - cool * 0.6)); p[i + 1] = Math.max(0, Math.min(255, p[i + 1] * k + warm * 0.7 - cool * 0.3)); p[i + 2] = Math.max(0, Math.min(255, p[i + 2] * k + cool * 0.5)); }
  // 0.7.0 "epic" finish: treat the silhouette as a rounded relief (blurred alpha = height), light it from the upper left with a
  // soft highlight, add a warm rim on the lit edge and a cool bounce on the far edge, then deepen colour and contrast.
  const R = Math.max(3, Math.round(w * 0.028)), Hh = new Float32Array(w * h), tmp = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) Hh[i] = p[i * 4 + 3] / 255;
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) { let acc = 0; for (let x = -R; x < w; x++) { if (x + R < w) acc += Hh[y * w + x + R]; if (x - R - 1 >= 0) acc -= Hh[y * w + x - R - 1]; if (x >= 0) tmp[y * w + x] = acc / (2 * R + 1); } }
    for (let x = 0; x < w; x++) { let acc = 0; for (let y = -R; y < h; y++) { if (y + R < h) acc += tmp[(y + R) * w + x]; if (y - R - 1 >= 0) acc -= tmp[(y - R - 1) * w + x]; if (y >= 0) Hh[y * w + x] = acc / (2 * R + 1); } }
  }
  const L = [-0.48, -0.66, 0.58], HV = [-0.3, -0.42, 0.86], gain = R * 2.2;
  // skin relief: fine height detail (scales, fur, feathers, hide...) lit together with the body's roundness
  const SK = SKIN_LOOK[skin], B = skinRelief(skin, w, h, seed, grain); let bm = 0, bn = 0;
  for (let i = 0; i < w * h; i++) if (p[i * 4 + 3] > 128) { bm += B[i]; bn++; } bm = bn ? bm / bn : 0.5;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = (y * w + x) * 4; if (p[i + 3] < 8) continue;
    const lum = 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2], wt = Math.min(1, Math.max(0, (238 - lum) / 26)) * Math.min(1, Math.max(0, (lum - 26) / 22)); // teeth, tusks, eye whites and outlines stay clean
    const ba = SK.amp * wt * (w / 512) * 1.25;
    let nx = -(Hh[y * w + x + 1] - Hh[y * w + x - 1]) * gain - (B[y * w + x + 1] - B[y * w + x - 1]) * ba, ny = -(Hh[(y + 1) * w + x] - Hh[(y - 1) * w + x]) * gain - (B[(y + 1) * w + x] - B[(y - 1) * w + x]) * ba, nz = 1; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
    const dif = nx * L[0] + ny * L[1] + nz * L[2], spec = Math.pow(Math.max(0, nx * HV[0] + ny * HV[1] + nz * HV[2]), 14) * 0.2 * SK.spec, edge = 1 - Math.min(1, Math.max(0, (Hh[y * w + x] - 0.5) * 3.2));
    const k = (0.74 + 0.5 * Math.max(-0.2, dif) + spec) * (1 + SK.ao * wt * (B[y * w + x] - bm) * 2), rimW = edge * Math.max(0, -(nx * 0.6 + ny * 0.8)) * 46, rimC = edge * Math.max(0, nx * 0.75 + ny * 0.5) * 26;
    let r = p[i] * k + rimW + rimC * 0.25, gg = p[i + 1] * k + rimW * 0.82 + rimC * 0.55, b = p[i + 2] * k + rimW * 0.45 + rimC;
    const m = (r + gg + b) / 3; r = m + (r - m) * 1.2; gg = m + (gg - m) * 1.2; b = m + (b - m) * 1.2; // richer colour
    const cv = (v: number) => { const t = Math.max(0, Math.min(1, v / 255)); return 255 * (t + 0.16 * (t - 0.5) * (1 - Math.abs(2 * t - 1))); }; // gentle S-curve
    p[i] = Math.max(0, Math.min(255, cv(r))); p[i + 1] = Math.max(0, Math.min(255, cv(gg))); p[i + 2] = Math.max(0, Math.min(255, cv(b))); }
  g.putImageData(d, 0, 0);
}
const STAGE_SCALE = [0.72, 0.86, 1];
/** Young animals have finer skin texture. */
const GRAIN = [0.8, 0.9, 1];
/** Transparent padding kept on every side of a frame (at 256px) so smooth sampling and scaling never bleed between frames. */
export const PAD = 10;
const SS = 2; // supersampling
/** Soft dark contour behind a drawing: the silhouette, tinted and spread by r pixels. */
function contour(src: Canvas, r: number, col: string, alpha: number) {
  const w = src.width, h = src.height, sil = createCanvas(w, h), sx = sil.getContext('2d');
  sx.drawImage(src as never, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = col; sx.fillRect(0, 0, w, h);
  const out = createCanvas(w, h), ox = out.getContext('2d'); ox.globalAlpha = alpha;
  for (const k of [1, 0.55]) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ox.drawImage(sil as never, Math.cos(a) * r * k, Math.sin(a) * r * k); }
  ox.globalAlpha = 1; ox.drawImage(src as never, 0, 0); return out;
}
/** Sprite facing right; the adult fills the frame, younger stages are smaller, feet near the bottom edge (PAD above it). */
export function speciesSprite(id: string, st: number, size: number, idMode = false) {
  const pad = PAD * size / 256, inner = size - pad * 2;
  const [ax0, ay0, ax1, ay1] = measure(id, 2), aw = ax1 - ax0, ah = ay1 - ay0;
  const [x0, y0, x1, y1] = measure(id, st), bw = x1 - x0, bh = y1 - y0;
  const k = Math.min(inner / Math.max(aw, ah) * STAGE_SCALE[st], inner / Math.max(bw, bh));
  const big = createCanvas(size * SS, size * SS), x = big.getContext('2d') as unknown as Ctx;
  x.scale(SS, SS); x.translate((size - bw * k) / 2 - x0 * k, size - pad - bh * k - y0 * k); x.scale(k, k); x.lineJoin = 'round';
  if (idMode) { ID.on = true; ID.depth = 0; ID.prop = 0; try { drawSpecies(x, id, st, true); } finally { ID.on = false; } const o = createCanvas(size, size), g = o.getContext('2d'); g.imageSmoothingEnabled = true; g.drawImage(big as never, 0, 0, size, size); return o; }
  drawSpecies(x, id, st);
  light(big, (process.env.NOSKIN ? 'none' : skinOf(id)), 1 + (id.length * 31 + id.charCodeAt(0) * 7 + id.charCodeAt(id.length - 1)) % 997, GRAIN[st]);
  const lined = contour(big, size * SS / 256 * 1.0, '#140d08', 0.3);
  const out = createCanvas(size, size), o = out.getContext('2d'); o.imageSmoothingEnabled = true; o.imageSmoothingQuality = 'high'; o.drawImage(lined as never, 0, 0, size, size);
  return pixelate(out, Number(process.env.CPIX ?? 1), { step: 6, dark: 50, colors: 96 }); // realistic drawing, then a crisp pixel finish (the player picked "Realistic but pixel art")
}
/** High-quality reduction of a frame (repeated halving), for the small-icon atlas. */
export function shrink(c: Canvas, size: number) {
  let cur = c; while (cur.width / 2 >= size) { const n = createCanvas(cur.width / 2, cur.height / 2), x = n.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(cur as never, 0, 0, n.width, n.height); cur = n; }
  if (cur.width !== size) { const n = createCanvas(size, size), x = n.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(cur as never, 0, 0, size, size); cur = n; }
  return cur;
}
