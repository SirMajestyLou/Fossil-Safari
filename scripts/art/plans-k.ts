// Crocodilians, each drawn in its own pose: one rig (body tube, scute rows, banded tail, clawed legs, long toothed head),
// five different animals. All face right; ground is y = 60.
import type { Ctx } from './lib';
import { rng } from './lib';
import { tube, poly, ell, tubeLoop, part, clipTo, stroke, line, dot, tri, type TubePt, type Pt } from './geom';
import { kit, pattern, type Spec, type Kit } from './plans-a';
import { quad, H, Fo, claws } from './plans-j';

const CL = '#0c0806', GAPE = ['#140406', '#1c0608', '#24080a', '#2c0a0c', '#340c10', '#3c1014'], TONGUE = ['#8a5a4a', '#b07a66', '#c8927c', '#d8a690', '#e4b8a4', '#f0ccba'];
const WATER = ['#0e2c4a', '#1c4c78', '#2c6ea0', '#4a94c4', '#86c0e0', '#c8e6f6'], FOAM = ['#6aa2c4', '#8ec0dc', '#b4daee', '#d4ecf8', '#eaf6fc', '#ffffff'];
const LIMB = ['#2e2a26', '#5a544c', '#7e786e', '#a09a8e', '#beb8aa', '#d8d2c4'], MUD = ['#2a1e12', '#4a3620', '#6a5030', '#8a6a42', '#a88658', '#c4a474'], REED = ['#1e3a14', '#30581e', '#447a2a', '#5c9a3a', '#7cb854', '#a4d47c'];
const at = (x: Ctx, hx: number, hy: number, a: number, k: number, fn: () => void) => { x.save(); x.translate(hx, hy); x.rotate(a); x.scale(k, k); fn(); x.restore(); };

/** unit normal on the animal's back at spine point i (points away from the belly) */
const nrm = (S: TubePt[], i: number): Pt => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1; return [dy / n, -dx / n]; };
const off = (S: TubePt[], k: number, rk: number): TubePt[] => S.map((p, i) => { const n = nrm(S, i); return [p[0] + n[0] * p[2] * k, p[1] + n[1] * p[2] * k, p[2] * rk] as TubePt; });

type CLeg = { p: TubePt[]; foot: [number, number, number]; far?: boolean };
type CrocO = { spine: TubePt[]; head: [number, number, number, number]; snout?: number; deep?: number; gape?: number; bulb?: boolean; legs: CLeg[]; scute?: number; band?: boolean; pre?: () => void; teeth?: number };

function crocRig(x: Ctx, K: Kit, o: CrocO) {
  const S = o.spine, skin = (x: Ctx) => { pattern(x, K, 'scales', -40, -30, 170, 120, 3); const r = rng(5); for (let i = 0; i < 260; i++) { x.globalAlpha = 0.7; dot(x, r() < 0.5 ? K.B[5] : K.B[0], -10 + r() * 120, -10 + r() * 80, 0.7); } x.globalAlpha = 1; };
  const leg = (l: CLeg) => { const R = l.far ? K.D : K.B; part(x, tube(l.p, 0.6, 0.6), R, { lw: 0.65, fn: skin });
    at(x, l.foot[0], l.foot[1], l.foot[2], 1, () => { part(x, ell(2, 0, 4.4, 2.3), R, { lw: 0.55 }); for (let i = -1.5; i <= 1.5; i++) tri(x, CL, 4.4, i * 1.3 - 0.65, 4.4, i * 1.3 + 0.65, 8.4, i * 1.9); }); };
  o.legs.filter(l => l.far).forEach(leg);
  o.pre?.();
  // the two rows of keeled scutes: the far row first, standing up behind the back
  const sc = (k: number, R: string[], h: number) => { for (let i = 0; i < S.length - 1; i++) { const a = S[i], b = S[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 3.1)); for (let j = 0; j < n; j++) { const t = j / n, px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t, r = a[2] + (b[2] - a[2]) * t, nn = nrm(S, t < 0.5 ? i : i + 1), dx = (b[0] - a[0]) / len, dy = (b[1] - a[1]) / len;
        const tail = i < S.length * 0.42, hh = h * (tail ? 1.5 : 1) * Math.min(1, r / 3.4), bx = px + nn[0] * r * k, by = py + nn[1] * r * k;
        part(x, poly([[bx - dx * 1.7, by - dy * 1.7], [bx + nn[0] * hh - dx * 0.5, by + nn[1] * hh - dy * 0.5], [bx + dx * 1.5, by + dy * 1.5]]), R, { lw: 0.4, flat: true }); } } };
  sc(0.86, K.D, 2.6 * (o.scute ?? 1));
  part(x, tube(S, 0.6, 0.6), K.B, { soft: 1.35, fn: x => { x.globalAlpha = 0.92; part(x, tube(off(S, -0.68, 0.44), 0.5, 0.6), K.BL, { line: false, flat: true }); x.globalAlpha = 0.5; part(x, tube(off(S, 0.56, 0.46), 0.5, 0.6), K.D, { line: false, flat: true }); x.globalAlpha = 1; skin(x);
    if (o.band !== false) { x.globalAlpha = 0.75; for (let i = 1; i < Math.ceil(S.length * 0.5); i++) { const p = S[i], n = nrm(S, i); for (const t of [0, 0.5]) { const q = S[i + 1] ?? p, px = p[0] + (q[0] - p[0]) * t, py = p[1] + (q[1] - p[1]) * t, r = p[2] + (q[2] - p[2]) * t; line(x, K.D[0], 1.7, px + n[0] * r, py + n[1] * r, px - n[0] * r * 0.2, py - n[1] * r * 0.2); } } x.globalAlpha = 1; }
    x.globalAlpha = 0.55; for (let i = Math.ceil(S.length * 0.45); i < S.length - 1; i++) { const p = S[i], q = S[i + 1], n = nrm(S, i); for (const t of [0.15, 0.6]) { const px = p[0] + (q[0] - p[0]) * t, py = p[1] + (q[1] - p[1]) * t, r = p[2] + (q[2] - p[2]) * t; line(x, K.B[0], 0.9, px + n[0] * r * 0.3, py + n[1] * r * 0.3, px - n[0] * r * 0.95, py - n[1] * r * 0.95); } } x.globalAlpha = 1; } });   // belly plates
  sc(0.62, K.B, 2.3 * (o.scute ?? 1));
  // head: flat skull with the eye riding high, long snout, the lower jaw hinged far back, interlocking teeth
  const [hx, hy, ha, hk] = o.head, SL = 21 * (o.snout ?? 1), D = o.deep ?? 1, g = o.gape ?? 0, tk = o.teeth ?? 1;
  at(x, hx, hy, ha, hk, () => {
    if (g > 0.05) part(x, poly([[-2, 0], [SL, -1.4 * D], [SL * Math.cos(g), 1 + SL * Math.sin(g)], [0, 3]]), GAPE, { line: false, flat: true });
    x.save(); x.translate(-2, 1); x.rotate(g); x.translate(2, -1);
    part(x, tubeLoop([[-4, 0.6], [6, 0.8], [SL - 1, 0.2], [SL + 0.4, 1.4], [SL - 2, 3 * D], [7, 4.4 * D], [-3, 5.6 * D]]), K.BL, { lw: 0.65, fn: skin });
    if (g > 0.12) { part(x, tubeLoop([[3, 1], [SL * 0.5, 0.2], [SL * 0.8, 0.8], [SL * 0.5, 1.9]]), TONGUE, { line: false, flat: true }); for (let i = 0; i < Math.floor(SL / 2.7); i++) { const tx = 5 + i * 2.7; tri(x, '#fffdf4', tx - 0.9 * tk, 0.9, tx + 0.9 * tk, 0.8, tx, -1.5 * tk); } }
    x.restore();
    part(x, tubeLoop([[-5, -4.4 * D], [-1, -6 * D], [3.6, -6.8 * D], [6.6, -5 * D], [11, -3.6 * D], [SL - 4, -2.9 * D], [SL - 1, -3.5 * D - (o.bulb ? 1.6 : 0)], [SL + 1.2, -1.6 * D], [SL + 0.6, 0.4], [SL * 0.5, 0.9], [6, 1.2], [-1, 2.2], [-5, 1.4]]), K.B, { lw: 0.65, fn: x => { skin(x); x.globalAlpha = 0.5; dot(x, K.D[1], SL * 0.5, -3.4 * D, SL * 0.4, 1.2); x.globalAlpha = 1; } });
    for (let i = 0; i < Math.floor((SL - 5) / 2.5); i++) { const tx = 6.4 + i * 2.5; tri(x, '#fffdf4', tx - 0.9 * tk, 0.7, tx + 0.9 * tk, 0.6, tx + 0.1, 2.8 * tk + (g > 0.12 ? 0.4 : 0)); }
    if (g <= 0.12) stroke(x, CL, 0.8, [[SL, 0.6], [SL * 0.5, 1], [4, 1.4]]);
    dot(x, CL, SL - 0.4, -2.9 * D - (o.bulb ? 1.4 : 0), 0.9, 0.7);
    stroke(x, K.B[0], 1.5, [[0.6, -6.4 * D], [3.8, -7.4 * D], [7, -5.4 * D]]); dot(x, CL, 3.8, -4.9 * D, 2.1, 1.9); dot(x, '#e8c030', 3.8, -4.9 * D, 1.4, 1.3); dot(x, CL, 3.9, -4.9 * D, 0.5, 1.2);
  });
  o.legs.filter(l => !l.far).forEach(leg);
}

