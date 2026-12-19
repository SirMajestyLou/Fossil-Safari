// Parametric body plans, part A: dinosaurs and other land reptiles, amphibians and synapsids. All face right, feet on y=60.
import { type Ctx } from './lib';
import { Path2D } from '@napi-rs/canvas';
import { tube, poly, ell, tubeLoop, ramp, dark, young, part, F, eye, line, curve, dot, tri, teeth, type TubePt, type Pt } from './geom';
import { rng, shade, mix } from './lib';

export interface Spec { p: string; c: [string, string, string]; pat?: string; tg?: string; [k: string]: any }
export interface Kit { B: string[]; D: string[]; BL: string[]; A: string[]; AD: string[]; hk: number; er: number; st: number; s: Spec }
export function kit(st: number, s: Spec): Kit {
  const t = [0.16, 0.07, 0][st];
  const B = young(ramp(s.c[0]), t), BL = young(ramp(s.c[1]), t), A = young(ramp(s.c[2]), t * 0.5);
  return { B, D: dark(B, 0.68), BL, A, AD: dark(A, 0.7), hk: [1.14, 1.06, 1][st], er: [1.1, 1.04, 1][st] /* young animals: only slightly larger heads and eyes, as in life (0.4.2: the big-headed look read as cartoon) */, st, s };
}
/** Scale a head (or any part) about a pivot so young animals get big heads. */
export function headAt(x: Ctx, px: number, py: number, k: number, draw: () => void) { x.save(); x.translate(px, py); x.scale(k, k); x.translate(-px, -py); draw(); x.restore(); }

/** Surface patterns drawn inside a part's clip. */
export function pattern(x: Ctx, K: Kit, kind: string | undefined, x0: number, y0: number, x1: number, y1: number, seed = 1) {
  const r = rng(seed * 97 + 13), w = x1 - x0, h = y1 - y0;
  if (!kind || kind === 'none') { // fine skin texture for definition
    for (let i = 0; i < w * h / 9; i++) { x.globalAlpha = 0.1 + r() * 0.16; dot(x, r() < 0.55 ? K.B[1] : K.B[5], x0 + r() * w, y0 + r() * h, 0.22 + r() * 0.3); } x.globalAlpha = 1; return;
  }
  if (kind === 'stripes') { x.globalAlpha = 0.6; F(x, K.A[2]); for (let sx = x0 + 3; sx < x1; sx += 5.5) { x.beginPath(); x.moveTo(sx, y0); x.lineTo(sx + 2.6, y0); x.lineTo(sx + 0.8, y0 + h * 0.7); x.closePath(); x.fill(); } x.globalAlpha = 1; }
  if (kind === 'spots') { for (let i = 0; i < w * h / 40; i++) { dot(x, r() < 0.6 ? K.A[2] : K.A[4], x0 + r() * w, y0 + r() * h * 0.8, 1 + r() * 1.3, 0.8 + r()); } }
  if (kind === 'mottle') { x.globalAlpha = 0.7; for (let i = 0; i < w * h / 18; i++) dot(x, r() < 0.5 ? K.B[2] : K.A[3], x0 + r() * w, y0 + r() * h, 0.6 + r() * 1.2, 0.5 + r() * 0.8); x.globalAlpha = 1; }
  if (kind === 'bands') { x.globalAlpha = 0.55; F(x, K.A[2]); for (let sy = y0 + h * 0.25; sy < y1; sy += h * 0.28) x.fillRect(x0, sy, w, Math.max(1, h * 0.09)); x.globalAlpha = 1; }
  if (kind === 'scales') { x.globalAlpha = 0.5; x.strokeStyle = K.B[1]; x.lineWidth = 0.6; for (let yy = y0 + 1; yy < y1; yy += 2.6) for (let xx = x0 + ((yy / 2.6) % 2) * 1.5; xx < x1; xx += 3) { x.beginPath(); x.arc(xx, yy, 1.4, 0.3, 2.8); x.stroke(); } x.globalAlpha = 1; }
  if (kind === 'fur') { x.globalAlpha = 0.55; x.lineWidth = 0.7; for (let i = 0; i < w * h / 6; i++) { const px = x0 + r() * w, py = y0 + r() * h; x.strokeStyle = r() < 0.5 ? K.B[2] : K.B[4]; x.beginPath(); x.moveTo(px, py); x.lineTo(px - 0.8, py + 1.8); x.stroke(); } x.globalAlpha = 1; }
  if (kind === 'feathers') { x.globalAlpha = 0.6; x.strokeStyle = K.B[2]; x.lineWidth = 0.6; for (let yy = y0 + 1; yy < y1; yy += 2.2) for (let xx = x0 + ((yy / 2.2) % 2) * 1.8; xx < x1; xx += 3.6) { x.beginPath(); x.moveTo(xx - 1.6, yy - 0.8); x.quadraticCurveTo(xx, yy + 1.4, xx + 1.6, yy - 0.8); x.stroke(); } x.globalAlpha = 1; }
}
const body = (x: Ctx, K: Kit, s: string, bb: number[], o: { pat?: string; belly?: (x: Ctx) => void; seed?: number } = {}) =>
  part(x, s, K.B, { fn: x => { o.belly?.(x); pattern(x, K, 'none', bb[0], bb[1], bb[2], bb[3], o.seed); if (o.pat) pattern(x, K, o.pat, bb[0], bb[1], bb[2], bb[3], o.seed); } });
