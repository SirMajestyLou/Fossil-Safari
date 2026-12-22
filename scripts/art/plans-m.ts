// Body plans, part M: the sea animals, each in its own pose and place.
// One small rig for anything that swims (a tapering body tube with a pale belly that follows the body's curve) and a
// painter per animal that adds its own fins, flukes, head and props. All face right; the frame fits itself to the drawing.
import type { Ctx } from './lib';
import { rng } from './lib';
import { tube, poly, ell, tubeLoop, part, clipTo, stroke, line, dot, tri, ramp, type TubePt, type Pt } from './geom';
import { kit, type Spec, type Kit } from './plans-a';
import { surface } from './plans-k';
import { dHead } from './plans-l';

const CL = '#0c0806', GAPE = ['#140406', '#1c0608', '#24080a', '#2c0a0c', '#340c10', '#3c1014'];
const IV = ['#5a4a34', '#9a8a6c', '#cdbf9e', '#e6dcc2', '#f4eedc', '#fffcf2'], WHT = ['#7e8890', '#aeb8c0', '#d2dae0', '#e8eef2', '#f6fafc', '#ffffff'];
const at = (x: Ctx, hx: number, hy: number, a: number, k: number, fn: () => void) => { x.save(); x.translate(hx, hy); x.rotate(a); x.scale(k, k); fn(); x.restore(); };
type Mark = (x: Ctx) => void;
const specks = (x: Ctx, c: string, a: number, seed: number, n: number, x0: number, y0: number, x1: number, y1: number, r0: number) => { const r = rng(seed); x.globalAlpha = a; for (let i = 0; i < n; i++) dot(x, c, x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), r0 * (0.7 + r() * 0.6)); x.globalAlpha = 1; };
const spike = (x: Ctx, R: string[], bx: number, by: number, w: number, tx: number, ty: number) => { const dx = tx - bx, dy = ty - by, n = Math.hypot(dx, dy) || 1, px = -dy / n * w, py = dx / n * w; part(x, poly([[bx - px, by - py], [tx, ty], [bx + px, by + py]]), R, { lw: 0.5 }); };

type SwimO = { spine: TubePt[]; cap?: number; cap0?: number; belly?: number; bellyC?: string[]; bellyK?: number; mark?: Mark; lw?: number };
/** the body: a tube along the spine (tail first), with the pale belly laid along the underside whatever way the body bends */
function swim(x: Ctx, K: Kit, o: SwimO): string {
  const S = o.spine, bk = o.bellyK ?? 0.62, under = S.map((p, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1; return [p[0] - dy / n * p[2] * bk, p[1] + dx / n * p[2] * bk, p[2] * 0.52] as TubePt; });
  const bp = tube(S, o.cap ?? 1, o.cap0 ?? 0.3);
  part(x, bp, K.B, { soft: 1.4, lw: o.lw ?? 0.65, fn: x => { x.globalAlpha = o.belly ?? 0.9; part(x, tube(under, 0.9, 0.3), o.bellyC ?? K.BL, { line: false, flat: true }); x.globalAlpha = 1; } });
  if (o.mark) clipTo(x, bp, () => o.mark!(x));
  return bp;
}
const fin = (x: Ctx, R: string[], P: Pt[], rays = 0) => part(x, tubeLoop(P), R, { lw: 0.55, fn: x => { for (let i = 0; i < rays; i++) { const a = P[0], b = P[1 + Math.floor(i * (P.length - 2) / rays)]; line(x, R[0], 0.5, a[0], a[1], b[0], b[1]); } } });
/** a whale's flukes at the end of the tail stock, seen a little from above */
const fluke = (x: Ctx, R: string[], tx: number, ty: number, a: number, k = 1) => at(x, tx, ty, a, k, () => part(x, tubeLoop([[1, 0], [-5, -8], [-12, -9.6], [-8, -2.4], [-7, 0], [-8, 2.4], [-12, 9.6], [-5, 8]]), R, { lw: 0.6, fn: x => line(x, R[0], 0.7, 0, 0, -7, 0) }));
/** a shark's tail: tall upper lobe, shorter lower one */
const sharkTail = (x: Ctx, R: string[], tx: number, ty: number, a: number, k = 1) => at(x, tx, ty, a, k, () => part(x, tubeLoop([[2, -1.8], [-6, -13], [-9.6, -13.6], [-5, -1], [-8, 8], [-5.4, 8.6], [2, 1.8]]), R, { lw: 0.6 }));
const eyeDot = (x: Ctx, ex: number, ey: number, r = 1.3, iris = '#1a1410') => { dot(x, CL, ex, ey, r + 0.4); dot(x, iris, ex, ey, r * 0.8); dot(x, '#ffffff', ex + r * 0.3, ey - r * 0.3, r * 0.3); };
const littleFish = (x: Ctx, fx: number, fy: number, a: number, k = 1) => at(x, fx, fy, a, k, () => { part(x, tubeLoop([[-4, 0], [-6.4, -2], [-5.6, 0], [-6.4, 2]]), WHT, { lw: 0.4 }); part(x, tubeLoop([[-4.4, 0], [0, -1.7], [3.6, 0], [0, 1.7]]), WHT, { lw: 0.45 }); dot(x, CL, 2, -0.3, 0.45); });

