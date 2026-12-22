// Body plans, part O: the other big mammals, each in its own pose.
// They share the four-legged rig from part J; every head, horn, antler, trunk and tusk here is drawn for its own animal.
// All face right; ground is y = 60.
import type { Ctx } from './lib';
import { rng } from './lib';
import { tube, poly, ell, tubeLoop, part, stroke, line, dot, tri, ramp, type TubePt, type Pt, props, prop } from './geom';
import { kit, pattern, type Spec, type Kit } from './plans-a';
import { quad, H, Fo, claws } from './plans-j';
import { surface, bearHead } from './plans-k';

const CL = '#0c0806', GAPE = ['#140406', '#1c0608', '#24080a', '#2c0a0c', '#340c10', '#3c1014'];
const IV = ['#5a4a34', '#9a8a6c', '#cdbf9e', '#e6dcc2', '#f4eedc', '#fffcf2'], HORN = ['#120e0a', '#221a12', '#34281c', '#4a3a28', '#645038', '#806a4c'], HOOF = ['#0a0806', '#16120e', '#241e18', '#342c24', '#463c32', '#5a4e42'];
const SNOW = ['#9cc4dc', '#c4e0f0', '#e0f0f8', '#f2fafd', '#ffffff', '#ffffff'], DUST = ['#8a7450', '#a89068', '#c4ac84', '#d8c4a0', '#e8dabc', '#f6eeda'], SAND = ['#a48a58', '#c4a870', '#dcc48c', '#ecd8a8', '#f6e8c4', '#fff6de'], LEAF = ['#16361a', '#225226', '#327034', '#488e46', '#66ac60', '#8cc884'], BARK = ['#1c140c', '#30231a', '#463426', '#5e4834', '#785e46', '#927858'];
props(SNOW, DUST, SAND, LEAF, BARK); void prop;
const at = (x: Ctx, hx: number, hy: number, a: number, k: number, fn: () => void) => { x.save(); x.translate(hx, hy); x.rotate(a); x.scale(k, k); fn(); x.restore(); };
const hoofs = (x: Ctx, L: readonly number[]) => { for (const fx of L) part(x, poly([[fx - 2.4, 60], [fx - 1.8, 56.4], [fx + 2.8, 56.4], [fx + 3.4, 60]]), HOOF, { lw: 0.5 }); };
const dust = (x: Ctx, L: readonly (readonly [number, number, number])[], R = DUST) => { for (const [dx, dy, r] of L) part(x, ell(dx, dy, r, r * 0.8), R, { lw: 0.4 }); };
const shag = (x: Ctx, c: string, seed: number, x0: number, y0: number, x1: number, y1: number, n: number, len: number, a = 0.8) => { const r = rng(seed); for (let i = 0; i < n; i++) { const px = x0 + r() * (x1 - x0), py = y0 + r() * (y1 - y0); x.globalAlpha = a; line(x, c, 0.6, px, py, px - len * 0.25, py + len); } x.globalAlpha = 1; };
const spike = (x: Ctx, R: string[], bx: number, by: number, w: number, tx: number, ty: number, bend = 0) => { const dx = tx - bx, dy = ty - by, n = Math.hypot(dx, dy) || 1, px = -dy / n, py = dx / n, mx = bx + dx * 0.55 + px * bend, my = by + dy * 0.55 + py * bend; part(x, tubeLoop([[bx - px * w, by - py * w], [mx - px * w * 0.6, my - py * w * 0.6], [tx, ty], [mx + px * w * 0.6, my + py * w * 0.6], [bx + px * w, by + py * w]]), R, { lw: 0.55 }); };
const P4 = (hx: number, hy: number, fx: number, w: number) => ({ p: [[hx, hy, w * 1.3], [(hx + fx) / 2 - 0.6, (hy + 57) / 2, w * 1.04], [fx, 57, w]] as TubePt[] });
const ground = (x: Ctx, R: string[], x0: number, x1: number, top: number, bumps: readonly (readonly [number, number])[] = []) => part(x, tubeLoop([[x0, 65], [x0 + 2, top + 1], ...bumps.map(b => [b[0], b[1]] as Pt), [x1 - 2, top + 1], [x1, 65]]), R, { lw: 0.55 });

type UHeadO = { sn?: number; deep?: number; open?: number; iris?: string; muzzle?: string[]; under?: () => void; over?: () => void; ear?: number };
/** the head of a hoofed animal: long face, dark muzzle, leaf ear, soft dark eye */
const uHead = (x: Ctx, K: Kit, hx: number, hy: number, a: number, k: number, o: UHeadO = {}) => at(x, hx, hy, a, k, () => { const sn = o.sn ?? 1, dp = o.deep ?? 1, op = o.open ?? 0, X = (v: number) => (v > 4 ? 4 + (v - 4) * sn : v), S = (P: Pt[]) => P.map(p => [X(p[0]), p[1] * dp] as Pt), e = o.ear ?? 1;
  o.under?.(); if (e) part(x, tubeLoop([[0, -4], [-1, -4 - 6 * e], [2.6, -4 - 6.4 * e], [3.6, -4.6]]), K.D, { lw: 0.45 });
  if (op > 0.1) { part(x, tubeLoop(S([[4, 2.6], [18, 2], [17, 3 + op * 5], [5, 4.4 + op]])), GAPE, { line: false, flat: true }); x.save(); x.translate(0, 3.6 * dp); x.rotate(op * 0.4); x.translate(0, -3.6 * dp); part(x, tubeLoop(S([[-1, 3.4], [8, 3.4], [17.6, 2.6], [18, 4], [10, 5.6], [1, 6]])), K.B, { lw: 0.5 }); x.restore(); }
  part(x, tubeLoop(S([[-4, -4.4], [2, -5.8], [8, -4.8], [14, -3], [18.4, -1.6], [19.6, 1], [18.4, 3.4], [12, 3.8], [5, 4.8], [-2, 5.2], [-5, 0.6]])), K.B, { lw: 0.6, fn: x => pattern(x, K, 'fur', -8, -10, 40, 20, 9) });
  part(x, tubeLoop(S([[15, -2.6], [18.4, -1.6], [19.6, 1], [18.4, 3.4], [14.6, 3.5]])), o.muzzle ?? HOOF, { lw: 0.45 }); dot(x, CL, X(18), -0.2 * dp, 0.6, 0.45); if (op <= 0.1) stroke(x, CL, 0.55, S([[18.4, 2.6], [12, 3.2], [7, 3.6]]));
  if (e) part(x, tubeLoop([[-3, -3.6], [-6.4 * e, -4 - 5.6 * e], [-2.6, -4.4 - 6.4 * e], [0.6, -5]]), K.B, { lw: 0.5, fn: x => line(x, K.BL[3], 0.7, -2, -5, -3.4 * e, -4 - 4.6 * e) });
  o.over?.(); dot(x, CL, 4.6, -1.6 * dp, 1.5, 1.4); dot(x, o.iris ?? '#3a2412', 4.6, -1.6 * dp, 0.95); dot(x, '#ffffff', 5, -2 * dp, 0.4); });

/** a palmate antler: beam, a broad palm and a row of tines; drawn up and back from its base */
const antler = (x: Ctx, R: string[], bx: number, by: number, a: number, k: number, tines = 5, palm = 0) => at(x, bx, by, a, k, () => {
  spike(x, R, -1, -2, 1.5, 9, -8, 1.6);
  for (let i = 0; i < tines; i++) { const t = i / (tines - 1), tx = -9 - t * 25, ty = -9 - Math.sin(0.4 + t * 2.4) * 4; spike(x, R, tx, ty, 2.5, tx - 2 - t * 5, ty - 13 + t * 2, 0.8); }
  part(x, tube([[0, 0, 2.1], [-5, -7, 2.2], [-14, -11, 2.6 + palm], [-25, -12, 2.6 + palm], [-35, -9, 1.8]], 1, 1), R, { lw: 0.65, fn: x => stroke(x, R[0], 0.9, [[-6, -8], [-16, -11.6], [-32, -10]], 0.8) }); });

