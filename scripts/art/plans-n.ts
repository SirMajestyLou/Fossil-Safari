// Body plans, part N: the birds and the flying reptiles, each in its own pose.
// A small feather kit (single feathers, fans, a wing built from coverts, secondaries and fingered primaries, a hooked
// raptor head, grasping talons) and a painter per animal. All face right; ground is y = 60.
import type { Ctx } from './lib';
import { rng } from './lib';
import { tube, poly, ell, tubeLoop, part, stroke, line, dot, tri, ramp, type TubePt, type Pt, props, prop } from './geom';
import { kit, type Spec } from './plans-a';
import { surface } from './plans-k';
import { dHead } from './plans-l';

const CL = '#0c0806', GAPE = ['#140406', '#1c0608', '#24080a', '#2c0a0c', '#340c10', '#3c1014'];
const YEL = ['#7a5a08', '#b08810', '#dcb018', '#f4cc2a', '#fbe060', '#fff2a0'], WHT = ['#8a8a84', '#b8b8b0', '#d8d8d0', '#ecece6', '#f8f8f4', '#ffffff'], BARK = ['#2a1e14', '#463222', '#624832', '#7e6044', '#9a7a5a', '#b49674'], DEAD = ['#3a3a38', '#5c5c58', '#7e7e78', '#9e9e96', '#bcbcb4', '#d8d8d0'];
props(BARK, DEAD); void prop;
props(['#0e0a08', '#1c1410', '#2a2018', '#3a2c22', '#4c3a2c', '#5e4a38'], ['#c8b870', '#dccc84', '#ecdc9c', '#f6eab4', '#fcf4d0', '#fffbe8'], ['#62a8d4', '#96cbea', '#c6e6f6', '#e4f4fb', '#f6fcff', '#ffffff']);
const at = (x: Ctx, hx: number, hy: number, a: number, k: number, fn: () => void) => { x.save(); x.translate(hx, hy); x.rotate(a); x.scale(k, k); fn(); x.restore(); };
const L = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

const feather = (x: Ctx, R: string[], bx: number, by: number, tx: number, ty: number, w: number, tip?: string) => { const dx = tx - bx, dy = ty - by, n = Math.hypot(dx, dy) || 1, px = -dy / n * w, py = dx / n * w, mx = bx + dx * 0.62, my = by + dy * 0.62;
  part(x, tubeLoop([[bx + px * 0.6, by + py * 0.6], [mx + px, my + py], [tx, ty], [mx - px, my - py], [bx - px * 0.6, by - py * 0.6]]), R, { lw: 0.6, fn: x => { line(x, R[0], 0.6, bx, by, tx, ty); if (tip) { x.globalAlpha = 0.95; dot(x, tip, bx + dx * 0.86, by + dy * 0.86, w * 1.1, w * 1.1); x.globalAlpha = 1; } } }); };
const fan = (x: Ctx, R: string[], bx: number, by: number, a0: number, a1: number, n: number, len: number, w: number, tip?: string) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / Math.max(1, n - 1), l = len * (0.82 + 0.18 * Math.sin(i / Math.max(1, n - 1) * 3.14)); feather(x, R, bx, by, bx + Math.cos(a) * l, by + Math.sin(a) * l, w, tip); } };
type WingO = { np?: number; ns?: number; tip?: string; patch?: string; fing?: number };
/** a spread wing: shoulder, wrist, tip; flight feathers hang `depth` to one side (sign), fingered primaries at the tip, coverts laid over the arm */
function wing(x: Ctx, COV: string[], FL: string[], sh: Pt, wr: Pt, tp: Pt, depth: number, sign: number, o: WingO = {}) {
  const dx = tp[0] - sh[0], dy = tp[1] - sh[1], n = Math.hypot(dx, dy) || 1, d: Pt = [dx / n, dy / n], p: Pt = [-d[1] * sign, d[0] * sign], ns = o.ns ?? 5, np = o.np ?? 6, fw = depth * 0.17;
  for (let i = 0; i < ns; i++) { const b = L(sh, wr, (i + 0.4) / ns), k = depth * (0.78 + 0.22 * i / ns); feather(x, FL, b[0], b[1], b[0] + p[0] * k - d[0] * depth * 0.12, b[1] + p[1] * k - d[1] * depth * 0.12, fw, o.patch); }
  const inner: Pt = [wr[0] + p[0] * depth * 1.04, wr[1] + p[1] * depth * 1.04], fg = o.fing ?? 0.12;
  for (let i = 0; i < np; i++) { const u = i / (np - 1), b = L(wr, L(wr, tp, 0.45), u), t0 = L(inner, tp, u), bow = Math.sin(u * 3.14) * depth * fg, t: Pt = [t0[0] + d[0] * bow + p[0] * bow, t0[1] + d[1] * bow + p[1] * bow]; feather(x, FL, b[0], b[1], t[0], t[1], fw * 0.9, o.tip); }
  const e = L(wr, tp, 0.5); part(x, tube([[sh[0], sh[1], depth * 0.3], [wr[0] + p[0] * depth * 0.1, wr[1] + p[1] * depth * 0.1, depth * 0.3], [e[0] + p[0] * depth * 0.08, e[1] + p[1] * depth * 0.08, depth * 0.15]], 1, 1), COV, { lw: 0.55, fn: x => { for (let i = 0; i < 6; i++) { const c = L(sh, e, (i + 0.5) / 6); stroke(x, COV[0], 0.7, [[c[0] - d[0] * 1.6 + p[0] * depth * 0.14, c[1] - d[1] * 1.6 + p[1] * depth * 0.14], [c[0] + p[0] * depth * 0.26, c[1] + p[1] * depth * 0.26], [c[0] + d[0] * 1.6 + p[0] * depth * 0.14, c[1] + d[1] * 1.6 + p[1] * depth * 0.14]], 0.8); } } });
}
type RHeadO = { beak?: string[]; tipC?: string; iris?: string; open?: number; under?: () => void; over?: () => void; big?: number };
/** a bird of prey's head: round skull, heavy brow, hooked beak with a dark tip */
const rHead = (x: Ctx, R: string[], hx: number, hy: number, a: number, k: number, o: RHeadO = {}) => at(x, hx, hy, a, k, () => { const B = o.beak ?? YEL, op = o.open ?? 0, bg = o.big ?? 1; o.under?.();
  if (op > 0.1) { part(x, tubeLoop([[3, 0.6], [8 * bg, 1], [7 * bg, 2 + op * 4], [3, 2.6 + op]]), GAPE, { line: false, flat: true }); x.save(); x.translate(3.2, 1.6); x.rotate(op * 0.6); x.translate(-3.2, -1.6); }
  part(x, tubeLoop([[3, 1.2], [7 * bg, 1.7], [6.2 * bg, 3], [3, 2.9]]), B, { lw: 0.45 }); if (op > 0.1) x.restore();
  part(x, ell(0, 0, 4.9, 4.4), R, { lw: 0.55 });
  part(x, tubeLoop([[3.2, -2.2], [6.6 * bg, -2], [9 * bg, -0.2], [9.2 * bg, 2.4], [8 * bg, 3.8], [7.2 * bg, 1.5], [3.4, 1.3]]), B, { lw: 0.5 }); tri(x, o.tipC ?? '#1a1410', 7.6 * bg, -1.2, 9.2 * bg, 0.6, 8 * bg, 3.8); dot(x, CL, 5.2, -0.8, 0.45);
  o.over?.(); dot(x, CL, 1.9, -0.9, 1.5, 1.3); dot(x, o.iris ?? '#f0b020', 1.9, -0.9, 0.9); dot(x, CL, 2.1, -0.9, 0.45); stroke(x, CL, 1.2, [[-0.8, -2.8], [1.8, -2.9], [4, -1.9]]); });