// ---------------------------------------------------------------- whales

/** Blue whale: the lunge. Rising at a slant through a cloud of krill with its pleated throat ballooned out, the biggest animal there has ever been. */
function blue(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  specks(x, '#f08a7a', 1, 4, 46, 62, -22, 92, 14, 0.9); specks(x, '#c85a50', 1, 9, 20, 64, -20, 90, 10, 0.7);
  x.save(); x.translate(46, 34); x.rotate(-0.5); x.translate(-46, -34);
  fluke(x, K.D, 3, 30, 0.1, 1.15);
  fin(x, K.D, [[56, 40], [52, 52], [47, 57], [44, 56], [48, 44]]);
  const S: TubePt[] = [[3, 30, 1.6], [13, 31, 3.8], [26, 32, 7], [40, 33, 10], [54, 34, 11.2], [68, 35, 10.2], [80, 35, 7.2], [89, 35, 4]];
  part(x, tubeLoop([[48, 40], [56, 50], [70, 53], [84, 48], [92, 40], [93, 36], [80, 40], [62, 40]]), K.BL, { lw: 0.65, fn: x => { for (let i = 0; i < 7; i++) stroke(x, K.B[1], 0.8, [[50 + i * 1.6, 41 + i * 1.3], [68, 43 + i * 1.5], [90 - i * 0.6, 38.6 + i * 1.3]], 0.9); } });
  part(x, tubeLoop([[70, 38.6], [93, 35.6], [91.6, 39.6], [72, 41.6]]), GAPE, { line: false, flat: true }); for (let i = 0; i < 8; i++) line(x, '#e8dcb0', 0.6, 73 + i * 2.3, 38.2 - i * 0.3, 73.4 + i * 2.3, 40.6 - i * 0.3);
  swim(x, K, { spine: S, cap: 0.8, belly: 0.5, mark: x => { specks(x, K.BL[5], 0.75, 6, 90, 4, 22, 90, 40, 0.8); specks(x, K.B[0], 0.5, 8, 40, 4, 22, 90, 40, 1.1); stroke(x, K.B[0], 1, [[78, 30], [86, 32], [91, 34]], 0.7); } });
  tri(x, K.D[1], 20, 27, 23, 22.6, 27, 26); eyeDot(x, 72, 37.4, 1.1); dot(x, CL, 80, 29.6, 0.9, 0.5);
  x.restore(); }