/** a broken water surface across the picture at height y, with spray kicked up at the given places */
function surface(x: Ctx, y: number, x0: number, x1: number, spray: readonly (readonly [number, number, number])[] = [], depth = 9) {
  for (const [bx, h, lean] of spray) part(x, tubeLoop([[bx - 4.4, y + 1.6], [bx - 2 + lean * 0.4, y - h * 0.6], [bx + lean, y - h], [bx + 2.4 + lean * 0.5, y - h * 0.5], [bx + 4.4, y + 1.6]]), FOAM, { lw: 0.45 });
  const n = Math.ceil((x1 - x0) / 4.4), top: Pt[] = Array.from({ length: n + 1 }, (_, i) => [x0 + i * (x1 - x0) / n, y + Math.sin(i * 1.9) * 1.3] as Pt);
  part(x, poly([...top, [x1, y + depth], [x0, y + depth]]), WATER, { lw: 0.5, fn: x => { for (let i = 0; i < 7; i++) stroke(x, WATER[5], 0.7, [[x0 + 4 + i * 13, y + 3.6 + (i % 2)], [x0 + 9 + i * 13, y + 2.8 + (i % 2)], [x0 + 14 + i * 13, y + 3.8 + (i % 2)]], 0.8); } });
  stroke(x, '#ffffff', 1.2, top);
}
const reeds = (x: Ctx, L: readonly (readonly [number, number, number])[]) => { for (const [gx, gy, gh] of L) for (let i = -1; i <= 1; i++) part(x, tubeLoop([[gx + i * 2.2 - 1.1, gy], [gx + i * 4 + 0.6, gy - gh * (1 - Math.abs(i) * 0.22)], [gx + i * 2.2 + 1.1, gy]]), REED, { lw: 0.45 }); };

/** Nile crocodile: the ambush. Exploding out of the river at the bank, forebody clear of the water, jaws wide, spray flying. */
function nile(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  crocRig(x, K, { spine: [[4, 62, 3], [14, 60, 5.4], [26, 55, 8], [38, 48, 9.8], [49, 40, 9.6], [58, 32, 8], [64, 26, 6.6]], head: [66, 24.6, -0.62, 1.08], gape: 0.62, snout: 1.02, teeth: 1.2,
    legs: [{ p: [[52, 44, 4.6], [61, 47, 3.6], [68, 44, 2.9]], foot: [69, 43.4, -0.5], far: true }, { p: [[47, 45, 5.4], [54, 52, 4.2], [62, 51, 3.4]], foot: [63, 50.6, -0.2] }] });
  surface(x, 55, -2, 92, [[10, 18, -5], [20, 26, -3], [31, 14, 0], [44, 10, 3], [56, 8, 5]]);
  const r = rng(9); for (let i = 0; i < 12; i++) { const px = 2 + r() * 40, py = 20 + r() * 28; dot(x, '#16385c', px, py, 1.3 + r() * 0.5); dot(x, '#eaf6fc', px, py, 0.8 + r() * 0.4); } }

/** Saltwater crocodile: the biggest living reptile doing what only it does, driving itself straight up out of the water on its tail, heavy head and jaws reaching skyward. */
function saltie(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  crocRig(x, K, { spine: [[35, 61, 6.6], [36, 57, 7.6], [39, 47, 10], [43, 36, 10.8], [48, 26, 9.6], [52, 18, 7.8], [54, 12, 6.6]], head: [54.6, 10.6, -1.16, 1.12], gape: 0.5, snout: 0.96, deep: 1.16, teeth: 1.25, band: false,
    legs: [{ p: [[50, 30, 4.8], [59, 33, 3.8], [64, 39, 3]], foot: [64.6, 40, 1.1], far: true }, { p: [[45, 33, 5.6], [53, 39, 4.4], [56, 46, 3.5]], foot: [56.4, 47, 1.3] }] });
  surface(x, 56, 4, 84, [[22, 16, -6], [30, 24, -3], [50, 22, 3], [58, 14, 6], [14, 9, -6], [66, 8, 7]], 8);
  const r = rng(4); for (let i = 0; i < 14; i++) { const px = 8 + r() * 70, py = 22 + r() * 28; if (Math.abs(px - 45) < 15) continue; dot(x, '#16385c', px, py, 1.3 + r() * 0.5); dot(x, '#eaf6fc', px, py, 0.8 + r() * 0.4); } }

