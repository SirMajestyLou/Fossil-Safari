// Body plans, part L: the dinosaurs and other old reptiles, each in its own pose.
// One rig for anything that walks on two legs with a long tail (spine tube, two jointed bird-like legs, small arms,
// a toothed head drawn in its own turned and scaled space) and a painter per animal. All face right; ground is y = 60.
import type { Ctx } from './lib';
import { rng } from './lib';
import { tube, poly, ell, tubeLoop, part, clipTo, stroke, line, dot, tri, ramp, type TubePt, type Pt, props, prop } from './geom';
import { kit, pattern, type Spec, type Kit } from './plans-a';
import { claws } from './plans-j';
import { surface } from './plans-k';

const CL = '#0c0806', GAPE = ['#140406', '#1c0608', '#24080a', '#2c0a0c', '#340c10', '#3c1014'], TONGUE = ['#8a5a4a', '#b07a66', '#c8927c', '#d8a690', '#e4b8a4', '#f0ccba'];
const ROCK = ['#2e2a26', '#5a544c', '#7e786e', '#a09a8e', '#beb8aa', '#d8d2c4'], DUST = ['#8a7450', '#a89068', '#c4ac84', '#d8c4a0', '#e8dabc', '#f6eeda'];
props(ROCK, DUST); void prop;
const at = (x: Ctx, hx: number, hy: number, a: number, k: number, fn: () => void) => { x.save(); x.translate(hx, hy); x.rotate(a); x.scale(k, k); fn(); x.restore(); };
type Mark = (x: Ctx) => void;

const bars = (x: Ctx, c: string, a: number, x0: number, x1: number, n: number, y0: number, y1: number, sl: number, w: number) => { x.globalAlpha = a; for (let i = 0; i < n; i++) { const px = x0 + (x1 - x0) * (i + 0.5) / n; line(x, c, w, px + sl, y0, px - sl, y1); } x.globalAlpha = 1; };
const specks = (x: Ctx, c: string, a: number, seed: number, n: number, x0: number, y0: number, x1: number, y1: number, r0: number) => { const r = rng(seed); x.globalAlpha = a; for (let i = 0; i < n; i++) dot(x, c, x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), r0 * (0.7 + r() * 0.6)); x.globalAlpha = 1; };
const boulder = (x: Ctx, x0: number, x1: number, top: number) => part(x, tubeLoop([[x0, 60], [x0 + 2, top + 4], [(x0 + x1) / 2 - 3, top], [x1 - 3, top + 1.6], [x1, 60]]), ROCK, { lw: 0.6, fn: x => { stroke(x, ROCK[1], 0.9, [[x0 + 5, top + 5], [x0 + 8, 60]]); stroke(x, ROCK[1], 0.9, [[x1 - 7, top + 4], [x1 - 5, 58]]); } });
const dust = (x: Ctx, L: readonly (readonly [number, number, number])[]) => { for (const [dx, dy, r] of L) part(x, ell(dx, dy, r, r * 0.8), DUST, { lw: 0.4 }); };

/** a three-toed foot with claws, toes pointing along +x; `sickle` adds the raised killing claw of a raptor */
const foot = (x: Ctx, R: string[], fx: number, fy: number, rot: number, k = 1, sickle = false) => at(x, fx, fy, rot, k, () => {
  part(x, ell(2.4, 0, 4.8, 1.9), R, { lw: 0.5 }); for (let i = -1; i <= 1; i++) tri(x, CL, 5.8, i * 1.2 - 0.7, 5.8, i * 1.2 + 0.7, 9.4, i * 1.5 + 0.5);
  if (sickle) { tri(x, CL, 0.6, -1.2, 3.4, -1.4, 4.6, -6.8); tri(x, '#e8e0cc', 1.4, -1.6, 2.8, -1.6, 4.2, -5.6); } });

type DLeg = { p: TubePt[]; foot?: [number, number, number]; k?: number; sickle?: boolean; hand?: boolean; pad?: boolean; bare?: boolean };
type DinoO = { spine: TubePt[]; fl?: DLeg; nl?: DLeg; fa?: DLeg; na?: DLeg; mark?: Mark; pre?: () => void; back?: () => void; mid?: () => void; belly?: number; cap?: number; seed?: number; fur?: boolean };
/** hind leg standing on the ground: hip, knee forward, ankle back, toes */
const TL = (hx: number, hy: number, fx: number, w: number): DLeg => ({ p: [[hx, hy, w * 1.9], [hx + (fx - hx) * 0.2 + 4.6, hy + (57 - hy) * 0.45, w * 1.2], [fx - 3.6, hy + (57 - hy) * 0.74, w * 0.62], [fx, 56.6, w * 0.56]] });

function dino(x: Ctx, K: Kit, o: DinoO, head: () => void) {
  const sk = (x: Ctx) => { pattern(x, K, o.fur ? 'fur' : 'scales', -40, -30, 170, 120, o.seed ?? 3); const r = rng((o.seed ?? 3) + 2); for (let i = 0; i < 200; i++) { x.globalAlpha = 0.6; dot(x, r() < 0.5 ? K.B[5] : K.B[0], -10 + r() * 120, -10 + r() * 80, 0.7); } x.globalAlpha = 1; };
  const limb = (l: DLeg | undefined, R: string[]) => { if (!l) return; const lp = tube(l.p, 0.6, 0.6); part(x, lp, R, { lw: 0.6, fn: sk }); if (o.mark) clipTo(x, lp, () => o.mark!(x));
    const e = l.p[l.p.length - 1], f = l.foot ?? [e[0] + 0.6, 58.6, 0]; if (l.bare) return; if (l.pad) { part(x, ell(e[0] + 0.8, 58.2, e[2] * 1.3, 2.3), R, { lw: 0.55 }); for (let i = 0; i < 3; i++) dot(x, '#e8e0cc', e[0] + 0.4 + i * e[2] * 0.5, 59, 0.8, 1); return; }
    if (l.hand) claws(x, f[0], f[1], f[2], l.k ?? 1); else foot(x, R, f[0], f[1], f[2], l.k ?? 1, l.sickle); };
  limb(o.fl, K.D); limb(o.fa, K.D); o.pre?.(); o.back?.();
  const bp = tube(o.spine, o.cap ?? 0.7, 0.3);
  part(x, bp, K.B, { soft: 1.3, lw: 0.65, fn: x => { x.globalAlpha = o.belly ?? 0.6; part(x, tube(o.spine.map(p => [p[0], p[1] + p[2] * 0.7, p[2] * 0.42] as TubePt), 0.7, 0.3), K.BL, { line: false, flat: true }); x.globalAlpha = 1; sk(x); } });
  if (o.mark) clipTo(x, bp, () => o.mark!(x));
  o.mid?.(); limb(o.nl, K.B); limb(o.na, K.B); head();
}