/** Humpback whale: the breach. Most of its forty tonnes thrown clear of the sea, leaning back, long white knobbed flippers flung wide. */
function hump(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  x.save(); x.translate(38, 60); x.rotate(-1.16); x.translate(-16, -32);
  fin(x, K.D, [[58, 24], [53, 10], [46, 2], [43, 4], [48, 14], [50, 25]]);
  swim(x, K, { spine: [[10, 30, 4.4], [20, 30, 6.6], [32, 31, 9.4], [46, 32, 11.4], [60, 33, 11.2], [72, 34, 9], [82, 35, 5.8]], cap: 0.9, cap0: 0.6, bellyC: WHT, belly: 1, bellyK: 0.5,
    mark: x => { for (let i = 0; i < 8; i++) stroke(x, '#8e9aa4', 0.8, [[42, 37 + i * 1.3], [62, 38 + i * 1.3], [84, 36 + i * 0.9]], 0.9); specks(x, WHT[5], 0.9, 3, 12, 60, 24, 84, 32, 0.9); } });
  for (const [kx, ky] of [[76, 28.6], [80, 30.6], [84, 32.6], [72, 27.4], [83, 36]] as const) { dot(x, CL, kx, ky, 1.3); dot(x, K.B[4], kx, ky, 0.8); }
  stroke(x, CL, 0.8, [[86, 35.6], [76, 37.6], [66, 36.6]]); eyeDot(x, 66, 39, 1.1);
  part(x, tubeLoop([[60, 41], [57, 54], [49, 66], [42, 71], [41, 67], [46, 58], [50, 46], [52, 40]]), WHT, { lw: 0.65, fn: x => { for (const [kx, ky] of [[55, 56], [50, 64], [45, 69]] as const) dot(x, '#8e9aa4', kx, ky, 1.1); } });
  x.restore();
  surface(x, 53, 2, 78, [[20, 12, -3], [30, 16, -1], [42, 13, 2], [54, 15, 3], [12, 7, -3], [64, 8, 3]], 9); }

/** Sperm whale: the deep fight. The great box head scarred with sucker rings, the narrow toothed jaw open, and a giant squid's arms wrapped across its face. */
function sperm(x: Ctx, st: number, s: Spec) { const K = kit(st, s), RED = ['#4a0e12', '#7a1a1c', '#a82a26', '#cc4634', '#e2704e', '#f2a07c'];
  fluke(x, K.D, 4, 21, 0.75, 1.1);
  part(x, tube([[70, 50, 2.6], [80, 55, 4.6], [90, 58, 4.2], [97, 59, 2.4]], 1, 0.8), RED, { lw: 0.6 }); eyeDot(x, 79, 54, 1.5, '#f0e8c0');
  part(x, tubeLoop([[58, 41], [86, 43.6], [84, 49], [60, 45]]), GAPE, { line: false, flat: true });
  part(x, tube([[58, 44, 2.2], [70, 46.6, 1.9], [80, 48.6, 1.5], [86, 49.4, 1.1]], 1, 0.8), K.BL, { lw: 0.55 }); for (let i = 0; i < 8; i++) tri(x, '#fffdf4', 63 + i * 2.9, 45.2 + i * 0.5, 64.6 + i * 2.9, 45.5 + i * 0.5, 63.9 + i * 2.9, 42.6 + i * 0.5);
  swim(x, K, { spine: [[4, 22, 1.8], [10, 27, 3.6], [18, 31, 5.6], [30, 32, 8.6], [44, 32, 11.4], [58, 31, 12.8], [72, 31, 13], [84, 31, 12.4]], cap: 0.42, belly: 0.35,
    mark: x => { for (let i = 0; i < 7; i++) stroke(x, K.B[0], 0.9, [[14 + i * 2, 26 + i * 0.6], [28, 27 + i * 1.8], [46, 26 + i * 2.4]], 0.6); for (const [sx, sy, r] of [[70, 26, 2.2], [78, 34, 1.9], [64, 34, 1.6], [84, 24, 1.6], [74, 20, 1.3]] as const) { dot(x, WHT[3], sx, sy, r); dot(x, K.B[3], sx, sy, r * 0.55); } stroke(x, WHT[3], 0.8, [[60, 22], [72, 25], [86, 22]], 0.8); stroke(x, WHT[3], 0.8, [[62, 38], [74, 36]], 0.8); } });
  fin(x, K.D, [[50, 42], [46, 50], [41, 51], [44, 43]]); tri(x, K.D[1], 26, 24.6, 30, 20.6, 34, 23.4); eyeDot(x, 57, 37.6, 1.1); dot(x, CL, 88, 20.6, 1, 0.6);
  for (const P of [[[72, 52, 2.2], [75, 42, 2], [70, 32, 1.8], [74, 22, 1.5], [81, 16, 1.1]], [[80, 54, 2.2], [86, 44, 2], [82, 34, 1.7], [88, 26, 1.3], [94, 23, 0.9]], [[66, 52, 1.9], [62, 44, 1.6], [64, 36, 1.2]]] as TubePt[][]) { part(x, tube(P, 1, 0.8), RED, { lw: 0.55 }); for (const p of P) dot(x, '#f8dcc8', p[0], p[1], p[2] * 0.45); } }

