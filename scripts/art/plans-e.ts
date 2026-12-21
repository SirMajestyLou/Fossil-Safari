// Parametric body plans, part E: dinosaurs drawn as one flowing silhouette (spine from tail tip to head) with muscled limbs.
// biped = theropods and ornithopods, sauro = sauropods, plated = stegosaurs and ankylosaurs, horned = ceratopsians. Face right, feet on y=60.
import type { Ctx } from './lib';
import { rng, shade, mix } from './lib';
import { tube, poly, ell, tubeLoop, part, clipTo, stroke, horn, eye, line, dot, tri, teeth, ramp, IVORY, HORN, CLAW, type TubePt, type Pt } from './geom';
import { kit, headAt, pattern, type Spec, type Kit } from './plans-a';
import { hair } from './plans-d';

const G = 60;
const under = (pts: TubePt[], k = 0.8, w = 0.34): TubePt[] => pts.map(p => [p[0], p[1] + p[2] * k, p[2] * w]);
/** Markings along a spine tube (call inside the body clip). */
export function markings(x: Ctx, K: Kit, pat: string | undefined, sp: TubePt[], seed = 1) {
  const r = rng(seed * 37 + 5);
  const along = (fn: (px: number, py: number, rad: number, ang: number, t: number) => void, step: number) => { let acc = 0; for (let i = 0; i < sp.length - 1; i++) { const a = sp[i], b = sp[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]); while (acc < d) { const t = acc / d; fn(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, ang, (i + t) / (sp.length - 1)); acc += step; } acc -= d; } };
  if (pat === 'stripes') along((px, py, rad, ang) => { x.globalAlpha = 0.5; const nx = Math.sin(ang), ny = -Math.cos(ang); part(x, tubeLoop([[px + nx * rad * 1.1 - 0.9, py + ny * rad * 1.1], [px + nx * rad * 1.1 + 1.1, py + ny * rad * 1.1], [px + 0.5 - nx * rad * 0.15, py - ny * rad * 0.15], [px - 0.4 + nx * rad * 0.3, py + ny * rad * 0.3]]), K.AD, { line: false, flat: true }); }, 4.4);
  if (pat === 'bands') along((px, py, rad, ang) => { x.globalAlpha = 0.34; const nx = Math.sin(ang), ny = -Math.cos(ang); part(x, tubeLoop([[px + nx * rad * 1.1 - 1.6, py + ny * rad * 1.1], [px + nx * rad * 1.1 + 1.6, py + ny * rad * 1.1], [px + 1.2 - nx * rad * 0.5, py - ny * rad * 0.5], [px - 1.2 - nx * rad * 0.5, py - ny * rad * 0.5]]), K.AD, { line: false, flat: true }); }, 7);
  if (pat === 'spots') along((px, py, rad, ang) => { for (let k = 0; k < 2; k++) { x.globalAlpha = 0.36 + r() * 0.2; const o = (r() * 1.2 - 0.3) * rad; dot(x, K.A[1], px + Math.sin(ang) * o + r() * 2, py - Math.cos(ang) * o, 0.5 + r() * 0.9 + rad * 0.05, 0.4 + r() * 0.7, r() * 3); } }, 2.6);
  if (pat === 'mottle') along((px, py, rad, ang) => { for (let k = 0; k < 3; k++) { x.globalAlpha = 0.2 + r() * 0.16; const o = (r() * 1.6 - 0.6) * rad; dot(x, r() < 0.6 ? K.AD[2] : K.B[5], px + Math.sin(ang) * o + r() * 3, py - Math.cos(ang) * o, 0.6 + r() * 1.3, 0.5 + r() * 0.8, r() * 3); } }, 2.4);
  if (pat === 'saddle') along((px, py, rad, ang) => { x.globalAlpha = 0.42; dot(x, K.AD[1], px + Math.sin(ang) * rad * 0.7, py - Math.cos(ang) * rad * 0.7, 2.6 + rad * 0.12, rad * 0.5, ang); }, 7.6);
  if (pat === 'countershade') along((px, py, rad, ang) => { x.globalAlpha = 0.26; dot(x, K.AD[1], px + Math.sin(ang) * rad * 0.8, py - Math.cos(ang) * rad * 0.8, 3, rad * 0.55, ang); }, 3);
  x.globalAlpha = 1;
}
export function scaly(x: Ctx, K: Kit, bb: number[], seed = 3) { pattern(x, K, 'none', bb[0], bb[1], bb[2], bb[3], seed); x.globalAlpha = 0.55; pattern(x, K, 'scales', bb[0], bb[1], bb[2], bb[3], seed); x.globalAlpha = 1; }

