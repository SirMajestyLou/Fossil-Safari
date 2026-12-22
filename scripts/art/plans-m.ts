// Body plans, part M: the sea animals, each in its own pose and place.
// One small rig for anything that swims (a tapering body tube with a pale belly that follows the body's curve) and a
// painter per animal that adds its own fins, flukes, head and props. All face right; the frame fits itself to the drawing.
import type { Ctx } from './lib';
import { rng } from './lib';
import { tube, poly, ell, tubeLoop, part, clipTo, stroke, line, dot, tri, ramp, type TubePt, type Pt, props, prop } from './geom';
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
const GOLD = ['#6a4a0c', '#a07414', '#d09c1e', '#ecc23a', '#f8dc70', '#fff0b0'];
props(['#22262a', '#3c4248', '#585e66', '#747a82', '#9298a0', '#b2b8be'], ['#3a82b4', '#62a8d4', '#96cbea', '#c6e6f6', '#eaf8fe', '#ffffff'], ['#a48a58', '#c4a870', '#dcc48c', '#ecd8a8', '#f6e8c4', '#fff6de']); void prop;
const littleFish = (x: Ctx, fx: number, fy: number, a: number, k = 1) => at(x, fx, fy, a, k, () => { part(x, tubeLoop([[-4, 0], [-6.4, -2], [-5.6, 0], [-6.4, 2]]), GOLD, { lw: 0.4 }); part(x, tubeLoop([[-4.4, 0], [0, -1.7], [3.6, 0], [0, 1.7]]), GOLD, { lw: 0.45 }); dot(x, CL, 2, -0.3, 0.45); });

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

/** Blue whale, version two: the sounding dive. The longest body on Earth arched over, flukes lifting high behind, flat U-shaped head and pleated throat leading down into the deep. */
function blue2(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  fluke(x, K.D, 5, 8, 0.95, 1.5);
  fin(x, K.D, [[62, 42], [56, 52], [46, 58], [42, 57], [50, 46]]);
  swim(x, K, { spine: [[6, 9, 2], [11, 17, 3.6], [20, 26, 6.2], [34, 32, 8.8], [50, 35, 10], [66, 35, 9.4], [80, 34, 7], [90, 33, 4.2]], cap: 0.75, belly: 0.75, bellyK: 0.56,
    mark: x => { specks(x, K.BL[5], 0.8, 6, 110, 4, 4, 92, 44, 0.8); specks(x, K.B[0], 0.55, 8, 50, 4, 4, 92, 44, 1.2); for (let i = 0; i < 7; i++) stroke(x, K.B[1], 0.8, [[46, 38 + i * 1.1], [66, 38.6 + i * 1.1], [90 - i * 1.4, 35.4 + i * 0.9]], 0.9); stroke(x, K.B[0], 3, [[10, 12], [24, 23], [44, 27], [70, 27], [90, 30]], 0.45); } });
  stroke(x, CL, 0.9, [[93, 34], [84, 37.4], [74, 38.6], [68, 37.6]]); eyeDot(x, 70, 35.4, 1.1); dot(x, CL, 82, 28, 1, 0.5); tri(x, K.D[1], 27, 26.4, 29.4, 22.4, 33, 26.6);
  for (const [bx, by, r] of [[98, 22, 1.5], [101, 15, 1.1], [97, 9, 0.9]] as const) { dot(x, CL, bx, by, r + 0.5); dot(x, '#dff2fc', bx, by, r); } }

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
function sperm(x: Ctx, st: number, s: Spec) { const K = kit(st, s), RED = ['#6a2416', '#9a3c22', '#c85a32', '#e27c4a', '#f0a070', '#fac8a0'];
  fluke(x, K.D, 4, 21, 0.75, 1.1);
  part(x, tube([[70, 50, 2.6], [80, 55, 4.6], [90, 58, 4.2], [97, 59, 2.4]], 1, 0.8), RED, { lw: 0.6 }); eyeDot(x, 79, 54, 1.5, '#f0e8c0');
  part(x, tubeLoop([[58, 41], [86, 43.6], [84, 49], [60, 45]]), GAPE, { line: false, flat: true });
  part(x, tube([[58, 44, 2.2], [70, 46.6, 1.9], [80, 48.6, 1.5], [86, 49.4, 1.1]], 1, 0.8), K.BL, { lw: 0.55 }); for (let i = 0; i < 8; i++) tri(x, '#fffdf4', 63 + i * 2.9, 45.2 + i * 0.5, 64.6 + i * 2.9, 45.5 + i * 0.5, 63.9 + i * 2.9, 42.6 + i * 0.5);
  swim(x, K, { spine: [[4, 22, 1.8], [10, 27, 3.6], [18, 31, 5.6], [30, 32, 8.6], [44, 32, 11.4], [58, 31, 12.8], [72, 31, 13], [84, 31, 12.4]], cap: 0.42, belly: 0.35,
    mark: x => { for (let i = 0; i < 7; i++) stroke(x, K.B[0], 0.9, [[14 + i * 2, 26 + i * 0.6], [28, 27 + i * 1.8], [46, 26 + i * 2.4]], 0.6); for (const [sx, sy, r] of [[70, 26, 2.2], [78, 34, 1.9], [64, 34, 1.6], [84, 24, 1.6], [74, 20, 1.3]] as const) { dot(x, WHT[3], sx, sy, r); dot(x, K.B[3], sx, sy, r * 0.55); } stroke(x, WHT[3], 0.8, [[60, 22], [72, 25], [86, 22]], 0.8); stroke(x, WHT[3], 0.8, [[62, 38], [74, 36]], 0.8); } });
  fin(x, K.D, [[50, 42], [46, 50], [41, 51], [44, 43]]); tri(x, K.D[1], 26, 24.6, 30, 20.6, 34, 23.4); eyeDot(x, 57, 37.6, 1.1); dot(x, CL, 88, 20.6, 1, 0.6);
  for (const P of [[[72, 52, 2.2], [75, 42, 2], [70, 32, 1.8], [74, 22, 1.5], [81, 16, 1.1]], [[82, 54, 2.2], [90, 46, 2], [88, 36, 1.7], [93, 28, 1.3]]] as TubePt[][]) { part(x, tube(P, 1, 0.8), RED, { lw: 0.55 }); for (const p of P) dot(x, '#f8dcc8', p[0], p[1], p[2] * 0.45); } }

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
  swim(x, K, { spine: [[7, 30, 2.4], [17, 31, 5.2], [30, 32, 9.4], [44, 33, 13], [58, 33, 13.4], [70, 32, 11], [80, 31, 7.4], [87, 31, 3.6]], cap: 0.9, bellyC: WHT, belly: 0.95, bellyK: 0.6,
    mark: x => { stroke(x, K.B[0], 5, [[8, 24], [30, 21], [56, 19], [84, 25]], 0.5); for (const P of [[[50, 26], [56, 30]], [[52, 24], [58, 28]], [[34, 28], [40, 26]], [[66, 24], [70, 28]]] as Pt[][]) stroke(x, '#d8dce0', 0.8, P, 0.9); specks(x, K.B[0], 0.6, 5, 30, 10, 22, 84, 34, 0.8); } });
  sharkJaws(x, K, 80, 35, 1.15); gills(x, CL, 58, 33, 9); eyeDot(x, 76, 27, 1.3, '#050505'); dot(x, CL, 84.6, 29, 0.5);
  littleFish(x, 98, 28, -0.3, 1); littleFish(x, 104, 38, 0.1, 0.9); littleFish(x, 97, 50, 0.4, 0.9); }