function claws(x: Ctx, K: Kit, px: number, py: number, n = 3, len = 2.2, dir = 1) { for (let i = 0; i < n; i++) tri(x, '#efe6d0', px + i * 1.7 * dir, py - 0.6, px + i * 1.7 * dir + 0.9 * dir, py - 0.6, px + i * 1.7 * dir + len * dir, py + 0.6); }

// ---------------------------------------------------------------- theropods
export function theropod(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s); const leg = s.leg ?? 1, bulk = s.bulk ?? 1, neck = s.neck ?? 1, hd = s.head ?? 1, sn = s.snout ?? 1, tl = s.tail ?? 1, arm = s.arm ?? 1, fea = s.fea ?? 0;
  const hx = 44, hy = 60 - 25 * leg;
  const legs = (dx: number, R: string[]) => {
    const kx = hx + dx + 6, ky = hy + 11 * leg, ax = hx + dx + 1, ay = hy + 20 * leg;
    part(x, tube([[hx + dx, hy, 7.2 * bulk], [kx, ky, 4.2 * bulk]]), R);
    part(x, tube([[kx, ky, 3.2 * bulk], [ax, ay, 1.9]]), R);
    part(x, tube([[ax, ay, 1.9], [ax + 3, 58.5, 1.5]]), R);
    part(x, tube([[ax + 1, 59, 1.5], [ax + 9, 59.4, 1.1]], 0.6), R);
    claws(x, K, ax + 8.5, 59.5, 1, 2.2);
    if (s.sickle) tri(x, '#efe6d0', ax + 4, 57.2, ax + 6.5, 55, ax + 6, 58);
  };
  legs(-7, K.D);
  // tail
  const te = hx - 42 * tl;
  const tailPts: TubePt[] = [[hx - 4, hy - 2, 7 * bulk], [hx - 16 * tl, hy - 3, 4.6 * bulk], [hx - 30 * tl, hy - 4, 2.6], [te, hy - 4.5, 0.8]];
  part(x, tube(tailPts, 0.8), K.B, { fn: x => { pattern(x, K, s.pat, te, hy - 10, hx, hy + 6, 3); if (fea) pattern(x, K, 'feathers', te, hy - 10, hx, hy + 6); } });
  if (fea >= 2 || s.tailfan) part(x, poly([[te + 10, hy - 6], [te - 4, hy - 9], [te - 6, hy - 4], [te - 3, hy + 1], [te + 10, hy - 2]]), K.A);
  // torso
  const cx = hx + 18, cy = hy - 6;
  body(x, K, tube([[hx - 4, hy - 1, 7.6 * bulk], [hx + 6, hy - 2, 10 * bulk], [cx, cy + 1, 8.4 * bulk], [cx + 4, cy - 2, 6 * bulk]]), [hx - 12, hy - 14, cx + 10, hy + 10],
    { pat: s.pat, seed: 5, belly: x => { dot(x, K.BL[3], hx + 8, hy + 8 * bulk, 15 * bulk, 4.5 * bulk); } });
  if (fea) { x.save(); x.clip(new Path2D(tube([[hx - 4, hy - 1, 7.6 * bulk], [hx + 6, hy - 2, 10 * bulk], [cx, cy + 1, 8.4 * bulk], [cx + 4, cy - 2, 6 * bulk]]))); pattern(x, K, 'feathers', hx - 12, hy - 14, cx + 10, hy + 10); x.restore(); }
  if (s.osteoderms) for (let i = 0; i < 9; i++) tri(x, K.A[2], hx - 22 + i * 4.6, hy - 9.6 - Math.sin(i / 8 * Math.PI) * 2.5, hx - 19.6 + i * 4.6, hy - 9.6 - Math.sin(i / 8 * Math.PI) * 2.5, hx - 20.8 + i * 4.6, hy - 12.4 - Math.sin(i / 8 * Math.PI) * 2.5);
  // neck
  const nx = cx + 6 + 7 * neck, ny = cy - 8 - 8 * neck;
  part(x, tube([[cx + 1, cy, 6.6 * bulk], [cx + 4 + 3 * neck, cy - 5 * neck, 5 * bulk], [nx, ny, 4.2 * Math.max(0.8, bulk * 0.9)]]), K.B, { fn: x => { dot(x, K.BL[3], cx + 7, cy + 1, 4, 6, -0.5); if (fea) pattern(x, K, 'feathers', cx - 4, ny - 6, nx + 4, cy + 6); } });
  // arm
  const ax0 = cx + 3, ay0 = cy + 3;
  const armR = fea >= 2 ? K.A : K.B;
  part(x, tube([[ax0, ay0, 2.4], [ax0 + 4 * arm, ay0 + 4 * arm, 1.7], [ax0 + 8 * arm, ay0 + 5 * arm, 1.1]], 0.7), armR);
  if (fea >= 2) part(x, poly([[ax0 - 1, ay0 + 2], [ax0 + 8 * arm, ay0 + 6 * arm], [ax0 + 2 * arm, ay0 + 11 * arm], [ax0 - 4, ay0 + 7]]), K.A);
  claws(x, K, ax0 + 8 * arm, ay0 + 5 * arm, Math.max(2, s.fingers ?? 3), 1.6);
  // head
  headAt(x, nx, ny, K.hk, () => {
    const hl = 15 * hd * sn, hh = 8.4 * hd * (s.deep ?? 1), X = nx - 3, Y = ny;
    const skull: Pt[] = [[X, Y + 1], [X + 1, Y - hh * 0.55], [X + hl * 0.3, Y - hh * 0.68], [X + hl * 0.75, Y - hh * 0.42], [X + hl, Y - hh * 0.05], [X + hl * 0.98, Y + hh * 0.28], [X + hl * 0.55, Y + hh * 0.46], [X + hl * 0.12, Y + hh * 0.56], [X - 1.5, Y + hh * 0.42]];
    part(x, tubeLoop(skull), K.B, { fn: x => { dot(x, K.BL[3], X + hl * 0.55, Y + hh * 0.42, hl * 0.48, hh * 0.18); dot(x, K.B[2], X + hl * 0.45, Y - hh * 0.05, hl * 0.18, hh * 0.16); pattern(x, K, 'none', X, Y - hh, X + hl, Y + hh, 9); } });
    // mouth line and teeth
    const mx0 = X + hl * 0.2, my0 = Y + hh * 0.2, mx1 = X + hl * 0.98, my1 = Y + hh * 0.16;
    if (s.beak) { tri(x, K.A[3], X + hl * 0.72, Y - hh * 0.4, X + hl * 1.12, Y + hh * 0.1, X + hl * 0.72, Y + hh * 0.4); curve(x, K.B[0], 0.8, mx0, my0, X + hl * 0.5, my0 + 1, mx1, my1); }
    else { curve(x, K.B[0], 0.9, mx0, my0, X + hl * 0.55, my0 + hh * 0.08, mx1, my1); teeth(x, '#f4ecd8', X + hl * 0.4, Y + hh * 0.24, X + hl * 0.95, Y + hh * 0.18, Math.round(4 + 3 * hd * sn), 1.1 + hd * 0.6); }
    dot(x, K.B[0], X + hl * 0.9, Y - hh * 0.12, 0.7, 0.5);
    const ex = X + hl * 0.28, ey = Y - hh * 0.25;
    if (s.crest === 'lacrimal' || s.brow) tri(x, K.A[2], ex - 2, ey - hh * 0.22, ex + 2.4, ey - hh * 0.22, ex + 0.6, ey - hh * 0.6);
    if (s.horn) tri(x, K.A[3], X + hl * 0.58, Y - hh * 0.5, X + hl * 0.74, Y - hh * 0.46, X + hl * 0.64, Y - hh * 1.05);
    if (s.crest === 'boss') dot(x, K.A[3], X + hl * 0.5, Y - hh * 0.56, hl * 0.2, hh * 0.14);
    if (fea >= 1) part(x, poly([[X - 1, Y - hh * 0.5], [X - 4, Y - hh * 0.9], [X + 3, Y - hh * 0.62]]), K.A, { line: false });
    eye(x, ex, ey, 1.25 * K.er * (s.eye ?? 1), K.B[0], s.iris ?? '#e8c050');
  });
  legs(0, K.B);
}

