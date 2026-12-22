// Body plans, part P: insects, spiders, scorpions, crabs, and the soft sea animals. Every one has its own pose.
// All face right; ground is y = 60.
import type { Ctx } from './lib';
import { rng } from './lib';
import { tube, ell, tubeLoop, part, stroke, line, dot, tri, ramp, type TubePt, type Pt } from './geom';
import type { Spec } from './plans-a';

const CL = '#0c0806';
const SAND = ['#8a7448', '#a89060', '#c4ac7c', '#dcc898', '#ecdcb4', '#f8eed0'], ROCK = ['#2e3034', '#484a4e', '#66686a', '#868886', '#a4a6a2', '#c2c4be'], LEAF = ['#16361a', '#225226', '#327034', '#488e46', '#66ac60', '#8cc884'], BARK = ['#1c140c', '#30231a', '#463426', '#5e4834', '#785e46', '#927858'];
const at = (x: Ctx, hx: number, hy: number, a: number, k: number, fn: () => void) => { x.save(); x.translate(hx, hy); x.rotate(a); x.scale(k, k); fn(); x.restore(); };
/** a jointed limb: dark outline with a coloured core, optional pale bands at the joints */
const jl = (x: Ctx, P: Pt[], C: string, w = 1.7, band?: string) => { stroke(x, CL, w + 1.3, P); stroke(x, C, w, P); if (band) for (let i = 1; i < P.length - 1; i++) dot(x, band, P[i][0], P[i][1], w * 0.62); };
/** smooth a few control points and step along them: n evenly spaced stations with their heading */
const along = (C: Pt[], n: number): { p: Pt; a: number }[] => { const D: Pt[] = [];
  for (let i = 0; i < C.length - 1; i++) { const p0 = C[Math.max(0, i - 1)], p1 = C[i], p2 = C[i + 1], p3 = C[Math.min(C.length - 1, i + 2)]; for (let t = 0; t < 1; t += 0.05) { const t2 = t * t, t3 = t2 * t; D.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); } }
  D.push(C[C.length - 1]); const L = [0]; for (let i = 1; i < D.length; i++) L.push(L[i - 1] + Math.hypot(D[i][0] - D[i - 1][0], D[i][1] - D[i - 1][1]));
  const out: { p: Pt; a: number }[] = []; let j = 1; for (let i = 0; i < n; i++) { const d = L[L.length - 1] * i / (n - 1); while (j < D.length - 1 && L[j] < d) j++; const u = (d - L[j - 1]) / Math.max(1e-6, L[j] - L[j - 1]); out.push({ p: [D[j - 1][0] + (D[j][0] - D[j - 1][0]) * u, D[j - 1][1] + (D[j][1] - D[j - 1][1]) * u], a: Math.atan2(D[j][1] - D[j - 1][1], D[j][0] - D[j - 1][0]) }); } return out; };
const sand = (x: Ctx, x0: number, x1: number, R = SAND) => part(x, tubeLoop([[x0, 66], [x0 + 3, 59], [(x0 + x1) / 2, 57.4], [x1 - 3, 59], [x1, 66]]), R, { lw: 0.55, fn: x => { const r = rng(2); for (let i = 0; i < 26; i++) dot(x, R[0], x0 + r() * (x1 - x0), 59 + r() * 6, 0.5); } });
const wingP = (x: Ctx, P: Pt[], veins: Pt[][]) => { const W = ['#6a8a9c', '#94b4c4', '#b8d4e0', '#d4e8f0', '#eaf6fa', '#ffffff']; part(x, tubeLoop(P), W, { lw: 0.6, fn: x => { for (const v of veins) stroke(x, '#3a5a6c', 0.7, v, 0.9); } }); };

/** Giant hornet: the strike. Hanging in the air with wings a blur, abdomen curled under and the sting aimed forward, orange face and jaws open. */
function hornet(x: Ctx) { const YL = ramp('#f0b020'), BK = ramp('#2a1608'), OR = ramp('#e87818');
  wingP(x, [[48, 26], [38, 6], [26, -6], [18, -4], [24, 10], [38, 26]], [[[46, 26], [26, -2]]]); wingP(x, [[52, 26], [50, 6], [42, -10], [34, -10], [38, 8], [44, 26]], [[[49, 25], [39, -8]]]);
  for (const P of [[[48, 36], [44, 44], [48, 52]], [[52, 37], [52, 46], [57, 53]], [[56, 36], [62, 43], [66, 50]]] as Pt[][]) jl(x, P, '#e8a020', 1.5);
  part(x, tube([[45, 32, 6.4], [35, 35, 8.4], [27, 43, 7.4], [29, 51, 4.6], [35, 54, 2.4]], 1, 0.8), YL, { lw: 0.65, soft: 1.2, fn: x => { for (const [a, b] of [[[40, 24], [44, 42]], [[30, 26], [38, 44]], [[20, 36], [34, 46]], [[22, 48], [34, 48]]] as Pt[][]) stroke(x, '#140a04', 3.2, [a, b]); } });
  tri(x, CL, 35, 52.4, 35.6, 55.6, 44, 56.4);
  part(x, ell(52, 31, 7.6, 6.6), BK, { lw: 0.65, fn: x => { dot(x, YL[3], 49, 27, 1.6); dot(x, YL[3], 55, 34, 1.4); } });
  at(x, 63, 30, 0.1, 1, () => { part(x, tubeLoop([[-4, -5], [2, -6.4], [6, -3], [6.6, 2], [4, 6], [-1, 6.6], [-4.6, 2]]), OR, { lw: 0.6 }); part(x, ell(0, -2, 2.4, 3.6, 0.3), BK, { lw: 0.5 }); dot(x, '#ffffff', 0.6, -3.4, 0.6);
    tri(x, CL, 4, 4.6, 6.6, 3.6, 8.6, 8); tri(x, CL, 1.6, 6, 4, 5.6, 4.6, 9.6); stroke(x, CL, 1.1, [[2, -6], [8, -12], [14, -11]]); stroke(x, CL, 1.1, [[0, -6], [4, -13], [9, -15]]); }); }