/** Orca: the leap. A black and white arc clear over the water, tall fin cutting the air, grey saddle and white eye patch bright against the black. */
function orca(x: Ctx, st: number, s: Spec) { const K0 = kit(st, s), BK = ['#020203', '#0a0a0e', '#14141a', '#202028', '#30303a', '#484856'], K: Kit = { ...K0, B: BK, D: ['#000000', '#060608', '#0e0e12', '#18181e', '#24242c', '#34343e'], BL: WHT };
  fluke(x, K.D, 9, 53, 1.25, 1.05);
  fin(x, K.D, [[39, 17], [38, 6], [41, -5], [45, 4], [49, 16]]);
  swim(x, K, { spine: [[9, 52, 2.4], [14, 42, 4.8], [24, 31, 7.6], [37, 25, 9.6], [50, 25, 9.8], [61, 30, 8.6], [69, 38, 6.4], [74, 46, 4.2]], bellyC: WHT, belly: 1, bellyK: 0.58,
    mark: x => { part(x, ell(64, 31.6, 4.2, 1.9, 0.85), WHT, { line: false, flat: true }); x.globalAlpha = 0.8; part(x, tubeLoop([[26, 26], [34, 20], [40, 21], [34, 26]]), ['#5a5e66', '#72767e', '#8a8e96', '#a0a4ac', '#b6bac2', '#ccd0d6'], { line: false, flat: true }); x.globalAlpha = 1; part(x, tubeLoop([[20, 42], [30, 36], [40, 35], [30, 41]]), WHT, { line: false, flat: true }); } });
  fin(x, K.D, [[57, 39], [57, 51], [52, 56], [48, 54], [50, 41]]); dot(x, '#ffffff', 68.6, 36.4, 0.6); stroke(x, '#3a3a44', 0.7, [[75.4, 47], [71, 44.6], [67, 42.6]]);
  surface(x, 54, -2, 86, [[6, 9, -3], [14, 6, 2], [76, 10, 2], [82, 6, 3], [68, 5, -2]], 8); }

/** Basilosaurus: the sea serpent. An early whale as long as a ship, its body looping through the surface, toothed head up and the small flukes thrown high. */
function basilo3(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  fluke(x, K.D, 2, 29, 1.0, 0.9);
  swim(x, K, { spine: [[2, 30, 1.6], [7, 37, 3], [13, 47, 4.6], [21, 53, 5.8], [29, 47, 6.6], [35, 37, 7.2], [43, 32, 7.6], [51, 38, 7.6], [57, 48, 7.4], [65, 51, 7.2], [73, 43, 6.6], [79, 33, 5.8], [83, 25, 5]], belly: 0.7,
    mark: x => { specks(x, K.BL[5], 0.7, 5, 50, 0, 20, 86, 56, 0.9); for (let i = 0; i < 20; i++) { x.globalAlpha = 0.45; line(x, K.B[0], 1.2, 4 + i * 4.2, 18, 2 + i * 4.2, 58); } x.globalAlpha = 1; } });
  dHead(x, K, 84, 23, -0.32, 0.72, { open: 0.85, sn: 1.12, deep: 0.82, nose: false, iris: '#e8d8a0' });
  surface(x, 47, -4, 96, [[24, 7, -2], [62, 8, 2], [76, 6, 3], [10, 5, -2]], 12); }