/** a grasping foot: three toes forward and one back, each ending in a black hooked claw */
const talons = (x: Ctx, bx: number, by: number, a: number, k = 1, C = '#f4cc2a') => at(x, bx, by, a, k, () => { const T: [number, number][] = [[5.4, -2.6], [6.4, 0], [5.4, 2.6], [-3.4, 0.6]];
  for (const [tx, ty] of T) line(x, CL, 2.6, 0, 0, tx, ty); for (const [tx, ty] of T) { line(x, C, 1.5, 0, 0, tx, ty); const s = tx > 0 ? 1 : -1; tri(x, CL, tx - s * 0.4, ty - 0.9, tx + s * 0.6, ty + 0.5, tx + s * 2.6, ty + 2.6); } });
const body = (x: Ctx, R: string[], S: TubePt[], belly?: string[], bars?: string, cap = 1, cap0 = 0.8) => part(x, tube(S, cap, cap0), R, { soft: 1.3, lw: 0.6, fn: x => { if (belly) { x.globalAlpha = 0.95; part(x, tube(S.map((p, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1; return [p[0] - dy / n * p[2] * 0.6, p[1] + dx / n * p[2] * 0.6, p[2] * 0.56] as TubePt; }), 0.9, 0.5), belly, { line: false, flat: true }); x.globalAlpha = 1; }
  if (bars) { x.globalAlpha = 0.85; for (let i = 0; i < 16; i++) line(x, bars, 0.9, -10 + i * 3, -20, 30 + i * 3, 80); x.globalAlpha = 1; } const r = rng(3); for (let i = 0; i < 60; i++) { x.globalAlpha = 0.5; const px = r() * 100, py = -10 + r() * 80; stroke(x, R[0], 0.5, [[px - 1.2, py], [px, py + 1.2], [px + 1.2, py]]); } x.globalAlpha = 1; } });
const snag = (x: Ctx, R: string[], P: TubePt[], twigs: readonly (readonly [number, number, number, number])[] = []) => { for (const [ax, ay, bx, by] of twigs) { line(x, R[0], 2.6, ax, ay, bx, by); line(x, R[3], 1.5, ax, ay, bx, by); } part(x, tube(P, 0.5, 0.5), R, { lw: 0.6, fn: x => { for (let i = 0; i < 8; i++) line(x, R[0], 0.7, -10 + i * 13, -10, -4 + i * 13, 80); } }); };

// ---------------------------------------------------------------- birds of prey

/** Golden eagle: the strike. Dropping onto prey with wings thrown up and back, tail fanned as a brake, both feet swung forward with the talons open. */
function golden(x: Ctx, st: number, s: Spec) { const B = ramp('#5a3c1e'), D = ramp('#2e1c0c'), G = ramp('#c89030');
  wing(x, D, D, [47, 27], [53, 8], [47, -10], 15, -1);
  fan(x, D, 31, 29, 2.5, 3.5, 7, 15, 2.2, '#8a8478');
  body(x, B, [[30, 29, 4], [38, 31, 7.4], [48, 35, 8.6], [56, 40, 7]]);
  for (const [P, tx, ty, a] of [[[[50, 42, 4.6], [58, 48, 3], [65, 51, 1.8]], 67, 52, 0.4], [[[45, 42, 4.6], [52, 50, 3], [58, 56, 1.8]], 60, 58, 0.7]] as [TubePt[], number, number, number][]) { part(x, tube(P, 0.8, 0.8), B, { lw: 0.55 }); talons(x, tx, ty, a, 1.25); }
  wing(x, B, D, [45, 29], [36, 11], [20, -4], 16, -1, { tip: '#0e0804' });
  rHead(x, G, 60, 40, 0.55, 1.02, { iris: '#b8701a' }); }

/** Bald eagle: the scream. Feet locked on a dead snag, wings shrugged half open, white head thrown forward with the yellow beak wide. */
function bald(x: Ctx, st: number, s: Spec) { const B = ramp('#3e2a1a'), D = ramp('#22160c');
  snag(x, DEAD, [[38, 62, 5.4], [41, 52, 4.6], [43, 45, 4]], [[40, 54, 26, 46], [42, 56, 56, 50]]);
  wing(x, D, D, [47, 27], [62, 22], [79, 33], 14, 1);
  fan(x, WHT, 39, 44, 1.6, 2.5, 6, 14, 2.4);
  body(x, B, [[38, 46, 4.4], [41, 38, 8], [45, 29, 8.4], [48, 21, 6.2]]);
  talons(x, 42, 46, 0.3, 1.1); talons(x, 46, 45, 0.2, 1.1);
  wing(x, B, D, [44, 28], [29, 24], [12, 37], 15, -1);
  part(x, ell(49, 20, 5.4, 5), WHT, { lw: 0.55 }); rHead(x, WHT, 51, 16, -0.28, 1.08, { open: 0.75, iris: '#f4e060', big: 1.1 }); }

/** Harpy eagle: the watcher. Upright on a rainforest bough, split crest raised, a black chest band over white, legs as thick as a wrist ending in bear-sized claws. */
function harpy(x: Ctx, st: number, s: Spec) { const G = ramp('#565c66'), D = ramp('#24282e'), HD = ramp('#9aa0a8');
  x.save(); x.translate(46, 60); x.scale(1.5, 1.5); x.translate(-46, -56);
  for (let i = 0; i < 5; i++) feather(x, i % 2 ? D : ['#6e747c', '#8a9098', '#a6acb4', '#c0c6cc', '#d8dce0', '#eceef0'], 39, 50, 33 + i * 2.6, 70 - Math.abs(i - 2), 2.6, i % 2 ? '#c8ccd0' : '#24282e');
  snag(x, BARK, [[24, 55, 4.2], [46, 53, 4.8], [70, 55, 4.2]], [[62, 53, 70, 46]]);
  body(x, G, [[39, 50, 5.4], [41, 40, 9.6], [45, 28, 10], [47, 18, 7.2]], WHT);
  part(x, tubeLoop([[45, 21], [53, 22], [56, 29], [50, 31], [44, 28]]), D, { lw: 0.5, flat: true });
  part(x, tubeLoop([[40, 22], [47, 30], [45, 44], [38, 52], [33, 44], [34, 30]]), D, { lw: 0.6, fn: x => { for (let i = 0; i < 6; i++) stroke(x, '#8a9098', 0.8, [[34.6, 28 + i * 3.6], [39, 31 + i * 3.6], [44.6, 28 + i * 3.6]], 0.9); } });
  for (const k of [0, 6]) { part(x, tube([[47 + k, 42, 3.6], [48 + k, 48, 2.6]], 0.8, 0.8), WHT, { lw: 0.55 }); talons(x, 48 + k, 50.6, 0.5, 1.5); }
  rHead(x, HD, 49, 13, 0.1, 1.12, { beak: ['#101014', '#1c1c22', '#2a2a32', '#3a3a44', '#50505c', '#6a6a78'], iris: '#c8ccd0', big: 1.08, under: () => { feather(x, D, -1, -3, -7, -11, 1.8, '#c8ccd0'); feather(x, D, 0.6, -3.6, -1.6, -13, 1.8, '#c8ccd0'); feather(x, D, 2, -3.6, 3.4, -12, 1.6, '#c8ccd0'); } });
  x.restore(); }