/** Hercules beetle: the duel. Reared on a branch with the great pincer horns open, olive wing cases freckled with black. */
function hercules(x: Ctx) { const OL = ramp('#b8a838'), BK = ramp('#1a1614');
  part(x, tube([[-2, 58, 4.6], [40, 56, 5], [92, 58, 4.4]], 0.4, 0.4), BARK, { lw: 0.6, fn: x => { for (let i = 0; i < 9; i++) stroke(x, BARK[0], 0.8, [[4 + i * 10, 54], [9 + i * 10, 56], [5 + i * 10, 59]]); } });
  for (const P of [[[30, 44], [22, 40], [16, 54]], [[40, 42], [38, 34], [46, 53]], [[50, 38], [56, 30], [62, 53]]] as Pt[][]) jl(x, P, '#2a2220', 2);
  part(x, ell(32, 40, 17, 11, -0.24), OL, { lw: 0.7, soft: 1.3, fn: x => { stroke(x, OL[0], 0.9, [[16, 42], [34, 34], [48, 30]]); const r = rng(6); for (let i = 0; i < 16; i++) dot(x, '#14100c', 16 + r() * 32, 30 + r() * 20, 0.9 + r() * 0.9); x.globalAlpha = 0.7; stroke(x, OL[5], 1.8, [[22, 32], [34, 28], [44, 27]]); x.globalAlpha = 1; } });
  part(x, tube([[60, 36, 3.4], [70, 39, 2.6], [78, 36, 2], [82, 30, 1.2]], 1, 0.8), BK, { lw: 0.6 }); tri(x, CL, 72, 37, 75, 37, 74, 32);
  part(x, ell(52, 32, 9, 8, -0.3), BK, { lw: 0.7, fn: x => { x.globalAlpha = 0.8; stroke(x, '#6a6460', 1.6, [[47, 27], [53, 25], [58, 27]]); x.globalAlpha = 1; } });
  part(x, tube([[56, 26, 3.6], [68, 20, 3], [80, 20, 2.4], [90, 26, 1.4]], 1, 0.8), BK, { lw: 0.65, fn: x => { x.globalAlpha = 0.8; stroke(x, '#c8903a', 1.4, [[62, 25], [74, 22.6], [86, 25]]); x.globalAlpha = 1; } }); tri(x, CL, 70, 21, 74, 21, 73, 27);
  part(x, ell(61, 36, 3.6, 3.2), BK, { lw: 0.55 }); dot(x, '#c8903a', 62, 35, 0.9); }

/** Giant centipede: the rearing hunter. Front third lifted off the ground, venom claws spread, every armoured segment with its pair of yellow legs. */
function centipede(x: Ctx) { const RD = ramp('#8a2014'), HD = ramp('#d8501c');
  const S = along([[2, 55], [22, 56], [40, 55], [52, 46], [56, 34], [62, 24], [72, 18]], 19);
  for (const { p, a } of S) for (const k of [-1, 1]) { const nx = -Math.sin(a) * k, ny = Math.cos(a) * k; jl(x, [[p[0], p[1]], [p[0] + nx * 5.4 - Math.cos(a) * 1.4, p[1] + ny * 5.4 - Math.sin(a) * 1.4], [p[0] + nx * 8.6 - Math.cos(a) * 3.6, p[1] + ny * 8.6 + 1 - Math.sin(a) * 3.6]], '#f0c030', 1.1); }
  jl(x, [[S[0].p[0], S[0].p[1]], [-6, 50], [-11, 53]], '#f0c030', 1.3); jl(x, [[S[0].p[0], S[0].p[1]], [-6, 58], [-11, 59]], '#f0c030', 1.3);
  S.forEach(({ p, a }, i) => at(x, p[0], p[1], a, 1, () => part(x, ell(0, 0, 3.1, 3.9), i > 16 ? HD : RD, { lw: 0.6, fn: x => { x.globalAlpha = 0.75; line(x, '#f08a5a', 1, -1.6, -2.2, 1.6, -2.2); x.globalAlpha = 1; } })));
  const h = S[18]; at(x, h.p[0], h.p[1], h.a, 1, () => { part(x, ell(3, 0, 4.4, 4.2), HD, { lw: 0.6 }); stroke(x, CL, 2.2, [[4, 3], [9, 5], [10, 1]]); stroke(x, '#3a0c06', 1.1, [[4, 3], [9, 5], [10, 1]]); stroke(x, CL, 2.2, [[4, -3], [9, -5], [10, -1]]); stroke(x, '#3a0c06', 1.1, [[4, -3], [9, -5], [10, -1]]); dot(x, CL, 4.6, -1.8, 0.8); stroke(x, CL, 1, [[5, -3], [12, -10], [20, -9]]); stroke(x, CL, 1, [[5, 3], [15, 8], [22, 4]]); }); }