type RhinoO = { h1: [number, number]; h2: [number, number]; bend?: number; wool?: boolean; hr?: string[] };
const rhinoHead = (x: Ctx, K: Kit, hx: number, hy: number, a: number, k: number, o: RhinoO) => at(x, hx, hy, a, k, () => {
  part(x, tubeLoop([[-1, -5], [-3.6, -11], [0.6, -11.6], [2.6, -6]]), K.D, { lw: 0.45 });
  part(x, tubeLoop([[-5, -5], [3, -6.6], [10, -5], [16, -3], [20, -1], [21, 3], [19, 5.8], [10, 6], [0, 6.8], [-6, 2]]), K.B, { lw: 0.65, fn: x => { pattern(x, K, o.wool ? 'fur' : 'hide', -8, -10, 40, 20, 9); stroke(x, K.B[0], 0.8, [[2, -5], [4, 0], [2, 5]], 0.7); stroke(x, K.B[0], 0.8, [[13, -3], [14, 2], [12, 5.6]], 0.6); } });
  spike(x, o.hr ?? IV, 17.6, -2.4, 2.9, o.h1[0], o.h1[1], o.bend ?? 2); spike(x, o.hr ?? IV, 10.6, -4.8, 2.1, o.h2[0], o.h2[1], 1);
  part(x, tubeLoop([[-3.4, -4.6], [-6, -11.6], [-2, -12.4], [0.6, -5.6]]), K.B, { lw: 0.5 }); stroke(x, CL, 0.6, [[20.6, 3.4], [14, 4.4], [9, 4.6]]); dot(x, CL, 19.6, 0.6, 0.6, 0.45);
  dot(x, CL, 6.4, -1.4, 1.2, 1.1); dot(x, '#3a2412', 6.4, -1.4, 0.7); dot(x, '#ffffff', 6.7, -1.7, 0.3); stroke(x, K.B[0], 0.8, [[4.4, -3], [6.6, -3.2], [8.4, -2.4]]); });

// ---------------------------------------------------------------- pigs, weasels, camels, kangaroos

/** Wild boar: the charge. Head down, tusks up, a ridge of bristles standing along its back, dirt flying off its heels. */
function boar(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  quad(x, K, { spine: [[20, 37, 8.8], [30, 34, 10.8], [42, 32, 11.6], [53, 33, 11.2], [61, 36, 9.2], [67, 40, 7.2]], pawR: 2.4, belly: 0.3,
    pre: () => { for (let i = 0; i < 16; i++) spike(x, K.D, 24 + i * 2.6, 26 - Math.sin(i / 15 * 3.14) * 3, 1.5, 22 + i * 2.6, 17.6 - Math.sin(i / 15 * 3.14) * 4.6); },
    mark: x => { stroke(x, K.B[0], 5, [[22, 30], [42, 22], [62, 28]], 0.55); shag(x, K.B[0], 4, 16, 22, 70, 46, 120, 4); shag(x, K.BL[4], 6, 30, 34, 64, 46, 40, 3); },
    tail: [[12, 34, 1.3], [9, 30, 1], [7, 26, 1.7]], tailCap: 1,
    fh: { p: [[28, 42, 5.4], [25, 50, 3.2], [27.6, 56, 2.3]], paw: [28.6, 58.6, 0] }, ff: { p: [[60, 43, 5], [67, 50, 3], [73, 54, 2.2]], paw: [75, 55.6, 0.2] }, nh: H(23, 43, 20, 3.5), nf: Fo(55, 44, 58, 3.4) },
    () => { hoofs(x, [20.6, 58.6]); at(x, 69, 42, 0.32, 1.02, () => { part(x, tubeLoop([[-1, -6], [-3.6, -13], [1, -12.6], [3, -6.6]]), K.D, { lw: 0.45 });
      part(x, tubeLoop([[-5, -6], [2, -7.4], [9, -5], [15, -2.4], [19.6, -1], [20.6, 2.8], [17, 4.6], [9, 5.2], [0, 6.2], [-6, 2]]), K.B, { lw: 0.65, fn: x => { pattern(x, K, 'fur', -8, -10, 40, 20, 9); shag(x, K.B[0], 3, -6, -8, 14, 4, 30, 3); } });
      part(x, ell(20.4, 0.9, 1.7, 2.7), ['#5a3a34', '#7a5248', '#9a6c60', '#b8887a', '#d0a496', '#e4c0b4'], { lw: 0.5 }); dot(x, CL, 20.6, 0.2, 0.45); dot(x, CL, 20.6, 1.8, 0.45);
      spike(x, IV, 13.4, 4, 1.4, 16, -3.6, -1.6); spike(x, IV, 10, 4.4, 1.2, 11.6, -1.6, -1.2);
      part(x, tubeLoop([[-3.6, -5.6], [-7, -13], [-2.4, -13.6], [0.6, -6.6]]), K.B, { lw: 0.5 }); dot(x, CL, 5.6, -2.6, 1.2); dot(x, '#b8321c', 5.6, -2.6, 0.7); stroke(x, CL, 1, [[3.4, -4.4], [6, -4.6], [8, -3.4]]); }); }); }

/** Wild boar, second design: the stand-off. Four hooves planted, the great shoulder hump bristling, wedge head lowered and tusks up, on a forest floor of leaves. Piglets wear their pale stripes. */
function boar2(x: Ctx, st: number, s: Spec) { const K = kit(st, s), SN = ['#5a3a34', '#7a5248', '#9a6c60', '#b8887a', '#d0a496', '#e4c0b4'], LF = ['#5a3212', '#7a4a1c', '#9a6426', '#b88034', '#d09c4c', '#e4b86c'];
  ground(x, ['#2a1c10', '#463020', '#624630', '#7e5e42', '#987856', '#b2926c'], 4, 90, 58); for (const [lx, a] of [[10, 0.3], [34, -0.2], [62, 0.2], [80, -0.3]] as const) at(x, lx, 60, a, 1, () => part(x, tubeLoop([[-4, 0], [0, -2], [4, 0], [0, 2]]), LF, { lw: 0.45 }));
  const leg = (P: TubePt[], R: string[], hx: number) => { part(x, tube(P, 0.5, 0.5), R, { lw: 0.6 }); part(x, poly([[hx - 2.6, 59.6], [hx - 2, 55.6], [hx + 2.8, 55.6], [hx + 3.4, 59.6]]), HOOF, { lw: 0.5 }); };
  leg([[25, 44, 5], [27, 51, 3], [26, 57, 2.4]], K.D, 26); leg([[53, 44, 5], [56, 51, 3], [57, 57, 2.4]], K.D, 57.4);
  part(x, tube([[13.6, 33, 1.6], [10.6, 38, 1.3], [10, 44, 1.1]], 1, 1), K.B, { lw: 0.5 }); part(x, ell(10, 46, 1.7, 2.6), K.D, { lw: 0.45 });
  for (let i = 0; i < 13; i++) { const t = i / 12, bx = 22 + t * 34, by = 27 - Math.sin(t * 2.6 + 0.3) * 7; spike(x, K.D, bx, by + 2, 1.7, bx - 2.6, by - 5 - Math.sin(t * 3.14) * 3); }
  part(x, tubeLoop([[13, 40], [15, 32], [22, 27], [34, 22], [46, 18.6], [56, 21], [60, 30], [59, 42], [52, 49], [38, 51], [24, 49], [15, 46]]), K.B, { lw: 0.8, soft: 1.6, fn: x => { pattern(x, K, 'fur', 8, 14, 60, 42, 5); shag(x, K.B[0], 4, 34, 20, 60, 40, 70, 5); shag(x, K.BL[4], 6, 20, 40, 54, 50, 36, 3);
    x.globalAlpha = 0.8; stroke(x, K.B[5], 2.2, [[20, 32], [32, 27], [44, 23]]); x.globalAlpha = 0.6; stroke(x, K.B[0], 1.6, [[44, 24], [41, 36], [45, 48]]); x.globalAlpha = 1;
    if (st === 0) for (let i = 0; i < 3; i++) stroke(x, '#f4e2b4', 2.2, [[16, 31 + i * 6], [34, 27 + i * 6.4], [56, 27 + i * 6.6]], 0.95); } });
  leg([[21, 43, 5.8], [16.6, 50, 3.4], [19, 54, 2.7], [19, 57.4, 2.6]], K.B, 19.4); leg([[48, 45, 5.6], [48, 52, 3.3], [47.4, 57.4, 2.6]], K.B, 47.8);
  part(x, tubeLoop([[52, 21], [49.6, 11], [55.6, 14], [58, 22]]), K.D, { lw: 0.55 });
  part(x, tubeLoop([[52, 23], [61, 23], [70, 29], [78, 37], [82.6, 41], [83.6, 46.4], [79, 49.6], [70, 49], [60, 48], [53, 42]]), K.B, { lw: 0.8, soft: 1.3, fn: x => { shag(x, K.B[0], 3, 52, 24, 70, 44, 30, 3); x.globalAlpha = 0.85; stroke(x, K.BL[4], 2, [[62, 44], [70, 46], [78, 46.6]]); stroke(x, K.B[5], 1.4, [[62, 26], [70, 31], [77, 38]]); x.globalAlpha = 1; } });
  part(x, ell(83, 44, 2.2, 3.4, 0.1), SN, { lw: 0.6 }); dot(x, CL, 83.6, 43, 0.6); dot(x, CL, 83.6, 45.4, 0.6); stroke(x, CL, 1, [[80, 49], [72, 48.4], [66, 46]]);
  if (st > 0) { spike(x, IV, 74, 48.6, 1.8, 77.6, 38.6, -2); spike(x, IV, 69.6, 48, 1.3, 71, 43, -1.2); }
  part(x, tubeLoop([[55, 22], [56, 10.6], [61.6, 15], [61, 24]]), K.B, { lw: 0.6, fn: x => stroke(x, SN[2], 1.3, [[57.6, 20], [58.4, 14.6]]) });
  x.fillStyle = CL; x.fillRect(65, 32.4, 3.2, 3); x.fillStyle = '#e8a02a'; x.fillRect(66.5, 32.4, 1.7, 1.6); stroke(x, CL, 1.2, [[63.6, 31], [67, 30.4], [70, 32.4]]); }