/** Great horned owl: the threat. Facing you on a stump, wings fanned out and forward into a shield twice its size, ear tufts up, yellow eyes locked on. */
function owl(x: Ctx, st: number, s: Spec) { const B = ramp('#8a6a44'), D = ramp('#4a3420'), F = ramp('#c8a474');
  part(x, tubeLoop([[36, 62], [37, 52], [46, 50], [55, 52], [56, 62]]), BARK, { lw: 0.6, fn: x => { for (let i = 0; i < 4; i++) line(x, BARK[0], 0.7, 39 + i * 5, 52, 38 + i * 5, 62); } });
  wing(x, B, D, [39, 27], [20, 17], [3, 36], 21, -1, { np: 7, ns: 5, tip: '#2a1a0c', patch: '#c8a474' }); wing(x, B, D, [53, 27], [72, 17], [89, 36], 21, 1, { np: 7, ns: 5, tip: '#2a1a0c', patch: '#c8a474' });
  part(x, ell(46, 37, 10.6, 14.6), F, { lw: 0.65, soft: 1.3, fn: x => { for (let r = 0; r < 8; r++) for (let i = 0; i < 6; i++) stroke(x, D[1], 0.8, [[36 + i * 3.6 + (r % 2) * 1.8, 27 + r * 3.2], [37.6 + i * 3.6 + (r % 2) * 1.8, 28.2 + r * 3.2], [39.2 + i * 3.6 + (r % 2) * 1.8, 27 + r * 3.2]], 0.9); } });
  for (const k of [-1, 1]) { talons(x, 46 + k * 4, 51, 1.57, 1.1); feather(x, D, 46 + k * 7, 8, 46 + k * 11, -3, 2); }
  part(x, tubeLoop([[35, 16], [37, 8], [46, 5], [55, 8], [57, 16], [54, 23], [46, 26], [38, 23]]), B, { lw: 0.65 });
  for (const k of [-1, 1]) { part(x, ell(46 + k * 5.2, 14.6, 5, 5.2), F, { lw: 0.5 }); dot(x, CL, 46 + k * 5, 14.6, 3.2); dot(x, '#f8d020', 46 + k * 5, 14.6, 2.6); dot(x, CL, 46 + k * 4.6, 14.8, 1.3); dot(x, '#ffffff', 46 + k * 5.4, 13.6, 0.5); stroke(x, CL, 1.4, [[46 + k * 1.4, 11.6], [46 + k * 9.6, 9]]); }
  part(x, tubeLoop([[44.6, 17], [47.4, 17], [46, 21.6]]), ['#2a2218', '#3a3024', '#4a3e30', '#5a4c3c', '#6a5a48', '#7a6854'], { lw: 0.45 }); part(x, ell(46, 23.4, 3.6, 1.6), WHT, { line: false }); }

/** Great horned owl, version two: the night watch. Perched on a branch against a full moon, body side-on, the great tufted head swivelled to fix you with yellow eyes, plumage barred and mottled like bark. */
function owl2(x: Ctx, st: number, s: Spec) { const B = ramp('#7a5a3a'), D = ramp('#3a2816'), F = ramp('#d8b684'), RU = ramp('#b8743a'), MOON = ['#c8b870', '#dccc84', '#ecdc9c', '#f6eab4', '#fcf4d0', '#fffbe8'];
  part(x, ell(50, 22, 21, 21), MOON, { lw: 0.5, fn: x => { x.globalAlpha = 0.5; dot(x, MOON[0], 58, 14, 4); dot(x, MOON[0], 44, 30, 3); dot(x, MOON[0], 62, 28, 2.4); x.globalAlpha = 1; } });
  for (let i = 0; i < 4; i++) feather(x, i % 2 ? D : B, 38 + i * 2, 50, 35 + i * 2.6, 64, 2.6, '#e8d8b4');
  snag(x, ['#0e0a08', '#1c1410', '#2a2018', '#3a2c22', '#4c3a2c', '#5e4a38'], [[18, 55, 3.6], [46, 52, 4.4], [76, 54, 3.4]], [[64, 53, 74, 45], [28, 54, 20, 47]]);
  part(x, tubeLoop([[35, 50], [32, 37], [36, 25], [46, 21], [55, 25], [58, 38], [54, 50], [45, 53]]), F, { lw: 0.7, soft: 1.3, fn: x => { for (let r = 0; r < 8; r++) for (let i = 0; i < 5; i++) stroke(x, D[1], 1, [[40 + i * 3.8 + (r % 2) * 1.9, 27 + r * 3.2], [41.8 + i * 3.8 + (r % 2) * 1.9, 28.4 + r * 3.2], [43.6 + i * 3.8 + (r % 2) * 1.9, 27 + r * 3.2]]); } });
  part(x, tubeLoop([[38, 24], [44, 30], [44, 44], [38, 52], [32, 46], [32, 32]]), B, { lw: 0.65, fn: x => { for (let r = 0; r < 6; r++) { stroke(x, D[0], 1.1, [[32, 29 + r * 4], [38, 32 + r * 4], [44, 29 + r * 4]]); for (let i = 0; i < 3; i++) dot(x, '#f0e2c0', 34 + i * 3.6, 30.6 + r * 4 + (i % 2), 0.8); } } });
  for (const k of [0, 6]) { part(x, ell(45 + k, 50.6, 3, 2.6), F, { lw: 0.5 }); talons(x, 45 + k, 52.6, 0.9, 0.9, '#d8c8a0'); }
  for (const k of [-1, 1]) feather(x, D, 46 + k * 7.6, 6, 46 + k * 13, -6, 2.4, '#7a5a3a');
  part(x, tubeLoop([[33, 14], [35, 5], [46, 1.6], [57, 5], [59, 14], [56, 22.6], [46, 26], [36, 22.6]]), B, { lw: 0.7, fn: x => { for (let i = 0; i < 9; i++) dot(x, i % 2 ? D[0] : '#f0e2c0', 36 + i * 2.6, 4.6 + Math.abs(i - 4) * 0.6, 0.8); } });
  for (const k of [-1, 1]) { part(x, ell(46 + k * 5.8, 13.6, 5.6, 5.8), RU, { lw: 0.6 }); dot(x, CL, 46 + k * 5.4, 13.6, 3.6); dot(x, '#f8d020', 46 + k * 5.4, 13.6, 2.9); dot(x, CL, 46 + k * 5, 13.8, 1.5); dot(x, '#ffffff', 46 + k * 5.8, 12.4, 0.6); stroke(x, '#f4ecd8', 1.5, [[46 + k * 1, 10.6], [46 + k * 9.6, 7.4]]); stroke(x, CL, 1, [[46 + k * 1.2, 9.2], [46 + k * 10, 5.8]]); }
  part(x, tubeLoop([[44.4, 16], [47.6, 16], [46, 21.6]]), ['#1a1410', '#2a2218', '#3a3024', '#4a3e30', '#5a4c3c', '#6a5a48'], { lw: 0.5 }); part(x, ell(46, 24.6, 5.6, 2), WHT, { lw: 0.45 }); }

/** Andean condor: the glide. Three-metre wings held flat and wide with the tips spread like fingers, white collar and wing panels, banking on a mountain updraft. */
function condor(x: Ctx, st: number, s: Spec) { const B = ramp('#2a2a32'), D = ['#000000', '#0a0a0e', '#1a1a20', '#2e2e38', '#5a5a66', '#8a8a96'], SK = ramp('#b87a80');
  x.save(); x.translate(46, 30); x.rotate(-0.16); x.translate(-46, -30);
  fan(x, D, 46, 38, 1.1, 2.04, 7, 17, 2.8);
  wing(x, B, D, [40, 30], [19, 23], [-3, 27], 15, -1, { np: 6, ns: 5, patch: '#e8e8e4', fing: 0.4 }); wing(x, B, D, [52, 30], [73, 23], [95, 27], 15, 1, { np: 6, ns: 5, patch: '#e8e8e4', fing: 0.4 });
  part(x, ell(46, 33, 5.8, 8.6), B, { lw: 0.6 }); part(x, ell(46, 25.6, 5.4, 2.6), WHT, { lw: 0.5 });
  part(x, ell(46, 20.6, 3.6, 4), SK, { lw: 0.55 }); part(x, tubeLoop([[44.6, 16], [46, 13], [47.4, 16]]), ramp('#7a3a44'), { lw: 0.4 }); part(x, tubeLoop([[44.4, 21.6], [47.6, 21.6], [46.6, 26], [45.4, 26]]), ['#5a5448', '#8a8270', '#b8ae96', '#d8d0b8', '#ece6d4', '#f8f4e8'], { lw: 0.45 }); for (const k of [-1, 1]) { dot(x, CL, 46 + k * 2, 20, 0.8); dot(x, '#c8301e', 46 + k * 2, 20, 0.45); }
  x.restore(); }

