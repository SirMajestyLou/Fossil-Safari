// Body plans, part J: the cats and dogs, each posed on its own so no two share a silhouette.
// One small rig (spine, four jointed legs, tail, a head drawn in its own turned and scaled space) and a pose per animal.
// All face right; the ground is y = 60.
import type { Ctx } from './lib';
import { rng } from './lib';
import { tube, poly, ell, tubeLoop, part, clipTo, stroke, eye, line, dot, tri, ramp, dark, type TubePt, type Pt } from './geom';
import { kit, pattern, type Spec, type Kit } from './plans-a';

const MOUTH = ['#2a0e10', '#3e1416', '#5a1e20', '#70282a', '#8a3436', '#a04446'];
const IV = ['#5a4a34', '#9a8a6c', '#cdbf9e', '#e6dcc2', '#f4eedc', '#fffcf2'];
const BARK = ramp('#6a4a30');
type Mark = (x: Ctx) => void;
type Leg = { p: TubePt[]; paw?: [number, number, number] };
type Rig = { spine: TubePt[]; tail: TubePt[]; tailCap?: number; fh: Leg; ff: Leg; nh: Leg; nf: Leg; pawR?: number; mark?: Mark; legMark?: Mark; tailMark?: Mark; pre?: () => void; fur?: boolean; belly?: number };

/** a standing hind leg: hip, knee forward, hock back, straight down to the paw */
const H = (hx: number, hy: number, fx: number, w: number): Leg => ({ p: [[hx, hy, w * 1.7], [hx + (fx - hx) * 0.3 + 3.6, hy + (58 - hy) * 0.44, w * 1.12], [fx - 2.6, hy + (58 - hy) * 0.74, w * 0.6], [fx, 57.6, w * 0.58]] });
/** a standing foreleg: shoulder, elbow a little back, wrist, paw */
const Fo = (sx: number, sy: number, fx: number, w: number): Leg => ({ p: [[sx, sy, w * 1.55], [sx + (fx - sx) * 0.4 - 1.2, sy + (58 - sy) * 0.46, w * 1.02], [fx + 0.3, sy + (58 - sy) * 0.78, w * 0.64], [fx, 57.6, w * 0.6]] });

function quad(x: Ctx, K: Kit, r: Rig, head: () => void) {
  const pr = r.pawR ?? 2.6, furp = (x: Ctx) => { if (r.fur !== false) pattern(x, K, 'fur', -24, 0, 116, 64, 3); };
  const leg = (l: Leg, R: string[]) => { const e = l.p[l.p.length - 1], pw = l.paw ?? [e[0] + pr * 0.55, 59, 0];
    const lp = tube(l.p, 0.5, 0.5), lm = r.legMark ?? r.mark; part(x, lp, R, { lw: 0.5, fn: furp }); if (lm) clipTo(x, lp, () => lm(x));
    part(x, ell(pw[0], pw[1], pr, pr * 0.5, pw[2]), R, { lw: 0.4, fn: x => { for (let i = -1; i <= 1; i++) line(x, R[0], 0.25, i * 0.9, -9, i * 0.9, 9); } }); };
  leg(r.fh, K.D); leg(r.ff, K.D);
  const tp = tube(r.tail, r.tailCap ?? 0.9, 0.4), tm = r.tailMark ?? r.mark; part(x, tp, K.B, { lw: 0.45, fn: furp }); if (tm) clipTo(x, tp, () => tm(x));
  r.pre?.();
  part(x, tube(r.spine, 0.7, 0.8), K.B, { soft: 1.3, fn: x => { x.globalAlpha = r.belly ?? 0.6; part(x, tube(r.spine.map(p => [p[0], p[1] + p[2] * 0.72, p[2] * 0.4] as TubePt), 0.7, 0.8), K.BL, { line: false, flat: true }); x.globalAlpha = 1; furp(x); } }); if (r.mark) clipTo(x, tube(r.spine, 0.7, 0.8), () => r.mark!(x));
  leg(r.nh, K.B); leg(r.nf, K.B);
  head();
}
const at = (x: Ctx, hx: number, hy: number, a: number, k: number, fn: () => void) => { x.save(); x.translate(hx, hy); x.rotate(a); x.scale(k, k); fn(); x.restore(); };