// ---------------------------------------------------------------- sharks and big fish

const gills = (x: Ctx, c: string, gx: number, gy: number, h: number, n = 5) => { for (let i = 0; i < n; i++) stroke(x, c, 0.8, [[gx + i * 1.9, gy - h / 2], [gx - 0.8 + i * 1.9, gy], [gx + i * 1.9, gy + h / 2]]); };
/** the open mouth of a shark seen from the side: dark wedge under the snout, slim lower jaw, a row of teeth above and below */
const sharkJaws = (x: Ctx, K: Kit, mx: number, my: number, k: number) => at(x, mx, my, 0, k, () => {
  part(x, tubeLoop([[-12, 0], [6, -1.6], [3, 7.6], [-10, 7.6]]), GAPE, { line: false, flat: true });
  part(x, tube([[-15, 7.6, 3.2], [-6, 9.6, 2.8], [1, 9.2, 1.9]], 1, 0.8), K.BL, { lw: 0.55 });
  for (let i = 0; i < 6; i++) { tri(x, '#fffdf4', -9.6 + i * 2.5, -0.6 + i * -0.14, -7.4 + i * 2.5, -0.8 + i * -0.14, -8.6 + i * 2.5, 2.6); tri(x, '#fffdf4', -9 + i * 2.2, 7.4, -7.2 + i * 2.2, 7.5, -8.2 + i * 2.2, 4.8); } });

/** Megalodon: the giant. A shark the weight of a bus, deep-chested and scarred, jaws wide enough to swallow the little fish fleeing in front of it. */
function megal(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  sharkTail(x, K.D, 7, 30, 0.05, 1.5);
  fin(x, K.D, [[30, 42], [27, 50], [23, 50], [25, 42]]); fin(x, K.D, [[58, 42], [52, 58], [46, 60], [48, 44]]);
  fin(x, K.D, [[40, 22], [45, 3], [49, 3], [56, 21]]); fin(x, K.D, [[22, 26], [24, 21], [27, 26]]);
  sharkJaws(x, K, 80, 37, 1.05);
  swim(x, K, { spine: [[7, 30, 2.4], [17, 31, 5.2], [30, 32, 9.4], [44, 33, 13], [58, 33, 13.4], [70, 32, 11], [80, 31, 7.4], [87, 31, 3.6]], cap: 0.9, bellyC: WHT, belly: 0.95, bellyK: 0.6,
    mark: x => { stroke(x, K.B[0], 5, [[8, 24], [30, 21], [56, 19], [84, 25]], 0.5); for (const P of [[[50, 26], [56, 30]], [[52, 24], [58, 28]], [[34, 28], [40, 26]], [[66, 24], [70, 28]]] as Pt[][]) stroke(x, '#d8dce0', 0.8, P, 0.9); specks(x, K.B[0], 0.6, 5, 30, 10, 22, 84, 34, 0.8); } });
  gills(x, CL, 60, 34, 9); eyeDot(x, 76, 28, 1.3, '#050505'); dot(x, CL, 84.6, 30, 0.5);
  littleFish(x, 96, 30, -0.3, 1); littleFish(x, 100, 40, 0.1, 0.9); littleFish(x, 93, 46, 0.4, 0.8); }