// ---------------------------------------------------------------- heads
type Prof = { hl: number; hh: number; up: Pt[]; jaw?: Pt[]; eye: Pt; nos: Pt; tooth?: [number, number, number, number]; };
const PROF: Record<string, Prof> = {
  deep: { hl: 23, hh: 15.5, up: [[0, 0.2], [-0.06, -0.3], [0.06, -0.5], [0.26, -0.54], [0.4, -0.44], [0.7, -0.42], [0.93, -0.32], [1.01, -0.08], [0.99, 0.16], [0.7, 0.2], [0.4, 0.16], [0.15, 0.22]], jaw: [[0.0, 0.18], [0.4, 0.2], [0.75, 0.25], [0.96, 0.23], [0.95, 0.4], [0.7, 0.5], [0.3, 0.55], [0.03, 0.48]], eye: [0.26, -0.24], nos: [0.9, -0.14], tooth: [0.36, 0.17, 0.98, 0.17] },
  std: { hl: 20, hh: 12, up: [[0, 0.2], [-0.06, -0.3], [0.08, -0.48], [0.3, -0.46], [0.55, -0.37], [0.85, -0.25], [1.0, -0.08], [0.99, 0.14], [0.7, 0.18], [0.4, 0.15], [0.15, 0.2]], jaw: [[0.0, 0.18], [0.4, 0.19], [0.75, 0.23], [0.95, 0.21], [0.93, 0.35], [0.7, 0.43], [0.3, 0.48], [0.03, 0.42]], eye: [0.27, -0.2], nos: [0.88, -0.1], tooth: [0.36, 0.16, 0.97, 0.15] },
  short: { hl: 15, hh: 13.5, up: [[0, 0.2], [-0.06, -0.3], [0.08, -0.52], [0.32, -0.54], [0.6, -0.46], [0.88, -0.32], [1.0, -0.08], [0.99, 0.14], [0.7, 0.18], [0.4, 0.15], [0.15, 0.2]], jaw: [[0.0, 0.18], [0.4, 0.19], [0.75, 0.22], [0.95, 0.2], [0.92, 0.33], [0.7, 0.4], [0.3, 0.44], [0.03, 0.4]], eye: [0.3, -0.22], nos: [0.86, -0.12], tooth: [0.4, 0.16, 0.96, 0.15] },
  long: { hl: 29, hh: 10.5, up: [[0, 0.24], [-0.05, -0.34], [0.06, -0.56], [0.2, -0.52], [0.36, -0.3], [0.66, -0.2], [0.88, -0.24], [0.99, -0.12], [1.01, 0.12], [0.92, 0.2], [0.84, 0.1], [0.72, 0.2], [0.4, 0.2], [0.15, 0.24]], jaw: [[0.0, 0.22], [0.4, 0.23], [0.72, 0.24], [0.86, 0.16], [0.98, 0.22], [0.97, 0.36], [0.8, 0.4], [0.4, 0.46], [0.03, 0.48]], eye: [0.19, -0.26], nos: [0.6, -0.12], tooth: [0.36, 0.2, 0.99, 0.16] },
  slim: { hl: 17.5, hh: 9, up: [[0, 0.2], [-0.06, -0.32], [0.08, -0.52], [0.28, -0.46], [0.56, -0.22], [0.82, -0.2], [1.0, -0.1], [1.0, 0.12], [0.7, 0.16], [0.4, 0.14], [0.15, 0.2]], jaw: [[0.0, 0.18], [0.4, 0.18], [0.75, 0.2], [0.97, 0.17], [0.95, 0.3], [0.7, 0.36], [0.3, 0.42], [0.03, 0.4]], eye: [0.25, -0.2], nos: [0.9, -0.08], tooth: [0.4, 0.15, 0.98, 0.13] },
  beak: { hl: 11, hh: 7, up: [[0, 0.4], [-0.06, -0.3], [0.12, -0.54], [0.4, -0.48], [0.7, -0.24], [1.0, -0.04], [0.98, 0.14], [0.7, 0.3], [0.3, 0.44]], eye: [0.3, -0.16], nos: [0.8, -0.08] },
  parrot: { hl: 10.5, hh: 10, up: [[0, 0.44], [-0.06, -0.32], [0.14, -0.54], [0.5, -0.52], [0.8, -0.32], [0.98, 0.0], [1.02, 0.22], [0.86, 0.2], [0.8, 0.4], [0.5, 0.5], [0.2, 0.5]], eye: [0.36, -0.14], nos: [0.76, -0.2] },
  orni: { hl: 14.5, hh: 9.4, up: [[0, 0.45], [-0.06, -0.3], [0.1, -0.5], [0.4, -0.47], [0.75, -0.28], [0.99, -0.08], [1.03, 0.18], [0.86, 0.34], [0.5, 0.4], [0.25, 0.5]], eye: [0.29, -0.18], nos: [0.86, -0.08] },
  duck: { hl: 17.5, hh: 9.6, up: [[0, 0.45], [-0.06, -0.3], [0.1, -0.5], [0.38, -0.47], [0.68, -0.32], [0.92, -0.2], [1.06, -0.04], [1.08, 0.2], [0.92, 0.32], [0.6, 0.36], [0.28, 0.5]], eye: [0.27, -0.18], nos: [0.84, -0.1] },
  flat: { hl: 18, hh: 7.4, up: [[0, 0.3], [-0.06, -0.4], [0.08, -0.6], [0.22, -0.7], [0.36, -0.46], [0.7, -0.32], [0.94, -0.24], [1.02, -0.02], [1.0, 0.18], [0.6, 0.22], [0.2, 0.28]], jaw: [[0.0, 0.24], [0.4, 0.24], [0.8, 0.22], [0.98, 0.2], [0.96, 0.4], [0.7, 0.5], [0.3, 0.56], [0.03, 0.54]], eye: [0.22, -0.42], nos: [0.9, -0.14], tooth: [0.3, 0.2, 0.98, 0.17] },
  box: { hl: 13.5, hh: 12, up: [[0, 0.44], [-0.06, -0.34], [0.1, -0.56], [0.44, -0.56], [0.76, -0.4], [0.98, -0.12], [1.02, 0.2], [0.9, 0.42], [0.5, 0.48], [0.2, 0.52]], eye: [0.36, -0.2], nos: [0.88, -0.1] },
  tiny: { hl: 8.4, hh: 5.6, up: [[0, 0.42], [-0.06, -0.3], [0.12, -0.52], [0.44, -0.46], [0.78, -0.22], [1.0, 0.0], [0.97, 0.22], [0.7, 0.36], [0.3, 0.46]], eye: [0.34, -0.14], nos: [0.84, -0.06] },
};
export const BEAK = ['#3a2e1c', '#6e5a36', '#a08a56', '#c4ae78', '#dccb9c', '#eee2c0'];
export function dinoHead(x: Ctx, K: Kit, s: Spec, X: number, Y: number, ad: number) {
  const kind = s.head ?? 'std', H = PROF[kind] ?? PROF.std, k = s.hs ?? 1, hl = H.hl * k * (s.snout ?? 1), hh = H.hh * k;
  const at = (p: Pt): Pt => [X + p[0] * hl, Y + p[1] * hh], fea = s.fea ?? 0, R = K.B;
  // crests behind the head are drawn first
  if (s.crest === 'tube') part(x, tube([[X + hl * 0.34, Y - hh * 0.44, 2.2 * k], [X + hl * 0.02, Y - hh * 0.9, 2.1 * k], [X - hl * (0.2 + 0.5 * ad), Y - hh * (0.9 + 0.5 * ad), 1.9 * k], [X - hl * (0.3 + 0.86 * ad), Y - hh * (0.86 + 0.5 * ad), 1.5 * k]], 1, 0.2), K.A, { lw: 0.5 });
  if (s.crest === 'solid') part(x, tubeLoop([[X + hl * 0.3, Y - hh * 0.46], [X + hl * 0.1, Y - hh * 0.5], [X - hl * 0.3 * ad, Y - hh * (0.5 + 0.34 * ad)], [X + hl * 0.06, Y - hh * 0.2]]), K.A, { lw: 0.5 });
  if (s.featherCrest) { for (let i = 0; i < 5; i++) part(x, tube([[X + hl * 0.14 - i * 0.6, Y - hh * 0.46, 0.8], [X - 1 - i * 1.5, Y - hh * 0.6 - 2 - i * 0.3, 0.9], [X - 4 - i * 1.9, Y - hh * 0.5 - 2.4 + i * 0.6, 0.3]], 1, 0.3), K.A, { lw: 0.3, soft: 0.4 }); }
  const gape = s.gape ?? 0.1;
  if (H.jaw) { const pv = at([0.04, 0.24]); x.save(); x.translate(pv[0], pv[1]); x.rotate(gape); x.translate(-pv[0], -pv[1]);
    part(x, tubeLoop(H.jaw.map(at)), R, { lw: 0.55, fn: x => { x.globalAlpha = 0.7; dot(x, K.BL[3], X + hl * 0.5, Y + hh * 0.46, hl * 0.5, hh * 0.1); x.globalAlpha = 0.6; dot(x, '#5a1c1c', X + hl * 0.55, Y + hh * 0.2, hl * 0.4, hh * 0.07); x.globalAlpha = 1; scaly(x, K, [X, Y, X + hl, Y + hh], 4); } });
    if (H.tooth && !s.noTeeth) teeth(x, '#f6efdc', X + hl * (H.tooth[0] + 0.06), Y + hh * (H.tooth[1] + 0.07), X + hl * (H.tooth[2] - 0.05), Y + hh * (H.tooth[3] + 0.08), Math.round(hl / 2.3), (s.toothL ?? 1) * 0.95 * k, -1);
    x.restore(); }
  part(x, tubeLoop(H.up.map(at)), R, { fn: x => {
    if (!H.jaw) { x.globalAlpha = 0.7; dot(x, K.BL[3], X + hl * 0.5, Y + hh * 0.44, hl * 0.42, hh * 0.14); x.globalAlpha = 1; }
    x.globalAlpha = 0.32; dot(x, R[1], X + hl * 0.52, Y - hh * 0.06, hl * 0.13, hh * 0.13); dot(x, R[1], X + hl * 0.12, Y - hh * 0.02, hl * 0.07, hh * 0.16); x.globalAlpha = 1; // skull openings read as soft hollows
    if (s.pat === 'stripes' || s.pat === 'bands') { x.globalAlpha = 0.4; for (let i = 0; i < 3; i++) part(x, tubeLoop([at([0.3 + i * 0.17, -0.6]), at([0.38 + i * 0.17, -0.6]), at([0.36 + i * 0.17, -0.2]), at([0.32 + i * 0.17, -0.2])]), K.AD, { line: false, flat: true }); x.globalAlpha = 1; }
    if (fea) hair(x, K, X - 2, Y - hh, X + hl * 0.5, Y + hh, 1.5, 1.2, 9, 0.6); else scaly(x, K, [X - 2, Y - hh, X + hl + 2, Y + hh], 6);
    if (kind === 'beak' || kind === 'parrot' || kind === 'tiny' || kind === 'orni' || kind === 'duck' || s.beak) { x.globalAlpha = 0.95; part(x, tubeLoop([at([kind === 'duck' ? 0.74 : 0.66, -0.7]), at([1.2, -0.3]), at([1.2, 0.7]), at([kind === 'duck' ? 0.7 : 0.62, 0.7]), at([kind === 'duck' ? 0.8 : 0.72, 0.1])]), BEAK, { line: false, flat: true }); x.globalAlpha = 1; }
  } });
  if (H.tooth && !s.noTeeth) teeth(x, '#fbf5e2', X + hl * H.tooth[0], Y + hh * H.tooth[1], X + hl * H.tooth[2], Y + hh * H.tooth[3], Math.round(hl / 2.0), (s.toothL ?? 1) * 1.25 * k, 1);
  if (!H.jaw) stroke(x, R[0], 0.55, [at([0.99, 0.14]), at([0.76, 0.2]), at([0.5, 0.2]), at([0.26, 0.26])], 0.9);
  const np = at(H.nos); dot(x, R[0], np[0], np[1], 0.75 * k, 0.5 * k, -0.3);
  const e = at(H.eye), er = 1.15 * K.er * k * (s.eyeK ?? 1) * Math.sqrt(H.hh / 12);
  // horns, bosses and crests on top of the skull
  const hornAt = (px: number, py: number, lean: number, len: number, w: number, RR = HORN) => horn(x, RR, X + hl * px, Y + hh * py, X + hl * px + lean * len * 0.4, Y + hh * py - len * 0.6, X + hl * px + lean * len, Y + hh * py - len, w);
  if (s.brow === 'ridge') part(x, tubeLoop([[e[0] - er * 2, e[1] - er * 1.3], [e[0] - er * 0.4, e[1] - er * 2.8 * (0.7 + 0.3 * ad)], [e[0] + er * 2.4, e[1] - er * 1.5], [e[0] + er * 1.4, e[1] - er * 0.9]]), K.A, { lw: 0.45 });
  if (s.brow === 'horn') part(x, tubeLoop([[e[0] - er * 1.6, e[1] - er * 1.2], [e[0] + er * 0.2, e[1] - er * (1.6 + 2.6 * ad)], [e[0] + er * 2.2, e[1] - er * 1.4]]), K.A, { lw: 0.45 });
  if (s.brow === 'bull') horn(x, K.A, e[0] - er * 1.2, e[1] - er * 1.4, e[0] - er * 0.6, e[1] - er * (1.4 + 3 * ad), e[0] + er * 1.4, e[1] - er * (1.4 + 5.4 * ad), 4.4 * k * (0.6 + 0.4 * ad));
  if (s.nasal) hornAt(0.7, -0.4, 0.1, 5.4 * ad * k, 3.2 * k, K.A);
  if (s.crest === 'twin') { for (const [o, RR] of [[1.2, K.AD], [0, K.A]] as const) part(x, tubeLoop([[X + hl * 0.2 + o, Y - hh * 0.46], [X + hl * 0.3 + o, Y - hh * (0.5 + 0.62 * ad)], [X + hl * 0.5 + o, Y - hh * (0.5 + 0.74 * ad)], [X + hl * 0.72 + o, Y - hh * (0.44 + 0.3 * ad)], [X + hl * 0.84 + o, Y - hh * 0.28]]), RR as string[], { lw: 0.45 }); }
  if (s.crest === 'snout') part(x, tubeLoop([[X + hl * 0.2, Y - hh * 0.5], [X + hl * 0.28, Y - hh * (0.56 + 0.34 * ad)], [X + hl * 0.4, Y - hh * 0.36]]), K.A, { lw: 0.45 });
  if (s.crest === 'casque') part(x, tubeLoop([[X + hl * 0.2, Y - hh * 0.5], [X + hl * 0.4, Y - hh * (0.56 + 0.5 * ad)], [X + hl * 0.72, Y - hh * (0.5 + 0.42 * ad)], [X + hl * 0.86, Y - hh * 0.22]]), K.A, { lw: 0.45 });
  if (s.crest === 'helmet') part(x, tubeLoop([[X + hl * 0.04, Y - hh * 0.44], [X + hl * 0.14, Y - hh * (0.6 + 0.6 * ad)], [X + hl * 0.44, Y - hh * (0.6 + 0.5 * ad)], [X + hl * 0.62, Y - hh * 0.36]]), K.A, { lw: 0.45 });
  if (s.crest === 'dome') { part(x, tubeLoop([[X - hl * 0.04, Y - hh * 0.3], [X + hl * 0.06, Y - hh * (0.6 + 0.5 * ad)], [X + hl * 0.34, Y - hh * (0.6 + 0.56 * ad)], [X + hl * 0.56, Y - hh * 0.5], [X + hl * 0.5, Y - hh * 0.36]]), K.A, { lw: 0.5 }); for (let i = 0; i < 5; i++) part(x, ell(X - hl * 0.06 + i * 0.9, Y - hh * 0.26 + i * 0.5, 0.75, 0.75), HORN, { lw: 0.3 }); for (let i = 0; i < 3; i++) part(x, ell(X + hl * (0.74 + i * 0.09), Y - hh * (0.32 - i * 0.07), 0.6, 0.6), HORN, { lw: 0.3 }); }
  eye(x, e[0], e[1], er, R[0], s.iris ?? '#e0b848');
  stroke(x, R[0], 0.5, [[e[0] - er * 1.6, e[1] - er * 0.9], [e[0], e[1] - er * 1.6], [e[0] + er * 1.7, e[1] - er * 1.0]], 0.75);
}