/** Whale shark: the gentle giant. Broad flat head with the wide mouth open to sieve the sea, white spots and bars in rows, a school of small fish riding its bow wave. */
function wshark(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  sharkTail(x, K.D, 6, 27, 0.2, 1.5);
  fin(x, K.D, [[60, 40], [50, 56], [43, 57], [48, 42]]); fin(x, K.D, [[36, 20], [40, 7], [44, 7], [50, 20]]); fin(x, K.D, [[20, 24], [22, 19], [25, 24]]); fin(x, K.D, [[28, 39], [25, 45], [22, 45], [24, 39]]);
  swim(x, K, { spine: [[6, 28, 2.2], [16, 29, 4.8], [30, 30, 8.8], [46, 31, 11.4], [62, 32, 12], [76, 33, 10.8], [87, 34, 9]], cap: 0.45, bellyC: WHT, belly: 0.95, bellyK: 0.64,
    mark: x => { for (let i = 0; i < 3; i++) stroke(x, K.B[0], 0.9, [[14, 26 + i * 3], [44, 24 + i * 4], [86, 28 + i * 3]], 0.7); for (let c = 0; c < 17; c++) { x.globalAlpha = 0.7; line(x, '#dfe9f2', 0.7, 12 + c * 4.6, 18, 11 + c * 4.6, 37); x.globalAlpha = 1; for (let r = 0; r < 4; r++) dot(x, '#ffffff', 14.3 + c * 4.6, 21.6 + r * 4.2 + (c % 2), 1); } } });
  part(x, ell(90.6, 35, 2.2, 6), GAPE, { lw: 0.5, flat: true }); gills(x, CL, 68, 33, 9); eyeDot(x, 84, 29.6, 1, '#050505');
  for (const [fx, fy, a] of [[100, 22, -0.2], [106, 32, 0], [100, 46, 0.2], [108, 44, 0.1]] as const) littleFish(x, fx, fy, a, 0.9); }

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
  one([[74, 66, 6.6], [71, 54, 8.2], [67, 43, 7.8], [62, 34, 6.6], [58, 27, 5.2]], 30, -8, true);
  one([[18, 66, 7.2], [22, 53, 8.8], [27, 41, 8.4], [33, 31, 7], [38, 24, 5.6]], 66, -10, false);
  surface(x, 53, 2, 92, [[12, 5, -2], [46, 4, 0], [82, 5, 2]], 9);
  for (const P of [[[-12, 62], [-10, 50], [-3, 47], [5, 51], [6, 62]], [[86, 62], [88, 50], [96, 47], [104, 50], [106, 62]]] as Pt[][]) part(x, poly(P), ICE, { lw: 0.65, fn: x => { line(x, ICE[0], 0.9, P[2][0], P[2][1] + 4, P[2][0] - 2, 62); part(x, poly([P[1], P[2], P[3], [P[3][0] - 4, P[3][1] + 3], [P[1][0] + 4, P[1][1] + 3]]), ['#c4e0f0', '#e0f0f8', '#f2fafd', '#ffffff', '#ffffff', '#ffffff'], { line: false, flat: true }); } }); }

// ---------------------------------------------------------------- sea reptiles

const paddle = (x: Ctx, R: string[], bx: number, by: number, a: number, len: number, w: number) => at(x, bx, by, a, 1, () => part(x, tubeLoop([[0, -w * 0.5], [len * 0.5, -w], [len, -w * 0.3], [len * 0.96, w * 0.4], [len * 0.5, w * 0.8], [0, w * 0.5]]), R, { lw: 0.6, fn: x => { for (let i = 1; i < 4; i++) line(x, R[0], 0.5, len * 0.2, 0, len * 0.9, (i - 2) * w * 0.4); } }));