/** Wolverine: the stand. Small, broad and furious on a snowy rock, back arched, teeth bared, the pale band down its flank bright against dark fur. */
function wolverine(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  ground(x, SNOW, 4, 82, 54, [[20, 52], [44, 55], [66, 52]]);
  quad(x, K, { spine: [[18, 39, 6.6], [28, 34, 8.6], [40, 31, 9.4], [50, 33, 8.8], [57, 37, 7], [62, 41, 5.8]], pawR: 3.8, belly: 0.2,
    mark: x => { stroke(x, '#e0c080', 3.6, [[58, 34], [44, 38], [28, 38], [16, 36]], 0.95); shag(x, K.B[0], 4, 10, 22, 66, 46, 110, 4); },
    tailMark: x => { shag(x, K.B[0], 6, -8, 28, 20, 48, 50, 4); },
    tail: [[13, 39, 4], [5, 37, 5.2], [-3, 40, 4.2], [-7, 44, 2.6]], tailCap: 1,
    fh: H(27, 42, 30, 3), ff: Fo(57, 43, 62, 3), nh: H(23, 43, 20, 3.6), nf: Fo(52, 44, 54, 3.6) },
    () => { for (const px of [18, 28, 52, 60]) for (let i = 0; i < 4; i++) tri(x, '#f4eedc', px + i * 1.6, 55.4, px + i * 1.6 + 1, 55.6, px + i * 1.6 + 2.2, 57.6); bearHead(x, K, 64, 42, 0.3, 0.8, { open: 0.75, sn: 0.8, iris: '#e0a030' }); }); }

/** Camel: the dune crossing. Striding along a crest of sand on long legs, hump tall, head carried high and haughty. */
function camel(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  part(x, tubeLoop([[-4, 65], [-2, 60], [20, 55], [52, 56], [80, 53], [96, 57], [98, 65]]), SAND, { lw: 0.55, fn: x => { for (let i = 0; i < 6; i++) stroke(x, SAND[0], 0.7, [[2 + i * 15, 60], [8 + i * 15, 58.6], [14 + i * 15, 60]], 0.9); } });
  quad(x, K, { spine: [[22, 30, 8], [32, 28, 10], [44, 27, 10.6], [54, 28, 9.6], [61, 24, 6.6], [66, 16, 5], [69, 8, 4.4]], pawR: 3, belly: 0.4,
    pre: () => part(x, tubeLoop([[30, 24], [34, 10], [42, 4], [50, 9], [54, 23]]), K.B, { lw: 0.65, fn: x => { pattern(x, K, 'fur', 20, 0, 40, 30, 3); shag(x, K.B[0], 3, 30, 4, 54, 22, 40, 3.6); } }),
    mark: x => { shag(x, K.B[0], 5, 18, 16, 60, 40, 60, 3.6); stroke(x, K.B[0], 1.1, [[48, 20], [45, 28], [48, 36]], 0.6); shag(x, K.B[0], 8, 58, 14, 68, 30, 26, 4); },
    tail: [[14, 30, 1.6], [11, 36, 1.2], [10, 42, 1.8]], tailCap: 1,
    fh: H(28, 35, 31, 2.5), ff: Fo(57, 35, 63, 2.5), nh: H(24, 36, 19, 2.9), nf: Fo(53, 36, 53, 2.9) },
    () => uHead(x, K, 70, 5, 0.16, 0.74, { sn: 0.92, ear: 0.6, muzzle: K.D, over: () => { stroke(x, CL, 0.6, [[19.4, 1], [17, 2.2]]); stroke(x, K.B[0], 1, [[2.6, -3.6], [5.4, -4], [7.6, -3]]); } })); }

/** Red kangaroo: the bound. Mid-leap at full stretch, great hind feet trailing, thick tail out behind as a balance, small arms tucked. */
function roo(x: Ctx, st: number, s: Spec) { const K = kit(st, s), WH = ['#a89a84', '#c8baa2', '#e0d4be', '#f0e6d4', '#f8f2e6', '#fffaf2'];
  // (3.0.3) no dust puff behind the runner: it read as a stray shape
  part(x, tube([[30, 36, 5.4], [18, 42, 4.6], [6, 46, 3.2], [-4, 46, 2], [-10, 43, 1.2]], 1, 0.8), K.B, { lw: 0.6, fn: x => pattern(x, K, 'fur', -12, 30, 50, 24, 4) });
  for (const [far, dx, dy] of [[true, 3, -2], [false, 0, 0]] as const) { const R = far ? K.D : K.B; part(x, tube([[34 + dx, 38 + dy, 7.6], [25 + dx, 46 + dy, 4.8], [32 + dx, 52 + dy, 2.8], [22 + dx, 55 + dy, 2.4], [10 + dx, 58 + dy, 1.9]], 1, 0.8), R, { lw: 0.6 }); tri(x, CL, 10 + dx, 57 + dy, 10 + dx, 59 + dy, 6 + dx, 59.4 + dy); }
  part(x, tube([[30, 36, 7.4], [38, 32, 9.4], [48, 27, 8.2], [56, 21, 6], [61, 15, 4.6]], 1, 0.8), K.B, { soft: 1.3, lw: 0.65, fn: x => { x.globalAlpha = 0.95; part(x, tube([[36, 40, 4], [46, 35, 4.6], [55, 27, 3.6], [60, 20, 2.6]], 1, 1), WH, { line: false, flat: true }); x.globalAlpha = 1; pattern(x, K, 'fur', 20, 8, 50, 40, 3); stroke(x, K.B[0], 1, [[40, 26], [37, 34]], 0.6); } });
  for (const [P, R] of [[[[55, 25, 3], [61, 30, 2.2], [66, 30, 1.7]], K.D], [[[53, 27, 3.2], [58, 34, 2.4], [63, 36, 1.8]], K.B]] as [TubePt[], string[]][]) { part(x, tube(P, 1, 0.8), R, { lw: 0.5 }); claws(x, P[2][0] + 1, P[2][1] + 0.6, 0.6, 0.7); }
  uHead(x, K, 63, 12, 0.18, 0.64, { sn: 0.9, ear: 1.7, muzzle: K.D }); }

// ---------------------------------------------------------------- cattle, deer and their kin