/** Anomalocaris: the first great hunter. Gliding on rows of rippling flaps, stalked eyes swivelling, two spined arms curling in to grab. */
function anomalo(x: Ctx) { const OR = ramp('#d8501e'), DK = ramp('#7a1e10'), PL = ramp('#f0b888');
  for (let i = 0; i < 3; i++) { part(x, tubeLoop([[16, 34], [4 - i * 2, 22 + i * 5], [0 - i, 28 + i * 5], [14, 38]]), DK, { lw: 0.55 }); }
  for (let i = 0; i < 11; i++) { const fx = 16 + i * 4.2, w = 5 + Math.sin(i / 10 * 3.14) * 7; part(x, tubeLoop([[fx, 30], [fx - 5, 30 - w * 0.55], [fx - 1, 29 - w * 0.6], [fx + 3.6, 30]]), DK, { lw: 0.5 }); }
  part(x, tube([[12, 36, 3], [26, 35, 6.6], [42, 33, 8], [56, 31, 7], [64, 30, 6]], 1, 0.8), OR, { lw: 0.65, soft: 1.2, fn: x => { for (let i = 0; i < 13; i++) stroke(x, DK[1], 1.1, [[14 + i * 4.2, 26], [15 + i * 4.2, 34], [14 + i * 4.2, 42]], 0.9); x.globalAlpha = 0.9; stroke(x, PL[3], 2, [[18, 39], [40, 39.6], [60, 36]]); x.globalAlpha = 1; } });
  for (let i = 0; i < 11; i++) { const fx = 18 + i * 4.2, w = 6 + Math.sin(i / 10 * 3.14) * 9; part(x, tubeLoop([[fx - 2, 37], [fx - 6, 38 + w], [fx - 1, 39 + w * 1.04], [fx + 3.4, 37]]), OR, { lw: 0.55, fn: x => line(x, DK[1], 0.9, fx - 1, 38, fx - 3.6, 37 + w) }); }
  for (const [far, dy] of [[true, -2], [false, 2]] as const) { const R = far ? DK : OR, S = along([[68, 31 + dy], [78, 30 + dy], [84, 38 + dy], [80, 46 + dy], [73, 44 + dy]], 9); S.forEach(({ p, a }, i) => { tri(x, CL, p[0], p[1], p[0] + Math.cos(a - 1.4) * 4.6, p[1] + Math.sin(a - 1.4) * 4.6, p[0] + Math.cos(a) * 1.6, p[1] + Math.sin(a) * 1.6); part(x, ell(p[0], p[1], 2.9 - i * 0.16, 2.9 - i * 0.16), R, { lw: 0.5 }); }); }
  part(x, ell(66, 29, 6, 5.4), OR, { lw: 0.6 }); for (const [ex, ey] of [[64, 20], [70, 21]] as const) { line(x, CL, 2.2, ex, 26, ex, ey); line(x, OR[2], 1.1, ex, 26, ex, ey); dot(x, CL, ex, ey - 1, 2.6); dot(x, '#f4e8c0', ex + 0.3, ey - 1.2, 1.5); dot(x, CL, ex + 0.8, ey - 1.2, 0.8); } }

/** Trilobite: the armoured crawler. Seen from above on the seabed: three-lobed shell, crescent eyes, a fringe of spines, feelers sweeping ahead. */
function trilobite(x: Ctx) { const SH = ramp('#8a6a44'), AX = ramp('#c4a26a'), DK = ramp('#4a3420');
  sand(x, 0, 92);
  at(x, 44, 38, -0.12, 1, () => {
    stroke(x, CL, 1.2, [[30, -4], [42, -14], [52, -13]]); stroke(x, CL, 1.2, [[30, 4], [42, 14], [52, 13]]); stroke(x, CL, 1.1, [[-30, -3], [-40, -8], [-46, -7]]); stroke(x, CL, 1.1, [[-30, 3], [-40, 8], [-46, 7]]);
    for (let i = 0; i < 9; i++) for (const k of [-1, 1]) { const sx = 8 - i * 4.6; jl(x, [[sx, k * 12], [sx - 2, k * 19], [sx - 5, k * 21]], '#b8905a', 1); }
    part(x, tubeLoop([[30, 0], [26, -11], [14, -15.6], [-6, -15], [-22, -11], [-31, 0], [-22, 11], [-6, 15], [14, 15.6], [26, 11]]), SH, { lw: 0.7, soft: 1.3, fn: x => { for (let i = 0; i < 10; i++) { const sx = 10 - i * 4.4; stroke(x, DK[0], 1.1, [[sx - 2, -16], [sx, -5], [sx, 5], [sx - 2, 16]], 0.95); } } });
    for (let i = 0; i < 9; i++) for (const k of [-1, 1]) tri(x, CL, 8 - i * 4.4, k * 14, 5 - i * 4.4, k * 14.6, 3 - i * 4.4, k * 19.6);
    part(x, tubeLoop([[26, 0], [22, -5], [8, -5.6], [-12, -4.6], [-27, 0], [-12, 4.6], [8, 5.6], [22, 5]]), AX, { lw: 0.55, fn: x => { for (let i = 0; i < 10; i++) line(x, DK[1], 1, 10 - i * 4.4, -6, 10 - i * 4.4, 6); } });
    part(x, tubeLoop([[31, 0], [27, -12], [16, -17], [10, -15.6], [13, -8], [13, 8], [10, 15.6], [16, 17], [27, 12]]), SH, { lw: 0.65, fn: x => { x.globalAlpha = 0.6; stroke(x, SH[5], 1.6, [[28, -6], [29.4, 0], [28, 6]]); x.globalAlpha = 1; } });
    for (const k of [-1, 1]) { tri(x, CL, 12, k * 15, 16, k * 17, -2, k * 22); part(x, tubeLoop([[16, k * 6], [22, k * 5.6], [23, k * 9.6], [17, k * 10.6]]), DK, { lw: 0.5 }); dot(x, '#f0d890', 20.4, k * 7.6, 0.8); }
    part(x, ell(21, 0, 5.6, 4), AX, { lw: 0.55 }); }); }