/** Ichthyosaurus: the chase. Dolphin-shaped and fast, an eye the size of a dinner plate, needle jaws closing on a fleeing squid. */
function ichthy(x: Ctx, st: number, s: Spec) { const K = kit(st, s), SQ = ['#7a3a2a', '#a8563c', '#cc7652', '#e09a74', '#f0be9c', '#fadcc4'];
  x.save(); x.translate(44, 32); x.rotate(0.22); x.translate(-44, -32);
  at(x, 7, 33, 0, 1.2, () => part(x, tubeLoop([[2, -1.6], [-6, -11], [-9, -10], [-4, 0], [-9, 10], [-6, 11], [2, 1.6]]), K.D, { lw: 0.6 }));
  fin(x, K.D, [[36, 22], [38, 11], [42, 11], [47, 22]]); paddle(x, K.D, 24, 37, 1.1, 8, 3.4); paddle(x, K.D, 50, 38, 1.0, 12, 4.6);
  swim(x, K, { spine: [[7, 33, 1.8], [16, 32, 4], [28, 31, 7.2], [42, 30, 9.4], [56, 31, 8.6], [65, 32, 6]], bellyC: WHT, belly: 0.95,
    mark: x => { stroke(x, K.B[0], 5, [[8, 28], [28, 23], [46, 21], [64, 26]], 0.6); specks(x, K.B[0], 0.6, 4, 24, 12, 24, 64, 34, 0.9); } });
  dHead(x, K, 66, 32, 0.04, 0.62, { open: 0.55, sn: 1.6, deep: 0.56, teeth: 0.7, nose: false });
  dot(x, CL, 66.6, 30.4, 3); dot(x, '#f0e4b0', 66.6, 30.4, 2.3); dot(x, CL, 67, 30.4, 1.2); dot(x, '#ffffff', 67.6, 29.6, 0.5);
  at(x, 86, 36, 0.1, 1, () => { part(x, tube([[-4, 0, 1.4], [2, 0, 2.6], [7, 0, 1.6]], 1, 1), SQ, { lw: 0.5 }); for (let i = -1; i <= 1; i++) line(x, SQ[1], 0.8, -4, i * 0.8, -9, i * 2.6); dot(x, CL, -2, -0.4, 0.6); });
  x.restore(); }

/** Plesiosaurus: the strike. Round body flying on four long flippers, the snake neck whipped up and over to stab down at a fish. */
function plesio(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  paddle(x, K.D, 22, 44, 2.3, 16, 5); paddle(x, K.D, 42, 44, 1.9, 18, 5.4);
  swim(x, K, { spine: [[4, 38, 1.2], [12, 39, 3], [22, 40, 7.4], [34, 39, 10.6], [45, 36, 8.6], [53, 29, 4.8], [59, 20, 3.6], [67, 13, 3.2], [76, 13, 3], [82, 19, 2.8]], belly: 0.8,
    mark: x => { specks(x, K.A[0], 0.8, 6, 50, 4, 8, 84, 48, 1.2); stroke(x, K.B[0], 4, [[8, 34], [30, 29], [46, 28], [56, 18], [68, 9], [80, 12]], 0.5); } });
  paddle(x, K.B, 24, 46, 1.45, 17, 5.4); paddle(x, K.B, 44, 44, 0.95, 20, 6);
  dHead(x, K, 83, 21, 1.0, 0.44, { open: 0.7, deep: 0.8, teeth: 1.5, iris: '#f0e060', nose: false });
  littleFish(x, 88, 40, 0.9, 1.1); }

/** Liopleurodon: the ambush from below. A head a fifth of its length, rising at a slant with the jaws fully open and four great flippers driving. */
function lio(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  x.save(); x.translate(44, 36); x.rotate(-0.42); x.translate(-44, -36);
  paddle(x, K.D, 22, 38, 2.4, 14, 5); paddle(x, K.D, 46, 38, 2.0, 16, 5.4);
  swim(x, K, { spine: [[2, 34, 1.4], [10, 34, 3.8], [22, 34, 8], [36, 34, 11], [50, 33, 10.4], [61, 32, 8.4]], bellyC: WHT, belly: 0.9,
    mark: x => { stroke(x, K.B[0], 6, [[2, 30], [24, 24], [48, 22], [62, 25]], 0.6); specks(x, WHT[4], 0.8, 8, 30, 8, 30, 60, 42, 1); } });
  paddle(x, K.B, 24, 41, 1.3, 15, 5.4); paddle(x, K.B, 48, 40, 1.0, 18, 6);
  dHead(x, K, 63, 31, -0.06, 1.08, { open: 1.05, sn: 1.26, deep: 0.92, teeth: 1.25, iris: '#f4e060' });
  x.restore(); }

/** Mosasaurus: the sea lizard. A snaking body thick as a tree, banded, shark-like tail kicked down, jaws wide and a forked tongue tasting the water. */
function mosa(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  at(x, 4, 22, 1.0, 1.2, () => part(x, tubeLoop([[2, -1.6], [-4, -5], [-7, -4], [-3, 0], [-9, 10], [-6, 11], [2, 1.6]]), K.D, { lw: 0.6 }));
  paddle(x, K.D, 28, 46, 2.0, 9, 3.6); paddle(x, K.D, 54, 36, 2.0, 11, 4);
  swim(x, K, { spine: [[4, 23, 1.6], [9, 30, 2.8], [17, 38, 4.8], [27, 42, 6.8], [38, 38, 8], [48, 31, 8.4], [58, 30, 7.6], [66, 34, 6.4]], bellyC: WHT, belly: 0.85,
    mark: x => { for (let i = 0; i < 15; i++) { x.globalAlpha = 0.7; line(x, K.A[0], 2.4, 4 + i * 4.6, 14, 1 + i * 4.6, 50); } x.globalAlpha = 1; for (let i = 0; i < 12; i++) dot(x, K.B[0], 8 + i * 5, 27 + Math.sin(i * 0.7) * 7, 1); } });
  paddle(x, K.B, 30, 46, 1.2, 10, 4); paddle(x, K.B, 57, 36, 1.1, 12, 4.4);
  dHead(x, K, 68, 36, 0.36, 0.84, { open: 0.85, sn: 1.16, deep: 0.82, iris: '#f0d030', horn: () => { stroke(x, '#c84a5a', 0.9, [[16, 5], [24, 7], [28, 5]]); stroke(x, '#c84a5a', 0.9, [[24, 7], [27, 10]]); } }); }