type CatO = { open?: number; ruff?: boolean; sabre?: number; mane?: string; iris?: string; tear?: boolean; face?: Mark; earBack?: string; broad?: number };
function catHead(x: Ctx, K: Kit, hx: number, hy: number, a: number, k: number, o: CatO = {}) {
  at(x, hx, hy, a, k, () => { const op = o.open ?? 0, b = o.broad ?? 1;
    if (o.mane) { const M = ramp(o.mane); part(x, tubeLoop([[2, -10.6], [-5, -12], [-12, -8], [-15, 0], [-14, 9], [-8, 15], [0, 15.6], [5, 11], [3, 5], [-1, 0], [1, -6]]), M, { soft: 1.2, fn: x => { const r = rng(7); for (let i = 0; i < 90; i++) { const px = -15 + r() * 20, py = -12 + r() * 28; x.globalAlpha = 0.8; line(x, r() < 0.5 ? M[1] : M[5], 0.5, px, py, px - 1.4, py + 3.6); } x.globalAlpha = 1; } }); }
    part(x, tubeLoop([[0.4, -5.6], [1, -9.8], [3.6, -10.4], [5.4, -6.4]]), K.D, { lw: 0.45 });                                            // far ear
    x.save(); x.translate(1.6, 3.6); x.rotate(op * 0.62); x.translate(-1.6, -3.6);
    part(x, tubeLoop([[0.6, 3.4], [6, 4.2], [11, 3.8], [13.3, 3.4], [13.1, 5.4], [9, 6.8 * b], [3, 6.6 * b]]), K.BL, { lw: 0.5 });      // lower jaw
    if (op > 0.2) { tri(x, '#fbf6e6', 10.8, 3.9, 12.2, 3.9, 11.6, 1.6); for (let i = 0; i < 3; i++) tri(x, '#efe8d2', 6 + i * 1.5, 4.1, 7 + i * 1.5, 4.1, 6.5 + i * 1.5, 3); }
    x.restore();
    if (op > 0.1) part(x, tubeLoop([[2.6, 3.4], [13.2, 2.6], [13.4 - op * 3, 3.2 + op * 7.6], [3.6, 4.6 + op * 2]]), MOUTH, { line: false, flat: true });
    part(x, tubeLoop([[-3, -5.6 * b], [2, -7.4 * b], [7, -6.4 * b], [10.6, -3.8], [13.4, -1.8], [14.2, 0.6], [13.4, 3], [9, 3.6], [4, 4.2], [-2, 4.8 * b], [-4, 0]]), K.B, { lw: 0.55, fn: x => { pattern(x, K, 'fur', -6, -9, 16, 7, 9);
      x.globalAlpha = 0.85; dot(x, K.BL[4], 10.8, 1.6, 3.8, 2.3); x.globalAlpha = 1; } });
    if (o.face) clipTo(x, tubeLoop([[-3, -5.6 * b], [2, -7.4 * b], [7, -6.4 * b], [9, -3.8], [8, 0], [4, 4.2], [-2, 4.8 * b], [-4, 0]]), () => o.face!(x));
    if (o.ruff) for (let i = 0; i < 5; i++) tri(x, K.BL[3], -2.6 + i * 1.1, 3.6 + i * 0.3, -0.6 + i * 1.1, 4 + i * 0.3, -3.6 + i * 1.2, 8 + i * 0.2);    // cheek ruff
    if (op > 0.2) { tri(x, '#fffaf0', 10.6, 3.2, 12.2, 3, 11.2, 6.2); for (let i = 0; i < 3; i++) tri(x, '#f4eedc', 6.6 + i * 1.3, 3.7, 7.5 + i * 1.3, 3.65, 7 + i * 1.3, 4.8); }
    if (o.sabre) part(x, tube([[11.2, 3, 1.05], [11.2, 3 + o.sabre * 0.5, 0.9], [10.2, 3 + o.sabre, 0.1]], 0.3, 0.3), IV, { lw: 0.4 });
    part(x, tubeLoop([[-3, -5], [-2.6, -9.6], [0, -10.6], [2.4, -6.6]]), K.B, { lw: 0.5, fn: x => { dot(x, o.earBack ?? '#b88a7a', -0.6, -7.4, 1.2, 1.9); } });  // near ear
    tri(x, '#1a100c', 13, -1.4, 14.6, 0, 13, 0.8);                                                                                       // nose
    if (op < 0.2) stroke(x, K.B[0], 0.5, [[14, 1.2], [11.4, 3.2], [7.4, 3.4]]);
    if (o.tear) stroke(x, '#1c120a', 0.7, [[7.2, -1.6], [8.6, 1], [10.6, 3.2]]);
    eye(x, 6.6, -2.7, 1.15 * K.er, K.B[0], o.iris ?? '#d8b040'); stroke(x, K.B[0], 0.5, [[4.6, -4.2], [6.6, -4.6], [8.8, -3.6]]);
    for (let i = 0; i < 3; i++) dot(x, K.B[0], 9.6 + i * 1.1, 1.4 + (i % 2) * 0.7, 0.24); });
}
type DogO = { open?: number; ears?: 'point' | 'round'; sn?: number; iris?: string; face?: Mark; dark?: string };
function dogHead(x: Ctx, K: Kit, hx: number, hy: number, a: number, k: number, o: DogO = {}) {
  at(x, hx, hy, a, k, () => { const op = o.open ?? 0, sn = o.sn ?? 1, X = (v: number) => (v > 8 ? 8 + (v - 8) * sn : v), S = (P: Pt[]) => P.map(p => [X(p[0]), p[1]] as Pt);
    const earP: Pt[] = [[-2.6, -4.4], [-1.8, -10.4], [0.2, -12], [2.8, -5.8]], ear = (dx: number, R: string[]) => (o.ears === 'round' ? part(x, ell(-0.4 + dx, -7.4, 2.7, 3.2, -0.15), R, { lw: 0.5, fn: x => dot(x, '#b88a7a', dx, -7, 1.3, 1.8) }) : part(x, tubeLoop(earP.map(p => [p[0] + dx, p[1]] as Pt)), R, { lw: 0.5, fn: x => tri(x, '#b88a7a', -1.4 + dx, -5.4, -0.2 + dx, -10, 1.4 + dx, -5.6) }));
    ear(3.4, K.D);
    x.save(); x.translate(1.6, 3.6); x.rotate(op * 0.6); x.translate(-1.6, -3.6);
    part(x, tubeLoop(S([[0.6, 3.4], [7, 3.8], [13, 3.2], [17.6, 2.8], [17.4, 4.4], [12, 5.8], [3, 6.2]])), K.BL, { lw: 0.5 });
    if (op > 0.2) { tri(x, '#fbf6e6', X(15.2), 3.2, X(16.6), 3.1, X(16), 0.9); for (let i = 0; i < 4; i++) tri(x, '#efe8d2', X(7.6 + i * 1.7), 3.7, X(8.8 + i * 1.7), 3.6, X(8.2 + i * 1.7), 2.5); part(x, tubeLoop(S([[5, 3.9], [10, 3.6], [15, 3.4], [10, 4.6]])), ramp('#d86a6a'), { line: false, flat: true }); }
    x.restore();
    if (op > 0.1) part(x, tubeLoop(S([[2.6, 3.2], [17.6, 2], [17.6 - op * 4, 2.8 + op * 9], [3.6, 4.4 + op * 2]])), MOUTH, { line: false, flat: true });
    part(x, tubeLoop(S([[-3, -5], [2, -6.8], [6.6, -5.6], [9.6, -3.2], [14, -2.4], [18, -1.6], [19.2, 0.4], [18.4, 2.4], [12, 3], [6, 3.8], [-1, 4.8], [-4, 0]])), K.B, { lw: 0.55, fn: x => { pattern(x, K, 'fur', -6, -9, 22, 7, 9);
      if (o.dark) { x.globalAlpha = 0.8; part(x, tubeLoop(S([[9, -3.4], [14, -2.6], [19.4, -0.6], [19, 3], [10, 3.6], [8, 0]])), ramp(o.dark), { line: false, flat: true }); x.globalAlpha = 1; } else { x.globalAlpha = 0.8; dot(x, K.BL[4], X(13), 1.4, 5 * sn, 1.9); x.globalAlpha = 1; } } });
    if (o.face) clipTo(x, tubeLoop([[-3, -5], [2, -6.8], [6.6, -5.6], [8, -2], [6, 3.8], [-1, 4.8], [-4, 0]]), () => o.face!(x));
    if (op > 0.2) { tri(x, '#fffaf0', X(14.6), 2.6, X(16.2), 2.4, X(15.2), 5.4); for (let i = 0; i < 4; i++) tri(x, '#f4eedc', X(7.4 + i * 1.7), 3.4, X(8.6 + i * 1.7), 3.3, X(8 + i * 1.7), 4.5); }
    ear(0, K.B);
    dot(x, '#0c0806', X(18.8), -0.2, 1.3, 1.1);
    if (op < 0.2) stroke(x, K.B[0], 0.5, S([[18.6, 2.2], [13, 3], [8, 3.6]]));
    eye(x, 6.4, -2.5, 1.1 * K.er, K.B[0], o.iris ?? '#c89040'); stroke(x, K.B[0], 0.5, [[4.4, -4], [6.4, -4.4], [8.6, -3.4]]); });
}