/** Peregrine falcon: the stoop. Wings folded to a blade, falling head-first at three hundred kilometres an hour, the air streaking past. */
function pere(x: Ctx, st: number, s: Spec) { const SL = ramp('#4a5668'), D = ramp('#1e2630');
  x.save(); x.translate(44, 30); x.rotate(0.92); x.translate(-44, -30);
  for (const [sy, x0, x1] of [[14, 0, 26], [20, -8, 14], [42, -6, 18], [47, 2, 28], [30, -14, 2]] as const) { line(x, CL, 1.9, x0, sy, x1, sy); line(x, '#ffffff', 0.9, x0, sy, x1, sy); }
  fan(x, D, 26, 30, 2.95, 3.33, 5, 16, 1.9, '#c8ccd0');
  part(x, tubeLoop([[52, 22], [36, 17], [14, 21], [4, 27], [26, 27], [48, 28]]), D, { lw: 0.6, fn: x => { for (let i = 0; i < 6; i++) line(x, SL[4], 0.7, 44 - i * 6, 20, 8 + i * 2, 25 + i * 0.3); } });
  body(x, SL, [[22, 30, 3], [32, 30, 6.4], [44, 30, 8], [54, 30, 6.8]], WHT);
  for (let i = 0; i < 9; i++) stroke(x, D[1], 1, [[28 + i * 3, 32.6], [28.6 + i * 3, 35.6], [28 + i * 3, 37.6]]);
  part(x, tubeLoop([[52, 37], [38, 42], [18, 40], [8, 35], [28, 34], [48, 33]]), D, { lw: 0.6, fn: x => { for (let i = 0; i < 6; i++) line(x, SL[4], 0.7, 46 - i * 6, 37, 10 + i * 2, 36); } });
  talons(x, 34, 38.6, 3.0, 0.8);
  rHead(x, D, 59, 30, 0, 0.98, { iris: '#1a1208', over: () => { part(x, tubeLoop([[1, 1], [3.6, 1.2], [2.6, 4.2], [0, 3.4]]), D, { line: false, flat: true }); part(x, tubeLoop([[-3.6, 2], [0, 3.6], [-1, 4.4], [-4, 3.6]]), WHT, { line: false, flat: true }); dot(x, '#f4cc2a', 1.9, -0.9, 2); } });
  x.restore(); }

/** Wandering albatross: the long glide. The widest wings of any bird, stiff and narrow, banked so steeply over the swell that one tip skims the water. */
function alba(x: Ctx, st: number, s: Spec) { const D = ramp('#16181c'), PK = ['#a85a60', '#cc8088', '#e4a4a8', '#f2c2c4', '#fadada', '#fff0f0'];
  wing(x, WHT, D, [52, 27], [68, 14], [86, -6], 12, 1, { np: 6, ns: 6, fing: 0.04 });
  fan(x, D, 37, 35, 2.6, 3.0, 4, 8, 1.7);
  body(x, WHT, [[34, 36, 3.4], [41, 33, 7.4], [50, 30, 8.4], [58, 28, 6.4]]);
  wing(x, WHT, D, [45, 33], [27, 38], [6, 52], 12.6, -1, { np: 6, ns: 6, fing: 0.04 });
  at(x, 62, 26, -0.1, 1.25, () => { part(x, ell(0, 0, 4.4, 4), WHT, { lw: 0.55 }); part(x, tubeLoop([[3, -1.6], [10, -1], [13.6, 0], [14, 2.6], [12.6, 2.2], [10, 1.6], [3, 1.6]]), PK, { lw: 0.5 }); stroke(x, CL, 0.5, [[12.6, 1.2], [4, 0.8]]); dot(x, CL, 1.6, -0.8, 1.2); dot(x, '#2a1a10', 1.6, -0.8, 0.7); stroke(x, '#5a5e66', 0.9, [[-0.6, -2.2], [1.8, -2.4], [3.4, -1.6]]); });
  surface(x, 55, -6, 96, [[2, 6, -2], [-3, 4, -1], [8, 4, 2]], 8); }

/** Wandering albatross, version two: seen from above as it banks. Clean black wings longer than a car laid in one slanted line, white body and white wing roots, the big pink hooked bill leading, a swell rolling under the lower wingtip. */
function alba2(x: Ctx, st: number, s: Spec) { const D = ['#050506', '#0e0e12', '#1a1a20', '#2a2a32', '#44444e', '#6a6a76'], PK = ['#a85a60', '#cc8088', '#e4a4a8', '#f2c2c4', '#fadada', '#fff0f0'];
  surface(x, 56, -6, 60, [[2, 5, -2], [12, 4, 1]], 7);
  part(x, tubeLoop([[52, 25], [66, 13], [82, 1], [94, -6], [86, 6], [70, 21], [56, 33]]), D, { lw: 0.7, fn: x => { part(x, tubeLoop([[52, 25], [62, 17], [66, 24], [56, 33]]), WHT, { line: false, flat: true }); for (let i = 0; i < 7; i++) line(x, D[4], 0.7, 64 + i * 3.6, 22 - i * 3.2, 68 + i * 3.4, 25 - i * 3.6); } });
  fan(x, D, 33, 40, 2.7, 3.1, 4, 8, 1.8);
  body(x, WHT, [[31, 41, 3.2], [39, 37, 6.6], [49, 32, 8], [58, 28, 6.4]]);
  part(x, tubeLoop([[47, 30], [31, 34], [12, 44], [-2, 54], [10, 53], [32, 46], [49, 39]]), D, { lw: 0.7, fn: x => { part(x, tubeLoop([[47, 30], [36, 33], [38, 43], [49, 39]]), WHT, { line: false, flat: true }); for (let i = 0; i < 7; i++) line(x, D[4], 0.7, 34 - i * 4, 37 + i * 1.6, 31 - i * 4, 43 + i * 1.4); } });
  at(x, 62, 26, -0.12, 1.3, () => { part(x, ell(0, 0, 4.6, 4.2), WHT, { lw: 0.55 }); part(x, tubeLoop([[3, -1.8], [10, -1.2], [13.6, -0.2], [14.2, 2.8], [12.6, 2.2], [10, 1.6], [3, 1.6]]), PK, { lw: 0.5 }); stroke(x, CL, 0.5, [[12.6, 1.2], [4, 0.6]]); dot(x, CL, 1.6, -0.8, 1.2); dot(x, '#2a1a10', 1.6, -0.8, 0.7); dot(x, '#ffffff', 2, -1.2, 0.3); stroke(x, '#3a3e46', 1, [[-0.6, -2.2], [1.8, -2.5], [3.6, -1.7]]); }); }

/** Archaeopteryx: the first bird. Clinging to a branch with the clawed fingers on its wings showing, toothed jaws open, a long bony tail feathered down both sides. */
function archae(x: Ctx, st: number, s: Spec) { const K = kit(st, s), D = ramp('#14161e'), BL = ramp('#2a3a6a');
  snag(x, BARK, [[6, 60, 3.4], [40, 52, 3.6], [80, 50, 3]], [[60, 51, 72, 42]]);
  wing(x, D, D, [51, 31], [57, 15], [51, 1], 13, -1, { np: 5, ns: 4 });
  line(x, CL, 3.4, 31, 40, 3, 47); line(x, BL[2], 2, 31, 40, 3, 47); for (let i = 0; i < 9; i++) { const bx = 29 - i * 3, by = 40.5 + i * 0.75; feather(x, i % 2 ? D : BL, bx, by, bx - 6, by - 6.4, 1.5, '#f0f0ec'); feather(x, i % 2 ? BL : D, bx, by, bx - 5, by + 7, 1.5, '#f0f0ec'); }
  body(x, BL, [[30, 40, 2.4], [38, 38, 4.8], [46, 35, 5.8], [52, 32, 4.2]], WHT);
  for (const k of [0, 5]) { part(x, tube([[40 + k, 40, 3.4], [41 + k, 46, 2]], 0.8, 0.8), BL, { lw: 0.5 }); talons(x, 41.6 + k, 50, 0.6, 0.9, '#8a8478'); }
  wing(x, BL, D, [47, 32], [41, 17], [26, 5], 14, -1, { np: 5, ns: 4, tip: '#f0f0ec' });
  for (let i = -1; i <= 1; i++) tri(x, '#f4eedc', 40.4, 16 + i * 1.4, 41.6, 17 + i * 1.4, 45.6, 13.6 + i * 2.4);
  dHead(x, { ...K, B: BL, D, BL: WHT }, 54, 30, -0.1, 0.42, { open: 0.7, sn: 1.1, deep: 0.8, teeth: 1.3, iris: '#f0c020', nose: false, under: () => { feather(x, D, -2, -3, -9, -8, 2.4); feather(x, D, -3, -1, -11, -3, 2.4); } }); }