/** Leatherback: the jellyfish hunter. Ridged, rubbery shell with white flecks, one enormous flipper mid-stroke, rising on a drifting jellyfish. */
function leather(x: Ctx, st: number, s: Spec) { const K = kit(st, s), JEL = ['#b86a8a', '#d08aa8', '#e4aac2', '#f0c6d8', '#f8dce8', '#fff0f6'];
  at(x, 90, 14, 0, 1, () => { for (let i = -2; i <= 2; i++) stroke(x, JEL[1], 0.9, [[i * 2, 2], [i * 2.6 + 1, 8], [i * 2 - 1, 14]]); part(x, tubeLoop([[-6, 2], [-5, -4], [0, -7], [5, -4], [6, 2], [0, 3.4]]), JEL, { lw: 0.5 }); });
  x.save(); x.translate(44, 36); x.rotate(-0.24); x.translate(-44, -36);
  fin(x, K.D, [[14, 40], [4, 46], [0, 52], [8, 50], [18, 44]]);
  swim(x, K, { spine: [[10, 40, 2.2], [20, 38, 7.4], [34, 35, 10.8], [48, 32, 10], [58, 30, 6.4]], cap: 0.9, cap0: 0.9, bellyC: ['#5a5560', '#807a86', '#a8a2ac', '#c8c2cc', '#e0dce4', '#f2f0f4'], belly: 0.8,
    mark: x => { for (let i = 0; i < 5; i++) stroke(x, '#dfe6ee', 1.1, [[12, 36 + i * 0.6], [34, 27 + i * 3.4], [58, 26 + i * 2.6]], 0.9); specks(x, '#ffffff', 0.9, 4, 46, 10, 24, 60, 46, 0.7); } });
  part(x, tube([[58, 31, 5.2], [66, 29, 4.8], [72, 28, 3.8]], 1, 0.6), K.B, { lw: 0.6, fn: x => { specks(x, '#ffffff', 0.9, 6, 12, 56, 24, 74, 34, 0.6); dot(x, '#e8a0a8', 62, 26.6, 1.4); } }); stroke(x, CL, 0.6, [[75.6, 29], [72, 30.4], [68, 30]]); tri(x, CL, 74.6, 29, 75.8, 29, 75, 31); eyeDot(x, 69, 27.4, 1.1);
  part(x, tubeLoop([[52, 37], [50, 52], [40, 66], [32, 70], [31, 66], [38, 54], [42, 40]]), K.B, { lw: 0.65, fn: x => specks(x, '#ffffff', 0.9, 2, 22, 30, 38, 54, 70, 0.6) });
  x.restore(); }

/** Archelon: the landing. A turtle the size of a small boat hauling up the beach on flippers as long as oars, hooked beak open, the surf running back behind it. */
function archel(x: Ctx, st: number, s: Spec) { const K = kit(st, s), SAND = ['#a48a58', '#c4a870', '#dcc48c', '#ecd8a8', '#f6e8c4', '#fff6de'];
  part(x, poly([[-4, 56], [98, 56], [98, 65], [-4, 65]]), SAND, { lw: 0.5, fn: x => specks(x, SAND[0], 0.7, 3, 40, -4, 57, 98, 65, 0.7) });
  surface(x, 53, -4, 20, [[2, 6, -2], [12, 4, 1]], 5);
  fin(x, K.D, [[20, 46], [10, 52], [2, 57], [6, 61], [16, 58], [26, 51]], 3);
  part(x, tubeLoop([[12, 50], [16, 34], [30, 23], [48, 22], [62, 30], [68, 46], [62, 54], [20, 55]]), K.B, { lw: 0.7, soft: 1.4, fn: x => { for (let i = 0; i < 8; i++) line(x, K.B[0], 1.1, 40, 26, 12 + i * 8, 56); x.globalAlpha = 0.85; stroke(x, K.B[0], 1.2, [[18, 44], [40, 38], [64, 42]]); stroke(x, K.BL[4], 1.6, [[20, 33], [32, 26], [48, 25], [60, 31]]); x.globalAlpha = 1; specks(x, K.BL[5], 0.7, 5, 30, 16, 26, 66, 52, 0.9); } });
  part(x, tube([[64, 43, 6.2], [73, 39, 6], [80, 38, 5]], 1, 0.6), K.B, { lw: 0.65, fn: x => specks(x, K.B[0], 0.7, 8, 14, 60, 32, 86, 46, 0.8) });
  part(x, tubeLoop([[80, 33.6], [86, 35], [88.6, 39], [87, 43], [84.6, 40.6], [80, 40]]), ['#2a2218', '#4a3c2a', '#6a5a40', '#8a7858', '#a89474', '#c4b090'], { lw: 0.55 }); part(x, tubeLoop([[78, 41.4], [84.6, 41.6], [85.6, 44.6], [79, 45]]), GAPE, { lw: 0.4, flat: true }); eyeDot(x, 77.6, 36.6, 1.3, '#e8b040');
  part(x, tubeLoop([[56, 46], [66, 50], [80, 55], [90, 57], [91, 60.6], [76, 61], [62, 58], [52, 52]]), K.B, { lw: 0.65, fn: x => { for (let i = 0; i < 5; i++) line(x, K.B[0], 0.7, 58, 50, 70 + i * 5, 60); } }); }

