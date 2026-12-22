// Parametric body plans, part D: mammals built from real proportions (elephants, bears, cats, rhinos, hoofed animals, sloths, apes),
// plus kangaroos, glyptodonts, snakes and crocodilians. All face right, feet on y=60.
import type { Ctx } from './lib';
import { rng, mix, shade } from './lib';
import { tube, poly, ell, tubeLoop, part, clipTo, stroke, horn, eye, line, curve, dot, tri, teeth, ramp, IVORY, HORN, CLAW, type TubePt, type Pt } from './geom';
import { kit, headAt, pattern, type Spec, type Kit } from './plans-a';

const G = 60;
/** Hair strokes inside a box (call inside a clip). len in units; dir = lean of the hair. */
export function hair(x: Ctx, K: Kit, x0: number, y0: number, x1: number, y1: number, len: number, dens = 1, seed = 3, lean = -0.35) {
  const r = rng(seed * 131 + 7), n = (x1 - x0) * (y1 - y0) / 5 * dens; x.lineCap = 'round';
  for (let i = 0; i < n; i++) { const px = x0 + r() * (x1 - x0), py = y0 + r() * (y1 - y0), l = len * (0.5 + r() * 0.7), t = r();
    x.globalAlpha = t < 0.55 ? 0.16 + r() * 0.24 : 0.1 + r() * 0.14; x.strokeStyle = t < 0.55 ? K.B[1] : K.B[4]; x.lineWidth = 0.28 + r() * 0.3;
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + lean * l * 0.3, py + l * 0.6, px + lean * l, py + l); x.stroke(); }
  x.globalAlpha = 1;
}
/** A hanging fringe of shaggy hair along a line (belly skirts, beards, manes). */
function fringe(x: Ctx, R: string[], x0: number, y0: number, x1: number, y1: number, len: number, seed = 1, step = 1.5) {
  const r = rng(seed * 53 + 1), n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / step)); const P: Pt[] = [[x0, y0 - 1.2]];
  for (let i = 0; i <= n; i++) { const t = i / n, px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t, l = len * (0.55 + r() * 0.55) * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, Math.max(0, t * 0.9 + 0.05)))); P.push([px - step * 0.3, py + l * 0.35], [px - step * 0.45, py + l], [px + step * 0.2, py + l * 0.4]); }
  P.push([x1, y1 - 1.2]);
  part(x, poly(P), R, { lw: 0.4, soft: 0.5 });
}
const toes = (x: Ctx, c: string, px: number, py: number, n: number, w: number) => { for (let i = 0; i < n; i++) { x.globalAlpha = 0.9; dot(x, c, px + i * w, py, w * 0.36, 0.62); } x.globalAlpha = 1; };
function clawRow(x: Ctx, px: number, py: number, n: number, len: number, R = CLAW, sp = 1.5) { for (let i = 0; i < n; i++) horn(x, R, px + i * sp, py - 0.5, px + i * sp + len * 0.6, py - 0.3, px + i * sp + len, py + 1.1, 1.1, { lw: 0.3 }); }