// ---------------------------------------------------------------- big ground birds

const twoToe = (x: Ctx, C: string, fx: number, fy: number, a: number, k = 1, dagger = false) => at(x, fx, fy, a, k, () => { for (const [tx, ty] of [[7, -0.6], [4.6, 1.6]] as const) { line(x, CL, 3, 0, 0, tx, ty); } for (const [tx, ty] of [[7, -0.6], [4.6, 1.6]] as const) { line(x, C, 1.8, 0, 0, tx, ty); tri(x, CL, tx, ty - 0.9, tx, ty + 0.9, tx + 2.6, ty + 0.6); } if (dagger) { tri(x, CL, 1, -1.6, 3.4, -1.2, 9.6, -5.6); tri(x, '#e8e0cc', 1.8, -1.8, 3, -1.6, 8, -4.8); } });
const threeToe = (x: Ctx, C: string, fx: number, fy: number, a: number, k = 1, dagger = false) => at(x, fx, fy, a, k, () => { const T: [number, number][] = [[7, -2.6], [8.6, 0.2], [5.6, 2.4]]; for (const [tx, ty] of T) line(x, CL, 3.2, 0, 0, tx, ty); for (const [tx, ty] of T) { line(x, C, 1.9, 0, 0, tx, ty); tri(x, CL, tx, ty - 1, tx, ty + 1, tx + 2.8, ty + 0.7); } if (dagger) { tri(x, CL, 5.6, -3.6, 8, -3, 14, -7.6); tri(x, '#f0e8d4', 6.6, -3.8, 7.8, -3.4, 12.4, -6.6); } });
const shag = (x: Ctx, c: string, seed: number, x0: number, y0: number, x1: number, y1: number, n: number, len: number) => { const r = rng(seed); for (let i = 0; i < n; i++) { const px = x0 + r() * (x1 - x0), py = y0 + r() * (y1 - y0); x.globalAlpha = 0.8; line(x, c, 0.6, px, py, px - len * 0.3, py + len); } x.globalAlpha = 1; };

/** Southern cassowary: the stand-off. Planted on thick scaly legs with the dagger claw showing, shaggy black body, blue neck, red wattles and a horn casque on its head. */
function casso(x: Ctx, st: number, s: Spec) { const BK = ramp('#16161c'), BLU = ramp('#2a6ad0'), LG = ramp('#9a9a84'), HORN = ramp('#8a6a44');
  part(x, tube([[32, 34, 5.4], [30, 46, 2.9], [32, 56.6, 2.5]], 0.8, 0.8), ramp('#5e5e50'), { lw: 0.65, fn: x => { for (let i = 0; i < 5; i++) line(x, LG[0], 0.7, 22, 45 + i * 2.4, 34, 44.4 + i * 2.4); } }); threeToe(x, '#6e6e5e', 32.6, 58.4, 0, 1.2);
  x.save(); x.translate(0, -8);
  part(x, tubeLoop([[22, 44], [14, 40], [18, 30], [28, 24], [44, 22], [54, 28], [54, 38], [44, 46], [30, 48]]), BK, { lw: 0.65, soft: 1.3, fn: x => { shag(x, '#3a3a48', 3, 14, 22, 56, 46, 150, 5); shag(x, '#000000', 5, 14, 22, 56, 46, 80, 5); } });
  x.restore(); part(x, tube([[43, 35, 6], [46, 46, 3.1], [44, 56.6, 2.7]], 0.8, 0.8), LG, { lw: 0.65, fn: x => { for (let i = 0; i < 5; i++) line(x, LG[0], 0.7, 40, 45 + i * 2.4, 52, 44.4 + i * 2.4); } }); threeToe(x, LG[3], 44.6, 58.4, 0, 1.35, true); x.save(); x.translate(0, -8);
  part(x, tube([[51, 28, 4.8], [55, 18, 3.6], [58, 9, 3.2]], 1, 0.8), BLU, { lw: 0.6, fn: x => { x.globalAlpha = 0.9; stroke(x, '#d02a1e', 2.4, [[51, 24], [53, 16]]); x.globalAlpha = 1; } });
  for (const k of [0, 2.6]) part(x, tubeLoop([[56 + k, 15], [58.6 + k, 15], [58 + k, 23], [56.4 + k, 23]]), ramp('#d02a1e'), { lw: 0.45 });
  at(x, 59, 6, 0.1, 1, () => { part(x, tubeLoop([[-2.6, -2], [0, -9.6], [4, -9], [5.6, -2.6]]), HORN, { lw: 0.55 }); part(x, ell(0, 0, 4.2, 3.8), BLU, { lw: 0.55 }); part(x, tubeLoop([[2.6, -1.4], [9.6, 0.2], [9.4, 1.4], [2.6, 2]]), ['#16161c', '#24242c', '#34343e', '#464652', '#5a5a68', '#72727e'], { lw: 0.5 }); stroke(x, CL, 0.5, [[9, 0.8], [3.4, 0.6]]); dot(x, CL, 1.4, -0.8, 1.3); dot(x, '#e8a020', 1.4, -0.8, 0.8); dot(x, CL, 1.6, -0.8, 0.4); stroke(x, CL, 1, [[-0.6, -2.4], [1.6, -2.6], [3.2, -1.8]]); }); x.restore(); }

/** Ostrich: the display. Wings thrown up and open to show the white plumes, tail plumes lifted, one foot raised, long neck curved forward and hissing. */
function ostrich(x: Ctx, st: number, s: Spec) { const BK = ramp('#1a1a1e'), SK = ramp('#c89a94'), PL = ['#3a3a38', '#8a8a84', '#c4c4bc', '#e4e4de', '#f6f6f2', '#ffffff'];
  fan(x, PL, 28, 30, 3.2, 4.4, 9, 13, 1.7);
  part(x, tube([[38, 40, 4.6], [37, 50, 2.6], [39, 57, 2.2]], 0.8, 0.8), SK, { lw: 0.6 }); twoToe(x, SK[3], 39, 58.6, 0);
  fan(x, PL, 46, 26, 3.8, 5.2, 11, 18, 1.8);
  part(x, tubeLoop([[26, 34], [30, 26], [42, 22], [54, 25], [58, 32], [52, 40], [38, 43], [28, 40]]), BK, { lw: 0.65, soft: 1.3, fn: x => { shag(x, '#3c3c46', 3, 24, 22, 60, 42, 120, 4); } });
  part(x, tube([[44, 39, 4.6], [52, 46, 2.8], [50, 53, 2.3]], 0.8, 0.8), SK, { lw: 0.6 }); twoToe(x, SK[3], 51, 54.6, 0.4);
  fan(x, PL, 48, 30, 2.5, 3.7, 9, 16, 1.8); part(x, tube([[50, 30, 3.6], [42, 27, 3]], 1, 1), BK, { lw: 0.55 });
  part(x, tube([[55, 29, 3.8], [62, 20, 2.7], [62, 10, 2.3], [67, 3, 2.1]], 1, 0.8), SK, { lw: 0.6 });
  at(x, 68, 1, 0.2, 1, () => { part(x, tubeLoop([[2, 1], [9, 1.6], [8, 3.6], [2, 2.6]]), GAPE, { line: false, flat: true }); part(x, tubeLoop([[2, 2], [8, 3.2], [7.6, 4.4], [2, 3.2]]), ['#7a5a44', '#9a7a5e', '#b89878', '#d0b494', '#e4ceb2', '#f4e6d2'], { lw: 0.45 }); part(x, ell(0, 0, 3.6, 3.1), SK, { lw: 0.55 }); part(x, tubeLoop([[2.4, -1.8], [9.6, -0.2], [9.4, 1], [2.4, 1.2]]), ['#7a5a44', '#9a7a5e', '#b89878', '#d0b494', '#e4ceb2', '#f4e6d2'], { lw: 0.5 }); dot(x, CL, 0.8, -0.6, 1.6); dot(x, '#5a3a1a', 0.8, -0.6, 1); dot(x, '#ffffff', 1.2, -1.1, 0.4); stroke(x, CL, 0.9, [[-1.6, -2.2], [1, -2.6], [3, -1.8]]); }); }