/** American alligator: the bellow. Lying in the swamp with head and tail both arched up out of the water, broad rounded snout pointed at the sky, reeds behind. */
function gator(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  reeds(x, [[10, 50, 26], [18, 50, 20], [84, 50, 24], [76, 50, 17]]);
  crocRig(x, K, { spine: [[8, 26, 1.6], [12, 35, 3.6], [19, 43, 5.8], [30, 48, 8.4], [43, 49, 10.4], [55, 46, 10], [64, 39, 8.4], [69, 31, 7]], head: [70, 29, -0.7, 1.1], gape: 0.3, snout: 0.8, deep: 1.3, teeth: 1.1, scute: 1.1,
    legs: [] });
  surface(x, 50, 0, 94, [[36, 5, -2], [48, 6, 1]], 10); }

/** Deinosuchus: the giant that ate dinosaurs, hauled out on a mudbank with its enormous broad jaws propped wide open, tail curled round. */
function deino(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  part(x, tubeLoop([[0, 62], [6, 54], [30, 51.6], [60, 52], [86, 54], [94, 62]]), MUD, { lw: 0.6, fn: x => { for (let i = 0; i < 9; i++) line(x, MUD[1], 0.9, 6 + i * 10, 56 + (i % 2) * 2, 12 + i * 10, 56.6 + (i % 2) * 2); } });
  crocRig(x, K, { spine: [[30, 56, 1.8], [20, 57, 3.6], [10, 54, 5.4], [6, 47, 7.2], [11, 41, 9.2], [23, 42, 11.6], [37, 44, 13], [49, 41, 12.4], [58, 37, 10], [64, 32, 8.4]], head: [65, 30, -0.5, 1.24], gape: 0.74, snout: 0.9, deep: 1.42, teeth: 1.45, scute: 1.3,
    legs: [{ p: [[58, 42, 5.4], [66, 48, 4.4], [71, 53, 3.6]], foot: [72, 54, 0.1], far: true }, { p: [[26, 47, 7], [34, 52, 5.4], [29, 55, 4.4]], foot: [31, 56.6, 0] }, { p: [[52, 45, 6.6], [47, 51, 5.2], [52, 55, 4.2]], foot: [54, 56.6, 0] }] }); }

/** Sarcosuchus: the long-snouted giant in its high walk, body carried clear of the ground, the slender jaws tipped with a bulb and crammed with teeth, tail swung up. */
function sarco(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  crocRig(x, K, { spine: [[-4, 24, 1.6], [0, 31, 3.2], [5, 37, 4.8], [11, 41.6, 6.4], [17, 43.6, 7.8], [24, 43.6, 9.4], [34, 41, 10.8], [45, 39, 10.6], [54, 38, 8.8], [60, 38, 7.2]], head: [62, 38.6, 0.1, 1.06], gape: 0.2, snout: 1.42, deep: 0.82, bulb: true, teeth: 1.05,
    legs: [{ p: [[32, 44, 5.2], [39, 50, 4.2], [35, 55, 3.4]], foot: [37, 57.6, 0], far: true }, { p: [[56, 42, 4.8], [62, 48, 3.8], [64, 55, 3.1]], foot: [66, 57.6, 0], far: true },
      { p: [[26, 46, 6.6], [33, 52, 5], [28, 55.6, 4.1]], foot: [30, 57.8, 0] }, { p: [[50, 43, 6.2], [45, 50, 4.8], [49, 55.6, 3.9]], foot: [51, 57.8, 0] }] }); }

// ---------------------------------------------------------------- snakes
type Mark = (x: Ctx) => void;
type SnO = { segs: TubePt[][]; head: [number, number, number, number]; mark?: Mark; gape?: number; fangs?: boolean; mouth?: string; iris?: string; broad?: number; pre?: () => void; mid?: (i: number) => void; noTongue?: boolean };
/** a snake as a run of overlapping body pieces (drawn back to front so coils cross properly), then the head */
function snakeRig(x: Ctx, K: Kit, o: SnO) {
  const skin = (x: Ctx) => pattern(x, K, 'scales', -40, -30, 170, 120, 3);
  o.pre?.();
  o.segs.forEach((S, i) => { const P = tube(S, 0.7, 0.7); part(x, P, K.B, { soft: 1.3, lw: 0.65, fn: x => { x.globalAlpha = 0.9; part(x, tube(off(S, -0.7, 0.4), 0.6, 0.6), K.BL, { line: false, flat: true }); x.globalAlpha = 1; skin(x); } });
    if (o.mark) clipTo(x, P, () => o.mark!(x)); o.mid?.(i); });
  const [hx, hy, ha, hk] = o.head, g = o.gape ?? 0, b = o.broad ?? 1;
  at(x, hx, hy, ha, hk, () => {
    if (!o.noTongue) for (const [a, c] of [[17.6, -0.8], [17.6, 1.9]] as const) { line(x, '#2a0a10', 1.1, 11, 0.6, 15, 0.5); line(x, '#2a0a10', 0.9, 15, 0.5, a, c); }
    if (g > 0.05) { const M = o.mouth ?? '#f0b8b4'; part(x, poly([[1, 0.6], [12, -0.4], [11 * Math.cos(g) + 1, 1 + 11 * Math.sin(g)]]), [M, M, M, M, M, M], { lw: 0.5, flat: true }); }
    x.save(); x.translate(0, 1); x.rotate(g); x.translate(0, -1);
    part(x, tubeLoop([[-3, 0.6], [5, 0.9], [11, 0.6], [11.6, 1.8], [6, 3.4 * b], [-3, 3.6 * b]]), K.BL, { lw: 0.6 });
    x.restore();
    part(x, tubeLoop([[-4, -3 * b], [1, -4.2 * b], [7, -3.6 * b], [11, -2], [12.6, -0.4], [12, 0.9], [6, 1.2], [-1, 1.8], [-4, 1]]), K.B, { lw: 0.6, fn: skin });
    if (o.fangs && g > 0.2) for (const fx of [9, 10.6]) tri(x, '#ffffff', fx - 0.6, 0.8, fx + 0.6, 0.8, fx - 0.4, 4);
    if (g <= 0.05) stroke(x, CL, 0.7, [[12, 0.8], [6, 1.3], [0, 1.6]]);
    dot(x, CL, 5.6, -1.6, 1.7, 1.5); dot(x, o.iris ?? '#e8c030', 5.6, -1.6, 1.1, 1); dot(x, CL, 5.7, -1.6, 0.4, 0.9); dot(x, CL, 11.4, -1, 0.5, 0.4);
  });
}
const blot = (c: string, seed: number, n: number, r0: number, rim?: string): Mark => x => { const r = rng(seed); for (let i = 0; i < n; i++) { const px = -6 + r() * 104, py = 6 + r() * 58, rr = r0 * (0.75 + r() * 0.5); if (rim) dot(x, rim, px, py, rr * 1.35, rr * 1.2); dot(x, c, px, py, rr, rr * 0.85, r() * 3); } };
const rings = (c: string, step: number, w: number, slope = 0.5): Mark => x => { x.globalAlpha = 0.9; for (let i = -40; i < 160; i += step) line(x, c, w, i, -10, i + 80 * slope, 80); x.globalAlpha = 1; };