// ---------------------------------------------------------------- sauropods
export function sauropod(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s); const neck = s.neck ?? 1, up = s.up ?? 0.6, lf = s.legF ?? 1, tl = s.tail ?? 1, bulk = s.bulk ?? 1, nr = s.neckR ?? 1;
  const hip: Pt = [34, 60 - 26], sh: Pt = [56, 60 - 26 * lf];
  const pillar = (px: number, top: number, R: string[], w: number) => { part(x, tube([[px, top, w], [px + 0.5, (top + 58) / 2, w * 0.82], [px, 57, w * 0.75]], 0.4), R); F(x, '#efe6d0'); x.fillRect(px + w * 0.2, 58.3, 1.4, 1); x.fillRect(px + w * 0.6 - 1, 58.3, 1.4, 1); };
  pillar(hip[0] - 5, hip[1] + 2, K.D, 5.4 * bulk); pillar(sh[0] - 5, sh[1] + 3, K.D, 4.6 * bulk);
  const te = -40 * tl + 30;
  part(x, tube([[hip[0] - 6, hip[1] - 3, 9 * bulk], [hip[0] - 20 * tl, hip[1] + 1, 5], [hip[0] - 34 * tl, hip[1] + 6, 2.4], [te - 4, hip[1] + 10, s.whip ? 0.4 : 1]], 0.6), K.B, { fn: x => pattern(x, K, s.pat, te - 6, 20, hip[0], 50, 2) });
  const bx = (hip[0] + sh[0]) / 2, by = (hip[1] + sh[1]) / 2 - 5;
  body(x, K, tube([[hip[0] - 8, hip[1] - 2, 11 * bulk], [bx, by, 14 * bulk], [sh[0] + 4, sh[1] - 4, 10.5 * bulk]]), [hip[0] - 20, by - 16, sh[0] + 16, hip[1] + 16], { pat: s.pat, seed: 7, belly: x => dot(x, K.BL[3], bx, by + 12 * bulk, 20, 5) });
  // neck: rises at angle `up`
  const L = 36 * neck, a = up * 1.2 + 0.15; const n1: Pt = [sh[0] + 6 + Math.cos(a) * L * 0.5, sh[1] - 6 - Math.sin(a) * L * 0.5], n2: Pt = [sh[0] + 6 + Math.cos(a) * L, sh[1] - 6 - Math.sin(a) * L];
  part(x, tube([[sh[0] + 2, sh[1] - 4, 8.5 * bulk * nr], [n1[0], n1[1], 4.8 * nr], [n2[0], n2[1], 3 * Math.max(1, nr * 0.85)]]), K.B, { fn: x => { pattern(x, K, s.pat, sh[0], n2[1] - 5, n2[0] + 4, sh[1] + 4, 4); line(x, K.BL[2], 2, sh[0] + 8, sh[1] + 1, n1[0] + 2, n1[1] + 4, n2[0] + 1, n2[1] + 2.5); } });
  headAt(x, n2[0], n2[1], K.hk, () => {
    const X = n2[0] - 1, Y = n2[1], hl = 9 * (s.head ?? 1) * (s.snout ?? 1), hh = 5.4 * (s.head ?? 1);
    const P: Pt[] = s.arch ? [[X, Y + 2], [X - 1, Y - 2], [X + 2, Y - hh * 0.95], [X + hl * 0.55, Y - hh * 1.05], [X + hl * 0.75, Y - hh * 0.3], [X + hl, Y + 0.2], [X + hl * 0.95, Y + hh * 0.5], [X + 2, Y + hh * 0.55]]
      : [[X, Y + 2], [X, Y - hh * 0.5], [X + hl * 0.4, Y - hh * 0.62], [X + hl, Y - hh * 0.2], [X + hl * 1.02, Y + hh * 0.35], [X + hl * 0.4, Y + hh * 0.5], [X + 1, Y + hh * 0.5]];
    part(x, tubeLoop(P), K.B, { fn: x => dot(x, K.BL[3], X + hl * 0.5, Y + hh * 0.45, hl * 0.45, hh * 0.15) });
    curve(x, K.B[0], 0.8, X + hl * 0.3, Y + hh * 0.22, X + hl * 0.6, Y + hh * 0.32, X + hl * 1.0, Y + hh * 0.25);
    teeth(x, '#f4ecd8', X + hl * 0.62, Y + hh * 0.28, X + hl * 0.98, Y + hh * 0.24, 3, 0.9);
    dot(x, K.B[0], X + (s.arch ? hl * 0.45 : hl * 0.86), Y - hh * (s.arch ? 0.75 : 0.15), 0.7, 0.5);
    eye(x, X + hl * 0.28, Y - hh * 0.12, 1.05 * K.er, K.B[0], '#d8b040');
  });
  pillar(hip[0] + 2, hip[1] + 2, K.B, 6 * bulk); pillar(sh[0] + 1, sh[1] + 3, K.B, 5 * bulk);
}