/** Giant moa: the reach. A wingless bird taller than any person, shaggy as a kiwi, neck stretched straight up to strip a branch three and a half metres off the ground. */
function moa(x: Ctx, st: number, s: Spec) { const BR = ramp('#8a3e1c'), NK = ramp('#d09a5a'), LG = ramp('#d8cc9a'), DK = ['#120c08', '#1e1610', '#2c2018', '#3c2c20', '#4e3a2a', '#624a36'], LF = ['#16361a', '#225226', '#327034', '#488e46', '#66ac60', '#8cc884'];
  snag(x, DK, [[96, -24, 3], [78, -22, 2.6], [62, -18, 2]]); for (const [lx, ly, a] of [[64, -18, 2.2], [70, -20, 1.2], [76, -22, 2.4], [82, -23, 1.4], [60, -17, 3.0], [88, -24, 2.2]] as const) at(x, lx, ly, a, 1, () => part(x, tubeLoop([[0, 0], [5, -3.4], [13, 0], [5, 3.4]]), LF, { lw: 0.5 }));
  part(x, tube([[33, 44, 5.6], [31, 52, 3.2], [33, 57, 2.6]], 0.8, 0.8), LG, { lw: 0.6 }); talons(x, 33, 58.6, 0, 1.1, '#e8dcae');
  part(x, tubeLoop([[22, 46], [18, 38], [24, 28], [38, 24], [50, 27], [54, 36], [48, 46], [34, 50]]), BR, { lw: 0.65, soft: 1.3, fn: x => { shag(x, BR[0], 3, 16, 22, 56, 50, 170, 5.6); shag(x, '#e8a060', 7, 16, 22, 56, 38, 70, 5); x.globalAlpha = 0.9; part(x, tubeLoop([[24, 42], [36, 46], [48, 42], [46, 48], [34, 51], [24, 47]]), ['#3a1a0c', '#4a2210', '#5a2a14', '#6a3218', '#7a3a1c', '#8a4220'], { line: false, flat: true }); x.globalAlpha = 1; } });
  part(x, tube([[42, 44, 6], [44, 52, 3.4], [43, 57, 2.8]], 0.8, 0.8), LG, { lw: 0.6, fn: x => shag(x, BR[1], 4, 36, 38, 50, 48, 20, 4) }); talons(x, 43.6, 58.6, 0, 1.2, '#e8dcae');
  part(x, tube([[48, 30, 5], [50, 16, 3.6], [52, 2, 3], [54, -9, 2.6]], 1, 0.8), NK, { lw: 0.65, fn: x => shag(x, NK[0], 9, 44, -12, 58, 34, 50, 4) });
  at(x, 55, -12, -0.5, 1, () => { part(x, tubeLoop([[2, 1], [9, 1.4], [8, 4], [2, 2.6]]), GAPE, { line: false, flat: true }); part(x, tubeLoop([[2, 2.2], [8, 3.6], [7.4, 4.8], [2, 3.4]]), DK, { lw: 0.45 }); part(x, ell(0, 0, 3.4, 3), NK, { lw: 0.55 }); part(x, tubeLoop([[2.2, -1.8], [9, -0.6], [9.6, 0.8], [2.2, 1.2]]), DK, { lw: 0.5 }); dot(x, CL, 0.8, -0.6, 1.2); dot(x, '#c88a2a', 0.8, -0.6, 0.7); dot(x, CL, 1, -0.6, 0.35); }); }

/** Wandering albatross, version three: the sky-call. The courtship display on a windy clifftop: the widest wings of any bird flung open, head thrown back, bill pointed at the sky and clapping. */
function alba3(x: Ctx, st: number, s: Spec) { const D = ['#050506', '#0e0e12', '#1a1a20', '#2a2a32', '#44444e', '#6a6a76'], PK = ['#a85a60', '#cc8088', '#e4a4a8', '#f2c2c4', '#fadada', '#fff0f0'], GR = ['#16361a', '#225226', '#327034', '#488e46', '#66ac60', '#8cc884'], SH = ['#7a8088', '#a4aab2', '#c8ced4', '#e2e6ea', '#f4f6f8', '#ffffff'];
  part(x, tubeLoop([[14, 65], [18, 59], [34, 57], [62, 57], [78, 59], [82, 65]]), GR, { lw: 0.55 }); for (let i = 0; i < 14; i++) { const gx = 18 + i * 4.6; line(x, CL, 1.5, gx, 59, gx + (i % 3 - 1) * 1.6, 54.4 - (i % 2)); line(x, GR[4], 0.8, gx, 59, gx + (i % 3 - 1) * 1.6, 54.4 - (i % 2)); }
  const W = (k: number) => { const X = (v: number) => 48 + k * (v - 48), P = (L: [number, number][]) => L.map(p => [X(p[0]), p[1]] as Pt);
    for (let i = 0; i < 6; i++) feather(x, D, X(80 + i * 2.2), 15.6 - i * 0.7, X(86 + i * 2.6), 22 - i * 2.6, 1.7);
    part(x, tubeLoop(P([[52, 28], [66, 20], [82, 13], [95, 9], [88, 17], [72, 26], [55, 37]])), SH, { lw: 0.7, fn: x => { part(x, tubeLoop(P([[74, 12], [98, 5], [90, 20], [76, 26]])), D, { line: false, flat: true }); stroke(x, D[1], 2.4, P([[56, 37], [72, 26.6], [88, 17.6]])); for (let i = 0; i < 9; i++) line(x, SH[0], 0.7, X(56 + i * 3.4), 27.6 - i * 1.9, X(58 + i * 3.4), 35 - i * 2.3); stroke(x, D[2], 1.2, P([[53, 28.6], [66, 21], [82, 14]]), 0.9); } }); };
  W(-1);
  fan(x, D, 41, 50, 2.5, 3.0, 4, 8, 1.8);
  for (const fx of [45, 52]) { line(x, CL, 2.6, fx, 50, fx + 0.4, 57); line(x, PK[2], 1.5, fx, 50, fx + 0.4, 57); part(x, tubeLoop([[fx - 1, 56.4], [fx + 6, 56.6], [fx + 7, 58.8], [fx - 1.4, 58.8]]), PK, { lw: 0.5 }); }
  body(x, SH, [[42, 49, 5], [46, 42, 8.6], [49, 33, 8.2], [51, 25, 5.6], [52, 18, 4.4]]);
  W(1);
  at(x, 52.6, 14, -1.05, 1.3, () => { part(x, tubeLoop([[3, 0.4], [13, 1.4], [12, 4.4], [3, 2.6]]), GAPE, { line: false, flat: true }); part(x, tubeLoop([[3, 2], [12.6, 4.2], [12.2, 5.6], [3, 3.4]]), PK, { lw: 0.5 });
    part(x, ell(0, 0, 4.6, 4.2), SH, { lw: 0.55 }); part(x, tubeLoop([[3, -1.9], [10, -1.6], [13.8, -0.8], [14.6, 2.2], [12.8, 1.4], [10, 0.9], [3, 1.2]]), PK, { lw: 0.5 }); tri(x, '#e8c860', 12.6, -1, 14.6, 2.2, 12.8, 1.4);
    dot(x, CL, 1.6, -0.9, 1.2); dot(x, '#2a1a10', 1.6, -0.9, 0.7); dot(x, '#ffffff', 2, -1.3, 0.3); stroke(x, '#3a3e46', 1, [[-0.6, -2.3], [1.8, -2.6], [3.6, -1.8]]); });
  void s; void st; }