/** King cobra: reared a third of its length off its coils, narrow hood spread, pale throat with dark chevrons, looking down its nose. */
function cobra(x: Ctx, st: number, s: Spec) { const K = kit(st, s), ch = rings(K.D[0], 9, 1.6, 0.35);
  snakeRig(x, K, { mark: ch, head: [50, 13.6, 0.22, 1.18], broad: 1.1, iris: '#e8a020',
    segs: [[[84, 57, 1.3], [72, 58, 3], [58, 56, 4.4], [44, 57, 5], [30, 55, 5.2], [20, 50, 5.2]], [[20, 50, 5.2], [22, 43, 5.2], [34, 41, 5.2], [48, 43, 5.2], [60, 47, 5]], [[60, 47, 5], [56, 54, 5.2], [42, 52, 5.4], [36, 46, 5.4]], [[36, 46, 5.4], [40, 38, 5.2], [44, 30, 5], [46, 22, 4.8], [48, 15, 4.6]]],
    mid: i => { if (i !== 3) return; part(x, tubeLoop([[40, 34], [37, 26], [39, 17], [45, 12], [53, 12], [57, 18], [56, 27], [51, 35], [46, 37]]), K.B, { lw: 0.65, soft: 1.2, fn: x => { x.globalAlpha = 0.95; part(x, tubeLoop([[45, 35], [44, 26], [46, 17], [51, 15], [54, 20], [53, 28], [49, 35]]), K.BL, { line: false, flat: true }); x.globalAlpha = 1; for (let i = 0; i < 4; i++) stroke(x, K.D[0], 1.4, [[44.6, 31 - i * 4.4], [49, 33 - i * 4.4], [53.4, 30 - i * 4.4]]); } }); } }); }

/** Black mamba: the strike. Front half lifted in a tight S, coffin-shaped head lunging forward, jaws wide to show the ink-black mouth it is named for. */
function mamba(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  snakeRig(x, K, { head: [66, 21.6, 0.16, 1.24], gape: 0.7, fangs: true, mouth: '#0a0808', iris: '#c8c8c0', noTongue: true,
    segs: [[[2, 56, 1.2], [12, 58, 2.6], [24, 55, 3.6], [36, 58, 4], [48, 56, 4.2], [56, 50, 4.2]], [[56, 50, 4.2], [58, 43, 4.2], [50, 38, 4.2], [42, 32, 4.1], [44, 24, 4], [53, 20, 3.9], [64, 21, 3.7]]] }); }

/** Reticulated python: the longest snake, resting in a neat two-tier coil with its head laid on top and watching, its coat a net of black lines over gold with pale centres. */
function retic(x: Ctx, st: number, s: Spec) { const K = kit(st, s), net: Mark = x => { x.globalAlpha = 0.95; for (let i = -80; i < 190; i += 7.6) { line(x, '#16100a', 1.5, i, -10, i + 46, 80); line(x, '#16100a', 1.5, i, -10, i - 46, 80); } x.globalAlpha = 1; for (let i = -4; i < 30; i++) for (let j = 0; j < 12; j++) dot(x, '#f4e6b0', i * 7.6 + (j % 2) * 3.8, j * 6.6 + 1, 1.1, 1.3); };
  snakeRig(x, K, { mark: net, head: [57, 24.6, 0.12, 1.3], iris: '#e88a20',
    segs: [[[68, 53, 4.4], [80, 57, 2.6], [90, 57.6, 1.2]], [[12, 50, 6.4], [28, 43, 6.8], [52, 43, 6.8], [72, 50, 6.4]], [[72, 50, 6.4], [58, 57, 7], [28, 57, 7], [11, 51, 6.6]],
      [[24, 37, 6], [42, 32, 6.2], [62, 37, 6]], [[62, 37, 6], [46, 43, 6.4], [25, 42, 6.2], [22, 37, 6]], [[32, 32, 5.6], [44, 27, 5.4], [55, 25, 5]]] }); }

/** Green anaconda: the heaviest snake where it lives, in the water. Two thick olive coils humped out of a swamp, big head lifted, black oval blotches down its back. */
function anaconda(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  reeds(x, [[6, 52, 26], [80, 52, 20]]);
  snakeRig(x, K, { mark: blot('#10140a', 3, 40, 4.2), head: [74, 21, 0.1, 1.9], iris: '#d8a030', broad: 1.12,
    segs: [[[10, 60, 8.6], [14, 42, 9.6], [24, 32, 10], [35, 38, 9.8], [39, 58, 9]], [[40, 60, 9.4], [44, 36, 10.2], [54, 24, 10.2], [64, 30, 9.6], [66, 52, 9]], [[63, 36, 8.6], [67, 27, 8], [73, 22, 7.2]]] });
  surface(x, 52, 2, 86, [[24, 4, -1], [54, 5, 1]], 9); }

/** Titanoboa: the largest snake that ever lived, its barrel-thick body thrown in three great switchback bends, broad head leading at the top. */
function titan(x: Ctx, st: number, s: Spec) { const K = kit(st, s), sad: Mark = x => { x.globalAlpha = 0.9; for (let i = -2; i < 12; i++) { x.fillStyle = '#1e140a'; x.beginPath(); x.ellipse(4 + i * 9.4, 0, 3.2, 100, 0.12, 0, 7); x.fill(); } x.globalAlpha = 0.9; for (let i = -2; i < 24; i++) for (let j = 0; j < 8; j++) dot(x, '#d8b468', 8.6 + i * 9.4, 6 + j * 8, 1, 1.4); x.globalAlpha = 1; };
  snakeRig(x, K, { mark: blot('#24160a', 7, 54, 3.2, '#e0bc70'), head: [63, 15.6, 0.14, 1.8], iris: '#d8a030', broad: 1.12,
    segs: [[[2, 56, 1.6], [14, 59, 4.4], [34, 59, 7], [58, 58, 8.2], [76, 54, 8.6], [82, 46, 8.6]], [[82, 46, 8.6], [76, 38, 8.6], [60, 36, 8.6], [40, 37, 8.6], [22, 35, 8.4], [13, 27, 8.2]], [[13, 27, 8.2], [16, 18, 8], [30, 13, 7.8], [46, 13, 7.4], [60, 15, 6.8]]] }); }