/** Horseshoe crab: the survivor. Hauling up the wet sand under a helmet shell unchanged for 400 million years, spines along its hinged back and the long tail spike trailing. */
function horseshoe(x: Ctx) { const SH = ramp('#6a6a3a'), DK = ramp('#3a3a1e');
  sand(x, -4, 96); x.globalAlpha = 0.9; stroke(x, '#e8f4f8', 1.6, [[-2, 60], [20, 61.6], [40, 60.4], [60, 62], [94, 60.6]]); x.globalAlpha = 1;
  stroke(x, CL, 3.2, [[30, 50], [12, 46], [-6, 38]]); stroke(x, DK[3], 1.9, [[30, 50], [12, 46], [-6, 38]]);
  for (const lx of [60, 66, 72, 78]) jl(x, [[lx, 52], [lx + 2, 57], [lx + 5, 59.4]], '#8a7a44', 1.5);
  part(x, tubeLoop([[26, 58], [28, 46], [38, 41], [50, 42], [52, 58]]), DK, { lw: 0.65, soft: 1.2, fn: x => { stroke(x, DK[5], 1.2, [[30, 47], [40, 44], [50, 45]], 0.8); } });
  for (let i = 0; i < 6; i++) tri(x, CL, 28 + i * 3.6, 46 - Math.sin(i / 5 * 2) * 3.6, 31 + i * 3.6, 45 - Math.sin(i / 5 * 2) * 3.6, 26 + i * 3.6, 38 - Math.sin(i / 5 * 2) * 3);
  part(x, tubeLoop([[46, 59], [47, 44], [54, 33], [66, 28], [78, 31], [86, 42], [88, 59]]), SH, { lw: 0.75, soft: 1.5, fn: x => { stroke(x, SH[0], 1.3, [[52, 40], [66, 33], [82, 38]]); stroke(x, SH[0], 1, [[50, 52], [68, 49], [86, 52]]); x.globalAlpha = 0.75; stroke(x, SH[5], 2.2, [[58, 34], [68, 30.6], [76, 32.6]]); x.globalAlpha = 1; } });
  for (const sx of [58, 66, 74]) tri(x, CL, sx - 1.4, 31 - Math.abs(sx - 66) * 0.2, sx + 1.6, 31 - Math.abs(sx - 66) * 0.2, sx, 25.6 - Math.abs(sx - 66) * 0.2);
  part(x, ell(72, 41, 2.6, 1.7, 0.3), ['#0c0806', '#1a140e', '#2a2216', '#3a3020', '#4a3e2a', '#5a4c34'], { lw: 0.5 }); dot(x, '#f0e8c0', 72.6, 40.6, 0.6); }

/** Nautilus: the living fossil. Jetting backwards with its tiger-striped spiral shell held high, hood down over a ring of ninety tentacles, pinhole eye staring. */
function nautilus(x: Ctx) { const SH = ['#8a7a66', '#b8aa94', '#d8ccb8', '#ece4d4', '#f8f4ea', '#ffffff'], HD = ramp('#b8683a');
  for (let i = 0; i < 9; i++) { const a = -0.5 + i * 0.16, R = i % 2 ? HD : SH; part(x, tube([[62, 44, 2], [62 + Math.cos(a) * 12, 44 + Math.sin(a) * 12, 1.5], [62 + Math.cos(a + 0.2) * 22, 44 + Math.sin(a + 0.2) * 22, 0.8]], 1, 1), R, { lw: 0.5 }); }
  part(x, ell(36, 30, 27, 25), SH, { lw: 0.75, soft: 1.6, fn: x => { for (let i = 0; i < 13; i++) { const a = 2.2 + i * 0.3, r0 = 9, r1 = 30; x.globalAlpha = 0.95; stroke(x, '#a83a16', 2.9 - i * 0.07, [[36 + Math.cos(a) * r0, 30 + Math.sin(a) * r0], [36 + Math.cos(a + 0.22) * 19, 30 + Math.sin(a + 0.22) * 19], [36 + Math.cos(a + 0.34) * r1, 30 + Math.sin(a + 0.34) * r1]]); } x.globalAlpha = 1;
      part(x, ell(40, 33, 10, 9), SH, { line: false }); const sp: Pt[] = []; for (let t = 0; t < 9; t += 0.3) sp.push([40 + Math.cos(t) * (1 + t), 33 + Math.sin(t) * (1 + t * 0.9)]); stroke(x, '#4a2c1a', 1.1, sp); } });
  part(x, tubeLoop([[48, 30], [60, 26], [70, 33], [72, 44], [64, 52], [52, 54], [46, 44]]), HD, { lw: 0.7, soft: 1.2, fn: x => { const r = rng(4); for (let i = 0; i < 26; i++) dot(x, '#f8e8d0', 46 + r() * 26, 26 + r() * 28, 0.8); } });
  dot(x, CL, 58, 42, 3); dot(x, '#f4f0e0', 58, 42, 2); dot(x, CL, 58.4, 42, 0.9); }

/** Giant Pacific octopus: the reach. Mantle swollen, slit-pupilled eye watching, arms unrolling in every direction with rows of white suckers on show. */
function octopus(x: Ctx) { const RD = ramp('#c43a1e'), DK = ramp('#7a1c10');
  part(x, tubeLoop([[2, 66], [6, 59], [30, 57], [60, 58], [84, 57], [90, 66]]), ROCK, { lw: 0.55 });
  const arm = (C: Pt[], w: number, R: string[], suck = 0) => { const S = along(C, 14), P: TubePt[] = S.map(({ p }, i) => [p[0], p[1], w * (1 - i / 16)]); part(x, tube(P, 1, 0.8), R, { lw: 0.6, fn: x => { const r = rng(7); for (let i = 0; i < 30; i++) dot(x, R[0], P[0][0] - 30 + r() * 60, P[0][1] - 30 + r() * 60, 0.6); } }); if (suck) S.forEach(({ p, a }, i) => { if (i > 1) { const nx = -Math.sin(a) * suck, ny = Math.cos(a) * suck, k = w * (1 - i / 16) * 0.62; dot(x, CL, p[0] + nx * k, p[1] + ny * k, 1.5 * (1 - i / 20)); dot(x, '#fbeee4', p[0] + nx * k, p[1] + ny * k, 1 * (1 - i / 20)); } }); };
  arm([[36, 44], [24, 50], [10, 48], [4, 40], [10, 36]], 5, DK); arm([[50, 44], [62, 34], [74, 36], [78, 44], [72, 46]], 5, DK, 1);
  part(x, tubeLoop([[26, 40], [18, 26], [20, 10], [32, 2], [44, 6], [50, 20], [48, 36], [40, 44]]), RD, { lw: 0.75, soft: 1.6, fn: x => { const r = rng(5); for (let i = 0; i < 40; i++) dot(x, i % 3 ? RD[0] : '#f8b89a', 16 + r() * 36, r() * 44, 0.8); x.globalAlpha = 0.7; stroke(x, RD[5], 2.2, [[24, 16], [30, 8], [38, 7]]); x.globalAlpha = 1; } });
  arm([[34, 46], [26, 56], [14, 57], [6, 54], [2, 56]], 5.6, RD); arm([[44, 46], [54, 54], [68, 56], [80, 52], [86, 56]], 5.6, RD);
  arm([[48, 40], [60, 44], [70, 30], [72, 14], [64, 8], [60, 14]], 5.6, RD, -1); arm([[40, 46], [42, 56], [50, 58], [58, 57]], 5, RD);
  part(x, tubeLoop([[34, 38], [38, 30], [48, 28], [54, 34], [52, 44], [40, 48]]), RD, { lw: 0.65, soft: 1.2 });
  part(x, ell(47, 34, 3.6, 3, -0.2), ['#6a5a14', '#9a8420', '#c8b030', '#e4cc48', '#f4e070', '#fff2a0'], { lw: 0.6 }); line(x, CL, 1.5, 44.6, 34.4, 49.4, 33.6); stroke(x, RD[0], 1.3, [[43, 31], [47, 29.6], [51, 31]]); }