// ---------------------------------------------------------------- coat marks
const spots = (seed: number, n: number, r0: number, c: string, al = 0.9): Mark => x => { const r = rng(seed); for (let i = 0; i < n; i++) { x.globalAlpha = al; dot(x, c, -26 + r() * 140, 10 + r() * 52, r0 * (0.7 + r() * 0.6), r0 * (0.6 + r() * 0.5), r() * 3); } x.globalAlpha = 1; };
const rosettes = (seed: number, n: number, rr: number, c: string, inner?: string, centre = false): Mark => x => { const r = rng(seed); for (let i = 0; i < n; i++) { const px = -20 + r() * 130, py = 14 + r() * 46, a0 = r() * 6;
  if (inner) { x.globalAlpha = 0.7; dot(x, inner, px, py, rr * 0.8, rr * 0.7); } x.globalAlpha = 0.92; for (let k = 0; k < 5; k++) { const a = a0 + k * 1.26; dot(x, c, px + Math.cos(a) * rr, py + Math.sin(a) * rr * 0.85, rr * 0.42, rr * 0.3, a + 1.57); } if (centre) dot(x, c, px + 0.2, py, rr * 0.24); } x.globalAlpha = 1; };
const vstripes = (c: string, step: number, w: number, y0 = 0, y1 = 64): Mark => x => { for (let sx = -22, i = 0; sx < 112; sx += step, i++) { const top = i % 2 === 0; x.globalAlpha = 0.92; const a = top ? y0 : y1, b = top ? y0 + (y1 - y0) * 0.72 : y1 - (y1 - y0) * 0.5, wob = Math.sin(i * 1.7) * 1.6;
  x.fillStyle = c; x.beginPath(); x.moveTo(sx - w / 2, a); x.quadraticCurveTo(sx + wob, (a + b) / 2, sx + wob * 0.4, b); x.quadraticCurveTo(sx + wob + w * 0.9, (a + b) / 2, sx + w / 2, a); x.closePath(); x.fill(); } x.globalAlpha = 1; };