// ---------------------------------------------------------------- mammal heads
type HeadDef = { hl: number; hh: number; P: Pt[]; eye: Pt; ear?: [number, number, string]; nose?: Pt; mouth?: Pt[]; er?: number };
const carn = (fore: number, mz: number, md: number, jaw = 0.5): Pt[] => [[0, 0.42], [-0.06, -0.26], [0.16, -fore], [mz - 0.12, -fore * 0.96], [mz + 0.05, -md - 0.1], [0.86, -md], [1, -md + 0.16], [0.99, md * 0.7 + 0.06], [0.72, md + 0.2], [0.3, jaw]];
const HEADS: Record<string, HeadDef> = {
  cat: { hl: 11, hh: 10.5, P: carn(0.54, 0.6, 0.22), eye: [0.5, -0.17], ear: [0.14, -0.46, 'round'], nose: [0.98, -0.02], mouth: [[0.98, 0.1], [0.84, 0.22], [0.6, 0.2], [0.42, 0.24]], er: 1.05 },
  lion: { hl: 12.5, hh: 10.5, P: carn(0.52, 0.52, 0.25), eye: [0.46, -0.16], ear: [0.12, -0.46, 'round'], nose: [0.98, -0.04], mouth: [[0.98, 0.1], [0.84, 0.24], [0.6, 0.22], [0.4, 0.26]] },
  wolf: { hl: 15.5, hh: 9.4, P: carn(0.52, 0.44, 0.17), eye: [0.34, -0.2], ear: [0.08, -0.46, 'point'], nose: [0.985, -0.03], mouth: [[0.98, 0.14], [0.8, 0.2], [0.55, 0.22], [0.3, 0.2]] },
  hyaeno: { hl: 18, hh: 9.6, P: carn(0.46, 0.4, 0.2, 0.52), eye: [0.3, -0.18], ear: [0.06, -0.42, 'smallround'], nose: [0.985, -0.03], mouth: [[0.98, 0.16], [0.8, 0.22], [0.5, 0.24], [0.22, 0.2]] },
  andrews: { hl: 23, hh: 10, P: carn(0.44, 0.36, 0.19, 0.5), eye: [0.24, -0.18], ear: [0.04, -0.4, 'smallround'], nose: [0.985, -0.02], mouth: [[0.98, 0.16], [0.8, 0.22], [0.5, 0.24], [0.2, 0.2]] },
  bear: { hl: 15, hh: 11.5, P: carn(0.5, 0.48, 0.2), eye: [0.4, -0.16], ear: [0.1, -0.47, 'round'], nose: [0.985, -0.04], mouth: [[0.98, 0.12], [0.82, 0.22], [0.6, 0.22], [0.42, 0.26]], er: 0.85 },
  polar: { hl: 17, hh: 10, P: [[0, 0.44], [-0.06, -0.3], [0.14, -0.46], [0.36, -0.44], [0.6, -0.3], [0.86, -0.2], [1, -0.04], [0.99, 0.2], [0.72, 0.36], [0.3, 0.48]], eye: [0.42, -0.17], ear: [0.1, -0.42, 'smallround'], nose: [0.985, -0.06], mouth: [[0.98, 0.1], [0.84, 0.2], [0.62, 0.2], [0.46, 0.24]], er: 0.8 },
  cave: { hl: 15.5, hh: 12.5, P: carn(0.6, 0.5, 0.2), eye: [0.44, -0.14], ear: [0.08, -0.5, 'round'], nose: [0.985, -0.04], mouth: [[0.98, 0.12], [0.82, 0.22], [0.6, 0.22], [0.42, 0.26]], er: 0.82 },
  shortface: { hl: 13, hh: 11.5, P: carn(0.52, 0.56, 0.25), eye: [0.44, -0.16], ear: [0.1, -0.47, 'round'], nose: [0.985, -0.04], mouth: [[0.98, 0.14], [0.84, 0.26], [0.6, 0.24], [0.42, 0.28]], er: 0.85 },
  horse: { hl: 17, hh: 8.4, P: [[0.04, 0.5], [-0.05, -0.3], [0.12, -0.5], [0.38, -0.42], [0.76, -0.22], [0.97, -0.1], [1.01, 0.14], [0.9, 0.36], [0.62, 0.34], [0.34, 0.5]], eye: [0.27, -0.16], ear: [0.06, -0.46, 'point'], nose: [0.95, -0.02], mouth: [[0.99, 0.2], [0.86, 0.22], [0.72, 0.2]] },
  deer: { hl: 16, hh: 8, P: [[0.04, 0.5], [-0.05, -0.3], [0.12, -0.5], [0.4, -0.4], [0.78, -0.2], [0.98, -0.12], [1.02, 0.12], [0.9, 0.32], [0.6, 0.32], [0.32, 0.5]], eye: [0.3, -0.16], ear: [0.02, -0.34, 'leaf'], nose: [0.97, -0.02], mouth: [[0.99, 0.18], [0.86, 0.2], [0.72, 0.18]] },
  bison: { hl: 15, hh: 11, P: [[0, 0.5], [-0.06, -0.36], [0.14, -0.56], [0.42, -0.5], [0.76, -0.24], [0.98, -0.1], [1.02, 0.2], [0.9, 0.42], [0.6, 0.44], [0.3, 0.56]], eye: [0.36, -0.14], ear: [0.02, -0.26, 'leaf'], nose: [0.95, 0.02], mouth: [[0.99, 0.26], [0.86, 0.28], [0.7, 0.26]] },
  rhino: { hl: 19, hh: 11, P: [[0, 0.5], [-0.05, -0.42], [0.14, -0.56], [0.36, -0.36], [0.6, -0.3], [0.84, -0.36], [1, -0.16], [1.02, 0.18], [0.9, 0.4], [0.6, 0.44], [0.3, 0.56]], eye: [0.42, -0.08], ear: [0.08, -0.5, 'tube'], nose: [0.93, -0.06], mouth: [[1.0, 0.22], [0.86, 0.26], [0.7, 0.22]], er: 0.75 },
  bronto: { hl: 19, hh: 10, P: [[0, 0.5], [-0.05, -0.36], [0.14, -0.56], [0.34, -0.3], [0.6, -0.2], [0.84, -0.3], [1, -0.14], [1.02, 0.18], [0.9, 0.4], [0.6, 0.44], [0.3, 0.56]], eye: [0.5, -0.02], ear: [0.08, -0.5, 'tube'], nose: [0.95, -0.02], mouth: [[1.0, 0.22], [0.86, 0.26], [0.7, 0.22]], er: 0.75 },
  uinta: { hl: 19, hh: 9.5, P: [[0, 0.5], [-0.05, -0.36], [0.14, -0.46], [0.5, -0.4], [0.84, -0.34], [1, -0.16], [1.02, 0.18], [0.9, 0.4], [0.6, 0.44], [0.3, 0.56]], eye: [0.4, -0.06], ear: [0.02, -0.28, 'leaf'], nose: [0.95, -0.04], mouth: [[1.0, 0.22], [0.86, 0.26], [0.66, 0.22]], er: 0.75 },
  pig: { hl: 20, hh: 10.5, P: [[0, 0.5], [-0.05, -0.34], [0.14, -0.52], [0.4, -0.42], [0.78, -0.26], [0.98, -0.2], [1.03, 0.06], [0.96, 0.3], [0.6, 0.4], [0.3, 0.54]], eye: [0.3, -0.18], ear: [0.04, -0.44, 'point'], nose: [1.0, -0.06], mouth: [[0.98, 0.2], [0.8, 0.26], [0.5, 0.26], [0.26, 0.22]], er: 0.8 },
  hyena: { hl: 15.4, hh: 10.4, P: carn(0.5, 0.46, 0.25, 0.56), eye: [0.38, -0.17], ear: [0.02, -0.56, 'round'], nose: [0.985, -0.04], mouth: [[0.98, 0.14], [0.82, 0.26], [0.58, 0.26], [0.36, 0.22]], er: 0.9 },
  boar: { hl: 21, hh: 11, P: [[0, 0.52], [-0.05, -0.4], [0.12, -0.58], [0.34, -0.44], [0.66, -0.2], [0.95, -0.15], [1.03, 0.02], [0.99, 0.26], [0.7, 0.36], [0.32, 0.56]], eye: [0.32, -0.2], ear: [0.05, -0.48, 'point'], nose: [1.0, -0.06], mouth: [[0.98, 0.2], [0.8, 0.26], [0.5, 0.28], [0.26, 0.24]], er: 0.75 },
  sloth: { hl: 13, hh: 9.5, P: [[0, 0.46], [-0.06, -0.34], [0.2, -0.52], [0.56, -0.44], [0.86, -0.26], [1.02, -0.02], [0.98, 0.3], [0.7, 0.46], [0.3, 0.52]], eye: [0.42, -0.16], ear: [0.06, -0.2, 'smallround'], nose: [0.97, -0.02], mouth: [[0.99, 0.2], [0.82, 0.26], [0.6, 0.24]], er: 0.8 },
  wombat: { hl: 15, hh: 12, P: [[0, 0.46], [-0.06, -0.34], [0.16, -0.54], [0.5, -0.46], [0.84, -0.3], [1.02, -0.06], [1.0, 0.26], [0.74, 0.46], [0.3, 0.52]], eye: [0.4, -0.18], ear: [0.08, -0.48, 'round'], nose: [0.97, -0.02], mouth: [[0.99, 0.2], [0.82, 0.28], [0.6, 0.26]], er: 0.75 },
  beaver: { hl: 12, hh: 10.5, P: [[0, 0.46], [-0.06, -0.34], [0.2, -0.54], [0.6, -0.46], [0.9, -0.26], [1.02, 0], [0.96, 0.3], [0.7, 0.46], [0.3, 0.52]], eye: [0.5, -0.2], ear: [0.14, -0.46, 'smallround'], nose: [0.98, -0.06], mouth: [[0.97, 0.14], [0.86, 0.24], [0.66, 0.26]], er: 0.9 },
  tapir: { hl: 17, hh: 9, P: [[0, 0.5], [-0.05, -0.34], [0.14, -0.5], [0.44, -0.44], [0.8, -0.3], [1.0, -0.14], [1.05, 0.2], [0.96, 0.36], [0.8, 0.3], [0.5, 0.36], [0.26, 0.52]], eye: [0.32, -0.16], ear: [0.06, -0.44, 'smallround'], nose: [1.02, 0.14], mouth: [[0.9, 0.3], [0.76, 0.26], [0.6, 0.26]], er: 0.75 },
  ape: { hl: 11, hh: 13, P: [[0, 0.4], [-0.1, -0.2], [0.06, -0.52], [0.4, -0.6], [0.72, -0.42], [0.82, -0.14], [1.0, 0.02], [1.02, 0.3], [0.8, 0.5], [0.4, 0.5]], eye: [0.66, -0.2], ear: [0.2, -0.1, 'smallround'], nose: [0.94, 0.06], mouth: [[1.0, 0.28], [0.86, 0.34], [0.66, 0.3]], er: 0.85 },
  roo: { hl: 12, hh: 7.6, P: [[0.04, 0.5], [-0.05, -0.3], [0.14, -0.52], [0.5, -0.44], [0.84, -0.28], [1.0, -0.06], [1.0, 0.24], [0.8, 0.4], [0.4, 0.46]], eye: [0.36, -0.16], ear: [0.04, -0.4, 'long'], nose: [0.97, -0.04], mouth: [[0.99, 0.18], [0.86, 0.26], [0.66, 0.24]], er: 0.95 },
};
function ear(x: Ctx, K: Kit, kind: string, ex: number, ey: number, k: number, R: string[]) {
  const inner = mix(K.B[2], '#d09a8a', 0.5);
  if (kind === 'round') { part(x, ell(ex, ey, 2.5 * k, 2.6 * k), R, { lw: 0.5 }); dot(x, inner, ex + 0.3 * k, ey + 0.3 * k, 1.3 * k, 1.5 * k); }
  else if (kind === 'smallround') { part(x, ell(ex, ey, 1.7 * k, 1.8 * k), R, { lw: 0.5 }); dot(x, inner, ex + 0.2 * k, ey + 0.2 * k, 0.8 * k, 0.9 * k); }
  else if (kind === 'point') { part(x, tubeLoop([[ex - 2 * k, ey + 2 * k], [ex - 1.2 * k, ey - 3 * k], [ex + 0.4 * k, ey - 5.4 * k], [ex + 2.2 * k, ey - 1 * k], [ex + 2.4 * k, ey + 1.6 * k]]), R, { lw: 0.5 }); x.globalAlpha = 0.8; tri(x, inner, ex - 0.6 * k, ey + 0.6 * k, ex + 0.4 * k, ey - 3.8 * k, ex + 1.4 * k, ey + 0.4 * k); x.globalAlpha = 1; }
  else if (kind === 'leaf') { part(x, tubeLoop([[ex + 1.4 * k, ey + 1 * k], [ex - 2 * k, ey - 0.6 * k], [ex - 6.4 * k, ey - 2.6 * k], [ex - 3.4 * k, ey + 1.4 * k], [ex + 0.6 * k, ey + 2.4 * k]]), R, { lw: 0.5 }); x.globalAlpha = 0.7; dot(x, inner, ex - 2.6 * k, ey + 0.1 * k, 2 * k, 0.8 * k, 0.4); x.globalAlpha = 1; }
  else if (kind === 'tube') { part(x, tubeLoop([[ex - 1.6 * k, ey + 2 * k], [ex - 2.2 * k, ey - 2.6 * k], [ex - 0.6 * k, ey - 4.8 * k], [ex + 1.4 * k, ey - 2.6 * k], [ex + 1.6 * k, ey + 1.6 * k]]), R, { lw: 0.5 }); x.globalAlpha = 0.8; dot(x, inner, ex - 0.3 * k, ey - 1.6 * k, 0.8 * k, 2 * k); x.globalAlpha = 1; }
  else if (kind === 'long') { part(x, tubeLoop([[ex - 1.4 * k, ey + 2 * k], [ex - 2.6 * k, ey - 4 * k], [ex - 1.4 * k, ey - 8.4 * k], [ex + 1 * k, ey - 4 * k], [ex + 1.6 * k, ey + 1.6 * k]]), R, { lw: 0.5 }); x.globalAlpha = 0.8; dot(x, inner, ex - 0.8 * k, ey - 3.4 * k, 0.9 * k, 3 * k, -0.1); x.globalAlpha = 1; }
}
function beastHead(x: Ctx, K: Kit, s: Spec, X: number, Y: number, ad: number) {
  const hk = s.head ?? 'wolf', H = HEADS[hk] ?? HEADS.wolf, k = s.hs ?? 1, hl = H.hl * k, hh = H.hh * k, woolly = s.fur === 'woolly';
  const at = (p: Pt): Pt => [X + p[0] * hl, Y + p[1] * hh];
  const P = H.P.map(at), path = tubeLoop(P), dk = s.faceDark ? ramp(s.faceDark) : null;
  if (H.ear && s.ears !== 'none') ear(x, K, s.ears ?? H.ear[2], X + H.ear[0] * hl + 1.6, Y + H.ear[1] * hh - 0.4, k * (s.earK ?? 1) * 0.92, K.D);
  if (s.antlers) antlers(x, at([0.2, -0.5]), ad * (s.antlers as number), true);
  if (s.horns === 'bison') horn(x, HORN, X + hl * 0.2, Y - hh * 0.46, X + hl * 0.1, Y - hh * 0.9, X + hl * 0.34, Y - hh * (0.9 + 0.5 * ad), 2.6);
  if (s.mane === 'ruff') part(x, tubeLoop([[X + hl * 0.1, Y - hh * 0.62], [X - hl * 0.34, Y - hh * 0.4], [X - hl * 0.4, Y + hh * 0.3], [X - hl * 0.1, Y + hh * 0.9], [X + hl * 0.34, Y + hh * 0.66], [X + hl * 0.3, Y]]), K.A, { fn: x => hair(x, { ...K, B: K.A }, X - hl * 0.5, Y - hh, X + hl * 0.5, Y + hh, 4, 1.4, 9) });
  part(x, path, dk ?? K.B, { fn: x => {
    x.globalAlpha = 0.75; dot(x, (dk ?? K.BL)[dk ? 4 : 3], X + hl * 0.62, Y + hh * 0.34, hl * 0.36, hh * 0.2); x.globalAlpha = 1;
    if (s.fur !== 'none') hair(x, dk ? { ...K, B: dk } : K, X - 2, Y - hh, X + hl + 1, Y + hh, woolly ? 2.6 : 1.5, 1.1, 21, 0.5);
    if (s.pat === 'spots') { const r = rng(77); for (let i = 0; i < 10; i++) { x.globalAlpha = 0.55; dot(x, K.A[1], X + r() * hl * 0.6, Y - hh * 0.5 + r() * hh * 0.7, 0.4 + r() * 0.4); } x.globalAlpha = 1; }
    if (hk === 'ape') { const F2 = ramp(s.face ?? '#5a4a44'); part(x, tubeLoop([[0.42, -0.4], [0.74, -0.36], [0.84, -0.1], [1.0, 0.04], [1.02, 0.3], [0.8, 0.52], [0.5, 0.44], [0.4, 0.1]].map(p => at(p as Pt))), F2, { lw: 0.4 }); stroke(x, F2[0], 0.5, [at([0.5, -0.3]), at([0.66, -0.34]), at([0.8, -0.26])], 0.8); }
    if (hk === 'rhino' || hk === 'bronto' || hk === 'uinta') { for (const t of [0.3, 0.42, 0.55]) stroke(x, K.B[1], 0.4, [at([t, -0.3]), at([t + 0.04, 0.05]), at([t - 0.02, 0.4])], 0.45); }
  } });
  // jowl / cheek line, mouth, nose
  if (H.mouth) stroke(x, (dk ?? K.B)[0], 0.55, H.mouth.map(at), 0.9);
  if (H.nose && hk !== 'ape') { const np = at(H.nose), big = hk === 'bison' || hk === 'horse' || hk === 'rhino' || hk === 'bronto' || hk === 'deer' || hk === 'uinta' || hk === 'tapir' || hk === 'pig' || hk === 'boar';
    if (big) { dot(x, '#1a1210', np[0] - 0.6 * k, np[1], 0.55 * k, 0.9 * k, 0.5); if (hk === 'bison' || hk === 'deer') { x.globalAlpha = 0.5; dot(x, '#241a16', np[0] + 0.3 * k, np[1] + 0.8 * k, 1.5 * k, 1.9 * k); x.globalAlpha = 1; } if (hk === 'pig' || hk === 'boar') part(x, ell(np[0], np[1] + 0.6 * k, 1.1 * k, 2.2 * k), ramp('#8a5e56'), { lw: 0.4 }); }
    else { part(x, ell(np[0] - 0.5 * k, np[1], 1.25 * k, 1.05 * k), ramp(s.nose ?? '#2a1e1c'), { lw: 0.3 }); dot(x, '#ffffff55', np[0] - 0.9 * k, np[1] - 0.4 * k, 0.4 * k, 0.25 * k); } }
  if (hk === 'ape') { const np = at(H.nose!); dot(x, '#14100e', np[0], np[1], 0.5, 0.36); dot(x, '#14100e', np[0] - 1.1, np[1] - 0.1, 0.4, 0.3); }
  // teeth
  const mp = H.mouth ? at(H.mouth[1]) : at([0.8, 0.2]);
  if (s.sabre) { const L = (s.sabre as number) * ad * k; horn(x, IVORY, mp[0] - 1.2 * k, mp[1] - 0.6, mp[0] - 0.9 * k, mp[1] + L * 0.5, mp[0] - 1.9 * k, mp[1] + L, 2 * k * (s.sabreW ?? 1), { lw: 0.4 }); }
  else if (s.fangs) { tri(x, '#fbf4e2', mp[0] - 1.6 * k, mp[1] - 0.2, mp[0] - 0.4 * k, mp[1] - 0.3, mp[0] - 1.1 * k, mp[1] + 2.1 * k * (s.fangs === true ? 1 : s.fangs)); if (s.fangs !== true && s.fangs > 1.2) teeth(x, '#f4ecd8', mp[0] - hl * 0.3, mp[1] + 0.3, mp[0] - 2.4 * k, mp[1], 4, 1); }
  if (s.tusklets) { const tk = s.tuskK ?? 1; horn(x, IVORY, mp[0] - 2.6 * k, mp[1], mp[0] - 1.2 * k, mp[1] - 1.6 * k * tk, mp[0] - 1.8 * k + 1.2 * k / tk, mp[1] - 3.6 * k * ad * tk, 1.5 * k * Math.sqrt(tk), { lw: 0.3 }); }
  if (hk === 'beaver') { x.fillStyle = '#e09a3a'; x.strokeStyle = '#6a3e14'; x.lineWidth = 0.3; x.beginPath(); x.rect(mp[0] + 0.4 * k, mp[1] - 1.2 * k, 1.3 * k, 3 * k); x.fill(); x.stroke(); }
  if (s.flanges) { part(x, ell(X + hl * 0.36, Y + hh * 0.36, 1.6 * k, 2.6 * k, 0.3), K.B, { lw: 0.4 }); part(x, ell(X + hl * 0.62, Y + hh * 0.42, 1.1 * k, 1.5 * k), K.B, { lw: 0.4 }); }
  if (s.beard) { const b = (s.beard as number) * (0.5 + 0.5 * ad); part(x, tubeLoop([[X + hl * 0.2, Y + hh * 0.46], [X + hl * 0.74, Y + hh * 0.42], [X + hl * 0.62, Y + hh * 0.5 + b * 0.6], [X + hl * 0.44, Y + hh * 0.5 + b], [X + hl * 0.3, Y + hh * 0.5 + b * 0.5]]), K.AD, { lw: 0.45, fn: x => hair(x, { ...K, B: K.AD }, X, Y, X + hl, Y + hh + b, 3, 1.6, 5, 0.1) }); }
  // horns on the snout / head
  const up = (px: number, py: number, lean: number, len: number, w: number, R = HORN) => horn(x, R, X + hl * px, Y + hh * py, X + hl * px + lean * len * 0.3, Y + hh * py - len * 0.55, X + hl * px + lean * len, Y + hh * py - len, w);
  if (s.horns === 'woolly') { up(0.84, -0.3, 0.55, 15 * ad * k, 4.4 * k); up(0.56, -0.3, 0.2, 6 * ad * k, 3.2 * k); }
  if (s.horns === 'unicorn') { up(0.44, -0.4, 0.3, 24 * ad * k, 5.4 * k); }
  if (s.horns === 'y') { const R = K.B; part(x, tube([[X + hl * 0.86, Y - hh * 0.2, 2.6 * k], [X + hl * 0.96, Y - hh * 0.3 - 5 * ad * k, 2.2 * k], [X + hl * 1.04, Y - hh * 0.3 - 10 * ad * k, 2.4 * k]], 0.9, 0.2), R, { lw: 0.5 }); part(x, tube([[X + hl * 0.8, Y - hh * 0.2, 2.2 * k], [X + hl * 0.82, Y - hh * 0.3 - 5 * ad * k, 1.9 * k], [X + hl * 0.8, Y - hh * 0.3 - 8.6 * ad * k, 2 * k]], 0.9, 0.2), K.D, { lw: 0.5 }); }
  if (s.horns === 'knobs') for (const [a, b, l] of [[0.14, -0.44, 4.6], [0.52, -0.38, 3.4], [0.88, -0.3, 2.6]]) part(x, tube([[X + hl * a, Y + hh * b + 0.6, 1.5 * k], [X + hl * a + 0.3, Y + hh * b - l * ad * k, 1.7 * k]], 1, 0.2), K.B, { lw: 0.5 });
  if (s.trunklet) part(x, tube([[X + hl * 0.92, Y - hh * 0.06, 2.6 * k], [X + hl * 1.06, Y + hh * 0.3, 2.2 * k], [X + hl * 1.04, Y + hh * 0.3 + 4.4 * ad * k, 1.7 * k]], 0.8, 0.3), K.B, { lw: 0.5, fn: x => { for (let i = 0; i < 5; i++) line(x, K.B[1] + '90', 0.3, X + hl * 0.9, Y + hh * 0.1 + i * 1.3, X + hl * 1.2, Y + hh * 0.12 + i * 1.3); } });
  // eye and brow
  const e = at(H.eye), er = 1.05 * K.er * k * (H.er ?? 1) * (s.eyeK ?? 1);
  if (hk === 'cat' || hk === 'lion') { stroke(x, K.B[0], 0.45, [[e[0] + er, e[1] + er * 0.6], [e[0] + er * 2.2, e[1] + er * 2.4], [e[0] + er * 2.6, e[1] + er * 4.4]], 0.5); }
  eye(x, e[0], e[1], er, (dk ?? K.B)[0], s.iris ?? '#c89040');
  stroke(x, (dk ?? K.B)[0], 0.5, [[e[0] - er * 1.5, e[1] - er * 1.1], [e[0], e[1] - er * 1.6], [e[0] + er * 1.5, e[1] - er * 0.9]], 0.7);
  if (hk === 'cat' || hk === 'lion' || hk === 'beaver') { const np = at(H.nose!); for (let i = 0; i < 3; i++) stroke(x, '#fff8e8', 0.22, [[np[0] - 2.4 * k, np[1] + 1.4 * k + i * 0.5], [np[0] - 5 * k, np[1] + 2.4 * k + i * 1.1], [np[0] - 7.6 * k, np[1] + 2.4 * k + i * 1.8]], 0.7); }
}
const ANT = ['#3e3020', '#6e5a3c', '#9a8258', '#bca478', '#d6c29a', '#ebdcbc'];
/** Megaloceros antlers: a beam rising and sweeping back into a huge palm with tines. */
function antlers(x: Ctx, b: Pt, k: number, near: boolean) {
  const R = near ? ANT : ANT.map(c => shade(c, 0.74)), o = near ? 0 : 3, [bx, by] = [b[0] + o, b[1] - (near ? 0 : 1)];
  const P: Pt[] = [[bx - 0.6, by], [bx - 1.8 * k, by - 5 * k], [bx - 5 * k, by - 9 * k], [bx - 3.4 * k, by - 14 * k], [bx - 5.4 * k, by - 18.5 * k], [bx - 7.6 * k, by - 14.6 * k], [bx - 10.4 * k, by - 19.5 * k], [bx - 12 * k, by - 15 * k], [bx - 15.6 * k, by - 18.6 * k], [bx - 16 * k, by - 13.6 * k], [bx - 20 * k, by - 15 * k], [bx - 19 * k, by - 10.6 * k], [bx - 22.6 * k, by - 9 * k], [bx - 19.4 * k, by - 6.6 * k], [bx - 14 * k, by - 5 * k], [bx - 8 * k, by - 5.6 * k], [bx - 4 * k, by - 4 * k], [bx + 1 * k, by - 1.4 * k], [bx + 1.2, by]];
  part(x, tubeLoop(P), R, { lw: 0.55, soft: 0.6, fn: x => { for (const t of [3, 7, 11]) stroke(x, R[1], 0.4, [[bx - 3 * k, by - 6 * k], [bx - (t + 2) * k, by - 9 * k], [bx - (t + 4.4) * k, by - 15 * k]], 0.5); } });
  horn(x, R, bx + 0.4, by - 1.2 * k, bx + 3 * k, by - 3.4 * k, bx + 6.6 * k, by - 2.4 * k, 1.5 * k);
}