// ---------------------------------------------------------------- two-legged dinosaurs
export function biped(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), ad = [0.5, 0.78, 1][st];
  const leg = (s.leg ?? 27) * [0.92, 0.97, 1][st], b = s.bulk ?? 1, BL = s.bodyL ?? 17, TL = (s.tail ?? 44) * 0.82, lb = s.legW ?? Math.sqrt(b), fea = s.fea ?? 0, quad = s.quad ?? 0, nk = s.neckW ?? 1;
  const hx = 42, hy = G - leg, pitch = s.pitch ?? (quad ? 5 * quad : 0), sx = hx + BL, sy = hy - 1 + pitch;
  const nl = s.neck ?? 12, na = s.neckA ?? 0.95, nbx = sx + 4.5 * b, nby = sy - 3.6 * b, nx = nbx + Math.cos(na) * nl, ny = nby - Math.sin(na) * nl;
  const spine: TubePt[] = [[hx - TL, hy - 4.5 + (s.tailDrop ?? 0), 0.6], [hx - TL * 0.66, hy - 3.4 + (s.tailDrop ?? 0) * 0.5, 2.1 * Math.sqrt(b)], [hx - TL * 0.33, hy - 2.6, 4.5 * b], [hx - 4, hy - 1.6, 7.3 * b], [hx + BL * 0.46, hy - 1 + pitch * 0.4, (s.belly ?? 9.3) * b], [sx, sy, (s.sh ?? 7.5) * b], [nbx, nby, (s.nb ?? 5.4) * b * nk],
    [(nbx + nx) / 2 - nl * 0.1, (nby + ny) / 2 + nl * 0.04, 4.1 * Math.sqrt(b) * nk], [nx, ny, 3.5 * Math.sqrt(b) * nk * (s.neckEnd ?? 1)]];
  const body = tube(spine, 0.9, 0.5), bb = [hx - TL - 2, Math.min(ny, hy) - 14, nx + 6, G];
  const legDraw = (dx: number, R: string[], dy = 0) => {
    const kx = hx + dx + 7.5 * Math.min(1.1, leg / 27), ky = hy + leg * 0.42, ax = hx + dx - 0.8, ay = hy + leg * 0.75;
    part(x, tube([[hx + dx - 1, hy - 1.5, 7 * lb], [hx + dx + 3.6, hy + leg * 0.22, 5.5 * lb], [kx, ky, 3.2 * lb]]), R, { fn: x => { if (fea) hair(x, K, hx + dx - 10, hy - 10, kx + 6, ky + 4, 2, 1.2, 4 + dx); else scaly(x, K, [hx + dx - 10, hy - 10, kx + 6, ky + 6], 4); } });
    part(x, tube([[kx, ky, 3 * lb], [kx - 3.2, ky + leg * 0.15, 2.5 * lb], [ax, ay, 1.45 * Math.sqrt(lb)]], 0.5), R, { fn: x => { if (fea > 1) hair(x, K, ax - 4, ky - 3, kx + 4, ay, 1.8, 1.2, 6); } });
    if (s.legWing) part(x, tubeLoop([[kx - 1, ky], [kx - 11 * s.legWing, ky + 5], [kx - 12 * s.legWing, ay + 3], [ax - 3, ay + 4], [ax, ay]]), R === K.B ? K.A : K.AD, { lw: 0.4, fn: x => { for (let i = 0; i < 6; i++) stroke(x, K.AD[1], 0.3, [[kx - 1 + (ax - kx) * i / 5, ky + (ay - ky) * i / 5], [kx - 11 * s.legWing, ky + 5 + (ay - ky) * i / 5]], 0.7); } });
    const fR = s.feet ? ramp(s.feet) : R, mw = 1.3 * Math.sqrt(lb);
    part(x, tube([[ax, ay, mw * 1.05], [ax + 1.2, (ay + 57.4) / 2, mw * 0.9], [ax + 2.6, 57.4 + dy, mw]], 0.5), fR);
    if (s.hoofed) { part(x, tube([[ax + 1.6, 58.2 + dy, 1.7 * lb], [ax + 7.6 * lb, 58.9 + dy, 1.35 * lb]], 0.5), fR); part(x, ell(ax + 8.6 * lb, 59 + dy, 1.3, 1.1), CLAW, { lw: 0.3 }); return; }
    part(x, tube([[ax + 2, 57.8 + dy, mw * 0.85], [ax + 6.4, 57.8 + dy, 0.85]], 0.5), dx ? R : fR.map(c => shade(c, 0.86))); horn(x, CLAW, ax + 6.6, 57.5 + dy, ax + 8.2, 57.6 + dy, ax + 9.2, 58.9 + dy, 1.3);
    part(x, tube([[ax + 1.6, 58.5 + dy, mw], [ax + 6.4, 58.8 + dy, 1.05], [ax + 9.6, 59.1 + dy, 0.8]], 0.5), fR); horn(x, CLAW, ax + 9.4, 58.6 + dy, ax + 11.4, 58.7 + dy, ax + 12.6, 59.9 + dy, 1.5);
    horn(x, CLAW, ax + 0.6, 57.2 + dy, ax - 0.9, 57.8 + dy, ax - 1.6, 59 + dy, 1);
    if (s.sickle) horn(x, CLAW, ax + 4.4, 57.6 + dy, ax + 6.6 * 1, 54.4 + dy - s.sickle, ax + 9.2 + s.sickle, 56.6 + dy, 2 * (0.7 + 0.3 * s.sickle), { lw: 0.4 });
  };
  const armDraw = (ox: number, oy: number, R: string[], wingR: string[]) => {
    const a = (s.arm ?? 1) * (0.8 + 0.2 * ad), px = sx + 1.5 * b + ox, py = sy + 3.4 * b + oy;
    if (quad) { part(x, tube([[px, py - 1, 3.5 * lb], [px + 1.6, (py + 58) / 2 + 1, 2.4 * lb], [px + 0.6, 57.4 + oy * 0.4, 2.1 * lb]], 0.4), R); part(x, ell(px + 1.6, 58.6 + oy * 0.4, 2.6 * lb, 1.3), CLAW, { lw: 0.3 }); return; }
    const ex = px - 1.4 * a, ey = py + 5 * a, wx = ex + 5 * a, wy = ey + 2.8 * a;
    if (fea >= 2) { const fl = (s.wing ?? 1) * 11 * a, W: Pt[] = [[px - 0.6, py - 0.6], [wx + 1.6, wy + 0.4], [wx + 0.6, wy + fl * 0.3], [wx - fl * 0.34, wy + fl * 0.56], [ex - fl * 0.62, ey + fl * 0.58], [ex - fl * 1.02, ey + fl * 0.42], [ex - fl * 0.5, ey - 0.6]];
      part(x, tubeLoop(W), wingR, { lw: 0.45, soft: 0.7, fn: x => { x.globalAlpha = 0.55; part(x, tubeLoop([[wx + 0.6, wy + fl * 0.3], [wx - fl * 0.34, wy + fl * 0.56], [ex - fl * 0.62, ey + fl * 0.58], [ex - fl * 1.02, ey + fl * 0.42], [ex - fl * 0.5, ey + fl * 0.22], [wx - 1, wy + fl * 0.06]]), K.AD, { line: false, flat: true }); x.globalAlpha = 1;
        for (let i = 0; i < 9; i++) { const t = i / 8; stroke(x, wingR[0], 0.3, [[px + (wx - px) * t, py + (wy - py) * t + 0.6], [ex - fl * 0.5 + (wx - ex + fl * 0.4) * t, ey + fl * (0.3 + 0.1 * t)], [ex - fl * 1.0 + (wx - ex + fl * 0.95) * t, ey + fl * (0.44 + 0.12 * Math.sin(t * 3))]], 0.6); } } }); }
    part(x, tube([[px, py, 2.5 * a ** 0.5 * lb], [ex, ey, 1.8 * a ** 0.5 * lb], [wx, wy, 1.2 * a ** 0.5]], 0.7), R, { fn: x => { if (fea) hair(x, K, px - 4, py - 3, wx + 3, wy + 3, 1.6, 1.2, 8); } });
    const n = s.fingers ?? 3, cl = (s.handClaw ?? 1) * 2.3 * Math.sqrt(a) * (0.6 + 0.4 * ad);
    for (let i = 0; i < n; i++) { const an = 0.5 + i * (cl > 6 ? 0.2 : 0.42) - (n - 1) * 0.12; horn(x, cl > 6 ? HORN : CLAW, wx + 0.4, wy + (i - 1) * 0.5, wx + Math.cos(an) * cl * 0.6 + 0.6, wy + Math.sin(an) * cl * 0.4, wx + Math.cos(an + 0.5) * cl, wy + Math.sin(an + 0.5) * cl, cl > 6 ? 1.9 : 1.15, { lw: 0.35 }); }
    if (s.thumb) horn(x, IVORY, wx - 0.6, wy - 0.6, wx, wy - 2.4, wx + 0.8, wy - 4.6 * ad, 1.7);
  };
  x.save(); x.translate(-6.5, -0.8); legDraw(0.01, K.D, 0); x.restore();
  if (!quad) armDraw(3.4, -1.2, K.D, K.AD); else armDraw(-5, -1, K.D, K.AD);
  // sail or fin rising from the back (Spinosaurus), drawn behind the body
  if (s.sail) { const n = 16, H = (s.sail as number) * ad, x0 = hx - 12, x1 = sx + 3, P: Pt[] = [[x0, hy - 4]]; for (let i = 0; i <= n; i++) { const t = i / n; P.push([x0 + (x1 - x0) * t, hy - 6 * b - (Math.sin(t * Math.PI) ** 0.7) * H * (1 - 0.16 * Math.sin(t * Math.PI * 2))]); } P.push([x1, sy - 4]);
    part(x, tubeLoop(P), K.A, { soft: 0.6, fn: x => { for (let i = 1; i < n; i++) { const t = i / n, px = x0 + (x1 - x0) * t; stroke(x, K.AD[1], 0.5, [[px - 1, hy - 4], [px, hy - 6 * b - (Math.sin(t * Math.PI) ** 0.7) * H]], 0.55); } x.globalAlpha = 0.3; for (let i = 0; i < 4; i++) dot(x, K.A[5], x0 + (x1 - x0) * (0.2 + i * 0.2), hy - 8 * b - H * 0.45, 2, H * 0.3); x.globalAlpha = 1; } }); }
  if (s.tailFin) { const H = (s.tailFin as number) * ad, P: Pt[] = [[hx - 8, hy - 6]]; for (let i = 0; i <= 10; i++) { const t = i / 10; P.push([hx - 8 - (TL - 9) * t, hy - 5 - Math.sin(Math.min(1, t * 1.15) * Math.PI) * H - (1 - t) * 3]); } P.push([hx - TL + 1, hy - 4], [hx - TL * 0.6, hy + 1 + H * 0.4], [hx - 12, hy + 3]);
    part(x, tubeLoop(P), K.A, { soft: 0.6, fn: x => { for (let i = 1; i < 12; i++) stroke(x, K.AD[1], 0.45, [[hx - 8 - (TL - 9) * i / 12, hy - 5 - H * 1.4], [hx - 8 - (TL - 9) * i / 12 - 1, hy + 6]], 0.45); } }); }
  if (fea >= 2 || s.tailFan) { const f = (s.tailFan ?? 1) * (0.6 + 0.4 * ad), tx = hx - TL, ty = hy - 4.5 + (s.tailDrop ?? 0), fl = TL * 0.36;
    part(x, tubeLoop([[tx + fl, ty - 1.4], [tx + fl * 0.6, ty - 3.6 * f], [tx + fl * 0.2, ty - 4.6 * f], [tx - 3.4 * f, ty - 2.6 * f], [tx - 6.4 * f, ty + 0.4], [tx - 2.4 * f, ty + 2.6 * f], [tx + fl * 0.3, ty + 3.6 * f], [tx + fl, ty + 1.6]]), K.A, { lw: 0.45, soft: 0.7, fn: x => { x.globalAlpha = 0.5; part(x, tubeLoop([[tx + fl * 0.2, ty - 6 * f], [tx - 8 * f, ty], [tx + fl * 0.2, ty + 6 * f], [tx + 1, ty]]), K.AD, { line: false, flat: true }); x.globalAlpha = 1; for (let i = 0; i < 9; i++) { const t = i / 8, bx = tx + fl * (1 - t); stroke(x, K.A[0], 0.3, [[bx, ty], [bx - 3.4 * f, ty - 4.4 * f]], 0.55); stroke(x, K.A[0], 0.3, [[bx, ty], [bx - 3.4 * f, ty + 3.6 * f]], 0.55); } } }); }
  if (s.backCrest) { for (let i = 0; i < 9; i++) { const t = i / 8, px = hx - 4 + (sx - hx + 8) * t; tri(x, K.A[2], px - 1.4, hy - 8 * b + pitch * t, px + 1.4, hy - 8 * b + pitch * t, px - 0.6, hy - 8 * b + pitch * t - 3.4 * ad); } }
  part(x, body, K.B, { fn: x => {
    x.globalAlpha = 0.85; part(x, tube(under(spine.slice(1), 0.82, 0.36), 0.9, 0.5), K.BL, { line: false, flat: true }); x.globalAlpha = 1;
    markings(x, K, s.pat, spine, 3);
    if (fea) { hair(x, K, bb[0], bb[1], bb[2], bb[3], 2.2, 1.5, 7, -0.6); x.globalAlpha = 0.55; pattern(x, K, 'feathers', bb[0], bb[1], bb[2], bb[3], 5); x.globalAlpha = 1; } else scaly(x, K, bb, 5);
    if (s.osteoderms) for (let i = 0; i < 14; i++) { const t = i / 13; dot(x, K.A[1], hx - TL * 0.5 + (sx - hx + TL * 0.5) * t, hy - 7 * b * (0.4 + 0.6 * Math.sin(Math.min(1, t * 1.6) * Math.PI / 2)) + pitch * 0.3, 0.9, 0.7); }
    x.globalAlpha = 0.22; stroke(x, K.B[0], 0.8, [[sx - 2, sy - 3 * b], [sx - 3.6, sy + 2 * b], [sx - 1, sy + 6 * b]]); x.globalAlpha = 1;
  } });
  if (s.osteoderms) for (let i = 0; i < 12; i++) { const t = i / 11, px = hx - TL * 0.45 + (nbx - hx + TL * 0.45) * t, r0 = t < 0.4 ? 3 + t * 10 : 7.4; tri(x, K.A[1], px - 1, hy - r0 * b * 0.98 + (t > 0.6 ? pitch * 0.3 - (t - 0.6) * 3 : 0), px + 1.1, hy - r0 * b * 0.98 + (t > 0.6 ? pitch * 0.3 - (t - 0.6) * 3 : 0), px - 0.2, hy - r0 * b * 0.98 - 1.7 * ad + (t > 0.6 ? pitch * 0.3 - (t - 0.6) * 3 : 0)); }
  legDraw(0, K.B);
  armDraw(0, 0, K.B, K.A);
  headAt(x, nx, ny, K.hk, () => dinoHead(x, K, s, nx - 2.4 * (s.hs ?? 1), ny - 0.5, ad));
}