/** Whale shark: the gentle giant. Broad flat head with the wide mouth open to sieve the sea, white spots and bars in rows, a school of small fish riding its bow wave. */
function wshark(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  sharkTail(x, K.D, 6, 27, 0.2, 1.5);
  fin(x, K.D, [[60, 40], [50, 56], [43, 57], [48, 42]]); fin(x, K.D, [[36, 20], [40, 7], [44, 7], [50, 20]]); fin(x, K.D, [[20, 24], [22, 19], [25, 24]]); fin(x, K.D, [[28, 39], [25, 45], [22, 45], [24, 39]]);
  swim(x, K, { spine: [[6, 28, 2.2], [16, 29, 4.8], [30, 30, 8.8], [46, 31, 11.4], [62, 32, 12], [76, 33, 10.8], [87, 34, 9]], cap: 0.45, bellyC: WHT, belly: 0.95, bellyK: 0.64,
    mark: x => { for (let i = 0; i < 3; i++) stroke(x, K.B[0], 0.9, [[14, 26 + i * 3], [44, 24 + i * 4], [86, 28 + i * 3]], 0.7); for (let c = 0; c < 17; c++) { x.globalAlpha = 0.7; line(x, '#dfe9f2', 0.7, 12 + c * 4.6, 18, 11 + c * 4.6, 37); x.globalAlpha = 1; for (let r = 0; r < 4; r++) dot(x, '#ffffff', 14.3 + c * 4.6, 21.6 + r * 4.2 + (c % 2), 1); } } });
  part(x, ell(90.6, 35, 2.2, 6), GAPE, { lw: 0.5, flat: true }); gills(x, CL, 68, 33, 9); eyeDot(x, 84, 29.6, 1, '#050505');
  for (const [fx, fy, a] of [[98, 26, -0.2], [102, 33, 0], [97, 41, 0.2], [105, 42, 0.1], [106, 25, -0.1]] as const) littleFish(x, fx, fy, a, 0.8); }

/** Hammerhead: the turn. Body bent in a tight S as it wheels, tall sickle fin up, the wide hammer head swung round with an eye at each tip. */
function hammer(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  sharkTail(x, K.D, 6, 43, -0.75, 1.3);
  fin(x, K.D, [[54, 42], [50, 56], [45, 58], [46, 44]]); fin(x, K.D, [[36, 24], [39, 4], [43, 3], [49, 27]]); fin(x, K.D, [[22, 27], [22, 21], [26, 26]]);
  swim(x, K, { spine: [[6, 42, 1.8], [13, 35, 3.6], [23, 30, 5.8], [36, 31, 7.8], [48, 35, 8.2], [60, 37, 6.8], [70, 34, 5.2], [77, 29, 4.2]], bellyC: WHT, belly: 0.95,
    mark: x => { stroke(x, K.B[0], 4, [[8, 36], [24, 25], [40, 25], [56, 31], [70, 29], [78, 25]], 0.5); } });
  gills(x, CL, 58, 38, 6.6);
  at(x, 79, 27, -0.6, 1, () => { part(x, tubeLoop([[-2, -13], [3, -14], [6, -10], [5.4, 10], [3, 14], [-2, 13], [-3.6, 0]]), K.B, { lw: 0.65, fn: x => { stroke(x, K.B[0], 2.4, [[4.4, -12], [5, 0], [4.4, 12]], 0.6); } }); eyeDot(x, 1.6, -12.6, 1.2, '#e8d060'); eyeDot(x, 1.6, 12.6, 1.2, '#e8d060'); stroke(x, CL, 0.7, [[-3.6, -4], [-4.6, 0], [-3.6, 4]]); }); }