const hbands = (c: string, y0: number, y1: number, step: number, w: number): Mark => x => { x.globalAlpha = 0.9; for (let y = y0; y < y1; y += step) line(x, c, w, -24, y, 116, y + 1.2); x.globalAlpha = 1; };
const both = (...m: Mark[]): Mark => x => m.forEach(f => f(x));

// ---------------------------------------------------------------- the animals
/** Cougar: a plain tawny cat in a low stalk, belly near the ground, long heavy tail held just off it. */
function cougar(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  quad(x, K, { spine: [[20, 44, 6], [32, 42.6, 7.4], [46, 42.6, 7.6], [58, 40.6, 8], [66, 40, 6.4], [73, 41.6, 5]], tail: [[17, 45, 2.2], [7, 50, 2.1], [-3, 53.6, 2], [-12, 52, 1.9], [-17, 48, 1.7]], tailCap: 1,
    tailMark: x => { x.globalAlpha = 0.8; part(x, ell(-15, 50, 5, 5), ramp('#2a1a10'), { line: false, flat: true }); x.globalAlpha = 1; },
    fh: { p: [[26, 45, 4], [34, 50, 2.9], [28, 55, 1.7], [31, 58, 1.6]] }, ff: { p: [[62, 44, 3.4], [70, 50, 2.3], [72, 55, 1.6], [78, 57.8, 1.5]], paw: [80.6, 58.8, 0] },
    nh: { p: [[22, 46, 5], [30, 51.6, 3.4], [22.6, 55.6, 1.9], [24.6, 58, 1.8]] }, nf: { p: [[58, 44, 4.2], [62, 51.6, 2.7], [60.6, 55.6, 1.8], [61.6, 58, 1.7]] } },
    () => catHead(x, K, 76, 42, 0.16, 0.92, { earBack: '#2a1a10', iris: '#c8b040' })); }