type DHeadO = { open?: number; sn?: number; deep?: number; iris?: string; horn?: () => void; under?: () => void; teeth?: number; nose?: boolean };
/** the head of a meat-eating dinosaur: deep skull, hinged lower jaw, dark mouth, two rows of teeth, a ridge over a fierce eye */
export function dHead(x: Ctx, K: Kit, hx: number, hy: number, a: number, k: number, o: DHeadO = {}) {
  at(x, hx, hy, a, k, () => { const op = o.open ?? 0, sn = o.sn ?? 1, dp = o.deep ?? 1, tl = o.teeth ?? 1, X = (v: number) => (v > 6 ? 6 + (v - 6) * sn : v), S = (P: Pt[]) => P.map(p => [X(p[0]), p[1] * dp] as Pt);
    o.under?.();
    if (op > 0.1) part(x, tubeLoop(S([[2, 2.4], [20, 1.4], [19.6 - op * 2, 2.4 + op * 6.6], [3, 4.4 + op * 1.4]])), GAPE, { line: false, flat: true });
    x.save(); x.translate(0, 3.4 * dp); x.rotate(op * 0.44); x.translate(0, -3.4 * dp);
    part(x, tubeLoop(S([[-2, 3.2], [8, 3.2], [18.6, 2.4], [19.8, 3.6], [13, 5.6], [2, 6.6]])), K.B, { lw: 0.55, fn: x => pattern(x, K, 'scales', -8, -10, 40, 20, 5) });
    if (op > 0.2) { part(x, tubeLoop(S([[6, 3.6], [11, 3], [15, 3.3], [11, 4.3]])), TONGUE, { line: false, flat: true }); for (let i = 0; i < 6; i++) tri(x, '#fffdf4', X(8 + i * 1.9), 3.3 * dp, X(9.3 + i * 1.9), 3.2 * dp, X(8.6 + i * 1.9), (3.2 - 1.9 * tl) * dp); }
    x.restore();
    part(x, tubeLoop(S([[-4, -4.6], [1, -6.4], [7, -6.2], [12, -4.8], [17, -4.2], [20.4, -3], [21.4, -0.6], [20.6, 2], [12, 2.6], [5, 3.6], [-2, 5], [-5, 0.4]])), K.B, { lw: 0.6, fn: x => { pattern(x, K, 'scales', -8, -10, 40, 20, 9); x.globalAlpha = 0.5; stroke(x, K.B[0], 1.6, S([[2, -5.6], [9, -5.4], [16, -3.8]])); x.globalAlpha = 1; } });
    const n = op > 0.2 ? 7 : 5, L = (op > 0.2 ? 2.1 : 1.2) * tl; for (let i = 0; i < n; i++) tri(x, '#fffdf4', X(7.4 + i * 1.9), 2.5 * dp, X(8.8 + i * 1.9), 2.4 * dp, X(8.2 + i * 1.9), 2.4 * dp + L);
    if (op <= 0.2) stroke(x, CL, 0.6, S([[20.4, 2.2], [12, 2.8], [5, 3.8]]));
    o.horn?.();
    dot(x, CL, 5.6, -2.6 * dp, 1.6, 1.4); dot(x, o.iris ?? '#e8b020', 5.6, -2.6 * dp, 0.9, 0.85); dot(x, CL, 5.8, -2.6 * dp, 0.4); stroke(x, K.B[0], 1, [[2.8, -4.4 * dp], [5.8, -4.8 * dp], [8.6, -3.8 * dp]]);
    if (o.nose !== false) dot(x, CL, X(19), -1.8 * dp, 0.6, 0.5); });
}

// ---------------------------------------------------------------- the big meat-eaters

/** Allosaurus: the lunge. Mid-stride with the back leg pushing off, big three-clawed hands reaching, head driving down to bite. */
function allo(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  dino(x, K, { spine: [[3, 22, 1.2], [14, 25, 3.2], [26, 28, 6], [38, 30, 9], [50, 31, 8.6], [58, 31, 6.6], [65, 33, 5.4]],
    mark: x => { bars(x, K.A[0], 0.85, 4, 70, 15, 14, 34, 1.6, 1.9); stroke(x, K.A[0], 3, [[4, 20], [30, 21], [52, 22], [66, 27]], 0.5); },
    nl: TL(39, 34, 47, 3.7), fl: { p: [[36, 34, 6.6], [29, 43, 4.2], [21, 48, 2.4], [15, 53, 2.1]], foot: [14, 55, 0.9] },
    fa: { p: [[55, 36, 2.4], [61, 40, 1.9], [66, 43, 1.4]], foot: [67, 44, 0.5], hand: true, k: 1.1 }, na: { p: [[54, 38, 2.9], [59, 44, 2.2], [65, 47, 1.6]], foot: [66, 48, 0.5], hand: true, k: 1.3 } },
    () => dHead(x, K, 67, 33, 0.34, 0.74, { open: 0.85, horn: () => { part(x, tubeLoop([[3, -5.8], [5, -9], [7.6, -6]]), ramp('#c83a1e'), { lw: 0.4, flat: true }); } })); }

/** Tyrannosaurus rex: the roar. Feet planted wide, chest out, the huge head thrown up and back with the jaws wide open. */
function rex(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  dino(x, K, { spine: [[2, 40, 1.2], [12, 38, 3.6], [24, 36, 6.8], [36, 34, 10.2], [47, 30, 10.8], [55, 24, 8.8], [60, 17, 7.2], [63, 11, 6.2]], belly: 0.5,
    mark: x => { stroke(x, '#1a100a', 6, [[2, 36], [24, 28], [44, 21], [56, 14], [64, 6]], 0.55); bars(x, '#1a100a', 0.6, 6, 60, 12, 20, 38, 1.4, 1.7); specks(x, K.BL[4], 0.7, 4, 40, 10, 22, 62, 30, 0.8); },
    nl: TL(38, 38, 45, 4.5), fl: TL(33, 38, 27, 4.3),
    na: { p: [[53, 34, 2.1], [57, 38, 1.5], [60, 37, 1.1]], foot: [61, 37, 0.2], hand: true, k: 0.7 } },
    () => dHead(x, K, 64, 8, -0.36, 0.94, { open: 1.4, deep: 1.16, teeth: 1.15, iris: '#f0c020', horn: () => { stroke(x, '#b8321c', 1.4, [[2.6, -5.6], [6, -6.4], [9, -5]]); } })); }

/** Giganotosaurus: the claim. One foot planted on a boulder, body sloping down, long head lowered in a snarl over its ground. */
function giga(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  dino(x, K, { spine: [[3, 20, 1.2], [14, 23, 3.4], [26, 26, 6.4], [38, 28, 9.6], [50, 29, 9.4], [58, 29, 7.2], [65, 30, 5.8]],
    mark: x => { bars(x, K.A[0], 0.8, 2, 70, 13, 10, 36, -2.2, 2.3); specks(x, K.BL[5], 0.8, 9, 30, 20, 30, 66, 40, 0.9); },
    pre: () => boulder(x, 40, 60, 47),
    nl: { p: [[41, 33, 8.2], [50, 38, 5.2], [47, 44, 2.8], [52, 46.6, 2.4]], foot: [53, 47.6, 0.1], k: 1.1 }, fl: TL(35, 33, 29, 4.1),
    na: { p: [[57, 38, 2.2], [61, 42, 1.6], [64, 44, 1.2]], foot: [65, 45, 0.6], hand: true, k: 0.9 } },
    () => dHead(x, K, 67, 30, 0.2, 0.84, { open: 0.5, sn: 1.12, iris: '#e8e040', horn: () => { stroke(x, K.A[1], 1.3, [[9, -5.6], [14, -4.6], [18, -3.8]]); } })); }