/** Swordfish: the slash. Body whipped into a curve as it cuts through a school, sail fin raised, the long bill swinging like a sabre. */
function sword(x: Ctx, st: number, s: Spec) { const K = kit(st, s), BILL = ['#1a2234', '#2e3a54', '#46546e', '#62708a', '#8490a6', '#a8b2c4'];
  at(x, 9, 50, -1.2, 1.2, () => part(x, tubeLoop([[2, -1.4], [-8, -11], [-10.6, -10], [-4, 0], [-10.6, 10], [-8, 11], [2, 1.4]]), K.D, { lw: 0.6 }));
  fin(x, K.D, [[28, 17], [30, -3], [34, 2], [40, 10], [50, 17]], 6);
  spike(x, BILL, 66, 35, 1.7, 92, 56);
  swim(x, K, { spine: [[10, 49, 1.6], [14, 39, 3.6], [22, 29, 6.2], [34, 23, 7.8], [46, 23, 7.6], [57, 28, 6.2], [65, 34, 4.6]], bellyC: WHT, belly: 0.95,
    mark: x => { stroke(x, K.B[0], 4, [[12, 40], [22, 24], [36, 17], [50, 18], [62, 26]], 0.6); for (let i = 0; i < 8; i++) { x.globalAlpha = 0.5; line(x, K.B[0], 1.2, 18 + i * 5.6, 14, 16 + i * 5.6, 44); } x.globalAlpha = 1; } });
  fin(x, K.D, [[52, 33], [48, 44], [44, 46], [46, 34]]); eyeDot(x, 61, 30.6, 1.5, '#1a2a5a'); stroke(x, CL, 0.6, [[66.6, 36.6], [61, 35]]);
  littleFish(x, 80, 36, -0.6, 0.9); littleFish(x, 90, 44, -0.2, 0.8); littleFish(x, 76, 56, 0.5, 0.9); littleFish(x, 96, 62, 0.3, 0.8); }

/** Narwhal: the tusking. Two whales risen through a gap in the pack ice, crossing their long spiral tusks like swords. */
function narw(x: Ctx, st: number, s: Spec) { const K = kit(st, s), ICE = ['#3a82b4', '#62a8d4', '#96cbea', '#c6e6f6', '#eaf8fe', '#ffffff'];
  const one = (S: TubePt[], tx: number, ty: number, far: boolean) => { const e = S[S.length - 1], R: Kit = far ? { ...K, B: K.D } : K, sd = far ? 5 : 3;
    for (let p = 0; p < 2; p++) line(x, p ? '#f4eedc' : CL, p ? 1.5 : 2.9, e[0], e[1] - 2, tx, ty); for (let i = 1; i < 9; i++) { const t = i / 9, px = e[0] + (tx - e[0]) * t, py = e[1] - 2 + (ty - e[1] + 2) * t; line(x, '#9a8a6c', 0.6, px - 0.7, py - 0.5, px + 0.7, py + 0.5); }
    swim(x, R, { spine: S, bellyC: WHT, belly: 0.9, mark: x => { specks(x, '#14181e', 0.85, sd, 70, 20, 10, 76, 70, 1); } });
    const d = S[S.length - 2], sg = e[0] > d[0] ? 1 : -1; eyeDot(x, e[0] - sg * 1, e[1] + 5.4, 1); stroke(x, CL, 0.6, [[e[0] + sg * 3.6, e[1] + 4], [e[0] + sg * 0.6, e[1] + 7.6]]); };
  one([[64, 66, 6.6], [60, 54, 8.2], [56, 43, 7.8], [52, 34, 6.6], [49, 27, 5.2]], 30, -8, true);
  one([[30, 66, 7.2], [35, 53, 8.8], [41, 41, 8.4], [47, 31, 7], [51, 24, 5.6]], 73, -10, false);
  surface(x, 53, 8, 86, [[24, 5, -2], [70, 5, 2]], 9);
  for (const P of [[[-2, 62], [0, 48], [8, 45], [18, 50], [20, 62]], [[74, 62], [76, 49], [86, 45], [96, 48], [98, 62]]] as Pt[][]) part(x, poly(P), ICE, { lw: 0.65, fn: x => { line(x, ICE[0], 0.9, P[2][0], P[2][1] + 4, P[2][0] - 2, 62); part(x, poly([P[1], P[2], P[3], [P[3][0] - 4, P[3][1] + 3], [P[1][0] + 4, P[1][1] + 3]]), ['#c4e0f0', '#e0f0f8', '#f2fafd', '#ffffff', '#ffffff', '#ffffff'], { line: false, flat: true }); } }); }

export const PLANS: Record<string, (x: Ctx, st: number, s: Spec) => void> = { blue, hump, sperm, orca, basilo3, megalodon: megal, wshark, hammer, sword, narw };
void [ramp, IV, tri, ell];