/** Cheetah: caught at full stretch in mid-air, spine flexed, long tail streaming behind as a rudder. */
function cheetah(x: Ctx, st: number, s: Spec) { const K = kit(st, s), sp = spots(5, 210, 1.45, '#1c120a', 1);
  quad(x, K, { spine: [[17, 35, 4.2], [28, 33, 5.2], [40, 33.6, 5], [52, 33, 6.8], [61, 31, 6], [68, 28.6, 4.2]], belly: 0.75,
    tail: [[15, 34, 1.9], [5, 31, 1.7], [-6, 31.6, 1.6], [-16, 28.6, 1.5], [-23, 24, 1.3]], tailCap: 1, tailMark: both(sp, x => { for (const tx of [-12, -16, -20]) line(x, '#1c120a', 1.5, tx, 20, tx + 3, 34); dot(x, '#fbf6ea', -23.6, 23.4, 1.6); }),
    mark: sp, pawR: 2.1,
    fh: { p: [[22, 35, 3.6], [13, 40, 2.4], [5, 41, 1.5], [-2, 44, 1.2]], paw: [-4.6, 45.4, -0.5] }, ff: { p: [[60, 34, 3], [71, 38, 2], [81, 37.6, 1.4], [89, 39, 1.1]], paw: [91.4, 39.8, 0.3] },
    nh: { p: [[20, 37, 4.4], [12, 43.6, 2.8], [3, 46, 1.7], [-4, 50, 1.4]], paw: [-6.4, 51.6, -0.6] }, nf: { p: [[57, 36, 3.6], [67, 42, 2.3], [77, 43.6, 1.5], [85, 46.6, 1.2]], paw: [87.4, 47.6, 0.4] } },
    () => catHead(x, K, 71, 27.6, -0.05, 0.74, { tear: true, face: spots(9, 30, 0.8, '#1c120a'), iris: '#d89a30', earBack: '#1c120a' })); }

/** Leopard: draped along a tree limb, legs and tail hanging, the way it rests and keeps its kills. */
function leopard(x: Ctx, st: number, s: Spec) { const K = kit(st, s), ro = rosettes(4, 95, 2.5, '#20140a', '#a8701e'), sp = spots(6, 170, 1.3, '#20140a', 1);
  quad(x, K, { spine: [[22, 36, 6], [34, 35, 7], [48, 35, 7.2], [60, 34, 6.6], [68, 32.4, 5.2]], mark: ro, legMark: sp, tailMark: both(sp, hbands('#20140a', 50, 62, 2.6, 1.1)),
    tail: [[19, 37, 2], [13, 44, 1.9], [11.6, 53, 1.7], [15, 59, 1.6], [20, 60.6, 1.4]], tailCap: 1,
    pre: () => part(x, tube([[2, 45, 3.4], [30, 43.4, 4.2], [60, 43, 4], [96, 40, 3]], 0.6, 0.6), BARK, { fn: x => { for (let i = 0; i < 24; i++) line(x, BARK[1], 0.45, 2 + i * 4, 38, 4 + i * 4, 50); } }),
    fh: { p: [[33, 40, 3.6], [34, 48, 2.3], [33, 55, 1.6]], paw: [33, 57.4, 1.5] }, ff: { p: [[64, 38, 3], [67, 46, 2], [66, 52, 1.5]], paw: [66, 54.4, 1.5] },
    nh: { p: [[27, 40, 4.4], [26.6, 49, 2.6], [27.6, 56, 1.8]], paw: [27.6, 58.6, 1.5] }, nf: { p: [[59, 39, 3.6], [61, 47.6, 2.3], [60, 54, 1.7]], paw: [60, 56.6, 1.5] } },
    () => catHead(x, K, 71, 32.6, 0.2, 0.94, { face: spots(8, 34, 0.8, '#20140a'), iris: '#b8d070', earBack: '#20140a' })); }

