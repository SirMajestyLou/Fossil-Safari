// Body plans, part L: the dinosaurs and other old reptiles, each in its own pose.
// One rig for anything that walks on two legs with a long tail (spine tube, two jointed bird-like legs, small arms,
// a toothed head drawn in its own turned and scaled space) and a painter per animal. All face right; ground is y = 60.
import type { Ctx } from './lib';
import { rng } from './lib';
import { tube, poly, ell, tubeLoop, part, clipTo, stroke, line, dot, tri, ramp, type TubePt, type Pt } from './geom';
import { kit, pattern, type Spec, type Kit } from './plans-a';
import { claws } from './plans-j';
import { surface } from './plans-k';

const CL = '#0c0806', GAPE = ['#140406', '#1c0608', '#24080a', '#2c0a0c', '#340c10', '#3c1014'], TONGUE = ['#8a5a4a', '#b07a66', '#c8927c', '#d8a690', '#e4b8a4', '#f0ccba'];
const ROCK = ['#2e2a26', '#5a544c', '#7e786e', '#a09a8e', '#beb8aa', '#d8d2c4'], DUST = ['#8a7450', '#a89068', '#c4ac84', '#d8c4a0', '#e8dabc', '#f6eeda'];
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

type DLeg = { p: TubePt[]; foot?: [number, number, number]; k?: number; sickle?: boolean; hand?: boolean };
type DinoO = { spine: TubePt[]; fl?: DLeg; nl?: DLeg; fa?: DLeg; na?: DLeg; mark?: Mark; pre?: () => void; back?: () => void; mid?: () => void; belly?: number; cap?: number; seed?: number; fur?: boolean };
/** hind leg standing on the ground: hip, knee forward, ankle back, toes */
const TL = (hx: number, hy: number, fx: number, w: number): DLeg => ({ p: [[hx, hy, w * 1.9], [hx + (fx - hx) * 0.2 + 4.6, hy + (57 - hy) * 0.45, w * 1.2], [fx - 3.6, hy + (57 - hy) * 0.74, w * 0.62], [fx, 56.6, w * 0.56]] });

function dino(x: Ctx, K: Kit, o: DinoO, head: () => void) {
  const sk = (x: Ctx) => { pattern(x, K, o.fur ? 'fur' : 'scales', -40, -30, 170, 120, o.seed ?? 3); const r = rng((o.seed ?? 3) + 2); for (let i = 0; i < 200; i++) { x.globalAlpha = 0.6; dot(x, r() < 0.5 ? K.B[5] : K.B[0], -10 + r() * 120, -10 + r() * 80, 0.7); } x.globalAlpha = 1; };
  const limb = (l: DLeg | undefined, R: string[]) => { if (!l) return; const lp = tube(l.p, 0.6, 0.6); part(x, lp, R, { lw: 0.6, fn: sk }); if (o.mark) clipTo(x, lp, () => o.mark!(x));
    const e = l.p[l.p.length - 1], f = l.foot ?? [e[0] + 0.6, 58.6, 0]; if (l.hand) claws(x, f[0], f[1], f[2], l.k ?? 1); else foot(x, R, f[0], f[1], f[2], l.k ?? 1, l.sickle); };
  limb(o.fl, K.D); limb(o.fa, K.D); o.pre?.(); o.back?.();
  const bp = tube(o.spine, o.cap ?? 0.7, 0.3);
  part(x, bp, K.B, { soft: 1.3, lw: 0.65, fn: x => { x.globalAlpha = o.belly ?? 0.6; part(x, tube(o.spine.map(p => [p[0], p[1] + p[2] * 0.7, p[2] * 0.42] as TubePt), 0.7, 0.3), K.BL, { line: false, flat: true }); x.globalAlpha = 1; sk(x); } });
  if (o.mark) clipTo(x, bp, () => o.mark!(x));
  o.mid?.(); limb(o.nl, K.B); limb(o.na, K.B); head();
}