// ---------------------------------------------------------------- giant panda
/** Giant panda: sat upright on its rump the way it spends half its day, one black arm feeding a bamboo stalk into its mouth, black legs stuck out in front, round white head with black ears and the tilted black eye patches. */
function panda(x: Ctx, st: number, s: Spec) {
  const BK = ['#050506', '#101014', '#1c1c22', '#2a2a32', '#3a3a44', '#50505c'], WH = ['#807e76', '#b4b2a8', '#d6d4ca', '#ebe9e0', '#f8f7f1', '#ffffff'], BAM = ['#1e4a14', '#30701e', '#48962c', '#66b440', '#8ccc5e', '#b8e48c'];
  const fur = (x: Ctx) => { const r = rng(3); for (let i = 0; i < 160; i++) { const px = 10 + r() * 70, py = 2 + r() * 58; x.globalAlpha = 0.35; line(x, '#9a988e', 0.5, px, py, px + 0.6, py + 2.4); } x.globalAlpha = 1; };
  const stalk = (x0: number, y0: number, x1: number, y1: number, w: number, lv: readonly (readonly [number, number])[]) => { line(x, BAM[0], w + 1.1, x0, y0, x1, y1); line(x, BAM[3], w, x0, y0, x1, y1); for (let t = 0.14; t < 1; t += 0.2) { const px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t; line(x, BAM[0], 0.9, px - w * 0.6, py, px + w * 0.6, py + 0.3); }
    for (const [t, a] of lv) at(x, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, a, 1, () => part(x, tubeLoop([[0, 0], [4, -1.9], [10, 0], [4, 1.9]]), BAM, { lw: 0.45 })); };
  stalk(13, 60, 16, 4, 2.4, [[0.86, -0.5], [0.7, -2.6], [0.5, -0.3], [0.94, -2.2]]); stalk(22, 60, 23, 14, 2, [[0.8, -0.4], [0.6, -2.7], [0.92, -2.3]]);
  part(x, tube([[57, 27, 6.6], [67, 33, 5.4], [72, 26, 4.6]], 0.8, 0.7), BK, { lw: 0.6 });                                                        // far arm
  part(x, tube([[45, 49, 8], [59, 48, 7], [70, 46, 5.8]], 0.8, 0.7), BK, { lw: 0.6 }); part(x, ell(73.4, 45.4, 3.4, 4.6, 0.2), ['#3a3432', '#4e4844', '#625c58', '#787270', '#8e8884', '#a49e9a'], { lw: 0.5 });   // far leg and sole
  part(x, tubeLoop([[25, 52], [23, 39], [28, 27], [40, 21], [53, 23], [62, 33], [64, 47], [57, 57], [36, 58.6]]), WH, { lw: 0.65, soft: 1.4, fn: fur });                                                              // body
  part(x, tubeLoop([[36, 25], [44, 19], [56, 21], [63, 30], [60, 37], [50, 33], [41, 34]]), BK, { lw: 0.5, flat: true });                             // the black saddle over the shoulders
  part(x, tubeLoop([[44, 15], [45, 6], [53, 1.6], [63, 3], [69, 10], [70, 18], [66, 25], [57, 28], [48, 25]]), WH, { lw: 0.65, soft: 1.3, fn: fur });   // head
  for (const [ex, ey, er] of [[47.6, 5.6, 3.9], [64.6, 3.6, 3.7]] as const) part(x, ell(ex, ey, er, er), BK, { lw: 0.55 });
  part(x, ell(63, 21, 5.6, 4.2, 0.1), ['#a8a69c', '#c8c6bc', '#dedcd2', '#eeece4', '#f8f7f1', '#ffffff'], { line: false });                           // muzzle
  part(x, ell(61.4, 13, 2.7, 3.9, 0.5), BK, { line: false, flat: true }); part(x, ell(53.6, 14.6, 2.3, 3.5, 0.6), BK, { line: false, flat: true });  // eye patches
  dot(x, '#ffffff', 61.8, 12.4, 0.8); dot(x, '#ffffff', 54, 14, 0.7);
  part(x, ell(67.4, 18.6, 2.3, 1.7), BK, { line: false, flat: true }); stroke(x, '#101014', 0.9, [[67.4, 20.4], [66.6, 23], [62.6, 24.4]]);
  part(x, tube([[38, 50, 9], [54, 55, 7.8], [66, 54, 6.4]], 0.8, 0.7), BK, { lw: 0.6 }); part(x, ell(70, 53.4, 3.9, 5.2, 0.15), ['#3a3432', '#4e4844', '#625c58', '#787270', '#8e8884', '#a49e9a'], { lw: 0.5 });   // near leg and sole
  for (let i = 0; i < 4; i++) dot(x, '#2a2624', 68.6 + i * 1.1, 49.4 + Math.abs(i - 1.5) * 0.5, 0.75);
  stalk(60, 46, 73, 6, 2.6, [[0.9, -0.3], [0.78, 0.5], [0.97, -1]]);
  part(x, tube([[49, 30, 7.4], [59, 38, 6], [66, 31, 5]], 0.8, 0.8), BK, { lw: 0.6 });                                                              // near arm, paw round the stalk
  void s; void st;
}

/** Giant panda, version two: facing you. Sat on its rump with both black legs stuck out, pear-shaped white body, black shoulder band running into the arms, wide round white face with black ears, tilted eye patches and nose, a bamboo stalk in one paw. */
function panda2(x: Ctx, st: number, s: Spec) {
  const BK = ['#050506', '#101014', '#1c1c22', '#2a2a32', '#3a3a44', '#50505c'], WH = ['#807e76', '#b4b2a8', '#d6d4ca', '#ebe9e0', '#f8f7f1', '#ffffff'], BAM = ['#1e4a14', '#30701e', '#48962c', '#66b440', '#8ccc5e', '#b8e48c'], SOLE = ['#3a3432', '#4e4844', '#625c58', '#787270', '#8e8884', '#a49e9a'];
  const stalk = (x0: number, y0: number, x1: number, y1: number, w: number, lv: readonly (readonly [number, number])[]) => { line(x, BAM[0], w + 1.1, x0, y0, x1, y1); line(x, BAM[3], w, x0, y0, x1, y1); for (let t = 0.14; t < 1; t += 0.2) { const px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t; line(x, BAM[0], 0.9, px - w * 0.6, py, px + w * 0.6, py + 0.3); }
    for (const [t, a] of lv) at(x, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, a, 1, () => part(x, tubeLoop([[0, 0], [4, -1.9], [10, 0], [4, 1.9]]), BAM, { lw: 0.45 })); };
  stalk(8, 60, 10, 6, 2.2, [[0.86, -0.5], [0.66, -2.6], [0.46, -0.3], [0.94, -2.2]]); stalk(84, 60, 82, 10, 2.2, [[0.84, -2.6], [0.64, -0.5], [0.94, -0.9]]);
  for (const k of [-1, 1]) { part(x, tube([[46 + k * 10, 49, 8.4], [46 + k * 22, 54, 7.4], [46 + k * 30, 55, 6.4]], 0.8, 0.8), BK, { lw: 0.6 }); part(x, ell(46 + k * 33, 54.6, 4, 5.2), SOLE, { lw: 0.5 }); for (let i = -1; i <= 1; i++) dot(x, '#2a2624', 46 + k * 33 + i * 2, 50.6 + Math.abs(i) * 0.6, 0.8); }
  part(x, tubeLoop([[28, 54], [26, 41], [31, 29], [46, 24], [61, 29], [66, 41], [64, 54], [46, 59.6]]), WH, { lw: 0.65, soft: 1.5 });                                  // body
  part(x, tubeLoop([[28, 31], [36, 25], [46, 24.6], [56, 25], [64, 31], [61, 37], [46, 33.6], [31, 37]]), BK, { lw: 0.5, flat: true });                                // shoulder band
  part(x, tube([[31, 33, 6.8], [27, 42, 6], [35, 48, 5.2]], 0.8, 0.9), BK, { lw: 0.6 });                                                                              // arm resting on the belly
  part(x, tubeLoop([[31, 16], [33, 8], [40, 3.6], [52, 3.6], [59, 8], [61, 16], [58, 24.6], [46, 28], [34, 24.6]]), WH, { lw: 0.65, soft: 1.4 });                      // head
  for (const k of [-1, 1]) { part(x, ell(46 + k * 11.6, 5.4, 4.2, 4), BK, { lw: 0.55 }); at(x, 46 + k * 5.8, 14.6, k * -0.55, 1, () => part(x, ell(0, 0, 2.9, 4.3), BK, { line: false, flat: true })); dot(x, '#ffffff', 46 + k * 5.4, 13.6, 0.9); }
  part(x, ell(46, 21, 5.6, 4), ['#a8a69c', '#c8c6bc', '#dedcd2', '#eeece4', '#f8f7f1', '#ffffff'], { line: false });
  part(x, ell(46, 19, 2.5, 1.7), BK, { line: false, flat: true }); stroke(x, '#101014', 0.9, [[42.6, 22.6], [46, 24], [49.4, 22.6]]); line(x, '#101014', 0.8, 46, 20.6, 46, 23.6);
  stalk(70, 52, 48, 21, 2.6, [[0.3, -0.9], [0.16, 0.7], [0.5, -2.4]]);
  part(x, tube([[61, 33, 6.8], [66, 41, 6], [61, 46, 5.4]], 0.8, 0.9), BK, { lw: 0.6 });                                                                              // arm holding the stalk
  void s; void st;
}