/** Carnotaurus: the sprint. The fastest big hunter at full stretch, both feet off the ground, bull horns over a short deep face. */
function carno(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  // (3.0.3) no dust puff behind the runner: it read as a stray shape
  dino(x, K, { spine: [[2, 27, 1.1], [14, 28, 3], [26, 29, 5.6], [38, 30, 8.4], [50, 29, 8.2], [58, 26, 6.4], [63, 22, 5.4]],
    mark: x => { stroke(x, K.A[0], 5, [[2, 24], [26, 23], [50, 21], [64, 17]], 0.6); specks(x, K.A[0], 0.85, 6, 60, 4, 22, 66, 34, 1.1); for (let i = 0; i < 9; i++) dot(x, K.BL[5], 10 + i * 6, 25.6 - Math.sin(i * 0.4) * 1.6, 1); },
    nl: { p: [[40, 33, 7.2], [51, 37, 4.6], [53, 46, 2.5], [59, 52, 2.2]], foot: [60, 53.4, 0.5] }, fl: { p: [[36, 33, 6.8], [28, 40, 4.4], [20, 45, 2.5], [14, 51, 2.1]], foot: [13, 53, 1] },
    na: { p: [[55, 33, 1.8], [57, 36, 1.3]], foot: [57.6, 37, 1.2], hand: true, k: 0.6 } },
    () => dHead(x, K, 65, 20, 0.04, 0.72, { open: 0.3, sn: 0.72, deep: 1.3, iris: '#f4d020', horn: () => { part(x, tubeLoop([[1, -7.6], [3.6, -13.6], [6.4, -7.8]]), ['#3a1c10', '#5a2c18', '#7a4024', '#96563a', '#b07050', '#c88a6a'], { lw: 0.5 }); } })); }

/** Spinosaurus: the river hunter. Wading belly-deep, tall banded sail up, paddle tail behind, the long narrow snout tipped down at the water. */
function spino(x: Ctx, st: number, s: Spec) { const K = kit(st, s), SAIL = ['#5a1c10', '#8a3018', '#b84a22', '#dc7030', '#f0a050', '#fad088'];
  dino(x, K, { spine: [[2, 38, 3.4], [12, 37, 4.6], [24, 37, 6.6], [36, 37, 8.8], [48, 37, 8.6], [57, 34, 6.4], [64, 29, 5]], cap: 0.7,
    back: () => { part(x, tubeLoop([[2, 36], [6, 29], [14, 28], [22, 32]]), K.B, { lw: 0.5 });
      part(x, tubeLoop([[22, 33], [25, 16], [33, 7], [44, 6], [52, 12], [57, 30]]), SAIL, { lw: 0.65, fn: x => { for (let i = 0; i < 9; i++) line(x, SAIL[0], 0.9, 25 + i * 3.6, 34, 26 + i * 3.4, 4); x.globalAlpha = 0.8; stroke(x, '#f6e4a8', 2.4, [[25, 22], [34, 14], [45, 13], [54, 20]]); stroke(x, SAIL[0], 2, [[24, 28], [34, 21], [46, 20], [56, 27]]); x.globalAlpha = 1; } }); },
    mark: x => { bars(x, K.A[0], 0.75, 2, 66, 12, 26, 40, 1, 2); },
    nl: TL(37, 42, 41, 3.3), fl: TL(33, 42, 29, 3.1),
    na: { p: [[55, 40, 2.8], [60, 45, 2.1], [65, 47, 1.5]], foot: [66, 48, 0.6], hand: true, k: 1.2 } },
    () => dHead(x, K, 66, 27, 0.5, 0.8, { open: 0.28, sn: 1.4, deep: 0.8, teeth: 0.9, iris: '#f0d040', horn: () => { part(x, tubeLoop([[3, -4.6], [6, -7.4], [10, -4.4]]), SAIL, { lw: 0.4, flat: true }); } }));
  surface(x, 51, -2, 94, [[78, 6, 2], [86, 4, -1], [10, 5, -2]], 9); }

// ---------------------------------------------------------------- raptors and runners

const plume = (x: Ctx, R: string[], P: Pt[], n: number, tx: number, ty: number) => part(x, tubeLoop(P), R, { lw: 0.5, fn: x => { for (let i = 0; i < n; i++) { const a = P[Math.floor(i * (P.length - 1) / n)]; line(x, R[0], 0.6, a[0], a[1], tx, ty); } } });

/** Velociraptor: the ambush. Crouched on a boulder, tail held high and stiff, feathered arms half open, head thrust down and forward with the jaws open, sickle claws gripping the rock. */
function veloci(x: Ctx, st: number, s: Spec) { const K = kit(st, s), F = ramp('#3a2414');
  boulder(x, 22, 62, 45);
  dino(x, K, { spine: [[5, 10, 1.2], [14, 17, 1.9], [25, 25, 3.8], [35, 30, 6.4], [45, 31, 6.4], [53, 31, 4.6], [59, 33, 3.8]], fur: true, belly: 0.7,
    back: () => plume(x, F, [[13, 17], [10, 10], [5, 6], [0, 8], [2, 14], [7, 19]], 6, 14, 18),
    mark: x => { bars(x, F[1], 0.85, 8, 62, 11, 8, 40, 1.2, 1.9); },
    mid: () => plume(x, F, [[49, 30], [46, 21], [40, 15], [33, 15], [36, 21], [41, 26], [45, 32]], 7, 48, 30),
    nl: { p: [[38, 34, 5.4], [45, 38, 3.6], [41, 42, 2], [45, 44.4, 1.8]], foot: [46, 45.4, 0.1], sickle: true }, fl: { p: [[34, 34, 5], [39, 39, 3.3], [34, 42, 1.9], [37, 44.6, 1.7]], foot: [38, 45.6, 0.1], sickle: true },
    na: { p: [[51, 34, 2.2], [56, 38, 1.6], [60, 40, 1.2]], foot: [61, 40.6, 0.5], hand: true, k: 0.9 } },
    () => dHead(x, K, 61, 33, 0.3, 0.64, { open: 0.7, sn: 1.1, deep: 0.85, iris: '#f4c020', under: () => plume(x, F, [[0, -4], [-5, -9], [-9, -6], [-8, 0], [-3, 3]], 5, 2, -2) })); }

/** Velociraptor, version two: the stalk. Small, lean and low, head sunk below the hips, stiff tail out behind, one foot lifted with the sickle claw cocked, quill feathers on arm, crest and tail tip. */
function veloci2(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  const quills = (bx: number, by: number, a0: number, a1: number, n: number, len: number) => { for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / (n - 1), l = len * (0.75 + 0.25 * Math.sin(i / (n - 1) * 3.14)); line(x, pass ? (i % 2 ? '#f4ecd4' : '#3a2414') : CL, pass ? 1.5 : 2.7, bx, by, bx + Math.cos(a) * l, by + Math.sin(a) * l); } };
  dino(x, K, { spine: [[2, 21, 1], [13, 23, 1.9], [25, 26, 3.8], [35, 29, 6.6], [45, 30, 6.6], [52, 26, 4.8], [57, 21, 4]], belly: 0.7,
    back: () => quills(4, 21.4, 2.5, 3.9, 6, 8),
    mark: x => { bars(x, '#3a2414', 0.9, 6, 62, 12, 10, 42, 1.4, 2); stroke(x, '#f4ecd4', 2, [[46, 36], [53, 31], [58, 25]], 0.9); },
    nl: { p: [[35, 33, 5.6], [40, 42, 3.7], [34, 50, 2.1], [38, 56.4, 1.9]], sickle: true }, fl: { p: [[40, 33, 5.2], [48, 39, 3.5], [46, 46, 2], [52, 49, 1.8]], foot: [53, 50, -0.2], sickle: true, k: 1.2 },
    mid: () => quills(49, 32, 2.2, 3.5, 6, 10),
    na: { p: [[50, 32, 2.3], [56, 36, 1.7], [61, 36, 1.3]], foot: [62, 36.4, 0.2], hand: true, k: 1 } },
    () => dHead(x, K, 58, 19, 0.14, 0.68, { open: 0.7, sn: 1.12, deep: 0.85, iris: '#f4c020', under: () => quills(0, -4, 3.3, 4.3, 5, 7) })); }