// ---------------------------------------------------------------- four-legged mammals
export function beast(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), ad = [0.45, 0.75, 1][st], yk = [0.86, 0.94, 1][st];
  const L = s.L ?? 30, hipH = (s.hipH ?? 30) * yk, shH = (s.shH ?? 31) * yk, depth = s.depth ?? 15, bellyD = s.belly ?? depth * 0.82, lw = s.legW ?? 3.2, lk = s.legs ?? 'digi';
  const hipX = 44 - L / 2, shX = hipX + L, th = G - hipH, ts = G - shH, woolly = s.fur === 'woolly', furLen = woolly ? 5 : 1.8;
  const hump = (s.hump ?? 0) * (0.6 + 0.4 * ad), sag = s.sag ?? 0.6;
  // neck / head position
  const nl = s.neck ?? 8, na = s.neckA ?? 0.5, nw = s.neckW ?? depth * 0.34;
  const nbx = shX + depth * 0.2, nby = ts + depth * 0.34, nx = nbx + Math.cos(na) * nl, ny = nby - Math.sin(na) * nl;
  const far = K.D, near = K.B;
  /** dissolve the top of a near leg into the body so shoulders and haunches read as soft bulges, not pasted-on shapes */
  const melt = (cx: number, cy: number, r: number) => clipTo(x, torso, () => { const g = x.createRadialGradient(cx, cy, r * 0.25, cx, cy, r); g.addColorStop(0, K.B[3] + 'f0'); g.addColorStop(0.6, K.B[3] + 'c0'); g.addColorStop(1, K.B[3] + '00'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); if (s.fur !== 'none') { x.save(); x.beginPath(); x.arc(cx, cy, r * 0.8, 0, 7); x.clip(); hair(x, K, cx - r, cy - r, cx + r, cy + r, furLen, woolly ? 1.2 : 0.7, 29); x.restore(); } });
  const legH = (px: number, R: string[], dy = 0) => { // hind
    const top = th + depth * 0.45, w = lw;
    if (lk === 'pillar') { part(x, tube([[px + 1, top, w * 1.75], [px + 1.6, G - hipH * 0.42, w * 1.18], [px + 0.6, G - 6 + dy, w * 1.02], [px + 0.4, 57.4 + dy, w * 1.12]], 0.35), R); toes(x, '#d8cdb4', px - w * 0.4, 58.4 + dy, 3, w * 0.62); }
    else if (lk === 'planti') { part(x, tube([[px + 1, top, w * 1.9], [px + 3.2, G - hipH * 0.4, w * 1.3], [px - 0.6, G - hipH * 0.15, w * 0.95], [px, 57 + dy, w * 0.95]], 0.35), R); part(x, ell(px + w * 0.9, 58.3 + dy, w * 1.75, 1.75), R); clawRow(x, px + w * 1.7, 58.6 + dy, 3, (s.claws ?? 1) * 1.5, CLAW, 0.9); }
    else { const hoof = lk === 'hoof', kn: Pt = [px + 3.4, G - hipH * 0.5], hk: Pt = [px - 2, G - hipH * 0.27];
      part(x, tube([[px + 1.4, top, w * 1.95], [kn[0], kn[1], w * (hoof ? 1.05 : 1.2)], [hk[0], hk[1], w * (hoof ? 0.5 : 0.68)], [px - 0.6, 56.6 + dy, w * (hoof ? 0.42 : 0.62)]], 0.35), R);
      if (hoof) part(x, poly([[px - 0.6 - w * 0.55, 56.2 + dy], [px - 0.6 + w * 0.7, 56.2 + dy], [px + w * 1.1, 59.2 + dy], [px - 0.6 - w * 0.6, 59.2 + dy]]), CLAW, { lw: 0.4 });
      else { part(x, ell(px + 1.2, 58.2 + dy, w * 1.15, 1.7), R); if (s.claws) clawRow(x, px + w * 0.9, 58.7 + dy, 3, s.claws * 1.3, CLAW, 0.8); else { x.globalAlpha = 0.5; for (let i = 0; i < 2; i++) line(x, R[0], 0.3, px + 1.2 + i * 1.1, 57.6 + dy, px + 1.5 + i * 1.1, 59.4 + dy); x.globalAlpha = 1; } } }
    if (R === near) melt(px + 1.5, top - w * 0.4, w * 3.1);
  };
  const legF = (px: number, R: string[], dy = 0) => { // fore
    const top = ts + depth * 0.5, w = lw * (s.foreK ?? 1);
    if (lk === 'pillar') { part(x, tube([[px, top, w * 1.6], [px - 0.4, G - shH * 0.42, w * 1.12], [px + 0.2, G - 6 + dy, w * 1.0], [px + 0.2, 57.4 + dy, w * 1.12]], 0.35), R); toes(x, '#d8cdb4', px - w * 0.3, 58.4 + dy, 3, w * 0.62); }
    else if (lk === 'planti') { part(x, tube([[px, top, w * 1.75], [px - 1.4, G - shH * 0.42, w * 1.2], [px + 0.4, G - shH * 0.16, w * 0.98], [px + 0.4, 57 + dy, w * 0.98]], 0.35), R); part(x, ell(px + w * 0.8, 58.3 + dy, w * 1.6, 1.75), R); clawRow(x, px + w * 1.5, 58.6 + dy, 3, (s.claws ?? 1) * (s.foreClaws ?? 1) * 1.6, CLAW, 0.95); }
    else { const hoof = lk === 'hoof';
      part(x, tube([[px, top, w * 1.8], [px - 1.6, G - shH * 0.5, w * (hoof ? 0.95 : 1.12)], [px + 0.4, G - shH * 0.25, w * (hoof ? 0.5 : 0.72)], [px + 0.2, 56.6 + dy, w * (hoof ? 0.42 : 0.66)]], 0.35), R);
      if (hoof) part(x, poly([[px + 0.2 - w * 0.55, 56.2 + dy], [px + 0.2 + w * 0.7, 56.2 + dy], [px + 0.8 + w * 1.1, 59.2 + dy], [px + 0.2 - w * 0.6, 59.2 + dy]]), CLAW, { lw: 0.4 });
      else { part(x, ell(px + 1.8, 58.2 + dy, w * 1.2, 1.7), R); if (s.claws) clawRow(x, px + w * 1.3, 58.7 + dy, 3, s.claws * 1.3, CLAW, 0.8); else { x.globalAlpha = 0.5; for (let i = 0; i < 2; i++) line(x, R[0], 0.3, px + 1.8 + i * 1.1, 57.6 + dy, px + 2.1 + i * 1.1, 59.4 + dy); x.globalAlpha = 1; } } }
    if (R === near) melt(px, top - w * 0.4, w * 2.8);
  };
  legH(hipX + 5.5, far, -0.8); legF(shX - 6, far, -0.8);
  // tail
  const tk = s.tail ?? 'long', tx = hipX - depth * 0.42, ty = th + depth * 0.22, tl = (s.tailL ?? 1) * (0.8 + 0.2 * ad);
  if (tk === 'long') part(x, tube([[tx + 2, ty, 2.2], [tx - 6 * tl, ty + 5 * tl, 1.6], [tx - 10 * tl, ty + 14 * tl, 1.3], [tx - 16 * tl, ty + 17 * tl, 1]], 0.9), K.B, { fn: x => hair(x, K, tx - 20, ty - 4, tx + 4, ty + 24, 1.6, 1, 5) });
  if (tk === 'tuft') { part(x, tube([[tx + 2, ty, 1.7], [tx - 3 * tl, ty + 6 * tl, 1.1], [tx - 3.6 * tl, ty + 13 * tl, 0.8]], 0.9), K.B); part(x, tube([[tx - 3.6 * tl, ty + 12 * tl, 0.9], [tx - 4 * tl, ty + 15 * tl, 1.7], [tx - 3.6 * tl, ty + 19 * tl, 0.5]], 0.9), K.AD, { lw: 0.4 }); }
  if (tk === 'short') part(x, tube([[tx + 2, ty, 2], [tx - 2.4, ty + 3.6, 1.5], [tx - 3, ty + 7 * tl, 0.9]], 0.9), K.B, { fn: x => hair(x, K, tx - 6, ty - 2, tx + 4, ty + 10, 2, 1, 5) });
  if (tk === 'bushy') part(x, tube([[tx + 2, ty, 2.4], [tx - 6, ty + 4, 3.6], [tx - 12, ty + 12, 3.8], [tx - 15, ty + 20, 2]], 1), K.B, { fn: x => { hair(x, K, tx - 20, ty - 4, tx + 4, ty + 26, 3.4, 1.6, 5); dot(x, K.A[1] + '80', tx - 14, ty + 19, 3, 4); } });
  if (tk === 'thick') part(x, tube([[tx + 4, ty + 2, depth * 0.42], [tx - 6 * tl, ty + 8, depth * 0.3], [tx - 13 * tl, 53, 3.2], [tx - 20 * tl, 57.4, 1.6]], 0.9), K.B, { fn: x => hair(x, K, tx - 26, ty - 6, tx + 8, G, furLen, 1.2, 5) });
  if (tk === 'flat') part(x, tubeLoop([[tx + 3, ty + 3], [tx - 6, ty + 5.6], [tx - 18, ty + 9], [tx - 21, ty + 12.6], [tx - 12, ty + 14], [tx, ty + 9]]), ramp('#4a3a30'), { fn: x => { x.globalAlpha = 0.5; for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { x.strokeStyle = '#201612'; x.lineWidth = 0.3; x.beginPath(); x.arc(tx - 20 + i * 2.6 + (j % 2) * 1.3, ty + 5 + j * 2.6, 1.3, 0.2, 2.9); x.stroke(); } x.globalAlpha = 1; } });
  // torso and neck as one silhouette
  const mid = (hipX + shX) / 2, rr = depth * 0.46;
  const P: Pt[] = [[hipX - rr * 0.95, th + depth * 0.36], [hipX - rr * 0.5, th + depth * 0.08], [hipX + 1, th], [mid - L * 0.12, (th + ts) / 2 + sag], ...(hump ? [[shX - L * 0.36, ts - hump * 0.55], [shX - L * 0.16, ts - hump], [shX + 1, ts - hump * 0.72]] as Pt[] : [[shX - L * 0.2, ts + sag * 0.2], [shX - 1, ts]] as Pt[]),
    [(shX + nx) / 2 - 1, (ts - hump * 0.3 + ny - nw) / 2 + (s.neckDip ?? 0)], [nx - 1.5, ny - nw], [nx + 0.5, ny + nw * 0.9], [(nbx + nx) / 2 + 1.5, (nby + depth * 0.42 + ny + nw) / 2 + (s.dewlap ?? 0)], [shX + depth * 0.28, ts + depth * 0.66], [shX - 2, ts + depth * 0.99], [mid, th + (depth + bellyD) / 2 + (s.gut ?? 0.6)], [hipX + 3, th + bellyD], [hipX - rr * 0.75, th + depth * 0.7]];
  const torso = tubeLoop(P), bb = [hipX - rr - 2, Math.min(th, ts - hump, ny - nw) - 3, Math.max(nx, shX + depth * 0.3) + 4, Math.max(th, ts) + depth + 4];
  part(x, torso, K.B, { fn: x => {
    x.globalAlpha = 0.7; { x.save(); x.translate(mid + 2, th + (depth + bellyD) / 2 + 1.2); x.scale(L * 0.72, depth * 0.3); const bg = x.createRadialGradient(0, 0, 0.2, 0, 0, 1); bg.addColorStop(0, K.BL[3]); bg.addColorStop(1, K.BL[3] + '00'); x.fillStyle = bg; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); } dot(x, K.BL[3], (shX + nx) / 2 + 2, (nby + ny) / 2 + depth * 0.36, Math.max(3, nl * 0.5), depth * 0.16, -na); x.globalAlpha = 1;
    if (s.pat === 'stripes') { x.globalAlpha = 0.5; for (let i = 0; i < 9; i++) { const px = hipX - 4 + i * (L + 8) / 8; part(x, tubeLoop([[px, th - 2], [px + 1.6, th + depth * 0.3], [px + 0.4, th + depth * 0.62], [px - 1, th + depth * 0.3]]), K.AD, { line: false, flat: true }); } x.globalAlpha = 1; }
    if (s.pat === 'spots') { const r = rng(41); for (let i = 0; i < L * 1.3; i++) { x.globalAlpha = 0.34 + r() * 0.2; const px = hipX - 6 + r() * (L + 14), py = th - 2 + r() * depth * 0.72; dot(x, K.A[1], px, py, 0.7 + r() * 0.9, 0.5 + r() * 0.6, r() * 3); } x.globalAlpha = 1; }
    if (s.pat === 'dapple') { const r = rng(43); for (let i = 0; i < L; i++) { x.globalAlpha = 0.22; dot(x, K.B[5], hipX - 4 + r() * (L + 8), th + r() * depth * 0.5, 0.9 + r(), 0.7 + r() * 0.5); } x.globalAlpha = 1; }
    if (s.cape) { x.globalAlpha = 0.85; part(x, tubeLoop([[shX - L * 0.45, ts - hump - 4], [nx + 4, ny - nw - 4], [nx + 4, ny + nw + 4], [shX - 2, ts + depth * 1.2], [shX - L * 0.4, ts + depth * 0.7]]), K.A, { line: false, flat: true }); x.globalAlpha = 1; hair(x, { ...K, B: K.A }, shX - L * 0.45, ts - hump - 4, nx + 4, ts + depth + 2, 4.6, 1.6, 12); }
    if (s.fur !== 'none') hair(x, K, bb[0], bb[1], bb[2], bb[3], furLen, woolly ? 1.7 : 1, 17);
    else { for (const t of [0.2, 0.5, 0.8]) stroke(x, K.B[1], 0.4, [[hipX + L * t - 1, th + 2], [hipX + L * t + 1, th + depth * 0.5], [hipX + L * t - 0.6, th + depth * 0.94]], 0.3); pattern(x, K, 'none', bb[0], bb[1], bb[2], bb[3], 9); }
    x.globalAlpha = 0.3; stroke(x, K.B[0], 0.7, [[shX - 5, ts + depth * 0.2], [shX - 7.4, ts + depth * 0.5], [shX - 6, ts + depth * 0.82]]); x.globalAlpha = 1;
  } });
  if (woolly) fringe(x, K.D, hipX + 1, th + bellyD - 1.2, shX + 1, ts + depth - 1.6, s.shag ?? 4, 2);
  legH(hipX + 0.5, near); legF(shX - 1, near);
  if (s.antlers) antlers(x, [nx + HEADS.deer.hl * (s.hs ?? 1) * 0.2 * K.hk, ny - 4 * K.hk], ad * (s.antlers as number), false);
  headAt(x, nx, ny, K.hk, () => beastHead(x, K, s, nx - 2, ny, ad));
}