// ---------------------------------------------------------------- bears
type BearO = { open?: number; sn?: number; nose?: string; iris?: string; pale?: boolean; hold?: () => void };
/** a bear's head: domed skull, small round ears, short heavy muzzle, small eyes */
function bearHead(x: Ctx, K: Kit, hx: number, hy: number, a: number, k: number, o: BearO = {}) {
  at(x, hx, hy, a, k, () => { const op = o.open ?? 0, sn = o.sn ?? 1, X = (v: number) => (v > 8 ? 8 + (v - 8) * sn : v), S = (P: Pt[]) => P.map(p => [X(p[0]), p[1]] as Pt);
    part(x, ell(2.6, -8, 2.5, 2.5), K.D, { lw: 0.5 });
    if (op > 0.1) part(x, tubeLoop(S([[3, 3], [17, 2], [17 - op * 2, 3 + op * 5.4], [4, 5 + op * 1.4]])), GAPE, { line: false, flat: true });
    x.save(); x.translate(2, 4); x.rotate(op * 0.42); x.translate(-2, -4);
    part(x, tubeLoop(S([[0, 3.6], [8, 4], [15.6, 3.2], [16.6, 4.6], [11, 6.6], [2, 7.4]])), K.B, { lw: 0.55 });
    if (op > 0.2) { part(x, tubeLoop(S([[6, 4.2], [10, 3.6], [13.6, 3.9], [10, 4.9]])), TONGUE, { line: false, flat: true }); tri(x, '#fffdf4', X(14), 3.6, X(15.6), 3.5, X(14.8), 0.8); for (let i = 0; i < 3; i++) tri(x, '#f4eedc', X(8 + i * 1.8), 4, X(9.2 + i * 1.8), 3.9, X(8.6 + i * 1.8), 2.8); }
    x.restore();
    part(x, tubeLoop(S([[-4, -6], [1, -8.6], [7, -7.6], [10.4, -4.4], [14.6, -2.8], [17.6, -1.4], [18.4, 1], [17, 3], [10, 3.8], [3, 5.6], [-3, 6.6], [-5.4, 0]])), K.B, { lw: 0.6, fn: x => { pattern(x, K, 'fur', -8, -10, 24, 9, 9); if (o.pale !== false) { x.globalAlpha = 0.85; dot(x, K.BL[4], X(14), 0.6, 4.6 * sn, 2.6); x.globalAlpha = 1; } } });
    if (op > 0.2) { tri(x, '#fffdf4', X(13.6), 3, X(15.4), 2.8, X(14.4), 6.2); for (let i = 0; i < 3; i++) tri(x, '#f4eedc', X(7.6 + i * 1.8), 3.7, X(8.8 + i * 1.8), 3.6, X(8.2 + i * 1.8), 4.9); }
    else stroke(x, CL, 0.7, S([[17, 2.6], [12, 3.6], [7, 4]]));
    o.hold?.();
    part(x, ell(-0.6, -8, 2.7, 2.7), K.B, { lw: 0.55, fn: x => dot(x, K.D[1], -0.4, -7.6, 1.3, 1.4) });
    part(x, ell(X(18), -0.6, 1.7, 1.4), [o.nose ?? '#0c0a0a', o.nose ?? '#0c0a0a', '#1a1616', '#2a2424', '#3a3434', '#5a5454'], { line: false });
    dot(x, CL, 8.6, -3.4, 1.5, 1.4); dot(x, o.iris ?? '#6a4420', 8.6, -3.4, 0.8, 0.8); dot(x, '#ffffff', 8.9, -3.8, 0.35); stroke(x, K.B[0], 0.8, [[6.4, -5.2], [8.8, -5.6], [11, -4.4]]); });
}
const pawClaws = (x: Ctx, L: readonly (readonly [number, number])[]) => { for (const [px, py] of L) for (let i = 0; i < 4; i++) tri(x, '#141010', px + i * 1.6, py - 0.9, px + i * 1.6 + 1.1, py - 0.7, px + i * 1.6 + 2.4, py + 1.3); };

/** Brown bear: the salmon run. Planted in a rushing river, shoulder hump high, head up with a big red sockeye salmon held crosswise in its jaws, tail still flapping. */
function grizzly(x: Ctx, st: number, s: Spec) { const K = kit(st, s), RED = ['#5a0e10', '#8e1a1a', '#c02a24', '#dc4434', '#ec6a52', '#f8a088'], GRN = ['#1e3a1c', '#2e5a2a', '#44783a', '#5e9650', '#80b470', '#a8d098'];
  quad(x, K, { spine: [[20, 36, 10.4], [31, 33, 12.4], [44, 31, 13], [55, 26, 14], [62, 23, 11.4], [67, 21, 9]], pawR: 4.6, belly: 0.25,
    mark: x => { x.globalAlpha = 0.5; part(x, tube([[20, 28, 4], [34, 23, 5], [48, 19, 5.4], [58, 14, 5], [64, 14, 4]], 1, 1), K.BL, { line: false, flat: true }); x.globalAlpha = 1; },
    tail: [[12, 34, 3.4], [9, 37, 2.6]], tailCap: 1.2, fh: H(30, 42, 32, 4.4), ff: Fo(64, 40, 68, 4.4), nh: H(24, 43, 23, 5.2), nf: Fo(57, 41, 57, 5.4) },
    () => { bearHead(x, K, 69, 18.6, -0.1, 1.2, { open: 0.45 });
      at(x, 90.6, 33, 1.42, 1.05, () => {                                                                                                   // the salmon, across the jaws: red body, green head, forked tail
        part(x, tubeLoop([[-9, 0], [-15, -4.6], [-13, 0], [-15, 4.6]]), RED, { lw: 0.6 });
        part(x, tubeLoop([[-10, 0], [-4, -3.6], [4, -3.8], [8, -2.6], [8, 2.8], [2, 3.8], [-5, 3]]), RED, { lw: 0.65 }); part(x, tubeLoop([[-2, -3.6], [1, -6], [4, -3.6]]), RED, { lw: 0.5 });
        part(x, tubeLoop([[7.4, -2.8], [11, -1.8], [13.6, 0.4], [11, 2.6], [7.4, 3]]), GRN, { lw: 0.6 }); dot(x, '#ffffff', 10.6, -0.6, 0.9); dot(x, CL, 10.8, -0.6, 0.5); });
      for (const [dx, dy] of [[90, 44], [84, 47], [94, 38]] as const) { dot(x, '#16385c', dx, dy, 1.4, 1.8); dot(x, '#eaf6fc', dx, dy, 0.8, 1.2); } });
  surface(x, 51, 6, 90, [[14, 6, -3], [30, 7, -1], [50, 5, 0], [66, 7, 2]], 10); }