/** Jaguar: the stockiest big cat, short legs, barrel body, a huge head with the strongest bite, large rosettes with spots inside. */
function jaguar(x: Ctx, st: number, s: Spec) { const K = kit(st, s), ro = rosettes(3, 52, 3.5, '#1a100a', '#9a5614', true), sp = spots(6, 130, 1.6, '#1a100a', 1);
  quad(x, K, { spine: [[21, 37, 7.4], [32, 36, 9], [46, 36.4, 9.6], [58, 35, 9.8], [66, 34, 8.2], [72, 35, 6.6]], mark: ro, legMark: sp, pawR: 3.1,
    tail: [[17, 37, 2.3], [10, 43, 2.1], [7, 50, 1.9], [9, 55, 1.7]], tailCap: 1, tailMark: both(sp, hbands('#1a100a', 49, 58, 2.6, 1.2)),
    fh: H(29, 40, 31, 2.9), ff: Fo(64, 40, 68, 2.9), nh: H(24, 41, 23, 3.4), nf: Fo(59, 41, 58, 3.5) },
    () => catHead(x, K, 76, 36.6, 0.3, 1.24, { open: 0.45, broad: 1.12, face: spots(8, 30, 0.9, '#1a100a'), iris: '#c8c060', earBack: '#1a100a' })); }

/** Lion: standing tall and roaring, the male under a full dark mane, tail ending in a tuft. */
function lion(x: Ctx, st: number, s: Spec) { const K = kit(st, s), male = st === 2 && s.mane !== false;
  quad(x, K, { spine: [[20, 33, 6.6], [32, 31.6, 8], [46, 31, 8.4], [58, 28.6, 9.2], [66, 25, 7.4], [72, 21, 6]],
    tail: [[16, 33, 1.9], [9, 39, 1.6], [6, 47, 1.4], [8, 53, 1.3]], tailCap: 0.6, tailMark: x => part(x, ell(8.4, 54, 2.6, 3.4), ramp('#3a2414'), { line: false, flat: true }),
    fh: H(28, 36, 31, 2.8), ff: Fo(63, 34, 67, 2.7), nh: H(23, 37, 22, 3.3), nf: Fo(58, 35, 58, 3.3), pawR: 3 },
    () => catHead(x, K, 75, 19.6, -0.3, 1.14, { open: 0.85, mane: male ? '#6a4420' : undefined, iris: '#c89a40', earBack: '#3a2414' })); }

/** Tiger: a long striped body in a slow prowl, one forepaw lifted, head carried low, white ruff on the cheeks. */
function tiger(x: Ctx, st: number, s: Spec) { const K = kit(st, s), vs = vstripes('#1c1410', 5.2, 3), hb = hbands('#1c1410', 36, 60, 3.6, 1.7);
  quad(x, K, { spine: [[18, 36, 6.8], [30, 34.6, 8.2], [46, 35, 8.6], [60, 34, 9], [68, 35, 7.4], [75, 37.6, 6]], mark: vs, legMark: hb, pawR: 3.1,
    tail: [[14, 36, 2.2], [5, 41, 2], [-2, 48, 1.9], [-6, 44, 1.7], [-7, 38, 1.5]], tailCap: 1, tailMark: both(vstripes('#1c1410', 4.2, 2.4, 30, 54), x => dot(x, '#1c1410', -7, 37.4, 1.9)),
    fh: H(27, 39, 32, 3), ff: { p: [[66, 40, 4.6], [74, 46, 3], [79, 50, 2], [84, 52, 1.8]], paw: [86.6, 53.4, 0.5] }, nh: H(21, 40, 17, 3.5), nf: Fo(60, 40, 61, 3.5) },
    () => catHead(x, K, 79, 39.6, 0.3, 1.16, { ruff: true, iris: '#d8b040', earBack: '#1c1410', face: x => { for (const [a, b, c, d] of [[-1, -6, 2, -3], [1.6, -7, 4, -4.4], [-2.6, -1, 1, 0.4], [-2, 2, 1.4, 2.6], [4.6, -6.6, 6, -5]] as const) line(x, '#1c1410', 1.1, a, b, c, d); } })); }

