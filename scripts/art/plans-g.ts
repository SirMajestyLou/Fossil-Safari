// Parametric body plans, part G: low-slung walkers: early tetrapods, amphibians, sail-backs and other synapsids, early reptiles, big lizards.
import type { Ctx } from './lib';
import { rng, shade } from './lib';
import { tube, poly, ell, tubeLoop, part, clipTo, stroke, horn, dot, tri, ramp, IVORY, HORN, CLAW, type TubePt, type Pt } from './geom';
import { kit, headAt, pattern, type Spec } from './plans-a';
import { hair } from './plans-d';
import { dinoHead, markings, scaly } from './plans-e';

const G = 60;
export function crawler(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), ad = [0.5, 0.78, 1][st];
  const L = s.L ?? 26, b = s.bulk ?? 1, h = (s.h ?? 9) * [0.9, 0.96, 1][st], TL = s.tail ?? 30, lw = (s.legW ?? 2.6), R0 = 7 * b;
  const by = G - h - R0, hipX = 44 - L / 2, shX = hipX + L, slope = s.slope ?? 0, sy = by - slope;
  const nl = s.neck ?? 5, na = s.neckA ?? 0.2, nx = shX + 5 * b + Math.cos(na) * nl, ny = sy - 1 - Math.sin(na) * nl, skin = s.skin ?? 'scaly';
  const td = s.tailDrop ?? Math.min(h + R0 - 3, 6);
  const spine: TubePt[] = [[hipX - TL, by + td, s.finTail ? 1.4 : 0.6], [hipX - TL * 0.62, by + td * 0.7, 2.2 * Math.sqrt(b)], [hipX - TL * 0.28, by + td * 0.3, 4.6 * b], [hipX, by, R0], [(hipX + shX) / 2, (by + sy) / 2 - (s.arch ?? 0.6), (s.barrel ?? 8.4) * b], [shX, sy, R0 * 0.98], [shX + 5 * b, sy - 0.6, (s.neckR ?? 5.2) * b], [nx, ny, (s.neckEnd ?? 3.8) * Math.sqrt(b)]];
  const body = tube(spine, 0.7, 0.6), bb = [hipX - TL - 3, by - 16, nx + 6, G];
  const SP = HORN.map(c => c);
  const leg = (px: number, top: number, R: string[], front: boolean, dy = 0) => {
    const w = lw * (front ? 0.92 : 1.06), kx = px + (front ? 3.2 : -2.6) * Math.min(1.4, 7 / (h + 4) + 0.5), ky = top + (G - top) * 0.46, fx = px + (front ? 1.6 : 0.6);
    if (s.fins) { part(x, tubeLoop([[px - 2, top + 1], [px + 3, top + 1.6], [px + (front ? 7 : 5), top + 5], [px + (front ? 6.4 : 4), top + 8.4], [px + (front ? 2 : 0), top + 8], [px - 1.8, top + 5]]), R === K.B ? K.A : K.AD, { lw: 0.5, fn: x => { for (let i = 0; i < 6; i++) stroke(x, K.AD[1], 0.3, [[px + 1, top + 3], [px - 1 + i * 1.5, top + 8.6]], 0.6); } }); part(x, tube([[px, top, 2.6], [px + (front ? 2.4 : 1), top + 4, 1.9]], 0.8), R, { lw: 0.45 }); return; }
    part(x, tube([[px, top, w * 1.6], [kx, ky, w * 1.08]]), R, { fn: x => { if (skin === 'fur') hair(x, K, px - 8, top - 4, px + 8, ky + 4, 1.6, 1.1, px); else scaly(x, K, [px - 8, top - 4, px + 8, G], 3); } });
    part(x, tube([[kx, ky, w * 0.98], [fx, 57 + dy, w * 0.82]], 0.4), R);
    const n = s.toes ?? 4; for (let i = 0; i < n; i++) { const a = -0.5 + i * (1.1 / (n - 1)), tx = fx + 0.6 + Math.cos(a) * (3.6 + w * 0.6), ty = 58.6 + dy + Math.sin(a) * 1.3 - 0.4; part(x, tube([[fx, 58 + dy, w * 0.5], [tx, ty, w * 0.3]], 0.6), R, { lw: 0.35 }); if (!s.noClaws) horn(x, CLAW, tx - 0.3, ty - 0.3, tx + 1, ty - 0.1, tx + 1.9, ty + 0.9, 0.9, { lw: 0.25 }); }
  };
  leg(hipX + 4.4, by + R0 * 0.3, K.D, false, -0.7); leg(shX - 3, sy + R0 * 0.3, K.D, true, -0.7);
  // sail of long back spines (Dimetrodon, Edaphosaurus)
  if (s.sail) { const n = 15, H = (s.sail as number) * ad, x0 = hipX - 3, x1 = shX + 3, P: Pt[] = [[x0, by - R0 * 0.5]]; const hgt = (t: number) => Math.sin(Math.min(1, t * 1.06) * Math.PI) ** 0.62 * H;
    for (let i = 0; i <= n; i++) { const t = i / n; P.push([x0 + (x1 - x0) * t + (t - 0.5) * 3, by - R0 * 0.8 - hgt(t) - (i % 2 ? 0.7 : 0)]); } P.push([x1, sy - R0 * 0.5]);
    const SR = s.sailC ? ramp(s.sailC) : K.A; part(x, poly(P), SR, { soft: 0.6, fn: x => { x.globalAlpha = 0.34; for (let i = 0; i < 5; i++) part(x, ell(x0 + (x1 - x0) * (0.14 + i * 0.18), by - R0 - H * 0.42, 2.2, H * 0.36), K.AD, { line: false, flat: true }); x.globalAlpha = 1;
      for (let i = 1; i < n; i++) { const t = i / n, px = x0 + (x1 - x0) * t; stroke(x, SR[1], 0.55, [[px, by - R0 * 0.6], [px + (t - 0.5) * 3, by - R0 * 0.8 - hgt(t)]], 0.7); if (s.crossbars) for (let k = 1; k < 5; k++) { const yy = by - R0 * 0.8 - hgt(t) * k / 5; stroke(x, SR[0], 0.7, [[px + (t - 0.5) * 3 * k / 5 - 1.1, yy], [px + (t - 0.5) * 3 * k / 5 + 1.1, yy]], 0.75); } } } }); }
  if (s.finTail) { const tx = hipX - TL, ty = by + td, f = (s.finTail as number) * (0.7 + 0.3 * ad); part(x, tubeLoop([[tx + TL * 0.7, ty - td * 0.5 - 3], [tx + TL * 0.3, ty - 6 * f], [tx - 3, ty - 3 * f], [tx - 5, ty + 1], [tx - 2, ty + 4 * f], [tx + TL * 0.3, ty + 4.6 * f], [tx + TL * 0.7, ty - td * 0.3 + 3]]), K.A, { lw: 0.5, soft: 0.7, fn: x => { for (let i = 0; i < 12; i++) stroke(x, K.AD[1], 0.3, [[tx + TL * 0.7 - i * TL * 0.06, ty - 8], [tx + TL * 0.66 - i * TL * 0.06, ty + 8]], 0.5); } }); }
  part(x, body, K.B, { fn: x => {
    x.globalAlpha = 0.85; part(x, tube(spine.slice(1).map(p => [p[0], p[1] + p[2] * 0.82, p[2] * 0.36] as TubePt), 0.7, 0.6), K.BL, { line: false, flat: true }); x.globalAlpha = 1;
    markings(x, K, s.pat, spine, 6);
    if (skin === 'fur') hair(x, K, bb[0], bb[1], bb[2], bb[3], 1.7, 1, 4); else if (skin === 'smooth') { pattern(x, K, 'none', bb[0], bb[1], bb[2], bb[3], 5); x.globalAlpha = 0.2; for (let i = 0; i < 9; i++) stroke(x, K.B[0], 0.4, [[hipX - 4 + i * (L + 8) / 8, by - R0], [hipX - 5 + i * (L + 8) / 8, by], [hipX - 4 + i * (L + 8) / 8, by + R0]]); x.globalAlpha = 1; } else scaly(x, K, bb, 5);
    if (s.knobs) { const r = rng(8); for (let i = 0; i < 40; i++) part(x, ell(hipX - 8 + r() * (L + 18), by - R0 * 0.9 + r() * R0 * 1.3, 0.9 + r() * 0.5, 0.8 + r() * 0.3), K.A, { lw: 0.25, soft: 0.5 }); }
    if (s.scutes) for (let j = 0; j < 3; j++) for (let i = 0; i < 16; i++) { const t = i / 15, px = hipX - TL * 0.4 + t * (L + TL * 0.4 + 6), rad = t < 0.3 ? 3.4 + t * 12 : R0; part(x, ell(px + (j % 2), by + (t < 0.3 ? td * (0.3 - t) * 1.2 : 0) - rad * 0.86 + j * 2.5, 1.7, 1.15), K.A, { lw: 0.3, soft: 0.5 }); }
  } });
  if (s.scutes) for (let i = 0; i < 16; i++) { const t = i / 15, px = hipX - TL * 0.5 + t * (TL * 0.5 + L + 4), rad = t < 0.34 ? 2.6 + t * 13 : R0, py = by + (t < 0.34 ? td * (0.34 - t) * 1.3 : 0) - rad * 0.96; tri(x, K.A[1], px - 1.2, py + 0.6, px + 1.2, py + 0.6, px - 0.3, py - 1.5 * ad); }
  if (s.shoulderSpikes) { horn(x, SP.map(c => shade(c, 0.78)), shX + 3, sy - R0 * 0.6, shX + 6, sy - R0 * 1.2, shX + 12 * ad + 2, sy - R0 * 1.6 * ad - 2, 3); horn(x, SP, shX, sy - R0 * 0.4, shX + 1, sy - R0 * 1.2, shX + 9 * ad, sy - R0 * 1.9 * ad - 2, 3.4); for (let i = 0; i < 5; i++) horn(x, SP, hipX + 2 + i * L / 5, by + R0 * 0.1, hipX + 2 + i * L / 5 - 0.4, by + R0 * 0.3 + 1, hipX + 1 + i * L / 5, by + R0 * 0.3 + 3.4 * ad, 2.2); }
  leg(hipX, by + R0 * 0.3, K.B, false); leg(shX + 1, sy + R0 * 0.3, K.B, true);
  if (!s.fins) clipTo(x, body, () => { for (const [cx, cy, r] of [[hipX, by + 1, lw * 2.7], [shX + 1, sy + 1, lw * 2.4]]) { const g = x.createRadialGradient(cx, cy, r * 0.3, cx, cy, r); g.addColorStop(0, K.B[3] + 'e0'); g.addColorStop(0.6, K.B[3] + '98'); g.addColorStop(1, K.B[3] + '00'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); } });
  headAt(x, nx, ny, K.hk, () => { const hs = s.hs ?? 1, X = nx - 2.2 * hs, Y = ny - 0.4;
    if (s.head === 'boomerang') { // Diplocaulus: wide swept-back skull "horns", seen from the side and a little above
      const k = 0.55 + 0.45 * ad, W = (o: number, R: string[]) => part(x, tubeLoop([[X + 2, Y - 3 + o], [X + 9, Y - 4.4 + o], [X + 15, Y - 2 + o], [X + 16, Y + 1.4 + o * 0.5], [X + 8, Y + 2.6 + o * 0.5], [X - 2, Y + 3 + o], [X - 14 * k, Y + 7 * k + o * 1.6], [X - 19 * k, Y + 6 * k + o * 1.6], [X - 9 * k, Y - 1 + o]]), R, { lw: 0.5, fn: x => { pattern(x, K, 'none', X - 22, Y - 12, X + 18, Y + 12, 3); const r = rng(5); for (let i = 0; i < 16; i++) { x.globalAlpha = 0.4; dot(x, K.A[1], X - 16 + r() * 30, Y - 3 + r() * 8, 0.6 + r() * 0.7); } x.globalAlpha = 1; } });
      W(-4.4, K.B.map(c => shade(c, 0.82))); W(0, K.B); stroke(x, K.B[0], 0.5, [[X + 15.6, Y + 0.6], [X + 10, Y + 1.6], [X + 4, Y + 1.8]]); dot(x, K.B[0], X + 14, Y - 1.6, 0.5, 0.36);
      const er = 1.1 * K.er; part(x, ell(X + 8, Y - 2.6, er * 1.5, er * 1.2), K.B, { lw: 0.4 }); dot(x, '#d8c050', X + 8, Y - 2.6, er, er * 0.86); dot(x, '#120a06', X + 8.2, Y - 2.6, er * 0.5, er * 0.7); dot(x, '#fffbe8', X + 7.7, Y - 3, er * 0.26); return; }
    const kind = s.head ?? 'std';
    dinoHead(x, K, { ...s, head: kind, pat: s.headPat, crest: s.crest, fea: skin === 'fur' ? 1 : 0 }, X, Y, ad);
    const P = (a: number, c: number): Pt => [X + a * hs, Y + c * hs];
    if (s.sabre) horn(x, IVORY, ...P(11, 1.6), ...P(11.6, 1.6 + (s.sabre as number) * 0.5 * ad), ...P(10.4, 1.6 + (s.sabre as number) * ad), 1.9 * hs, { lw: 0.4 });
    if (s.tusks) horn(x, IVORY, ...P(7.4, 2.4), ...P(7.8, 2.4 + (s.tusks as number) * 0.5 * ad), ...P(6.8, 2.4 + (s.tusks as number) * ad), 1.8 * hs, { lw: 0.4 });
    if (s.cheek) { part(x, tubeLoop([P(1, 2), P(3.6, 2.4), P(3, 5 + 2.4 * ad), P(0.4, 6 + 3 * ad), P(-0.6, 4)]), K.A, { lw: 0.45 }); for (let i = 0; i < 5; i++) part(x, ell(...P(1.6 + i * 2, -5.2 + (i % 2) * 0.6), 0.9, 0.8), K.A, { lw: 0.25, soft: 0.5 }); }
    if (s.crown) { for (const [a, c, l, w] of [[2.2, -5, 6.4, 2.6], [5, -5.4, 4.4, 2.2]]) part(x, tube([[...P(a, c + 1), w * 0.5 * hs], [...P(a - 0.6, c - l * 0.5 * ad), w * 0.56 * hs], [...P(a - 0.2, c - l * ad), w * 0.62 * hs]] as TubePt[], 0.9, 0.2), K.A, { lw: 0.45 }); part(x, tubeLoop([P(2, 2.6), P(4.6, 3), P(3, 5.4 + 2 * ad), P(0.6, 5 + 1.6 * ad)]), K.A, { lw: 0.45 }); part(x, ell(...P(8.6, -3.6), 1.3 * hs, 1.1 * hs), K.A, { lw: 0.35 }); }
    if (s.palateFang) for (const a of [14.4, 15.8]) tri(x, '#fbf5e2', ...P(a, -1.2), ...P(a + 0.9, -1.2), ...P(a + 0.45, -3.6 * ad));
    if (s.gills && st === 0) for (let i = 0; i < 3; i++) part(x, tube([[...P(0.6, i * 1.4 - 1), 0.7], [...P(-3, -3 + i * 2.4), 0.9]] as TubePt[], 1, 0.4), ramp('#c86a5a'), { lw: 0.3 });
  });
}
export const PLANS: Record<string, (x: Ctx, st: number, s: Spec) => void> = { crawler };
void tri;