/** Cape buffalo: the warning. Black bulk squared up, one hoof pawing the dirt, head low under a helmet of fused horn, breath blasting from its nostrils, an oxpecker on its back. */
function buffalo(x: Ctx, st: number, s: Spec) { const K = kit(st, s), RB = ramp('#8a6a44'), HORN = ['#2a241c', '#4a4234', '#6e6450', '#90846a', '#aea288', '#c8bea6'];
  dust(x, [[76, 57, 3.2], [83, 58.6, 2.4], [70, 59, 2]]);
  quad(x, K, { spine: [[20, 34, 10], [31, 31, 12.4], [44, 30, 13], [55, 31, 13.2], [62, 35, 10.2], [67, 40, 8.2]], pawR: 2.6, belly: 0.25, fur: false,
    mark: x => { x.globalAlpha = 0.6; stroke(x, K.B[5], 1.2, [[50, 20], [46, 31], [50, 42]]); stroke(x, K.B[5], 1.2, [[30, 22], [26, 32], [29, 42]]); stroke(x, K.B[5], 4, [[24, 24], [44, 18], [60, 22]]); x.globalAlpha = 1; },
    tail: [[11, 32, 1.6], [8, 40, 1.2], [8, 47, 2.2]], tailCap: 1,
    fh: H(28, 40, 31, 3.5), ff: { p: [[62, 41, 5.6], [70, 47, 3.6], [68, 53, 2.6]], paw: [69, 55, 0.7] }, nh: H(23, 41, 20, 4.1), nf: Fo(56, 42, 57, 4.1) },
    () => { hoofs(x, [20.6, 57.6, 31.6]);
      at(x, 40, 15, 0, 1, () => { part(x, ell(0, 0, 3.4, 2.2), RB, { lw: 0.45 }); part(x, ell(3, -1.6, 1.7, 1.6), RB, { lw: 0.4 }); tri(x, '#e02a1a', 4.4, -2.2, 7, -1.4, 4.4, -0.8); dot(x, CL, 3.4, -1.9, 0.4); });
      uHead(x, K, 69, 43, 0.52, 1.06, { sn: 0.8, deep: 1.16, ear: 0.9, iris: '#5a1a10',
        under: () => part(x, tube([[4, -6, 2.6], [12, -8, 2.2], [15, -14, 1.3], [12, -18, 0.7]], 1, 1), HORN, { lw: 0.55 }),
        over: () => { part(x, tubeLoop([[-3, -5.4], [2, -8], [8, -6], [5, -3.4], [-1, -3.4]]), HORN, { lw: 0.55 }); part(x, tube([[1, -6.4, 2.8], [-7, -5, 2.6], [-12, -10, 2], [-9, -16, 1]], 1, 1), HORN, { lw: 0.55 }); } });
      for (const [bx, by, r] of [[90, 54, 2.2], [94, 51, 1.6], [86, 57, 1.4]] as const) { dot(x, CL, bx, by, r + 0.5); dot(x, '#e8e8e4', bx, by, r); } }); }

/** Irish elk: the bellow. Head thrown back to roar across the valley, neck mane bristling, antlers wider than a car spread like two open hands. */
function elk(x: Ctx, st: number, s: Spec) { const K = kit(st, s), AN = ['#4a3420', '#7a5a38', '#a88454', '#c8a874', '#e0c898', '#f2e2bc'];
  quad(x, K, { spine: [[22, 30, 7.6], [32, 28, 9.4], [44, 27, 10], [54, 27, 9.6], [60, 23, 7.6], [64, 16, 5.8], [66, 9, 5]], pawR: 2.2, belly: 0.5,
    pre: () => antler(x, AN.map((c, i) => i > 2 ? AN[i - 2] : c), 67, 0, 0.5, 1),
    mark: x => { stroke(x, K.B[0], 5, [[22, 24], [44, 19], [58, 20]], 0.5); shag(x, K.B[0], 4, 56, 10, 70, 34, 60, 5); stroke(x, K.BL[4], 3, [[26, 36], [44, 38], [54, 36]], 0.6); },
    tail: [[14, 28, 2], [12, 32, 1.4]], tailCap: 1,
    fh: H(28, 36, 30, 2.5), ff: { p: [[58, 34, 4], [65, 41, 2.4], [62, 48, 1.8]], paw: [62.6, 50, 1.2] }, nh: H(24, 37, 20, 2.9), nf: Fo(54, 37, 55, 2.8) },
    () => { hoofs(x, [20.6, 55.6, 30.6]); uHead(x, K, 67, 6, -0.5, 0.86, { open: 0.6, sn: 0.95 }); antler(x, AN, 64, 1, 0.05, 1.08);
      for (const [bx, by, r] of [[84, -8, 2], [88, -12, 1.5], [91, -15, 1.1]] as const) { dot(x, CL, bx, by, r + 0.5); dot(x, '#e8e8e4', bx, by, r); } }); }

/** American bison: the blizzard. Shouldering through snow with its huge maned head swinging low, hump and beard crusted white, breath steaming. */
function bison(x: Ctx, st: number, s: Spec) { const K = kit(st, s), DK = ramp('#2e1e12');
  ground(x, SNOW, -2, 92, 54, [[14, 52], [34, 55], [56, 53], [78, 51]]);
  quad(x, K, { spine: [[20, 36, 9], [30, 33, 11], [42, 29, 12.8], [52, 24, 15.4], [60, 27, 13], [66, 33, 10]], pawR: 2.6, belly: 0.2,
    mark: x => { x.globalAlpha = 0.9; part(x, tubeLoop([[44, 8], [58, 10], [72, 24], [72, 46], [56, 48], [46, 40], [42, 24]]), DK, { line: false, flat: true }); x.globalAlpha = 1; shag(x, DK[0], 4, 40, 8, 74, 48, 130, 5); shag(x, K.B[5], 7, 16, 22, 44, 44, 40, 3); for (let i = 0; i < 16; i++) dot(x, '#ffffff', 40 + (i * 7) % 26, 10 + (i * 5) % 8, 0.9); },
    legMark: x => { x.globalAlpha = 0.85; part(x, poly([[48, 36], [70, 36], [70, 52], [48, 52]]), DK, { line: false, flat: true }); x.globalAlpha = 1; },
    tail: [[12, 34, 1.6], [9, 40, 1.2], [9, 45, 2]], tailCap: 1,
    fh: H(27, 42, 28, 3.1), ff: Fo(60, 42, 64, 3.3), nh: H(23, 43, 19, 3.6), nf: Fo(55, 43, 55, 3.8) },
    () => { uHead(x, { ...K, B: DK }, 68, 38, 0.56, 1.02, { sn: 0.74, deep: 1.22, ear: 0.5,
        under: () => part(x, tubeLoop([[2, 4], [12, 5], [10, 13], [5, 15], [2, 10]]), DK, { lw: 0.55, fn: x => shag(x, '#000000', 3, 0, 4, 14, 14, 20, 3) }),
        over: () => { part(x, ell(1, -5, 6, 4.6), DK, { lw: 0.55, fn: x => { shag(x, '#000000', 5, -6, -10, 8, 0, 24, 3); for (let i = 0; i < 6; i++) dot(x, '#ffffff', -3 + i * 1.8, -8 + (i % 2) * 1.4, 0.7); } }); part(x, tube([[2, -6, 1.9], [-2, -10, 1.6], [1, -14.6, 0.9]], 1, 1), HORN, { lw: 0.5 }); } });
      for (const [bx, by, r] of [[90, 46, 2.2], [94, 42, 1.6], [86, 50, 1.4]] as const) { dot(x, CL, bx, by, r + 0.5); dot(x, '#f4f8fa', bx, by, r); } }); }