/** Lion's mane jellyfish: the drifting giant. A scalloped rust-red bell wide as a table, a ruffled mane beneath it and a curtain of stinging threads streaming behind. */
function lionsMane(x: Ctx) { const BL = ramp('#c84a1c'), MN = ramp('#8a1e12'), CR = ramp('#f0c070');
  at(x, 50, 14, 0.3, 1, () => { const r = rng(9);
    for (let i = 0; i < 30; i++) { const sx = -22 + i * 1.5, L = 30 + r() * 24, P: Pt[] = [[sx, 6], [sx - 2 + r() * 4, 6 + L * 0.35], [sx + 2 - r() * 4, 6 + L * 0.7], [sx - 3 + r() * 6, 6 + L]]; stroke(x, CL, 1.5, P); stroke(x, i % 3 ? '#f0a040' : '#f8d890', 0.7, P); }
    for (let i = 0; i < 7; i++) { const sx = -15 + i * 5; part(x, tube([[sx, 6, 3.6], [sx + (i % 2 ? 2 : -2), 16, 3.2], [sx + (i % 2 ? -2 : 2), 26, 2.4], [sx + (i % 2 ? 1.6 : -1.6), 34, 1.2]], 1, 1), i % 2 ? MN : CR, { lw: 0.55 }); }
    part(x, tubeLoop([[-26, 8], [-25, -4], [-16, -14], [0, -18], [16, -14], [25, -4], [26, 8], [20, 5], [13, 9], [6, 5], [0, 9], [-6, 5], [-13, 9], [-20, 5]]), BL, { lw: 0.75, soft: 1.6, fn: x => { for (let i = 0; i < 8; i++) stroke(x, MN[1], 1.2, [[0, -17], [-22 + i * 6.3, -4], [-24 + i * 6.9, 8]], 0.8); x.globalAlpha = 0.75; stroke(x, '#fbd8b0', 2.4, [[-16, -8], [-6, -14], [6, -14.6]]); x.globalAlpha = 1; } }); }); }

/** Box jellyfish: the glass cube. A square bell clear as water with its four-leafed stomach showing through, a cluster of eyes on each side and banded ribbons of the most dangerous venom in the sea. */
function boxJelly(x: Ctx) { const GL = ['#3a7aa8', '#6aa6cc', '#9ccae6', '#c4e2f4', '#e2f2fb', '#ffffff'], DP = ramp('#2a5a9a');
  at(x, 52, 16, 0.38, 1, () => { const r = rng(3);
    for (const cx of [-13, -5, 5, 13]) for (let j = 0; j < 4; j++) { const sx = cx - 2.4 + j * 1.6, L = 34 + r() * 14, P: Pt[] = [[sx, 16], [sx - 1 + r() * 2, 16 + L * 0.4], [sx + 1.6 - r() * 3.2, 16 + L * 0.75], [sx - 2 + r() * 4, 16 + L]]; stroke(x, CL, 1.7, P); stroke(x, '#bfe2f6', 0.9, P); for (let t = 0.15; t < 1; t += 0.2) dot(x, '#2a5a9a', sx + (r() - 0.5) * 1.6, 16 + L * t, 0.7); }
    for (const cx of [-13, -5, 5, 13]) part(x, tubeLoop([[cx - 3, 11], [cx + 3, 11], [cx + 3.6, 17], [cx - 3.6, 17]]), DP, { lw: 0.55 });
    part(x, tubeLoop([[-17, 12], [-18, -6], [-14, -15], [0, -18], [14, -15], [18, -6], [17, 12], [0, 13.6]]), GL, { lw: 0.8, soft: 1.5, fn: x => { x.globalAlpha = 0.9; for (const k of [-1, 1]) { part(x, ell(k * 5, -6, 4, 5.6, k * 0.3), DP, { line: false, flat: true }); part(x, ell(k * 4.6, 3.6, 3.4, 4, k * -0.3), DP, { line: false, flat: true }); } x.globalAlpha = 1; line(x, GL[0], 1, 0, -17, 0, 13); stroke(x, '#ffffff', 2, [[-13, -10], [-12, 4]], 0.9); } });
    for (const k of [-1, 1]) { dot(x, CL, k * 16.6, 6, 1.5); dot(x, '#f0c040', k * 16.6, 6, 0.8); } }); }