/** Sabre-tooth cat: bear-heavy forequarters sloping down to a bobtail, mouth shut with both sabres past the chin. */
function sabre(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  quad(x, K, { spine: [[21, 37, 6.4], [32, 34.6, 8], [46, 32, 9.2], [58, 28.6, 10.4], [66, 27, 8.6], [72, 28, 6.8]], mark: spots(12, 60, 0.9, K.B[1], 0.5), pawR: 3.3,
    tail: [[17, 36, 2.2], [12, 38.6, 2]], tailCap: 1.2,
    fh: H(28, 40, 31, 3), ff: Fo(65, 36, 70, 3.4), nh: H(23, 41, 22, 3.5), nf: Fo(59, 37, 59, 4.2) },
    () => catHead(x, K, 76, 28, 0.22, 1.18, { sabre: st === 2 ? 8.6 : st === 1 ? 5 : 2.4, open: 0.12, broad: 1.06, iris: '#d8d070', earBack: '#6a4a28' })); }

/** Grey wolf: planted on all fours, muzzle thrown up in a howl, brush tail hanging. */
function wolf(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  quad(x, K, { spine: [[21, 35, 6], [32, 34, 7], [46, 34, 7.2], [57, 32, 7.8], [63, 27, 6.2], [66.6, 21, 5]], belly: 0.8,
    mark: x => { x.globalAlpha = 0.5; part(x, tube([[18, 30, 3], [34, 28, 3.4], [50, 27.6, 3.6], [62, 23, 3]], 1, 1), dark(K.A, 1), { line: false, flat: true }); x.globalAlpha = 1; },
    tail: [[18, 36, 2.6], [12, 42, 3.4], [9, 50, 3.2], [8, 56, 1.6]], tailCap: 1, tailMark: x => { x.globalAlpha = 0.7; dot(x, K.A[1], 8, 55, 3, 3); x.globalAlpha = 1; },
    fh: H(28, 38, 31, 2.3), ff: Fo(61, 37, 64, 2.2), nh: H(23, 39, 22, 2.7), nf: Fo(57, 38, 56, 2.6), pawR: 2.4 },
    () => { for (let i = 0; i < 9; i++) tri(x, K.A[2], 60 - i * 0.5, 22 + i * 1.6, 61.6 - i * 0.3, 23.4 + i * 1.6, 56.6 - i * 0.4, 24.4 + i * 1.8); dogHead(x, K, 68, 18.6, -1.02, 0.98, { open: 0.5, iris: '#d8b040' }); }); }

/** Dire wolf: heavier than any living wolf, broad head held low, hackles up, tail straight out behind. */
function dire(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  quad(x, K, { spine: [[19, 35, 7], [31, 33.6, 8.4], [46, 33, 9], [58, 32, 9.6], [66, 34, 7.8], [73, 37, 6.2]],
    tail: [[15, 35, 2.8], [6, 34, 3.6], [-4, 35, 3.2], [-10, 37, 1.6]], tailCap: 1,
    pre: () => { for (let i = 0; i < 20; i++) tri(x, K.A[2], 26 + i * 2.3, 27.4 + Math.abs(i - 14) * 0.3, 28.6 + i * 2.3, 27.2 + Math.abs(i - 14) * 0.3, 26.4 + i * 2.3, 22.4 + Math.abs(i - 14) * 0.3); },
    fh: H(27, 39, 31, 2.9), ff: Fo(64, 39, 69, 2.9), nh: H(22, 40, 20, 3.4), nf: Fo(59, 40, 59, 3.4), pawR: 3 },
    () => dogHead(x, K, 77, 39, 0.26, 1.2, { open: 0.4, sn: 0.9, iris: '#e0a030', dark: '#2a2018' })); }