/** Moose: the lake feeder. Belly-deep in still water, broad shovel antlers dripping, long bulbous nose lifted with a mouthful of water plants. */
function moose(x: Ctx, st: number, s: Spec) { const K = kit(st, s), AN = ['#4a3420', '#7a5a38', '#a88454', '#c8a874', '#e0c898', '#f2e2bc'];
  quad(x, K, { spine: [[22, 28, 8.6], [32, 26, 10.4], [44, 25, 11], [54, 22, 12], [61, 24, 8.8], [66, 28, 6.8]], pawR: 2.4, belly: 0.3,
    pre: () => antler(x, AN.map((c, i) => i > 2 ? AN[i - 2] : c), 71, 22, 0.85, 0.72, 4, 2.4),
    mark: x => { stroke(x, K.B[0], 5, [[22, 22], [44, 17], [58, 14]], 0.5); shag(x, K.B[0], 4, 46, 8, 64, 24, 40, 4); },
    tail: [[14, 27, 1.8], [12, 30, 1.2]], tailCap: 1,
    fh: H(28, 34, 29, 2.9), ff: Fo(58, 34, 62, 2.9), nh: H(24, 35, 21, 3.3), nf: Fo(54, 35, 54, 3.3) },
    () => { uHead(x, K, 68, 28, 0.3, 1.02, { sn: 1.22, deep: 1.1, ear: 0.9, muzzle: K.D, under: () => part(x, tubeLoop([[3, 5], [6, 12.6], [2, 12], [0, 5]]), K.D, { lw: 0.5 }) }); antler(x, AN, 67, 22, 0.35, 0.8, 4, 2.6);
      for (const [dx, len] of [[0, 9], [2, 12], [-2, 7]] as const) { line(x, CL, 1.9, 90 + dx, 37, 89 + dx * 1.4, 37 + len); line(x, LEAF[3], 1, 90 + dx, 37, 89 + dx * 1.4, 37 + len); } });
  surface(x, 49, -4, 100, [[92, 4, 1]], 12); for (const [lx, ly] of [[8, 53], [76, 55], [40, 56]] as const) part(x, ell(lx, ly, 4.6, 1.5), LEAF, { lw: 0.45 }); }

/** Giraffe: the drink. Front legs splayed wide and the long neck swung all the way down to the waterhole, patchwork coat, tufted horns. */
function giraffe(x: Ctx, st: number, s: Spec) { const K = kit(st, s), PA = ramp('#8a4a1c');
  const patches = (x: Ctx) => { const r = rng(8); for (let gx = 0; gx < 26; gx++) for (let gy = 0; gy < 18; gy++) { const px = 10 + gx * 3.6 + (gy % 2) * 1.8 + r() * 0.8, py = 4 + gy * 3.3 + r() * 0.8; part(x, ell(px, py, 1.5, 1.35, r() * 3), PA, { line: false, flat: true }); } };
  surface(x, 56, 56, 100, [], 8);
  quad(x, K, { spine: [[30, 24, 5.8], [38, 22, 7.8], [48, 22, 8.6], [56, 25, 7.6], [64, 33, 4.6], [72, 43, 3.6], [78, 50, 3.2]], pawR: 2, belly: 0.4, fur: false,
    mark: patches, legMark: patches,
    pre: () => { for (let i = 0; i < 10; i++) spike(x, PA, 58 + i * 2, 21 + i * 2.6, 1, 59.6 + i * 2, 18.4 + i * 2.6); },
    tail: [[26, 24, 1.3], [24, 34, 1], [24, 42, 1.9]], tailCap: 1,
    fh: { p: [[33, 28, 4.2], [33, 43, 2.1], [34, 57, 1.7]] }, ff: { p: [[54, 28, 4], [60, 43, 2.1], [66, 57, 1.7]] }, nh: { p: [[30, 28, 4.6], [28, 43, 2.3], [28, 57, 1.9]] }, nf: { p: [[51, 28, 4.4], [47, 43, 2.3], [42, 57, 1.9]] } },
    () => { hoofs(x, [28.6, 34.6, 42.6, 66.6]); uHead(x, K, 79, 51, 0.72, 0.6, { sn: 0.95, ear: 0.8, muzzle: K.D, over: () => { for (const hx of [-1, 2]) { line(x, CL, 2.6, hx, -5, hx - 1, -11); line(x, K.B[2], 1.5, hx, -5, hx - 1, -11); dot(x, CL, hx - 1, -11.4, 1.3); } } }); }); }

// ---------------------------------------------------------------- apes, sloths and armoured oddities

/** Gorilla: the silverback. Planted on his knuckles, huge arms like pillars, the silver saddle across his back, crested head up and roaring. */
function gorilla(x: Ctx, st: number, s: Spec) { const K = kit(st, s), FACE = ['#0a0a0c', '#16161a', '#222228', '#303038', '#40404a', '#52525e'];
  quad(x, K, { spine: [[24, 40, 10], [33, 34, 12.2], [44, 28, 13.8], [54, 24, 13.4], [60, 23, 10.4]], pawR: 4.6, belly: 0.15,
    mark: x => { stroke(x, '#a4a8ae', 6.5, [[24, 33], [34, 25], [44, 19]], 0.85); shag(x, '#30323a', 4, 18, 14, 50, 36, 40, 3.6); shag(x, K.B[0], 6, 20, 30, 64, 50, 80, 4); },
    legMark: x => shag(x, K.B[5], 5, 20, 26, 78, 58, 90, 4, 0.6),
    tail: [[18, 40, 2], [17, 41, 1.6]], tailCap: 1,
    fh: H(33, 44, 37, 4.3), ff: { p: [[61, 28, 7.8], [69, 40, 6], [72, 52, 5]], paw: [74, 57, 0] }, nh: { p: [[28, 44, 9], [31, 52, 5.8], [27, 57, 4.8]] }, nf: { p: [[55, 30, 9], [60, 42, 6.8], [62, 53, 5.8]], paw: [64, 57, 0] } },
    () => at(x, 64, 18, 0.06, 1, () => { part(x, ell(-4, 0, 2.4, 3), FACE, { lw: 0.45 });
      part(x, tubeLoop([[-7, -1], [-6, -9], [0, -14.6], [7, -11.6], [10.6, -5], [13.6, -1], [13.6, 4.6], [9, 8.6], [2, 9.6], [-5, 6]]), K.B, { lw: 0.65, fn: x => shag(x, K.B[5], 3, -8, -15, 8, 8, 40, 3, 0.6) });
      part(x, tubeLoop([[3, -6], [9.6, -4.6], [13.4, -0.6], [13.4, 4.6], [9, 8], [3.6, 6], [2, 0]]), FACE, { lw: 0.5 });
      part(x, tubeLoop([[5.6, 2.6], [12.6, 2.4], [12, 6.8], [6.6, 7]]), GAPE, { line: false, flat: true }); for (const [tx, up] of [[7, 1], [11, 1], [7.6, -1], [10.6, -1]] as const) tri(x, '#fffdf4', tx - 0.8, up > 0 ? 2.6 : 6.9, tx + 0.8, up > 0 ? 2.6 : 6.9, tx, up > 0 ? 5 : 4.6);
      stroke(x, CL, 1.9, [[3.6, -5], [8, -5.6], [12, -3.6]]); for (const ex of [6.4, 10]) { dot(x, CL, ex, -3, 1.1); dot(x, '#c87a2a', ex, -3, 0.6); } dot(x, CL, 11.6, 0.4, 0.6); dot(x, CL, 9.6, 0.6, 0.6); })); }

/** Gigantopithecus: the forest giant. The largest ape that ever lived, walking upright through the trees with a long swinging stride, glancing back over its shoulder. */
function giganto(x: Ctx, st: number, s: Spec) { const K = kit(st, s), FACE = ['#2a1a12', '#3e281c', '#543826', '#6a4a32', '#825e42', '#9a7454'];
  const limb = (P: TubePt[], R: string[]) => part(x, tube(P, 1, 0.8), R, { lw: 0.65, fn: x => { pattern(x, K, 'fur', 10, 0, 70, 64, 4); shag(x, K.B[0], 5, 10, 0, 80, 62, 160, 5, 0.7); } });
  const DKF = ['#0c0a0a', '#181414', '#261e1c', '#362a26', '#483832', '#5c4840'];
  limb([[38, 38, 7.6], [29, 48, 5.2], [21, 56, 4.4]], K.D); part(x, ell(23, 59, 5.8, 2), DKF, { lw: 0.5 });
  limb([[48, 16, 5.6], [60, 25, 4.6], [68, 35, 4]], K.D); part(x, ell(69.6, 38, 3, 3.6), DKF, { lw: 0.5 });
  limb([[40, 40, 10], [43, 28, 11.6], [46, 16, 10.4]], K.B);
  limb([[44, 40, 8], [54, 48, 5.6], [52, 56, 4.8]], K.B); part(x, ell(56, 59, 6.2, 2.1), DKF, { lw: 0.5 });
  limb([[41, 16, 6.4], [30, 26, 5.2], [23, 38, 4.6]], K.B); part(x, ell(21.6, 41.6, 3.2, 3.8), DKF, { lw: 0.5 });
  at(x, 50, 5, 0.05, 1.05, () => { part(x, tubeLoop([[-8, 2], [-8, -6], [-2, -11], [5, -9.6], [8.6, -4], [9.6, 2], [7, 7.6], [0, 9], [-6, 7]]), K.B, { lw: 0.65, fn: x => shag(x, K.B[0], 3, -9, -12, 6, 9, 40, 4, 0.7) });
    part(x, tubeLoop([[0, -5.6], [7, -5], [10.4, 0], [9.6, 5.6], [5.6, 8.2], [0.6, 6.6], [-1, 0]]), DKF, { lw: 0.5 }); stroke(x, CL, 1.9, [[1, -4.4], [5.6, -5], [9.6, -3]]); for (const ex of [3.6, 7.2]) { dot(x, '#f0b040', ex, -2, 1.05); dot(x, CL, ex + 0.2, -2, 0.5); }
    dot(x, CL, 8.4, 1.4, 0.5); dot(x, CL, 6.6, 1.6, 0.5); stroke(x, '#8a6a5a', 0.9, [[9, 4.8], [6, 5.4], [3, 4.8]]); }); void FACE; }