// ---------------------------------------------------------------- ornithopods, hadrosaurs, pachycephalosaurs
export function ornithopod(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s); const leg = s.leg ?? 1, bulk = s.bulk ?? 1, tl = s.tail ?? 1, quad = s.quad ?? 0;
  const hx = 42, hy = 60 - 24 * leg;
  const legs = (dx: number, R: string[]) => {
    const kx = hx + dx + 5, ky = hy + 11 * leg, ax = hx + dx, ay = hy + 19.5 * leg;
    part(x, tube([[hx + dx, hy, 8 * bulk], [kx, ky, 4.6 * bulk]]), R); part(x, tube([[kx, ky, 3.6 * bulk], [ax, ay, 2.2 * bulk]]), R);
    part(x, tube([[ax, ay, 2.2 * bulk], [ax + 2.5, 58.4, 1.8 * bulk]]), R); part(x, tube([[ax + 1, 58.8, 1.8], [ax + 8, 59.4, 1.3]], 0.6), R);
    F(x, '#d8ccae'); x.fillRect(ax + 8, 58.8, 1.6, 1.2);
  };
  legs(-7, K.D);
  const cx = hx + 17, cy = hy - 3 + quad * 5;
  if (quad) part(x, tube([[cx + 2, cy + 4, 3.4 * bulk], [cx + 4, cy + 14, 2.6 * bulk], [cx + 3, 58.5, 2.2 * bulk]], 0.5), K.D);
  const te = hx - 40 * tl;
  part(x, tube([[hx - 4, hy - 3, 7.6 * bulk], [hx - 18 * tl, hy - 5, 5 * bulk], [hx - 31 * tl, hy - 5, 2.8], [te, hy - 4, 1]], 0.8), K.B, { fn: x => { pattern(x, K, s.pat, te, hy - 14, hx, hy + 4, 4); line(x, K.B[2], 0.5, hx - 30, hy - 7, hx - 6, hy - 7); } });
  body(x, K, tube([[hx - 5, hy - 2, 8.6 * bulk], [hx + 7, hy - 3, 11.4 * bulk], [cx, cy - 1, 9 * bulk], [cx + 5, cy - 4, 6.6 * bulk]]), [hx - 14, hy - 16, cx + 12, hy + 10], { pat: s.pat, seed: 11, belly: x => dot(x, K.BL[3], hx + 8, hy + 9 * bulk, 15 * bulk, 4.6 * bulk) });
  if (s.comb) part(x, poly([[cx - 26, hy - 13 * bulk], [cx - 8, hy - 14 * bulk], [cx + 6, cy - 12], [cx - 4, hy - 9 * bulk]]), K.A, { line: false });
  const nx = cx + 9, ny = cy - 11 * (s.neck ?? 1);
  part(x, tube([[cx + 1, cy - 1, 7 * bulk], [cx + 5, cy - 6, 5.4 * bulk], [nx, ny, 4.6]]), K.B, { fn: x => dot(x, K.BL[3], cx + 6, cy + 1, 4, 6, -0.5) });
  if (quad) part(x, tube([[cx + 4, cy + 3, 3.4 * bulk], [cx + 8, cy + 13, 2.6 * bulk], [cx + 7, 58.6, 2.1 * bulk]], 0.5), K.B);
  else { part(x, tube([[cx + 3, cy + 2, 2.6], [cx + 7, cy + 7, 2], [cx + 11, cy + 8, 1.4]], 0.6), K.B); if (s.thumb) tri(x, '#efe6d0', cx + 10, cy + 6.6, cx + 12.5, cy + 4.5, cx + 11.6, cy + 7.6); }
  headAt(x, nx, ny, K.hk, () => {
    const X = nx - 3, Y = ny, hl = 14 * (s.head ?? 1), hh = 7.6 * (s.head ?? 1);
    let P: Pt[] = [[X, Y + 1], [X + 1, Y - hh * 0.6], [X + hl * 0.35, Y - hh * 0.7], [X + hl * 0.72, Y - hh * 0.35], [X + hl, Y - hh * 0.05], [X + hl * 0.96, Y + hh * 0.3], [X + hl * 0.5, Y + hh * 0.48], [X + 1, Y + hh * 0.45]];
    if (s.dome) P = [[X - 1, Y + 1], [X - 1, Y - hh * 0.6], [X + hl * 0.1, Y - hh * 1.25], [X + hl * 0.45, Y - hh * 1.3], [X + hl * 0.68, Y - hh * 0.55], [X + hl * 0.95, Y - hh * 0.05], [X + hl * 0.92, Y + hh * 0.32], [X + hl * 0.45, Y + hh * 0.5], [X, Y + hh * 0.45]];
    if (s.bill) { P[4] = [X + hl * 1.15, Y - hh * 0.05]; P[5] = [X + hl * 1.18, Y + hh * 0.38]; }
    part(x, tubeLoop(P), K.B, { fn: x => { dot(x, K.BL[3], X + hl * 0.5, Y + hh * 0.42, hl * 0.42, hh * 0.18); if (s.dome) { dot(x, K.A[3], X + hl * 0.28, Y - hh * 0.9, hl * 0.3, hh * 0.38); for (let i = 0; i < 6; i++) dot(x, K.A[1], X - 0.5 + i * 1.8, Y - hh * 0.55 - Math.sin(i / 5 * Math.PI) * 1.2, 0.7, 0.7); } } });
    if (s.tube) part(x, tube([[X + hl * 0.4, Y - hh * 0.6, 1.8], [X + hl * 0.05, Y - hh * 1.2, 1.9], [X - hl * 0.7, Y - hh * 1.6, 1.8], [X - hl * 1.15, Y - hh * 1.5, 1.6]]), K.A);
    if (s.crest === 'helmet') part(x, tubeLoop([[X + hl * 0.1, Y - hh * 0.5], [X + hl * 0.25, Y - hh * 1.4], [X + hl * 0.6, Y - hh * 1.2], [X + hl * 0.72, Y - hh * 0.4]]), K.A);
    tri(x, K.A[1], X + hl * (s.bill ? 0.85 : 0.75), Y - hh * 0.3, X + hl * (s.bill ? 1.2 : 1.03), Y + hh * 0.05, X + hl * (s.bill ? 0.85 : 0.75), Y + hh * 0.36);
    curve(x, K.B[0], 0.8, X + hl * 0.25, Y + hh * 0.2, X + hl * 0.6, Y + hh * 0.26, X + hl * (s.bill ? 1.14 : 0.98), Y + hh * 0.16);
    dot(x, K.B[0], X + hl * (s.bill ? 0.98 : 0.86), Y - hh * 0.15, 0.8, 0.5);
    eye(x, X + hl * 0.3, Y - hh * 0.22, 1.25 * K.er, K.B[0], '#d8b040');
  });
  legs(0, K.B);
}