// ---------------------------------------------------------------- elephants and their relatives
export function elephant(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), ad = [0.3, 0.68, 1][st], yk = [0.84, 0.93, 1][st];
  const L = s.L ?? 27, hipH = (s.hipH ?? 37) * yk, shH = (s.shH ?? 42) * yk, depth = s.depth ?? 21, lw = s.legW ?? 4.3, woolly = s.fur === 'woolly', shagL = s.shag ?? 6;
  const hipX = 40 - L / 2, shX = hipX + L, th = G - hipH, ts = G - shH, far = K.D, hump = (s.hump ?? 0);
  const leg = (px: number, top: number, R: string[], dy: number, w: number, bend: number) => {
    part(x, tube([[px, top, w * 1.5], [px + bend, (top + G) / 2 + 2, w * 1.08], [px, 53 + dy, w * 0.98], [px + 0.3, 57.3 + dy, w * 1.14]], 0.3), R, { fn: x => { if (!woolly) for (let i = 0; i < 4; i++) stroke(x, R[1], 0.35, [[px - w * 1.3, 44 + i * 3.2 + dy], [px, 44.8 + i * 3.2 + dy], [px + w * 1.3, 44 + i * 3.2 + dy]], 0.4); else hair(x, K, px - w * 2, top, px + w * 2, G, 4, 1.4, px); } });
    toes(x, '#e4d9be', px - w * 0.2, 58.5 + dy, 3, w * 0.6);
    if (R === K.B) clipTo(x, torso, () => { const g = x.createRadialGradient(px, top - 1, w * 0.6, px, top - 1, w * 3); g.addColorStop(0, K.B[3] + 'f0'); g.addColorStop(0.6, K.B[3] + 'b0'); g.addColorStop(1, K.B[3] + '00'); x.fillStyle = g; x.beginPath(); x.arc(px, top - 1, w * 3, 0, 7); x.fill(); if (woolly) { x.save(); x.beginPath(); x.arc(px, top - 1, w * 2.6, 0, 7); x.clip(); hair(x, K, px - w * 3, top - w * 3, px + w * 3, top + w * 3, 6.5, 1.4, 29, -0.2); x.restore(); } });
  };
  leg(hipX + 6, th + depth * 0.5, far, -0.8, lw, 0.8); leg(shX - 5.5, ts + depth * 0.5, far, -0.8, lw * 0.95, -0.6);
  // tail
  part(x, tube([[hipX - depth * 0.36, th + depth * 0.2, 1.5], [hipX - depth * 0.46 - 1.6, th + depth * 0.5, 1], [hipX - depth * 0.46 - 1.4, th + depth * 0.8 * (s.tailL ?? 1), 0.7]], 0.9), K.B, { lw: 0.5 });
  if (!woolly) tri(x, K.B[0], hipX - depth * 0.46 - 2.4, th + depth * 0.78, hipX - depth * 0.46 - 0.4, th + depth * 0.78, hipX - depth * 0.46 - 1.2, th + depth * 0.98); else part(x, tube([[hipX - depth * 0.46 - 1.5, th + depth * 0.5, 1.2], [hipX - depth * 0.46 - 1.8, th + depth * 0.72, 1.7], [hipX - depth * 0.46 - 1.4, th + depth * 0.95, 0.5]], 0.9), K.D, { lw: 0.4 });
  // head geometry (skull centre)
  const hs = (s.hs ?? 1) * K.hk, hx = shX + depth * 0.34 + (s.headX ?? 0), hy = ts + depth * 0.2 + (s.headY ?? 0) - (K.hk - 1) * 4, dome = s.dome ?? 1;
  const mid = (hipX + shX) / 2, rr = depth * 0.47;
  const P: Pt[] = [[hipX - rr * 0.9, th + depth * 0.42], [hipX - rr * 0.6, th + depth * 0.1], [hipX + 1, th + 0.4], [mid - 1, (th + ts) / 2 + (s.sag ?? 0)], [shX - L * 0.22, ts - hump * 0.5], [shX - 1, ts - hump], [shX + depth * 0.16, ts - hump * 0.4 + 1.5], [hx - 1, hy - 5 * hs], [hx + 1, hy + 7 * hs], [shX + depth * 0.14, ts + depth * 0.8], [shX - 3, ts + depth * 0.98], [mid, th + depth * 0.97 + 1], [hipX + 3, th + depth * 0.93], [hipX - rr * 0.75, th + depth * 0.76]];
  const bb = [hipX - rr - 2, ts - hump - 4, hx + 6, G], torso = tubeLoop(P);
  part(x, torso, K.B, { fn: x => {
    x.globalAlpha = 0.5; dot(x, K.BL[3], mid + 2, th + depth * 0.95, L * 0.62, depth * 0.16); x.globalAlpha = 1;
    if (woolly) hair(x, K, bb[0], bb[1], bb[2], bb[3], 6.5, 2, 17, -0.2);
    else { const r = rng(3); for (let i = 0; i < 26; i++) { const px = hipX - 6 + r() * (L + 12), py = th + 1 + r() * depth * 0.9; stroke(x, K.B[1], 0.3, [[px, py], [px + 1.4 + r() * 2, py + 1.6 + r() * 2.2], [px + 1 + r() * 2, py + 4 + r() * 3]], 0.28); } pattern(x, K, 'none', bb[0], bb[1], bb[2], bb[3], 9); }
    x.globalAlpha = 0.28; stroke(x, K.B[0], 0.8, [[shX - 5, ts + depth * 0.16], [shX - 8, ts + depth * 0.5], [shX - 6.4, ts + depth * 0.86]]); stroke(x, K.B[0], 0.8, [[hipX + 6, th + depth * 0.2], [hipX + 9.6, th + depth * 0.52], [hipX + 8, th + depth * 0.86]]); x.globalAlpha = 1;
  } });
  if (woolly) { fringe(x, K.D, hipX, th + depth * 0.9, shX + 2, ts + depth * 0.93, shagL, 2, 1.6); if (shagL > 5) clipTo(x, torso, () => { x.globalAlpha = 0.55; fringe(x, K.B, hipX - 4, th + depth * 0.42, shX + 4, ts + depth * 0.4, shagL * 0.8, 5, 1.9); fringe(x, K.B, hipX - 2, th + depth * 0.66, shX + 6, ts + depth * 0.66, shagL * 0.8, 7, 1.9); x.globalAlpha = 1; }); }
  leg(hipX + 0.5, th + depth * 0.5, K.B, 0, lw * 1.04, 0.9); leg(shX - 0.5, ts + depth * 0.5, K.B, 0, lw, -0.7);
  // far tusk
  const tk = s.tusk ?? 'mammoth', tL = (s.tuskL ?? 1) * ad, tb: Pt = [hx + 9 * hs, hy + 5.4 * hs];
  const tusk = (R: string[], ox: number, oy: number) => {
    const T: Record<string, TubePt[]> = {
      mammoth: [[0, 0, 1.75], [3.4 * tL, 9 * tL, 1.7], [11 * tL, 15 * tL, 1.5], [19 * tL, 13 * tL, 1.2], [22.5 * tL, 6.5 * tL, 0.8], [20 * tL, 1.5 * tL, 0.3]],
      mastodon: [[0, 0, 1.7], [5 * tL, 5.4 * tL, 1.6], [13 * tL, 8 * tL, 1.35], [21 * tL, 7.4 * tL, 0.95], [27 * tL, 4.4 * tL, 0.3]],
      straight: [[0, 0, 1.7], [4 * tL, 8 * tL, 1.6], [10 * tL, 15 * tL, 1.4], [17 * tL, 20.5 * tL, 1.0], [24 * tL, 23.5 * tL, 0.3]],
      short: [[0, 0, 1.3], [2.6 * tL, 3 * tL, 1.1], [5 * tL, 6.6 * tL, 0.3]],
    };
    if (!T[tk]) return; const pts = T[tk].map(p => [tb[0] + ox + p[0] * hs, tb[1] + oy + p[1] * hs, Math.max(0.25, p[2] * hs * (0.55 + 0.45 * ad))] as TubePt);
    part(x, tube(pts, 0.6, 0.3), R, { lw: 0.5 });
  };
  tusk(IVORY.map(c => shade(c, 0.78)), 2.4 * hs, -0.8 * hs);
  headAt(x, hx, hy, 1, () => {
    const H = (px: number, py: number): Pt => [hx + px * hs, hy + py * hs];
    // skull: neck side, crown dome(s), forehead down to the trunk root, cheek and jaw
    const top = -9.6 * dome;
    const skull: Pt[] = s.twinDome ? [H(-3, 5), H(-4.6, -3), H(-2, top * 0.86), H(1.6, top), H(4.4, top * 0.9), H(6.6, top * 1.02), H(9.6, top * 0.72), H(11.6, -2), H(11.6, 3.4), H(8, 7.4), H(3, 8.6)]
      : [H(-3, 5), H(-4.6, -3), H(-1.6, top * 0.82), H(3.4, top), H(8.4, top * 0.74), H(11.4, -2.4), H(11.6, 3.4), H(8, 7.4), H(3, 8.6)];
    // trunk
    const trL = (s.trunk ?? 1) * (0.62 + 0.38 * ad), tr: TubePt[] = s.trunkPts ? (s.trunkPts as number[][]).map(p => [hx + p[0] * hs, hy + p[1] * hs * trL, p[2] * hs] as TubePt)
      : [[hx + 9.4 * hs, hy - 0.6 * hs, 3.6 * hs], [hx + 13 * hs, hy + 6 * hs * trL, 3.1 * hs], [hx + 13.6 * hs, hy + 15 * hs * trL, 2.5 * hs], [hx + 12.4 * hs, hy + 23 * hs * trL, 2.0 * hs], [hx + 14.4 * hs, hy + 28 * hs * trL, 1.6 * hs], [hx + 18 * hs, hy + 27.4 * hs * trL, 1.35 * hs]];
    if (s.shovel) { const j0 = H(4, 6.6), R = K.B; part(x, tube([[j0[0], j0[1], 2.6 * hs], [hx + 11 * hs, hy + 11 * hs, 2.4 * hs], [hx + (11 + 9 * ad) * hs, hy + (12 + 3 * ad) * hs, 2.5 * hs]], 0.3), R, { lw: 0.5 }); part(x, poly([[hx + (10.4 + 9 * ad) * hs, hy + (9.8 + 3 * ad) * hs], [hx + (15 + 9 * ad) * hs, hy + (11.6 + 3 * ad) * hs], [hx + (14.6 + 9 * ad) * hs, hy + (15.4 + 3 * ad) * hs], [hx + (10 + 9 * ad) * hs, hy + (14.4 + 3 * ad) * hs]]), IVORY, { lw: 0.45, fn: x => line(x, IVORY[1], 0.3, hx + (10.4 + 9 * ad) * hs, hy + (12 + 3 * ad) * hs, hx + (15 + 9 * ad) * hs, hy + (13.4 + 3 * ad) * hs) }); }
    part(x, tube(tr, 0.7, 0.2), K.B, { fn: x => { if (woolly) hair(x, K, hx + 4, hy - 4, hx + 24 * hs, hy + 32 * hs, 3, 1.5, 31, -0.1); for (let i = 0; i < 14; i++) { const t = i / 13, a = tr[Math.min(tr.length - 2, Math.floor(t * (tr.length - 1)))], b = tr[Math.min(tr.length - 1, Math.floor(t * (tr.length - 1)) + 1)], f = t * (tr.length - 1) % 1, px = a[0] + (b[0] - a[0]) * f, py = a[1] + (b[1] - a[1]) * f; stroke(x, K.B[1], 0.32, [[px - 4, py - 0.6], [px, py + 0.5], [px + 4, py - 0.6]], woolly ? 0.2 : 0.5); } } });
    part(x, tubeLoop(skull), K.B, { fn: x => { if (woolly) hair(x, K, hx - 6, hy - 14 * hs, hx + 14 * hs, hy + 10 * hs, 5, 2, 23, -0.1); else pattern(x, K, 'none', hx - 6, hy - 14 * hs, hx + 14 * hs, hy + 10 * hs, 4); x.globalAlpha = 0.3; stroke(x, K.B[0], 0.6, [H(5.4, -1.6), H(7.6, 2), H(7, 5.6)]); x.globalAlpha = 1; } });
    if (woolly && s.topknot !== false) fringe(x, K.D, hx - 1 * hs, hy + (top + 1.6) * hs, hx + 8 * hs, hy + (top * 0.8 + 1.6) * hs, -2.6, 4, 1.2);
    // lower lip
    if (!s.shovel) part(x, tube([[hx + 5 * hs, hy + 7 * hs, 1.6 * hs], [hx + 8.6 * hs, hy + 9.6 * hs, 1.1 * hs]], 0.9, 0.2), K.D, { lw: 0.45 });
    if (tk === 'down') { const R = IVORY; horn(x, R, hx + 6.4 * hs, hy + 8.4 * hs, hx + 8.6 * hs, hy + (8.4 + 6 * tL) * hs, hx + 5 * hs, hy + (8.4 + 12.5 * tL) * hs, 3 * hs * (0.6 + 0.4 * ad)); }
    tusk(IVORY, 0, 0);
    // ear
    const ek = (s.ear ?? 1) * hs, ex = hx - 1.2 * hs, ey = hy + 0.6 * hs;
    part(x, tubeLoop([[ex + 2.4 * ek, ey - 3.6 * ek], [ex - 1 * ek, ey - 4.6 * ek], [ex - 3.6 * ek, ey - 1.6 * ek], [ex - 3 * ek, ey + 3.4 * ek], [ex - 0.4 * ek, ey + 5.6 * ek], [ex + 1.6 * ek, ey + 2 * ek]]), K.D, { lw: 0.55, fn: x => { if (woolly) hair(x, K, ex - 5 * ek, ey - 6 * ek, ex + 3 * ek, ey + 7 * ek, 3, 1.6, 8); else for (let i = 0; i < 3; i++) stroke(x, K.D[1], 0.3, [[ex + 1 * ek, ey - 2 * ek], [ex - 1.4 * ek, ey - 1 * ek + i * 1.8 * ek], [ex - 2.4 * ek, ey + i * 2 * ek]], 0.6); } });
    const er = 0.95 * K.er * hs; eye(x, hx + 5.6 * hs, hy - 0.2 * hs, er, K.B[0], s.iris ?? '#8a5a2a');
    stroke(x, K.B[0], 0.45, [[hx + 5.6 * hs - er * 1.6, hy - 0.2 * hs - er], [hx + 5.6 * hs, hy - 0.2 * hs - er * 1.7], [hx + 5.6 * hs + er * 1.7, hy - 0.2 * hs - er * 0.8]], 0.7);
  });
}