/** Giant ground sloth: the reach. Reared up on its hind legs and thick tail, hooking a branch down with claws as long as swords, tongue out for the leaves. */
function sloth(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  const fur = (x: Ctx) => { pattern(x, K, 'fur', 0, -10, 80, 76, 4); shag(x, K.B[0], 5, 0, -10, 80, 64, 220, 5.6, 0.7); shag(x, K.BL[4], 9, 20, 10, 60, 56, 50, 4, 0.6); };
  part(x, tube([[78, 64, 4.2], [77, 30, 3.6], [79, -10, 3]], 0.3, 0.3), BARK, { lw: 0.65 }); part(x, tube([[78, 6, 2.6], [66, 4, 2.2], [56, 8, 1.8]], 1, 0.4), BARK, { lw: 0.55 });
  for (const [lx, ly, a] of [[58, 8, 2.6], [62, 5, 1.3], [68, 3, 2.4], [72, 3, 1.0], [56, 9, 3.4], [82, -6, 0.4], [80, -2, 2.6]] as const) at(x, lx, ly, a, 1, () => part(x, tubeLoop([[0, 0], [5, -3], [12, 0], [5, 3]]), LEAF, { lw: 0.45 }));
  part(x, tube([[43, 20, 5.6], [52, 11, 4.8], [60, 6, 4.2]], 1, 0.8), K.D, { lw: 0.6, fn: fur });
  part(x, tube([[28, 50, 8.6], [22, 56, 5.6]], 1, 0.8), K.D, { lw: 0.6, fn: fur });
  part(x, tube([[4, 57, 3.6], [14, 55, 6.6], [26, 50, 11], [35, 39, 13.2], [41, 27, 12.2], [45, 17, 9]], 1, 0.8), K.B, { soft: 1.3, lw: 0.7, fn: fur });
  part(x, tube([[32, 48, 9.6], [37, 55, 6.4], [33, 58, 5.2]], 1, 0.8), K.B, { lw: 0.65, fn: fur }); for (let i = 0; i < 3; i++) spike(x, IV, 34 + i * 2.6, 58, 1, 39 + i * 3, 60.6, -0.6);
  part(x, tube([[45, 23, 6.2], [55, 17, 5.2], [63, 11, 4.6]], 1, 0.8), K.B, { lw: 0.65, fn: fur });
  for (let i = 0; i < 3; i++) { const P: Pt[] = [[63 + i * 1.6, 9 + i * 1.6], [69 + i * 1.4, 5 + i * 2.6], [70 + i, 12 + i * 3]]; stroke(x, CL, 2.6, P); stroke(x, '#f0e8d0', 1.4, P); }
  at(x, 49, 10, -0.36, 1.05, () => { part(x, ell(-2, -4, 1.9, 2.2), K.D, { lw: 0.45 }); part(x, tubeLoop([[-4, -4], [2, -5.6], [8, -4.6], [12, -2], [13.4, 1.4], [11, 3.6], [5, 4.6], [-2, 4.6], [-5, 0.6]]), K.B, { lw: 0.6, fn: fur });
    part(x, ell(12.4, 0, 1.9, 2), ['#1a1410', '#2a2218', '#3a3024', '#4a3e30', '#5a4c3c', '#6a5a48'], { lw: 0.45 }); stroke(x, '#c8707a', 1.7, [[12, 3], [17, 2], [20.6, -1.6]]); dot(x, CL, 5, -1.4, 1.3); dot(x, '#3a2412', 5, -1.4, 0.8); dot(x, '#ffffff', 5.3, -1.8, 0.35); }); }

/** Glyptodon: the living boulder. A domed shell of a thousand bone rosettes, a bony cap on its head, a ringed armoured tail, cropping grass like a tank at pasture. */
function glypto(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  for (const gx of [74, 78, 82, 86]) for (const d of [-1, 0, 1]) { line(x, CL, 1.7, gx, 60, gx + d * 2.4, 52 - Math.abs(d)); line(x, LEAF[3], 0.9, gx, 60, gx + d * 2.4, 52 - Math.abs(d)); }
  part(x, tube([[18, 46, 4.6], [10, 49, 3.6], [2, 52, 2.6], [-5, 54, 1.6]], 1, 0.8), K.B, { lw: 0.6, fn: x => { for (let i = 0; i < 8; i++) line(x, K.B[0], 0.8, 16 - i * 2.8, 43 + i * 0.8, 15 - i * 2.8, 54 + i * 0.6); } }); for (let i = 0; i < 4; i++) spike(x, IV, 12 - i * 4.6, 46 + i * 1.4, 1, 11 - i * 4.6, 42.6 + i * 1.6);
  for (const [lx, R] of [[26, K.D], [56, K.D], [22, K.B], [52, K.B]] as [number, string[]][]) { part(x, tube([[lx, 48, 4.6], [lx + 1, 56.6, 4]], 0.8, 0.8), R, { lw: 0.6 }); for (let i = 0; i < 3; i++) tri(x, CL, lx - 1 + i * 2.2, 58.4, lx + 0.4 + i * 2.2, 58.4, lx + 0.6 + i * 2.4, 60.6); }
  part(x, tube([[62, 42, 5.6], [70, 46, 5], [76, 51, 4.2]], 1, 0.8), K.B, { lw: 0.6 });
  part(x, tubeLoop([[14, 50], [15, 36], [25, 23], [42, 17], [57, 22], [65, 36], [66, 50], [40, 53]]), K.B, { lw: 0.75, soft: 1.5, fn: x => { for (let r = 0; r < 9; r++) for (let i = 0; i < 14; i++) { const px = 16 + i * 3.8 + (r % 2) * 1.9, py = 20 + r * 3.7; dot(x, K.B[0], px, py, 1.75, 1.6); dot(x, K.BL[4], px - 0.1, py - 0.2, 1.05, 0.95); dot(x, K.B[1], px, py, 0.4); } } });
  for (let i = 0; i < 13; i++) part(x, ell(17 + i * 3.9, 51 + Math.sin(i / 12 * 3.14) * 1.6, 2.1, 1.6), K.D, { lw: 0.45 });
  at(x, 77, 52, 0.5, 1, () => { part(x, tubeLoop([[-4, -3], [1, -5], [6, -3.6], [8.6, 0], [7, 3.4], [1, 4], [-4, 2.6]]), K.B, { lw: 0.6 }); part(x, tubeLoop([[-3.6, -3.4], [1, -5.6], [6, -3.8], [3, -1.6], [-2, -1.4]]), K.BL, { lw: 0.5, fn: x => { for (const [kx, ky] of [[-1, -3.2], [2, -3.8], [4.4, -3]] as const) dot(x, K.B[0], kx, ky, 0.7); } }); dot(x, CL, 3.6, 0, 1.1); dot(x, '#3a2412', 3.6, 0, 0.6); dot(x, CL, 8, 0.4, 0.5); }); }

// ---------------------------------------------------------------- elephants, rhinos and the hippo