// ---------------------------------------------------------------- squid, ray and walrus

const arm = (x: Ctx, R: string[], P: TubePt[], hooks = false) => { part(x, tube(P, 1, 0.6), R, { lw: 0.55 }); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; for (let t = 0.25; t < 1; t += 0.5) { const px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t; if (hooks) tri(x, '#fffdf4', px - 0.6, py, px + 0.6, py, px + 0.4, py + 1.9); else dot(x, R[5], px, py, Math.max(0.45, (a[2] + b[2]) * 0.22)); } } };

/** Giant squid: the deep drifter. Hanging head-down in the dark, torpedo mantle above, eight arms trailing and the two long feeding tentacles reaching out wide. */
function gsquid(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  part(x, ell(38.6, -2, 6, 4.6, -0.5), K.D, { lw: 0.6 }); part(x, ell(53.4, -2, 6, 4.6, 0.5), K.D, { lw: 0.6 });
  arm(x, K.D, [[43, 36, 1.5], [30, 44, 1.2], [16, 40, 1], [8, 30, 0.9]]); part(x, ell(6.6, 27, 2.2, 4.4, 0.3), K.B, { lw: 0.5 });
  arm(x, K.D, [[49, 36, 1.5], [62, 46, 1.2], [76, 46, 1], [84, 38, 0.9]]); part(x, ell(85.4, 35, 2.2, 4.4, -0.3), K.B, { lw: 0.5 });
  for (const i of [-3.5, 3.5, -2.5, 2.5, -1.5, 1.5, -0.5, 0.5]) arm(x, Math.abs(i) > 2 ? K.D : K.B, [[46 + i * 1.5, 36, 2], [46 + i * 3.6, 46, 1.6], [46 + i * 4.6 + Math.sin(i * 2) * 2, 56, 1.2], [46 + i * 6.4, 64, 0.8], [46 + i * 6 + (i > 0 ? 3 : -3), 70, 0.5]]);
  swim(x, K, { spine: [[46, -9, 2], [46, -1, 6.2], [46, 11, 7.8], [46, 23, 6.8], [46, 30, 5.6]], cap: 0.8, cap0: 1, belly: 0, mark: x => { specks(x, K.A[0], 0.7, 7, 40, 38, -10, 54, 34, 0.9); stroke(x, K.BL[4], 1.6, [[43, -4], [42, 10], [43, 24]], 0.7); } });
  part(x, ell(46, 33.6, 5.6, 4), K.B, { lw: 0.6 }); dot(x, CL, 49.6, 33.6, 2.7); dot(x, '#f4ecc8', 49.6, 33.6, 2); dot(x, CL, 49.9, 33.6, 1); dot(x, '#ffffff', 50.4, 32.8, 0.4); }

/** Colossal squid: the grab. The heaviest squid alive, barrel body and broad tail fins, its hooked arms flung open like a net around an eye the size of a football. */
function csquid(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  part(x, ell(9, 20.6, 8.6, 6, 0.5), K.D, { lw: 0.65 }); part(x, ell(9, 39.4, 8.6, 6, -0.5), K.D, { lw: 0.65 });
  for (const i of [-3, 3, -2, 2]) arm(x, K.D, [[54, 30 + i * 1.6, 2.6], [64, 30 + i * 5, 2.2], [74, 30 + i * 8, 1.6], [82, 30 + i * 8.6, 1.1], [86, 30 + i * 7, 0.7]], true);
  swim(x, K, { spine: [[3, 30, 2.2], [11, 30, 7], [25, 30, 11.4], [39, 30, 10.8], [50, 30, 8.2]], cap: 0.8, cap0: 0.9, belly: 0.5,
    mark: x => { specks(x, K.A[0], 0.7, 5, 50, 2, 18, 54, 42, 1.1); stroke(x, K.BL[4], 1.8, [[10, 24], [26, 21], [42, 23]], 0.7); } });
  part(x, ell(53, 30, 5.6, 7.4), K.B, { lw: 0.65 });
  for (const i of [-1, 1, 0]) arm(x, K.B, [[57, 30 + i * 2, 2.8], [67, 30 + i * 4.4, 2.3], [77, 30 + i * 5, 1.7], [86, 30 + i * 3, 1.2], [92, 30 + i * 0.6, 0.8]], true);
  dot(x, CL, 53.6, 30, 4); dot(x, '#f4ecc8', 53.6, 30, 3.2); dot(x, CL, 54.2, 30, 1.7); dot(x, '#ffffff', 55, 28.8, 0.6); }

/** Giant manta ray: the fly-past. Banking towards you with seven-metre wings swept up, white belly and gill slits showing, horn-like fins curled round the open mouth. */
function manta(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  stroke(x, CL, 1.9, [[46, 46], [52, 58], [62, 68], [74, 74]]); stroke(x, K.B[2], 0.9, [[46, 46], [52, 58], [62, 68], [74, 74]]);
  part(x, tubeLoop([[46, 30], [30, 20], [12, 4], [1, 2], [8, 18], [24, 36], [39, 46], [46, 49], [53, 46], [68, 36], [84, 18], [91, 2], [80, 4], [62, 20]]), WHT, { lw: 0.7, soft: 1.2, fn: x => {
    x.globalAlpha = 0.95; for (const k of [-1, 1]) { part(x, tubeLoop([[46 + k * 45, 2], [46 + k * 34, 4], [46 + k * 22, 16], [46 + k * 30, 20], [46 + k * 38, 18]]), K.B, { line: false, flat: true }); stroke(x, K.B[2], 2.2, [[46 + k * 38, 18], [46 + k * 22, 36], [46 + k * 7, 46]]); } x.globalAlpha = 1;
    for (const k of [-1, 1]) { for (let i = 0; i < 5; i++) stroke(x, K.B[1], 0.9, [[46 + k * 4, 37 + i * 1.9], [46 + k * 10, 36 + i * 1.9]]); for (const [sx, sy, r] of [[16, 30, 1.5], [22, 34, 1.1], [12, 36, 1.2], [26, 26, 1]] as const) dot(x, K.B[1], 46 + k * sx, sy, r); } } });
  part(x, ell(46, 31.6, 9, 3.2), ['#050506', '#0a0a0e', '#101016', '#16161e', '#1e1e28', '#282834'], { lw: 0.55, flat: true });
  for (const k of [-1, 1]) { part(x, tube([[46 + k * 9, 29, 2.6], [46 + k * 11, 35, 2.2], [46 + k * 8.6, 40, 1.5]], 1, 0.8), K.B, { lw: 0.55 }); eyeDot(x, 46 + k * 13.6, 27.6, 1.1); } }