// ---------------------------------------------------------------- sauropods
export function sauro(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), ad = [0.5, 0.78, 1][st], yk = [0.86, 0.94, 1][st];
  const hipH = (s.hipH ?? 27) * yk, shH = (s.shH ?? 26) * yk, L = s.L ?? 22, b = s.bulk ?? 1, nl = (s.neck ?? 38) * [0.8, 0.92, 1][st], up = s.up ?? 0.5, TL = s.tail ?? 46, lw = (s.legW ?? 4.4) * b;
  const hipX = 34, shX = hipX + L, th = G - hipH, ts = G - shH, nw = s.neckW ?? 1;
  const nbx = shX + 6 * b, nby = ts - 1 * b, bend = s.bend ?? 0.25, nx = nbx + Math.cos(up) * nl, ny = nby - Math.sin(up) * nl;
  const m1: Pt = [nbx + Math.cos(up - bend) * nl * 0.36, nby - Math.sin(up - bend) * nl * 0.36], m2: Pt = [nbx + Math.cos(up - bend * 0.3) * nl * 0.72, nby - Math.sin(up - bend * 0.3) * nl * 0.72];
  const td = s.tailDrop ?? 10;
  const spine: TubePt[] = [[hipX - TL, th + td, s.whip ? 0.3 : 0.7], [hipX - TL * 0.72, th + td * 0.75, s.whip ? 0.9 : 1.8], [hipX - TL * 0.45, th + td * 0.4, 3.2 * b], [hipX - TL * 0.2, th + 2, 6 * b], [hipX - 3, th + 1.5, 10.4 * b], [(hipX + shX) / 2, (th + ts) / 2 + 2.5 - (s.arch ?? 1.5), 12.6 * b], [shX + 1, ts + 3, 10.4 * b], [nbx, nby, 7.2 * b * nw], [m1[0], m1[1], 4.9 * nw * Math.sqrt(b)], [m2[0], m2[1], 3.7 * nw * Math.sqrt(b)], [nx, ny, 2.9 * nw * Math.sqrt(b)]];
  const bb = [hipX - TL - 2, Math.min(ny, ts) - 12, nx + 8, G];
  const pillar = (px: number, top: number, R: string[], w: number, front: boolean, dy = 0) => {
    part(x, tube([[px, top, w * 1.5], [px + (front ? -0.5 : 1.2), (top + G) / 2 + 1, w * 1.06], [px + (front ? 0.2 : -0.4), 54 + dy, w * (front ? 0.86 : 0.96)], [px + 0.3, 57.3 + dy, w * (front ? 0.94 : 1.1)]], 0.3), R, { fn: x => { scaly(x, K, [px - w * 2, top - 4, px + w * 2, G], 4); for (let i = 0; i < 3; i++) stroke(x, R[1], 0.35, [[px - w * 1.2, 46 + i * 3.4 + dy], [px, 46.8 + i * 3.4 + dy], [px + w * 1.2, 46 + i * 3.4 + dy]], 0.4); } });
    if (front) horn(x, CLAW, px + w * 0.5, 57.6 + dy, px + w * 1.2, 58 + dy, px + w * 1.6, 59.6 + dy, 1.5); else for (let i = 0; i < 3; i++) horn(x, CLAW, px - w * 0.2 + i * w * 0.5, 57.9 + dy, px + i * w * 0.5 + w * 0.4, 58.2 + dy, px + i * w * 0.5 + w * 0.7, 59.7 + dy, 1.4);
  };
  pillar(hipX + 5.5, th + 4, K.D, lw, false, -0.8); pillar(shX - 5, ts + 5, K.D, lw * 0.84, true, -0.8);
  if (s.spines) clipTo(x, tube(spine.map(p => [p[0], p[1] - 1.5, p[2] + 1.9] as TubePt), 0.9, 0.5), () => { for (let i = 0; i < 46; i++) { const t = i / 45, k = Math.floor(t * (spine.length - 1)), f = t * (spine.length - 1) - k, a = spine[k], c = spine[Math.min(spine.length - 1, k + 1)], px = a[0] + (c[0] - a[0]) * f, py = a[1] + (c[1] - a[1]) * f, rad = a[2] + (c[2] - a[2]) * f, ang = Math.atan2(c[1] - a[1], c[0] - a[0]), ux = Math.sin(ang), uy = -Math.cos(ang); tri(x, K.AD[2], px + ux * rad * 0.9 - 0.9, py + uy * rad * 0.9, px + ux * rad * 0.9 + 0.9, py + uy * rad * 0.9, px + ux * (rad + 2.2), py + uy * (rad + 2.2)); } });
  part(x, tube(spine, 0.7, 0.4), K.B, { fn: x => {
    x.globalAlpha = 0.85; part(x, tube(under(spine.slice(1), 0.84, 0.34), 0.7, 0.4), K.BL, { line: false, flat: true }); x.globalAlpha = 1;
    markings(x, K, s.pat, spine, 5); scaly(x, K, bb, 7);
    x.globalAlpha = 0.25; for (let i = 0; i < 5; i++) { const t = (i + 1) / 6, px = nbx + (nx - nbx) * t, py = nby + (ny - nby) * t; stroke(x, K.B[0], 0.4, [[px - 2.4, py - 3], [px + 0.6, py], [px - 1, py + 3.4]]); } x.globalAlpha = 0.22; stroke(x, K.B[0], 0.9, [[shX - 3, ts - 3], [shX - 6, ts + 6], [shX - 3, ts + 13]]); stroke(x, K.B[0], 0.9, [[hipX + 6, th - 4], [hipX + 10, th + 6], [hipX + 7, th + 13]]); x.globalAlpha = 1;
  } });
  pillar(hipX, th + 4, K.B, lw * 1.06, false); pillar(shX + 0.5, ts + 5, K.B, lw * 0.88, true);
  clipTo(x, tube(spine, 0.7, 0.4), () => { for (const [cx, cy, r] of [[hipX, th + 2, lw * 2.6], [shX + 0.5, ts + 3, lw * 2.3]]) { const g = x.createRadialGradient(cx, cy, r * 0.3, cx, cy, r); g.addColorStop(0, K.B[3] + 'f0'); g.addColorStop(0.6, K.B[3] + 'b0'); g.addColorStop(1, K.B[3] + '00'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); } });
  headAt(x, nx, ny, K.hk, () => { const hk = s.head ?? 'box', k = s.hs ?? 1, X = nx - 1.6, Y = ny, hl = (hk === 'diplo' ? 11.5 : 9.6) * k, hh = (hk === 'diplo' ? 5.4 : 6.6) * k, at = (p: number[]): Pt => [X + p[0] * hl, Y + p[1] * hh];
    const P = hk === 'diplo' ? [[0, 0.5], [-0.08, -0.3], [0.12, -0.56], [0.36, -0.5], [0.7, -0.26], [0.98, -0.12], [1.04, 0.16], [0.9, 0.36], [0.5, 0.42], [0.2, 0.56]]
      : hk === 'brachio' ? [[0, 0.5], [-0.08, -0.2], [0.1, -0.6], [0.3, -1.0], [0.5, -1.02], [0.64, -0.6], [0.8, -0.28], [1.0, -0.14], [1.04, 0.18], [0.9, 0.38], [0.5, 0.44], [0.2, 0.56]]
        : [[0, 0.5], [-0.08, -0.3], [0.1, -0.7], [0.36, -0.86], [0.62, -0.7], [0.84, -0.34], [1.0, -0.1], [1.02, 0.2], [0.88, 0.4], [0.5, 0.46], [0.2, 0.56]];
    part(x, tubeLoop(P.map(at)), K.B, { fn: x => { x.globalAlpha = 0.8; dot(x, K.BL[3], X + hl * 0.5, Y + hh * 0.46, hl * 0.46, hh * 0.14); x.globalAlpha = 1; scaly(x, K, [X - 2, Y - hh * 1.2, X + hl + 2, Y + hh], 2); } });
    stroke(x, K.B[0], 0.5, [at([1.02, 0.2]), at([0.8, 0.26]), at([0.5, 0.24]), at([0.3, 0.3])], 0.9);
    teeth(x, '#f4ecd8', X + hl * (hk === 'diplo' ? 0.8 : 0.6), Y + hh * 0.24, X + hl * 1.01, Y + hh * 0.2, hk === 'diplo' ? 4 : 5, (hk === 'diplo' ? 0.8 : 1.1) * k);
    const np = hk === 'diplo' ? at([0.3, -0.42]) : hk === 'brachio' ? at([0.44, -0.84]) : at([0.42, -0.62]); dot(x, K.B[0], np[0], np[1], 0.8 * k, 0.5 * k, -0.4);
    eye(x, X + hl * 0.3, Y - hh * (hk === 'diplo' ? 0.14 : 0.12), 1.0 * K.er * k, K.B[0], s.iris ?? '#d8b040'); });
}