const wrinkles = (x: Ctx, c: string, seed: number, x0: number, y0: number, x1: number, y1: number, n: number) => { const r = rng(seed); for (let i = 0; i < n; i++) { const px = x0 + r() * (x1 - x0), py = y0 + r() * (y1 - y0), l = 2 + r() * 4; x.globalAlpha = 0.6; stroke(x, c, 0.6, [[px, py], [px + l * 0.5, py + 0.8], [px + l, py]]); } x.globalAlpha = 1; };
const tusk = (x: Ctx, P: TubePt[], far = false) => part(x, tube(P, 1, 0.8), far ? ['#3a3024', '#6a5c46', '#94866a', '#b4a88c', '#ccc2a8', '#e0d8c2'] : IV, { lw: 0.6 });

/** Woolly mammoth: the trumpet. Trunk flung up in a call that carries for miles, great tusks sweeping round in front, a skirt of long hair down to its knees. */
function mammoth(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  ground(x, SNOW, 2, 96, 55, [[20, 53], [46, 56], [72, 53]]);
  const fur = (x: Ctx) => { pattern(x, K, 'fur', 0, -10, 100, 76, 4); shag(x, K.B[0], 5, 6, 2, 76, 58, 260, 7, 0.75); shag(x, K.B[5], 9, 10, 6, 70, 40, 50, 5, 0.5); };
  tusk(x, [[65, 22, 2.6], [72, 34, 2.4], [82, 38, 2], [90, 32, 1.5], [90, 25, 0.9]], true);
  for (const P of [[[27, 38, 6.6], [26, 49, 5.2], [27, 57, 5]], [[55, 36, 6.4], [57, 48, 5], [57, 57, 4.8]]] as TubePt[][]) part(x, tube(P, 0.7, 0.8), K.D, { lw: 0.65, fn: fur });
  part(x, tube([[14, 36, 2], [11, 44, 1.6], [12, 50, 2.2]], 1, 1), K.D, { lw: 0.5 });
  part(x, tube([[18, 35, 9.6], [28, 30, 12.4], [40, 26, 14], [50, 22, 13.6], [57, 19, 10.6]], 1, 0.9), K.B, { soft: 1.4, lw: 0.75, fn: fur });
  for (const P of [[[21, 40, 7.6], [19, 50, 5.8], [20, 57, 5.4]], [[48, 38, 7.4], [48, 49, 5.6], [49, 57, 5.2]]] as TubePt[][]) { part(x, tube(P, 0.7, 0.8), K.B, { lw: 0.65, fn: fur }); for (let i = 0; i < 3; i++) dot(x, '#e8e0cc', P[2][0] - 2.4 + i * 2.6, 58.8, 1, 0.9); }
  part(x, ell(59, 5, 5.4, 4.4), K.B, { lw: 0.6, fn: fur }); part(x, ell(60, 14, 9.8, 10.8), K.B, { lw: 0.7, soft: 1.3, fn: fur });
  part(x, tube([[66, 20, 5.2], [73, 22, 4.4], [77, 15, 3.7], [76, 6, 3.1], [80, -1, 2.5], [86, -3, 2.1]], 1, 0.8), K.B, { lw: 0.65, fn: x => { for (let i = 0; i < 12; i++) line(x, K.B[0], 0.7, 66 + i * 1.8, 30 - i * 3.2, 80 + i * 0.6, 28 - i * 3.2); } });
  part(x, ell(57.6, 16, 3.4, 5), K.D, { lw: 0.5 }); dot(x, CL, 65.6, 13, 1.3); dot(x, '#3a2412', 65.6, 13, 0.8); dot(x, '#ffffff', 66, 12.6, 0.3); part(x, tubeLoop([[66, 25], [71, 26.6], [68, 30], [64, 28]]), GAPE, { line: false, flat: true });
  tusk(x, [[62, 24, 3], [68, 37, 2.8], [79, 43, 2.3], [88, 37, 1.7], [89, 29, 1]]); }

/** American mastodon: the browser. Long, low and thickset under a flat-topped head, straight tusks thrust forward, trunk curling a spruce bough into its mouth. */
function mastodon(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  const fur = (x: Ctx) => { pattern(x, K, 'fur', 0, -10, 100, 76, 4); shag(x, K.B[0], 5, 6, 10, 76, 56, 150, 4, 0.7); };
  tusk(x, [[66, 28, 2.4], [76, 33, 2.2], [88, 30, 1.7], [95, 24, 0.9]], true);
  for (const P of [[[27, 40, 6.6], [27, 50, 5.2], [28, 57, 5]], [[56, 40, 6.4], [58, 50, 5], [58, 57, 4.8]]] as TubePt[][]) part(x, tube(P, 0.7, 0.8), K.D, { lw: 0.65, fn: fur });
  part(x, tube([[14, 32, 1.8], [11, 40, 1.4], [12, 46, 2]], 1, 1), K.D, { lw: 0.5 });
  part(x, tube([[18, 33, 10], [30, 31, 12.6], [42, 30, 13], [52, 29, 12.2], [58, 27, 9.8]], 1, 0.9), K.B, { soft: 1.4, lw: 0.75, fn: fur });
  for (const P of [[[21, 42, 7.6], [20, 51, 5.8], [21, 57, 5.4]], [[49, 42, 7.4], [49, 51, 5.6], [50, 57, 5.2]]] as TubePt[][]) { part(x, tube(P, 0.7, 0.8), K.B, { lw: 0.65, fn: fur }); for (let i = 0; i < 3; i++) dot(x, '#e8e0cc', P[2][0] - 2.4 + i * 2.6, 58.8, 1, 0.9); }
  part(x, tubeLoop([[52, 24], [55, 14], [64, 12], [71, 17], [72, 27], [66, 33], [56, 32]]), K.B, { lw: 0.7, soft: 1.3, fn: fur });
  part(x, ell(58, 23, 3.2, 4.6), K.D, { lw: 0.5 }); dot(x, CL, 66.6, 20, 1.3); dot(x, '#3a2412', 66.6, 20, 0.8); dot(x, '#ffffff', 67, 19.6, 0.3);
  for (const [lx, ly, a] of [[62, 41, 2.9], [61, 43, 3.6], [63, 44, 2.2], [60, 40, 4.2]] as const) at(x, lx, ly, a, 1, () => part(x, tubeLoop([[0, 0], [5, -2], [11, 0], [5, 2]]), LEAF, { lw: 0.45 }));
  part(x, tube([[69, 27, 4.8], [74, 35, 4.2], [73, 44, 3.6], [68, 47, 3], [63, 43, 2.5]], 1, 0.8), K.B, { lw: 0.65, fn: x => { for (let i = 0; i < 9; i++) line(x, K.B[0], 0.7, 64, 30 + i * 2.4, 80, 29 + i * 2.4); } });
  tusk(x, [[64, 30, 2.8], [74, 37, 2.5], [86, 35, 1.9], [94, 29, 1]]); }