/** Cave bear: reared to its full height domed forehead, arms spread with long claws, roaring. */
function caveBear(x: Ctx, st: number, s: Spec) { const K = kit(st, s);
  quad(x, K, { spine: [[42, 48, 12], [45, 39, 13], [50, 30, 13], [55, 22, 12], [59, 16, 9.6], [61, 12, 8]], pawR: 4.8, belly: 0.5,
    tail: [[34, 50, 3.4], [31, 52, 2.6]], tailCap: 1.2,
    fh: { p: [[48, 50, 7.4], [56, 54, 6], [52, 57.4, 4.6]], paw: [57, 59, 0] }, ff: { p: [[60, 22, 6], [71, 22, 4.8], [79, 16, 4]], paw: [81.6, 13.6, -0.8] },
    nh: { p: [[41, 50, 8.6], [50, 55, 6.6], [44, 57.6, 5]], paw: [50, 59, 0] }, nf: { p: [[55, 27, 7.4], [65, 34, 5.8], [74, 31, 4.8]], paw: [77.6, 29.6, -0.4] } },
    () => { claws(x, 83.4, 12, -0.8, 1.6); claws(x, 79.6, 28.8, -0.3, 1.6); pawClaws(x, [[49, 59.4], [56, 59.4]]); bearHead(x, K, 62, 7.6, -0.42, 1.24, { open: 1 }); }); }

/** Polar bear: the leap. Launched off one ice floe for the next, whole body stretched over open black water, huge forepaws reaching, long neck out, roaring. */
function polar(x: Ctx, st: number, s: Spec) { const K = kit(st, s), ICE = ['#4a86b0', '#7ab2d4', '#aed6ee', '#d4ecf8', '#eef8fc', '#ffffff'], SEA = ['#06121e', '#0a1c2e', '#0e2840', '#143654', '#1c486c', '#2a6088'];
  part(x, poly([[-2, 55], [96, 55], [96, 66], [-2, 66]]), SEA, { lw: 0.5, fn: x => { for (let i = 0; i < 7; i++) stroke(x, SEA[5], 0.8, [[30 + i * 6, 58 + (i % 2) * 3], [34 + i * 6, 57.4 + (i % 2) * 3], [38 + i * 6, 58.4 + (i % 2) * 3]], 0.9); } });
  for (const P of [[[-2, 66], [-2, 50], [8, 45], [22, 46], [30, 52], [27, 66]], [[66, 66], [68, 53], [78, 48], [92, 47], [96, 52], [96, 66]]] as Pt[][]) part(x, poly(P), ICE, { lw: 0.65, fn: x => { for (let i = 0; i < 4; i++) line(x, ICE[1], 1, P[2][0] - 4 + i * 6, P[2][1] + 4, P[2][0] - 8 + i * 6, P[2][1] + 18); } });
  quad(x, K, { spine: [[18, 34, 9.6], [28, 30, 11.6], [40, 27, 12.2], [52, 25, 11.4], [61, 22, 9], [69, 18.6, 7.2], [75, 16, 6.2]], pawR: 4.8, belly: 0.3,
    mark: x => { x.globalAlpha = 0.5; stroke(x, K.B[1], 1.1, [[48, 20], [45, 28], [48, 35]]); stroke(x, K.B[1], 1.1, [[28, 25], [24, 33], [26, 40]]); x.globalAlpha = 1; },
    tail: [[10, 34, 3.2], [7, 37, 2.4]], tailCap: 1.2,
    fh: { p: [[24, 36, 6.6], [16, 42, 5.2], [10, 43, 4.2]], paw: [6, 43.6, 3.3] }, ff: { p: [[60, 26, 6.2], [70, 30, 5], [79, 34, 4.2]], paw: [83, 36.6, 0.5] },
    nh: { p: [[20, 38, 7.8], [13, 45, 6], [7, 47.6, 4.8]], paw: [3, 48.6, 3.4] }, nf: { p: [[54, 30, 7.2], [63, 37, 5.6], [72, 42, 4.6]], paw: [76, 44.6, 0.6] } },
    () => { claws(x, 85, 38, 0.6, 1.3); claws(x, 78, 46, 0.7, 1.3); bearHead(x, K, 77, 14.6, -0.08, 1.06, { sn: 1.16, pale: false, iris: '#1a1410', open: 0.8 }); }); }

/** Short-faced bear: the giant that drove other hunters off their kills. Towering on long legs over a picked ribcage, one forepaw planted on it, short broad muzzle snarling. */
function shortFace(x: Ctx, st: number, s: Spec) { const K = kit(st, s), BN = ['#6a6250', '#a09880', '#c8c0a8', '#e2dcc8', '#f2eee0', '#ffffff'];
  quad(x, K, { spine: [[20, 28, 9.6], [31, 25, 11.4], [44, 24, 11.8], [55, 22, 12.6], [63, 21, 10.2], [69, 22, 8.2]], pawR: 4.6, belly: 0.35,
    mark: x => { x.globalAlpha = 0.5; stroke(x, K.B[0], 1.2, [[50, 16], [47, 25], [50, 34]]); stroke(x, K.B[0], 1.2, [[30, 18], [26, 27], [28, 35]]); x.globalAlpha = 1; },
    tail: [[12, 27, 3], [9, 30, 2.2]], tailCap: 1.2,
    pre: () => { stroke(x, BN[0], 3.4, [[62, 57], [78, 55], [93, 56.6]]); stroke(x, BN[4], 2.2, [[62, 57], [78, 55], [93, 56.6]]); for (let i = 0; i < 5; i++) { const rx = 68 + i * 5.4; stroke(x, BN[0], 2.6, [[rx, 56], [rx - 2, 48], [rx + 1.6, 42.6], [rx + 5, 45]]); stroke(x, BN[4], 1.5, [[rx, 56], [rx - 2, 48], [rx + 1.6, 42.6], [rx + 5, 45]]); } },
    fh: H(29, 34, 32, 4.2), ff: { p: [[63, 30, 6], [69, 38, 4.8], [72, 44, 4]], paw: [75, 45.6, 0.2] }, nh: H(24, 35, 22, 5), nf: Fo(56, 32, 55, 5.2) },
    () => { pawClaws(x, [[24, 59.4], [57, 59.4]]); claws(x, 77, 46.4, 0.4, 1.3); bearHead(x, K, 72, 22.6, 0.24, 1.2, { sn: 0.72, open: 0.7 }); }); }