// ---------------------------------------------------------------- kangaroos
export function kangaroo(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), ad = [0.5, 0.78, 1][st];
  const hx = 40, hy = 40; // hip
  const hind = (dx: number, R: string[]) => { part(x, tube([[hx + dx, hy, 8], [hx + dx + 9, hy + 9, 4.4], [hx + dx + 2, hy + 15, 2.3], [hx + dx + 2, 57, 2]], 0.4), R); part(x, tube([[hx + dx + 1, 57.6, 2], [hx + dx + 11, 58.2, 1.7], [hx + dx + 19, 58.6, 1.2]], 0.6), R); horn(x, CLAW, hx + dx + 18.6, 58, hx + dx + 21, 58.2, hx + dx + 23.4, 59.4, 1.8); };
  hind(-4, K.D);
  part(x, tube([[hx - 4, hy + 2, 6.4], [hx - 16, hy + 11, 4.6], [hx - 27, 55.4, 3.2], [hx - 38, 58, 1.5]], 0.9), K.B, { fn: x => hair(x, K, hx - 42, hy - 6, hx, G, 1.8, 1, 3) });
  const sx = hx + 15, sy = hy - 22, nx = sx + 5, ny = sy - 9;
  const P: Pt[] = [[hx - 9, hy + 3], [hx - 7, hy - 7], [hx + 1, hy - 13], [sx - 5, sy - 3], [nx - 3.4, ny - 1], [nx + 2.4, ny + 2.4], [sx + 5.4, sy + 5], [hx + 13, hy - 4], [hx + 9, hy + 8], [hx - 2, hy + 9]];
  x.save(); x.translate(3, -1); part(x, tube([[sx + 1, sy + 4, 2.4], [sx + 4, sy + 12, 1.7], [sx + 10, sy + 14, 1.3]], 0.7), K.D); x.restore();
  part(x, tubeLoop(P), K.B, { fn: x => { x.globalAlpha = 0.75; dot(x, K.BL[3], hx + 9, hy - 6, 5, 14, 0.5); x.globalAlpha = 1; hair(x, K, hx - 12, ny - 4, sx + 10, hy + 12, 1.8, 1, 5); } });
  hind(0, K.B);
  part(x, tube([[sx + 1, sy + 4, 2.7], [sx + 3, sy + 12.6, 1.9], [sx + 9.4, sy + 15, 1.4]], 0.7), K.B); clawRow(x, sx + 9.6, sy + 15, 2, 2.2 * (s.claws ?? 1), CLAW, 0.9);
  headAt(x, nx, ny, K.hk, () => beastHead(x, K, { ...s, head: s.head ?? 'roo' }, nx - 2, ny, ad));
}