type DHeadO = { open?: number; sn?: number; deep?: number; iris?: string; horn?: () => void; under?: () => void; teeth?: number; nose?: boolean };
/** the head of a meat-eating dinosaur: deep skull, hinged lower jaw, dark mouth, two rows of teeth, a ridge over a fierce eye */
function dHead(x: Ctx, K: Kit, hx: number, hy: number, a: number, k: number, o: DHeadO = {}) {
  at(x, hx, hy, a, k, () => { const op = o.open ?? 0, sn = o.sn ?? 1, dp = o.deep ?? 1, tl = o.teeth ?? 1, X = (v: number) => (v > 6 ? 6 + (v - 6) * sn : v), S = (P: Pt[]) => P.map(p => [X(p[0]), p[1] * dp] as Pt);
    o.under?.();
    if (op > 0.1) part(x, tubeLoop(S([[2, 2.4], [20, 1.4], [19.6 - op * 2, 2.4 + op * 6.6], [3, 4.4 + op * 1.4]])), GAPE, { line: false, flat: true });
    x.save(); x.translate(0, 3.4 * dp); x.rotate(op * 0.42); x.translate(0, -3.4 * dp);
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
    () => dHead(x, K, 64, 8, -0.6, 0.92, { open: 1, deep: 1.16, teeth: 1.15, iris: '#f0c020', horn: () => { stroke(x, '#b8321c', 1.4, [[2.6, -5.6], [6, -6.4], [9, -5]]); } })); }

/** Giganotosaurus: the claim. One foot planted on a boulder, body sloping down, long head lowered in a snarl over its ground. */
function giga(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  dino(x, K, { spine: [[3, 20, 1.2], [14, 23, 3.4], [26, 26, 6.4], [38, 28, 9.6], [50, 30, 9.4], [58, 33, 7.2], [64, 37, 5.8]],
    mark: x => { bars(x, K.A[0], 0.8, 2, 70, 13, 10, 36, -2.2, 2.3); specks(x, K.BL[5], 0.8, 9, 30, 20, 30, 66, 40, 0.9); },
    pre: () => boulder(x, 42, 64, 47),
    nl: { p: [[41, 33, 8.2], [50, 38, 5.2], [47, 44, 2.8], [52, 46.6, 2.4]], foot: [53, 47.6, 0.1], k: 1.1 }, fl: TL(35, 33, 29, 4.1),
    na: { p: [[57, 38, 2.2], [61, 42, 1.6], [64, 44, 1.2]], foot: [65, 45, 0.6], hand: true, k: 0.9 } },
    () => dHead(x, K, 66, 38, 0.36, 0.84, { open: 0.5, sn: 1.12, iris: '#e8e040', horn: () => { stroke(x, K.A[1], 1.3, [[9, -5.6], [14, -4.6], [18, -3.8]]); } })); }

/** Carnotaurus: the sprint. The fastest big hunter at full stretch, both feet off the ground, bull horns over a short deep face. */
function carno(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  dust(x, [[8, 57, 3.4], [15, 58, 2.6], [3, 58.4, 2]]);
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

/** Velociraptor: the pounce. In the air off a rock, feathered arms flung back, both sickle claws swung forward, jaws open. */
function veloci(x: Ctx, st: number, s: Spec) { const K = kit(st, s), F = ramp('#3a2414');
  boulder(x, 0, 24, 46);
  dino(x, K, { spine: [[3, 30, 1.2], [14, 28, 1.8], [26, 26, 3.6], [36, 26, 6.2], [46, 24, 6.4], [53, 20, 4.4], [58, 15, 3.6]], fur: true, belly: 0.7,
    back: () => plume(x, F, [[14, 28], [8, 22], [1, 22], [-3, 28], [0, 34], [8, 33]], 8, 14, 28),
    mark: x => { bars(x, F[1], 0.8, 8, 60, 11, 16, 34, 1.2, 1.8); },
    mid: () => plume(x, F, [[48, 24], [44, 13], [36, 6], [27, 6], [30, 13], [36, 20], [42, 27]], 9, 48, 25),
    nl: { p: [[38, 30, 5.2], [48, 34, 3.5], [50, 42, 2], [57, 45, 1.8]], foot: [58, 46, -0.2], sickle: true }, fl: { p: [[35, 30, 4.8], [42, 38, 3.2], [43, 45, 1.9], [49, 49, 1.7]], foot: [50, 50, 0], sickle: true },
    na: { p: [[50, 27, 2.2], [56, 31, 1.6], [61, 31, 1.2]], foot: [62, 31, 0], hand: true, k: 0.9 } },
    () => dHead(x, K, 59, 13, 0.16, 0.62, { open: 0.75, sn: 1.1, deep: 0.85, iris: '#f4c020', under: () => plume(x, F, [[0, -4], [-5, -9], [-9, -6], [-8, 0], [-3, 3]], 5, 2, -2) })); }

/** Utahraptor: the display. Standing tall on one leg, the other raised to show the great sickle claw, head back in a scream, crest up. */
function utah(x: Ctx, st: number, s: Spec) { const K = kit(st, s), F = ramp('#16120e'), RED = ramp('#c8321c');
  dino(x, K, { spine: [[2, 44, 1.2], [12, 41, 2.4], [24, 37, 4.8], [35, 33, 8.2], [45, 28, 8.2], [51, 21, 5.8], [54, 14, 4.6]], fur: true, belly: 0.5,
    back: () => plume(x, F, [[12, 41], [6, 36], [-1, 38], [-3, 45], [2, 50], [9, 47]], 8, 12, 42),
    mark: x => { stroke(x, '#f4f0e6', 2.6, [[20, 40], [34, 38], [46, 33]], 0.9); specks(x, RED[3], 0.9, 3, 16, 30, 22, 54, 30, 0.9); },
    mid: () => plume(x, F, [[46, 27], [40, 31], [33, 42], [36, 49], [43, 45], [48, 36], [50, 29]], 9, 48, 28),
    nl: TL(35, 36, 37, 3.7), fl: { p: [[38, 36, 6.6], [50, 38, 4.3], [52, 46, 2.3], [59, 47, 2.1]], foot: [60, 48, -0.5], k: 1.3, sickle: true },
    na: { p: [[49, 30, 2.4], [55, 34, 1.8], [60, 33, 1.3]], foot: [61, 33, -0.1], hand: true, k: 1.1 } },
    () => dHead(x, K, 55, 11, -0.5, 0.72, { open: 0.9, iris: '#f02a1a', under: () => plume(x, RED, [[1, -5], [-4, -11], [-10, -10], [-8, -3], [-3, 1]], 5, 2, -2) })); }

/** Gallimimus: the runner. Ostrich-built, long neck held high, small beaked head, legs at full stride, a dust trail behind. */
function galli(x: Ctx, st: number, s: Spec) { const K = kit(st, s), F = ramp('#2e2420');
  dust(x, [[6, 56, 3.2], [14, 58, 2.4]]);
  dino(x, K, { spine: [[3, 24, 1], [14, 27, 2.4], [25, 30, 4.8], [35, 31, 7.4], [44, 29, 7], [50, 22, 3.9], [53, 14, 3.1], [56, 8, 2.7]], fur: true, belly: 0.75, cap: 1,
    mark: x => { stroke(x, F[1], 5, [[4, 22], [26, 25], [44, 23], [49, 17], [55, 5]], 0.7); stroke(x, '#c86a4a', 2.4, [[50, 24], [54, 14], [57, 9]], 0.8); },
    mid: () => plume(x, F, [[44, 28], [36, 30], [29, 36], [31, 41], [39, 38], [46, 33]], 7, 45, 29),
    nl: { p: [[37, 34, 5.8], [46, 41, 3.5], [48, 50, 1.9], [54, 55, 1.7]] }, fl: { p: [[33, 34, 5.6], [26, 42, 3.4], [18, 46, 1.9], [12, 51, 1.7]], foot: [11, 53, 0.9] },
    na: { p: [[46, 32, 1.8], [51, 37, 1.3], [54, 41, 1]], foot: [54.6, 42, 1], hand: true, k: 0.7 } },
    () => at(x, 57, 6, 0.1, 1, () => { part(x, tubeLoop([[-3, -2.6], [1, -3.6], [5, -2.4], [10, -0.4], [10.4, 1], [5, 2.4], [-1, 3], [-3.6, 0.4]]), K.B, { lw: 0.55 }); part(x, tubeLoop([[5, -1.6], [10.6, -0.2], [10.4, 1.2], [5, 1.8]]), ['#3a3024', '#5a4a38', '#7a6850', '#988468', '#b4a084', '#ccb89c'], { lw: 0.4 });
      stroke(x, CL, 0.5, [[10, 0.6], [4, 1]]); dot(x, CL, 2.2, -0.8, 1.5, 1.4); dot(x, '#e8a020', 2.2, -0.8, 0.85); dot(x, CL, 2.4, -0.8, 0.4); })); }

export const PLANS: Record<string, (x: Ctx, st: number, s: Spec) => void> = { allo, rex, giga, carno, spino, veloci, utah, galli };
void poly;