// ---------------------------------------------------------------- terror bird
/** Terror bird: a flightless killer taller than a man, mid-stride on long running legs, neck drawn back to hammer down with a hatchet beak as long as its skull, small useless wings, stiff tail fan. */
function terror(x: Ctx, st: number, s: Spec) { const K = kit(st, s), HORN = ['#5a4410', '#9a7a20', '#c8a430', '#e4c450', '#f2da7a', '#fbeeb0'], SCL = ['#3a3220', '#5e5234', '#82744a', '#a49664', '#c2b684', '#dcd2a8'];
  const feath = (x: Ctx) => { pattern(x, K, 'feathers', -10, -10, 110, 80, 3); };
  const foot = (fx: number, fy: number) => { for (const [dx, dy] of [[8, 0.6], [6, -1.6], [-3.4, 0.4]] as const) { line(x, SCL[0], 2.6, fx, fy, fx + dx, fy + dy); line(x, SCL[3], 1.6, fx, fy, fx + dx, fy + dy); tri(x, CL, fx + dx - 0.4, fy + dy - 1, fx + dx - 0.4, fy + dy + 1, fx + dx + (dx > 0 ? 3.4 : -2.6), fy + dy + 1.2); } };
  const leg = (hip: Pt, heel: Pt, ft: Pt, R: string[]) => { part(x, tube([[heel[0], heel[1], 2], [(heel[0] + ft[0]) / 2 + 0.6, (heel[1] + ft[1]) / 2, 1.8], [ft[0], ft[1], 2]], 0.6, 0.6), SCL, { lw: 0.55, fn: x => { for (let i = 0; i < 6; i++) line(x, SCL[0], 0.6, heel[0] - 3 + (ft[0] - heel[0]) * i / 6, heel[1] + (ft[1] - heel[1]) * i / 6, heel[0] + 3 + (ft[0] - heel[0]) * i / 6, heel[1] + (ft[1] - heel[1]) * i / 6 + 0.6); } }); foot(ft[0], ft[1] + 1);
    part(x, tube([[hip[0], hip[1], 6.4], [(hip[0] + heel[0]) / 2 + 1.6, (hip[1] + heel[1]) / 2, 4.6], [heel[0], heel[1], 2.4]], 0.7, 0.6), R, { lw: 0.6, fn: feath }); };
  leg([44, 28], [59, 39], [66, 54], K.D);
  x.save(); x.translate(0, -9);                                                                                    // far leg, reaching forward
  for (let i = 0; i < 6; i++) part(x, tubeLoop([[21, 30 + i * 1.6], [9 - i * 0.6, 24 + i * 3.4], [7.6 - i * 0.4, 27 + i * 3.4], [20, 33.6 + i * 1.4]]), i % 2 ? K.D : K.B, { lw: 0.45 });   // tail fan
  const body: TubePt[] = [[18, 33, 5], [27, 31, 9.4], [38, 30, 11.6], [48, 28, 10.6], [54, 25, 8]];
  part(x, tube(body, 0.8, 0.7), K.B, { soft: 1.3, lw: 0.65, fn: x => { x.globalAlpha = 0.9; part(x, tube(off(body, -0.7, 0.42), 0.6, 0.6), K.BL, { line: false, flat: true }); x.globalAlpha = 1; feath(x); } });
  part(x, tubeLoop([[26, 26], [36, 23.6], [46, 26], [44, 33], [34, 37], [24, 34]]), K.D, { lw: 0.5, fn: x => { feath(x); for (let i = 0; i < 5; i++) stroke(x, K.D[0], 0.8, [[28 + i * 3.6, 26.6], [27 + i * 3.6, 31], [25.6 + i * 3.6, 35]]); } });   // the small folded wing
  const neck: TubePt[] = [[53, 26, 7], [58, 19, 5.4], [59, 12, 4.4], [56, 5.6, 4]];
  part(x, tube(neck, 0.7, 0.7), K.B, { soft: 1.2, lw: 0.65, fn: x => { x.globalAlpha = 0.9; part(x, tube(off(neck, -0.7, 0.4), 0.6, 0.6), K.BL, { line: false, flat: true }); x.globalAlpha = 1; feath(x); } });
  at(x, 56, 5, 0.34, 0.98, () => {
    for (let i = 0; i < 4; i++) part(x, tubeLoop([[-2, -3 + i * 0.4], [-8 + i, -6.4 + i * 2.4], [-7 + i, -4 + i * 2.4], [-1, -0.6 + i * 0.6]]), K.D, { lw: 0.4 });                               // crest
    part(x, poly([[4, 0.4], [19, 1.6], [16.4, 6.4], [5, 4]]), GAPE, { line: false, flat: true });
    x.save(); x.translate(3, 2); x.rotate(0.3); x.translate(-3, -2);
    part(x, tubeLoop([[1, 1.6], [9, 2.2], [17, 2.4], [18.4, 3.4], [15, 5.2], [7, 5.6], [1, 5]]), HORN, { lw: 0.6 });                                                                              // lower mandible
    x.restore();
    part(x, tubeLoop([[-3.4, -4.6], [1, -6.2], [6, -5.2], [8, -2], [7, 2.4], [1, 4.6], [-3.6, 3]]), K.B, { lw: 0.6, fn: feath });                                                                // skull
    part(x, tubeLoop([[5, -5.6], [11, -7], [18, -5.6], [22.4, -1.6], [23.4, 3.2], [21.6, 6.6], [20, 3.4], [16, 1.6], [9, 1.6], [5.6, 1.4]]), HORN, { lw: 0.65, fn: x => { x.globalAlpha = 0.7; part(x, tubeLoop([[18, -3], [22.6, 0], [22.8, 5], [20.6, 3]]), ['#2a1c08', '#3a280c', '#4a3410', '#5a4014', '#6a4c18', '#7a581c'], { line: false, flat: true }); x.globalAlpha = 1; } });   // the hatchet beak, dark at the hook
    dot(x, CL, 11.6, -3.6, 0.9, 0.6);
    stroke(x, K.B[0], 1.5, [[-0.6, -4.8], [3, -5.6], [6.4, -3.4]]); dot(x, CL, 3.2, -2.6, 2, 1.8); dot(x, '#f0c020', 3.2, -2.6, 1.3, 1.2); dot(x, CL, 3.5, -2.6, 0.6, 0.6);
  });
  x.restore();
  leg([38, 29], [35, 44], [40, 57.6], K.B);                                                                                   // near leg, planted
}

void panda;
export const PLANS: Record<string, (x: Ctx, st: number, s: Spec) => void> = { nile, saltie, gator, deino, sarco, cobra, mamba, retic, anaconda, titan, panda: panda2, grizzly, caveBear, polar, shortFace, terror };