// ---------------------------------------------------------------- four-legged armoured and horned dinosaurs
export function quadDino(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s); const bulk = s.bulk ?? 1, leg = s.leg ?? 1, tl = s.tail ?? 1, ad = [0.45, 0.75, 1][st];
  const top = 60 - 30 * leg;
  const legPair = (dx: number, R: string[]) => { for (const [px, w] of [[30 + dx, 6.4], [60 + dx, 5.4]] as const) { part(x, tube([[px, top + 6, w * bulk], [px + 1, top + 18, w * 0.8 * bulk], [px, 57.6, w * 0.72 * bulk]], 0.4), R); claws(x, K, px - w * 0.6 * bulk, 58.6, 3, 1.6); } };
  legPair(-5, K.D);
  const te = 26 - 36 * tl;
  part(x, tube([[28, top + 2, 10 * bulk], [14, top + 6, 6 * bulk], [0, top + 10, 3.2], [te, top + 13, 1.4]], 0.7), K.B, { fn: x => pattern(x, K, s.pat, te, top - 4, 28, top + 18, 3) });
  if (s.club) part(x, ell(te + 1, top + 13, 5.4 * ad, 3.6 * ad), K.A);
  if (s.tailspikes) for (let i = 0; i < 4; i++) tri(x, '#e8dcc0', te + 4 + i * 6, top + 10, te + 7 + i * 6, top + 10, te + 3 + i * 6, top + 4 - 4 * ad);
  body(x, K, tube([[26, top + 3, 12 * bulk], [44, top - 1, 15 * bulk], [62, top + 3, 12 * bulk]]), [10, top - 18, 78, top + 18], { pat: s.pat, seed: 21, belly: x => dot(x, K.BL[3], 45, top + 14 * bulk, 24, 4) });
  if (s.armor) { const r = rng(5); for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) { const px = 20 + i * 5.4 + row * 1.8, py = top - 12 * bulk + row * 5.2 + Math.abs(i - 4) * 0.9; part(x, ell(px, py, 2.4, 1.6), K.A, { line: true, lw: 0.6 }); if (s.armor === 'spiky' && row === 0) tri(x, '#e8dcc0', px - 1.4, py - 1, px + 1.4, py - 1, px + r() * 0.6, py - 3.6 * ad); } }
  if (s.flank) for (let i = 0; i < 6; i++) tri(x, '#e8dcc0', 22 + i * 7, top + 9, 26 + i * 7, top + 9, 23 + i * 7, top + 15 + 2 * ad);
  // head
  const hx = 70, hy = top + 6 + (s.headLow ?? 0);
  headAt(x, hx - 2, hy, K.hk, () => {
    const hl = 17 * (s.head ?? 1), hh = 11 * (s.head ?? 1);
    if (s.frill) part(x, tubeLoop([[hx - 4, hy + 4], [hx - 7, hy - hh * 0.6], [hx - 3, hy - hh * 1.25 * s.frill], [hx + 4, hy - hh * 1.1 * s.frill], [hx + 6, hy - hh * 0.2]]), K.A, { fn: x => { for (let i = 0; i < 5; i++) dot(x, K.A[1], hx - 5 + i * 2, hy - hh * (0.95 + Math.sin(i) * 0.1) * s.frill, 0.8, 0.8); } });
    const P: Pt[] = [[hx - 3, hy + 3], [hx - 2, hy - hh * 0.45], [hx + hl * 0.4, hy - hh * 0.42], [hx + hl * 0.85, hy - hh * 0.05], [hx + hl, hy + hh * 0.3], [hx + hl * 0.8, hy + hh * 0.55], [hx + hl * 0.3, hy + hh * 0.6], [hx - 2, hy + hh * 0.5]];
    part(x, tubeLoop(P), K.B, { fn: x => { dot(x, K.BL[3], hx + hl * 0.5, hy + hh * 0.5, hl * 0.45, hh * 0.16); if (s.armor) for (let i = 0; i < 5; i++) dot(x, K.A[2], hx + i * 3, hy - hh * 0.25, 1.2, 1); } });
    tri(x, K.A[1], hx + hl * 0.78, hy + hh * 0.05, hx + hl * 1.08, hy + hh * 0.32, hx + hl * 0.78, hy + hh * 0.55);
    if (s.horns === 'tri') { tri(x, '#ece2c6', hx + hl * 0.15, hy - hh * 0.35, hx + hl * 0.32, hy - hh * 0.4, hx + hl * 0.6, hy - hh * (0.4 + 1.3 * ad)); tri(x, '#ece2c6', hx + hl * 0.72, hy - hh * 0.12, hx + hl * 0.84, hy - hh * 0.05, hx + hl * 0.86, hy - hh * (0.2 + 0.4 * ad)); }
    if (s.horns === 'cheek') { tri(x, '#ece2c6', hx + 1, hy + hh * 0.2, hx + 4, hy + hh * 0.2, hx - 2, hy + hh * 0.7); }
    curve(x, K.B[0], 0.8, hx + hl * 0.2, hy + hh * 0.28, hx + hl * 0.5, hy + hh * 0.34, hx + hl * 0.82, hy + hh * 0.3);
    dot(x, K.B[0], hx + hl * 0.8, hy - hh * 0.04, 0.8, 0.6);
    eye(x, hx + hl * 0.3, hy - hh * 0.12, 1.2 * K.er, K.B[0], '#d8b040');
  });
  legPair(0, K.B);
}

