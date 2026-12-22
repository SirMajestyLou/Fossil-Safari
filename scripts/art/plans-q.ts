// Body plans, part Q: the last plants and fungi, and the chameleon. The full-grown form of each is drawn here for itself alone;
// seedlings and saplings keep their own earlier drawings (a sprout, then a young plant), so the three stages still read as growth.
import type { Ctx } from './lib';
import { rng } from './lib';
import { tube, ell, tubeLoop, part, stroke, line, dot, tri, ramp, type TubePt, type Pt, props, prop } from './geom';
import type { Spec } from './plans-a';
import { plant } from './plans-c';
import { PLANS as HP } from './plans-h';

const CL = '#0c0806';
const SOIL = ['#2a1c10', '#463020', '#624630', '#7e5e42', '#987856', '#b2926c'], SAND = ['#8a7448', '#a89060', '#c4ac7c', '#dcc898', '#ecdcb4', '#f8eed0'], ROCK = ['#2e3034', '#484a4e', '#66686a', '#868886', '#a4a6a2', '#c2c4be'];
props(SOIL, SAND, ROCK, ['#1c140c', '#30231a', '#463426', '#5e4834', '#785e46', '#927858'], ['#6a4a1c', '#8a6426', '#aa8232', '#c8a044', '#e0bc5e', '#f2d884'], ['#6a4a22', '#8a6430', '#a88040', '#c09a56', '#d4b272', '#e6ca92']);
const LEAF = ['#123016', '#1e4a20', '#2e6a2c', '#449040', '#66b25c', '#92d284'], LIME = ['#2a5a14', '#44801e', '#62a82c', '#86c844', '#aee068', '#d4f49a'], BARK = ['#1c140c', '#30231a', '#463426', '#5e4834', '#785e46', '#927858'], WHT = ['#8a8674', '#b4b09c', '#d4d0bc', '#e8e6d6', '#f6f4ea', '#ffffff'];
const at = (x: Ctx, hx: number, hy: number, a: number, k: number, fn: () => void) => { x.save(); x.translate(hx, hy); x.rotate(a); x.scale(k, k); fn(); x.restore(); };
const soil = (x: Ctx, x0: number, x1: number, R = SOIL) => part(x, tubeLoop([[x0, 65], [x0 + 3, 59.4], [(x0 + x1) / 2, 57.6], [x1 - 3, 59.4], [x1, 65]]), R, { lw: 0.55 });
/** a leaf blade from a point: length l along angle a, half-width w, with a midrib */
const blade = (x: Ctx, R: string[], bx: number, by: number, a: number, l: number, w: number) => at(x, bx, by, a, 1, () => part(x, tubeLoop([[0, 0], [l * 0.3, -w], [l * 0.75, -w * 0.7], [l, 0], [l * 0.75, w * 0.7], [l * 0.3, w]]), R, { lw: 0.55, fn: x => line(x, R[0], 0.7, 1, 0, l - 1, 0) }));
/** a feather frond: a curved midrib with paired leaflets that shorten towards the tip */
const frond = (x: Ctx, R: string[], P: Pt[], w: number, n = 9) => { const N = n * 2 + 2, C: Pt[] = [], L: Pt[] = [], Rr: Pt[] = [];
  for (let i = 0; i <= N; i++) { const t = i / N * (P.length - 1), a = Math.min(P.length - 2, Math.floor(t)), u = t - a, m = Math.min(P.length - 1, a + 2), q = (k: 0 | 1) => { const p0 = P[a][k], p1 = P[a + 1][k], p2 = P[m][k]; return a + 1 === m ? p0 + (p1 - p0) * u : (1 - u) * (p0 + (p1 - p0) * u) + u * (p1 + (p2 - p1) * u * 0.5 + (p1 - p0) * u * 0.5); }; C.push([q(0), q(1)]); }
  for (let i = 0; i <= N; i++) { const a = C[Math.max(0, i - 1)], b = C[Math.min(N, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, t = i / N, h = w * 0.5 * Math.sin(Math.min(1, t * 3.4) * 1.57) * (1 - t * 0.78) * (i % 2 ? 1 : 0.62); L.push([C[i][0] + nx * h, C[i][1] + ny * h]); Rr.push([C[i][0] - nx * h, C[i][1] - ny * h]); }
  part(x, tubeLoop([...L, ...Rr.reverse()]), R, { lw: 0.6, fn: x => { for (let i = 1; i < N; i += 2) { const k = Math.min(N, i + 2); line(x, R[0], 0.8, C[i][0], C[i][1], L[k][0], L[k][1]); line(x, R[0], 0.8, C[i][0], C[i][1], Rr[N - k][0], Rr[N - k][1]); } stroke(x, R[5], 1.1, C); } }); };
/** a rounded clump of foliage with a lit top and a few dark leaf nicks */
const clump = (x: Ctx, R: string[], cx: number, cy: number, rx: number, ry: number, seed = 1) => part(x, ell(cx, cy, rx, ry), R, { lw: 0.6, soft: 1.3, fn: x => { const r = rng(seed); for (let i = 0; i < rx * 1.6; i++) { const px = cx - rx + r() * rx * 2, py = cy - ry + r() * ry * 2; stroke(x, R[0], 0.7, [[px - 1.3, py], [px, py + 1.2], [px + 1.3, py]], 0.8); } x.globalAlpha = 0.7; stroke(x, R[5], 1.6, [[cx - rx * 0.5, cy - ry * 0.5], [cx, cy - ry * 0.74], [cx + rx * 0.4, cy - ry * 0.56]]); x.globalAlpha = 1; } });
const young = (x: Ctx, st: number, s: Spec) => ((s as { form?: string }).form ? HP.extra(x, st, s) : plant(x, st, s));
const fly = (x: Ctx, fx: number, fy: number) => { part(x, ell(fx - 1.6, fy - 1.9, 2.2, 1.3, -0.5), ['#6a8a9c', '#94b4c4', '#b8d4e0', '#d4e8f0', '#eaf6fa', '#ffffff'], { lw: 0.4 }); dot(x, CL, fx, fy, 1.7, 1.3); dot(x, '#c02a1a', fx + 1, fy - 0.3, 0.6); };

/** Giant kelp: the underwater forest. Three golden stipes rising from a holdfast on the rock, each hung with ribbon blades and gas floats, swaying in the swell. */
function kelp(x: Ctx, st: number, s: Spec) { if (st < 2) return young(x, st, s); const GO = ramp('#a89028'), DK = ramp('#5a5a1c');
  part(x, tubeLoop([[22, 65], [26, 58], [44, 55], [64, 58], [68, 65]]), ROCK, { lw: 0.6 });
  const stipe = (P: Pt[], R: string[], far: boolean) => { for (let i = 1; i < P.length; i++) { const [px, py] = P[i], k = i % 2 ? 1 : -1; for (const d of [k, -k]) { const a = d > 0 ? -0.5 : 3.6, l = far ? 13 : 16; at(x, px + d * 1.6, py, a, 1, () => { part(x, tubeLoop([[2, 0], [l * 0.4, -3], [l, -1.4], [l + 3, 0.6], [l * 0.5, 2.6]]), R, { lw: 0.55, fn: x => { stroke(x, R[0], 0.7, [[3, 0], [l * 0.5, -0.4], [l, -0.4]]); stroke(x, R[5], 0.7, [[4, -1.4], [l * 0.6, -2]], 0.8); } }); part(x, ell(1, 0, 1.9, 1.5), R.map((c, j) => R[Math.min(5, j + 1)]), { lw: 0.45 }); }); } } stroke(x, CL, 3.2, P); stroke(x, R[2], 1.9, P); };
  stipe([[40, 56], [34, 46], [38, 34], [32, 22], [36, 10], [32, -2]], DK, true); stipe([[52, 56], [58, 44], [54, 32], [60, 20], [56, 8], [60, -6]], DK, true);
  stipe([[46, 56], [44, 46], [48, 35], [44, 24], [48, 12], [45, 0], [48, -10]], GO, false);
  for (let i = 0; i < 5; i++) part(x, tube([[46, 55, 1.7], [38 + i * 4, 58, 1.3], [35 + i * 5, 60.6, 0.9]], 1, 1), DK, { lw: 0.45 });
  at(x, 72, 22, 0, 1, () => { part(x, tubeLoop([[-5, 0], [0, -2.6], [5, 0], [0, 2.6]]), ramp('#e8842a'), { lw: 0.5 }); tri(x, '#e8842a', -4.6, 0, -8, -2.6, -8, 2.6); dot(x, CL, 2.6, -0.6, 0.6); }); }

/** Scale tree: the coal-forest giant. A straight trunk armoured in diamond leaf scars, forking again and again into a crown of grassy tufts with cones at the tips. */
function scaleTree(x: Ctx, st: number, s: Spec) { if (st < 2) return young(x, st, s); const TR = ramp('#5a6a3a'), GR = ramp('#3a7a34');
  soil(x, 22, 70);
  const tuft = (tx: number, ty: number, a: number) => { for (let i = -3; i <= 3; i++) { const b = a + i * 0.3; const P: Pt[] = [[tx, ty], [tx + Math.cos(b) * 6, ty + Math.sin(b) * 6], [tx + Math.cos(b) * 9, ty + Math.sin(b) * 9 + 3.4]]; stroke(x, CL, 1.9, P); stroke(x, GR[3 + (i & 1)], 1, P); } part(x, ell(tx + Math.cos(a) * 3, ty + Math.sin(a) * 3, 1.7, 2.6, a + 1.57), ramp('#a8823a'), { lw: 0.45 }); };
  const br = (P: TubePt[]) => part(x, tube(P, 1, 1), TR, { lw: 0.6, fn: x => { for (let i = 0; i < 30; i++) dot(x, TR[0], 20 + (i * 7) % 52, -14 + (i * 5) % 34, 0.6); } });
  for (const [a, b, c] of [[[46, 14], [34, 6], [24, -2]], [[46, 14], [58, 6], [68, -2]], [[38, 8], [34, -2], [36, -10]], [[54, 8], [58, -2], [56, -10]], [[34, 6], [26, 6], [18, 4]], [[58, 6], [66, 6], [74, 4]]] as Pt[][]) br([[a[0], a[1], 2.9], [b[0], b[1], 2.3], [c[0], c[1], 1.7]]);
  for (const [tx, ty, a] of [[24, -2, -2.2], [68, -2, -0.9], [36, -10, -1.7], [56, -10, -1.4], [18, 4, -2.8], [74, 4, -0.3], [46, 4, -1.57]] as const) tuft(tx, ty, a);
  part(x, tube([[46, 60, 5.6], [46, 40, 4.6], [46, 14, 3.6]], 0.4, 1), TR, { lw: 0.7, fn: x => { for (let r = 0; r < 16; r++) for (let c = 0; c < 4; c++) { const px = 40.6 + c * 3.4 + (r % 2) * 1.7, py = 14 + r * 3; stroke(x, TR[0], 0.8, [[px - 1.6, py], [px, py - 1.5], [px + 1.6, py], [px, py + 1.5], [px - 1.6, py]]); dot(x, TR[5], px, py, 0.4); } } });
  for (const k of [-1, 1]) part(x, tube([[46 + k * 3, 57, 2.6], [46 + k * 9, 59, 2], [46 + k * 15, 60, 1.3]], 1, 1), TR, { lw: 0.5 }); }

/** Tree fern: the living umbrella. A shaggy fibrous trunk crowned with arching fronds metres long, a new fiddlehead uncurling at the centre. */
function treeFern(x: Ctx, st: number, s: Spec) { if (st < 2) return young(x, st, s); const TR = ramp('#4a3220');
  soil(x, 24, 68);
  frond(x, LEAF.map((c, i) => LEAF[Math.max(0, i - 1)]), [[46, 18], [34, 6], [20, 4], [8, 12]], 9, 8); frond(x, LEAF.map((c, i) => LEAF[Math.max(0, i - 1)]), [[46, 18], [58, 6], [72, 4], [84, 12]], 9, 8);
  part(x, tube([[45, 60, 5], [46, 40, 4.2], [46, 18, 3.6]], 0.4, 1), TR, { lw: 0.7, fn: x => { const r = rng(4); for (let i = 0; i < 70; i++) { const px = 40 + r() * 12, py = 16 + r() * 44; line(x, i % 3 ? TR[0] : '#c88a4a', 0.7, px, py, px + (r() - 0.5) * 2, py + 3.4); } } });
  frond(x, LIME, [[46, 18], [36, 10], [22, 14], [12, 26]], 10, 8); frond(x, LIME, [[46, 18], [56, 10], [70, 14], [80, 26]], 10, 8); frond(x, LIME, [[46, 18], [42, 2], [32, -8], [22, -8]], 9, 7); frond(x, LIME, [[46, 18], [50, 2], [60, -8], [70, -8]], 9, 7);
  const sp: Pt[] = []; for (let t = 0; t < 7; t += 0.4) sp.push([46 + Math.cos(t) * (3.4 - t * 0.44), 8 + Math.sin(t) * (3.4 - t * 0.44)]); stroke(x, CL, 2.6, [[46, 18], [46, 12], ...sp]); stroke(x, '#c88a4a', 1.4, [[46, 18], [46, 12], ...sp]); }

/** Death cap: the quiet killer. A smooth olive cap over white gills, a torn skirt on the stem and the tell-tale sac at its base, half hidden in the leaf litter. */
function deathCap(x: Ctx, st: number, s: Spec) { if (st < 2) return young(x, st, s); const CAP = ramp('#8a9a4a'), LIT = ramp('#8a5a2a');
  soil(x, 16, 76); for (const [lx, ly, a] of [[22, 58, 0.3], [34, 60, -0.2], [62, 59, 0.2], [72, 58, -0.4]] as const) blade(x, LIT, lx, ly, a, 9, 2.6);
  const one = (cx: number, base: number, k: number, tilt: number) => at(x, cx, base, tilt, k, () => {
    part(x, tubeLoop([[-6, 0], [-7, -6], [-3, -10], [3, -10], [7, -6], [6, 0], [0, 2]]), WHT, { lw: 0.6, fn: x => { stroke(x, WHT[0], 0.8, [[-6, -6], [-2, -8], [3, -7], [6.6, -5]]); } });
    part(x, tube([[0, -4, 3.4], [0.6, -20, 2.9], [0, -34, 2.6]], 0.4, 0.4), WHT, { lw: 0.6, fn: x => { for (let i = 0; i < 6; i++) stroke(x, WHT[1], 0.7, [[-2.6, -8 - i * 4], [0, -9.4 - i * 4], [2.6, -8 - i * 4]], 0.8); } });
    part(x, tubeLoop([[-3.4, -30], [3.4, -30], [6.6, -23], [2, -25], [0, -22], [-2.6, -25], [-6.6, -23]]), WHT, { lw: 0.55 });
    part(x, tubeLoop([[-17, -33], [17, -33], [10, -30], [0, -29], [-10, -30]]), WHT, { lw: 0.55, fn: x => { for (let i = -7; i <= 7; i++) line(x, WHT[0], 0.7, i * 2.2, -33.4, i * 1.4, -29.4); } });
    part(x, tubeLoop([[-18, -33], [-16, -41], [-8, -47], [0, -48.6], [8, -47], [16, -41], [18, -33], [0, -31.6]]), CAP, { lw: 0.7, soft: 1.4, fn: x => { x.globalAlpha = 0.5; for (let i = -5; i <= 5; i++) line(x, CAP[0], 0.7, i * 0.6, -48, i * 3.4, -33); x.globalAlpha = 0.8; stroke(x, '#e8f0b0', 2.2, [[-10, -42], [-3, -46], [5, -46]]); x.globalAlpha = 1; } }); });
  one(40, 59, 1, 0); one(66, 59.6, 0.48, 0.22); }

/** Zombie-ant fungus: the puppet master. A dead carpenter ant, eye shut, still locked by its jaws to the edge of a leaf, white fungus pushing out at its joints and the stalk burst from the back of its head and raining spores. */
function zombieAnt(x: Ctx, st: number, s: Spec) { if (st < 2) return young(x, st, s); const ANT = ramp('#6e3220'), ST = ramp('#e8e0c8'), HD = ramp('#d8703a');
  prop(() => part(x, tubeLoop([[-2, 60], [10, 53], [40, 51], [66, 53], [82, 58], [66, 64], [30, 65], [8, 64]]), LEAF, { lw: 0.7, soft: 1.2, fn: x => { stroke(x, LEAF[5], 1.3, [[0, 59], [40, 57], [80, 58]]); for (let i = 0; i < 8; i++) { line(x, LEAF[0], 0.8, 8 + i * 9, 58, 14 + i * 9, 52); line(x, LEAF[0], 0.8, 8 + i * 9, 59, 13 + i * 9, 64); } } }));
  const leg = (P: Pt[], far: boolean) => { stroke(x, CL, 3.6, P); stroke(x, ANT[far ? 1 : 3], 2, P); };
  leg([[40, 42], [32, 30], [26, 53]], true); leg([[44, 42], [46, 30], [50, 53]], true); leg([[48, 42], [58, 32], [66, 50]], true);
  part(x, ell(20, 38, 13, 9.6, -0.12), ANT, { lw: 0.75, soft: 1.4, fn: x => { for (let i = 0; i < 4; i++) stroke(x, ANT[0], 1.3, [[12 + i * 5.4, 30], [10.6 + i * 5.4, 38], [12 + i * 5.4, 47]]); x.globalAlpha = 0.85; stroke(x, '#f0a070', 1.9, [[12, 33], [20, 30], [28, 32]]); x.globalAlpha = 1; } });
  part(x, ell(33.4, 41, 2.9, 2.6), ANT, { lw: 0.55 }); part(x, tubeLoop([[35, 40], [40, 34], [48, 35], [52, 41], [48, 46], [40, 46]]), ANT, { lw: 0.7, fn: x => { x.globalAlpha = 0.8; stroke(x, '#f0a070', 1.5, [[39, 37], [46, 37]]); x.globalAlpha = 1; } });
  part(x, tubeLoop([[52, 38], [58, 33], [66, 35], [69, 42], [66, 49], [58, 49], [53, 45]]), ANT, { lw: 0.75, soft: 1.2 }); part(x, ell(62, 40, 2.9, 2.6), ANT.map((c, i) => ANT[Math.max(0, i - 2)]), { lw: 0.5 }); stroke(x, CL, 1.5, [[59.4, 40], [62, 41.6], [64.6, 40]]);
  tri(x, CL, 64, 47, 70, 46, 69, 54.6); tri(x, CL, 60, 48, 64, 48, 65, 54.6); for (const P of [[[66, 36], [74, 36], [78, 46]], [[64, 35], [72, 31], [77, 39]]] as Pt[][]) { stroke(x, CL, 2.2, P); stroke(x, ANT[3], 1, P); }
  leg([[38, 44], [28, 34], [20, 54]], false); leg([[44, 45], [42, 33], [42, 54]], false); leg([[49, 44], [56, 36], [60, 53]], false);
  for (const [fx, fy] of [[33.4, 39], [28, 34], [42, 33], [56, 36], [50, 45]] as const) { dot(x, CL, fx, fy, 1.6); dot(x, '#f2ecd8', fx, fy, 1); }
  part(x, tube([[55, 35, 2], [50, 20, 1.7], [54, 6, 1.5], [60, -4, 1.4]], 1, 1), ST, { lw: 0.6 }); part(x, ell(56.6, 2, 4.2, 6, 0.5), HD, { lw: 0.7, fn: x => { for (let i = 0; i < 8; i++) dot(x, HD[0], 54 + (i % 3) * 2, -2 + i * 1.1, 0.6); x.globalAlpha = 0.85; stroke(x, '#fbd0a0', 1.2, [[54.6, -1], [56, -3]]); x.globalAlpha = 1; } });
  const r = rng(5); for (let i = 0; i < 12; i++) { const px = 62 + r() * 22, py = -4 + r() * 24; dot(x, CL, px, py, 1.5); dot(x, '#f8e8a0', px, py, 0.9); } }

/** Strangler fig: the slow assassin. A cage of roots that has swallowed its host tree whole, hollow where the victim rotted away, spreading a dark crown above. */
function strangler(x: Ctx, st: number, s: Spec) { if (st < 2) return young(x, st, s); const RT = ramp('#8a7a62');
  soil(x, 10, 82);
  for (const [cx, cy, rx, ry, sd] of [[26, 12, 14, 9, 1], [64, 10, 15, 10, 2], [44, 2, 18, 11, 3]] as const) clump(x, LEAF, cx, cy, rx, ry, sd);
  for (const hx of [20, 30, 62, 72]) { line(x, CL, 1.7, hx, 16, hx + 1, 40 + (hx % 7)); line(x, RT[3], 0.8, hx, 16, hx + 1, 40 + (hx % 7)); }
  part(x, tubeLoop([[38, 58], [40, 20], [50, 20], [52, 58]]), ['#0a0806', '#120e0a', '#1a140e', '#221a12', '#2a2016', '#32261a'], { lw: 0.5, flat: true });
  const root = (P: TubePt[]) => part(x, tube(P, 1, 0.9), RT, { lw: 0.6, fn: x => { x.globalAlpha = 0.7; stroke(x, RT[0], 0.7, P.map(p => [p[0] + 0.6, p[1]] as Pt)); x.globalAlpha = 1; } });
  root([[36, 14, 3.4], [34, 30, 3], [30, 46, 3.2], [22, 59, 3.4]]); root([[54, 14, 3.4], [56, 30, 3], [60, 46, 3.2], [68, 59, 3.4]]); root([[45, 12, 3], [47, 30, 2.4], [43, 46, 2.4], [45, 59, 3]]);
  root([[35, 24, 1.9], [44, 30, 1.7], [56, 26, 1.9]]); root([[33, 38, 1.9], [44, 42, 1.7], [58, 38, 1.9]]); root([[32, 50, 1.9], [44, 52, 1.7], [59, 50, 1.9]]);
  for (const k of [-1, 1]) root([[45 + k * 16, 54, 2.6], [45 + k * 26, 58, 2], [45 + k * 34, 60, 1.3]]);
  clump(x, LEAF, 45, 12, 12, 7, 5); }

/** Giant pitcher plant: the hanging trap. Red-veined pitchers big enough to drown a rat, each under its own lid, dangling from the tips of the leaves. */
function pitcher(x: Ctx, st: number, s: Spec) { if (st < 2) return young(x, st, s); const PT = ramp('#8aa23a'), RD = ramp('#a02a34');
  soil(x, 22, 70);
  stroke(x, CL, 3, [[46, 58], [44, 40], [46, 20], [44, 4]]); stroke(x, LEAF[3], 1.7, [[46, 58], [44, 40], [46, 20], [44, 4]]);
  for (const [by, a, l] of [[46, -2.6, 22], [34, -0.5, 24], [22, -2.7, 20], [10, -0.4, 20], [4, -1.7, 12]] as const) blade(x, LEAF, 45, by, a, l, 4.2);
  const pit = (tx: number, ty: number, k: number, from: Pt) => { const P: Pt[] = [from, [(from[0] + tx) / 2, Math.min(from[1], ty) - 3], [tx, ty]]; stroke(x, CL, 1.9, P); stroke(x, LEAF[4], 0.9, P);
    at(x, tx, ty, 0, k, () => { part(x, tubeLoop([[-5, 2], [-6, 14], [-4, 24], [2, 27], [6, 22], [6, 12], [5, 2]]), PT, { lw: 0.65, soft: 1.2, fn: x => { for (let i = 0; i < 5; i++) stroke(x, RD[2], 1.1, [[-4 + i * 2.4, 4], [-5 + i * 2.6, 14], [-3 + i * 2.2, 25]], 0.9); const r = rng(tx | 0); for (let i = 0; i < 10; i++) dot(x, RD[1], -5 + r() * 10, 4 + r() * 20, 0.8); } });
      part(x, ell(0, 2, 5.6, 2.4), ['#1a0608', '#2a0a0e', '#3a0e14', '#4a121a', '#5a1620', '#6a1a26'], { lw: 0.55 }); part(x, ell(0, 2, 6.2, 2.9), RD, { lw: 0.5, fn: x => part(x, ell(0, 2.2, 4, 1.5), ['#1a0608', '#1a0608', '#2a0a0e', '#2a0a0e', '#3a0e14', '#3a0e14'], { line: false, flat: true }) });
      part(x, tubeLoop([[-5, 0], [-3, -7], [4, -8], [7, -3], [3, -1]]), PT, { lw: 0.55, fn: x => stroke(x, RD[2], 0.9, [[-3, -2], [1, -6], [5, -4]]) }); }); };
  pit(18, 26, 1.05, [26, 36]); pit(72, 24, 1.2, [66, 22]); pit(28, 4, 0.7, [28, 12]); fly(x, 80, 18); }

/** Giant pitcher plant, second design: a full rosette of long strap leaves, each one ending in a tendril that carries a modest red-lipped pitcher, the way the real plant holds them. */
function pitcher2(x: Ctx, st: number, s: Spec) { if (st < 2) return young(x, st, s); const PT = ramp('#9ab03a'), RD = ramp('#a02a34'), DK = LEAF.map((c, i) => LEAF[Math.max(0, i - 1)]);
  soil(x, 18, 74);
  const pit = (tx: number, ty: number, k: number) => at(x, tx, ty, 0, k, () => { part(x, tubeLoop([[-4.6, 2], [-6, 12], [-4.6, 21], [1, 24], [5.6, 20], [6, 11], [4.6, 2]]), PT, { lw: 0.7 / k, soft: 1.2, fn: x => { for (let i = 0; i < 2; i++) stroke(x, RD[2], 2.4, [[-2.4 + i * 4.6, 6], [-3 + i * 5.4, 13], [-1.6 + i * 4, 22]], 0.95); } });
    part(x, ell(0, 2, 5.8, 2.7), RD, { lw: 0.6 / k, fn: x => part(x, ell(0, 2.3, 3.6, 1.4), ['#1a0608', '#1a0608', '#2a0a0e', '#2a0a0e', '#3a0e14', '#3a0e14'], { line: false, flat: true }) });
    part(x, tubeLoop([[-4.6, 0], [-2.6, -6.6], [4, -7.4], [6.6, -3], [3, -1]]), PT, { lw: 0.6 / k, fn: x => stroke(x, RD[2], 1.1, [[-2.6, -2], [1, -5.6], [4.6, -4]]) }); });
  /** the solid red pitcher tried on 2026-12-22 and turned down ("revert to older design"); kept for reference */
  const BODY = ramp('#b8343c'), LIP = ['#7a8a14', '#a4b41e', '#c8d82e', '#e0ec52', '#f0f884', '#fbffc0'];
  const pitRed = (tx: number, ty: number, k: number) => at(x, tx, ty, 0, k, () => { part(x, tubeLoop([[-4.4, 2], [-5, 9], [-6.6, 16], [-5, 23], [0.6, 26], [6, 22], [6.6, 15], [5, 9], [4.4, 2]]), BODY, { lw: 0.75 / k, soft: 1.3 }); part(x, ell(0, 2, 6.6, 3.4), LIP, { lw: 0.65 / k }); }); void pitRed;
  const S: Pt[] = [[46, 58], [44.6, 44], [47.4, 30], [44.6, 16], [47.4, 2], [46, -10]]; stroke(x, CL, 3.4, S); stroke(x, LIME[2], 2, S);
  const leaf = (by: number, d: number, k: number, l = 27) => { const a = d > 0 ? -0.24 : -2.9, tx = 46 + Math.cos(a) * l, ty = by + Math.sin(a) * l; blade(x, LEAF, 46, by, a, l, 4.8);
    const px = tx + d * 3.4, T: Pt[] = [[tx - d, ty], [px, ty - 1], [px + d * 1.6, ty + 3], [px, ty + 6]]; stroke(x, CL, 2.2, T); stroke(x, LIME[3], 1.1, T); pit(px, ty + 6 + 7.4 * k, k); };
  leaf(42, 1, 0.64, 20); leaf(30, -1, 0.64, 28); leaf(18, 1, 0.64, 30); leaf(6, -1, 0.64, 19); leaf(-6, 1, 0.6, 21);
  blade(x, LIME, 46, -10, -2.2, 10, 2.6); blade(x, LIME, 46, -10, -1.2, 8, 2.2); blade(x, DK, 46, 56, -2.95, 16, 3.6); blade(x, DK, 46, 56, -0.2, 14, 3.4); }

/** Monkey puzzle: the dinosaur's tree. A ringed pillar of a trunk lifting an umbrella of upswept branches, every one sheathed in sharp overlapping scale leaves. */
function monkey(x: Ctx, st: number, s: Spec) { if (st < 2) return young(x, st, s); const TR = ramp('#5a4a3e'), GR = ramp('#1e5a2e');
  soil(x, 26, 66);
  const arm = (P: Pt[]) => { part(x, tube(P.map((p, i) => [p[0], p[1], 3.4 - i * 0.5] as TubePt), 1, 1), GR, { lw: 0.6, fn: x => { for (let i = 0; i < 40; i++) { const px = 4 + (i * 13) % 84, py = -14 + (i * 7) % 34; stroke(x, GR[0], 0.7, [[px - 1.4, py + 1], [px, py - 1], [px + 1.4, py + 1]]); } } }); const e = P[P.length - 1]; for (let i = -1; i <= 1; i++) tri(x, CL, e[0] - 1.6, e[1] + i * 1.4, e[0] + 1.6, e[1] + i * 1.4, e[0] + (e[0] < 46 ? -3 : 3), e[1] - 3 + i); };
  for (const k of [-1, 1]) { const X = (v: number) => 46 + k * v; arm([[X(0), 8], [X(14), 10], [X(26), 4], [X(34), -6]]); arm([[X(0), 4], [X(12), 2], [X(20), -6], [X(24), -14]]); arm([[X(0), 12], [X(14), 18], [X(28), 16], [X(38), 8]]); }
  arm([[46, 6], [46, -4], [44, -12], [46, -18]]);
  part(x, tube([[46, 60, 4.2], [46, 36, 3.4], [46, 10, 2.9]], 0.4, 1), TR, { lw: 0.7, fn: x => { for (let i = 0; i < 13; i++) stroke(x, TR[0], 0.9, [[41, 14 + i * 3.6], [46, 15.4 + i * 3.6], [51, 14 + i * 3.6]]); x.globalAlpha = 0.6; line(x, TR[5], 1, 44, 12, 44, 58); x.globalAlpha = 1; } });
  part(x, ell(57, 11, 3.6, 4.4), ramp('#6a8a3a'), { lw: 0.55, fn: x => { for (let i = 0; i < 4; i++) line(x, '#2a3a14', 0.6, 54, 8 + i * 2, 60, 9 + i * 2); } }); }

/** Fly agaric: the fairy-tale toadstool. A scarlet cap studded with white warts, white gills and a frilled skirt, with a button of a younger one pushing up beside it. */
function agaric(x: Ctx, st: number, s: Spec) { if (st < 2) return young(x, st, s); const RD = ramp('#d0241a'), GRS = ramp('#3a7a30');
  soil(x, 14, 78); for (let i = 0; i < 12; i++) { const gx = 16 + i * 5.4; line(x, CL, 1.6, gx, 59, gx + (i % 3 - 1) * 2, 52 - (i % 2) * 2); line(x, GRS[4], 0.8, gx, 59, gx + (i % 3 - 1) * 2, 52 - (i % 2) * 2); }
  part(x, tube([[70, 58, 3], [70.4, 52, 2.6]], 0.4, 0.4), WHT, { lw: 0.55 }); part(x, ell(70.4, 48, 6, 5.6), RD, { lw: 0.65, soft: 1.2, fn: x => { for (const [wx, wy] of [[67, 46], [72, 45], [70, 50], [74, 49]] as const) dot(x, '#fffdf4', wx, wy, 1.1); } });
  part(x, tubeLoop([[35, 58], [34, 54], [38, 50], [46, 50], [50, 54], [49, 58]]), WHT, { lw: 0.6, fn: x => { for (let i = 0; i < 4; i++) stroke(x, WHT[1], 0.8, [[35, 52 + i * 1.7], [42, 53 + i * 1.7], [49, 52 + i * 1.7]]); } });
  part(x, tube([[42, 54, 3.9], [42.6, 38, 3.3], [42, 22, 3]], 0.4, 0.4), WHT, { lw: 0.6, fn: x => { for (let i = 0; i < 7; i++) stroke(x, WHT[1], 0.7, [[39, 46 - i * 3.4], [42, 44.6 - i * 3.4], [45, 46 - i * 3.4]]); } });
  part(x, tubeLoop([[38, 27], [46, 27], [50, 34], [45, 32], [42, 35], [39, 32], [34, 34]]), WHT, { lw: 0.55 });
  part(x, tubeLoop([[19, 22], [65, 22], [54, 26], [42, 27], [30, 26]]), WHT, { lw: 0.55, fn: x => { for (let i = -9; i <= 9; i++) line(x, WHT[0], 0.7, 42 + i * 2.4, 21.6, 42 + i * 1.4, 26.6); } });
  part(x, tubeLoop([[17, 22], [19, 10], [28, 1], [42, -2], [56, 1], [65, 10], [67, 22], [42, 24]]), RD, { lw: 0.75, soft: 1.5, fn: x => { x.globalAlpha = 0.8; stroke(x, '#f8906a', 2.4, [[26, 8], [36, 2.6], [48, 2.6]]); x.globalAlpha = 1;
    for (const [wx, wy, r] of [[25, 14, 2.2], [33, 6, 1.9], [43, 3, 2.1], [53, 7, 1.9], [60, 15, 2.2], [38, 14, 2.4], [49, 14, 2.2], [30, 20, 1.7], [44, 20.6, 1.9], [57, 20, 1.6], [22, 20.6, 1.3]] as const) { part(x, ell(wx, wy, r, r * 0.8), WHT, { lw: 0.4 }); } } }); }

/** Coast redwood: the tallest thing alive. A red furrowed column rising past the frame, bare for most of its height, with tiers of drooping needles and fog round its top. */
function redwood(x: Ctx, st: number, s: Spec) { if (st < 2) return young(x, st, s); const BK = ramp('#a03c20'), ND = ramp('#1e5a2c'), FAR = ND.map((c, i) => ND[Math.max(0, i - 1)]);
  soil(x, 20, 76); for (const k of [-1, 1]) frond(x, LIME, [[46 + k * 14, 59], [46 + k * 20, 51], [46 + k * 28, 52]], 6, 4);
  const tier = (cx: number, y: number, w: number, R: string[]) => { for (const k of [-1, 1]) part(x, tubeLoop([[cx, y - 2], [cx + k * w * 0.5, y - 3.4], [cx + k * w, y + 3], [cx + k * w * 0.9, y + 8], [cx + k * w * 0.5, y + 4.6], [cx + k * 2, y + 7]]), R, { lw: 0.6, fn: x => { for (let i = 0; i < 5; i++) line(x, R[0], 0.9, cx + k * (3 + i * w / 6), y - 1, cx + k * (4 + i * w / 6), y + 7); x.globalAlpha = 0.8; stroke(x, R[5], 1.3, [[cx + k * 3, y - 1], [cx + k * w * 0.6, y - 1.6]]); x.globalAlpha = 1; } }); };
  part(x, tube([[70, 60, 3.6], [70, 20, 2.6], [70, -8, 1.4]], 0.4, 1), BK.map((c, i) => BK[Math.max(0, i - 1)]), { lw: 0.6 }); for (let i = 0; i < 3; i++) tier(70, -6 + i * 10, 6 + i * 2.4, FAR);
  for (let i = 0; i < 4; i++) tier(46, -30 + i * 11, 10 + i * 4, FAR);
  part(x, tube([[46, 60, 8], [46, 34, 6], [46, 0, 4.4], [46, -32, 2]], 0.4, 1), BK, { lw: 0.75, fn: x => { for (let i = 0; i < 6; i++) stroke(x, BK[0], 1.1, [[40 + i * 2.4, 60], [41.4 + i * 1.9, 24], [43.6 + i * 1, -20]]); x.globalAlpha = 0.8; stroke(x, '#f0a070', 1.6, [[42, 58], [43.4, 24], [44.6, -10]]); x.globalAlpha = 1; } });
  for (let i = 0; i < 4; i++) tier(46, -25 + i * 11, 8 + i * 3.4, ND);
  part(x, tubeLoop([[46, -44], [41, -32], [46, -28], [51, -32]]), ND, { lw: 0.55 });
  for (const k of [-1, 1]) part(x, tube([[46 + k * 6, 56, 4], [46 + k * 13, 59.6, 2.4]], 1, 1), BK, { lw: 0.55 }); }

/** Coconut palm: the castaway's tree. A ringed trunk leaning out over the sand, a fountain of feather fronds and a heavy cluster of nuts underneath. */
function palm(x: Ctx, st: number, s: Spec) { if (st < 2) return young(x, st, s); const TR = ramp('#8a7458'), NUT = ramp('#6a4a22');
  part(x, tubeLoop([[4, 65], [8, 59.4], [40, 57.6], [76, 59.4], [80, 65]]), SAND, { lw: 0.55 });
  const top: Pt = [56, 6];
  for (const P of [[[56, 6], [40, -6], [24, -4], [12, 8]], [[56, 6], [72, -6], [86, -2], [94, 12]], [[56, 6], [50, -12], [40, -20], [30, -20]]] as Pt[][]) frond(x, LEAF.map((c, i) => LEAF[Math.max(0, i - 1)]), P, 9, 9);
  part(x, tube([[28, 60, 4.4], [32, 44, 3.6], [42, 24, 3.2], [56, 6, 3]], 0.4, 1), TR, { lw: 0.7, fn: x => { for (let i = 0; i < 14; i++) { const t = i / 14, px = 28 + t * t * 28 + t * 2, py = 58 - t * 52; stroke(x, TR[0], 0.9, [[px - 4, py - 1], [px, py], [px + 4, py - 1.6]]); } } });
  for (const [nx, ny] of [[53, 11], [58, 12], [55.6, 15], [61, 9]] as const) part(x, ell(nx, ny, 3, 3.2), NUT, { lw: 0.55, fn: x => dot(x, NUT[5], nx - 0.8, ny - 1, 0.7) });
  for (const P of [[[56, 6], [44, 2], [30, 8], [20, 22]], [[56, 6], [70, 2], [82, 10], [88, 24]], [[56, 6], [62, -10], [72, -18], [82, -18]], [[56, 6], [52, 14], [44, 24], [38, 36]], [[56, 6], [64, 14], [70, 26], [72, 38]]] as Pt[][]) frond(x, LIME, P, 9, 9);
  part(x, ell(top[0], top[1], 3, 2.6), TR, { lw: 0.5 }); part(x, ell(66, 56, 3.4, 3.6), NUT, { lw: 0.55, fn: x => { dot(x, CL, 67, 55, 0.5); dot(x, CL, 65.4, 55.4, 0.5); } }); }

/** Giant sequoia: the largest living thing. A cinnamon trunk as wide as a house, flared at the foot and scarred black by old fires, with heavy rounded boughs high above. */
function sequoia(x: Ctx, st: number, s: Spec) { if (st < 2) return young(x, st, s); const BK = ramp('#b05a2c'), ND = ramp('#2a6a3a');
  soil(x, 12, 80);
  for (const [cx, cy, rx, ry, sd] of [[30, -6, 12, 7, 1], [62, -8, 13, 8, 2], [46, -18, 13, 9, 3]] as const) clump(x, ND.map((c, i) => ND[Math.max(0, i - 1)]), cx, cy, rx, ry, sd);
  for (const [bx, by, tx, ty] of [[40, 10, 26, 4], [52, 6, 68, -2], [42, -2, 32, -10]] as const) part(x, tube([[bx, by, 2.6], [tx, ty, 1.7]], 1, 1), BK, { lw: 0.55 });
  part(x, tubeLoop([[26, 60], [32, 52], [36, 30], [39, 0], [42, -20], [50, -20], [53, 0], [56, 30], [60, 52], [66, 60]]), BK, { lw: 0.75, soft: 1.5, fn: x => { for (let i = 0; i < 7; i++) stroke(x, BK[0], 1.1, [[30 + i * 5.4, 60], [35 + i * 3.6, 30], [40.6 + i * 1.7, -18]]); x.globalAlpha = 0.75; stroke(x, '#f0a878', 1.6, [[36, 54], [39.6, 28], [42, 0]]); x.globalAlpha = 1; } });
  part(x, tubeLoop([[42, 60], [43, 48], [46, 40], [49, 48], [50, 60]]), ['#060404', '#0e0a08', '#16100c', '#1e1610', '#261c14', '#2e2218'], { lw: 0.5, flat: true });
  for (const [cx, cy, rx, ry, sd] of [[24, 4, 11, 6.6, 4], [70, 0, 12, 7, 5], [34, -12, 10, 6, 6], [58, -16, 11, 6.6, 7], [46, -28, 12, 8, 8]] as const) clump(x, ND, cx, cy, rx, ry, sd);
  for (const k of [-1, 1]) frond(x, LIME, [[46 + k * 24, 59], [46 + k * 28, 53], [46 + k * 33, 52]], 4.6, 4); }

/** Baobab: the upside-down tree. A swollen grey bottle of a trunk storing a season of water, with a crown of stubby branches like roots in the air and velvet fruit hanging down. */
function baobab(x: Ctx, st: number, s: Spec) { if (st < 2) return young(x, st, s); const TR = ramp('#9a8a7a'), FR = ramp('#8a9a4a');
  part(x, tubeLoop([[6, 65], [10, 59.4], [46, 57.6], [82, 59.4], [86, 65]]), ['#6a4a22', '#8a6430', '#a88040', '#c09a56', '#d4b272', '#e6ca92'], { lw: 0.55 });
  const br = (P: Pt[], w: number) => { part(x, tube(P.map((p, i) => [p[0], p[1], w * (1 - i * 0.28)] as TubePt), 1, 1), TR, { lw: 0.6 }); const e = P[P.length - 1]; clump(x, LEAF, e[0], e[1] - 2, 5.6, 3.6, e[0] | 0); };
  br([[38, 12], [28, 6], [16, 6]], 3.6); br([[54, 12], [64, 6], [76, 6]], 3.6); br([[40, 8], [34, -4], [26, -10]], 3.4); br([[52, 8], [58, -4], [66, -10]], 3.4); br([[46, 6], [46, -6], [44, -16]], 3.4); br([[36, 14], [24, 16], [14, 20]], 3); br([[56, 14], [68, 16], [78, 20]], 3);
  part(x, tubeLoop([[30, 60], [28, 44], [30, 26], [36, 12], [46, 8], [56, 12], [62, 26], [64, 44], [62, 60], [46, 58]]), TR, { lw: 0.75, soft: 1.6, fn: x => { for (let i = 0; i < 6; i++) stroke(x, TR[0], 1.1, [[32 + i * 5.6, 60], [31 + i * 5.8, 40], [35 + i * 4.4, 14]]); x.globalAlpha = 0.75; stroke(x, TR[5], 2.2, [[33, 50], [33, 30], [38, 16]]); x.globalAlpha = 1; } });
  for (const k of [-1, 1]) part(x, tube([[46 + k * 14, 56, 4], [46 + k * 22, 59, 2.6]], 1, 1), TR, { lw: 0.55 });
  for (const [fx, fy] of [[22, 24], [70, 26], [30, 0]] as const) { line(x, CL, 1.4, fx, fy - 7, fx, fy - 2); part(x, ell(fx, fy, 2.4, 3.9), FR, { lw: 0.5 }); } }

/** Baobab, second design: the tree of life in the dry season. A huge squat trunk, folded and scarred, wider than it is tall to the shoulder, under a flat crown of bare forking limbs like roots in the sky. */
function baobab2(x: Ctx, st: number, s: Spec) { if (st < 2) return young(x, st, s); const TR = ramp('#a88c78'), FAR = TR.map((c, i) => TR[Math.max(0, i - 1)]), FR = ramp('#9aa84a'), DRY = ['#6a4a1c', '#8a6426', '#aa8232', '#c8a044', '#e0bc5e', '#f2d884'];
  part(x, tubeLoop([[0, 65], [4, 59.4], [46, 57.4], [88, 59.4], [92, 65]]), DRY, { lw: 0.55 });
  const limb = (R: string[], bx: number, by: number, a: number, l: number, w: number, d: number, bend: number) => { const mx = bx + Math.cos(a + bend) * l * 0.55, my = by + Math.sin(a + bend) * l * 0.55, ex = bx + Math.cos(a) * l, ey = by + Math.sin(a) * l;
    if (d > 0) { limb(R, ex, ey, a - 0.62 - bend * 0.5, l * 0.66, w * 0.62, d - 1, -bend); limb(R, ex, ey, a + 0.5 - bend * 0.5, l * 0.72, w * 0.66, d - 1, bend); } else if ((Math.round(ex) + Math.round(ey)) % 3 === 0) part(x, ell(ex, ey - 0.6, 2.9, 2.1), LIME, { lw: 0.5 });
    part(x, tube([[bx, by, w], [mx, my, w * 0.82], [ex, ey, w * 0.6]], 1, 1), R, { lw: 0.6 }); };
  limb(FAR, 41, 10, -2.2, 18, 3.6, 2, 0.2); limb(FAR, 51, 10, -0.95, 18, 3.6, 2, -0.2);
  limb(TR, 35, 15, -2.7, 21, 4.5, 2, 0.25); limb(TR, 57, 15, -0.44, 21, 4.5, 2, -0.25); limb(TR, 46, 8, -1.5, 18, 4, 2, 0.18);
  part(x, tubeLoop([[29.6, 60], [28, 46], [29.6, 30], [33.6, 17], [40.6, 9.6], [51.4, 9.6], [58.4, 17], [62.4, 30], [64, 46], [62.4, 60], [46, 58.4]]), TR, { lw: 0.8, soft: 1.7, fn: x => { for (const P of [[[35.4, 60], [34, 40], [37, 17]], [[41, 60], [40.2, 36], [42.4, 13]], [[52, 60], [52.8, 36], [50.4, 13]], [[57.6, 60], [59, 40], [56, 17]]] as Pt[][]) stroke(x, TR[0], 1.5, P);
    x.globalAlpha = 0.85; stroke(x, '#f0dccb', 2.6, [[31.4, 52], [31.4, 34], [35.4, 20]]);  x.globalAlpha = 1; for (let i = 0; i < 7; i++) stroke(x, TR[1], 0.8, [[44 + (i % 2) * 2, 22 + i * 5], [47 + (i % 2) * 2, 23 + i * 5]]); } });
  part(x, tubeLoop([[43.8, 51], [44.6, 40], [47, 34.6], [49.6, 40], [50.2, 51], [47, 52.6]]), ['#070504', '#0e0a08', '#16100c', '#1e1610', '#261c14', '#2e2218'], { lw: 0.6, flat: true });
  for (const k of [-1, 1]) part(x, tube([[46 + k * 14, 55, 4.3], [46 + k * 22.6, 58.6, 2.8], [46 + k * 29.6, 60, 1.6]], 1, 1), TR, { lw: 0.6 });
  for (const [fx, fy, l] of [[17, 12, 8], [76, 13, 9], [60, -2, 7]] as const) { line(x, CL, 1.6, fx, fy - l, fx, fy - 2); part(x, ell(fx, fy, 2.6, 4), FR, { lw: 0.55, fn: x => dot(x, FR[5], fx - 0.8, fy - 1.4, 0.7) }); }
  for (let i = 0; i < 10; i++) { const gx = 6 + i * 9 + (i > 4 ? 2 : 0); if (gx > 26 && gx < 66) continue; for (const d of [-2, 0, 2]) { line(x, CL, 1.7, gx, 59.6, gx + d, 52.6 + Math.abs(d)); line(x, DRY[4], 0.9, gx, 59.6, gx + d, 52.6 + Math.abs(d)); } } }

/** Honey fungus: the humongous fungus. A crowd of honey-gold caps bursting from a dead stump, joined underground by black bootlaces into one of the largest organisms on Earth. */
function honey(x: Ctx, st: number, s: Spec) { if (st < 2) return young(x, st, s); const CAP = ramp('#d09a3a'), ST = ramp('#d8c090');
  soil(x, 8, 84); const r = rng(8);
  for (const [P] of [[[[20, 60], [10, 62], [2, 60]]], [[[70, 60], [82, 62], [90, 60]]], [[[30, 61], [22, 64], [12, 64]]]] as [Pt[]][]) { stroke(x, CL, 2.2, P); stroke(x, '#2a2018', 1.1, P); }
  part(x, tubeLoop([[26, 60], [28, 40], [34, 34], [46, 36], [58, 33], [64, 40], [66, 60]]), BARK, { lw: 0.7, fn: x => { for (let i = 0; i < 8; i++) stroke(x, BARK[0], 0.9, [[29 + i * 4.6, 60], [30 + i * 4.4, 38]]); part(x, ell(46, 36, 13, 3.4), ['#6a5238', '#806648', '#967a5a', '#ac8e6c', '#c0a480', '#d4ba96'], { lw: 0.5, fn: x => { stroke(x, BARK[1], 0.7, [[38, 36], [46, 34.6], [54, 36]]); stroke(x, BARK[1], 0.7, [[41, 37], [46, 36], [51, 37]]); } }); } });
  const cap = (cx: number, top: number, w: number, base: number, lean: number) => { part(x, tube([[cx + lean, base, w * 0.2], [cx + lean * 0.4, (base + top) / 2, w * 0.17], [cx, top + 3, w * 0.16]], 0.4, 0.4), ST, { lw: 0.55 }); part(x, tubeLoop([[cx - w * 0.36, top + 6], [cx + w * 0.36, top + 6], [cx + w * 0.5, top + 8.4], [cx - w * 0.5, top + 8.4]]), ST, { lw: 0.45 });
    part(x, tubeLoop([[cx - w, top + 4], [cx - w * 0.7, top - 1.4], [cx, top - 3.6], [cx + w * 0.7, top - 1.4], [cx + w, top + 4], [cx, top + 5.4]]), CAP, { lw: 0.65, soft: 1.2, fn: x => { for (let i = 0; i < 7; i++) dot(x, CAP[0], cx - w * 0.4 + r() * w * 0.8, top - 2 + r() * 3.4, 0.6); x.globalAlpha = 0.8; stroke(x, '#fbe6a8', 1.3, [[cx - w * 0.5, top], [cx, top - 2.4]]); x.globalAlpha = 1; } }); };
  cap(20, 42, 6, 59, 3); cap(72, 44, 6, 59, -3); cap(30, 22, 7, 38, 3); cap(62, 20, 7.6, 36, -3); cap(46, 10, 9.6, 34, 0); cap(38, 30, 5.6, 46, 2); cap(55, 30, 5.6, 46, -2); cap(46, 40, 6.6, 58, 0); cap(12, 50, 4.4, 60, 1); cap(80, 51, 4.2, 60, -1); }

/** Venus flytrap: the plant with jaws. Toothed traps held open on thick stalks, blood red inside, and one already snapped shut on a fly with a leg still showing. */
function flytrap(x: Ctx, st: number, s: Spec) { if (st < 2) return young(x, st, s); const RD = ramp('#c0283a');
  soil(x, 20, 72);
  for (const [a, l] of [[-2.9, 17], [-0.25, 17], [-2.5, 13], [-0.6, 13]] as const) blade(x, LEAF, 46, 57, a, l, 3.6);
  const trap = (bx: number, by: number, tx: number, ty: number, a: number, open: number, k: number) => { const P: Pt[] = [[bx, by], [(bx + tx) / 2 + (tx - bx) * 0.1, (by + ty) / 2 + 3], [tx, ty]]; stroke(x, CL, 4.2 * k, P); stroke(x, LIME[2], 2.6 * k, P);
    at(x, tx, ty, a, k, () => { for (const d of [-1, 1]) { x.save(); x.rotate(d * open); for (let i = 0; i < 5; i++) { const u = i / 4; line(x, CL, 2.4, 3 + u * 13, d * -7 * Math.sin(0.5 + u * 2.3), 3 + u * 13 + 0.6, d * (-7.4 * Math.sin(0.5 + u * 2.3) - 4.6)); tri(x, '#d4f49a', 3 + u * 13 - 1, d * -7.4 * Math.sin(0.5 + u * 2.3), 3 + u * 13 + 1, d * -7.4 * Math.sin(0.5 + u * 2.3), 3 + u * 13 + 0.6, d * (-7.4 * Math.sin(0.5 + u * 2.3) - 4.6)); }
        part(x, tubeLoop(d < 0 ? [[0, 0], [4, -6], [11, -8], [17, -5], [19, 0]] : [[0, 0], [19, 0], [17, 5], [11, 8], [4, 6]]), LIME, { lw: 0.65, fn: x => { part(x, tubeLoop(d < 0 ? [[2, -0.6], [5, -4.6], [11, -6], [16, -3.6], [17.4, -0.6]] : [[2, 0.6], [17.4, 0.6], [16, 3.6], [11, 6], [5, 4.6]]), RD, { line: false }); for (let i = 0; i < 3; i++) dot(x, RD[0], 6 + i * 4, d * 2.6, 0.5); } }); x.restore(); } }); };
  trap(44, 56, 20, 22, -2.2, 0.5, 1.05); trap(48, 56, 72, 26, -0.9, 0.55, 1.05); trap(46, 56, 44, 6, -1.6, 0.6, 1.2);
  trap(42, 57, 16, 46, -2.9, 0.06, 0.85); stroke(x, CL, 1, [[4, 44], [0, 41]]); stroke(x, CL, 1, [[5, 47], [1, 49]]); fly(x, 58, 2); }

/** Chameleon: the rarest of all. Gripping a branch with pincer feet and a coiled tail, one turret eye swivelled back at you, and the tongue fired out further than its own body to hit a fly. */
function chameleon(x: Ctx, st: number, s: Spec) { if (st < 2) return young(x, st, s); const GR = ramp('#3aa83e'), YL = '#f0d83a', TQ = '#2ad0c0';
  part(x, tube([[-4, 50, 2.6], [30, 47, 3.2], [64, 50, 2.6], [78, 46, 1.8]], 1, 1), BARK, { lw: 0.6, fn: x => { for (let i = 0; i < 8; i++) stroke(x, BARK[0], 0.8, [[i * 10, 46], [4 + i * 10, 49], [1 + i * 10, 52]]); } }); prop(() => { blade(x, LEAF, 70, 48, -0.9, 10, 3); blade(x, LEAF, 8, 49, -2.1, 9, 2.8); });
  const sp: Pt[] = []; for (let t = 0; t < 8.4; t += 0.35) sp.push([10 + Math.cos(t + 1.2) * (9 - t * 0.95), 40 + Math.sin(t + 1.2) * (9 - t * 0.95)]); stroke(x, CL, 5.4, [[22, 36], ...sp]); stroke(x, GR[2], 3.8, [[22, 36], ...sp]); stroke(x, YL, 1, [[22, 35], ...sp.slice(0, 12)]);
  for (const [hx, kx, fx, far] of [[28, 26, 30, true], [50, 54, 52, true]] as const) { stroke(x, CL, 4.4, [[hx, 38], [kx, 44], [fx, 47]]); stroke(x, GR[far ? 1 : 3], 3, [[hx, 38], [kx, 44], [fx, 47]]); }
  part(x, tubeLoop([[20, 38], [22, 26], [32, 17], [46, 16], [56, 22], [58, 34], [52, 42], [36, 44], [24, 42]]), GR, { lw: 0.75, soft: 1.5, fn: x => { for (let i = 0; i < 6; i++) stroke(x, '#1a6a2a', 2, [[25 + i * 5.6, 18], [27 + i * 5.6, 30], [25 + i * 5.6, 44]], 0.85); stroke(x, YL, 1.9, [[22, 34], [36, 33], [56, 30]], 0.95); const r = rng(6); for (let i = 0; i < 24; i++) dot(x, i % 2 ? TQ : YL, 22 + r() * 34, 18 + r() * 24, 0.8); } });
  for (let i = 0; i < 9; i++) tri(x, CL, 24 + i * 3.6, 24.6 - Math.sin(i / 8 * 3) * 8, 27 + i * 3.6, 24 - Math.sin(i / 8 * 3) * 8, 25.6 + i * 3.6, 20.6 - Math.sin(i / 8 * 3) * 8);
  for (const [hx, kx, fx] of [[32, 30, 36], [54, 58, 60]] as const) { stroke(x, CL, 4.8, [[hx, 40], [kx, 46], [fx, 47]]); stroke(x, GR[3], 3.2, [[hx, 40], [kx, 46], [fx, 47]]); for (const d of [-2.6, 2.6]) { line(x, CL, 2.4, fx, 47, fx + d, 51.6); line(x, GR[4], 1.2, fx, 47, fx + d, 51.6); } }
  part(x, tubeLoop([[52, 30], [54, 18], [60, 8], [66, 12], [72, 20], [76, 26], [74, 30], [66, 34], [56, 34]]), GR, { lw: 0.75, soft: 1.3, fn: x => { stroke(x, '#1a6a2a', 1.4, [[58, 12], [62, 20], [60, 30]], 0.9); for (const [dx, dy] of [[70, 24], [66, 28], [72, 28]] as const) dot(x, TQ, dx, dy, 0.8); } });
  stroke(x, CL, 1, [[75.6, 28], [68, 30.6], [62, 30]]); part(x, ell(65, 21, 4.4, 4.4), ramp('#e0c030'), { lw: 0.65, fn: x => { for (let i = 0; i < 6; i++) line(x, '#8a6a14', 0.6, 65, 21, 65 + Math.cos(i * 1.05) * 4.4, 21 + Math.sin(i * 1.05) * 4.4); } }); dot(x, CL, 66, 21, 1.7); dot(x, '#ffffff', 66.5, 20.4, 0.55);
  stroke(x, CL, 2.9, [[75, 28.6], [84, 24], [93, 14]]); stroke(x, '#e8707a', 1.6, [[75, 28.6], [84, 24], [93, 14]]); dot(x, CL, 94, 12.6, 2.6); dot(x, '#f08a94', 94, 12.6, 1.7); fly(x, 97, 9); }

export const PLANS: Record<string, (x: Ctx, st: number, s: Spec) => void> = { kelp, scaleTree, treeFern, deathCap, zombieAnt, strangler, pitcher: pitcher2, monkey, agaric, redwood, palm, sequoia, baobab: baobab2, honey, flytrap, chameleonQ: chameleon };
void [SAND, baobab, pitcher];