// ---------------------------------------------------------------- glyptodonts (giant armadillo relatives)
export function glyptodont(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), ad = [0.5, 0.78, 1][st], far = K.D, SH = K.A, r = rng(9);
  const leg = (px: number, R: string[], dy: number) => { part(x, tube([[px, 44, 4.6], [px + 0.4, 51, 3.6], [px, 57.2 + dy, 3.6]], 0.3), R, { fn: x => hair(x, K, px - 5, 42, px + 5, 60, 1.6, 0.8, px) }); clawRow(x, px + 0.4, 58.4 + dy, 3, 1.5, CLAW, 1.1); };
  leg(30, far, -0.8); leg(58, far, -0.8);
  // tail
  if (s.club) { const P: TubePt[] = [[18, 40, 4.2], [7, 44, 3.2], [-6, 47.6, 2.6], [-15, 49.4, 2.4]]; part(x, tube(P, 0.3), SH, { fn: x => { for (let i = 0; i < 7; i++) line(x, K.AD[1] + 'b0', 0.4, 16 - i * 3.6, 34, 14 - i * 3.6, 54); } });
    part(x, ell(-19, 50, 6.2 * (0.6 + 0.4 * ad), 4.4 * (0.6 + 0.4 * ad), 0.15), SH); for (const [a, l] of [[-2.6, 1], [-2.0, 1.15], [-1.3, 1], [2.5, 0.9], [3.2, 1.1], [1.6, 0.8]]) { const cx = -19 + Math.cos(a) * 4.6, cy = 50 + Math.sin(a) * 3.2; horn(x, HORN, cx, cy, cx + Math.cos(a) * 2.4 * ad, cy + Math.sin(a) * 2.4 * ad, cx + Math.cos(a) * 5.6 * l * ad, cy + Math.sin(a) * 5.6 * l * ad, 2.4); } }
  else { const n = 7; for (let i = n - 1; i >= 0; i--) { const t = i / (n - 1), cx = 17 - t * 22, cy = 41 + t * 10, rad = 4.6 - t * 3; part(x, ell(cx, cy, rad * 0.9, rad, 0.5), SH, { lw: 0.5 }); if (i % 1 === 0) tri(x, K.A[4], cx - 0.8, cy - rad * 0.9, cx + 0.8, cy - rad * 0.9, cx - 0.4, cy - rad - 1.3 * ad); } }
  // belly (soft body under the shell)
  part(x, tubeLoop([[22, 44], [44, 42], [66, 44], [64, 51], [44, 53], [24, 51]]), K.B, { fn: x => hair(x, K, 20, 42, 68, 54, 1.8, 1, 4) });
  leg(36, K.B, 0); leg(63, K.B, 0);
  // head with a bony cap
  headAt(x, 70, 40, K.hk, () => { const X = 68, Y = 40;
    part(x, tubeLoop([[X, Y + 5], [X - 1, Y - 3], [X + 4, Y - 5.4], [X + 9, Y - 4.4], [X + 12.4, Y - 0.6], [X + 12.6, Y + 3.6], [X + 9, Y + 6.4], [X + 3, Y + 6.6]]), K.B, { fn: x => hair(x, K, X - 2, Y - 6, X + 14, Y + 8, 1.5, 1, 2) });
    part(x, tubeLoop([[X - 0.6, Y - 1.6], [X + 2, Y - 6], [X + 8, Y - 6], [X + 10.4, Y - 3.4], [X + 5, Y - 1.4]]), SH, { lw: 0.5, fn: x => { for (let i = 0; i < 9; i++) dot(x, K.AD[2] + 'a0', X + 1 + (i % 5) * 2.1, Y - 5 + Math.floor(i / 5) * 1.9, 0.7, 0.6); } });
    dot(x, '#1c1412', X + 12.2, Y + 0.6, 0.9, 0.8); stroke(x, K.B[0], 0.5, [[X + 12.4, Y + 3.2], [X + 9.6, Y + 4.2], [X + 6.6, Y + 3.6]]);
    part(x, ell(X + 1.6, Y + 0.4, 1.5, 2), K.D, { lw: 0.4 }); eye(x, X + 6.6, Y - 0.4, 0.95 * K.er, K.B[0], '#7a4a20'); });
  // domed shell of fused rosette plates
  const shell = tubeLoop([[15, 45.6], [15.6, 34], [24, 21.6], [40, 15.4], [56, 19], [67, 29.6], [70.4, 41.6], [66, 46.6], [42, 48.4], [20, 47.6]]);
  part(x, shell, SH, { fn: x => {
    for (let j = 0; j < 12; j++) for (let i = 0; i < 20; i++) { const px = 13 + i * 3.1 + (j % 2) * 1.55, py = 14.6 + j * 2.9; x.globalAlpha = 0.55; x.strokeStyle = K.AD[1]; x.lineWidth = 0.34; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.52; x.lineTo(px + Math.cos(a) * 1.7, py + Math.sin(a) * 1.62); } x.closePath(); x.stroke(); x.globalAlpha = 0.5; dot(x, r() < 0.5 ? K.A[4] : K.A[2], px, py, 0.72, 0.68); }
    x.globalAlpha = 1; }, soft: 1.5 });
  x.globalAlpha = 0.85; stroke(x, K.AD[0], 0.9, [[16, 45], [30, 46.8], [44, 47.6], [58, 46.8], [69.6, 42.4]]); x.globalAlpha = 1;
  for (let i = 0; i < 15; i++) dot(x, K.A[4], 17.5 + i * 3.6, 45.9 + Math.sin(i / 14 * Math.PI) * 1.7 - (i > 12 ? (i - 12) * 1.5 : 0), 1.25, 0.85);
}