/** Utahraptor: the display. Standing tall on one leg, the other raised to show the great sickle claw, head back in a scream, crest up. */
function utah(x: Ctx, st: number, s: Spec) { const K = kit(st, s), F = ramp('#16120e'), RED = ramp('#c8321c');
  dino(x, K, { spine: [[2, 44, 1.2], [12, 41, 2.4], [24, 37, 4.8], [35, 33, 8.2], [45, 28, 8.2], [51, 21, 5.8], [54, 14, 4.6]], fur: true, belly: 0.5,
    back: () => plume(x, F, [[12, 40], [4, 39], [-5, 42], [-7, 47], [1, 48], [9, 45]], 8, 12, 42),
    mark: x => { stroke(x, '#f4f0e6', 2.6, [[20, 40], [34, 38], [46, 33]], 0.9); specks(x, RED[3], 0.9, 3, 16, 30, 22, 54, 30, 0.9); },
    mid: () => plume(x, F, [[46, 27], [40, 31], [33, 42], [36, 49], [43, 45], [48, 36], [50, 29]], 9, 48, 28),
    nl: TL(35, 36, 37, 3.7), fl: { p: [[38, 36, 6.6], [50, 38, 4.3], [52, 46, 2.3], [59, 47, 2.1]], foot: [60, 48, -0.5], k: 1.3, sickle: true },
    na: { p: [[49, 30, 2.4], [55, 34, 1.8], [60, 33, 1.3]], foot: [61, 33, -0.1], hand: true, k: 1.1 } },
    () => dHead(x, K, 55, 11, -0.5, 0.72, { open: 0.9, iris: '#f02a1a', under: () => plume(x, RED, [[1, -5], [-4, -11], [-10, -10], [-8, -3], [-3, 1]], 5, 2, -2) })); }

/** Gallimimus: the runner. Ostrich-built, long neck held high, small beaked head, legs at full stride, a dust trail behind. */
function galli(x: Ctx, st: number, s: Spec) { const K = kit(st, s), F = ramp('#2e2420');
  // (3.0.3) no dust puff behind the runner: it read as a stray shape
  dino(x, K, { spine: [[3, 24, 1], [14, 27, 2.4], [25, 30, 4.8], [35, 31, 7.4], [44, 29, 7], [50, 22, 3.9], [53, 14, 3.1], [56, 8, 2.7]], fur: true, belly: 0.75, cap: 1,
    mark: x => { stroke(x, F[1], 5, [[4, 22], [26, 25], [44, 23], [49, 17], [55, 5]], 0.7); stroke(x, '#c86a4a', 2.4, [[50, 24], [54, 14], [57, 9]], 0.8); },
    mid: () => plume(x, F, [[44, 28], [36, 30], [29, 36], [31, 41], [39, 38], [46, 33]], 7, 45, 29),
    nl: { p: [[37, 34, 5.8], [46, 41, 3.5], [48, 50, 1.9], [54, 55, 1.7]] }, fl: { p: [[33, 34, 5.6], [26, 42, 3.4], [18, 46, 1.9], [12, 51, 1.7]], foot: [11, 53, 0.9] },
    na: { p: [[46, 32, 1.8], [51, 37, 1.3], [54, 41, 1]], foot: [54.6, 42, 1], hand: true, k: 0.7 } },
    () => at(x, 57, 6, 0.1, 1, () => { part(x, tubeLoop([[-3, -2.6], [1, -3.6], [5, -2.4], [10, -0.4], [10.4, 1], [5, 2.4], [-1, 3], [-3.6, 0.4]]), K.B, { lw: 0.55 }); part(x, tubeLoop([[5, -1.6], [10.6, -0.2], [10.4, 1.2], [5, 1.8]]), ['#3a3024', '#5a4a38', '#7a6850', '#988468', '#b4a084', '#ccb89c'], { lw: 0.4 });
      stroke(x, CL, 0.5, [[10, 0.6], [4, 1]]); dot(x, CL, 2.2, -0.8, 1.5, 1.4); dot(x, '#e8a020', 2.2, -0.8, 0.85); dot(x, CL, 2.4, -0.8, 0.4); })); }

// ---------------------------------------------------------------- plant-eaters

/** a pillar leg for the heavy plant-eaters, ending in a padded foot with nails */
const C = (hx: number, hy: number, fx: number, w: number): DLeg => ({ p: [[hx, hy, w * 1.5], [(hx + fx) / 2 + 0.8, (hy + 56) / 2, w * 1.08], [fx, 56, w]], pad: true });
const KER = ['#2a2218', '#4a3c2a', '#6a5a40', '#8a7858', '#a89474', '#c4b090'], IV = ['#5a4a34', '#9a8a6c', '#cdbf9e', '#e6dcc2', '#f4eedc', '#fffcf2'], LEAF = ['#16361a', '#225226', '#327034', '#488e46', '#66ac60', '#8cc884'], BARK = ramp('#5a4028'), MUD = ['#2a1e12', '#4a3620', '#6a5030', '#8a6a42', '#a88658', '#c4a474'];
props(LEAF, BARK, MUD);
/** the small head of a long-necked giant */
const sHead = (x: Ctx, K: Kit, hx: number, hy: number, a: number, k: number, crest = false) => at(x, hx, hy, a, k, () => { if (crest) part(x, ell(3.4, -3.2, 3.2, 2.6), K.B, { lw: 0.5 });
  part(x, tubeLoop([[-3, -2.6], [2, -3.4], [7, -2.4], [10.6, -0.6], [10.6, 1.2], [6, 2.4], [-1, 2.8], [-3.6, 0.4]]), K.B, { lw: 0.55 }); stroke(x, CL, 0.55, [[10.4, 0.8], [4, 1.4]]); dot(x, CL, 3, -0.8, 1.3, 1.2); dot(x, '#e8c050', 3, -0.8, 0.7); dot(x, CL, 3.2, -0.8, 0.35); dot(x, CL, 8.8, -0.8, 0.45); });
type BHeadO = { open?: number; under?: () => void; over?: () => void; iris?: string };
/** the head of a beaked plant-eater: long cheeked skull ending in a horny beak */
const bHead = (x: Ctx, K: Kit, hx: number, hy: number, a: number, k: number, o: BHeadO = {}) => at(x, hx, hy, a, k, () => { const op = o.open ?? 0; o.under?.();
  if (op > 0.1) { part(x, tubeLoop([[2, 2], [15, 1.4], [14, 2.4 + op * 5], [3, 3.6 + op]]), GAPE, { line: false, flat: true }); x.save(); x.translate(0, 2.6); x.rotate(op * 0.4); x.translate(0, -2.6); part(x, tubeLoop([[0, 2.6], [8, 2.6], [14, 2], [14.8, 3], [8, 4.6], [1, 4.8]]), K.B, { lw: 0.5 }); part(x, tubeLoop([[10, 2.4], [14, 2], [14.8, 3], [10.6, 3.9]]), KER, { lw: 0.4 }); x.restore(); }
  part(x, tubeLoop([[-3, -3.4], [2, -4.6], [8, -4], [13, -2.6], [16.4, -0.6], [16.6, 1.6], [13, 3], [5, 3.4], [-2, 4], [-4, 0.6]]), K.B, { lw: 0.6, fn: x => pattern(x, K, 'scales', -8, -10, 40, 20, 9) });
  part(x, tubeLoop([[12.4, -2.6], [16.4, -0.6], [16.8, 1.8], [13, 3]]), KER, { lw: 0.45 }); if (op <= 0.1) stroke(x, CL, 0.55, [[16, 1.6], [9, 2.4], [3, 2.8]]);
  o.over?.(); dot(x, CL, 5, -1.6, 1.5, 1.4); dot(x, o.iris ?? '#e8b040', 5, -1.6, 0.85); dot(x, CL, 5.2, -1.6, 0.4); stroke(x, K.B[0], 0.9, [[2.6, -3.4], [5.2, -3.8], [7.6, -2.8]]); dot(x, CL, 14, -1.2, 0.5); });