/** Japanese spider crab: the deep-sea stilt-walker. Facing you with ten legs spanning wider than a car, a knobbly orange body and long claws reaching down. */
function spiderCrab(x: Ctx) { const OR = ramp('#e0501c');
  const leg = (k: number, sh: number, kn: number, ky: number, ft: number, far: boolean) => { const P: Pt[] = [[46 + k * sh, 30], [46 + k * kn, ky], [46 + k * (kn + (ft - kn) * 0.55), ky + (58 - ky) * 0.4], [46 + k * ft, 59]]; stroke(x, CL, far ? 3 : 3.6, P); stroke(x, far ? '#a8300e' : '#e8601e', far ? 1.7 : 2.2, P); for (let i = 0; i < 8; i++) { const t = (i + 0.5) / 8, s = Math.min(2, Math.floor(t * 3)), u = t * 3 - s; dot(x, '#fbe4cc', P[s][0] + (P[s + 1][0] - P[s][0]) * u, P[s][1] + (P[s + 1][1] - P[s][1]) * u, far ? 0.8 : 1.05); } };
  for (const k of [-1, 1]) { leg(k, 7, 26, 2, 34, true); leg(k, 8, 38, 10, 47, true); leg(k, 8, 30, 6, 40, false); leg(k, 7, 16, 10, 22, false); }
  for (const k of [-1, 1]) { jl(x, [[46 + k * 5, 36], [46 + k * 9, 46], [46 + k * 5, 55]], '#e8601e', 2.4); tri(x, CL, 46 + k * 4, 54, 46 + k * 7, 54, 46 + k * 3, 60); tri(x, '#fbe4cc', 46 + k * 4.6, 54.6, 46 + k * 6.2, 54.6, 46 + k * 3.6, 58.6); }
  part(x, tubeLoop([[46, 16], [53, 19], [57, 28], [54, 37], [46, 40], [38, 37], [35, 28], [39, 19]]), OR, { lw: 0.75, soft: 1.5, fn: x => { const r = rng(5); for (let i = 0; i < 22; i++) dot(x, i % 2 ? '#fbe4cc' : OR[0], 36 + r() * 20, 18 + r() * 20, 0.9); } });
  for (const k of [-1, 1]) { tri(x, CL, 46 + k * 1, 17, 46 + k * 3.6, 17, 46 + k * 2.6, 10.6); line(x, CL, 1.5, 46 + k * 4, 22, 46 + k * 5, 18.6); dot(x, CL, 46 + k * 5, 18, 1.5); dot(x, '#ffffff', 46 + k * 5.3, 17.7, 0.5); } }

/** Giant sea scorpion: the river terror. Longer than a crocodile, sculling with paddle legs, spiked claws thrown forward to seize prey. */
function seaScorpion(x: Ctx) { const TL = ramp('#3a6a5a'), DK = ramp('#1c3a30'), TN = ramp('#c8a868');
  const S = along([[62, 32], [50, 32], [36, 36], [22, 44], [10, 50]], 11);
  part(x, tubeLoop([[10, 50], [2, 44], [-6, 50], [-2, 56], [6, 55]]), TL, { lw: 0.6, fn: x => line(x, DK[0], 0.9, 8, 51, -3, 50) });
  for (const k of [-1, 1]) { const P: TubePt[] = [[56, 32 + k * 5, 2], [50, 32 + k * 14, 2.2], [42, 32 + k * 20, 4.4], [36, 32 + k * 22, 2.6]]; part(x, tube(P, 1, 1), k < 0 ? DK : TL, { lw: 0.6 }); for (const lx of [60, 64]) jl(x, [[lx, 32 + k * 4], [lx + 2, 32 + k * 11], [lx + 6, 32 + k * 14]], k < 0 ? '#1c3a30' : '#3a6a5a', 1.3); }
  [...S].reverse().forEach(({ p, a }, j) => { const i = 10 - j, w = 9.6 - i * 0.66; at(x, p[0], p[1], a, 1, () => part(x, ell(0, 0, 3.4, w), TL, { lw: 0.6, fn: x => { x.globalAlpha = 0.8; line(x, TN[4], 1.1, 2, -w * 0.7, 2, w * 0.7); x.globalAlpha = 1; } })); });
  part(x, tubeLoop([[60, 22], [70, 24], [75, 32], [70, 40], [60, 42], [56, 32]]), TL, { lw: 0.7, soft: 1.2, fn: x => { x.globalAlpha = 0.7; stroke(x, TL[5], 1.8, [[60, 25], [68, 26.6], [72, 31]]); x.globalAlpha = 1; } });
  for (const k of [-1, 1]) { dot(x, CL, 68, 32 + k * 4.4, 1.7); dot(x, '#f0c040', 68, 32 + k * 4.4, 0.9);
    const A: Pt[] = [[73, 32 + k * 3], [82, 32 + k * 9], [90, 32 + k * 5]]; jl(x, A, k < 0 ? '#8a7444' : '#c8a868', 2); for (let i = 0; i < 4; i++) tri(x, CL, 77 + i * 3, 32 + k * (6 + i * 0.6), 79 + i * 3, 32 + k * (7 + i * 0.4), 79 + i * 3, 32 + k * (2.4 + i * 0.3));
    tri(x, CL, 89, 32 + k * 6.6, 91, 32 + k * 3.4, 99, 32 + k * 7); tri(x, CL, 89, 32 + k * 4, 91, 32 + k * 2.4, 98, 32 + k * 1.4); } }

/** Giant dragonfly: the hawk of the coal swamps. Wings as wide as an eagle's held flat, perched on a horsetail with huge eyes scanning for prey. */
function meganeura(x: Ctx) { const BD = ramp('#2a7a8a'), YL = '#f0c830';
  for (let i = 0; i < 2; i++) { const hx = 70 + i * 9, top = 30 + i * 16; line(x, CL, 4.2, hx, 64, hx, top); line(x, LEAF[3], 2.8, hx, 64, hx, top); for (let y = top + 4; y < 62; y += 7) { line(x, LEAF[0], 1.1, hx - 2, y, hx + 2, y); for (const k of [-1, 1]) line(x, LEAF[2], 1, hx, y, hx + k * 5, y - 3.6); } }
  const W = (P: Pt[]) => wingP(x, P, [[P[0], P[2]], [P[0], P[3]], [[(P[1][0] + P[2][0]) / 2, (P[1][1] + P[2][1]) / 2], [(P[4][0] + P[3][0]) / 2, (P[4][1] + P[3][1]) / 2]]]);
  W([[56, 30], [44, 12], [26, -8], [18, -6], [28, 12], [48, 32]]); W([[60, 30], [66, 10], [72, -12], [80, -12], [76, 10], [66, 32]]);
  dot(x, '#1c2a3a', 22, -6, 1.6); dot(x, '#1c2a3a', 76, -11, 1.6);
  part(x, tube([[52, 34, 2.6], [36, 37, 2.4], [20, 39, 2.2], [4, 40, 1.8]], 1, 0.8), BD, { lw: 0.6, fn: x => { for (let i = 0; i < 9; i++) line(x, YL, 1.6, 6 + i * 5.4, 34, 6 + i * 5.4, 44); } });
  for (const P of [[[58, 36], [62, 44], [69, 44]], [[61, 36], [66, 42], [70, 38]], [[55, 37], [58, 46], [68, 50]]] as Pt[][]) jl(x, P, '#16303a', 1.2);
  part(x, ell(58, 33, 6.6, 5), BD, { lw: 0.65, fn: x => { line(x, YL, 1.3, 54, 30, 58, 37); line(x, YL, 1.3, 58, 29, 62, 36); } });
  part(x, ell(67, 31, 4.6, 4.4), ['#0a3a1e', '#126030', '#1c8a44', '#38b060', '#70d090', '#b0f0c4'], { lw: 0.6 }); dot(x, '#ffffff', 68.4, 29.4, 0.8); tri(x, CL, 70, 33, 72.6, 34, 70, 36); }