// ---------------------------------------------------------------- snakes
export function snake(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), w = (s.girth ?? 6) * [0.6, 0.8, 1][st];
  // coils: far loop, near loop, then the raised neck and head
  const sc = (pts: TubePt[]) => pts.map(p => [p[0], p[1], p[2] * w / 6] as TubePt);
  const draw = (pts: TubePt[], R: string[], seed: number, capE = 1, capS = 1) => {
    const path = tube(pts, capE, capS);
    part(x, path, R, { soft: 1.3, fn: x => {
      const belly = tube(pts.map(p => [p[0] + 0.4, p[1] + p[2] * 0.86, p[2] * 0.34] as TubePt), capE, capS); x.globalAlpha = 0.85; part(x, belly, K.BL, { line: false, flat: true }); x.globalAlpha = 1;
      const rr = rng(seed);
      for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / (w * 1.15)));
        for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t, rad = a[2] + (b[2] - a[2]) * t, ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
          const mk = s.mark ?? 'blotch';
          if (mk === 'blotch') { x.globalAlpha = 0.72; part(x, ell(px - Math.sin(ang) * -rad * 0.34, py + Math.cos(ang) * -rad * 0.34, rad * 0.56, rad * 0.5, ang), K.AD, { line: false, flat: true }); x.globalAlpha = 0.6; dot(x, K.A[4], px + Math.sin(ang) * rad * 0.3, py - Math.cos(ang) * rad * 0.34, rad * 0.2, rad * 0.16, ang); }
          if (mk === 'ovals') { x.globalAlpha = 0.9; for (const o of [-0.45, 0.4]) part(x, ell(px + Math.cos(ang) * rad * o + Math.sin(ang) * rad * 0.25, py + Math.sin(ang) * rad * o - Math.cos(ang) * rad * 0.25, rad * 0.4, rad * 0.34, ang), K.AD, { line: false, flat: true }); x.globalAlpha = 0.8; dot(x, s.markC ?? '#c8a83a', px - Math.sin(ang) * rad * 0.62, py + Math.cos(ang) * rad * 0.62, rad * 0.2, rad * 0.16, ang); }
          if (mk === 'net') { x.globalAlpha = 0.9; x.strokeStyle = K.AD[1]; x.lineWidth = rad * 0.2; const c = Math.cos(ang), sn = Math.sin(ang), P = (a: number, b: number): [number, number] => [px + c * a * rad - sn * b * rad, py + sn * a * rad + c * b * rad]; x.beginPath(); for (const [a, b] of [[-0.55, 0], [0, -0.7], [0.55, 0], [0, 0.55]]) { const q = P(a, b); a === -0.55 ? x.moveTo(q[0], q[1]) : x.lineTo(q[0], q[1]); } x.closePath(); x.stroke(); x.globalAlpha = 0.85; const q = P(0, -0.1); dot(x, s.markC ?? '#e8c84a', q[0], q[1], rad * 0.24, rad * 0.2, ang); const e = P(0.55, 0.5); dot(x, '#f4ecd0', e[0], e[1], rad * 0.14); }
          if (mk === 'chevron') { x.globalAlpha = 0.85; x.strokeStyle = s.markC ?? '#e8d488'; x.lineWidth = rad * 0.3; const c = Math.cos(ang), sn = Math.sin(ang); x.beginPath(); x.moveTo(px - c * rad * 0.3 + sn * rad * 0.9, py - sn * rad * 0.3 - c * rad * 0.9); x.lineTo(px + c * rad * 0.3, py + sn * rad * 0.3); x.lineTo(px - c * rad * 0.3 - sn * rad * 0.9, py - sn * rad * 0.3 + c * rad * 0.9); x.stroke(); }
          if (mk === 'saddle') { x.globalAlpha = 0.8; part(x, ell(px, py, rad * 0.5, rad * 1.1, ang), K.AD, { line: false, flat: true }); }
          x.globalAlpha = 0.5; dot(x, K.AD[1], px + Math.cos(ang) * rad * 0.7 + (rr() - 0.5), py + Math.sin(ang) * rad * 0.7 + rad * 0.36, rad * 0.2); } }
      x.globalAlpha = 1; const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); pattern(x, K, 'scales', Math.min(...xs) - w, Math.min(...ys) - w, Math.max(...xs) + w, Math.max(...ys) + w, seed);
    } });
  };
  draw(sc([[8, 57.2, 0.7], [18, 55.6, 2.4], [30, 52, 4.6], [44, 50.6, 5.8], [58, 52, 6], [70, 51, 6]]), K.D, 3, 0.6, 1);
  draw(sc([[70, 51, 6], [79, 45, 6], [77, 36, 6], [66, 31.6, 6], [52, 33, 6.2], [40, 38, 6.4], [36, 47, 6.4], [44, 53.4, 6.4], [58, 54, 6.3], [70, 52.4, 6]]), K.B, 7, 0.5, 0.5);
  draw(sc([[66, 53, 6], [56, 48, 5.8], [52, 39, 5.4], [57, 30, 5], [66, 25, 4.6], [75, 23.4, 4.2]]), K.B, 11, 0.4, 0.5);
  const nx = 75 * 1, ny = 23.4, hs = (w / 6) * K.hk;
  if (s.hood) { const hd = (s.hood as number) * w / 6; part(x, tubeLoop([[75, 21.5], [70, 21 - 3 * hd], [62, 26 - 5.5 * hd], [56, 34 - 3.6 * hd], [53, 42], [57, 46 + 2.4 * hd], [64, 40 + 5 * hd], [71, 31 + 4.5 * hd], [76, 26]]), K.B, { fn: x => { x.globalAlpha = 0.9; part(x, tubeLoop([[73, 25], [66, 30 + 2 * hd], [59, 40 + 2.6 * hd], [57, 44 + 1.6 * hd], [63, 39 + 4.4 * hd], [70, 31 + 3.6 * hd]]), K.BL, { line: false, flat: true }); x.globalAlpha = 0.8; for (let i = 0; i < 4; i++) stroke(x, K.AD[1], 0.5 * hd, [[70 - i * 3.6, 27 + i * 3.4 - 3.4 * hd], [68 - i * 3.6, 30 + i * 3.6], [70.5 - i * 3.6, 31 + i * 3.8 + 3 * hd]], 0.5); x.globalAlpha = 1; pattern(x, K, 'scales', 50, 14, 80, 52, 4); } }); }
  headAt(x, nx, ny, 1, () => { const H = (a: number, b: number): Pt => [nx + a * hs, ny + b * hs];
    part(x, tubeLoop([H(-4, 4), H(-4.6, -3.4), H(1, -5), H(8, -4), H(13.4, -1), H(14, 2), H(10, 4.6), H(2, 5.4)]), K.B, { fn: x => { x.globalAlpha = 0.85; dot(x, K.BL[3], nx + 6 * hs, ny + 4.6 * hs, 9 * hs, 1.7 * hs); x.globalAlpha = 0.7; part(x, tubeLoop([H(-3, -3), H(3, -4.6), H(9, -3.4), H(4, -1.4)]), K.AD, { line: false, flat: true }); x.globalAlpha = 1; pattern(x, K, 'scales', nx - 6 * hs, ny - 6 * hs, nx + 15 * hs, ny + 6 * hs, 2); } });
    stroke(x, K.B[0], 0.55, [H(13.8, 1.6), H(9, 2.6), H(3, 2.2), H(-1, 3)]); dot(x, K.B[0], nx + 12.6 * hs, ny - 0.8 * hs, 0.5 * hs, 0.36 * hs);
    stroke(x, '#b02a3a', 0.5, [H(14, 1.6), H(17, 2.4), H(19.4, 1.2)]); stroke(x, '#b02a3a', 0.4, [H(17, 2.4), H(19.6, 3.6)]);
    eye(x, nx + 6.4 * hs, ny - 1.4 * hs, 1.2 * K.er * hs, K.B[0], s.iris ?? '#d8b040'); });
}