/** Walrus: the bull. Hauled up on a wet rock with its chest high, a tonne of wrinkled hide, whiskered muzzle and ivory tusks as long as your arm. */
function walrus(x: Ctx, st: number, s: Spec) { const K = kit(st, s), ROCK = ['#22262a', '#3c4248', '#585e66', '#747a82', '#9298a0', '#b2b8be'];
  part(x, tubeLoop([[-6, 66], [-4, 58], [10, 55], [40, 56], [70, 55], [80, 59], [82, 66]]), ROCK, { lw: 0.65, fn: x => { stroke(x, ROCK[0], 0.9, [[10, 58], [16, 66]]); stroke(x, ROCK[0], 0.9, [[60, 57], [56, 66]]); stroke(x, ROCK[5], 1, [[14, 56.6], [38, 57.4], [66, 56.6]], 0.8); } });
  fin(x, K.D, [[10, 48], [0, 50], [-6, 56], [4, 58], [14, 55]], 3);
  swim(x, K, { spine: [[8, 50, 5.4], [20, 48, 9.6], [34, 44, 12.6], [46, 36, 13.2], [54, 26, 11], [58, 18, 9]], cap: 1, cap0: 0.9, belly: 0.4,
    mark: x => { for (let i = 0; i < 6; i++) stroke(x, K.B[0], 1, [[44 + i * 2.4, 26 - i * 1.6], [52 + i * 1.4, 30 - i * 1.4], [62 + i * 0.6, 28 - i * 2]], 0.7); for (let i = 0; i < 4; i++) stroke(x, K.B[0], 1, [[22 + i * 6, 38 - i * 1.6], [20 + i * 6, 46], [24 + i * 6, 54]], 0.5); specks(x, K.BL[4], 0.6, 7, 26, 30, 18, 62, 44, 1.1); } });
  part(x, tubeLoop([[46, 44], [56, 52], [66, 55], [67, 58.6], [52, 58.6], [42, 52]]), K.B, { lw: 0.65, fn: x => { for (let i = 0; i < 4; i++) line(x, K.B[0], 0.7, 48, 48, 56 + i * 3.4, 58); } });
  for (const [bx, tx, ty] of [[66, 70, 39], [62.6, 65, 40]] as const) { line(x, CL, 3.6, bx, 22, tx, ty); line(x, '#f4eedc', 2.2, bx, 22, tx, ty); }
  part(x, ell(64, 19.6, 5.4, 4.4), K.BL, { lw: 0.6, fn: x => { for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) dot(x, K.B[0], 61 + i * 2.2, 17.6 + r * 1.7, 0.4); } }); for (let i = 0; i < 5; i++) line(x, '#f0e8d8', 0.5, 62 + i * 1.4, 22.6, 61.4 + i * 1.8, 26.4);
  dot(x, CL, 66.6, 15.4, 1.1, 0.7); eyeDot(x, 58.6, 13.4, 1, '#1a1410'); }