// ---------------------------------------------------------------- plated and armoured dinosaurs (stegosaurs, ankylosaurs)
export function plated(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), ad = [0.42, 0.74, 1][st], yk = [0.86, 0.94, 1][st], ank = !!s.armor;
  const hipH = (s.hipH ?? 31) * yk, shH = (s.shH ?? 21) * yk, L = s.L ?? 25, b = s.bulk ?? 1, TL = s.tail ?? 36, lw = (s.legW ?? 3.8);
  const hipX = 32, shX = hipX + L, th = G - hipH, ts = G - shH, tailUp = s.tailUp ?? 4;
  const nx = shX + (s.neck ?? 10), ny = ts + (s.headY ?? 3);
  const spine: TubePt[] = [[hipX - TL, th + 6 - tailUp, ank ? 1.6 : 0.8], [hipX - TL * 0.6, th + 6 - tailUp * 0.5, 2.5 * Math.sqrt(b)], [hipX - TL * 0.28, th + 4, 5 * b], [hipX - 2, th + 2, 9.6 * b], [(hipX + shX) / 2, (th + ts) / 2 + 2.6 - (s.arch ?? 3), 11.6 * b], [shX, ts + 3, 8.6 * b], [(shX + nx) / 2 + 1, (ts + ny) / 2 + 2, 4.6 * Math.sqrt(b)], [nx, ny, 3.2 * Math.sqrt(b)]];
  const body = tube(spine, 0.8, 0.5), bb = [hipX - TL - 2, th - 14, nx + 8, G];
  const top = (t: number): [number, number, number] => { const k = Math.min(spine.length - 2, Math.floor(t * (spine.length - 1))), f = t * (spine.length - 1) - k, a = spine[k], c = spine[k + 1], px = a[0] + (c[0] - a[0]) * f, py = a[1] + (c[1] - a[1]) * f, rad = a[2] + (c[2] - a[2]) * f, ang = Math.atan2(c[1] - a[1], c[0] - a[0]); return [px + Math.sin(ang) * rad * 0.9, py - Math.cos(ang) * rad * 0.9, ang]; };
  const legDraw = (px: number, topY: number, R: string[], w: number, front: boolean, dy = 0) => {
    if (front) part(x, tube([[px, topY, w * 1.5], [px - 1.6, (topY + G) / 2, w * 1.05], [px + 0.4, 54 + dy, w * 0.85], [px + 0.6, 57.3 + dy, w * 0.98]], 0.3), R, { fn: x => scaly(x, K, [px - 8, topY - 4, px + 8, G], 3) });
    else part(x, tube([[px, topY, w * 1.9], [px + 2.6, topY + (G - topY) * 0.45, w * 1.3], [px - 0.4, 53.4 + dy, w * 0.92], [px + 0.2, 57.3 + dy, w * 1.06]], 0.3), R, { fn: x => scaly(x, K, [px - 8, topY - 4, px + 8, G], 3) });
    for (let i = 0; i < 3; i++) part(x, ell(px - w * 0.3 + i * w * 0.62, 58.5 + dy, w * 0.34, 0.8), CLAW, { lw: 0.25 });
  };
  const PL = s.plateC ? ramp(s.plateC) : K.A;
  const plate = (t: number, size: number, R: string[], ox = 0) => { const [px, py, ang0] = top(t), ang = ang0 * 0.55, h = size * ad, w = size * 0.5 * (0.7 + 0.3 * ad), ux = Math.sin(ang), uy = -Math.cos(ang), vx = Math.cos(ang), vy = Math.sin(ang), P = (a: number, c: number): Pt => [px + ox + vx * a + ux * c, py + vy * a + uy * c];
    part(x, poly([P(-w * 0.5, -1.5), P(-w * 0.72, h * 0.12), P(-w * 0.98, h * 0.46), P(-w * 0.5, h * 0.82), P(0, h * 1.06), P(w * 0.5, h * 0.82), P(w * 0.98, h * 0.46), P(w * 0.72, h * 0.12), P(w * 0.5, -1.5)]), R, { lw: 0.5, soft: 0.7, fn: x => { for (let i = -2; i <= 2; i++) stroke(x, R[1], 0.35, [P(i * w * 0.16, 0), P(i * w * 0.3, h * 0.5), P(i * w * 0.34, h * 0.88)], 0.5); x.globalAlpha = 0.28; dot(x, R[5], P(0, h * 0.5)[0], P(0, h * 0.5)[1], w * 0.5, h * 0.3); x.globalAlpha = 1; } }); };
  const spike = (t: number, len: number, R: string[], lean = -0.5, ox = 0, w = 2.2) => { const [px, py, ang] = top(t), a = ang - Math.PI / 2 + lean, l = len * ad; horn(x, R, px + ox, py + 1, px + ox + Math.cos(a) * l * 0.5, py + Math.sin(a) * l * 0.5, px + ox + Math.cos(a - 0.1) * l, py + Math.sin(a - 0.1) * l, w * (0.6 + 0.4 * ad)); };
  const sizes = (t: number) => Math.max(0.25, Math.sin(Math.min(1, Math.max(0, (t - 0.2) / 0.72)) * Math.PI) ** 0.8);
  const SP = HORN.map(c => mix(c, '#e8dcc0', 0.25));
  // far-side row
  legDraw(hipX + 6, th + 6, K.D, lw * 1.1, false, -0.8); legDraw(shX - 5, ts + 6, K.D, lw * 0.9, true, -0.8);
  if (s.plates) { const n = s.plates as number, far = PL.map(c => shade(c, 0.72)); for (let i = 0; i < n; i++) { const t = 0.2 + (i + 1) / n * 0.7; if (s.spikesFrom && t < s.spikesFrom) spike(t, 9 + 5 * (1 - t), SP.map(c => shade(c, 0.75)), -0.6, 1.5); else plate(t, (s.plateH ?? 14) * sizes(t), far, 0.6); } }
  if (s.thago) for (const t of [0.04, 0.11]) spike(t, s.thago as number, SP.map(c => shade(c, 0.75)), -1.0 - t * 2, 1.6, 2.4);
  part(x, body, K.B, { fn: x => {
    x.globalAlpha = 0.85; part(x, tube(under(spine.slice(1), 0.84, 0.34), 0.8, 0.5), K.BL, { line: false, flat: true }); x.globalAlpha = 1;
    markings(x, K, s.pat, spine, 4); scaly(x, K, bb, 6);
    if (!ank) { const r = rng(4); for (let i = 0; i < 40; i++) { x.globalAlpha = 0.5; dot(x, K.A[2], hipX - 8 + r() * (L + 22), th - 6 + r() * 16, 0.5 + r() * 0.5); } x.globalAlpha = 1; for (let i = 0; i < 7; i++) dot(x, K.BL[2], shX + 5 + i * 1.3, ts + 9 + i * 0.5, 0.6); }
  } });
  if (ank) { // bands of keeled armour plates across the back, a row of side spikes
    clipTo(x, body, () => { const rows = 4, cols = 15; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const t = 0.22 + i / (cols - 1) * 0.6, [px, py, ang] = top(t), d = 1.2 + j * 3.3, sz = (1.7 - j * 0.12) * (0.75 + 0.5 * Math.sin((t - 0.22) / 0.6 * Math.PI)); part(x, ell(px - Math.sin(ang) * d + (j % 2) * 1.2, py + Math.cos(ang) * d, sz * 1.25, sz * 0.92, ang), K.A, { lw: 0.35, soft: 0.6 }); x.globalAlpha = 0.6; stroke(x, K.A[5], 0.3, [[px - Math.sin(ang) * d + (j % 2) * 1.2 - sz * 0.7, py + Math.cos(ang) * d - 0.2], [px - Math.sin(ang) * d + (j % 2) * 1.2 + sz * 0.7, py + Math.cos(ang) * d - 0.2]]); x.globalAlpha = 1; } });
    const n = 11; for (let i = 0; i < n; i++) { const t = 0.2 + i / (n - 1) * 0.62, [px, py] = top(t), k = (s.sideSpikes ?? 1) * (0.7 + 0.5 * Math.sin((t - 0.2) / 0.62 * Math.PI)); horn(x, SP, px - 1, py - 0.2, px - 0.4, py - 1.6 * k * ad - 0.6, px - 1.4, py - 3.6 * k * ad - 0.6, 2.3); }
    if (s.flank) for (let i = 0; i < 7; i++) { const px = hipX - 2 + i * (L + 6) / 6, py = (th + ts) / 2 + 12.4 * b + Math.sin(i / 6 * Math.PI) * 1.5 - 2; horn(x, SP, px, py - 1, px - 0.6, py + 2 * ad, px - 2, py + 4.6 * ad * (s.flank as number), 2.6); }
    if (s.shoulderSpike) for (const o of [0, 3.4]) horn(x, SP, shX - 2 + o, ts - 3, shX + 2 + o, ts - 8 * ad, shX + 7 + o, ts - 13 * ad, 3.2);
    if (s.club) { const cx = hipX - TL - 1.5, cy = th + 6 - tailUp, k = 0.55 + 0.45 * ad; part(x, tubeLoop([[cx + 5 * k, cy - 2.4 * k], [cx + 1, cy - 4.6 * k], [cx - 5 * k, cy - 3.6 * k], [cx - 7 * k, cy], [cx - 5 * k, cy + 3.8 * k], [cx + 1, cy + 4.6 * k], [cx + 5 * k, cy + 2.2 * k]]), HORN, { fn: x => { stroke(x, HORN[1], 0.5, [[cx + 4 * k, cy], [cx - 6 * k, cy]], 0.6); stroke(x, HORN[1], 0.4, [[cx - 1, cy - 4 * k], [cx - 1.6, cy + 4 * k]], 0.5); } }); }
  }
  if (s.plates) { const n = s.plates as number; for (let i = 0; i < n; i++) { const t = 0.2 + (i + 0.5) / n * 0.7; if (s.spikesFrom && t < s.spikesFrom) spike(t, 10 + 6 * (1 - t), SP, -0.5); else plate(t, (s.plateH ?? 14) * sizes(t + 0.03), PL); } }
  if (s.thago) for (const t of [0.02, 0.09]) spike(t, s.thago as number, SP, -0.9 - t * 2, 0, 2.6);
  if (s.shoulderSpike && !ank) horn(x, SP, shX - 1, ts + 6, shX - 5, ts + 10, shX - 11 * ad - 2, ts + 15 * ad + 2, 3);
  legDraw(hipX, th + 6, K.B, lw * 1.16, false); legDraw(shX, ts + 6, K.B, lw * 0.94, true);
  clipTo(x, body, () => { for (const [cx, cy, r] of [[hipX, th + 4, lw * 3], [shX, ts + 4, lw * 2.3]]) { const g = x.createRadialGradient(cx, cy, r * 0.3, cx, cy, r); g.addColorStop(0, K.B[3] + 'e8'); g.addColorStop(0.6, K.B[3] + 'a8'); g.addColorStop(1, K.B[3] + '00'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); } });
  headAt(x, nx, ny, K.hk, () => { const k = s.hs ?? 1, X = nx - 2, Y = ny, hl = (ank ? 12.5 : 11) * k, hh = (ank ? 9 : 6) * k, at = (p: number[]): Pt => [X + p[0] * hl, Y + p[1] * hh];
    if (ank) { horn(x, SP, X + hl * 0.06, Y - hh * 0.36, X - hl * 0.16, Y - hh * 0.7, X - hl * 0.34 * ad - 1, Y - hh * 0.8 * ad - 1, 3.4 * k); }
    const P = ank ? [[0, 0.5], [-0.08, -0.36], [0.14, -0.56], [0.5, -0.5], [0.82, -0.3], [1.0, -0.06], [1.02, 0.22], [0.86, 0.42], [0.5, 0.48], [0.2, 0.56]] : [[0, 0.5], [-0.08, -0.34], [0.12, -0.56], [0.4, -0.5], [0.74, -0.28], [1.0, -0.1], [1.04, 0.16], [0.9, 0.36], [0.5, 0.44], [0.2, 0.56]];
    part(x, tubeLoop(P.map(at)), K.B, { fn: x => { x.globalAlpha = 0.8; dot(x, K.BL[3], X + hl * 0.5, Y + hh * 0.46, hl * 0.46, hh * 0.14); x.globalAlpha = 1; scaly(x, K, [X - 2, Y - hh, X + hl + 2, Y + hh], 2); if (ank) for (let i = 0; i < 8; i++) part(x, ell(X + hl * (0.12 + (i % 4) * 0.2), Y - hh * (0.34 - Math.floor(i / 4) * 0.3), 1.25 * k, 1.05 * k), K.A, { lw: 0.3, soft: 0.5 }); x.globalAlpha = 0.95; part(x, tubeLoop([at([0.8, -0.6]), at([1.2, -0.2]), at([1.2, 0.6]), at([0.78, 0.6]), at([0.86, 0.1])]), BEAK, { line: false, flat: true }); x.globalAlpha = 1; } });
    if (ank) horn(x, SP, X + hl * 0.1, Y + hh * 0.3, X - hl * 0.06, Y + hh * 0.6, X - hl * 0.2 * ad - 0.6, Y + hh * 0.9 * ad + 0.4, 3 * k);
    stroke(x, K.B[0], 0.5, [at([1.03, 0.18]), at([0.8, 0.24]), at([0.5, 0.22]), at([0.3, 0.3])], 0.9); dot(x, K.B[0], at([0.9, -0.08])[0], at([0.9, -0.08])[1], 0.7 * k, 0.45 * k);
    eye(x, X + hl * 0.34, Y - hh * 0.14, 0.95 * K.er * k, K.B[0], s.iris ?? '#d8b040'); });
}