// ---------------------------------------------------------------- crocodilians
export function croc(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), ad = [0.55, 0.8, 1][st], bulk = s.bulk ?? 1, by = 48.5 - 2 * (bulk - 1), far = K.D;
  const hipX = 34, shX = 58, sn = (s.snout ?? 1) * (0.72 + 0.28 * ad), sw = s.snoutW ?? 1;
  const leg = (px: number, R: string[], front: boolean, dy: number) => { const kx = px + (front ? 3.6 : -3.4), ky = by + 5.4;
    part(x, tube([[px, by + 2, 4.2 * bulk], [kx, ky, 2.9 * bulk], [px + (front ? 2.4 : 0.6), 57.2 + dy, 2.2 * bulk]], 0.4), R, { fn: x => pattern(x, K, 'scales', px - 8, by - 2, px + 8, G, 4) });
    part(x, tube([[px + (front ? 1.4 : -0.4), 58 + dy, 1.7], [px + (front ? 6.4 : 4.6), 58.7 + dy, 1.2]], 0.6), R); clawRow(x, px + (front ? 6 : 4.2), 58.9 + dy, 3, 1.3, CLAW, 0.8); };
  leg(hipX + 4, far, false, -0.7); leg(shX + 3, far, true, -0.7);
  // tail with a double crest of scutes
  const te = -8, tail: TubePt[] = [[hipX + 2, by, 7 * bulk], [hipX - 12, by + 1.6, 5.4 * bulk], [hipX - 24, by + 3.8, 3.6], [hipX - 34, by + 5.6, 2.2], [te, by + 7, 0.9]];
  part(x, tube(tail, 0.8), K.B, { fn: x => { x.globalAlpha = 0.8; part(x, tube(tail.map(p => [p[0], p[1] + p[2] * 0.8, p[2] * 0.3] as TubePt)), K.BL, { line: false, flat: true }); x.globalAlpha = 0.45; for (let i = 0; i < 8; i++) part(x, tubeLoop([[te + 4 + i * 5, by - 8], [te + 6.4 + i * 5, by - 8], [te + 5.6 + i * 5, by + 6], [te + 3.6 + i * 5, by + 6]]), K.AD, { line: false, flat: true }); x.globalAlpha = 1; pattern(x, K, 'scales', te, by - 8, hipX + 4, G, 5); } });
  for (let i = 0; i < 11; i++) { const t = i / 10, px = te + 5 + t * (hipX - te - 6), rad = 0.9 + t * (7 * bulk - 0.9) * (0.5 + 0.5 * t), py = by + 7 - t * 7 - rad * 0.92; part(x, poly([[px - 1.5, py + 0.7], [px + 1.5, py + 0.7], [px + 0.2, py - (1.6 + 1.4 * (1 - Math.abs(t - 0.5))) * (0.7 + 0.3 * ad)]]), K.AD, { lw: 0.4 }); }
  // body
  const bodyPts: TubePt[] = [[hipX - 2, by, 7.2 * bulk], [(hipX + shX) / 2, by - 0.6, 8.6 * bulk], [shX + 2, by, 7.2 * bulk], [shX + 10, by - 0.6, 5.6 * bulk]];
  part(x, tube(bodyPts), K.B, { fn: x => {
    x.globalAlpha = 0.85; part(x, tube(bodyPts.map(p => [p[0], p[1] + p[2] * 0.8, p[2] * 0.32] as TubePt)), K.BL, { line: false, flat: true }); x.globalAlpha = 0.4;
    for (let i = 0; i < 6; i++) part(x, tubeLoop([[hipX - 8 + i * 7.6, by - 10], [hipX - 4.6 + i * 7.6, by - 10], [hipX - 5.6 + i * 7.6, by + 3], [hipX - 8.6 + i * 7.6, by + 3]]), K.AD, { line: false, flat: true }); x.globalAlpha = 1;
    pattern(x, K, 'scales', hipX - 12, by - 12, shX + 18, G, 3);
    for (let r0 = 0; r0 < 3; r0++) for (let i = 0; i < 13; i++) { const px = hipX - 8 + i * 3.5 + (r0 % 2) * 1.2, py = by - 6.6 * bulk + r0 * 2.9 + Math.abs(i - 6) * 0.22; part(x, ell(px, py, 1.55, 1.15), K.A, { lw: 0.35, soft: 0.5 }); x.globalAlpha = 0.6; line(x, K.A[5], 0.3, px - 0.8, py - 0.3, px + 0.6, py - 0.3); x.globalAlpha = 1; }
  } });
  leg(hipX - 1, K.B, false, 0); leg(shX - 2, K.B, true, 0);
  // head: broad U snout (alligator, Deinosuchus) or long narrow snout (Sarcosuchus)
  const nx = shX + 12, ny = by - 1.4;
  headAt(x, nx, ny, K.hk, () => { const hs = s.hs ?? 1, hl = 24 * sn * hs, X = nx - 3, Y = ny, bh = 5.2 * hs * bulk, sh = 2.5 * sw * hs; // skull height, snout half-height
    const tip = X + hl, jawOpen = (s.gape ?? 1) * 1.1;
    // lower jaw
    part(x, tubeLoop([[X - 1, Y + bh * 0.5], [X + hl * 0.28, Y + bh * 0.34 + jawOpen], [X + hl * 0.9, Y + sh * 0.5 + jawOpen * 1.5], [tip - 0.4, Y + sh * 0.9 + jawOpen * 1.6], [X + hl * 0.9, Y + sh * 1.5 + jawOpen * 1.7], [X + hl * 0.3, Y + bh * 0.9 + jawOpen], [X, Y + bh * 1.0]]), K.BL, { fn: x => pattern(x, { ...K, B: K.BL }, 'scales', X, Y, tip, Y + 12, 6) });
    teeth(x, '#fbf5e4', X + hl * 0.3, Y + bh * 0.3 + jawOpen * 1.05, tip - 0.6, Y + sh * 0.56 + jawOpen * 1.55, Math.round(8 * sn + 3), 1.35 * hs * (s.toothK ?? 1), -1);
    // skull and snout
    const up: Pt[] = [[X - 1.6, Y + bh * 0.42], [X - 2, Y - bh * 0.62], [X + hl * 0.1, Y - bh * 0.92], [X + hl * 0.2, Y - bh * 0.82], [X + hl * 0.32, Y - sh * 0.9], [X + hl * 0.78, Y - sh * 0.82], [X + hl * 0.92, Y - sh * (s.bulb ? 1.45 : 1.05)], [tip + 0.4, Y - sh * (s.bulb ? 0.9 : 0.5)], [tip + 0.2, Y + sh * 0.5], [X + hl * 0.86, Y + sh * 0.62], [X + hl * 0.3, Y + bh * 0.42]];
    part(x, tubeLoop(up), K.B, { fn: x => { pattern(x, K, 'scales', X - 3, Y - 8, tip + 2, Y + 6, 8); x.globalAlpha = 0.4; for (let i = 0; i < 5; i++) dot(x, K.AD[1], X + hl * (0.36 + i * 0.12), Y - sh * 0.2, 1.1, 0.7); x.globalAlpha = 1; } });
    teeth(x, '#fbf5e4', X + hl * 0.3, Y + bh * 0.4, tip - 0.4, Y + sh * 0.52, Math.round(9 * sn + 3), 1.5 * hs * (s.toothK ?? 1), 1);
    dot(x, K.B[0], tip - 1, Y - sh * (s.bulb ? 1.1 : 0.7), 0.7, 0.45);
    part(x, ell(X + hl * 0.13, Y - bh * 0.84, 2.1 * hs, 1.5 * hs), K.B, { lw: 0.45 });
    eye(x, X + hl * 0.14, Y - bh * 0.84, 1.0 * K.er * hs, K.B[0], s.iris ?? '#c8c040'); x.fillStyle = '#120a06'; x.fillRect(X + hl * 0.14 - 0.14, Y - bh * 0.84 - 0.9 * hs, 0.34, 1.8 * hs);
  });
}

export const PLANS: Record<string, (x: Ctx, st: number, s: Spec) => void> = { beast, elephant, kangaroo, glyptodont, snake, croc };