// ---------------------------------------------------------------- great white shark: nine designs to choose from (2026-12-22)
const SEAW = ['#0e2c4a', '#1c4c78', '#2c6ea0', '#4a94c4', '#86c0e0', '#c8e6f6'], FOAMW = ['#6aa2c4', '#8ec0dc', '#b4daee', '#d4ecf8', '#eaf6fc', '#ffffff'];
props(SEAW, FOAMW);
const SR = [2.2, 5, 8.6, 11.4, 11.6, 10, 7, 3];
const sp = (P: Pt[], R = SR): TubePt[] => P.map((p, i) => [p[0], p[1], R[i]] as TubePt);
const rot = (P: Pt[], a: number, cx = 48, cy = 34, dx = 0, dy = 0): Pt[] => P.map(([px, py]) => [cx + (px - cx) * Math.cos(a) - (py - cy) * Math.sin(a) + dx, cy + (px - cx) * Math.sin(a) + (py - cy) * Math.cos(a) + dy] as Pt);
const LEVEL: Pt[] = [[8, 33], [18, 33.4], [30, 34], [44, 34.4], [58, 34.6], [70, 35], [80, 36], [88.6, 37.4]];
type Jaw = 'shut' | 'grin' | 'open';
/** A side-on great white built along any spine (tail first): crescent tail, tall dorsal, sickle pectorals, white belly on the clockwise side, gills, black eye, and one of three mouths. */
function sharkRig(x: Ctx, K: Kit, S: TubePt[], jaw: Jaw = 'grin', pre?: () => void) { const n = S.length - 1;
  const F = (t: number) => { const u = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(u), f = u - i, a = S[i], b = S[i + 1]; return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, r: a[2] + (b[2] - a[2]) * f, a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
  const loc = (t: number, fn: (r: number) => void) => { const q = F(t); at(x, q.x, q.y, q.a, 1, () => fn(q.r)); };
  loc(0, () => part(x, tubeLoop([[3, -1.8], [-6, -14], [-10, -14.6], [-5, -1], [-8, 9], [-5.4, 9.6], [3, 1.8]]), K.D, { lw: 0.6 }));
  loc(0.36, r => fin(x, K.D, [[2, r * 0.7], [-1, r + 6], [-5, r + 6], [-3, r * 0.7]])); loc(0.2, r => fin(x, K.D, [[1, -r * 0.6], [2, -r - 4.6], [5, -r * 0.5]]));
  loc(0.66, r => fin(x, K.D, [[3, r * 0.6], [-2, r + 10], [-8, r + 13], [-5, r * 0.6]]));
  loc(0.5, r => fin(x, K.D, [[-7, -r * 0.8], [-1, -r - 18], [3, -r - 17.4], [4, -r - 9], [10, -r * 0.8]]));
  if (pre) pre();
  swim(x, K, { spine: S, cap: 0.9, bellyC: WHT, belly: 1, bellyK: 0.58, mark: x => { for (const t of [0.44, 0.52, 0.3, 0.62]) { const q = F(t); stroke(x, '#dfe5ea', 0.8, [[q.x - 2, q.y - q.r * 0.5], [q.x + 2.6, q.y - q.r * 0.26]], 0.9); } } });
  loc(0.68, r => fin(x, K.B, [[4, r * 0.5], [-1, r + 11], [-8, r + 16], [-6, r + 4], [-3, r * 0.5]]));
  loc(0.74, r => { for (let i = 0; i < 5; i++) stroke(x, CL, 0.8, [[i * 1.9, -r * 0.42], [i * 1.9 - 0.8, 0], [i * 1.9, r * 0.42]]); });
  loc(1, () => { dot(x, CL, -11, -3.6, 2.3); dot(x, '#ffffff', -10.2, -4.4, 0.7); dot(x, CL, -2, -0.6, 0.6);
    if (jaw === 'shut') stroke(x, CL, 1.2, [[-18, 6.4], [-10, 5.6], [-3.6, 3.4]]);
    else if (jaw === 'grin') { part(x, tubeLoop([[-19, 5], [-10, 4.4], [-3.4, 3], [-4, 5.6], [-11, 7.6], [-19, 7.8]]), GAPE, { lw: 0.5, flat: true }); for (let i = 0; i < 5; i++) tri(x, '#ffffff', -17.6 + i * 3.2, 4.9 - i * 0.3, -15 + i * 3.2, 4.7 - i * 0.3, -16.3 + i * 3.2, 7.4 - i * 0.3); }
    else { part(x, tubeLoop([[-20, 4], [-9, 3.4], [-2.6, 2.4], [-5, 7], [-11, 11], [-20, 10.4]]), GAPE, { lw: 0.6, flat: true });
      for (let i = 0; i < 5; i++) tri(x, '#ffffff', -19 + i * 3.5, 3.9 - i * 0.3, -15.6 + i * 3.5, 3.7 - i * 0.3, -17.3 + i * 3.5, 8 - i * 0.3); } }); }
const band = (x: Ctx, y: number, x0: number, x1: number, h = 5) => { const top: Pt[] = Array.from({ length: 12 }, (_, i) => [x0 + (x1 - x0) * i / 11, y + Math.sin(i * 1.9) * 1.2] as Pt); part(x, poly([...top, [x1, y + h], [x0, y + h]]), SEAW, { lw: 0.5 }); stroke(x, '#ffffff', 1.3, top); };
const spray = (x: Ctx, L: readonly (readonly [number, number, number, number])[], base: number) => { for (const [bx, w, h, lean] of L) part(x, tubeLoop([[bx - w, base], [bx - w * 0.5 + lean * 0.4, base - h * 0.6], [bx + lean, base - h], [bx + w * 0.5 + lean * 0.5, base - h * 0.5], [bx + w, base]]), FOAMW, { lw: 0.45 }); };
type P9 = (x: Ctx, st: number, s: Spec) => void;
/** 1. The patrol: level and side-on, jaws just parted on a row of teeth. */
const sh1: P9 = (x, st, s) => sharkRig(x, kit(st, s), sp(LEVEL), 'grin');
/** 2. The lunge: driving upward at a slant with the jaws thrown open after two fleeing fish. */
const sh2: P9 = (x, st, s) => { sharkRig(x, kit(st, s), sp(rot(LEVEL, -0.62)), 'open'); littleFish(x, 88, 2, -0.7, 1.1); littleFish(x, 96, 14, -0.5, 1); };
/** 3. The dive: nose down into the deep, mouth shut, all weight and intent. */
const sh3: P9 = (x, st, s) => sharkRig(x, kit(st, s), sp(rot(LEVEL, 0.66)), 'shut');
/** 4. The wheel: body bent in a tight S as it turns on something behind it. */
const sh4: P9 = (x, st, s) => sharkRig(x, kit(st, s), sp([[10, 50], [15, 39], [25, 30], [39, 28], [52, 34], [64, 41], [76, 40], [85, 33]]), 'grin');
/** 5. Head-on: coming straight at you, pectoral fins spread like wings, the full grin of teeth under the snout. */
const sh5: P9 = (x, st, s) => { const K = kit(st, s);
  fin(x, K.D, [[39, 20], [46, -2], [50, 0], [53, 20]]);
  for (const k of [-1, 1]) fin(x, K.D, [[46 + k * 13, 37], [46 + k * 38, 49], [46 + k * 43, 56], [46 + k * 32, 54], [46 + k * 13, 46]]);
  part(x, ell(46, 34, 18, 16.6), K.B, { lw: 0.75, soft: 1.5, fn: x => { part(x, ell(46, 44, 16, 10), WHT, { line: false, flat: true }); x.globalAlpha = 0.5; stroke(x, K.B[0], 4, [[30, 24], [46, 19], [62, 24]]); x.globalAlpha = 1; for (const k of [-1, 1]) for (let i = 0; i < 3; i++) stroke(x, CL, 0.8, [[46 + k * (14 + i * 1.4), 37 + i], [46 + k * (15.6 + i * 1.2), 43 + i * 0.6]]); } });
  part(x, ell(46, 31, 8.6, 6.4), K.B, { lw: 0.5, soft: 1.2 }); for (const k of [-1, 1]) { dot(x, CL, 46 + k * 2.4, 31.6, 0.7); dot(x, CL, 46 + k * 13, 30, 2.3); dot(x, '#ffffff', 46 + k * 13 + 0.7, 29.2, 0.7); }
  part(x, tubeLoop([[33, 40], [46, 38.4], [59, 40], [56, 45], [46, 46.6], [36, 45]]), GAPE, { lw: 0.6, flat: true });
  for (let i = 0; i < 6; i++) { const tx = 36.8 + i * 3.7, ty = 39.4 - Math.sin(i / 5 * 3.14) * 1; tri(x, '#ffffff', tx - 1.8, ty, tx + 1.8, ty, tx, ty + 4.2); } };
/** 6. The fin: cruising just under the surface, dorsal fin and tail tip cutting the water. */
const sh6: P9 = (x, st, s) => { sharkRig(x, kit(st, s), sp(LEVEL.map(p => [p[0], p[1] + 4] as Pt)), 'shut'); band(x, 21.6, 2, 93, 4); spray(x, [[50, 3, 7, -3], [57, 3, 5, 2]], 23); };
/** 7. The leap: the whole shark clear of the sea in an arc, nose coming down, the splash it left still standing behind it. */
const sh7: P9 = (x, st, s) => { sharkRig(x, kit(st, s), sp([[9, 41], [16, 31], [28, 23], [42, 19], [56, 20], [68, 25], [78, 33], [85, 43]]), 'grin'); band(x, 56, -2, 94, 7); spray(x, [[6, 5, 17, -4], [15, 5, 11, 1], [-2, 4, 9, -5], [24, 4, 7, 3], [80, 4, 6, 3], [88, 4, 8, 5]], 58); };
/** 8. The catch: back arched, a tuna crosswise in the open jaws. */
const sh8: P9 = (x, st, s) => { const K = kit(st, s), S = sp([[8, 46], [17, 38], [29, 31], [43, 28], [57, 30], [69, 35], [78, 42], [84, 50]]);
  sharkRig(x, K, S, 'open'); at(x, 78, 57, 1.25, 2.3, () => littleFish(x, 0, 0, 0, 1)); at(x, 84, 50, 0.93, 1, () => { for (let i = 0; i < 5; i++) tri(x, '#ffffff', -18.6 + i * 3.4, 3.9 - i * 0.3, -15.8 + i * 3.4, 3.7 - i * 0.3, -17.2 + i * 3.4, 7.6 - i * 0.3); }); };
/** 9. From above: the shadow over the reef, seen from the surface, pectoral fins out to both sides and the body swinging through a bend. */
const sh9: P9 = (x, st, s) => { const K = kit(st, s), S = sp([[12, 58], [19, 49], [29, 43], [41, 39], [53, 32], [64, 25], [74, 19], [83, 13]], [1.4, 3.4, 6.4, 8.8, 9.2, 8.2, 6.2, 2.8]), n = S.length - 1;
  const F = (t: number) => { const u = Math.min(n - 1e-6, t * n), i = Math.floor(u), f = u - i, a = S[i], b = S[i + 1]; return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, r: a[2] + (b[2] - a[2]) * f, a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
  const loc = (t: number, fn: (r: number) => void) => { const q = F(t); at(x, q.x, q.y, q.a, 1, () => fn(q.r)); };
  part(x, tube([[12, 58, 1.5], [7, 63, 1.2], [5, 70, 0.7]], 1, 1), K.D, { lw: 0.55 });
  for (const k of [-1, 1]) { loc(0.66, r => fin(x, K.D, [[4, k * r * 0.6], [-2, k * (r + 13)], [-9, k * (r + 15)], [-7, k * r * 0.6]])); loc(0.34, r => fin(x, K.D, [[2, k * r * 0.6], [-2, k * (r + 5)], [-5, k * (r + 5)], [-4, k * r * 0.6]])); }
  part(x, tube(S, 0.9, 0.4), K.B, { lw: 0.7, soft: 1.5, fn: x => { x.globalAlpha = 0.55; stroke(x, K.B[5], 2.2, S.slice(1, 7).map(p => [p[0] - 1.6, p[1] - 1.6] as Pt)); x.globalAlpha = 1; } });
  loc(0.5, () => part(x, ell(0, 0, 6.4, 1.5), K.D, { lw: 0.5 })); loc(0.2, () => part(x, ell(0, 0, 2.4, 0.9), K.D, { lw: 0.4 }));
  loc(0.74, r => { for (const k of [-1, 1]) for (let i = 0; i < 4; i++) line(x, CL, 0.8, i * 1.9, k * r * 0.5, i * 1.9 - 0.6, k * r * 0.95); });
  loc(0.92, r => { for (const k of [-1, 1]) { dot(x, CL, 0, k * r * 0.86, 1.5); dot(x, '#ffffff', 0.5, k * r * 0.86 - 0.4, 0.45); } }); };
export const SHARK9: P9[] = [sh1, sh2, sh3, sh4, sh5, sh6, sh7, sh8, sh9];

export const PLANS: Record<string, (x: Ctx, st: number, s: Spec) => void> = { blue: blue2, hump, sperm, orca, basilo3, megalodon: megal, wshark, hammer, sword, narw, ichthy, plesio, lio, mosa, leather, archel, gsquid, csquid, manta, walrus };
void [ramp, IV, tri, ell, blue];