const spike = (x: Ctx, R: string[], bx: number, by: number, w: number, tx: number, ty: number) => { const dx = tx - bx, dy = ty - by, n = Math.hypot(dx, dy) || 1, px = -dy / n * w, py = dx / n * w; part(x, poly([[bx - px, by - py], [tx, ty], [bx + px, by + py]]), R, { lw: 0.5 }); };

/** Pachycephalosaurus: the ram. Braced on its back leg, body straight as a beam, the thick bone dome lowered and driven forward. */
function pachy(x: Ctx, st: number, s: Spec) { const K = kit(st, s), DOME = ramp('#d8703a');
  // (3.0.3) no dust puff behind the runner: it read as a stray shape
  dino(x, K, { spine: [[3, 20, 1.1], [14, 24, 2.8], [26, 28, 5.2], [37, 31, 7.8], [48, 33, 7.4], [56, 36, 5.2], [62, 40, 4.4]],
    mark: x => { stroke(x, K.A[0], 4.4, [[3, 17], [26, 22], [48, 26], [62, 35]], 0.6); bars(x, K.A[0], 0.7, 4, 60, 12, 14, 34, 1.2, 1.6); },
    nl: TL(39, 35, 46, 3.5), fl: { p: [[35, 35, 6.2], [28, 44, 3.9], [21, 49, 2.3], [15, 54, 2]], foot: [14, 56, 0.9] },
    na: { p: [[53, 38, 2], [57, 43, 1.5], [60, 46, 1.1]], foot: [60.6, 47, 0.9], hand: true, k: 0.7 } },
    () => bHead(x, K, 64, 42, 0.8, 0.86, { over: () => { part(x, ell(4.6, -5.6, 6.2, 4.2), DOME, { lw: 0.6 }); for (const [kx, ky] of [[-2.6, -3], [-3.6, -0.4], [-2.6, 2.4], [0, -8.6], [10, -5], [12, -3.4]] as const) spike(x, IV, kx, ky, 0.9, kx + (kx < 5 ? -1.8 : 1), ky - 1.6); } })); }

/** Iguanodon: the thumb spike. Walking on all fours, one hand lifted to show the spike it stabs with, heavy tail level behind. */
function iguano(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  dino(x, K, { spine: [[8, 33, 1.2], [16, 32, 3.8], [26, 31, 6.8], [38, 30, 9.8], [50, 30, 9], [57, 25, 6.2], [62, 20, 4.8]],
    mark: x => { bars(x, K.A[0], 0.75, 4, 62, 9, 18, 34, 1.6, 2.6); stroke(x, '#e8dcb0', 2, [[20, 37], [40, 40], [56, 38]], 0.7); },
    nl: TL(38, 35, 42, 3.9), fl: TL(34, 35, 29, 3.7),
    fa: { p: [[54, 34, 3.2], [61, 38, 2.6], [67, 34, 2.2]], bare: true }, na: { p: [[52, 37, 3.6], [54, 47, 2.6], [56, 55, 2.2]], foot: [57, 58.4, 0.2], hand: true, k: 0.9 } },
    () => { spike(x, IV, 67, 33, 1.5, 69, 23); claws(x, 68.6, 34.6, 0.1, 1); bHead(x, K, 63, 18, 0.12, 0.96, { iris: '#e8c040' }); }); }

/** Parasaurolophus: the call. Front feet down, neck raised, the long hollow crest swept back as it bellows across the valley. */
function para(x: Ctx, st: number, s: Spec) { const K = kit(st, s), CR = ramp('#e07a2e');
  dino(x, K, { spine: [[3, 38, 1.2], [14, 37, 3.6], [26, 35, 6.6], [38, 32, 9.4], [49, 28, 8.4], [55, 21, 5.4], [58, 14, 4.2]],
    mark: x => { bars(x, K.A[0], 0.7, 4, 58, 11, 18, 36, 1.2, 1.9); stroke(x, '#e8d060', 2.6, [[18, 42], [38, 42], [52, 34]], 0.7); },
    nl: TL(38, 37, 42, 3.7), fl: TL(34, 37, 30, 3.5),
    fa: { p: [[51, 33, 2.8], [57, 42, 2.1], [60, 50, 1.8]], foot: [61, 51.4, 0.6], hand: true, k: 0.8 }, na: { p: [[49, 34, 3.2], [51, 46, 2.4], [53, 55, 2]], foot: [54, 58.4, 0.2], hand: true, k: 0.9 } },
    () => bHead(x, K, 59, 11, -0.5, 0.9, { open: 0.7, under: () => part(x, tube([[3, -3, 2.3], [-4, -5.6, 2], [-12, -7.6, 1.6], [-19, -8.4, 1.1]], 1, 0.6), CR, { lw: 0.55 }) })); }

/** Therizinosaurus, version three: the scythes. Standing tall and pot-bellied on two legs, small head high, both arms spread with three metre-long claws each. */
function theri3(x: Ctx, st: number, s: Spec) { const K = kit(st, s), F = ramp('#3a3020');
  const scy = (bx: number, by: number, a: number) => at(x, bx, by, a, 1, () => { for (let i = 0; i < 3; i++) { const P: Pt[] = [[0, i * 1.7 - 1.7], [9, i * 3.4 - 5.4], [15, i * 4.6 - 1]]; stroke(x, CL, 2.5, P); stroke(x, '#f0e8d0', 1.3, P); } });
  dino(x, K, { spine: [[8, 46, 1.6], [17, 44, 4.2], [26, 41, 8.4], [34, 36, 11.4], [41, 28, 10.2], [46, 19, 5.8], [48, 11, 3.8], [51, 5, 3]], fur: true, belly: 0.6, cap: 1,
    back: () => plume(x, F, [[17, 44], [9, 40], [1, 43], [0, 49], [8, 51], [15, 48]], 7, 17, 45),
    mark: x => { bars(x, F[1], 0.6, 12, 48, 10, 6, 50, 1, 1.7); stroke(x, '#f0e8cc', 2.2, [[44, 22], [47, 12], [50, 6]], 0.6); },
    pre: () => scy(57, 11, -0.45),
    nl: TL(31, 43, 34, 4.3), fl: TL(27, 43, 22, 4.1),
    fa: { p: [[42, 25, 3.4], [50, 18, 2.7], [57, 11.6, 2.2]], bare: true }, na: { p: [[43, 28, 3.8], [53, 32, 3], [61, 29, 2.4]], bare: true } },
    () => { scy(62, 29, 0.25); at(x, 52, 3.4, 0.12, 0.9, () => { part(x, tubeLoop([[-3, -2.6], [1, -3.6], [5, -2.4], [10, -0.4], [10.4, 1], [5, 2.4], [-1, 3], [-3.6, 0.4]]), K.B, { lw: 0.55 }); part(x, tubeLoop([[5.6, -1.6], [10.6, -0.2], [10.4, 1.2], [5.6, 1.8]]), KER, { lw: 0.4 }); stroke(x, CL, 0.5, [[10, 0.6], [4, 1]]); dot(x, CL, 2.2, -0.8, 1.4, 1.3); dot(x, '#e8a020', 2.2, -0.8, 0.8); dot(x, CL, 2.4, -0.8, 0.4); }); }); }