// ---------------------------------------------------------------- low reptiles, amphibians, synapsids, crocodilians
export function sprawler(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s); const len = s.len ?? 1, legH = s.legH ?? 0.7, bulk = s.bulk ?? 1, tl = s.tail ?? 1, ad = [0.5, 0.78, 1][st];
  const by = 60 - 12 * legH - 7 * bulk; // body centre line
  const hipX = 46 - 16 * len, shX = 46 + 12 * len;
  const leg = (px: number, R: string[], front: boolean) => {
    const kx = px + (front ? 4 : -3), ky = by + 6 * bulk + 4 * legH, fx = px + (front ? 6 : 1);
    part(x, tube([[px, by + 3, 4.4 * bulk], [kx, ky, 2.8 * bulk]]), R); part(x, tube([[kx, ky, 2.4 * bulk], [fx, 57.8, 1.9 * bulk]], 0.4), R);
    part(x, tube([[fx - 1, 58.6, 1.4], [fx + 4, 59.3, 1.1]], 0.5), R); if (!s.noClaws) claws(x, K, fx + 3.5, 59.3, 2, 1.4);
  };
  leg(hipX - 4, K.D, false); leg(shX - 3, K.D, true);
  // tail
  const te = hipX - 34 * tl;
  if (tl > 0.05) part(x, tube([[hipX + 2, by, 7 * bulk], [hipX - 12 * tl, by + 2, 4.6 * bulk], [hipX - 24 * tl, by + 4, 2.6], [te, by + 4, s.finTail ? 1.6 : 0.7]], 0.7), K.B, { fn: x => { pattern(x, K, s.pat ?? 'scales', te, by - 8, hipX + 4, by + 10, 5); if (s.scutes) for (let i = 0; i < 7; i++) tri(x, K.A[1], te + 6 + i * 4.4, by - 2 - (7 - i) * 0.5, te + 8.6 + i * 4.4, by - 2 - (7 - i) * 0.5, te + 7.3 + i * 4.4, by - 4.6 - (7 - i) * 0.4); } });
  if (s.finTail) part(x, tubeLoop([[te + 22, by - 1], [te + 4, by - 5], [te - 2, by + 4], [te + 4, by + 9], [te + 22, by + 7]]), K.A, { line: true });
  // sail
  if (s.sail) { const n = 13, sh = (s.sailH ?? 1) * 26 * ad; const P: Pt[] = [[hipX - 2, by - 6]]; for (let i = 0; i <= n; i++) { const t = i / n, px = hipX - 2 + (shX + 2 - hipX + 2) * t; P.push([px, by - 7 - Math.sin(t * Math.PI) * sh]); } P.push([shX + 2, by - 6]);
    part(x, poly(P), K.A, { fn: x => { for (let i = 1; i < n; i++) { const t = i / n, px = hipX - 2 + (shX + 4 - hipX) * t; line(x, K.AD[1], 0.8, px, by - 6, px, by - 7 - Math.sin(t * Math.PI) * sh); if (s.sail === 'cross') for (let k = 1; k < 5; k++) line(x, K.AD[1], 0.6, px - 1.2, by - 6 - k * sh * Math.sin(t * Math.PI) / 5, px + 1.2, by - 6 - k * sh * Math.sin(t * Math.PI) / 5); } } }); }
  if (s.glider) part(x, tubeLoop([[hipX + 2, by - 1], [hipX - 6, by - 14], [hipX + 12, by - 24], [shX - 2, by - 16], [shX, by - 2]]), K.A, { fn: x => { for (let i = 0; i < 7; i++) line(x, K.AD[1], 0.6, hipX + 4 + i * 3, by - 2, hipX - 2 + i * 4.4, by - 16 - Math.sin(i / 6 * Math.PI) * 6); } });
  if (s.plumes) for (let i = 0; i < 6; i++) { const px = hipX + 4 + i * 4, h = (18 + i * 2) * ad; part(x, tube([[px, by - 6, 0.9], [px + 2, by - 6 - h * 0.6, 2.1], [px + 5, by - 6 - h, 1.5]], 1, 0.3), K.A); }
  // body
  const bodyPts: TubePt[] = [[hipX - 2, by, 7.2 * bulk], [(hipX + shX) / 2, by - 1 * bulk, (s.barrel ? 12 : 8.6) * bulk], [shX + 2, by, 7.2 * bulk]];
  body(x, K, tube(bodyPts), [hipX - 10, by - 14, shX + 10, by + 12], { pat: s.pat, seed: 31, belly: x => { dot(x, K.BL[3], (hipX + shX) / 2, by + 7 * bulk * (s.barrel ? 1.3 : 1), (shX - hipX) / 2 + 4, 3.6 * bulk); if (s.scutes) for (let r0 = 0; r0 < 2; r0++) for (let i = 0; i < 9; i++) part(x, ell(hipX - 2 + i * (shX - hipX + 4) / 8, by - 6.4 * bulk + r0 * 3.2, 1.9, 1.3), K.A, { lw: 0.5 }); if (s.knobs) { const r = rng(8); for (let i = 0; i < 26; i++) dot(x, K.A[3], hipX - 6 + r() * (shX - hipX + 12), by - 8 + r() * 12, 1.1, 1); } if (s.scaled) pattern(x, K, 'scales', hipX - 10, by - 12, shX + 10, by + 10); } });
  if (s.shoulderSpikes) { tri(x, '#e8dcc0', shX - 3, by - 4, shX + 2, by - 5, shX + 12 * ad, by - 16 * ad); tri(x, '#d8ccb0', shX - 8, by - 5, shX - 4, by - 6, shX - 2, by - 14 * ad); }
  // neck and head
  const nl = (s.neck ?? 0.3) * 30; const nx = shX + 6 + nl, ny = by - 3 - nl * 0.35;
  part(x, tube([[shX + 1, by - 1, 6.2 * bulk], [shX + 4 + nl * 0.5, by - 2 - nl * 0.15, Math.max(3, 4.6 * bulk - nl * 0.04)], [nx, ny, Math.max(2.4, 4.2 * bulk - nl * 0.06)]]), K.B, { fn: x => dot(x, K.BL[3], shX + 5, by + 4, 6, 3) });
  leg(hipX + 2, K.B, false); leg(shX + 3, K.B, true);
  headAt(x, nx, ny, K.hk, () => sprawlHead(x, K, s, nx - 2, ny, ad));
}
function sprawlHead(x: Ctx, K: Kit, s: Spec, X: number, Y: number, ad: number) {
  const hd = s.head ?? 1, kind = s.headKind ?? 'lizard';
  let hl = 13 * hd * (s.snout ?? 1), hh = 7 * hd;
  if (kind === 'boomerang') {
    part(x, tubeLoop([[X - 2, Y + 2], [X - 14 * ad, Y - 2], [X - 22 * ad, Y + 1], [X - 10, Y - 4], [X + 4, Y - 4], [X + 12, Y - 2], [X + 14, Y + 1], [X + 10, Y + 3], [X + 4, Y + 3.5]]), K.B, { fn: x => dot(x, K.BL[3], X + 4, Y + 2.6, 9, 1.4) });
    part(x, tubeLoop([[X + 2, Y - 3], [X + 22 * ad, Y - 6], [X + 30 * ad, Y - 3], [X + 14, Y], [X + 4, Y]]), K.B);
    curve(x, K.B[0], 0.8, X + 2, Y + 1.4, X + 8, Y + 2, X + 13.5, Y + 1);
    eye(x, X + 5, Y - 1.8, 1.1 * K.er, K.B[0], s.iris ?? '#c8d060'); return;
  }
  if (kind === 'flat') { hl = 17 * hd; hh = 5.4 * hd; }
  if (kind === 'croc') { hl = 22 * hd * (s.snout ?? 1); hh = 5.6 * hd; }
  if (kind === 'box') { hl = 11 * hd; hh = 10 * hd; }
  if (kind === 'beak' || kind === 'tusk') { hl = 11 * hd; hh = 8.4 * hd; }
  if (kind === 'dog' || kind === 'sabre') { hl = 15 * hd; hh = 8.6 * hd; }
  if (kind === 'tiny') { hl = 7 * hd; hh = 4.6 * hd; }
  const P: Pt[] = kind === 'box' ? [[X, Y + 3], [X, Y - hh * 0.6], [X + hl * 0.4, Y - hh * 0.75], [X + hl * 0.9, Y - hh * 0.35], [X + hl, Y + hh * 0.2], [X + hl * 0.8, Y + hh * 0.5], [X + 1, Y + hh * 0.45]]
    : [[X, Y + 2], [X + 1, Y - hh * 0.55], [X + hl * 0.4, Y - hh * 0.58], [X + hl * 0.85, Y - hh * 0.3], [X + hl, Y + hh * 0.05], [X + hl * 0.96, Y + hh * 0.35], [X + hl * 0.5, Y + hh * 0.5], [X + 1, Y + hh * 0.45]];
  part(x, tubeLoop(P), K.B, { fn: x => { dot(x, K.BL[3], X + hl * 0.5, Y + hh * 0.42, hl * 0.48, hh * 0.15); if (kind === 'flat' || kind === 'croc') pattern(x, K, 'scales', X, Y - hh, X + hl, Y + hh); if (s.knobs) for (let i = 0; i < 8; i++) dot(x, K.A[3], X + 1 + (i % 4) * hl * 0.22, Y - hh * 0.2 + Math.floor(i / 4) * hh * 0.4, 1, 0.9); } });
  const lipY = Y + hh * 0.18;
  if (kind === 'beak' || kind === 'tusk') { tri(x, K.A[1], X + hl * 0.7, Y - hh * 0.3, X + hl * 1.08, Y + hh * 0.2, X + hl * 0.7, Y + hh * 0.5); if (kind === 'tusk' || s.tusks) tri(x, '#efe6d0', X + hl * 0.45, lipY, X + hl * 0.6, lipY, X + hl * 0.5, lipY + 5 * ad); }
  else if (kind !== 'tiny' || s.teeth) teeth(x, '#f4ecd8', X + hl * 0.35, lipY, X + hl * 0.96, lipY - 0.2, Math.round(hl / 2.4), kind === 'croc' ? 1.4 : 1);
  if (kind === 'sabre') tri(x, '#f4ecd8', X + hl * 0.62, lipY, X + hl * 0.76, lipY, X + hl * 0.66, lipY + 7 * ad);
  if (s.palateFang) { tri(x, '#f4ecd8', X + hl * 0.8, Y - hh * 0.3, X + hl * 0.88, Y - hh * 0.3, X + hl * 0.84, Y - hh * 0.75); }
  if (s.horns === 'crown') { for (const [a, b, c] of [[0.2, 0.55, 1.1], [0.42, 0.6, 1.4], [-0.05, 0.5, 0.9]]) tri(x, K.A[2], X + hl * a, Y - hh * b, X + hl * a + 2.2, Y - hh * b, X + hl * a + 0.6, Y - hh * (b + c * ad)); tri(x, K.A[2], X + 1, Y + hh * 0.2, X + 3.6, Y + hh * 0.2, X - 2.4, Y + hh * (0.2 + 0.9 * ad)); }
  curve(x, K.B[0], 0.85, X + hl * 0.2, lipY, X + hl * 0.55, lipY + 0.6, X + hl * 0.98, lipY - 0.2);
  dot(x, K.B[0], X + hl * 0.9, Y - hh * 0.14, 0.7, 0.5);
  const eyY = kind === 'flat' || kind === 'croc' ? Y - hh * 0.42 : Y - hh * 0.22;
  if (kind === 'croc' || kind === 'flat') dot(x, K.B[2], X + hl * 0.25, eyY, 2.4, 1.6);
  eye(x, X + hl * (kind === 'croc' ? 0.2 : 0.28), eyY, 1.15 * K.er * (s.eye ?? 1), K.B[0], s.iris ?? '#d8c050');
  if (s.gills && K.st === 0) for (let i = 0; i < 3; i++) part(x, tube([[X + 1, Y + i * 1.6 - 1, 0.8], [X - 3, Y - 3 + i * 2.6, 0.9]], 1, 0.4), K.A, { line: false });
}
export { rng, shade, mix };