/** Giant moa, version two: the nest guard. A wingless giant heavy as a pony, shaggy as a kiwi, standing over her clutch of huge pale eggs with neck coiled and beak open in a hiss. */
function moa2(x: Ctx, st: number, s: Spec) { const BR = ramp('#6e2e14'), NK = ramp('#dcae70'), LG = ramp('#d8c894'), DK = ['#120c08', '#1e1610', '#2c2018', '#3c2c20', '#4e3a2a', '#624a36'], EG = ['#8a8468', '#b8b292', '#d8d4b8', '#ece8d2', '#f8f6e8', '#ffffff'], LF = ['#16361a', '#225226', '#327034', '#488e46', '#66ac60', '#8cc884'];
  const frond = (fx: number, fy: number, a: number, k: number) => at(x, fx, fy, a, k, () => { line(x, CL, 1.7, 0, 0, 16, 0); for (let i = 1; i < 7; i++) for (const d of [-1, 1]) part(x, tubeLoop([[i * 2.4, 0], [i * 2.4 + 1.6, d * (5 - i * 0.5)], [i * 2.4 + 2.6, 0]]), LF, { lw: 0.4 }); });
  frond(8, 60, -1.2, 1.1); frond(12, 60, -1.9, 1); frond(4, 60, -0.7, 0.9);
  const leg = (hx: number, kx: number, fx: number, R: string[]) => { part(x, tube([[hx, 40, 7.6], [kx, 49, 4.6], [fx, 57, 3.6]], 0.8, 0.8), R, { lw: 0.65, fn: x => { for (let i = 0; i < 5; i++) line(x, R[0], 0.8, fx - 5, 47 + i * 2.2, fx + 6, 46.6 + i * 2.2); } }); threeToe(x, R[3], fx, 58.6, 0, 1.15); };
  leg(46, 50, 47, LG.map((c, i) => i > 0 ? LG[i - 1] : c));
  prop(() => {  part(x, tubeLoop([[58, 65], [60, 58], [70, 55], [86, 55], [94, 58], [96, 65]]), DK, { lw: 0.6, fn: x => { const r = rng(5); for (let i = 0; i < 40; i++) { const px = 58 + r() * 38, py = 55 + r() * 9; line(x, '#a8825c', 0.7, px, py, px + 5 - r() * 10, py + 2 - r() * 4); } } });
  for (const [ex, ey, a] of [[72, 51, -0.3], [84, 51.6, 0.25]] as const) part(x, ell(ex, ey, 5.4, 6.8, a), EG, { lw: 0.65, fn: x => { for (const [sx, sy] of [[-2, -2], [1.6, 1], [-0.6, 3], [2, -3]] as const) dot(x, EG[1], ex + sx, ey + sy, 0.6); } }); });
  part(x, tubeLoop([[16, 40], [12, 30], [18, 18], [32, 11], [48, 12], [58, 20], [60, 32], [54, 42], [38, 47], [24, 46]]), BR, { lw: 0.7, soft: 1.5, fn: x => { shag(x, BR[0], 3, 10, 8, 62, 48, 220, 6.6); shag(x, '#e09858', 7, 12, 8, 60, 30, 80, 5.6); shag(x, '#f4c890', 11, 20, 10, 56, 22, 26, 4.6); } });
  for (let i = 0; i < 7; i++) spike(i);
  function spike(i: number) { const bx = 14 + i * 1.4, by = 30 + i * 2.6; part(x, tubeLoop([[bx + 3, by - 1.6], [bx - 5, by + 4.6], [bx + 3.6, by + 1.6]]), BR, { lw: 0.5 }); }
  leg(34, 31, 33, LG);
  part(x, tube([[54, 22, 6.4], [62, 12, 4.4], [61, 2, 3.4], [65, -6, 3], [72, -8, 2.8]], 1, 0.8), NK, { lw: 0.65, fn: x => shag(x, NK[0], 9, 50, -10, 76, 30, 70, 4) });
  at(x, 74, -8, 0.02, 1.55, () => { part(x, tubeLoop([[2, 0.6], [10, 1.2], [8.6, 5], [2, 3]]), GAPE, { line: false, flat: true }); stroke(x, '#d8707a', 1.1, [[3.4, 2.2], [7, 3]]); part(x, tubeLoop([[2, 2.4], [8.6, 4.8], [8, 6], [2, 3.8]]), DK, { lw: 0.5 });
    part(x, ell(0, 0, 3.6, 3.2), NK, { lw: 0.55 }); part(x, tubeLoop([[2.2, -2], [8, -1.4], [10.6, 0], [10.4, 1.6], [2.2, 1]]), DK, { lw: 0.5 }); dot(x, CL, 0.8, -0.7, 1.3); dot(x, '#e0a020', 0.8, -0.7, 0.8); dot(x, CL, 1, -0.7, 0.4); stroke(x, CL, 1.1, [[-1.4, -2.4], [1, -2.6], [3, -1.6]]); });
  void s; void st; }

/** Emperor penguin: the parent. Head bowed over the grey chick balanced on its feet, gold at the throat, alone on the ice in the long polar dark. */
function emperor(x: Ctx, st: number, s: Spec) { const BK = ramp('#14161c'), ICE = ['#62a8d4', '#96cbea', '#c6e6f6', '#e4f4fb', '#f6fcff', '#ffffff'], GY = ramp('#9a9ea6'), OR = ramp('#f0a020');
  part(x, tubeLoop([[10, 64], [12, 58], [30, 56], [62, 56], [78, 58], [80, 64]]), ICE, { lw: 0.6, fn: x => { stroke(x, ICE[0], 0.9, [[20, 59], [26, 64]]); stroke(x, ICE[0], 0.9, [[66, 58], [62, 64]]); } });
  part(x, tubeLoop([[32, 56], [28, 50], [36, 53]]), BK, { lw: 0.5 });
  part(x, tubeLoop([[34, 56], [30, 42], [31, 26], [37, 14], [45, 10], [51, 16], [54, 30], [54, 46], [50, 56]]), BK, { lw: 0.7, soft: 1.4 });
  part(x, tubeLoop([[41, 55], [39, 40], [41, 26], [46, 19], [51, 22], [53, 34], [52.6, 48], [49, 55]]), WHT, { line: false, soft: 1.2, fn: x => { x.globalAlpha = 0.95; part(x, ell(47, 21.6, 4.4, 3.4), ['#c88a10', '#e0a81c', '#f2c634', '#f8dc68', '#fcec9c', '#fff6cc'], { line: false, flat: true }); x.globalAlpha = 1; } });
  part(x, tubeLoop([[36, 24], [33, 38], [35, 48], [39, 44], [40, 30]]), BK, { lw: 0.6 });
  for (const k of [0, 8]) part(x, ell(44 + k, 57.6, 4.6, 1.9), ['#101014', '#1c1c22', '#2a2a32', '#3a3a44', '#50505c', '#6a6a78'], { lw: 0.5 });
  part(x, ell(56, 49, 5.6, 7), GY, { lw: 0.6, soft: 1.2, fn: x => shag(x, GY[0], 3, 50, 42, 62, 56, 30, 2.6) }); part(x, ell(57, 41, 3.8, 3.6), BK, { lw: 0.55 }); part(x, ell(58, 41.6, 2.4, 2.3), WHT, { line: false }); dot(x, CL, 58.4, 41, 0.6); tri(x, CL, 60, 40, 63, 39, 60.4, 41.6);
  at(x, 46, 13, 0.95, 1, () => { part(x, ell(0, 0, 5.6, 5), BK, { lw: 0.6 }); part(x, ell(-1.6, 3.6, 3.6, 2.4), OR, { line: false, flat: true }); part(x, tubeLoop([[4, -1.8], [13, -0.2], [14, 1.4], [4, 1.8]]), BK, { lw: 0.5 }); stroke(x, '#f08a2a', 1.1, [[5, 1], [12, 1]]); dot(x, '#ffffff', 2.6, -1.4, 0.9); dot(x, CL, 2.8, -1.4, 0.5); }); }