/** Stegosaurus: the thagomizer. Back arched under two rows of great plates, head down, the spiked tail whipped up high to strike. */
function stego(x: Ctx, st: number, s: Spec) { const K = kit(st, s), PL = ramp('#e06a26');
  const S: TubePt[] = [[5, 12, 1.5], [12, 19, 3], [22, 26, 5.8], [34, 29, 10.2], [46, 31, 10.8], [56, 36, 6.4], [63, 41, 4.4], [69, 44, 3.4]];
  const plate = (px: number, py: number, h: number, a: number, R: string[]) => at(x, px, py, a, 1, () => part(x, poly([[-h * 0.42, 1.6], [-h * 0.36, -h * 0.55], [0, -h], [h * 0.36, -h * 0.55], [h * 0.42, 1.6]]), R, { lw: 0.6, fn: x => { for (let i = -1; i <= 1; i++) line(x, R[0], 0.7, i * h * 0.16, 1, i * h * 0.1, -h * 0.72); x.globalAlpha = 0.7; stroke(x, '#f8d488', 1.2, [[-h * 0.24, -h * 0.5], [0, -h * 0.84], [h * 0.24, -h * 0.5]]); x.globalAlpha = 1; } }));
  dino(x, K, { spine: S,
    back: () => { for (const [tx, ty] of [[-4, 5], [0, 2], [9, 1], [12, 5]] as const) spike(x, IV, 6, 12.6, 1.5, tx, ty);
      for (const [px, py, h, a] of [[19, 22, 6, -0.75], [26, 21, 10, -0.4], [34, 18, 13, -0.12], [43, 19, 13, 0.1], [51, 23, 10, 0.4], [58, 30, 7, 0.7]] as const) plate(px + 3, py - 1, h * 0.9, a, K.D);
      for (const [px, py, h, a] of [[15, 20, 5, -0.8], [22, 22, 9, -0.6], [30, 20, 12.6, -0.25], [39, 19, 14.6, 0], [47, 21, 12.6, 0.25], [55, 27, 9, 0.55], [61, 34, 6, 0.8], [65, 41, 3.6, 0.9]] as const) plate(px, py, h, a, PL); },
    mark: x => { specks(x, K.A[0], 0.7, 8, 50, 10, 16, 66, 44, 1.2); stroke(x, '#e0c878', 2.4, [[28, 37], [44, 40], [58, 42]], 0.6); },
    nl: C(36, 37, 38, 4.7), fl: C(32, 37, 29, 4.3), na: C(53, 41, 55, 3.6), fa: C(50, 41, 47, 3.4) },
    () => at(x, 70, 44, 0.2, 1.1, () => { part(x, tubeLoop([[-3, -2.8], [3, -3.4], [9, -1.8], [12, 0], [11.6, 1.8], [5, 2.8], [-3, 3]]), K.B, { lw: 0.55 }); part(x, tubeLoop([[9, -1.8], [12, 0], [11.6, 1.8], [9, 2.2]]), KER, { lw: 0.4 }); stroke(x, CL, 0.5, [[11.4, 1.2], [4, 1.6]]); dot(x, CL, 3, -0.8, 1.3, 1.2); dot(x, '#e8c050', 3, -0.8, 0.7); dot(x, CL, 3.2, -0.8, 0.35); })); }

/** Ankylosaurus: the club. A living tank low to the ground, rows of armour studs and side spikes, the bone club swung up over its back. */
function anky(x: Ctx, st: number, s: Spec) { const K = kit(st, s), S: TubePt[] = [[7, 20, 2], [13, 28, 2.8], [22, 37, 5.2], [34, 41, 9.4], [47, 41, 10], [58, 42, 7.4], [65, 45, 4.8]];
  dino(x, K, { spine: S, belly: 0.4,
    back: () => { for (let i = 0; i < 9; i++) spike(x, IV, 22 + i * 4.6, 33 - Math.sin(i / 8 * 3.14) * 3, 1.5, 21 + i * 4.6, 27 - Math.sin(i / 8 * 3.14) * 3.6); },
    mark: x => { for (let r = 0; r < 3; r++) for (let i = 0; i < 10; i++) { const px = 20 + i * 4.6 + (r % 2) * 2.3, py = 35 + r * 3.6 - Math.sin(i / 9 * 3.14) * 3; dot(x, K.B[0], px, py, 1.9, 1.5); dot(x, K.BL[4], px - 0.2, py - 0.3, 1.2, 0.9); } },
    mid: () => { for (let i = 0; i < 7; i++) spike(x, IV, 24 + i * 5.4, 46.6, 1.5, 22 + i * 5.4, 51.6); },
    nl: C(31, 46, 31, 4.3), fl: C(27, 46, 24, 4), na: C(53, 47, 54, 4), fa: C(50, 47, 48, 3.7) },
    () => { part(x, ell(5.4, 17.6, 6, 4.6, -0.5), IV, { lw: 0.65, fn: x => { dot(x, IV[1], 3.4, 16.6, 2.2); dot(x, IV[1], 7.4, 19, 2); } });
      at(x, 67, 46, 0.2, 0.92, () => { spike(x, IV, -2, -3.6, 1.4, -5.6, -7.6); spike(x, IV, -2, 3, 1.4, -5.6, 6.6); part(x, tubeLoop([[-3.6, -4], [3, -5], [9, -3.6], [12.4, -1], [12.4, 2], [8, 3.8], [0, 4.2], [-4, 1]]), K.B, { lw: 0.6, fn: x => { for (const [kx, ky] of [[0, -2.6], [4, -3], [8, -1.6], [2, 0.6], [6, 1]] as const) { dot(x, K.B[0], kx, ky, 1.6, 1.3); dot(x, K.BL[4], kx - 0.2, ky - 0.3, 1, 0.8); } } });
        part(x, tubeLoop([[9.6, -2.6], [12.6, -1], [12.6, 2], [9.6, 3]]), KER, { lw: 0.4 }); dot(x, CL, 5.6, -0.6, 1.3, 1.2); dot(x, '#e8a030', 5.6, -0.6, 0.7); dot(x, CL, 5.8, -0.6, 0.35); stroke(x, CL, 0.5, [[12.2, 1.2], [7, 2]]); }); }); }