/** Arthropleura: the two-metre millipede. Pouring over a fallen log on a hundred legs, each back plate ridged and knobbed like armour. */
function arthropleura(x: Ctx) { const PL = ramp('#5a4028'), ED = ramp('#c89a4a');
  part(x, tube([[26, 58, 8], [50, 56, 9], [74, 58, 8]], 0.5, 0.5), BARK, { lw: 0.65, fn: x => { for (let i = 0; i < 6; i++) stroke(x, BARK[0], 0.9, [[24 + i * 9, 50], [28 + i * 9, 56], [25 + i * 9, 62]]); } });
  const S = along([[-2, 56], [14, 56], [28, 50], [44, 43], [58, 44], [70, 50], [80, 46], [88, 38]], 21);
  for (const { p, a } of S) for (const d of [-1.6, 1.6]) { const q: Pt = [p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d], nx = -Math.sin(a), ny = Math.cos(a); jl(x, [q, [q[0] + nx * 6, q[1] + ny * 6], [q[0] + nx * 9 - 1, q[1] + ny * 9 + 1]], '#c89a4a', 1); }
  S.forEach(({ p, a }) => at(x, p[0], p[1], a, 1, () => part(x, tubeLoop([[-2.6, 3], [-2.9, -5.6], [0, -7.2], [2.9, -5.6], [2.6, 3]]), PL, { lw: 0.6, fn: x => { line(x, ED[3], 1.1, -2.6, 1.6, 2.6, 1.6); dot(x, ED[4], 0, -4.4, 0.9); } })));
  const h = S[20]; at(x, h.p[0], h.p[1], h.a, 1, () => { part(x, ell(3.4, -2, 4, 4.6), PL, { lw: 0.6 }); dot(x, CL, 4.6, -3.6, 1.1); dot(x, '#f0c040', 4.6, -3.6, 0.55); stroke(x, CL, 1.1, [[6, -4], [12, -9], [16, -6]]); stroke(x, CL, 1.1, [[6, 0], [13, 1], [16, 5]]); }); }

/** Coconut crab: the nutcracker. The biggest land crab alive, hunched over a coconut and tearing it open with a claw that can crush bone. */
function coconutCrab(x: Ctx) { const BL = ramp('#2e4a9a'), OR = '#e8742a';
  sand(x, -2, 94);
  part(x, ell(72, 50, 9.6, 8.6), ramp('#5a3a1c'), { lw: 0.7, fn: x => { const r = rng(4); for (let i = 0; i < 30; i++) line(x, '#2a1a0c', 0.6, 62 + r() * 20, 42 + r() * 16, 63 + r() * 20, 45 + r() * 16); } }); part(x, tubeLoop([[66, 44], [72, 41], [79, 45], [73, 49]]), ['#a89a84', '#c8bca8', '#e0d6c6', '#f0e8dc', '#f8f4ec', '#ffffff'], { lw: 0.55 });
  for (const P of [[[30, 40], [18, 28], [8, 56]], [[36, 40], [28, 24], [20, 57]], [[44, 40], [46, 24], [58, 56]]] as Pt[][]) jl(x, P, '#2e4a9a', 2.6, OR);
  part(x, tubeLoop([[14, 46], [18, 36], [30, 32], [36, 40], [32, 50], [20, 52]]), BL, { lw: 0.7, soft: 1.3, fn: x => { for (let i = 0; i < 4; i++) stroke(x, BL[0], 1, [[18 + i * 4, 34], [20 + i * 4, 44], [18 + i * 4, 52]]); } });
  part(x, tubeLoop([[30, 44], [32, 30], [44, 24], [56, 28], [58, 40], [48, 48], [36, 48]]), BL, { lw: 0.75, soft: 1.5, fn: x => { const r = rng(6); for (let i = 0; i < 18; i++) dot(x, i % 2 ? OR : BL[5], 32 + r() * 24, 26 + r() * 20, 0.8); x.globalAlpha = 0.7; stroke(x, BL[5], 2, [[36, 30], [44, 26.6], [52, 28.6]]); x.globalAlpha = 1; } });
  jl(x, [[52, 44], [58, 52], [66, 56]], '#2e4a9a', 2.4, OR);
  part(x, tube([[54, 36, 4], [62, 32, 4.6], [68, 36, 5]], 1, 1), BL, { lw: 0.65 }); part(x, tubeLoop([[64, 34], [72, 30], [80, 34], [78, 38], [70, 37]]), BL, { lw: 0.6 }); part(x, tubeLoop([[66, 39], [74, 39.6], [79, 41], [72, 43.6], [66, 42]]), BL, { lw: 0.6 }); tri(x, OR, 78, 34.6, 80.6, 34.4, 78.6, 37.4);
  for (const [ex, ey] of [[56, 24], [59, 25]] as const) { line(x, CL, 1.9, ex - 1, 29, ex, ey); dot(x, CL, ex, ey, 1.6); dot(x, '#e02a1a', ex, ey, 0.9); } stroke(x, CL, 1, [[58, 27], [68, 16], [78, 14]]); stroke(x, CL, 1, [[56, 27], [62, 12], [70, 6]]); }