// ---------------------------------------------------------------- flying reptiles

const membrane = (x: Ctx, R: string[], P: Pt[], bones: Pt[]) => { part(x, tubeLoop(P), R, { lw: 0.6, fn: x => { for (let i = 1; i < 5; i++) { const a = L(bones[1], bones[2], i / 5); line(x, R[1], 0.6, a[0], a[1], P[P.length - 1][0], P[P.length - 1][1]); } } }); for (let pass = 0; pass < 2; pass++) for (let i = 0; i < bones.length - 1; i++) line(x, pass ? R[4] : CL, pass ? 1.5 : 2.9, bones[i][0], bones[i][1], bones[i + 1][0], bones[i + 1][1]); };

/** Pteranodon: the skim. Leather wings swept up in a V as it flies low over the sea, long toothless beak dipping to snatch a fish, bony crest balancing behind. */
function ptera(x: Ctx, st: number, s: Spec) { const K = kit(st, s), CR = ramp('#e0602a');
  membrane(x, K.D, [[50, 27], [62, 9], [86, 0], [68, 22], [52, 34]], [[50, 27], [62, 9], [86, 0]]);
  body(x, K.B, [[34, 36, 2.4], [40, 34, 4.6], [48, 31, 5.2], [53, 31, 4]], K.BL);
  for (const k of [0, 2]) { line(x, CL, 2.2, 36 + k, 37, 26 + k, 42 + k); line(x, K.B[3], 1.1, 36 + k, 37, 26 + k, 42 + k); }
  membrane(x, K.B, [[45, 29], [32, 10], [8, -2], [26, 22], [38, 36]], [[45, 29], [32, 10], [8, -2]]);
  for (let i = -1; i <= 1; i++) tri(x, CL, 31, 10 + i * 1.2, 32.4, 11 + i * 1.2, 36.6, 8 + i * 2);
  part(x, tube([[52, 31, 3.4], [58, 35, 2.6], [62, 40, 2.4]], 1, 0.8), K.B, { lw: 0.55 });
  at(x, 63, 42, 0.7, 1, () => { part(x, tubeLoop([[-1, -2.4], [-14, -7.6], [-18, -6], [-3, 1]]), CR, { lw: 0.55 }); part(x, tubeLoop([[2, 1.4], [20, 1.8], [2, 3.4]]), K.BL, { lw: 0.45 }); part(x, ell(0, 0, 3.6, 3.2), K.B, { lw: 0.55 }); part(x, tubeLoop([[2, -2.2], [22, 0.6], [2, 1.6]]), ['#5a4a34', '#9a8a6c', '#cdbf9e', '#e6dcc2', '#f4eedc', '#fffcf2'], { lw: 0.5 }); dot(x, CL, 0.6, -0.6, 1.3); dot(x, '#f0c020', 0.6, -0.6, 0.8); dot(x, CL, 0.8, -0.6, 0.4); });
  at(x, 82, 57, 0.6, 1, () => { part(x, tubeLoop([[-4, 0], [-6.4, -2], [-5.6, 0], [-6.4, 2]]), WHT, { lw: 0.4 }); part(x, tubeLoop([[-4.4, 0], [0, -1.7], [3.6, 0], [0, 1.7]]), WHT, { lw: 0.45 }); });
  surface(x, 57, 6, 96, [[76, 6, -2], [86, 5, 2]], 7); }

/** Quetzalcoatlus: the giant on the ground. Wings folded into walking limbs, standing as tall as a giraffe, the spear beak longer than a person hanging over you. */
function quetz(x: Ctx, st: number, s: Spec) { const K = kit(st, s), BK2 = ['#5a4a34', '#9a8a6c', '#cdbf9e', '#e6dcc2', '#f4eedc', '#fffcf2'], CR = ramp('#2a4a9a'); void CR;
  for (const [hx, fx] of [[26, 22], [30, 30]] as const) { part(x, tube([[hx, 40, 3.6], [hx - 3, 49, 2.2], [fx, 57, 1.8]], 0.8, 0.8), hx < 28 ? K.D : K.B, { lw: 0.55 }); for (let i = -1; i <= 1; i++) tri(x, CL, fx, 58 + i * 0.4, fx + 1.4, 59, fx + 4.6, 59 + i * 0.9); }
  part(x, tubeLoop([[41, 30], [46, 44], [47, 56], [38, 38], [24, 14], [20, 6], [30, 20]]), K.D, { lw: 0.6, fn: x => { for (let i = 0; i < 4; i++) line(x, K.D[0], 0.6, 46, 54, 24 + i * 4, 12 + i * 6); } });
  body(x, K.B, [[20, 40, 2.6], [28, 38, 6], [36, 35, 7.4], [42, 31, 6.2]], K.BL);
  for (let pass = 0; pass < 2; pass++) { const c = pass ? K.B[4] : CL, w = pass ? 2 : 3.6; line(x, c, w, 42, 31, 47, 45); line(x, c, w, 47, 45, 48, 57); line(x, c, w * 0.8, 47, 45, 22, 8); } for (let i = -1; i <= 1; i++) tri(x, CL, 48, 58 + i * 0.4, 49.6, 59, 53, 59 + i * 0.9);
  part(x, tube([[43, 30, 4.6], [50, 17, 3.2], [54, 3, 2.8], [57, -10, 2.6]], 1, 0.8), K.B, { lw: 0.6, fn: x => { for (let i = 0; i < 7; i++) { x.globalAlpha = 0.6; line(x, K.A[0], 1.4, 44 + i * 2, 26 - i * 6, 52 + i * 2, 28 - i * 6); } x.globalAlpha = 1; } });
  at(x, 58, -12, 0.42, 1.3, () => {
    part(x, tubeLoop([[4, 1.6], [32, 2.4], [5, 4.6]]), BK2, { lw: 0.5 });                                                                    // lower beak, a little open
    part(x, tubeLoop([[-4, -2], [1, -4.4], [8, -4.2], [18, -2.4], [34, 1.2], [18, 1.8], [6, 2], [-3, 3]]), K.B, { lw: 0.6, fn: x => { part(x, tubeLoop([[10, -4], [18, -2.4], [34, 1.2], [18, 1.8], [10, 2]]), BK2, { line: false, flat: true }); line(x, BK2[1], 0.7, 11, -1, 30, 0.8); } });
    part(x, tubeLoop([[-3, -2.4], [-1, -7], [5, -7.6], [9, -4]]), ramp('#c8482e'), { lw: 0.5 });                                              // short crest over the eyes
    dot(x, CL, 4.6, -1, 1.7, 1.5); dot(x, '#f0c020', 4.6, -1, 1); dot(x, CL, 4.8, -1, 0.5); stroke(x, CL, 1, [[2, -3], [5, -3.4], [7.6, -2.4]]); dot(x, CL, 13, -1.6, 0.6, 0.4); }); }

export const PLANS: Record<string, (x: Ctx, st: number, s: Spec) => void> = { golden, bald, harpy, owl: owl2, condor, pere, alba: alba3, archae, casso, ostrich, moa: moa2, emperor, ptera, quetz };
void [poly, YEL, alba, owl];
void [alba2, moa];