/** Triceratops: the charge. Head down, three horns levelled, the great frill raised behind them like a shield, dust rolling off its heels. */
function trike(x: Ctx, st: number, s: Spec) { const K = kit(st, s), FR = ramp('#c85a26');
  // (3.0.3) no dust puff behind the runner: it read as a stray shape
  dino(x, K, { spine: [[3, 30, 1.4], [12, 33, 4.2], [22, 33, 8.4], [34, 31, 12], [46, 32, 11.8], [56, 36, 8.8], [62, 40, 6.8]], belly: 0.45,
    mark: x => { specks(x, K.B[0], 0.6, 5, 46, 8, 20, 62, 44, 1.3); stroke(x, '#ecd8a4', 2.6, [[18, 42], [36, 44], [54, 44]], 0.6); stroke(x, K.B[0], 1.2, [[46, 22], [43, 32], [46, 42]], 0.6); },
    nl: { p: [[30, 38, 7.4], [26, 47, 5.2], [22, 56, 4.4]], pad: true }, fl: C(34, 38, 36, 4.6), na: { p: [[52, 40, 6.6], [57, 49, 5], [60, 56, 4.2]], pad: true }, fa: C(48, 40, 49, 4.2) },
    () => at(x, 63, 38, 0.22, 1.02, () => {
      part(x, tubeLoop([[4, -3], [-2, -16], [-12, -23], [-21, -13], [-19, 2], [-10, 9], [1, 6]]), FR, { lw: 0.7, fn: x => { for (let i = 0; i < 6; i++) line(x, FR[0], 0.9, 1, 0, -20 + i * 2, -22 + i * 5.6); x.globalAlpha = 0.85; stroke(x, '#f4dca0', 1.8, [[-2, -14.6], [-11.6, -20.6], [-18.6, -12], [-17, 1], [-9.6, 7]]); x.globalAlpha = 1; } });
      spike(x, K.D.map((c, i) => i < 2 ? c : IV[i - 1]), 7.6, -5.4, 1.8, 28, -12.6);
      part(x, tubeLoop([[-4, -5], [4, -6], [12, -4], [18, -1.6], [21.4, 1], [20.6, 4.6], [17, 5.4], [10, 5.8], [2, 6.8], [-5, 4]]), K.B, { lw: 0.65, fn: x => pattern(x, K, 'scales', -8, -10, 40, 20, 9) });
      part(x, tubeLoop([[17.4, -1.8], [21.6, 1], [20.8, 5.6], [18.6, 3.6], [16.6, 4]]), KER, { lw: 0.5 }); stroke(x, CL, 0.6, [[18.6, 3.6], [11, 4.2], [4, 4.6]]);
      spike(x, IV, 4.6, -5, 2.3, 28, -19); spike(x, IV, 14.6, -3.2, 1.5, 17.6, -9.4);
      dot(x, CL, 6.6, -1.4, 1.6, 1.5); dot(x, '#e8b030', 6.6, -1.4, 0.9); dot(x, CL, 6.8, -1.4, 0.4); stroke(x, K.B[0], 1, [[4, -3.2], [6.8, -3.6], [9.4, -2.6]]); dot(x, CL, 18, 0, 0.5); })); }

// ---------------------------------------------------------------- long-necked giants

const conifer = (x: Ctx, tx: number, top: number, base: number, w: number) => { line(x, BARK[0], w * 0.5 + 1, tx, base, tx, top + 3); line(x, BARK[3], w * 0.5, tx, base, tx, top + 3); const n = Math.max(2, Math.round((base - top) / (w * 1.5))); for (let i = n - 1; i >= 0; i--) { const cy = top + (base - top) * 0.7 * i / n, ww = w * (0.55 + 0.45 * i / n); part(x, poly([[tx - ww * 1.6, cy + ww * 1.5], [tx, cy - ww * 0.5], [tx + ww * 1.6, cy + ww * 1.5]]), LEAF, { lw: 0.5 }); } };

/** Brachiosaurus: the treetop. Shoulders higher than hips, neck straight up like a crane, small crested head stripping the crown of a tall conifer. */
function brachio(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  conifer(x, 78, -12, 60, 7);
  dino(x, K, { spine: [[2, 52, 1.2], [10, 49, 3], [20, 45, 6.2], [30, 40, 10.2], [40, 35, 10.8], [48, 27, 6.8], [53, 17, 4.8], [57, 7, 4], [60, -2, 3.3]], belly: 0.5, cap: 1,
    mark: x => { specks(x, K.A[0], 0.6, 12, 60, 4, -6, 64, 50, 2); stroke(x, K.A[0], 3, [[20, 39], [40, 26], [51, 14], [58, -2]], 0.5); },
    nl: C(28, 46, 29, 4.9), fl: C(24, 46, 21, 4.5), na: C(43, 41, 45, 4.8), fa: C(39, 41, 38, 4.4) },
    () => sHead(x, K, 61, -4.6, 0.25, 0.92, true)); }

/** Diplodocus: the rear. Up on its hind legs with the tail as a third prop, forelegs pawing the air, neck stretched to the sky, whip tail curled on the ground. */
function diplo(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  dino(x, K, { spine: [[-2, 50, 0.9], [6, 56, 1.3], [16, 57, 2.2], [25, 55, 4], [32, 51, 6.6], [37, 44, 9.8], [42, 35, 10], [46, 25, 7], [50, 15, 4.8], [55, 6, 3.8], [61, 0, 3.1], [67, -3, 2.7]], belly: 0.55, cap: 1,
    mark: x => { for (let i = 0; i < 16; i++) { x.globalAlpha = 0.65; line(x, K.A[0], 1.8, 4 + i * 4, -8, 0 + i * 4, 64); } x.globalAlpha = 1; },
    back: () => { for (let i = 0; i < 12; i++) spike(x, K.D, 28 + i * 1.6 + i * i * 0.1, 47 - i * 3.6, 0.9, 25.6 + i * 1.6 + i * i * 0.1, 45 - i * 3.6); },
    nl: C(36, 47, 38, 4.8), fl: C(32, 47, 29, 4.4),
    fa: { p: [[44, 31, 3.6], [52, 30, 2.9], [58, 34, 2.5]], foot: [59, 35, 0.9], hand: true, k: 0.8 }, na: { p: [[45, 34, 4], [53, 37, 3.2], [58, 43, 2.7]], foot: [59, 44.6, 1], hand: true, k: 0.9 } },
    () => sHead(x, K, 68, -3.8, 0.12, 0.84)); }

/** Argentinosaurus: the largest. A walking hill of an animal, neck arcing up, so big that full-grown trees only reach its belly. */
function argent(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  conifer(x, 6, 40, 60, 3.4); conifer(x, 14, 46, 60, 2.6);
  dino(x, K, { spine: [[1, 24, 1], [9, 28, 2.2], [19, 32, 5.4], [30, 33, 10.6], [42, 31, 13.6], [54, 29, 12.4], [62, 23, 7.8], [68, 15, 5.6], [74, 8, 4.4], [80, 3, 3.6]], belly: 0.5, cap: 1,
    mark: x => { stroke(x, K.A[0], 9, [[2, 20], [24, 22], [44, 15], [58, 13], [70, 4], [80, -3]], 0.75); const r = rng(11); for (let i = 0; i < 26; i++) { const px = 6 + r() * 74, py = 8 + r() * 30, rr = 2 + r() * 2.2; dot(x, '#4a2e14', px, py, rr * 1.3, rr, r() * 3); dot(x, '#7a5226', px - 0.3, py - 0.3, rr * 0.7, rr * 0.5); } x.globalAlpha = 1; for (let i = 0; i < 12; i++) dot(x, '#f4e8c0', 6 + i * 6.4, 23 - Math.sin(i / 11 * 3.14) * 8 - (i > 8 ? (i - 8) * 5 : 0), 1.1); stroke(x, K.B[0], 1.3, [[50, 20], [46, 32], [50, 44]], 0.6); },
    nl: C(34, 42, 35, 4.3), fl: C(30, 42, 27, 4), na: C(56, 40, 58, 4.2), fa: C(52, 40, 50, 3.9) },
    () => sHead(x, K, 81, 1.4, 0.2, 0.9));
  conifer(x, 86, 44, 60, 2.8); }

// ---------------------------------------------------------------- older reptiles and the first walker