/** African elephant: the charge. Coming straight at you with ears flared wide as sails, trunk curled up, tusks levelled, dust boiling round its feet. */
function elephant(x: Ctx, st: number, s: Spec) { const K0 = kit(st, s), B = K0.B.map((c, i) => i < 5 ? K0.D[Math.min(5, i + 1)] : K0.B[3]), E = K0.D, K = { ...K0, B };
  dust(x, [[18, 57, 4.4], [27, 59, 3], [74, 57, 4.4], [65, 59, 3], [10, 59.4, 2.4], [82, 59.4, 2.4]]);
  part(x, ell(46, 30, 15, 16), E, { lw: 0.65 });
  for (const lx of [35, 57]) { part(x, tube([[lx, 34, 7.4], [lx, 47, 6.2], [lx, 57, 6]], 0.7, 0.8), B, { lw: 0.65, fn: x => wrinkles(x, B[0], 4, 26, 32, 66, 58, 50) }); for (let i = 0; i < 4; i++) dot(x, '#f0e8d4', lx - 3.6 + i * 2.4, 58.6, 1.1, 1); }
  at(x, 0, -9, 0, 1, () => {
    for (const k of [-1, 1]) part(x, tubeLoop([[46 + k * 8, 16], [46 + k * 18, 2], [46 + k * 33, 3], [46 + k * 40, 16], [46 + k * 37, 34], [46 + k * 24, 45], [46 + k * 12, 40], [46 + k * 9, 30]]), E, { lw: 0.7, soft: 1.2, fn: x => { for (let i = 0; i < 5; i++) stroke(x, E[0], 1, [[46 + k * 10, 20], [46 + k * (22 + i * 3), 10 + i * 6], [46 + k * (36 - i * 2), 8 + i * 8]], 0.8); x.globalAlpha = 0.75; stroke(x, E[5], 2.2, [[46 + k * 18, 3], [46 + k * 33, 4.6], [46 + k * 39, 16]]); x.globalAlpha = 1; } });
    part(x, tubeLoop([[34, 23], [36, 10], [46, 4], [56, 10], [58, 23], [56, 34], [46, 39], [36, 34]]), B, { lw: 0.7, soft: 1.3, fn: x => { wrinkles(x, B[0], 6, 34, 6, 58, 38, 50); stroke(x, B[0], 1.1, [[40, 9], [46, 12], [52, 9]], 0.8); } });
    for (const k of [-1, 1]) { tusk(x, [[46 + k * 7.6, 34, 3.2], [46 + k * 12, 45, 2.9], [46 + k * 18, 54, 2.2], [46 + k * 23, 58, 1.2]]); dot(x, CL, 46 + k * 7.4, 23, 1.5); dot(x, '#c88a30', 46 + k * 7.4, 23, 0.85); dot(x, CL, 46 + k * 7.4, 23, 0.4); stroke(x, CL, 1.1, [[46 + k * 4.6, 20.4], [46 + k * 10, 19.6]]); }
    part(x, tube([[46, 30, 5.8], [46, 42, 5], [47, 52, 4.4], [52, 58, 3.8], [58, 55, 3.2], [58, 49, 2.8]], 1, 0.8), B, { lw: 0.75, fn: x => { for (let i = 0; i < 12; i++) line(x, B[0], 0.9, 38, 30 + i * 2.6, 62, 30 + i * 2.6); } }); }); }

/** Woolly rhino: the snow plough. Head down, sweeping drifts aside with a flat horn longer than your arm, shoulder hump high under a rust-coloured coat. */
function woolly(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  ground(x, SNOW, -2, 98, 55, [[16, 53], [40, 56], [62, 54], [84, 49]]);
  quad(x, K, { spine: [[18, 36, 9], [28, 33, 11.4], [40, 31, 12], [51, 27, 14], [59, 31, 11.2], [65, 37, 8.8]], pawR: 4, belly: 0.25,
    mark: x => { shag(x, K.B[0], 4, 8, 12, 72, 50, 200, 6, 0.75); shag(x, K.B[5], 7, 14, 14, 66, 40, 40, 4, 0.5); },
    tail: [[10, 34, 1.6], [8, 40, 1.4]], tailCap: 1,
    fh: P4(27, 42, 28, 4.2), ff: P4(58, 42, 60, 4.2), nh: P4(22, 43, 20, 4.8), nf: P4(52, 43, 52, 4.8) },
    () => { rhinoHead(x, K, 67, 40, 0.5, 1.02, { h1: [36, -9], h2: [14, -12], bend: -2.4, wool: true, hr: ['#1e140a', '#3a2814', '#5a4022', '#7a5a32', '#9a7646', '#b8925c'] });
      for (const [bx, by, r] of [[97, 50, 1.6], [101, 46, 1.2], [93, 52, 1.1]] as const) { dot(x, CL, bx, by, r + 0.5); dot(x, '#ffffff', bx, by, r); } }); }

/** White rhinoceros: the trot. Two and a half tonnes moving light on its feet, tail curled up, armour folds creasing, the long front horn held like a lance. */
function rhino(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  // (3.0.3) no dust puff behind the runner: it read as a stray shape
  quad(x, K, { spine: [[18, 34, 10], [30, 31, 12.6], [42, 30, 13], [53, 28, 13.6], [61, 32, 11], [67, 37, 8.8]], pawR: 4.2, belly: 0.3, fur: false,
    mark: x => { for (const P of [[[48, 16], [45, 30], [49, 44]], [[30, 20], [26, 32], [29, 44]], [[38, 18], [37, 30]], [[58, 20], [60, 30], [57, 40]]] as Pt[][]) stroke(x, K.B[0], 1.2, P, 0.7); wrinkles(x, K.B[0], 5, 14, 16, 70, 48, 70); },
    tail: [[10, 30, 1.7], [6, 24, 1.3], [8, 18, 1.9]], tailCap: 1,
    fh: { p: [[28, 40, 6.4], [21, 48, 4.6], [15, 53, 4]], paw: [13, 55, 0.6] }, ff: { p: [[60, 40, 6.4], [68, 46, 4.6], [71, 52, 4]], paw: [73, 54, 0.3] }, nh: { p: [[23, 40, 7.2], [27, 49, 5.2], [24, 57, 4.6]] }, nf: { p: [[54, 40, 7.2], [50, 49, 5.2], [52, 57, 4.6]] } },
    () => rhinoHead(x, K, 68, 39, 0.34, 1.06, { h1: [25, -19], h2: [13, -12], bend: 2.4 })); }

/** Hippopotamus: the yawn. Risen out of the river with its jaws thrown open wider than a doorway, showing the half-metre tusks that make it the most dangerous animal in Africa. */
function hippo(x: Ctx, st: number, s: Spec) { const K = kit(st, s), PAL = ['#3a1c20', '#54282c', '#6e383a', '#884c4c', '#a06462', '#b87e7a'];
  part(x, tube([[10, 42, 9.6], [24, 39, 13], [38, 38, 13.8], [50, 38, 12.4]], 0.9, 1), K.B, { soft: 1.4, lw: 0.75, fn: x => wrinkles(x, K.B[0], 4, 4, 26, 60, 50, 60) });
  part(x, tubeLoop([[54, 30], [64, 19], [78, 12], [76, 28], [71, 44], [58, 42]]), GAPE, { lw: 0.5, flat: true }); x.globalAlpha = 0.9; part(x, tubeLoop([[60, 30], [68, 22], [72, 26], [68, 38], [61, 38]]), PAL, { line: false, flat: true }); x.globalAlpha = 1;
  part(x, tubeLoop([[46, 46], [48, 38], [58, 40], [70, 45], [83, 45], [86, 51], [74, 57], [56, 54]]), K.B, { lw: 0.7, soft: 1.3, fn: x => wrinkles(x, K.B[0], 7, 46, 40, 86, 56, 24) });
  spike(x, IV, 79, 46, 2.3, 77, 29, -1.4); spike(x, IV, 72, 45, 1.5, 71, 36, -0.8); spike(x, IV, 84, 46.6, 1.5, 88, 39, 0.6);
  part(x, tubeLoop([[44, 34], [47, 22], [54, 13], [64, 6], [76, 2], [83, 6], [81, 13], [68, 19], [58, 31], [50, 38]]), K.B, { lw: 0.7, soft: 1.3, fn: x => { wrinkles(x, K.B[0], 5, 44, 2, 84, 36, 30); x.globalAlpha = 0.7; stroke(x, '#e0a89a', 2.6, [[60, 22], [70, 15], [80, 11]]); x.globalAlpha = 1; } });
  spike(x, IV, 77, 12.6, 1.9, 75, 23, 1); spike(x, IV, 70, 17, 1.3, 69, 24, 0.6);
  part(x, ell(48, 20.6, 2.4, 3, -0.5), K.D, { lw: 0.5 }); dot(x, CL, 55, 17.6, 1.4); dot(x, '#3a2412', 55, 17.6, 0.8); dot(x, '#ffffff', 55.4, 17.2, 0.35); stroke(x, K.B[0], 1, [[52.6, 15.6], [55.4, 14.8], [58, 16]]); dot(x, CL, 79, 5, 0.9, 0.6);
  surface(x, 49, -4, 96, [[60, 6, -2], [90, 7, 2], [44, 5, 0], [8, 5, -2]], 12); }

export const PLANS: Record<string, (x: Ctx, st: number, s: Spec) => void> = { boar, wolverine, camel, roo, buffalo, elk, bison, moose, giraffe, gorilla, giganto, megaSloth: sloth, glypto, mammoth, mastodon, elephant, woolly, rhino, hippo };
void [SAND, Fo];
void [boar2];