/** Tarantula: the threat. Reared back on its hind legs with the front pairs lifted high and the fangs bared, every limb furred and banded in rust. */
function tarantula(x: Ctx) { const BR = ramp('#3a2418'), OR = '#e8742a';
  const hairy = (P: Pt[], far: boolean) => { const w = far ? 3 : 3.8; stroke(x, CL, w + 1.4, P); stroke(x, far ? '#22140c' : '#4a2e1c', w, P); for (let i = 1; i < P.length - 1; i++) dot(x, OR, P[i][0], P[i][1], w * 0.56); const r = rng(P[0][0] | 0); for (let s = 0; s < P.length - 1; s++) for (let i = 0; i < 5; i++) { const t = r(), px = P[s][0] + (P[s + 1][0] - P[s][0]) * t, py = P[s][1] + (P[s + 1][1] - P[s][1]) * t; line(x, CL, 0.6, px, py, px + (r() - 0.5) * 5, py - 2.6); } };
  hairy([[44, 38], [50, 22], [58, 6], [66, 2]], true); hairy([[38, 42], [30, 30], [20, 44], [14, 59]], true); hairy([[42, 42], [40, 28], [50, 44], [56, 59]], true);
  part(x, ell(22, 42, 13, 11, -0.3), BR, { lw: 0.75, soft: 1.4, fn: x => { const r = rng(5); for (let i = 0; i < 70; i++) { const px = 8 + r() * 28, py = 30 + r() * 24; line(x, i % 3 ? '#140c08' : '#c85a2a', 0.6, px, py, px - 2.4, py - 2); } } });
  part(x, ell(42, 36, 9.6, 7.6, -0.5), BR, { lw: 0.7, soft: 1.2, fn: x => { x.globalAlpha = 0.85; for (let i = 0; i < 6; i++) line(x, '#c87a3a', 0.9, 42, 36, 42 + Math.cos(i * 1.05) * 8, 36 + Math.sin(i * 1.05) * 6); x.globalAlpha = 1; } });
  for (const [ex, ey] of [[47, 29], [49.6, 30.6]] as const) { dot(x, CL, ex, ey, 1.2); dot(x, '#e8e0c8', ex + 0.2, ey - 0.2, 0.5); }
  for (const dx of [0, 3.4]) { part(x, tube([[49 + dx, 35, 2.4], [51 + dx, 40, 2.2]], 1, 1), ramp('#8a1a14'), { lw: 0.55 }); tri(x, CL, 50 + dx, 41, 52.6 + dx, 41, 50.6 + dx, 47); }
  hairy([[36, 44], [26, 34], [14, 48], [6, 59]], false); hairy([[40, 44], [42, 32], [54, 46], [62, 59]], false); hairy([[46, 40], [58, 30], [68, 14], [78, 12]], false); hairy([[48, 42], [62, 38], [74, 26], [84, 28]], false); }

/** Emperor scorpion: the armoured duellist. Claws spread wide and low, the segmented tail arched right over its back with the sting hanging ready. */
function scorpion(x: Ctx) { const BK = ramp('#1c2644'), HL = '#6a8ad8', ST = ramp('#a83a16');
  sand(x, -2, 96);
  for (const P of [[[34, 46], [26, 38], [18, 58]], [[40, 46], [36, 36], [30, 58]], [[46, 46], [48, 36], [52, 58]], [[52, 46], [58, 38], [62, 58]]] as Pt[][]) jl(x, P, '#26325a', 1.9);
  const T = along([[30, 44], [18, 40], [10, 28], [14, 14], [28, 6], [42, 10]], 6); T.forEach(({ p, a }, i) => at(x, p[0], p[1], a, 1, () => part(x, ell(0, 0, 4.4, 4 - i * 0.26), BK, { lw: 0.65, fn: x => { x.globalAlpha = 0.85; line(x, HL, 1.1, -2.6, -2.4 + i * 0.2, 2.6, -2.4 + i * 0.2); x.globalAlpha = 1; } })));
  part(x, ell(46, 14, 4.4, 3.8, 0.6), ST, { lw: 0.6 }); stroke(x, CL, 2.4, [[49, 16], [53, 21], [50, 26]]); stroke(x, '#f0c890', 1, [[49, 16], [53, 21], [50, 26]]);
  part(x, tube([[28, 45, 5.6], [40, 44, 7.4], [52, 44, 7], [60, 44, 5.4]], 1, 0.9), BK, { lw: 0.7, soft: 1.3, fn: x => { for (let i = 0; i < 7; i++) line(x, '#0a0e1c', 1.1, 30 + i * 4.4, 36, 29 + i * 4.4, 52); x.globalAlpha = 0.85; stroke(x, HL, 1.8, [[32, 40], [44, 38], [56, 39.6]]); x.globalAlpha = 1; } });
  for (const [far, dy] of [[true, -9], [false, 3]] as const) { const C = far ? '#141c34' : '#26325a'; jl(x, [[60, 43], [68, 40 + dy], [74, 42 + dy]], C, 3);
    part(x, ell(78, 41 + dy, 6.6, 5.4, -0.2), far ? BK.map((c, i) => BK[Math.max(0, i - 1)]) : BK, { lw: 0.65, fn: x => { x.globalAlpha = 0.85; stroke(x, HL, 1.4, [[74, 38 + dy], [80, 37 + dy]]); x.globalAlpha = 1; } });
    part(x, tubeLoop([[80, 37 + dy], [88, 33 + dy], [95, 35 + dy], [88, 37.6 + dy], [82, 40 + dy]]), BK, { lw: 0.6 }); part(x, tubeLoop([[81, 43 + dy], [88, 42 + dy], [94, 40 + dy], [89, 45.6 + dy], [81, 46 + dy]]), BK, { lw: 0.6 }); }
  dot(x, CL, 58, 40, 1.2); dot(x, '#f0c040', 58, 40, 0.6); }

type P = (x: Ctx, st: number, s: Spec) => void;
export const PLANS: Record<string, P> = { hornet, hercules, centipede, anomalo, trilobite, horseshoe, nautilus: nautilus, octoGiant: octopus, lionsMane, boxJelly, spiderCrab, seaScorpion, meganeura, arthropleura, coconutCrab, tarantula, scorpion };
void [LEAF, ROCK];