// ---------------------------------------------------------------- horned dinosaurs (ceratopsians)
export function horned(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), ad = [0.36, 0.72, 1][st], yk = [0.86, 0.94, 1][st];
  const hipH = (s.hipH ?? 28) * yk, shH = (s.shH ?? 25) * yk, L = s.L ?? 25, b = s.bulk ?? 1, TL = s.tail ?? 24, lw = s.legW ?? 4.2;
  const hipX = 30, shX = hipX + L, th = G - hipH, ts = G - shH, nx = shX + 9 * b, ny = ts + 6;
  const spine: TubePt[] = [[hipX - TL, th + 13, 0.9], [hipX - TL * 0.55, th + 9, 3 * b], [hipX - TL * 0.2, th + 5, 6.4 * b], [hipX, th + 3.4, 10.6 * b], [(hipX + shX) / 2, (th + ts) / 2 + 2, 12.2 * b], [shX, ts + 4.6, 10.2 * b], [nx, ny, 6.6 * b]];
  const body = tube(spine, 0.8, 0.4), bb = [hipX - TL - 2, th - 12, nx + 8, G];
  const legDraw = (px: number, topY: number, R: string[], w: number, front: boolean, dy = 0) => {
    if (front) part(x, tube([[px, topY, w * 1.55], [px - 1.8, (topY + G) / 2, w * 1.1], [px + 0.4, 54 + dy, w * 0.9], [px + 0.6, 57.3 + dy, w * 1.04]], 0.3), R, { fn: x => scaly(x, K, [px - 8, topY - 4, px + 8, G], 3) });
    else part(x, tube([[px, topY, w * 1.9], [px + 2.8, topY + (G - topY) * 0.45, w * 1.3], [px - 0.4, 53.4 + dy, w * 0.95], [px + 0.2, 57.3 + dy, w * 1.1]], 0.3), R, { fn: x => scaly(x, K, [px - 8, topY - 4, px + 8, G], 3) });
    for (let i = 0; i < 3; i++) part(x, ell(px - w * 0.3 + i * w * 0.62, 58.5 + dy, w * 0.36, 0.85), CLAW, { lw: 0.25 });
  };
  legDraw(hipX + 6, th + 8, K.D, lw * 1.05, false, -0.8); legDraw(shX - 5, ts + 8, K.D, lw * 0.92, true, -0.8);
  part(x, body, K.B, { fn: x => { x.globalAlpha = 0.85; part(x, tube(under(spine.slice(1), 0.84, 0.34), 0.8, 0.4), K.BL, { line: false, flat: true }); x.globalAlpha = 1; markings(x, K, s.pat, spine, 4); scaly(x, K, bb, 6);
    const r = rng(6); for (let i = 0; i < 26; i++) { x.globalAlpha = 0.5; part(x, ell(hipX - 8 + r() * (L + 14), th - 4 + r() * 16, 0.9 + r() * 0.6, 0.8 + r() * 0.4), K.B, { lw: 0.25, soft: 0.5 }); } x.globalAlpha = 1; } });
  if (s.quills) { for (let i = 0; i < 14; i++) { const px = hipX - TL * 0.5 + i * 1.6, py = th + 8 - i * 0.6; stroke(x, K.AD[1], 0.5, [[px, py - 1], [px - 2, py - 5 * ad], [px - 4.6, py - 7.4 * ad]], 0.9); } }
  legDraw(hipX, th + 8, K.B, lw * 1.12, false); legDraw(shX, ts + 8, K.B, lw * 0.96, true);
  clipTo(x, body, () => { for (const [cx, cy, r] of [[hipX, th + 6, lw * 3], [shX, ts + 6, lw * 2.4]]) { const g = x.createRadialGradient(cx, cy, r * 0.3, cx, cy, r); g.addColorStop(0, K.B[3] + 'e8'); g.addColorStop(0.6, K.B[3] + 'a8'); g.addColorStop(1, K.B[3] + '00'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); } });
  // head: frill, horns, parrot beak
  headAt(x, nx, ny, K.hk, () => { const k = s.hs ?? 1, X = nx - 1, Y = ny, hl = 22 * k, hh = 13 * k, at = (p: number[]): Pt => [X + p[0] * hl, Y + p[1] * hh], F = (s.frill ?? 1) * (0.62 + 0.38 * ad), FR = s.frillC ? ramp(s.frillC) : K.A;
    const fr: Pt[] = [at([0.3, 0.2]), at([0.06, 0.42 * F]), at([-0.24 * F, 0.2 * F]), at([-0.46 * F, -0.5 * F]), at([-0.4 * F, -1.14 * F]), at([-0.1 * F, -1.42 * F]), at([0.2, -1.2 * F]), at([0.4, -0.5])];
    if (s.frillSpikes) { const n = s.frillSpikes as number; for (let i = 0; i < n; i++) { const t = i / (n - 1), a = -2.75 + t * 1.6, cx = X + hl * (-0.1 * F) + Math.cos(a) * hl * 0.36 * F, cy = Y + hh * (-0.6 * F) + Math.sin(a) * hh * 0.8 * F, l = (9 + 7 * Math.sin(t * Math.PI)) * ad * k; horn(x, HORN, cx, cy, cx + Math.cos(a) * l * 0.5, cy + Math.sin(a) * l * 0.5, cx + Math.cos(a + 0.12) * l, cy + Math.sin(a + 0.12) * l, 3 * k); } }
    part(x, tubeLoop(fr), FR, { fn: x => { x.globalAlpha = 0.4; part(x, ell(at([-0.14 * F, -0.62 * F])[0], at([-0.14 * F, -0.62 * F])[1], hl * 0.17 * F, hh * 0.42 * F, 0.3), s.frillSpot ? ramp(s.frillSpot) : K.AD, { line: false, flat: true }); x.globalAlpha = 1; for (let i = 0; i < 5; i++) stroke(x, FR[1], 0.4, [at([0.3, -0.3]), at([-0.1 * F - i * 0.03, -0.5 * F - i * 0.08]), at([-0.4 * F + i * 0.09 * F, -1.1 * F - i * 0.07])], 0.4); scaly(x, { ...K, B: FR }, [X - hl * 0.6, Y - hh * 1.6, X + hl * 0.5, Y + hh * 0.6], 3); } });
    if (s.epi !== false && !s.frillSpikes) for (let i = 0; i < 9; i++) { const t = i / 8, a = Math.PI * (1.02 + t * 0.62) + 0.2, cx = X + hl * (-0.12 * F) + Math.cos(a) * hl * 0.37 * F, cy = Y + hh * (-0.52 * F) + Math.sin(a) * hh * 0.92 * F; part(x, ell(cx, cy, 1.1 * k, 0.9 * k, a), HORN, { lw: 0.3, soft: 0.5 }); }
    // far brow horn
    if (s.browHorn) horn(x, HORN.map(c => shade(c, 0.75)), X + hl * 0.4, Y - hh * 0.44, X + hl * 0.64, Y - hh * (0.5 + 0.56 * ad * s.browHorn), X + hl * (0.6 + 0.6 * ad * s.browHorn), Y - hh * (0.44 + 0.94 * ad * s.browHorn), 4.2 * k);
    const P = [[0.12, 0.5], [0.1, -0.3], [0.3, -0.46], [0.56, -0.36], [0.8, -0.22], [0.98, -0.02], [1.04, 0.22], [1.0, 0.46], [0.9, 0.36], [0.84, 0.52], [0.56, 0.58], [0.3, 0.6]];
    part(x, tubeLoop(P.map(at)), K.B, { fn: x => { x.globalAlpha = 0.75; dot(x, K.BL[3], X + hl * 0.56, Y + hh * 0.52, hl * 0.3, hh * 0.12); x.globalAlpha = 1; scaly(x, K, [X, Y - hh, X + hl + 2, Y + hh], 2); x.globalAlpha = 0.96; part(x, tubeLoop([at([0.8, -0.5]), at([1.2, -0.2]), at([1.2, 0.8]), at([0.86, 0.8]), at([0.9, 0.3]), at([0.84, 0.0])]), BEAK, { line: false, flat: true }); x.globalAlpha = 1; } });
    stroke(x, K.B[0], 0.55, [at([1.0, 0.3]), at([0.86, 0.3]), at([0.62, 0.34]), at([0.4, 0.3])], 0.9);
    horn(x, HORN, X + hl * 0.3, Y + hh * 0.34, X + hl * 0.24, Y + hh * 0.56, X + hl * 0.14, Y + hh * (0.5 + 0.34 * ad), 2.8 * k); // cheek (jugal) horn
    if (s.browHorn) horn(x, HORN, X + hl * 0.32, Y - hh * 0.4, X + hl * 0.54, Y - hh * (0.46 + 0.6 * ad * s.browHorn), X + hl * (0.5 + 0.64 * ad * s.browHorn), Y - hh * (0.4 + 1.0 * ad * s.browHorn), 4.6 * k);
    if (s.noseHorn) horn(x, HORN, X + hl * 0.8, Y - hh * 0.2, X + hl * (0.82 + 0.02 * s.noseHorn), Y - hh * (0.24 + 0.34 * ad * s.noseHorn), X + hl * (0.86 + 0.05 * s.noseHorn), Y - hh * (0.2 + 0.62 * ad * s.noseHorn), (2.6 + 1 * s.noseHorn) * k);
    dot(x, K.B[0], at([0.86, 0.02])[0], at([0.86, 0.02])[1], 0.9 * k, 0.6 * k, -0.4);
    const e = at([0.4, -0.1]), er = 1.2 * K.er * k; eye(x, e[0], e[1], er, K.B[0], s.iris ?? '#d8a838'); stroke(x, K.B[0], 0.5, [[e[0] - er * 1.6, e[1] - er], [e[0], e[1] - er * 1.6], [e[0] + er * 1.7, e[1] - er]], 0.7);
  });
}

export const PLANS: Record<string, (x: Ctx, st: number, s: Spec) => void> = { biped, sauro, plated, horned };