/** Megalania: the giant monitor. Hauling itself over a fallen log, head lifted, jaws open in a hiss, forked tongue out, banded tail swinging up behind. */
function megal(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  dino(x, K, { spine: [[1, 30, 1.1], [7, 38, 2.2], [15, 44, 4], [26, 46, 6.8], [38, 45, 8.6], [49, 41, 7.8], [57, 34, 6], [63, 28, 4.8]], belly: 0.5,
    pre: () => boulder(x, 38, 78, 48),
    mark: x => { stroke(x, K.A[0], 7, [[0, 28], [14, 40], [36, 38], [52, 32], [64, 23]], 0.7); for (let r = 0; r < 3; r++) for (let i = 0; i < 13; i++) { const px = 3 + i * 5 + r * 2.4, py = 30 + r * 5 + Math.sin(i * 0.5) * 3 + (i < 3 ? (3 - i) * -4 : 0) - (i > 9 ? (i - 9) * 3 : 0); dot(x, '#1e140a', px, py, 1.9, 1.6); dot(x, '#f4dc8a', px, py, 1, 0.85); } },
    nl: { p: [[27, 48, 4.8], [21, 53, 3.5], [24, 57, 2.7]], foot: [25, 58.6, 0] }, fl: { p: [[23, 48, 4.4], [16, 52, 3.2], [15, 57, 2.5]], foot: [15, 58.6, 0.2] },
    na: { p: [[49, 44, 4], [56, 46, 3], [59, 49, 2.4]], foot: [60, 49.8, 0.1] }, fa: { p: [[46, 43, 3.6], [51, 47, 2.8], [50, 49.6, 2.2]], foot: [51, 50, 0.1] } },
    () => dHead(x, K, 64, 26, -0.12, 0.66, { open: 0.75, sn: 1.05, deep: 0.72, teeth: 0.8, iris: '#e8c030', horn: () => { stroke(x, '#c84a5a', 0.9, [[17, 4], [24, 5], [28, 3]]); stroke(x, '#c84a5a', 0.9, [[24, 5], [28, 7]]); part(x, tubeLoop([[-2, 4], [4, 8], [-3, 7]]), K.BL, { lw: 0.4 }); } })); }

/** Dimetrodon: the sail. Legs sprawled wide, the tall ribbed sail catching the sun, deep short skull snarling with its two sizes of teeth. */
function dimet(x: Ctx, st: number, s: Spec) { const K = kit(st, s), SAIL = ['#5a1a0c', '#8e2e14', '#c04a1c', '#e27428', '#f4a644', '#fbd480'];
  dino(x, K, { spine: [[1, 52, 1], [9, 50, 2.2], [19, 48, 4.4], [30, 46, 7.4], [42, 45, 8.2], [51, 43, 6.8], [58, 40, 5.6]], belly: 0.5,
    back: () => part(x, tubeLoop([[19, 45], [21, 26], [28, 12], [38, 6], [48, 10], [54, 24], [56, 40]]), SAIL, { lw: 0.7, fn: x => { for (let i = 0; i < 10; i++) line(x, SAIL[0], 1, 21 + i * 3.6, 46, 21.6 + i * 3.5, 2); x.globalAlpha = 0.85; stroke(x, '#fbe6a4', 2.6, [[23, 30], [31, 17], [39, 12], [48, 17], [53, 30]]); stroke(x, SAIL[0], 2.2, [[22, 38], [31, 26], [39, 21], [48, 25], [54, 36]]); x.globalAlpha = 1; } }),
    mark: x => { bars(x, K.A[0], 0.7, 2, 58, 11, 36, 54, 1, 1.8); },
    nl: { p: [[29, 49, 4.6], [23, 54, 3.3], [27, 57, 2.5]], foot: [28, 58.6, 0] }, fl: { p: [[25, 49, 4.2], [18, 53, 3], [18, 57, 2.4]], foot: [18.6, 58.6, 0.1] },
    na: { p: [[49, 47, 4], [56, 51, 3], [55, 56.6, 2.4]], foot: [56, 58.6, 0] }, fa: { p: [[46, 47, 3.6], [51, 52, 2.8], [47, 56.6, 2.2]], foot: [48, 58.6, 0] } },
    () => dHead(x, K, 60, 39, 0.06, 0.74, { open: 0.65, sn: 0.82, deep: 1.28, teeth: 1.2, iris: '#f0d030' })); }

/** Tiktaalik: the first step. Hauling its flat, crocodile-like head and shoulders out of the shallows onto a mudbank on fins that bend like wrists. */
function tikta(x: Ctx, st: number, s: Spec) { const K = kit(st, s), S: TubePt[] = [[2, 51, 2.6], [12, 51, 4.6], [24, 50, 6.2], [36, 48, 6.8], [47, 44, 6.6], [56, 40, 5.8]];
  part(x, tubeLoop([[34, 62], [40, 54], [54, 50], [70, 50], [80, 55], [81, 62]]), MUD, { lw: 0.6, fn: x => specks(x, MUD[0], 0.7, 3, 30, 40, 52, 80, 60, 0.9) });
  const fin = (bx: number, by: number, a: number, R: string[]) => at(x, bx, by, a, 1, () => { part(x, tube([[0, 0, 3.2], [5, 2, 2.6], [9, 5, 2.2]], 0.8, 0.8), R, { lw: 0.55 }); part(x, tubeLoop([[7, 3], [14, 2], [18, 5], [16, 9], [9, 8.6]]), R, { lw: 0.5, fn: x => { for (let i = 0; i < 5; i++) line(x, R[0], 0.6, 9, 5.6, 14 + i, 2.6 + i * 1.6); } }); });
  fin(45, 45, 0.5, K.D);
  part(x, tubeLoop([[2, 48], [8, 42], [18, 44], [24, 46]]), K.D, { lw: 0.5, fn: x => { for (let i = 0; i < 6; i++) line(x, K.D[0], 0.6, 6 + i * 3, 42, 5 + i * 3, 50); } });
  const bp = tube(S, 0.8, 0.9); part(x, bp, K.B, { soft: 1.3, lw: 0.65, fn: x => { x.globalAlpha = 0.6; part(x, tube(S.map(p => [p[0], p[1] + p[2] * 0.7, p[2] * 0.42] as TubePt), 0.7, 0.3), K.BL, { line: false, flat: true }); x.globalAlpha = 1; pattern(x, K, 'scales', -10, 20, 110, 70, 3); } });
  clipTo(x, bp, () => { bars(x, K.A[0], 0.75, 2, 60, 11, 34, 58, 1.4, 2.2); specks(x, K.BL[5], 0.8, 6, 30, 4, 40, 60, 50, 0.8); });
  fin(42, 48, 0.75, K.B);
  at(x, 58, 39, -0.12, 0.92, () => { part(x, ell(5.4, -4.2, 2.2, 1.9), K.B, { lw: 0.5 });
    part(x, tubeLoop([[-3.6, -3.6], [4, -4.2], [12, -2.8], [18, -0.8], [18.6, 1.2], [12, 2.8], [2, 3.8], [-3.6, 3.2]]), K.B, { lw: 0.6, fn: x => { pattern(x, K, 'scales', -8, -10, 40, 20, 9); x.globalAlpha = 0.7; stroke(x, K.BL[4], 1.6, [[0, 2.6], [10, 2], [17, 0.8]]); x.globalAlpha = 1; } });
    stroke(x, CL, 0.6, [[18.2, 0.8], [10, 1.4], [1, 1.6]]); for (let i = 0; i < 6; i++) tri(x, '#fffdf4', 5 + i * 2.1, 1.3, 6.2 + i * 2.1, 1.3, 5.6 + i * 2.1, 2.6);
    dot(x, CL, 5.6, -4.2, 1.4, 1.3); dot(x, '#e8d040', 5.6, -4.2, 0.8); dot(x, CL, 5.8, -4.2, 0.4); dot(x, CL, 16.4, -0.8, 0.5); });
  surface(x, 53.6, -2, 44, [[4, 4, -1], [40, 5, 2]], 8); }

export const PLANS: Record<string, (x: Ctx, st: number, s: Spec) => void> = { allo, rex, giga, carno, spino, veloci: veloci2, utah, galli, pachy, iguano, para, theri3, stego, anky, trike, brachio, diplo, argent, megal, dimet, tikta };
void veloci;
