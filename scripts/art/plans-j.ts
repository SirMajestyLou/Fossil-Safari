// Body plans, part J: the cats and dogs, each posed on its own so no two share a silhouette.
// One small rig (spine, four jointed legs, tail, a head drawn in its own turned and scaled space) and a pose per animal.
// All face right; the ground is y = 60.
import type { Ctx } from './lib';
import { rng } from './lib';
import { tube, poly, ell, tubeLoop, part, clipTo, stroke, eye, line, dot, tri, ramp, dark, type TubePt, type Pt, props, prop } from './geom';
import { kit, pattern, type Spec, type Kit } from './plans-a';

const MOUTH = ['#140406', '#1c0608', '#24080a', '#2c0a0c', '#340c10', '#3c1014'], TONGUE = ['#8a3a44', '#b85a62', '#d0747a', '#dc8a8e', '#e69ea0', '#f0b4b4'];
const IV = ['#5a4a34', '#9a8a6c', '#cdbf9e', '#e6dcc2', '#f4eedc', '#fffcf2'];
const BARK = ramp('#6a4a30'), GREENR = ramp('#4c8a3a'), LIMB = ['#2e2a26', '#5a544c', '#7e786e', '#a09a8e', '#beb8aa', '#d8d2c4'];
props(BARK, GREENR, LIMB); void prop;
props(ramp('#7a766e'), ['#0e2a14', '#1a4a22', '#28682e', '#3a8a3c', '#58aa50', '#84c870'], ['#0a1e10', '#123418', '#1a4a20', '#24602a', '#327a36', '#489a48'], ['#5a4a18', '#8a7428', '#b89c3c', '#d8be5a', '#ecd884', '#f8ecb0'], ['#3a3010', '#5a4a18', '#7a6624', '#9a8434', '#b8a04a', '#d0bc6a']);
export type Mark = (x: Ctx) => void;
export type Leg = { p: TubePt[]; paw?: [number, number, number] };
export type Rig = { spine: TubePt[]; tail: TubePt[]; tailCap?: number; fh: Leg; ff: Leg; nh: Leg; nf: Leg; pawR?: number; mark?: Mark; legMark?: Mark; tailMark?: Mark; pre?: () => void; fur?: boolean; belly?: number };

/** a standing hind leg: hip, knee forward, hock back, straight down to the paw */
export const H = (hx: number, hy: number, fx: number, w: number): Leg => ({ p: [[hx, hy, w * 1.7], [hx + (fx - hx) * 0.3 + 3.6, hy + (58 - hy) * 0.44, w * 1.12], [fx - 2.6, hy + (58 - hy) * 0.74, w * 0.6], [fx, 57.6, w * 0.58]] });
/** a standing foreleg: shoulder, elbow a little back, wrist, paw */
export const Fo = (sx: number, sy: number, fx: number, w: number): Leg => ({ p: [[sx, sy, w * 1.55], [sx + (fx - sx) * 0.4 - 1.2, sy + (58 - sy) * 0.46, w * 1.02], [fx + 0.3, sy + (58 - sy) * 0.78, w * 0.64], [fx, 57.6, w * 0.6]] });