/** Tasmanian tiger: a dog-shaped marsupial, stiff thick-based tail, dark bars over the rump, jaws that gape astonishingly wide. */
function thyla(x: Ctx, st: number, s: Spec) { const K = kit(st, s), bars: Mark = x => { for (let i = 0; i < 15; i++) { const sx = 8 + i * 3.1, len = 6 + Math.sin(i / 14 * Math.PI) * 10; x.globalAlpha = 0.92; x.fillStyle = '#2a1c10'; x.beginPath(); x.moveTo(sx - 0.9, 20); x.lineTo(sx + 0.9, 20); x.lineTo(sx + 0.5, 28 + len); x.lineTo(sx - 0.3, 28 + len); x.closePath(); x.fill(); } x.globalAlpha = 1; };
  quad(x, K, { spine: [[22, 36, 5.4], [33, 34.6, 6.6], [46, 34, 6.8], [58, 33, 7], [65, 31.6, 5.6], [71, 30, 4.6]], mark: bars, legMark: () => {}, fur: true,
    tail: [[20, 37, 3.6], [11, 41, 2.6], [2, 46, 1.8], [-6, 50, 1.1]], tailCap: 0.8, tailMark: bars,
    fh: { p: [[29, 39, 3.2], [33.6, 47, 2.2], [28, 53, 1.3], [29.6, 58, 1.2]] }, ff: Fo(62, 38, 65, 2), nh: { p: [[24, 40, 3.8], [29, 48.6, 2.6], [22.6, 54, 1.5], [24, 58, 1.4]] }, nf: Fo(58, 39, 57, 2.3), pawR: 2.3 },
    () => dogHead(x, K, 73, 28.6, -0.12, 0.96, { open: 1.25, sn: 0.92, ears: 'round', iris: '#5a4020' })); }

/** Spotted hyena: high shoulders sloping to a low rump, thick neck, round ears, head up and laughing. */
function hyena(x: Ctx, st: number, s: Spec) { const K = kit(st, s), sp = spots(41, 100, 2, '#33200f', 1), socks: Mark = x => { x.globalAlpha = 0.6; x.fillStyle = '#2a1c14'; x.fillRect(-20, 50, 140, 12); x.globalAlpha = 1; };
  quad(x, K, { spine: [[22, 38, 5.8], [32, 36, 7.4], [44, 33, 8.2], [55, 29.6, 9], [62, 26, 7.6], [68, 21, 6], [72, 17.6, 5.2]], mark: sp, legMark: both(sp, socks),
    tail: [[19, 38, 1.8], [15, 44, 2.1], [14, 50, 1.6]], tailCap: 1, tailMark: x => { x.globalAlpha = 0.85; x.fillStyle = '#2a1c14'; x.fillRect(8, 44, 14, 10); x.globalAlpha = 1; },
    pre: () => { for (let i = 0; i < 17; i++) tri(x, K.A[2], 30 + i * 2.5, 30.4 - i * 0.86, 32.6 + i * 2.5, 30 - i * 0.86, 30.4 + i * 2.5, 26.4 - i * 0.86); },
    fh: H(30, 42, 33, 2.3), ff: Fo(61, 36, 64, 2.4), nh: H(25, 43, 24, 2.7), nf: Fo(56, 37, 56, 2.9), pawR: 2.6 },
    () => dogHead(x, K, 74, 16.6, -0.1, 1.06, { open: 0.7, sn: 0.72, ears: 'round', iris: '#3a2a1a', dark: '#2a1c14', face: spots(8, 14, 1, '#33200f') })); }

export const PLANS: Record<string, (x: Ctx, st: number, s: Spec) => void> = { cougar, cheetah, leopard, jaguar, lion, tiger, sabre, wolf, dire, thyla, hyena };