export function quad(x: Ctx, K: Kit, r: Rig, head: () => void) {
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

type CatO = { open?: number; ruff?: boolean; sabre?: number; mane?: string; iris?: string; tear?: boolean; face?: Mark; earBack?: string; broad?: number; fang?: number };
function catHead(x: Ctx, K: Kit, hx: number, hy: number, a: number, k: number, o: CatO = {}) {
  at(x, hx, hy, a, k, () => { const op = o.open ?? 0, b = o.broad ?? 1, fg = o.fang ?? 1;
    if (o.mane) { const M = ramp(o.mane); x.save(); x.scale(1.34, 1.3); part(x, tubeLoop([[2, -10.6], [-5, -12], [-12, -8], [-15, 0], [-14, 9], [-8, 15], [0, 15.6], [5, 11], [3, 5], [-1, 0], [1, -6]]), M, { soft: 1.2, fn: x => { const r = rng(7); for (let i = 0; i < 90; i++) { const px = -15 + r() * 20, py = -12 + r() * 28; x.globalAlpha = 0.8; line(x, r() < 0.5 ? M[1] : M[5], 0.5, px, py, px - 1.4, py + 3.6); } x.globalAlpha = 1; } }); x.restore(); }
    part(x, tubeLoop([[0.4, -5.6], [1, -9.8], [3.6, -10.4], [5.4, -6.4]]), K.D, { lw: 0.45 });                                            // far ear
    if (op > 0.1) part(x, tubeLoop([[2.6, 3.2], [13, 2.6], [13.2 - op * 2, 3.4 + op * 4.8], [3.4, 4.6 + op * 1.2]]), MOUTH, { line: false, flat: true });       // the dark inside of the mouth, behind the jaw
    x.save(); x.translate(1.6, 3.6); x.rotate(op * 0.4); x.translate(-1.6, -3.6);
    part(x, tubeLoop([[0.6, 3.4], [6, 4.2], [11, 3.8], [12.6, 3.4], [12.4, 5.2], [9, 6.6 * b], [3, 6.6 * b]]), K.B, { lw: 0.5 });      // lower jaw
    if (op > 0.2) part(x, tubeLoop([[4.4, 3.9], [8, 3.3], [10.4, 3.7], [8, 4.5]]), TONGUE, { line: false, flat: true });
    if (op > 0.2) { tri(x, '#fbf6e6', 10.8 - fg * 0.2, 3.9, 12.2 + fg * 0.2, 3.9, 11.6, 3.9 - 2.3 * fg); for (let i = 0; i < 3; i++) tri(x, '#efe8d2', 6 + i * 1.5, 4.1, 7 + i * 1.5, 4.1, 6.5 + i * 1.5, 3); }
    x.restore();
    
    part(x, tubeLoop([[-3, -5.6 * b], [2, -7.4 * b], [7, -6.4 * b], [10.6, -3.8], [13.4, -1.8], [14.2, 0.6], [13.4, 3], [9, 3.6], [4, 4.2], [-2, 4.8 * b], [-4, 0]]), K.B, { lw: 0.55, fn: x => { pattern(x, K, 'fur', -6, -9, 16, 7, 9);
      x.globalAlpha = 0.85; dot(x, K.BL[4], 10.8, 1.6, 3.8, 2.3); x.globalAlpha = 1; } });
    if (o.face) clipTo(x, tubeLoop([[-3, -5.6 * b], [2, -7.4 * b], [7, -6.4 * b], [9, -3.8], [8, 0], [4, 4.2], [-2, 4.8 * b], [-4, 0]]), () => o.face!(x));
    if (o.ruff) for (let i = 0; i < 5; i++) tri(x, K.BL[3], -2.6 + i * 1.1, 3.6 + i * 0.3, -0.6 + i * 1.1, 4 + i * 0.3, -3.6 + i * 1.2, 8 + i * 0.2);    // cheek ruff
    if (op > 0.2) { tri(x, '#fffaf0', 10.6 - fg * 0.3, 3.2, 12.2 + fg * 0.3, 3, 11.2, 3.2 + 3 * fg); for (let i = 0; i < 3; i++) tri(x, '#f4eedc', 6.6 + i * 1.3, 3.7, 7.5 + i * 1.3, 3.65, 7 + i * 1.3, 4.8); }
    if (o.sabre) { part(x, tube([[12.4, 2.6, 1.5], [12.6, 2.6 + o.sabre * 0.5, 1.3], [11.4, 2.6 + o.sabre, 0.2]], 0.3, 0.3), dark(IV, 0.8), { lw: 0.5 }); part(x, tube([[10.6, 3, 1.7], [10.8, 3 + o.sabre * 0.5, 1.5], [9.6, 3 + o.sabre, 0.2]], 0.3, 0.3), ['#8a8270', '#d8d2c0', '#f4f0e4', '#ffffff', '#ffffff', '#ffffff'], { lw: 0.6 }); }
    part(x, tubeLoop([[-3, -5], [-2.6, -9.6], [0, -10.6], [2.4, -6.6]]), K.B, { lw: 0.5, fn: x => { dot(x, o.earBack ?? '#b88a7a', -0.6, -7.4, 1.2, 1.9); } });  // near ear
    tri(x, '#1a100c', 13, -1.4, 14.6, 0, 13, 0.8);                                                                                       // nose
    if (op < 0.2) stroke(x, K.B[0], 0.5, [[14, 1.2], [11.4, 3.2], [7.4, 3.4]]);
    if (o.tear) stroke(x, '#1c120a', 0.7, [[7.2, -1.6], [8.6, 1], [10.6, 3.2]]);
    eye(x, 6.6, -2.7, 1.5 * K.er, K.B[0], o.iris ?? '#d8b040'); stroke(x, K.B[0], 0.9, [[4.2, -4.6], [6.6, -4.9], [9.2, -3.4]]);
    for (let i = 0; i < 3; i++) dot(x, K.B[0], 9.6 + i * 1.1, 1.4 + (i % 2) * 0.7, 0.24); });
}
type DogO = { open?: number; ears?: 'point' | 'round'; sn?: number; iris?: string; face?: Mark; dark?: string };
function dogHead(x: Ctx, K: Kit, hx: number, hy: number, a: number, k: number, o: DogO = {}) {
  at(x, hx, hy, a, k, () => { const op = o.open ?? 0, sn = o.sn ?? 1, X = (v: number) => (v > 8 ? 8 + (v - 8) * sn : v), S = (P: Pt[]) => P.map(p => [X(p[0]), p[1]] as Pt);
    const earP: Pt[] = [[-2.6, -4.4], [-1.8, -10.4], [0.2, -12], [2.8, -5.8]], ear = (dx: number, R: string[]) => (o.ears === 'round' ? part(x, ell(-0.4 + dx, -7.4, 2.7, 3.2, -0.15), R, { lw: 0.5, fn: x => dot(x, '#b88a7a', dx, -7, 1.3, 1.8) }) : part(x, tubeLoop(earP.map(p => [p[0] + dx, p[1]] as Pt)), R, { lw: 0.5, fn: x => tri(x, '#b88a7a', -1.4 + dx, -5.4, -0.2 + dx, -10, 1.4 + dx, -5.6) }));
    ear(3.4, K.D);
    if (op > 0.1) part(x, tubeLoop(S([[2.6, 3.2], [17.6, 2], [17.8 - op * 2.6, 2.8 + op * 6], [3.6, 4.4 + op * 1.2]])), MOUTH, { line: false, flat: true });
    x.save(); x.translate(1.6, 3.6); x.rotate(op * 0.4); x.translate(-1.6, -3.6);
    part(x, tubeLoop(S([[0.6, 3.4], [7, 3.8], [13, 3.2], [17, 2.8], [16.8, 4.4], [12, 5.8], [3, 6.2]])), K.B, { lw: 0.5 });
    if (op > 0.2) { tri(x, '#fbf6e6', X(15.2), 3.2, X(16.6), 3.1, X(16), 0.9); for (let i = 0; i < 4; i++) tri(x, '#efe8d2', X(7.6 + i * 1.7), 3.7, X(8.8 + i * 1.7), 3.6, X(8.2 + i * 1.7), 2.5); part(x, tubeLoop(S([[6, 3.9], [10, 3.5], [14, 3.5], [10, 4.5]])), TONGUE, { line: false, flat: true }); }
    x.restore();
    part(x, tubeLoop(S([[-3, -5], [2, -6.8], [6.6, -5.6], [9.6, -3.2], [14, -2.4], [18, -1.6], [19.2, 0.4], [18.4, 2.4], [12, 3], [6, 3.8], [-1, 4.8], [-4, 0]])), K.B, { lw: 0.55, fn: x => { pattern(x, K, 'fur', -6, -9, 22, 7, 9);
      if (o.dark) { part(x, tubeLoop(S([[8.6, -3.6], [14, -2.8], [19.4, -0.8], [19, 3], [10, 3.8], [7.6, 0]])), [o.dark, o.dark, o.dark, o.dark, o.dark, o.dark], { line: false, flat: true }); } else { x.globalAlpha = 0.8; dot(x, K.BL[4], X(13), 1.4, 5 * sn, 1.9); x.globalAlpha = 1; } } });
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

export const claws = (x: Ctx, px: number, py: number, a: number, k = 1) => at(x, px, py, a, k, () => { for (let i = -1; i <= 1; i++) tri(x, '#f4eedc', 1.6, i * 1.5 - 0.6, 1.6, i * 1.5 + 0.6, 4.6, i * 1.7 + 0.6); });
// ---------------------------------------------------------------- the animals
/** Cougar: muscular and long-bodied, forepaws up on a boulder, small round head snarling, very long heavy tail with a dark tip. */
function cougar(x: Ctx, st: number, s: Spec) { const K = kit(st, s), ROCK = ramp('#7a766e');
  quad(x, K, { spine: [[22, 37, 8], [33, 34.6, 9.4], [46, 32, 9.4], [57, 27.6, 9.8], [64, 22.6, 7.8], [69, 18, 6.2]], pawR: 3.3, belly: 0.8,
    tail: [[18, 38, 3.2], [11, 43, 3.1], [6, 50, 3], [7, 56, 2.9], [13, 58, 2.7]], tailCap: 1,
    tailMark: x => { x.globalAlpha = 0.9; part(x, ell(12, 57.6, 5, 4), ramp('#2a1a10'), { line: false, flat: true }); x.globalAlpha = 1; },
    pre: () => part(x, tubeLoop([[56, 60], [58, 50], [64, 44], [76, 42.6], [86, 46], [91, 54], [92, 60]]), ROCK, { lw: 0.6, fn: x => { for (const [a, b, c, d] of [[62, 48, 70, 52], [74, 45, 80, 56], [84, 50, 88, 58]] as const) line(x, ROCK[0], 1, a, b, c, d); } }),
    fh: H(30, 41, 33, 3.2), ff: { p: [[65, 30, 4.6], [70, 36, 3.2], [75, 41, 2.3]], paw: [78, 42.6, 0] },
    nh: H(24, 42, 23, 3.9), nf: { p: [[60, 32, 5.6], [64, 39, 3.8], [68, 44, 2.6]], paw: [71, 45.4, 0] } },
    () => catHead(x, K, 71, 16.6, -0.12, 0.9, { open: 0.55, earBack: '#2a1a10', iris: '#d8c040' })); }

/** Cheetah: caught at full stretch in mid-air, spine flexed, long tail streaming up behind as a rudder. */
function cheetah(x: Ctx, st: number, s: Spec) { const K = kit(st, s), sp = spots(5, 150, 1.9, '#1c120a', 1);
  x.save(); x.translate(44, 36); x.rotate(-0.12); x.translate(-44, -36);
  quad(x, K, { spine: [[17, 35, 6.8], [28, 32.6, 8], [40, 33, 7.4], [52, 32, 10], [60, 29, 8], [66, 26, 5.8]], belly: 0.8,
    tail: [[15, 34, 2.3], [8, 30, 2.2], [3, 23, 2.1], [2, 15, 2], [6, 9, 1.8]], tailCap: 1, tailMark: both(sp, x => { for (const ty of [20, 15.6, 11.6]) line(x, '#1c120a', 2, -4, ty, 12, ty - 1.4); dot(x, '#fbf6ea', 6.4, 8.4, 2); }),
    mark: sp, pawR: 3.1,
    fh: { p: [[22, 37, 5.2], [15, 43, 3.6], [9, 45, 2.5], [4, 48, 2]], paw: [2, 49.6, -0.5] }, ff: { p: [[59, 35, 4.6], [68, 39, 3.3], [76, 38.6, 2.4], [82, 40, 1.9]], paw: [84.6, 40.8, 0.3] },
    nh: { p: [[20, 39, 6.6], [13, 47, 4.3], [7, 50.6, 2.9], [2, 54.6, 2.3]], paw: [0, 56.4, -0.6] }, nf: { p: [[56, 37, 5.6], [64, 44.6, 3.7], [72, 47, 2.6], [78, 50, 2.1]], paw: [80.6, 51.2, 0.4] } },
    () => catHead(x, K, 70, 24.6, 0.04, 0.84, { tear: true, face: spots(9, 22, 1, '#1c120a'), iris: '#d89a30', earBack: '#1c120a' }));
  x.restore(); }

/** Leopard: draped along a thick tree limb with its legs and tail hanging loose, the way it rests and keeps its kills; coat packed with rosettes. */
function leopard(x: Ctx, st: number, s: Spec) { const K = kit(st, s), ro = rosettes(4, 60, 4.4, '#140c06', '#9a5c14'), sp = spots(6, 150, 1.7, '#20140a', 1);
  quad(x, K, { spine: [[19, 33, 8.4], [31, 32, 9.8], [45, 32, 10], [57, 30, 9.6], [64, 26, 7.8]], mark: ro, legMark: sp, pawR: 3, belly: 0.8, tailMark: both(sp, hbands('#20140a', 44, 62, 3.4, 1.6)),
    tail: [[15, 34, 2.8], [9, 41, 2.7], [7.6, 50, 2.5], [11, 56.6, 2.3], [17, 57.6, 2]], tailCap: 1,
    pre: () => { part(x, tube([[10, 50, 6], [28, 48.4, 6.8], [58, 48, 6.4], [82, 45, 5]], 0.6, 0.6), LIMB, { lw: 0.7, fn: x => { for (let i = 0; i < 12; i++) line(x, LIMB[0], 1, 0 + i * 8, 40, 4 + i * 8, 56); } });
      for (const [lx, ly, a] of [[83, 40, -0.6], [85, 46, 0.3], [11, 44, -2.2]] as const) at(x, lx, ly, a, 1, () => part(x, tubeLoop([[0, 0], [3.4, -2.2], [7.4, 0], [3.4, 2.2]]), GREENR, { lw: 0.4 })); },
    fh: { p: [[31, 38, 4.4], [32, 44, 3]], paw: [32, 44, 1.5] }, ff: { p: [[62, 36, 3.8], [64, 43, 2.7]], paw: [64, 43, 1.5] },
    nh: { p: [[25, 38, 5.6], [24.6, 48, 3.8], [25.6, 57, 2.8]], paw: [25.6, 60, 1.5] }, nf: { p: [[56, 37, 4.8], [58, 47, 3.4], [57, 56, 2.6]], paw: [57, 59, 1.5] } },
    () => catHead(x, K, 69, 25.6, 0.1, 1, { face: spots(8, 26, 1, '#20140a'), iris: '#b8d070', earBack: '#20140a' })); }

/** Jaguar: the stockiest big cat and the one that hunts in water. Stalking out of rainforest leaves with a forepaw lifted, barrel body low, huge broad head snarling, coat crowded with big rosettes that carry spots inside. */
function jaguar(x: Ctx, st: number, s: Spec) { const K = kit(st, s), ro = rosettes(3, 78, 3.7, '#160c06', '#8a4a10', true), sp = spots(6, 130, 1.9, '#160c06', 1), JG = ['#0e2a14', '#1a4a22', '#28682e', '#3a8a3c', '#58aa50', '#84c870'], JD = ['#0a1e10', '#123418', '#1a4a20', '#24602a', '#327a36', '#489a48'];
  const leaf = (lx: number, ly: number, a: number, k: number, R: string[]) => at(x, lx, ly, a, k, () => { part(x, tubeLoop([[0, 0], [8, -4.4], [18, -4], [25, 0], [18, 3.6], [8, 3.6]]), R, { lw: 0.6, fn: x => { line(x, R[0], 0.9, 0, 0, 24, 0); for (let i = 1; i < 5; i++) { line(x, R[1], 0.6, i * 4.6, 0, i * 4.6 + 3, -3.6); line(x, R[1], 0.6, i * 4.6, 0, i * 4.6 + 3, 3.2); } } }); });
  quad(x, K, { spine: [[21, 35, 9], [32, 33.6, 10.8], [46, 33.6, 11.6], [58, 33, 11.6], [66, 33, 9.6], [71, 34, 7.8]], mark: ro, legMark: sp, pawR: 3.7, belly: 0.75,
    tail: [[16, 34, 2.9], [9, 30, 2.7], [4, 23, 2.5], [6, 16, 2.3], [11, 13, 2]], tailCap: 1, tailMark: both(sp, hbands('#160c06', 10, 36, 3.2, 1.6)),
    pre: () => { for (const [fx, fa, fk] of [[14, -1.75, 1.5], [20, -1.4, 1.3], [10, -2.05, 1.1], [40, -1.65, 1.2], [46, -1.3, 1]] as const) leaf(fx, 60, fa, fk, JD); },
    fh: H(29, 40, 31, 3.6), ff: { p: [[66, 40, 5.6], [74, 46, 4.2], [80, 44, 3.3]], paw: [83.6, 43, -0.4] }, nh: H(24, 41, 23, 4.3), nf: Fo(59, 40, 58, 4.5) },
    () => { claws(x, 85.4, 42.4, -0.3, 1.1);       catHead(x, K, 74, 33.6, 0.14, 1.14, { open: 0.85, fang: 1.5, broad: 1.14, face: spots(8, 22, 1.1, '#160c06'), iris: '#d8d060', earBack: '#160c06' });
      for (const [fx, fa, fk] of [[12, -2, 0.42], [16, -1.3, 0.4], [42, -1.9, 0.4], [46, -1.2, 0.42], [74, -1.9, 0.36], [78, -1.2, 0.4]] as const) leaf(fx, 60, fa, fk, JG); }); }

/** Lion: the male in full roar, head thrown up under a huge dark mane that runs down the chest, deep-chested and planted wide, tufted tail lashing. */
function lion(x: Ctx, st: number, s: Spec) { const K = kit(st, s), male = st === 2 && s.mane !== false, M = ramp('#3e240e');
  quad(x, K, { spine: [[20, 34, 7.8], [32, 32, 9.4], [46, 31, 10], [58, 28, 11], [66, 24, 9], [71, 20, 7.2]], belly: 0.7,
    tail: [[16, 34, 2.2], [8, 32, 2], [3, 25, 1.8], [4, 17, 1.6]], tailCap: 0.6, tailMark: x => part(x, ell(4.4, 15.6, 3.2, 4.2), ramp('#3a2414'), { line: false, flat: true }),
    fh: H(29, 38, 32, 3.3), ff: Fo(64, 36, 70, 3.4), nh: H(24, 39, 22, 3.9), nf: Fo(58, 37, 58, 4.2), pawR: 3.6 },
    () => { if (male) part(x, tubeLoop([[54, 22], [64, 26], [70, 36], [66, 46], [58, 48], [52, 40], [50, 30]]), M, { soft: 1.2, fn: x => { const r = rng(5); for (let i = 0; i < 60; i++) { const px = 50 + r() * 20, py = 22 + r() * 26; line(x, r() < 0.5 ? M[1] : M[4], 0.7, px, py, px - 1, py + 4); } } });
      catHead(x, K, 74, 18.6, -0.38, 1.08, { open: 1, fang: 1.6, mane: male ? '#4e2e12' : undefined, iris: '#e0b040', earBack: '#3a2414' }); }); }

/** Tiger: reared up on its hind legs to fight, both huge forepaws slashing with claws out, roaring, tail lashing behind. */
function tiger(x: Ctx, st: number, s: Spec) { const K = kit(st, s), C = '#1c1410', GL = ['#5a4a18', '#8a7428', '#b89c3c', '#d8be5a', '#ecd884', '#f8ecb0'], GD = ['#3a3010', '#5a4a18', '#7a6624', '#9a8434', '#b8a04a', '#d0bc6a'];
  const grass = (L: readonly (readonly [number, number])[], R: string[]) => { for (const [gx, gh] of L) for (let i = -1; i <= 1; i++) part(x, tubeLoop([[gx + i * 2.4 - 1.3, 60], [gx + i * 4.2 - 0.3, 60 - gh * (1 - Math.abs(i) * 0.25)], [gx + i * 2.4 + 1.3, 60]]), R, { lw: 0.45 }); };
  const bars: Mark = x => { x.globalAlpha = 0.95; for (let i = -3; i < 16; i++) { const cx = 22 + i * 3.7, cy = 55 - i * 4.2, w = Math.sin(i * 2.1) * 2.4; x.fillStyle = C; x.beginPath(); x.moveTo(cx - 14, cy - 12.4); x.quadraticCurveTo(cx - 4 + w, cy - 4, cx + 1 + w, cy + 0.8); x.quadraticCurveTo(cx - 3 + w, cy - 1.6, cx - 16, cy - 9.6); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(cx + 14, cy + 12.4); x.quadraticCurveTo(cx + 6 - w, cy + 5, cx + 3 - w, cy + 1.6); x.quadraticCurveTo(cx + 7 - w, cy + 3, cx + 16, cy + 9.6); x.closePath(); x.fill(); } x.globalAlpha = 1; };
  quad(x, K, { spine: [[30, 46, 9.6], [36, 38, 10.8], [44, 30, 10.8], [52, 23, 10.6], [58, 17, 8.8], [62, 12.6, 7.2]], legMark: bars, pawR: 4.2, belly: 0.55,
    mark: bars,
    pre: () => grass([[14, 15], [19, 20], [24, 14], [52, 17], [57, 12]], GD),
    tail: [[25, 50, 2.9], [16, 52, 2.8], [8, 47, 2.6], [5, 39, 2.4], [8, 32, 2.1]], tailCap: 1, tailMark: both(hbands(C, 30, 54, 4.4, 2), x => dot(x, C, 8.4, 31.6, 2.6)),
    fh: { p: [[37, 48, 6.4], [47, 53, 4.4], [42, 57.4, 3.2]], paw: [47, 59, 0] }, ff: { p: [[60, 19, 5.2], [70, 16, 3.9], [78, 10, 3.1]], paw: [81, 7.6, -0.8] },
    nh: { p: [[30, 49, 7.8], [41, 54.6, 5.2], [33, 57.6, 3.6]], paw: [39, 59, 0] }, nf: { p: [[55, 25, 6.2], [66, 28.6, 4.6], [75, 24.6, 3.6]], paw: [78.6, 23, -0.5] } },
    () => { claws(x, 82.6, 6.6, -0.8, 1.6); claws(x, 80.4, 22.4, -0.4, 1.6); catHead(x, K, 65, 9.6, -0.3, 1.1, { open: 1.15, fang: 2, ruff: true, iris: '#f0d040', earBack: C, face: x => { dot(x, '#fffaf0', 5.8, -4.8, 1.6, 0.9); dot(x, '#fffaf0', 0.6, 2.4, 2, 1.7); for (const [a, b, c, d] of [[-2, -5.6, 1.6, -3.6], [-3, -0.6, 0.6, 0.4], [-2.4, 3, 1.4, 3.4]] as const) line(x, C, 1.2, a, b, c, d); } });
      grass([[28, 9], [35, 12], [44, 8], [50, 11], [10, 9]], GL); }); }

/** Sabre-tooth cat: built like a bear in front. Huge neck and shoulders dropping to a low rump and a bobtail, jaws swung wide open the way it struck, both long sabres clear, a heavy forepaw raised with claws out. */
function sabre(x: Ctx, st: number, s: Spec) { const K = kit(st, s), sab = st === 2 ? 11 : st === 1 ? 6 : 3;
  quad(x, K, { spine: [[22, 40, 7.4], [32, 37, 9.4], [45, 33, 11], [57, 27.6, 13], [65, 23, 11], [70, 19.6, 8.6]], mark: both(spots(12, 50, 1.5, K.B[1], 0.5), x => { x.globalAlpha = 0.5; for (let i = 0; i < 6; i++) line(x, K.B[0], 1.6, 30 + i * 6, 22 - i * 1.4, 33 + i * 6, 32 - i * 1.4); x.globalAlpha = 1; }), pawR: 4, belly: 0.75,
    tail: [[17, 40, 2.8], [12, 43, 2.5]], tailCap: 1.2,
    fh: H(29, 43, 32, 3.6), ff: { p: [[67, 34, 6], [76, 40, 4.4], [83, 37, 3.4]], paw: [86.6, 35.4, -0.5] }, nh: H(24, 44, 23, 4.3), nf: Fo(59, 38, 59, 5.2) },
    () => { claws(x, 88, 34.8, -0.5, 1.15); for (let i = 0; i < 8; i++) tri(x, K.B[1], 46 + i * 2.8, 22.4 - i * 1.1, 49.6 + i * 2.8, 21.4 - i * 1.1, 46 + i * 2.8, 17.4 - i * 1.1);
      catHead(x, K, 73.6, 17.6, -0.42, 1.14, { sabre: sab, open: 1.7, fang: 0.01, broad: 1.08, iris: '#e8e070', earBack: '#6a4a28' }); }); }

/** Grey wolf: thick winter coat, deep chest and heavy ruff, planted on all fours with its muzzle thrown up in a howl, brush tail hanging. */
function wolf(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  quad(x, K, { spine: [[21, 35, 7.6], [32, 33.6, 9], [46, 33.4, 9.4], [57, 31, 10.2], [63, 26, 8.4], [66.6, 20, 6.8]], belly: 0.8,
    mark: x => { x.globalAlpha = 0.55; part(x, tube([[18, 28.6, 3.6], [34, 26, 4.2], [50, 25.4, 4.4], [62, 21, 3.6]], 1, 1), dark(K.A, 1), { line: false, flat: true }); x.globalAlpha = 1; },
    tail: [[17, 36, 3.2], [11, 42, 4.4], [8, 50, 4.2], [7, 56.6, 2.2]], tailCap: 1, tailMark: x => { x.globalAlpha = 0.7; dot(x, K.A[1], 7, 55, 3.6, 3.6); x.globalAlpha = 1; },
    fh: H(28, 39, 31, 2.9), ff: Fo(62, 37, 65, 2.9), nh: H(23, 40, 22, 3.4), nf: Fo(57, 38, 56, 3.5), pawR: 3 },
    () => { for (let i = 0; i < 10; i++) tri(x, K.A[2], 61 - i * 0.5, 20 + i * 1.9, 63 - i * 0.3, 21.6 + i * 1.9, 56 - i * 0.4, 23 + i * 2.1); dogHead(x, K, 68, 17.6, -1.02, 1, { open: 0.5, iris: '#e8c040' }); }); }

/** Dire wolf: heavier than any living wolf, broad head held low, hackles up, tail straight out behind. */
function dire(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  quad(x, K, { spine: [[19, 35, 7], [31, 33.6, 8.4], [46, 33, 9], [58, 32, 9.6], [66, 34, 7.8], [73, 37, 6.2]],
    tail: [[15, 35, 2.8], [6, 34, 3.6], [-4, 35, 3.2], [-10, 37, 1.6]], tailCap: 1,
    pre: () => { for (let i = 0; i < 20; i++) tri(x, K.A[2], 26 + i * 2.3, 27.4 + Math.abs(i - 14) * 0.3, 28.6 + i * 2.3, 27.2 + Math.abs(i - 14) * 0.3, 26.4 + i * 2.3, 22.4 + Math.abs(i - 14) * 0.3); },
    fh: H(27, 39, 31, 2.9), ff: Fo(64, 39, 69, 2.9), nh: H(22, 40, 20, 3.4), nf: Fo(59, 40, 59, 3.4), pawR: 3 },
    () => dogHead(x, K, 77, 39, 0.26, 1.2, { open: 0.4, sn: 0.9, iris: '#e0a030', dark: '#2a2018' })); }

/** Tasmanian tiger: a wolf-shaped marsupial on the scent. Long muzzle carried low, round ears pricked, deep chest, long hocks, a stiff tail running straight out of the body like a kangaroo's, and bold dark bars from mid-back over the rump and tail base only. */
function thyla(x: Ctx, st: number, s: Spec) { const K = kit(st, s), C = '#1e120a';
  const bars: Mark = x => { x.globalAlpha = 0.97; x.fillStyle = C; for (let i = 0; i < 12; i++) { const sx = 5 + i * 3.9, len = 5 + Math.sin(Math.min(1, i / 8) * Math.PI * 0.6) * 16, w = 1.25; x.beginPath(); x.moveTo(sx - w, 16); x.lineTo(sx + w, 16); x.lineTo(sx + w * 0.7 + 1.2, 24 + len); x.lineTo(sx + 0.6, 26 + len); x.closePath(); x.fill(); } x.globalAlpha = 1; };
  quad(x, K, { spine: [[23, 35, 7.6], [34, 33.6, 9], [46, 34.6, 9.4], [57, 37, 9.2], [64, 40.6, 7.6], [69, 44, 6.2]], mark: bars, legMark: () => {}, belly: 0.85,
    tail: [[21, 36, 5.4], [12, 37.6, 4], [3, 39.6, 2.8], [-6, 42, 1.6]], tailCap: 0.8, tailMark: bars,
    fh: { p: [[30, 39, 4.6], [36, 47.6, 3.2], [30, 53, 2.2], [32, 58, 2.1]] }, ff: Fo(63, 42, 68, 2.7), nh: { p: [[25, 40, 5.6], [31.6, 49, 3.8], [24, 54, 2.4], [26, 58, 2.3]] }, nf: Fo(57, 43, 56, 3.2), pawR: 2.9 },
    () => dogHead(x, K, 71.6, 46, 0.42, 1.04, { open: 0, sn: 0.86, ears: 'round', iris: '#2a1c10' })); }

/** Spotted hyena: the hunched prowl. Long forelegs and high shoulders, back falling away to a low rump on short hind legs, thick neck carrying the head slung low and forward, round ears, blunt black muzzle in a grin, dark blotches fading down the legs, black feet and tail brush. */
function hyena(x: Ctx, st: number, s: Spec) { const K = kit(st, s), DK = '#1e140e', sp = spots(23, 90, 2.1, '#2e1c0e', 0.95), fade = spots(31, 90, 1.5, '#2e1c0e', 0.85), socks: Mark = x => { x.globalAlpha = 0.9; x.fillStyle = DK; x.fillRect(-20, 53, 140, 9); x.globalAlpha = 1; };
  quad(x, K, { spine: [[21, 41.4, 5.6], [31, 38.4, 7.1], [43, 33.4, 8], [54, 28.6, 9], [62, 27.6, 7.9], [69, 30.6, 6.5], [74, 33.6, 5.6]], legMark: both(fade, socks), belly: 0.7,
    mark: both(x => { x.globalAlpha = 0.45; part(x, tube([[20, 37, 3], [32, 33, 3.6], [44, 27.6, 4], [55, 22, 4.2], [64, 22, 3.4]], 1, 1), ramp('#6a4a26'), { line: false, flat: true }); x.globalAlpha = 0.6;
      stroke(x, '#4a3018', 1.1, [[50, 26], [47, 34], [50, 42]]); stroke(x, '#4a3018', 1.1, [[33, 34], [29, 41], [31, 48]]); for (let i = 0; i < 4; i++) line(x, '#4a3018', 0.8, 37 + i * 3.2, 37 - i * 0.8, 36 + i * 3.2, 43 - i * 0.6);
      for (let i = 0; i < 5; i++) line(x, '#4a3018', 0.9, 60 + i * 2.2, 24 + i * 1.3, 58.6 + i * 2.2, 31 + i * 1.5); x.globalAlpha = 1; }, sp),
    tail: [[17, 42, 2.2], [13, 47, 2.8], [12.6, 52, 2.2]], tailCap: 1, tailMark: x => { x.globalAlpha = 0.95; x.fillStyle = DK; x.fillRect(6, 46, 14, 10); x.globalAlpha = 1; },
    pre: () => { for (let i = 0; i < 15; i++) tri(x, i % 2 ? '#3a2412' : '#5a3a1c', 27 + i * 2.7, 33 - i * 1.02, 30.8 + i * 2.7, 32.4 - i * 1.02, 27.4 + i * 2.7, 26.6 - i * 1.02 - (i % 3)); },
    fh: H(30, 45, 33, 2.7), ff: Fo(62, 37, 67, 2.9), nh: H(25, 46, 24, 3.2), nf: Fo(56, 38, 58, 3.6), pawR: 3 },
    () => dogHead(x, K, 76, 35.6, 0.3, 1.06, { open: 0.5, sn: 0.6, ears: 'round', iris: '#e0b040', dark: DK, face: spots(8, 8, 1.2, '#3a2412') })); }

export const PLANS: Record<string, (x: Ctx, st: number, s: Spec) => void> = { cougar, cheetah, leopard, jaguar, lion, tiger, sabre, wolf, dire, thyla, hyena };
