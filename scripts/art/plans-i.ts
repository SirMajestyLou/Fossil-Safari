// Body plans, part I: organisms drawn one by one from the real animal, where a shared body plan read as generic.
// Each painter draws the adult in full; fishes use the same drawing for the young (the frame scales them), plants and fungi
// keep their earlier sprout and bud stages. All face right; the ground is y = 60, swimmers are centred near y = 36.
import type { Ctx } from './lib';
import { rng } from './lib';
import { tube, poly, ell, tubeLoop, part, stroke, eye, line, dot, tri, ramp, dark, type TubePt, type Pt, props, prop } from './geom';
import { kit, pattern, type Spec } from './plans-a';
import { plant } from './plans-c';
import { PLANS as HP } from './plans-h';
import { SHARK9 } from './plans-m';

const BONE = ['#3a3226', '#6a5e48', '#978a6c', '#b8ab8a', '#d4c9a8', '#ece4c8'];
const SOIL = ['#2a1c10', '#4a3620', '#6a5030', '#86683e', '#a08250', '#b89c68'];
props(SOIL); void prop;
props(ramp('#6a4a30'), ['#3a2a1a', '#6a5236', '#94774e', '#b89868', '#d0b488', '#e6cfa8'], ['#24321a', '#3e5a2a', '#58803a', '#70a04a', '#8ab860', '#a4cc7c']);
const BARK = ramp('#6a4a30');
const MOUTH = ['#2a0e10', '#3e1416', '#5a1e20', '#70282a', '#8a3436', '#a04446'];
const rays = (x: Ctx, c: string, from: Pt, P: Pt[], w = 0.4) => { for (const p of P) line(x, c, w, from[0], from[1], p[0], p[1]); };
const fan = (x: Ctx, R: string[], P: Pt[], lw = 0.5) => part(x, tubeLoop(P), R, { lw, soft: 0.8, fn: x => rays(x, R[1], P[0], P.slice(1, -1).flatMap((p, i, a) => (i < a.length - 1 ? [p, [(p[0] + a[i + 1][0]) / 2, (p[1] + a[i + 1][1]) / 2] as Pt] : [p]))) });

/** Dunkleosteus: bone-plated head and chest, self-sharpening jaw blades, a deep shark-like body behind the armour. */
function dunk(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), A = K.A;
  fan(x, K.D, [[19, 36], [13, 26], [5, 15], [8, 27], [12, 36], [8, 45], [4, 51], [14, 44]]);                       // tail: tall upper lobe
  fan(x, K.D, [[35, 26], [38, 18], [43, 15.6], [46, 20], [48, 25]]);                                                // dorsal fin
  fan(x, K.D, [[26, 40], [22, 46], [29, 43]]); fan(x, K.D, [[38, 45], [33, 52], [42, 48]]);                         // anal and pelvic fins
  const spine: TubePt[] = [[14, 36, 2.2], [24, 36, 5.4], [38, 35.4, 10.4], [52, 35, 13.2], [64, 35.4, 13.6]];
  part(x, tube(spine, 0.6, 0.6), K.B, { soft: 1.3, fn: x => { x.globalAlpha = 0.9; part(x, tube(spine.map(p => [p[0], p[1] + p[2] * 0.66, p[2] * 0.46] as TubePt), 0.6, 0.6), K.BL, { line: false, flat: true }); x.globalAlpha = 1; pattern(x, K, 'none', 10, 20, 70, 52, 4); } });
  // the mouth, open: dark inside, then the lower jaw
  part(x, poly([[64, 36], [85, 35], [84, 44], [64, 44]]), MOUTH, { line: false, flat: true });
  part(x, tubeLoop([[63, 42], [72, 41.2], [80, 41.6], [84, 42.6], [82, 46.6], [74, 49.6], [65, 49.4]]), A, { lw: 0.55 });
  // trunk shield, then the head shield over it
  part(x, tubeLoop([[49, 22.6], [57, 21], [63, 21.6], [65, 35], [63, 49.4], [56, 49.6], [49, 48], [47, 35]]), A, { fn: x => { pattern(x, { ...K, B: A }, 'mottle', 46, 20, 66, 50, 7); line(x, A[0], 0.6, 49, 30, 64, 29); line(x, A[0], 0.6, 48, 41, 64, 42); const r = rng(11); for (let i = 0; i < 22; i++) dot(x, A[1], 49 + r() * 14, 23 + r() * 25, 0.4); } });
  part(x, tubeLoop([[62, 21.6], [70, 22.6], [78, 26.4], [83.6, 31.4], [85.4, 35.4], [84, 38], [78, 38.2], [70, 39], [63, 40.4], [61, 31]]), A, { fn: x => { pattern(x, { ...K, B: A }, 'mottle', 60, 20, 86, 41, 9); stroke(x, A[0], 0.6, [[66, 22.6], [68, 31], [66, 40]]); stroke(x, A[0], 0.55, [[68, 30], [76, 31.6], [85, 34]]); stroke(x, A[0], 0.5, [[72, 23.4], [74, 31]]); const r = rng(5); for (let i = 0; i < 20; i++) dot(x, A[1], 63 + r() * 20, 24 + r() * 14, 0.4); } });
  line(x, A[0], 1, 62.4, 22, 64, 40.6);                                                                              // the hinge between head and chest
  // bone blades: two fangs above, one long blade below
  part(x, poly([[80.6, 37.6], [85.4, 36.4], [84.6, 42.6]]), BONE, { lw: 0.4 }); part(x, poly([[74, 38.4], [79.6, 37.8], [77.6, 41.2]]), BONE, { lw: 0.4 });
  part(x, poly([[77.4, 42.4], [83.6, 42.6], [81, 38.6]]), BONE, { lw: 0.4 }); part(x, poly([[69, 42], [75.6, 42.2], [72, 39.8]]), BONE, { lw: 0.4 });
  dot(x, BONE[3], 76, 29.6, 3.3, 3.3); eye(x, 76, 29.6, 2.3 * K.er, A[0], '#d8b040');                               // eye inside its ring of bone
  fan(x, K.B, [[58, 46], [52, 55], [45, 59], [50, 50], [54, 46]]);                                                   // pectoral fin
}

/** Coelacanth: thick body, limb-like lobed fins, a three-part tail, pale flecks on dark blue scales. */
function coel(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), FIN = K.A;
  const lobe = (px: number, py: number, a: number, len: number, R = K.B) => { const c = Math.cos(a), sn = Math.sin(a), ex = px + c * len * 0.5, ey = py + sn * len * 0.5, f = len * 0.72, d = (t: number): Pt => [ex + Math.cos(a + t) * f, ey + Math.sin(a + t) * f];
    fan(x, FIN, [[ex, ey], [ex - sn * 2.2 + c, ey + c * 2.2 + sn], d(-0.75), d(-0.3), [ex + c * f * 1.14, ey + sn * f * 1.14], d(0.3), d(0.75), [ex + sn * 2.2 + c, ey - c * 2.2 + sn]], 0.45);
    part(x, tube([[px, py, 2.9], [ex, ey, 2.5]], 0.8, 0.4), R, { lw: 0.45, fn: x => pattern(x, K, 'scales', px - 8, py - 8, px + 8, py + 8, 2) }); };
  fan(x, FIN, [[19, 36], [16, 26], [9, 22.6], [3, 27], [2, 33.4], [-3.4, 36], [2, 38.6], [3, 45], [9, 49.4], [16, 46]]);   // broad tail with its small middle lobe
  lobe(30, 26.6, -2.15, 10, K.D); lobe(27, 45.6, 2.25, 9, K.D); lobe(42, 47.4, 2.0, 11, K.D);                              // second dorsal, anal, pelvic
  fan(x, FIN, [[50, 24.6], [43, 23.6], [44, 14], [48, 11.6], [53, 13], [56.6, 17], [57.6, 24]]);                           // first dorsal: a stiff sail
  const spine: TubePt[] = [[15, 36, 6.2], [28, 36, 10.2], [44, 35.4, 12.6], [58, 35.4, 12.8], [70, 36, 10.6], [79, 37, 7]];
  part(x, tube(spine, 1.05, 0.5), K.B, { soft: 1.3, fn: x => { x.globalAlpha = 0.55; part(x, tube(spine.map(p => [p[0], p[1] + p[2] * 0.7, p[2] * 0.4] as TubePt), 1, 0.5), K.BL, { line: false, flat: true }); x.globalAlpha = 1;
    pattern(x, K, 'scales', 6, 20, 88, 52, 3); const r = rng(23); for (let i = 0; i < 30; i++) { x.globalAlpha = 0.85; dot(x, '#eef2f6', 12 + r() * 62, 25 + r() * 22, 0.6 + r() * 1.1, 0.5 + r() * 0.8, r() * 3); } x.globalAlpha = 1; } });
  stroke(x, K.B[0], 0.7, [[67, 26.6], [64.6, 34], [67, 44.6]]); stroke(x, K.B[0], 0.5, [[70.6, 28], [69, 35], [71, 43.6]]);   // gill cover
  stroke(x, K.B[0], 0.8, [[85.4, 39.6], [79, 41.6], [73, 41]]); stroke(x, K.B[1], 0.5, [[84, 42.6], [78, 45], [72, 44.6]]);   // wide mouth, throat plates
  eye(x, 76.6, 33.4, 2.5 * K.er, K.B[0], '#cfe4ee');
  lobe(61, 43.6, 2.3, 13);                                                                                                     // pectoral, nearest the eye
}

/** Electric eel: a long knifefish in an S-curve, flat head, orange throat, one rippling fin along the whole underside. */
function eel(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s);
  const spine: TubePt[] = [[8, 28, 0.9], [15, 33.6, 2.3], [25, 42.6, 3.7], [38, 46.4, 4.7], [51, 41.4, 5.3], [60, 32.6, 5.5], [70, 27.4, 5.5], [80, 28.6, 5.1], [87, 33, 4.2]];
  part(x, tube(spine.slice(0, 8).map(p => [p[0] - 0.6, p[1] + p[2] * 0.95 + 1.1, p[2] * 0.5 + 0.9] as TubePt), 0.4, 0.4), K.AD, { lw: 0.45, fn: x => { for (let i = 0; i < 40; i++) line(x, K.AD[0], 0.3, 8 + i * 2, 24, 7 + i * 2, 56); } });
  part(x, tube(spine, 1.15, 0.4), K.B, { soft: 1.2, fn: x => {
    part(x, tube(spine.slice(3).map(p => [p[0] + 0.4, p[1] + p[2] * 0.8, p[2] * 0.62] as TubePt), 1.1, 0.1), K.BL, { line: false, flat: true });   // orange throat and belly
    pattern(x, K, 'none', 4, 20, 92, 54, 6);
    for (let i = 0; i < spine.length - 1; i++) for (const t of [0.15, 0.5, 0.85]) { const a = spine[i], b = spine[i + 1]; dot(x, K.B[5], a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.6, 0.34); }   // the line of sense pores
  } });
  stroke(x, K.B[0], 0.75, [[91.6, 33.8], [87, 36], [81.6, 34.6]]);                       // wide flat mouth
  stroke(x, K.B[0], 0.5, [[77.6, 25.6], [76.4, 29.4], [78, 33.4]]);                      // small gill slit
  part(x, tubeLoop([[77, 32], [73.6, 36.6], [77, 37.4], [79.6, 33.6]]), K.AD, { lw: 0.35 });   // little pectoral fin
  eye(x, 86.4, 30.6, 1.05 * K.er, K.B[0], '#c8c0a0');
}

/** Red-bellied piranha: deep disc of a body, bulldog face, jutting lower jaw lined with triangular teeth, red throat and fins. */
function piranha(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), RED = ramp(s.belly ?? '#d8402a'), RF = dark(RED, 0.86), DK = K.AD;
  fan(x, DK, [[23, 36], [16, 28], [8, 22], [6.6, 25], [11, 36], [6.6, 47], [8, 50], [16, 44]]);                  // tail, dark edged
  fan(x, DK, [[48, 22], [37, 22.6], [40, 14.6], [46, 11], [53, 11.6], [57, 16], [59, 21.6]]);                    // dorsal
  part(x, tubeLoop([[29, 27.6], [25.6, 23.4], [31, 25.6]]), DK, { lw: 0.4 });                                    // adipose fin
  fan(x, RF, [[38, 49], [29, 46], [25.6, 54.6], [30, 57], [38, 56], [47, 53]]);                                  // long anal fin
  fan(x, RF, [[54, 52], [50.6, 58], [55, 58.4], [58, 53]]);                                                      // pelvic
  const B: Pt[] = [[20, 36], [28, 27], [40, 21.6], [54, 21], [66, 24.4], [73.6, 29.6], [77, 35.6], [76, 42], [70, 48], [58, 52.6], [44, 52], [30, 46]];
  part(x, tubeLoop(B), K.B, { soft: 1.3, fn: x => {
    part(x, tubeLoop([[36, 51], [46, 45.6], [58, 41.6], [70, 39.6], [78, 40], [74, 49], [60, 54], [44, 54]]), RED, { line: false, flat: true });
    pattern(x, K, 'scales', 16, 18, 80, 56, 3);
    const r = rng(31); for (let i = 0; i < 46; i++) { x.globalAlpha = 0.9; dot(x, r() < 0.5 ? '#ffffff' : K.B[5], 24 + r() * 46, 23 + r() * 17, 0.34 + r() * 0.3); } x.globalAlpha = 0.55; for (let i = 0; i < 26; i++) dot(x, K.B[0], 26 + r() * 40, 24 + r() * 20, 0.5 + r() * 0.5); x.globalAlpha = 1;
    x.globalAlpha = 0.5; part(x, tubeLoop([[26, 28], [40, 21], [54, 20.4], [66, 24], [60, 26.6], [44, 26], [30, 31]]), K.D, { line: false, flat: true }); x.globalAlpha = 1; } });   // dark back
  stroke(x, K.B[0], 0.7, [[62.6, 26], [59.6, 35], [62.6, 46.6]]);                                                 // gill cover
  // jaws: the mouth open a little, lower jaw thrust forward
  part(x, poly([[67, 39.4], [78.4, 38.2], [79.4, 42.4], [67, 43]]), MOUTH, { line: false, flat: true });
  part(x, tubeLoop([[65.6, 42.6], [73, 42], [79.6, 41.4], [80.6, 44], [76, 47.6], [68, 48.4]]), RED, { lw: 0.5 });
  for (let i = 0; i < 6; i++) { const tx = 68.4 + i * 1.9; tri(x, '#fbf8ee', tx, 42.2 - i * 0.1, tx + 1.8, 42.1 - i * 0.1, tx + 0.9, 39.6 - i * 0.1); }      // lower teeth, the big ones
  for (let i = 0; i < 5; i++) { const tx = 69.6 + i * 1.8; tri(x, '#f1ecd8', tx, 39.2 - i * 0.2, tx + 1.5, 39.1 - i * 0.2, tx + 0.75, 40.8 - i * 0.2); }    // upper teeth
  stroke(x, K.B[0], 0.5, [[66.6, 39.4], [72, 38.8], [78.6, 37.8]]);
  dot(x, K.B[0], 76.6, 33.6, 0.5, 0.4);                                                                           // nostril
  eye(x, 69.4, 31, 2.7 * K.er, K.B[0], s.iris ?? '#e03a2a');
  fan(x, RF, [[63, 44.6], [56, 49.6], [58, 52.6], [62.6, 51], [66, 46.4]]);                                       // pectoral
}

/** Ghost fungus: an overlapping cluster of funnel-shaped caps on dead wood, gills running down the stems. */
function ghost(x: Ctx, st: number, s: Spec) {
  if (st < 2) return HP.extra(x, st, s);
  const K = kit(st, s), CAP = K.B, GILL = K.BL, CEN = K.A;
  part(x, tube([[22, 57.4, 4.6], [50, 57, 5.4], [78, 57.6, 4.6]], 0.7, 0.7), BARK, { fn: x => { for (let i = 0; i < 16; i++) line(x, BARK[1], 0.45, 20 + i * 4, 53, 22 + i * 4, 62); const r = rng(3); for (let i = 0; i < 12; i++) dot(x, '#5c8a4a', 22 + r() * 56, 53 + r() * 3, 1 + r(), 0.6); } });
  const cap = (cx: number, by: number, h: number, rx: number, lean: number) => { const tx = cx + lean, ty = by - h, ry = rx * 0.34, rim = ty - rx * 0.42;
    part(x, tube([[cx, by, 2.1], [cx + lean * 0.4, by - h * 0.5, 1.8], [tx, ty + 1, 2.3]], 0.3, 0.6), GILL, { lw: 0.45 });
    part(x, poly([[tx - 2.2, ty + 2.6], [tx - rx * 0.99, rim], [tx + rx * 0.99, rim], [tx + 2.2, ty + 2.6]]), GILL, { lw: 0.45, fn: x => { for (let i = -9; i <= 9; i++) line(x, GILL[1], 0.36, tx + i * 0.22, ty + 2.6, tx + i * rx * 0.108, rim); } });
    const edge: Pt[] = Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2, w = 1 + 0.07 * Math.sin(a * 5 + cx); return [tx + Math.cos(a) * rx * w, rim + Math.sin(a) * ry * w] as Pt; });
    part(x, tubeLoop(edge), CAP, { lw: 0.5, soft: 0.7, fn: x => { x.globalAlpha = 0.55; dot(x, CEN[3], tx, rim + ry * 0.12, rx * 0.5, ry * 0.52); x.globalAlpha = 0.8; dot(x, CEN[1], tx, rim + ry * 0.2, rx * 0.2, ry * 0.26); x.globalAlpha = 1; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; line(x, CAP[2], 0.3, tx + Math.cos(a) * rx * 0.5, rim + Math.sin(a) * ry * 0.5, tx + Math.cos(a) * rx * 0.94, rim + Math.sin(a) * ry * 0.94); } } }); };
  cap(34, 55, 15, 9.4, -3); cap(66, 55, 17, 10.4, 3.4); cap(50, 55, 27, 14.4, 0.6); cap(41, 56, 9, 6.6, -1.4); cap(60, 56, 8, 5.6, 1.6); cap(74, 56, 6, 4, 1.4);
}

/** Prototaxites: a stand of bare ribbed columns, the tallest life on land in its day, with the first tiny plants at its foot. */
function proto(x: Ctx, st: number, s: Spec) {
  if (st < 2) return plant(x, st, s);
  const K = kit(st, s);
  part(x, poly([[18, 61], [24, 58.2], [50, 57], [76, 58.2], [82, 61]]), SOIL, { lw: 0.5 });
  const column = (cx: number, h: number, w: number, lean: number, R: string[], seed: number) => { const top = 59 - h;
    part(x, tube([[cx, 59.4, w * 1.18], [cx + lean * 0.3, 59 - h * 0.3, w], [cx + lean * 0.7, 59 - h * 0.7, w * 0.9], [cx + lean, top, w * 0.72]], 0.95, 0.2), R, { soft: 1.2, fn: x => {
      for (let i = -3; i <= 3; i++) stroke(x, R[1], 0.5, [[cx + i * w * 0.3, 60], [cx + lean * 0.5 + i * w * 0.27, 59 - h * 0.5], [cx + lean + i * w * 0.2, top - 2]], 0.8);          // long ribs
      for (let yy = 56; yy > top; yy -= 5.2) stroke(x, R[0], 0.4, [[cx - w * 1.3, yy], [cx + lean * 0.5, yy + 1.1], [cx + w * 1.5, yy - 0.2]], 0.55);                                   // growth rings
      const r = rng(seed); for (let i = 0; i < h * 0.5; i++) { x.globalAlpha = 0.75; dot(x, r() < 0.5 ? '#8a9a66' : R[5], cx - w + r() * w * 2 + lean * 0.5, top + r() * h, 0.6 + r() * 0.9, 0.5 + r() * 0.6); } x.globalAlpha = 1; } }); };
  column(33, 30, 4.4, -1.6, K.D, 3); column(66, 38, 5, 2, K.D, 5); column(50, 54, 6.4, 0.6, K.B, 7); column(24, 12, 3, -0.6, K.B, 9); column(74, 16, 3.2, 0.8, K.B, 11);
  for (const [px, hh] of [[40, 5], [43, 3.6], [58, 4.6], [61, 6], [29, 4], [70, 4.4], [80, 3.4]] as const) { line(x, '#5a8a3e', 0.5, px, 59.4, px, 59.4 - hh); line(x, '#5a8a3e', 0.45, px, 59.4 - hh * 0.6, px + 1.4, 59 - hh); dot(x, '#c8a040', px, 59 - hh, 0.6, 0.5); dot(x, '#c8a040', px + 1.5, 58.6 - hh, 0.55, 0.45); }   // Cooksonia, a few centimetres tall
}

/** Rafflesia: the largest single flower: five thick warty lobes around a deep bowl, flat on the forest floor, no stem or leaves. */
function raff(x: Ctx, st: number, s: Spec) {
  if (st < 2) return HP.extra(x, st, s);
  const K = kit(st, s), R = K.B, RIM = K.BL, cx = 50, cy = 35, SQ = 0.9;
  part(x, poly([[20, 61], [28, 57.6], [50, 56.4], [72, 57.6], [80, 61]]), SOIL, { lw: 0.5 });
  part(x, tube([[18, 57.6, 1.7], [32, 55.6, 2], [50, 57.4, 1.8], [68, 55.6, 2], [82, 57.6, 1.6]], 0.6, 0.6), BARK, { lw: 0.4 });                                                                     // the vine it lives on
  for (const [bx, by, br] of [[24, 54, 4.4], [78, 54.6, 3.4]] as const) part(x, ell(bx, by, br, br * 0.9), ramp('#6a3a26'), { lw: 0.5, fn: x => { for (let i = -2; i <= 2; i++) stroke(x, '#3a1c12', 0.4, [[bx + i * br * 0.4, by - br], [bx + i * br * 0.55, by], [bx + i * br * 0.3, by + br]], 0.7); } });   // buds, like brown cabbages
  const lobe = (deg: number, seed: number) => { const a = deg * Math.PI / 180, lx = cx + Math.cos(a) * 19.6, ly = cy + Math.sin(a) * 19.6 * SQ, P: Pt[] = [];
    for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2, u = Math.cos(t) * 10.4, v = Math.sin(t) * 11.4 * (1 + 0.06 * Math.sin(t * 3 + seed)); P.push([lx + u * Math.cos(a) - v * Math.sin(a), ly + (u * Math.sin(a) + v * Math.cos(a)) * SQ]); }
    part(x, tubeLoop(P), R, { soft: 1.5, lw: 0.75, fn: x => { const r = rng(seed); for (let i = 0; i < 22; i++) { const px = lx - 9 + r() * 18, py = ly - 8 + r() * 16, rr = 0.9 + r() * 1.1; dot(x, R[1], px + 0.3, py + 0.4, rr + 0.3, rr * 0.8 + 0.3, r() * 3); dot(x, r() < 0.7 ? '#f8dcc0' : '#fff2e2', px, py, rr, rr * 0.8, r() * 3); } } }); };
  lobe(-90, 2); lobe(-162, 4); lobe(-18, 6); lobe(126, 8); lobe(54, 10);
  part(x, ell(cx, cy, 12.4, 12.4 * SQ), RIM, { lw: 0.9, fn: x => { const r = rng(15); for (let i = 0; i < 30; i++) dot(x, '#fff0e0', cx - 11 + r() * 22, cy - 10 + r() * 20, 0.45 + r() * 0.4); } });      // the raised collar
  part(x, ell(cx, cy + 0.4, 8.2, 8.2 * SQ), ['#120404', '#1e0808', '#2c0c0c', '#3a1010', '#4a1616', '#5a1c1c'], { lw: 0.6, flat: true });                                                             // the bowl
  part(x, ell(cx, cy + 2.6, 5, 3), ramp('#a03a20'), { lw: 0.35, flat: true }); for (let i = 0; i < 7; i++) { const px = cx - 3.6 + i * 1.2; tri(x, '#f0b080', px - 0.55, cy + 2.4, px + 0.55, cy + 2.4, px, cy - 0.8 - (i % 2)); }   // the spiked disc inside
}

const GREENR = ramp('#4c8a3a');
const ring = (x: Ctx, c: string, w: number, cx: number, cy: number, rx: number, ry: number, rot = 0, al = 1) => { x.save(); x.globalAlpha = al; x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, 7); x.stroke(); x.restore(); };
const nails = (x: Ctx, px: number, py: number, n: number, len = 1.8, sp = 1.5) => { for (let i = 0; i < n; i++) tri(x, '#1c1814', px + i * sp, py - 0.7, px + i * sp + 1, py - 0.6, px + i * sp + len, py + 0.9); };

/** Komodo dragon: long, low and heavy, neck skin hanging in folds, yellow forked tongue tasting the air. */
function komodo(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), sk = (px: number, py: number, w: number, h: number, sd: number) => { pattern(x, K, 'scales', px, py, px + w, py + h, sd); };
  part(x, tube([[38, 50, 3.4], [33, 54.4, 2.6], [35.6, 58.4, 2.2]], 0.5, 0.5), K.D, { lw: 0.5 }); part(x, ell(38, 59, 3.6, 1.4), K.D, { lw: 0.4 });
  part(x, tube([[65, 49, 3.2], [70, 54, 2.4], [67.6, 58.4, 2]], 0.5, 0.5), K.D, { lw: 0.5 }); part(x, ell(70, 59, 3.4, 1.4), K.D, { lw: 0.4 });
  const spine: TubePt[] = [[3, 57.6, 0.8], [13, 56, 2.4], [25, 52.4, 4.4], [36, 49, 6.4], [47, 47, 8.2], [58, 46.6, 7.8], [67, 45, 6.2], [74, 41.4, 4.9], [80, 38.4, 4.3]];
  part(x, tube(spine, 0.5, 0.6), K.B, { soft: 1.2, fn: x => { x.globalAlpha = 0.7; part(x, tube(spine.map(p => [p[0], p[1] + p[2] * 0.7, p[2] * 0.42] as TubePt), 0.5, 0.6), K.BL, { line: false, flat: true }); x.globalAlpha = 1; sk(0, 30, 84, 32, 3);
    for (const fx of [70, 73, 76]) stroke(x, K.B[0], 0.45, [[fx, 37.6 + (76 - fx) * 0.5], [fx - 0.8, 42 + (76 - fx) * 0.4], [fx + 0.4, 46.6 + (76 - fx) * 0.3]], 0.7);                                    // neck folds
    const r = rng(8); for (let i = 0; i < 30; i++) dot(x, K.B[1], 14 + r() * 56, 41 + r() * 8, 0.45); } });
  part(x, tubeLoop([[77.6, 35], [84, 33.2], [91, 34.2], [96.8, 36.6], [97.6, 38.8], [95, 40.2], [88, 40.8], [81, 42.4], [77, 39.4]]), K.B, { lw: 0.55, fn: x => sk(76, 32, 22, 11, 5) });
  stroke(x, K.B[0], 0.6, [[97.2, 39], [90, 39.6], [83.6, 39.4]]); dot(x, K.B[0], 95.4, 36.8, 0.5, 0.36); eye(x, 87.4, 36.2, 1.15 * K.er, K.B[0], '#7a5a2a');
  line(x, '#8a6a10', 1.1, 97.4, 39.2, 101.6, 40); line(x, '#e8c83a', 0.7, 97.4, 39.2, 101.6, 40); line(x, '#e8c83a', 0.6, 101.6, 40, 104.6, 38.6); line(x, '#e8c83a', 0.6, 101.6, 40, 104.8, 41.6);            // forked tongue
  part(x, tube([[40, 49, 4.6], [34, 53.8, 3.3], [37.6, 58.2, 2.7]], 0.5, 0.5), K.B, { lw: 0.5, fn: x => sk(30, 44, 14, 16, 7) }); part(x, ell(40.6, 59, 4.2, 1.5), K.B, { lw: 0.4 }); nails(x, 41, 59, 4);
  part(x, tube([[62, 49, 4.2], [67.8, 53.6, 3.1], [64.6, 58.2, 2.5]], 0.5, 0.5), K.B, { lw: 0.5, fn: x => sk(58, 44, 14, 16, 9) }); part(x, ell(67.4, 59, 4, 1.5), K.B, { lw: 0.4 }); nails(x, 68, 59, 4);
}

/** Galápagos giant tortoise: a high dome of ringed plates, pillar legs, and a long wrinkled neck stretched up to browse. */
function tortoise(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), SKIN = dark(K.BL, 0.72), leg = (px: number, R: string[]) => { part(x, tube([[px, 49, 5], [px + 0.6, 57.6, 4.6]], 0.5, 0.5), R, { lw: 0.5, fn: x => { const r = rng(px); for (let i = 0; i < 26; i++) dot(x, R[1], px - 5 + r() * 10, 48 + r() * 12, 0.7, 0.55); } }); for (let i = 0; i < 4; i++) dot(x, '#d8cfb4', px - 3 + i * 2.3, 59.4, 0.8, 0.9); };
  leg(37, dark(SKIN, 0.75)); leg(63, dark(SKIN, 0.75));
  part(x, tube([[25, 47, 2], [20.6, 50, 1]], 0.8, 0.4), SKIN, { lw: 0.4 });                                                                                                                         // stub tail
  part(x, tube([[65, 46, 4.4], [72, 39, 3.3], [77, 31.6, 2.9], [80, 27, 2.8]], 0.6, 0.4), SKIN, { lw: 0.5, fn: x => { for (let i = 0; i < 7; i++) stroke(x, SKIN[0], 0.4, [[66 + i * 2, 44.4 - i * 2.6], [69.6 + i * 2, 45 - i * 2.6]], 0.75); } });   // wrinkled neck
  part(x, tubeLoop([[77.6, 27.6], [82, 24], [88.4, 24.6], [91.4, 27.8], [89.6, 31], [83.6, 32.2], [78.6, 31.4]]), SKIN, { lw: 0.5 }); stroke(x, SKIN[0], 0.55, [[91, 29], [86.6, 29.8], [83, 29]]); eye(x, 86, 26.8, 0.95 * K.er, SKIN[0], '#2a2018'); dot(x, SKIN[0], 90.2, 27, 0.35);
  part(x, tubeLoop([[23, 50], [25, 39], [33, 28], [45, 22.6], [57, 24], [66.6, 32], [70.6, 42.6], [71.6, 50], [60, 52.8], [36, 52.8]]), K.B, { soft: 1.3, fn: x => {
    for (const [cx, cy, rx, ry] of [[32, 42, 5, 6.6], [42.4, 38.4, 5.4, 8.4], [53.4, 38, 5.4, 8.6], [63.4, 41.4, 4.6, 7], [38, 28.4, 5, 3.2], [48.4, 25.4, 5.4, 3], [58.6, 28, 4.8, 3.2]] as const) { ring(x, K.B[0], 0.75, cx, cy, rx, ry); ring(x, K.B[4], 0.4, cx, cy, rx * 0.66, ry * 0.66, 0, 0.8); ring(x, K.B[1], 0.35, cx, cy, rx * 0.36, ry * 0.36, 0, 0.9); dot(x, K.B[4], cx - rx * 0.1, cy - ry * 0.1, rx * 0.14, ry * 0.12); }
    line(x, K.B[0], 0.7, 23, 48, 72, 48); for (let i = 0; i < 10; i++) line(x, K.B[0], 0.5, 26 + i * 5, 48, 25.4 + i * 5, 53); } });
  leg(31, SKIN); leg(60.6, SKIN);
}

/** Ginkgo: a straight grey trunk, branches reaching up, and fan-shaped leaves turned gold. */
function ginkgo(x: Ctx, st: number, s: Spec) {
  if (st < 2) return HP.extra(x, st, s);
  const K = kit(st, s), BK = ramp('#7a6a58');
  part(x, poly([[26, 61], [34, 58.4], [50, 57.6], [66, 58.4], [74, 61]]), SOIL, { lw: 0.5 });
  const fans = (cx: number, cy: number, rx: number, ry: number, R: string[], seed: number) => { const P: Pt[] = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return [cx + Math.cos(a) * rx * (1 + 0.13 * Math.sin(a * 4 + seed)), cy + Math.sin(a) * ry * (1 + 0.13 * Math.cos(a * 3 + seed))] as Pt; });
    part(x, tubeLoop(P), R, { lw: 0.5, soft: 0.9, fn: x => { const r = rng(seed); for (let i = 0; i < rx * ry * 0.3; i++) { const px = cx - rx + r() * rx * 2, py = cy - ry + r() * ry * 2, c = r() < 0.5 ? R[1] : R[5]; x.globalAlpha = 0.85; tri(x, c, px, py + 1.5, px - 1.5, py - 0.7, px + 1.5, py - 0.7); line(x, c, 0.3, px, py + 1.5, px, py + 2.6); } x.globalAlpha = 1; } }); };
  for (const [cx, cy, rx, ry, sd] of [[36, 26, 9, 7, 1], [64, 24, 9, 7, 2], [50, 12, 9, 7, 3]] as const) fans(cx, cy, rx, ry, K.D, sd);
  part(x, tube([[50, 59, 4.2], [50, 44, 3.2], [50.4, 28, 2.4], [50.6, 12, 1.2]], 0.6, 0.3), BK, { fn: x => { for (let i = 0; i < 6; i++) stroke(x, BK[0], 0.4, [[47 + i * 1.3, 59], [47.6 + i * 1.1, 44], [48.6 + i * 0.7, 26]], 0.7); } });
  for (const [bx, by, tx, ty] of [[50, 46, 32, 36], [50, 42, 68, 32], [50, 36, 37, 24], [50, 32, 63, 20], [50, 26, 42, 13], [50, 23, 58, 11]] as const) part(x, tube([[bx, by, 1.5], [(bx + tx) / 2, (by + ty) / 2 + 1.4, 1.1], [tx, ty, 0.6]], 0.6, 0.2), BK, { lw: 0.4 });
  for (const [cx, cy, rx, ry, sd] of [[30, 36, 8.6, 6.6, 4], [70, 32, 8.6, 6.6, 5], [37, 22, 8, 6, 6], [63, 19, 8, 6, 7], [43, 11.6, 7, 5.4, 8], [57, 9.6, 7, 5.4, 9], [50, 4.6, 6, 4.6, 10], [50, 22, 6, 5, 11]] as const) fans(cx, cy, rx, ry, K.B, sd);
  const r = rng(40); for (let i = 0; i < 9; i++) { const px = 30 + r() * 40, py = 58.6 + r() * 1.6; tri(x, K.B[4], px, py + 0.8, px - 1.3, py - 0.6, px + 1.3, py - 0.6); }                              // fallen leaves
}

/** Saguaro: a pleated green column with upturned arms, rows of spines, and white flowers on the crowns. */
function saguaro(x: Ctx, st: number, s: Spec) {
  if (st < 2) return HP.extra(x, st, s);
  const K = kit(st, s);
  part(x, poly([[18, 61], [28, 58.4], [50, 57.6], [72, 58.4], [82, 61]]), ['#3a2a1a', '#6a5236', '#94774e', '#b89868', '#d0b488', '#e6cfa8'], { lw: 0.5 });
  for (const [px, py, rr] of [[26, 58.6, 2.2], [72, 58.8, 2.6], [64, 59.4, 1.4]] as const) part(x, ell(px, py, rr, rr * 0.7), ramp('#8a7a6a'), { lw: 0.4 });
  const ribs = (P: TubePt[], R: string[], seed: number) => part(x, tube(P, 1, 0.3), R, { soft: 1.2, fn: x => { for (let k = -2; k <= 2; k++) { stroke(x, R[1], 0.5, P.map(p => [p[0] + k * p[2] * 0.42, p[1]] as Pt), 0.9); } const r = rng(seed);
    for (const p of P.slice(0, -1)) { const q = P[P.indexOf(p) + 1], n = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2.4; for (let i = 0; i < n; i++) for (let k = -2; k <= 2; k++) { const t = i / n; dot(x, '#f4efd8', p[0] + (q[0] - p[0]) * t + k * p[2] * 0.42 + 0.5, p[1] + (q[1] - p[1]) * t + r() * 0.6, 0.3); } } } });
  const bloom = (px: number, py: number) => { for (const [dx, dy] of [[-2, 0.4], [0, -0.8], [2, 0.4]] as const) { dot(x, '#fbfaf0', px + dx, py + dy, 1.3, 1.1); dot(x, '#e8c040', px + dx, py + dy, 0.5); } };
  ribs([[49, 44, 3.2], [40, 44.6, 3.2], [35, 42, 3.3], [34, 34, 3.3], [34, 24, 3]], K.D, 3); bloom(34, 20.6);
  ribs([[51, 36, 3.2], [60, 36.6, 3.2], [66, 33.4, 3.3], [67, 26, 3.3], [67, 14, 3]], K.D, 5); bloom(67, 10.6);
  ribs([[50, 50, 2.6], [60, 50.6, 2.6], [63.6, 48, 2.6], [64, 42, 2.4]], K.D, 6);
  ribs([[50, 59, 5.8], [50, 40, 5.6], [50, 20, 5.3], [50, 6, 4.6]], K.B, 7); bloom(50, 1.6);
}

/** Dragon blood tree: one thick pale trunk, limbs forking again and again into an upturned umbrella of spiky leaves. */
function dragonTree(x: Ctx, st: number, s: Spec) {
  if (st < 2) return HP.extra(x, st, s);
  const K = kit(st, s), BK = ramp(s.bark ?? '#b0a494');
  part(x, poly([[24, 61], [34, 58.4], [50, 57.6], [66, 58.4], [76, 61]]), ['#3a2a1a', '#6a5236', '#94774e', '#b89868', '#d0b488', '#e6cfa8'], { lw: 0.5 });
  part(x, tubeLoop([[17, 23], [22, 14.6], [34, 8.6], [50, 6.6], [66, 8.6], [78, 14.6], [83, 23], [70, 25.6], [50, 26.6], [30, 25.6]]), K.D, { lw: 0.5 });                                              // far side of the crown
  for (let i = 0; i < 13; i++) { const tx = 21 + i * 4.8, my = 30 + Math.abs(i - 6) * 0.5; part(x, tube([[50 + (i - 6) * 0.7, 37, 1.5], [(50 + tx) / 2 + (i - 6) * 0.5, my, 1.1], [tx, 22.6, 0.75]], 0.4, 0.3), i % 2 ? BK : dark(BK, 0.8), { lw: 0.35 });
    if (i % 2 === 0 && i > 0 && i < 12) { const fx = (50 + tx) / 2 + (i - 6) * 0.5; part(x, tube([[fx, my, 0.9], [tx - 2.4, 23, 0.6]], 0.4, 0.3), BK, { lw: 0.3 }); } }                             // the forking limbs, seen from below
  part(x, tube([[50, 59, 5.4], [50, 48, 4.6], [50, 37, 4.8]], 0.5, 0.4), BK, { fn: x => { for (let i = 0; i < 6; i++) stroke(x, BK[1], 0.4, [[46.4 + i * 1.4, 59], [47 + i * 1.2, 48], [46.6 + i * 1.4, 37]], 0.7); for (const yy of [42, 46.6, 52]) stroke(x, BK[0], 0.4, [[45, yy], [50, yy + 0.8], [55, yy]], 0.55); } });
  part(x, tubeLoop([[16, 22.6], [19, 15], [26, 10.4], [36, 6.6], [50, 5], [64, 6.6], [74, 10.4], [81, 15], [84, 22.6], [74, 21.6], [62, 23], [50, 22], [38, 23], [26, 21.6]]), K.B, { soft: 1.2, fn: x => { const r = rng(12);
    for (let i = 0; i < 150; i++) { const px = 16 + r() * 68, py = 5 + r() * 18, c = r() < 0.5 ? K.B[1] : K.B[5], a = -1.57 + (px - 50) * 0.02 + (r() - 0.5) * 0.9; x.globalAlpha = 0.9; line(x, c, 0.4, px, py, px + Math.cos(a) * 2.4, py + Math.sin(a) * 2.4); } x.globalAlpha = 1; } });
  for (let i = 0; i < 17; i++) { const px = 17 + i * 4.1; tri(x, K.B[2], px - 1.2, 22, px + 1.2, 22, px + (px - 50) * 0.03, 25.4); }                                                                 // leaf tips hanging below the rim
}

/** Green sea turtle: a streaked teardrop shell, a plated head, and long front flippers that row it through the water. */
function seaTurtle(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), SK = K.A, PL = K.BL, plates = (x: Ctx, x0: number, y0: number, w: number, h: number, sd: number) => { const r = rng(sd); for (let i = 0; i < w * h / 7; i++) { const px = x0 + r() * w, py = y0 + r() * h, rr = 0.8 + r() * 0.8; dot(x, PL[4], px, py, rr + 0.35, rr * 0.8 + 0.35); dot(x, SK[2], px, py, rr, rr * 0.8); } };
  part(x, tubeLoop([[25, 40], [15, 43], [8.6, 48.6], [11, 50.6], [19, 47.6], [28, 43.6]]), SK, { lw: 0.5, fn: x => plates(x, 8, 38, 22, 14, 5) });                                                     // rear flipper
  part(x, tubeLoop([[24, 40.6], [36, 45], [52, 46.6], [66, 41], [68, 44], [52, 49.6], [34, 48]]), PL, { lw: 0.5 });                                                                                   // pale underside
  part(x, tube([[66, 38, 4], [76, 35.4, 3.3]], 0.6, 0.4), PL, { lw: 0.5, fn: x => plates(x, 64, 32, 14, 9, 7) });
  part(x, tubeLoop([[21, 38.4], [29, 29], [43, 24.2], [57, 25.6], [67.4, 31.6], [71, 38], [66, 43], [50, 46.4], [32, 45]]), K.B, { soft: 1.3, fn: x => {
    const C: Pt[] = [[24, 37.6], [36, 33], [48, 31.4], [60, 32.6], [70, 37]]; stroke(x, K.B[0], 0.7, C);
    for (let i = 0; i < 4; i++) { const a = C[i], b = C[i + 1], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; line(x, K.B[0], 0.6, b[0], b[1], b[0] + 1.6, 22); line(x, K.B[0], 0.6, b[0], b[1], b[0] - 1, 48);
      for (let k = -4; k <= 4; k++) { x.globalAlpha = 0.6; line(x, k % 2 ? K.B[5] : K.B[1], 0.4, mx, my - 2, mx + k * 1.3, my - 9); line(x, k % 2 ? K.B[5] : K.B[1], 0.4, mx, my + 2, mx + k * 1.3, my + 10); } x.globalAlpha = 1; }
    stroke(x, K.B[0], 0.5, [[23, 40], [34, 43.6], [50, 44.6], [66, 41]]); for (let i = 0; i < 9; i++) line(x, K.B[0], 0.4, 26 + i * 5, 41 + Math.sin(i * 0.4) * 2.6, 25.6 + i * 5, 47); } });
  part(x, tubeLoop([[73.6, 31.8], [79.6, 30], [86, 31.6], [89.4, 34.6], [87.6, 37.6], [80, 38.6], [74.6, 37.2]]), SK, { lw: 0.55, fn: x => plates(x, 73, 29, 17, 10, 9) });
  stroke(x, SK[0], 0.55, [[89.2, 35.6], [85.6, 36.4], [82, 35.8]]); eye(x, 83.4, 33.2, 1.25 * K.er, SK[0], '#3a3020');
  part(x, tubeLoop([[63, 42], [61, 50], [53.6, 59.6], [45, 66], [42, 64.6], [47.6, 54.6], [54.6, 44.4]]), SK, { lw: 0.55, soft: 1.1, fn: x => plates(x, 42, 42, 22, 26, 11) });                          // near front flipper
}

/** English oak: a short massive trunk, heavy crooked limbs, and a rounded crown wider than the tree is tall. */
function oak(x: Ctx, st: number, s: Spec) {
  if (st < 2) return HP.extra(x, st, s);
  const K = kit(st, s);
  part(x, poly([[16, 61], [28, 58.4], [50, 57.6], [72, 58.4], [84, 61]]), ['#24321a', '#3e5a2a', '#58803a', '#70a04a', '#8ab860', '#a4cc7c'], { lw: 0.5 });
  const clump = (cx: number, cy: number, rx: number, ry: number, R: string[], seed: number) => { const P: Pt[] = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [cx + Math.cos(a) * rx * (1 + 0.1 * Math.sin(a * 5 + seed)), cy + Math.sin(a) * ry * (1 + 0.1 * Math.cos(a * 4 + seed))] as Pt; });
    part(x, tubeLoop(P), R, { lw: 0.5, soft: 1.1, fn: x => { const r = rng(seed); for (let i = 0; i < rx * ry * 0.42; i++) { const px = cx - rx + r() * rx * 2, py = cy - ry + r() * ry * 2; x.globalAlpha = 0.8; x.strokeStyle = r() < 0.5 ? R[1] : R[5]; x.lineWidth = 0.45; x.beginPath(); x.arc(px, py, 1.1, 3.4, 6.1); x.arc(px + 1.6, py + 0.2, 0.9, 3.4, 6.1); x.stroke(); } x.globalAlpha = 1; } }); };
  for (const [cx, cy, rx, ry, sd] of [[26, 28, 12, 9, 1], [74, 28, 12, 9, 2], [50, 14, 15, 9, 3], [36, 17, 11, 8, 4], [64, 17, 11, 8, 5]] as const) clump(cx, cy, rx, ry, K.D, sd);
  part(x, tubeLoop([[38, 60], [43, 55], [44.6, 46], [44, 38], [56, 38], [55.4, 46], [57, 55], [62, 60], [54, 58.6], [50, 59.6], [46, 58.6]]), BARK, { soft: 1.1, fn: x => { for (let i = 0; i < 7; i++) stroke(x, BARK[0], 0.45, [[44 + i * 2, 59], [45.4 + i * 1.6, 49], [45 + i * 1.8, 38]], 0.75); } });
  part(x, ell(50.6, 49, 1.7, 2.6), ['#0c0806', '#140e0a', '#1c140e', '#241a12', '#2c2016', '#34261a'], { lw: 0.4, flat: true });                                                                     // an old hollow
  for (const P of [[[47, 40, 3.2], [38, 35, 2.4], [28, 33, 1.8], [18, 30, 1]], [[53, 40, 3.2], [62, 35, 2.4], [72, 33, 1.8], [82, 30, 1]], [[48, 39, 2.8], [44, 30, 2], [38, 22, 1.2]], [[52, 39, 2.8], [57, 30, 2], [62, 21, 1.2]], [[50, 39, 2.6], [50.6, 28, 1.8], [50, 18, 1]]] as TubePt[][]) part(x, tube(P, 0.4, 0.3), BARK, { lw: 0.45 });
  for (const [cx, cy, rx, ry, sd] of [[20, 33, 10, 7.6, 6], [80, 33, 10, 7.6, 7], [33, 24, 10, 7.6, 8], [67, 24, 10, 7.6, 9], [50, 9, 12, 7, 10], [42, 15, 9, 6.6, 11], [59, 14, 9, 6.6, 12], [28, 38, 7.6, 5, 13], [72, 38, 7.6, 5, 14], [50, 25, 8, 5.6, 15]] as const) clump(cx, cy, rx, ry, K.B, sd);
  const r = rng(50); for (let i = 0; i < 8; i++) { const px = 18 + r() * 64, py = 20 + r() * 20; dot(x, '#7a5226', px, py, 0.7, 0.9); dot(x, '#4a3018', px, py - 0.7, 0.7, 0.4); }                    // acorns
}

/** Therizinosaurus: a pot-bellied feathered giant on two legs, small beaked head on a long neck, three scythe claws on each hand. */
function theri(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), SC = ['#1c1814', '#3a3028', '#5a4e40', '#7a6c5a', '#9a8c78', '#bcae9a'], fea = (x: Ctx, x0: number, y0: number, w: number, h: number, sd: number) => { pattern(x, K, 'feathers', x0, y0, x0 + w, y0 + h, sd); };
  const claws = (hx: number, hy: number, R: string[]) => { for (const [mx, my, tx, ty] of [[8, 4.4, 13, 13], [10, 1.4, 17.6, 7.6], [10.6, -1.8, 19.6, 1.6]] as const) part(x, tube([[hx, hy, 1.45], [hx + mx, hy + my, 1.15], [hx + tx, hy + ty, 0.15]], 0.3, 0.3), R, { lw: 0.4 }); };
  part(x, tube([[52, 33, 2.6], [59, 39.6, 2.1], [66, 37, 1.9]], 0.5, 0.4), K.D, { lw: 0.5 }); claws(66, 37, dark(SC, 0.8));                                                                           // far arm
  part(x, tube([[39, 45, 4.6], [44.6, 52, 3], [41, 57.4, 2.2]], 0.5, 0.4), K.D, { lw: 0.5 }); part(x, ell(43.6, 58.9, 4.2, 1.5), K.D, { lw: 0.4 });                                                  // far leg
  const spine: TubePt[] = [[8, 36, 1.2], [18, 37, 3.8], [28, 39.6, 7], [38, 40, 10.8], [48, 36, 11.2], [56, 29, 8.2], [61, 21, 4.6], [65.6, 13, 3.3], [70, 7.6, 2.7]];
  part(x, tube(spine, 0.5, 0.6), K.B, { soft: 1.3, fn: x => { x.globalAlpha = 0.75; part(x, tube(spine.slice(2, 7).map(p => [p[0] + 1, p[1] + p[2] * 0.64, p[2] * 0.5] as TubePt), 0.6, 0.6), K.BL, { line: false, flat: true }); x.globalAlpha = 1; fea(x, 4, 2, 72, 52, 3); } });
  for (let i = 0; i < 9; i++) tri(x, K.B[2], 8 + i * 2.2, 35 + i * 0.3, 10.2 + i * 2.2, 35.4 + i * 0.3, 7.4 + i * 2.2, 31.6 + i * 0.3);                                                              // tail plumes
  part(x, tubeLoop([[68.6, 5], [72.6, 2], [78, 1.4], [83, 3.2], [86, 5.6], [83, 7.6], [77, 8], [71.6, 9]]), K.B, { lw: 0.5 }); part(x, tubeLoop([[81, 3], [86.2, 5.6], [82, 7.4]]), SC, { lw: 0.35 });   // small head, horny beak
  stroke(x, K.B[0], 0.45, [[85, 6], [80, 6.4], [76.6, 6]]); eye(x, 77.4, 4.2, 0.9 * K.er, K.B[0], '#c8a040');
  part(x, tube([[41, 44, 6.2], [48, 52, 3.9], [44, 57.2, 2.7]], 0.5, 0.4), K.B, { lw: 0.5, fn: x => fea(x, 34, 38, 18, 14, 5) }); part(x, ell(47, 58.9, 4.8, 1.6), K.B, { lw: 0.4 }); nails(x, 47.6, 59, 4, 2);
  part(x, tube([[55, 33, 3.2], [62.6, 40.6, 2.5], [70, 38, 2.2]], 0.5, 0.4), K.B, { lw: 0.5, fn: x => fea(x, 52, 30, 20, 13, 7) }); claws(70, 38, SC);                                               // near arm
  for (let i = 0; i < 6; i++) tri(x, K.B[2], 57 + i * 1.9, 39.4 + (i < 3 ? i : 5 - i) * 0.6, 58.8 + i * 1.9, 39.6 + (i < 3 ? i : 5 - i) * 0.6, 56.4 + i * 1.9, 44.6 + (i < 3 ? i : 5 - i) * 0.5);       // arm plumes
}

/** Corpse flower: a pale spire rising from a pleated, frilled skirt that is green outside and deep maroon within. */
function corpse(x: Ctx, st: number, s: Spec) {
  if (st < 2) return HP.extra(x, st, s);
  const K = kit(st, s), GR = ramp('#6a9a4a'), SP = K.A;
  part(x, poly([[22, 61], [32, 58.4], [50, 57.6], [68, 58.4], [78, 61]]), SOIL, { lw: 0.5 });
  const frill = (y0: number, amp: number, n: number, x0: number, x1: number): Pt[] => Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, y0 + (i % 2 ? -amp : amp) + Math.abs(i - n / 2) * -1.1] as Pt);
  part(x, poly([[44, 51], [24, 31], ...frill(29, 1.8, 14, 23, 77), [76, 31], [56, 51]]), K.B, { soft: 1.2, fn: x => { for (let i = 0; i <= 14; i++) line(x, i % 2 ? K.B[1] : K.B[5], 0.5, 50 + (i - 7) * 0.7, 52, 23 + i * 3.86, 24); } });   // inside of the spathe
  part(x, tube([[50, 49, 4.4], [50, 32, 3.8], [50.6, 14, 2.7], [51, 3, 1.5]], 1, 0.3), SP, { soft: 1.1, fn: x => { const r = rng(6); for (let i = 0; i < 70; i++) { x.globalAlpha = 0.6; dot(x, r() < 0.5 ? SP[1] : SP[5], 45 + r() * 11, 2 + r() * 48, 0.5, 0.8); } x.globalAlpha = 1; stroke(x, SP[1], 0.4, [[48.6, 46], [48.8, 28], [50, 8]], 0.7); } });
  part(x, poly([[41, 53.6], [26, 37], ...frill(39.6, 1.5, 12, 27, 73).map((p, i) => [p[0], p[1] + 9 - Math.abs(i - 6) * 1.7] as Pt), [74, 37], [59, 53.6], [50, 55]]), GR, { soft: 1.1, fn: x => { for (let i = 0; i <= 12; i++) line(x, i % 2 ? GR[1] : GR[5], 0.5, 50 + (i - 6) * 1.2, 55, 27 + i * 3.83, 38); const r = rng(9); for (let i = 0; i < 40; i++) { x.globalAlpha = 0.7; dot(x, '#e8f0c8', 30 + r() * 40, 40 + r() * 14, 0.45); } x.globalAlpha = 1; } });   // outside, in front
  part(x, tube([[50, 60, 3.6], [50, 53.6, 3.3]], 0.3, 0.3), GR, { lw: 0.5, fn: x => { const r = rng(4); for (let i = 0; i < 16; i++) dot(x, '#e8f0c8', 46.6 + r() * 7, 53 + r() * 7, 0.6); } });
}

/** Basilosaurus: an early whale built like a sea serpent, long toothed snout, small flippers and tiny leftover hind legs. */
function basilo(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s);
  part(x, tubeLoop([[9, 40.6], [3, 32.6], [-2.6, 31], [1.6, 38.6], [-3.6, 45.6], [2.6, 46.6]]), K.D, { lw: 0.5 });                                                                                    // small fluke
  part(x, tubeLoop([[66, 39], [62, 47.6], [57.6, 50.6], [59.6, 43]]), K.D, { lw: 0.45 });
  const spine: TubePt[] = [[6, 40, 1.3], [14, 44.2, 2.8], [26, 46.2, 4.4], [39, 41.4, 5.8], [51, 34.4, 6.8], [63, 32.2, 7.2], [73, 34.6, 6.2], [80, 37, 4.8]];
  part(x, tube(spine, 0.6, 0.5), K.B, { soft: 1.3, fn: x => { part(x, tube(spine.map(p => [p[0], p[1] + p[2] * 0.66, p[2] * 0.46] as TubePt), 0.6, 0.5), K.BL, { line: false, flat: true }); pattern(x, K, 'none', 0, 20, 86, 56, 5);
    const r = rng(17); for (let i = 0; i < 12; i++) { const px = 14 + r() * 60, py = 30 + r() * 12; x.globalAlpha = 0.5; line(x, K.B[5], 0.4, px, py, px + 2 + r() * 3, py + (r() - 0.5) * 2); } x.globalAlpha = 1; } });
  for (let i = 0; i < 7; i++) tri(x, K.B[1], 30 + i * 5, 43.6 - i * 2.2 - 5.2, 32.4 + i * 5, 42.6 - i * 2.2 - 5.4, 30.6 + i * 5, 41.6 - i * 2.2 - 5.6);                                              // low ridge along the back
  part(x, poly([[80, 38.4], [99, 39.4], [98, 42.6], [80, 43.6]]), MOUTH, { line: false, flat: true });
  part(x, tubeLoop([[76, 32.4], [83, 32.6], [91, 35], [98.6, 37.6], [100, 39.2], [92, 39.8], [84, 39.6], [77, 40.6]]), K.B, { lw: 0.55 });                                                            // upper jaw
  part(x, tubeLoop([[77, 41.4], [85, 42], [93, 42], [99, 41.6], [97, 44], [88, 45.6], [79, 45.4]]), K.BL, { lw: 0.5 });                                                                               // lower jaw
  for (let i = 0; i < 4; i++) { const tx = 98 - i * 2.3; tri(x, '#fbf8ee', tx - 0.6, 39.5, tx + 0.6, 39.5, tx - 0.2, 41.9); tri(x, '#f1ecd8', tx - 1.7, 42.2, tx - 0.5, 42.2, tx - 1, 40.2); }      // front teeth: long cones
  for (let i = 0; i < 4; i++) { const tx = 88.6 - i * 2.2; tri(x, '#fbf8ee', tx - 1, 39.7, tx + 1, 39.7, tx, 41.5); }                                                                                 // cheek teeth: saw-edged triangles
  dot(x, K.B[0], 95.6, 37, 0.5, 0.3); eye(x, 81.6, 35.6, 1.15 * K.er, K.B[0], '#2a2620');
  part(x, tubeLoop([[69, 40], [66, 49], [61.6, 52.6], [62.6, 45], [65, 40.6]]), K.B, { lw: 0.5 });                                                                                                    // flipper
  part(x, tube([[27, 49.6, 1.2], [24.6, 52.6, 0.8], [26, 54.6, 0.5]], 0.6, 0.3), K.B, { lw: 0.35 });                                                                                                   // the tiny hind leg
}

/** Great white shark: a heavy torpedo, grey above and white below, jaws open on rows of triangular teeth. */
function gws(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), WH = K.BL;
  fan(x, K.D, [[19, 36], [13, 27], [5, 14.6], [8.6, 27], [11.6, 36], [8.6, 44.6], [5, 55], [13, 45]]);                                              // crescent tail
  fan(x, K.D, [[29, 31], [27.6, 27.4], [31.6, 30.4]]); fan(x, K.D, [[30, 40.6], [28, 44.6], [33, 41.6]]); fan(x, K.D, [[44, 44.6], [40, 50.6], [47, 46.4]]);
  fan(x, K.D, [[62, 44], [56, 53.6], [51, 60.6], [55, 50], [58, 44]]);                                                                              // far pectoral
  fan(x, K.B, [[51, 24], [44, 23.6], [49, 12.4], [52.6, 8], [54.4, 14], [58.6, 23.4]]);                                                             // dorsal fin
  const spine: TubePt[] = [[14, 36, 1.9], [24, 36, 4.4], [38, 35.4, 9], [52, 35, 11.6], [64, 35.4, 11.4], [74, 36.2, 9.2], [82, 37.2, 6.2], [88.6, 38, 3.3]];
  part(x, tube(spine, 1, 0.5), K.B, { soft: 1.3, fn: x => { part(x, tube(spine.map(p => [p[0], p[1] + p[2] * 0.66, p[2] * 0.5] as TubePt), 1, 0.5), WH, { line: false, flat: true });
    pattern(x, K, 'none', 10, 20, 94, 50, 5);
    for (let i = 0; i < 5; i++) stroke(x, K.B[0], 0.6, [[66.6 - i * 2, 30], [65.6 - i * 2, 35.6], [66.8 - i * 2, 41]], 0.85);                         // gill slits
    for (const [a, b, c, d] of [[30, 30, 37, 33], [46, 28, 50, 33], [40, 36, 45, 34.6], [57, 27.6, 60, 30.6]] as const) { x.globalAlpha = 0.6; line(x, K.B[5], 0.4, a, b, c, d); } x.globalAlpha = 1; } });   // old scars
  // the jaws: dark gape, pink gums, the lower jaw dropped
  part(x, tubeLoop([[71, 42.4], [79, 41.4], [87.4, 40.4], [87, 44.6], [81, 49], [73, 48.4]]), MOUTH, { lw: 0.5, flat: true });
  stroke(x, '#c86a6a', 0.9, [[72, 42.6], [80, 41.6], [87.4, 40.6]]);
  part(x, tubeLoop([[69.6, 47.6], [75, 48.2], [81, 47.6], [86.6, 44.6], [86.6, 47.6], [81, 52], [72.6, 51.4]]), WH, { lw: 0.5 });
  for (let i = 0; i < 7; i++) { const tx = 73.6 + i * 2, ty = 42.6 - i * 0.28; tri(x, '#ffffff', tx - 1, ty, tx + 1, ty, tx + 0.1, ty + 2.7); }       // upper teeth
  for (let i = 0; i < 6; i++) { const tx = 74.6 + i * 1.9, ty = 48 - i * 0.5; tri(x, '#f4f0e4', tx - 0.85, ty, tx + 0.85, ty, tx, ty - 2.1); }        // lower teeth
  dot(x, K.B[0], 89, 37.4, 0.55, 0.35); dot(x, '#08080c', 79.6, 34.4, 1.45, 1.45); dot(x, '#ffffff', 79.1, 33.9, 0.4);                              // nostril and the black eye
  fan(x, K.B, [[64, 44.6], [58, 53.6], [50, 62.6], [54.6, 51], [59, 45]]);                                                                          // near pectoral
}

/** Spotted hyena: high shoulders sloping to a low rump, a thick neck, round ears and heavy bone-crushing jaws. */
function hyena(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), DKc = K.A, fur = (x: Ctx, x0: number, y0: number, w: number, h: number, sd: number) => pattern(x, K, 'fur', x0, y0, x0 + w, y0 + h, sd);
  const paw = (px: number, R: string[]) => part(x, ell(px, 59.2, 2.9, 1.25), R, { lw: 0.4 });
  part(x, tube([[31, 42, 3.4], [35, 49, 2.3], [31, 54, 1.6], [32.4, 58.4, 1.5]], 0.5, 0.5), K.D, { lw: 0.5 }); paw(34, K.D);                         // far hind leg
  part(x, tube([[61, 40, 3], [62, 49, 2.1], [62.4, 58.2, 1.6]], 0.5, 0.5), K.D, { lw: 0.5 }); paw(64, K.D);                                         // far foreleg
  part(x, tube([[21, 36, 1.7], [17, 42, 1.9], [16, 48.6, 1.5]], 0.9, 0.4), K.B, { lw: 0.45 }); part(x, tube([[16.6, 44.6, 1.9], [15.8, 49.6, 1.5]], 1, 0.4), DKc, { lw: 0.4 });   // short tail, black brush
  for (let i = 0; i < 16; i++) tri(x, DKc[2], 34 + i * 2.5, 30.6 - i * 0.74, 36.6 + i * 2.5, 30.2 - i * 0.74, 34.4 + i * 2.5, 27 - i * 0.74);      // the crest of coarse hair down neck and back
  const spine: TubePt[] = [[22, 37, 6], [32, 35.6, 7.6], [44, 33, 8.4], [55, 30, 9.2], [62, 27.6, 7.8], [68.6, 22.6, 5.9], [74, 19.4, 5.2]];
  part(x, tube(spine, 0.6, 0.8), K.B, { soft: 1.3, fn: x => { x.globalAlpha = 0.6; part(x, tube(spine.slice(0, 5).map(p => [p[0], p[1] + p[2] * 0.7, p[2] * 0.4] as TubePt), 0.6, 0.8), K.BL, { line: false, flat: true }); x.globalAlpha = 1; fur(x, 14, 10, 66, 36, 3);
    const r = rng(41); for (let i = 0; i < 46; i++) { x.globalAlpha = 0.85; dot(x, DKc[1 + (i % 2)], 18 + r() * 50, 25 + r() * 17, 0.8 + r() * 1.1, 0.7 + r() * 0.8, r() * 3); } x.globalAlpha = 1; } });
  part(x, tube([[26, 40, 5.2], [31.6, 48, 3], [27, 53.6, 1.9], [28.4, 58.2, 1.7]], 0.5, 0.5), K.B, { lw: 0.5, fn: x => { fur(x, 18, 34, 18, 26, 5); const r = rng(9); for (let i = 0; i < 9; i++) dot(x, DKc[2], 23 + r() * 9, 37 + r() * 10, 0.9, 0.8); x.globalAlpha = 0.6; part(x, tube([[27, 53, 2.2], [28.4, 58.6, 2]], 0.5, 0.5), DKc, { line: false, flat: true }); x.globalAlpha = 1; } }); paw(30, K.B);
  part(x, tube([[56, 38, 4.4], [57, 48, 2.5], [57.4, 58, 1.8]], 0.5, 0.5), K.B, { lw: 0.5, fn: x => { fur(x, 50, 32, 12, 28, 7); const r = rng(11); for (let i = 0; i < 7; i++) dot(x, DKc[2], 53.6 + r() * 6, 36 + r() * 9, 0.9, 0.8); x.globalAlpha = 0.6; part(x, tube([[57, 51, 2.6], [57.4, 58.6, 2.2]], 0.5, 0.5), DKc, { line: false, flat: true }); x.globalAlpha = 1; } }); paw(59, K.B);
  // head: broad skull, round ears, dark muzzle, mouth open on the teeth
  part(x, ell(78, 11.6, 2.5, 2.9, 0.2), K.D, { lw: 0.45 });
  part(x, tubeLoop([[75.6, 26], [82, 26.6], [89, 27], [91.8, 28.8], [87, 31], [79, 30.2]]), K.B, { lw: 0.5 });                                       // lower jaw
  part(x, poly([[77, 24.6], [92, 24.4], [90.6, 27.6], [78, 27]]), MOUTH, { line: false, flat: true });
  part(x, tubeLoop([[70, 14.6], [76, 12.4], [82, 13.6], [87, 16.6], [92.6, 19.4], [94.2, 22.4], [92.4, 24.8], [85, 25], [78, 26.4], [72, 24.6], [69.4, 19.6]]), K.B, { lw: 0.55, fn: x => { fur(x, 68, 10, 28, 18, 9);
    x.globalAlpha = 0.8; part(x, tubeLoop([[83, 17.6], [88, 16.8], [93, 19.4], [95, 23], [92, 25.6], [84, 25.6], [82, 21.6]]), DKc, { line: false, flat: true }); x.globalAlpha = 1; } });   // dark muzzle
  for (let i = 0; i < 5; i++) { const tx = 80.6 + i * 2.2; tri(x, '#fbf6e6', tx - 0.7, 25, tx + 0.7, 25, tx, 26.9 + (i === 4 ? 1 : 0)); } for (let i = 0; i < 4; i++) { const tx = 81.6 + i * 2.2; tri(x, '#efe8d2', tx - 0.6, 27.4, tx + 0.6, 27.4, tx, 25.9); }
  part(x, ell(73.6, 12.4, 2.9, 3.3, -0.2), K.B, { lw: 0.5, fn: x => dot(x, '#b88a7a', 73.9, 12.8, 1.5, 1.9) });                                       // round ear
  dot(x, '#0c0806', 93.8, 21, 1.3, 1.1); eye(x, 80.6, 18.2, 1.15 * K.er, K.B[0], '#3a2a1a'); stroke(x, K.B[0], 0.5, [[78.6, 16.6], [80.6, 16], [83, 16.8]]);
}

// ---------------------------------------------------------------- second versions, after review
const turn = (x: Ctx, hx: number, hy: number, a: number, k: number, fn: () => void) => { x.save(); x.translate(hx, hy); x.rotate(a); x.scale(k, k); fn(); x.restore(); };

/** Komodo dragon, striding with its head high: thick body, heavy tail swinging up, jaws open, yellow forked tongue out. */
function komodo2(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), sk = (x: Ctx) => { pattern(x, K, 'scales', -4, 10, 104, 62, 3); const r = rng(8); for (let i = 0; i < 70; i++) { x.globalAlpha = 0.7; dot(x, r() < 0.5 ? K.B[5] : K.B[0], r() * 100, 16 + r() * 44, 0.55); } x.globalAlpha = 1; };
  const foot = (px: number, R: string[]) => { part(x, ell(px, 59, 4.4, 1.6), R, { lw: 0.4 }); nails(x, px + 0.6, 59, 4, 2.2, 1.6); };
  part(x, tube([[40, 50, 4], [35, 54.6, 3], [38, 58.4, 2.6]], 0.5, 0.5), K.D, { lw: 0.5, fn: sk }); foot(40.6, K.D);
  part(x, tube([[64, 46, 3.8], [71, 51.6, 2.9], [69, 58.4, 2.5]], 0.5, 0.5), K.D, { lw: 0.5, fn: sk }); foot(72, K.D);
  const spine: TubePt[] = [[5, 39, 1], [8.6, 47, 2.4], [16, 52.4, 3.8], [27, 52, 5.6], [38, 48.6, 8.6], [50, 46, 9.4], [60, 43, 8.2], [67.6, 37, 6.4], [73, 30.6, 5.4]];
  part(x, tube(spine, 0.6, 0.6), K.B, { soft: 1.3, fn: x => { x.globalAlpha = 0.7; part(x, tube(spine.slice(3).map(p => [p[0] + 1, p[1] + p[2] * 0.7, p[2] * 0.42] as TubePt), 0.5, 0.6), K.BL, { line: false, flat: true }); x.globalAlpha = 1; sk(x);
    for (let i = 0; i < 5; i++) stroke(x, K.B[0], 0.55, [[62 + i * 2.3, 46 - i * 3.4], [65 + i * 2.2, 46.6 - i * 3.3], [68.6 + i * 2, 44 - i * 3.2]], 0.75); } });                                  // the loose folds of the neck
  part(x, poly([[76, 29], [95, 28], [93, 35], [77, 34]]), MOUTH, { line: false, flat: true });
  part(x, tubeLoop([[74, 31.6], [81, 31.8], [89, 32.4], [93.4, 34.4], [88, 37.4], [79, 37], [74, 35]]), K.BL, { lw: 0.5, fn: sk });                                                               // lower jaw
  part(x, tubeLoop([[71, 25], [77, 20.6], [85, 20.4], [92, 23], [96.6, 26.4], [96, 29], [88, 29.6], [80, 30.6], [73, 31.6], [70, 28]]), K.B, { lw: 0.55, fn: sk });                               // skull
  for (let i = 0; i < 7; i++) { const tx = 80.6 + i * 2.1; tri(x, '#f4efe0', tx - 0.6, 29.9 - i * 0.12, tx + 0.6, 29.8 - i * 0.12, tx + 0.2, 31.5 - i * 0.12); }
  for (const [a, b] of [[104, 30], [104.6, 34.4]] as const) { line(x, '#7a5a08', 1.5, 92, 33, 100, 32.4); line(x, '#f0cc30', 1, 92, 33, 100, 32.4); line(x, '#f0cc30', 0.9, 100, 32.4, a, b); }  // forked tongue
  dot(x, K.B[0], 94.6, 25.4, 0.6, 0.4); eye(x, 84.6, 24.4, 1.5 * K.er, K.B[0], '#8a5a20'); stroke(x, K.B[0], 0.6, [[82, 22.4], [85, 22], [88, 23.4]]);
  part(x, tube([[35, 50, 5.4], [28.6, 54.6, 3.9], [32, 58.2, 3.2]], 0.5, 0.5), K.B, { lw: 0.5, fn: sk }); foot(34.6, K.B);
  part(x, tube([[58, 48, 5], [65.6, 52.6, 3.6], [63, 58.2, 3]], 0.5, 0.5), K.B, { lw: 0.5, fn: sk }); foot(66, K.B);
}

/** Komodo dragon, version three: reared up on straight forelegs, jaws wide and dripping, tail lashed high. */
function komodo3(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), sk = (x: Ctx) => { pattern(x, K, 'scales', -4, 0, 104, 66, 3); const r = rng(8); for (let i = 0; i < 80; i++) { x.globalAlpha = 0.7; dot(x, r() < 0.5 ? K.B[5] : K.B[0], r() * 100, 6 + r() * 54, 0.6); } x.globalAlpha = 1; };
  const foot = (px: number, R: string[]) => { part(x, ell(px, 58.6, 5.4, 2), R, { lw: 0.5 }); nails(x, px + 1, 58.8, 4, 3.4, 2.2); };
  part(x, tube([[32, 49, 4.6], [25, 53.6, 3.6], [28, 58, 3]], 0.5, 0.5), K.D, { lw: 0.5, fn: sk }); foot(31, K.D);
  part(x, tube([[62, 38, 4.6], [70, 46, 3.6], [72, 57.6, 3.2]], 0.5, 0.5), K.D, { lw: 0.5, fn: sk }); foot(75, K.D);
  const spine: TubePt[] = [[13, 13, 1], [7, 20, 2], [4.6, 30, 3], [7, 41, 4.4], [15, 48.6, 6], [27, 49.6, 8.6], [39, 46.6, 10.4], [51, 41, 10.2], [60, 33.6, 8.6], [66, 25.6, 7], [70, 18.6, 6]];
  part(x, tube(spine, 0.6, 0.6), K.B, { soft: 1.3, fn: x => { x.globalAlpha = 0.7; part(x, tube(spine.slice(4).map(p => [p[0] + 1.6, p[1] + p[2] * 0.7, p[2] * 0.42] as TubePt), 0.5, 0.6), K.BL, { line: false, flat: true }); x.globalAlpha = 1; sk(x);
    for (let i = 0; i < 6; i++) stroke(x, K.B[0], 0.8, [[55 + i * 2.2, 42 - i * 3.6], [59 + i * 2.1, 42.6 - i * 3.5], [63 + i * 2, 40 - i * 3.4]], 0.8);                      // the loose folds of the neck
    for (let i = 0; i < 9; i++) { x.globalAlpha = 0.5; dot(x, K.B[0], 12 + i * 5.2, 42 - Math.sin(i * 0.36) * 6 - i * 1.5, 1.5, 1); } x.globalAlpha = 1; } });
  x.save(); x.translate(69, 18); x.scale(1.34, 1.34); x.rotate(-0.1); x.translate(-73, -29);
  part(x, poly([[75, 29], [96, 27.6], [96, 40], [86, 42], [76, 36]]), ramp('#b02a34'), { line: false, flat: true });
  x.save(); x.translate(75, 33); x.rotate(0.36); x.translate(-75, -33);
  part(x, tubeLoop([[73, 31.6], [81, 31.8], [89, 32.4], [94, 34.6], [88, 38.4], [79, 38], [73, 35.6]]), K.BL, { lw: 0.6, fn: sk });                                           // lower jaw, dropped
  for (let i = 0; i < 6; i++) { const tx = 80 + i * 2.3; tri(x, '#f4efe0', tx - 0.9, 32.4, tx + 0.9, 32.5, tx + 0.1, 30.2); }
  x.restore();
  part(x, tubeLoop([[70, 25], [76, 19.6], [85, 19], [92.6, 22], [97.6, 26], [97, 29], [88, 29.8], [80, 30.8], [73, 32], [69, 28.6]]), K.B, { lw: 0.6, fn: sk });             // skull
  for (let i = 0; i < 7; i++) { const tx = 80.4 + i * 2.3; tri(x, '#fbf7ea', tx - 1, 29.9 - i * 0.14, tx + 1, 29.8 - i * 0.14, tx + 0.2, 32.8 - i * 0.14); }
  for (const dx of [84, 90]) { line(x, '#d8ecf4', 0.7, dx, 32, dx + 0.6, 39); dot(x, '#d8ecf4', dx + 0.7, 40, 0.8); }                                                           // strings of drool
  for (const [a, b] of [[108, 34], [107, 41]] as const) { line(x, '#7a5a08', 1.9, 90, 35, 101, 37); line(x, '#f4d034', 1.3, 90, 35, 101, 37); line(x, '#f4d034', 1.1, 101, 37, a, b); }  // forked tongue
  dot(x, K.B[0], 95.6, 25, 0.7, 0.5); stroke(x, K.B[0], 1.5, [[80, 22], [85, 20.6], [90, 22.6]]); dot(x, '#0c0a08', 85, 24.2, 2.3, 2.1); dot(x, '#f0b020', 85, 24.2, 1.5, 1.4); dot(x, '#0c0a08', 85.3, 24.2, 0.7, 1.1);
  x.restore();
  part(x, tube([[25, 50, 6.4], [17, 54, 4.8], [20, 58, 3.8]], 0.5, 0.5), K.B, { lw: 0.55, fn: sk }); foot(23.6, K.B);
  part(x, tube([[55, 40, 6], [60, 48, 4.6], [61, 57.6, 3.9]], 0.5, 0.5), K.B, { lw: 0.55, fn: sk }); foot(64.6, K.B);
}

/** Komodo dragon, version four: the real animal. Long flat head with a tapering snout, thick loose neck, heavy barrel body carried on sprawled, bowed legs, forefeet up on a rock, long muscular tail, yellow forked tongue tasting the air. */
function komodo4(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), ROCK = ['#3a3a40', '#62626a', '#8a8a92', '#aaaab0', '#c6c6cc', '#dedee2'], sk = (x: Ctx) => { pattern(x, K, 'scales', -4, 0, 116, 66, 3); const r = rng(8); for (let i = 0; i < 90; i++) { x.globalAlpha = 0.7; dot(x, r() < 0.5 ? K.B[5] : K.B[0], r() * 108, 10 + r() * 50, 0.7); } x.globalAlpha = 1; };
  const claws = (px: number, py: number) => { for (let i = 0; i < 4; i++) tri(x, '#14100c', px + i * 1.9 - 1, py - 0.8, px + i * 1.9 + 0.6, py - 0.6, px + i * 1.9 + 2.4, py + 1.8); };
  const leg = (P: TubePt[], R: string[]) => { const e = P[P.length - 1]; part(x, tube(P, 0.5, 0.6), R, { lw: 0.6, fn: sk }); part(x, ell(e[0] + 2.4, e[1] + 1.4, 4.6, 2.1), R, { lw: 0.5 }); claws(e[0] + 2.6, e[1] + 2); };
  leg([[33, 48, 5], [26, 51, 4], [29, 56.4, 3.2]], K.D); leg([[63, 37, 4.6], [72, 39, 3.8], [76, 44.6, 3]], K.D);
  part(x, tubeLoop([[54, 60], [57, 51], [65, 47], [80, 45.4], [91, 49], [97, 56], [98, 60]]), ROCK, { lw: 0.6, fn: x => { for (const [a, b, c, d] of [[64, 51, 72, 56], [78, 48, 83, 58], [88, 52, 91, 59]] as const) line(x, ROCK[0], 1, a, b, c, d); } });
  const spine: TubePt[] = [[25, 21, 1.3], [16, 23, 2.8], [9, 30, 4.2], [7, 40, 5.6], [11, 49, 7], [21, 53, 8.8], [33, 50, 11.4], [45, 44.6, 12.4], [55, 38, 11.2], [62, 31.6, 9.4], [67, 26, 8]];
  part(x, tube(spine, 0.6, 0.6), K.B, { soft: 1.3, fn: x => { x.globalAlpha = 0.7; part(x, tube(spine.slice(3).map(p => [p[0] + 1.6, p[1] + p[2] * 0.7, p[2] * 0.42] as TubePt), 0.5, 0.6), K.BL, { line: false, flat: true }); x.globalAlpha = 1; sk(x);
    for (let i = 0; i < 5; i++) stroke(x, K.B[0], 0.9, [[54 + i * 2.6, 42 - i * 3.6], [58.6 + i * 2.4, 42 - i * 3.4], [62 + i * 2.2, 38.6 - i * 3.2]], 0.8);      // loose neck folds
    } });                              // tail rings
  x.save(); x.translate(69, 22.6); x.rotate(-0.1); x.scale(1.3, 1.3);
  x.save(); x.rotate(0.2);
  part(x, tubeLoop([[-1, 1.6], [10, 2.2], [22, 2], [24.6, 3], [22, 5], [11, 6.2], [1, 6.4]]), K.BL, { lw: 0.6, fn: sk });                                            // long lower jaw
  x.restore();
  part(x, poly([[4, 1.6], [25, 0.6], [24, 4.4], [6, 3.6]]), ramp('#7a2a2e'), { line: false, flat: true });
  part(x, tubeLoop([[-4, -4.4], [2, -6.4], [9, -6], [17, -4.2], [24, -2.6], [27.6, -0.6], [27, 1.6], [20, 2], [10, 2.4], [2, 3.6], [-4, 3]]), K.B, { lw: 0.6, fn: sk }); // long flat skull
  stroke(x, K.B[0], 0.9, [[27, 1.4], [18, 1.9], [8, 2.4]]);
  for (const [a, b] of [[34.6, 1.6], [34, 7.6]] as const) { line(x, '#6a4a04', 2.2, 25, 2.8, 30.6, 4.4); line(x, '#f8d430', 1.6, 25, 2.8, 30.6, 4.4); line(x, '#6a4a04', 1.9, 30.6, 4.4, a, b); line(x, '#f8d430', 1.3, 30.6, 4.4, a, b); }
  dot(x, '#0c0a08', 25, -0.9, 0.8, 0.6); stroke(x, K.B[0], 1.4, [[5, -4.2], [9.4, -4.6], [13, -3.2]]); dot(x, '#0c0a08', 9.4, -2.2, 2.1, 1.9); dot(x, '#f0b020', 9.4, -2.2, 1.4, 1.3); dot(x, '#0c0a08', 9.6, -2.2, 0.5, 0.8);
  x.restore();
  leg([[27, 50, 7], [18, 53, 5.2], [20, 57, 4]], K.B); leg([[57, 40, 6.4], [65, 43.6, 5], [68, 47, 3.9]], K.B);
}

/** Komodo dragon, version five: the living animal in its walk. Long heavy body carried low on bowed, sprawling legs with big dark claws, thick tail swinging behind, long neck reaching forward, small flat head with the yellow forked tongue out. */
function komodo5(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), sk = (x: Ctx) => { pattern(x, K, 'scales', -4, 0, 116, 66, 3); const r = rng(8); for (let i = 0; i < 110; i++) { x.globalAlpha = 0.75; dot(x, r() < 0.5 ? K.B[5] : K.B[0], r() * 108, 20 + r() * 40, 0.75); } x.globalAlpha = 1; };
  const leg = (P: TubePt[], R: string[]) => { const e = P[P.length - 1]; part(x, tube(P, 0.5, 0.6), R, { lw: 0.6, fn: sk }); part(x, ell(e[0] + 2.6, 58.4, 5, 2), R, { lw: 0.5 }); for (let i = 0; i < 4; i++) tri(x, '#0e0a08', e[0] + i * 2 - 0.6, 57.6, e[0] + i * 2 + 1, 57.8, e[0] + i * 2 + 3, 60.4); };
  leg([[36, 44, 6.4], [45, 50, 5], [42, 55, 4]], K.D); leg([[66, 40, 6], [74, 47, 4.8], [77, 54.6, 3.8]], K.D);
  const spine: TubePt[] = [[32, 14, 1.6], [23, 12, 3.2], [14, 15, 4.8], [8, 23, 6.2], [8, 33, 7.6], [14, 41, 9], [25, 43, 11.4], [37, 40, 14.4], [49, 37, 15.4], [59, 34, 13.4], [66, 28, 10.6], [70.6, 21, 8.4], [73, 14.6, 7]];
  part(x, tube(spine, 0.6, 0.6), K.B, { soft: 1.3, fn: x => { x.globalAlpha = 0.8; part(x, tube(spine.slice(5).map(p => [p[0] + 1, p[1] + p[2] * 0.7, p[2] * 0.42] as TubePt), 0.5, 0.6), K.BL, { line: false, flat: true }); x.globalAlpha = 0.5; part(x, tube(spine.map(p => [p[0], p[1] - p[2] * 0.62, p[2] * 0.4] as TubePt), 0.5, 0.6), K.D, { line: false, flat: true }); x.globalAlpha = 1; sk(x);
    for (let i = 0; i < 5; i++) stroke(x, K.B[0], 0.9, [[59 + i * 2, 40 - i * 4.6], [64.4 + i * 1.9, 39.6 - i * 4.8], [69 + i * 1.7, 35 - i * 4.8]], 0.8);
    for (const [a, b, c, d, e, f] of [[30, 34, 36, 44, 34, 52], [52, 30, 58, 40, 55, 49]] as const) stroke(x, K.B[0], 1, [[a, b], [c, d], [e, f]], 0.6); } });     // loose neck folds
  x.save(); x.translate(74, 12.6); x.rotate(-0.12); x.scale(1.02, 1.02);
  part(x, poly([[3, 1.6], [25, 0.6], [22, 8], [5, 5.6]]), ['#140406', '#1c0608', '#24080a', '#2c0a0c', '#340c10', '#3c1014'], { line: false, flat: true });
  x.save(); x.rotate(0.34);
  part(x, tubeLoop([[-1, 1.6], [10, 2.2], [22, 2], [24.6, 3], [22, 5], [11, 6.2], [1, 6.4]]), K.BL, { lw: 0.7, fn: sk });
  x.restore();
  part(x, tubeLoop([[-4, -4.4], [2, -6.4], [9, -6], [17, -4.2], [24, -2.6], [27.6, -0.6], [27, 1.6], [20, 2], [10, 2.4], [2, 3.6], [-4, 3]]), K.B, { lw: 0.7, fn: sk });
  for (let i = 0; i < 6; i++) tri(x, '#fbf7ea', 12 + i * 2.3 - 0.8, 2.2 - i * 0.08, 12 + i * 2.3 + 0.8, 2.2 - i * 0.08, 12 + i * 2.3, 4 - i * 0.08);
  for (const dx of [14, 20]) line(x, '#d8ecf4', 0.8, dx, 3.6, dx + 0.8, 8.6);
  for (const [a, b] of [[38, 2.6], [37, 9.6]] as const) { line(x, '#6a4a04', 2.6, 22, 4.6, 31.6, 5.4); line(x, '#f8d430', 1.9, 22, 4.6, 31.6, 5.4); line(x, '#6a4a04', 2.3, 31.6, 5.4, a, b); line(x, '#f8d430', 1.6, 31.6, 5.4, a, b); }
  dot(x, '#0c0a08', 25, -0.9, 0.9, 0.7); stroke(x, K.B[0], 1.6, [[5, -4.2], [9.4, -4.8], [13.4, -3.2]]); dot(x, '#0c0a08', 9.4, -2.2, 2.4, 2.2); dot(x, '#f0b020', 9.4, -2.2, 1.5, 1.4);
  x.restore();
  leg([[29, 46, 10], [40, 51.6, 7.4], [34, 55.4, 5.8]], K.B); { const P: TubePt[] = [[60, 41, 9], [70, 45, 6.8], [76, 50, 5.4]]; part(x, tube(P, 0.5, 0.6), K.B, { lw: 0.6, fn: sk }); part(x, ell(80, 52, 5.4, 2.8, 0.5), K.B, { lw: 0.5 }); for (let i = 0; i < 4; i++) tri(x, '#0e0a08', 81 + i * 1.3, 50.4 + i * 1.1, 82 + i * 1.3, 49.8 + i * 1.1, 86 + i * 0.6, 54 + i * 1.3); }   // foreleg lifted mid-step, claws spread
}

/** Komodo dragon, version six: seen from above, the way you meet one on a track. The whole animal in one heavy S-curve, four bowed legs splayed wide with long black claws, thick tail sweeping round, broad flat head with both eyes showing and the yellow forked tongue out. */
function komodo6(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), CL = '#0c0806';
  const sk = (x: Ctx) => { pattern(x, K, 'scales', -4, -4, 110, 72, 3); const r = rng(8); for (let i = 0; i < 260; i++) { x.globalAlpha = 0.8; dot(x, r() < 0.45 ? K.B[5] : K.B[0], r() * 100, r() * 66, 0.8); } x.globalAlpha = 1; };
  // a leg: shoulder, elbow, wrist, then the foot turned to face `fa`, five long claws
  const leg = (P: TubePt[], fa: number) => { const e = P[P.length - 1]; part(x, tube(P, 0.6, 0.6), K.D, { lw: 0.65, fn: sk });
    x.save(); x.translate(e[0], e[1]); x.rotate(fa); part(x, ell(2.4, 0, 4.2, 3.4), K.D, { lw: 0.6, fn: sk }); for (let i = -2; i <= 2; i++) tri(x, CL, 4.6, i * 1.5 - 0.7, 4.6, i * 1.5 + 0.7, 9.6 - Math.abs(i) * 0.8, i * 2.3); x.restore(); };
  leg([[21, 41, 5.6], [10, 43, 4.4], [5, 36, 3.6]], -1.45);       // outer hind leg
  leg([[23, 38, 5.6], [34, 43, 4.4], [39, 37, 3.6]], -1.1);       // inner hind leg
  leg([[55, 15, 5.2], [51, 6.6, 4], [58, 3.6, 3.3]], -0.15);      // far foreleg
  leg([[55, 24, 5.2], [53, 34, 4], [61, 37, 3.3]], 0.2);          // near foreleg
  const spine: TubePt[] = [[88, 49, 1.1], [77, 55.6, 2.6], [62, 58.6, 4], [45, 57.6, 5.2], [30, 52.6, 6.4], [20, 44, 7.8], [19, 34, 9.6], [27, 25, 11], [39, 20, 10.6], [51, 19, 9.2], [61, 20, 7.2], [69, 22, 6]];
  part(x, tube(spine, 0.7, 0.6), K.B, { soft: 1.4, fn: x => { sk(x);
    x.globalAlpha = 0.55; stroke(x, K.B[0], 2.2, spine.map(p => [p[0], p[1]] as Pt)); x.globalAlpha = 0.8;                                      // dark ridge down the back
    for (let i = 1; i < 5; i++) { const p = spine[i], q = spine[i + 1], n = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[1] - p[1]) / n, uy = -(q[0] - p[0]) / n; line(x, K.BL[4], 1.5, p[0] - ux * p[2], p[1] - uy * p[2], p[0] + ux * p[2], p[1] + uy * p[2]); }   // pale tail rings
    for (let i = 0; i < 4; i++) stroke(x, K.B[0], 1, [[58 + i * 3, 13.6 + i * 0.5], [59.6 + i * 3, 20 + i * 0.5], [58 + i * 3, 26.4 + i * 0.5]], 0.8); x.globalAlpha = 1; } });   // neck folds
  x.save(); x.translate(70, 22.4); x.rotate(0.2);
  for (const [a, b] of [[34, -3.4], [34.6, 3]] as const) { line(x, '#6a4a04', 2.6, 20, 0, 28, 0); line(x, '#f8d430', 1.8, 20, 0, 28, 0); line(x, '#6a4a04', 2.2, 28, 0, a, b); line(x, '#f8d430', 1.5, 28, 0, a, b); }
  part(x, tubeLoop([[-4, -5.4], [3, -6.6], [11, -5.6], [18, -3.6], [23, -1.6], [24, 0], [23, 1.6], [18, 3.6], [11, 5.6], [3, 6.6], [-4, 5.4]]), K.B, { lw: 0.7, soft: 1.2, fn: x => { sk(x); x.globalAlpha = 0.6; line(x, K.B[0], 1.4, -2, 0, 14, 0); x.globalAlpha = 1; } });
  for (const sy of [-1, 1]) { stroke(x, K.B[0], 1.5, [[5, sy * 5.6], [9, sy * 5.2], [13, sy * 3.8]]); dot(x, CL, 9, sy * 3.9, 2, 1.7); dot(x, '#f0b020', 9, sy * 3.9, 1.3, 1.1); dot(x, CL, 9.3, sy * 3.9, 0.5, 0.9); dot(x, CL, 21, sy * 1.4, 0.7, 0.6); }
  x.restore();
}

/** Komodo dragon, version seven: the prowl. Carried high on four clearly bowed legs with long black claws, heavy shoulders, loose folded neck, flat head slung low and forward with the yellow forked tongue flicking, thick banded tail curving up behind. */
function komodo7(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), CL = '#0c0806';
  const sk = (x: Ctx) => { pattern(x, K, 'scales', -4, 0, 116, 66, 3); const r = rng(8); for (let i = 0; i < 200; i++) { x.globalAlpha = 0.8; dot(x, r() < 0.45 ? K.B[5] : K.B[0], r() * 108, 14 + r() * 46, 0.8); } x.globalAlpha = 1; };
  const leg = (P: TubePt[], R: string[]) => { const e = P[P.length - 1]; part(x, tube(P, 0.6, 0.6), R, { lw: 0.65, fn: sk }); part(x, ell(e[0] + 3, 58.2, 5.2, 2.2), R, { lw: 0.55 }); for (let i = 0; i < 4; i++) tri(x, CL, e[0] + i * 2.2 - 0.4, 57.2, e[0] + i * 2.2 + 1.3, 57.6, e[0] + i * 2.2 + 3.8, 60.6); };
  leg([[37, 41, 5.2], [45, 48, 4], [40, 55, 3.2]], K.D); leg([[64, 38, 5], [71, 46, 3.8], [74, 55, 3.1]], K.D);
  const spine: TubePt[] = [[14, 17, 1.3], [7, 22, 2.6], [4, 31, 3.8], [7, 40, 5], [15, 45, 6.2], [25, 44.6, 7.4], [35, 41, 9.4], [46, 37.6, 10.2], [56, 36, 9.6], [64, 35, 7.8], [71, 36, 6.4], [76, 38.6, 5.6]];
  part(x, tube(spine, 0.6, 0.6), K.B, { soft: 1.35, fn: x => { x.globalAlpha = 0.85; part(x, tube(spine.slice(4).map(p => [p[0] + 1, p[1] + p[2] * 0.72, p[2] * 0.4] as TubePt), 0.5, 0.6), K.BL, { line: false, flat: true }); x.globalAlpha = 0.55; part(x, tube(spine.map(p => [p[0], p[1] - p[2] * 0.6, p[2] * 0.42] as TubePt), 0.5, 0.6), K.D, { line: false, flat: true }); x.globalAlpha = 1; sk(x);
    x.globalAlpha = 0.75; for (let i = 1; i < 6; i++) { const p = spine[i]; line(x, K.D[0], 1.5, p[0] - p[2], p[1] - 1, p[0] + p[2], p[1] + 1); }                                // dark tail bands
    for (let i = 0; i < 5; i++) stroke(x, K.B[0], 1, [[61 + i * 2.8, 29 + i * 0.5], [63 + i * 2.8, 36 + i * 0.6], [61.6 + i * 2.8, 42.6 + i * 0.6]], 0.8);                       // loose neck folds
    stroke(x, K.B[0], 1.1, [[52, 30], [49, 38], [52, 45]]); stroke(x, K.B[0], 1.1, [[36, 34], [32, 41], [35, 47]]); x.globalAlpha = 1; } });
  x.save(); x.translate(77, 39); x.rotate(0.3); x.scale(0.92, 0.92);
  part(x, poly([[4, 1.6], [24, 0.8], [22, 5.6], [6, 4.6]]), ['#140406', '#1c0608', '#24080a', '#2c0a0c', '#340c10', '#3c1014'], { line: false, flat: true });
  x.save(); x.rotate(0.2);
  part(x, tubeLoop([[-1, 1.6], [10, 2.2], [22, 2], [24.6, 3], [22, 5], [11, 6.2], [1, 6.4]]), K.BL, { lw: 0.7, fn: sk });
  x.restore();
  part(x, tubeLoop([[-4, -4.4], [2, -6.4], [9, -6], [17, -4.2], [24, -2.6], [27.6, -0.6], [27, 1.6], [20, 2], [10, 2.4], [2, 3.6], [-4, 3]]), K.B, { lw: 0.7, fn: sk });
  for (let i = 0; i < 5; i++) tri(x, '#fbf7ea', 13 + i * 2.4 - 0.8, 2.1 - i * 0.06, 13 + i * 2.4 + 0.8, 2.1 - i * 0.06, 13 + i * 2.4, 3.7 - i * 0.06);
  for (const [a, b] of [[35, 6.6], [32.6, 11]] as const) { line(x, '#6a4a04', 2.6, 23, 3.4, 30, 6); line(x, '#f8d430', 1.9, 23, 3.4, 30, 6); line(x, '#6a4a04', 2.3, 30, 6, a, b); line(x, '#f8d430', 1.6, 30, 6, a, b); }
  dot(x, CL, 25, -0.9, 0.9, 0.7); stroke(x, K.B[0], 1.7, [[5, -4.2], [9.4, -4.9], [13.6, -3.2]]); dot(x, CL, 9.4, -2.2, 2.4, 2.2); dot(x, '#f0b020', 9.4, -2.2, 1.5, 1.4); dot(x, CL, 9.7, -2.2, 0.6, 1.1);
  x.restore();
  leg([[31, 43, 6.6], [39, 50, 5], [33, 55.6, 4]], K.B); leg([[57, 40, 6.2], [52, 49, 4.8], [57, 55.6, 3.9]], K.B);
}

/** Galápagos giant tortoise, version two: bolder plates, a clear face, and a mouthful of leaves. */
function tortoise2(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), SKIN = ramp('#5e5a4c'), leg = (px: number, R: string[]) => { part(x, tube([[px, 48, 5.6], [px + 0.6, 57.4, 5.2]], 0.5, 0.5), R, { lw: 0.55, fn: x => { const r = rng(px); for (let i = 0; i < 30; i++) { dot(x, R[1], px - 6 + r() * 12, 46 + r() * 14, 1, 0.8); dot(x, R[4], px - 6 + r() * 12, 46 + r() * 14, 0.5, 0.4); } } }); for (let i = 0; i < 4; i++) dot(x, '#e4dcc4', px - 3.6 + i * 2.6, 59.3, 1, 1.1); };
  leg(38, dark(SKIN, 0.72)); leg(64, dark(SKIN, 0.72));
  part(x, tube([[25, 47, 2.2], [20, 50.6, 1.1]], 0.8, 0.4), SKIN, { lw: 0.4 });
  part(x, tube([[66, 45, 5], [73, 37, 3.9], [78, 28.6, 3.5], [81, 23.6, 3.4]], 0.6, 0.4), SKIN, { lw: 0.55, fn: x => { for (let i = 0; i < 8; i++) stroke(x, SKIN[0], 0.55, [[65.6 + i * 2.1, 44 - i * 3], [70.6 + i * 2, 45 - i * 3]], 0.8); } });
  part(x, tubeLoop([[78, 24], [83, 19.6], [90, 20], [94, 23.6], [92.4, 27.6], [85, 29], [79, 28]]), SKIN, { lw: 0.55 }); stroke(x, SKIN[0], 0.7, [[93.6, 25], [89, 25.8], [85, 25]]);
  eye(x, 87.6, 22.6, 1.25 * K.er, SKIN[0], '#1c1612'); dot(x, SKIN[0], 92.6, 22.6, 0.4);
  for (const [a, b, c, d] of [[93, 25.6, 99, 22], [93, 26, 99.6, 27.6], [93, 26, 97, 31]] as const) part(x, tubeLoop([[a, b], [(a + c) / 2 + 1, (b + d) / 2 - 1.6], [c, d], [(a + c) / 2 - 0.6, (b + d) / 2 + 1.4]]), GREENR, { lw: 0.4 });   // a mouthful of leaves
  part(x, tubeLoop([[22, 50], [24, 38], [32, 26.6], [45, 20.6], [58, 22], [68, 30.6], [72, 42], [73, 50], [61, 53], [35, 53]]), K.B, { soft: 1.4, fn: x => {
    for (const [cx, cy, rx, ry] of [[32, 41.6, 5.4, 7], [43, 37.6, 5.8, 9], [54.6, 37.4, 5.8, 9.2], [65, 41, 5, 7.4], [38, 27, 5.4, 3.4], [49, 23.6, 5.8, 3.2], [60, 26.4, 5.2, 3.4]] as const) { x.globalAlpha = 0.55; dot(x, K.B[5], cx, cy, rx * 0.8, ry * 0.8); x.globalAlpha = 1; ring(x, K.B[0], 1.2, cx, cy, rx, ry); ring(x, K.B[1], 0.6, cx, cy, rx * 0.62, ry * 0.62); ring(x, K.B[1], 0.5, cx, cy, rx * 0.3, ry * 0.3); }
    line(x, K.B[0], 1, 22, 47.6, 73, 47.6); for (let i = 0; i < 10; i++) line(x, K.B[0], 0.7, 26 + i * 5, 47.6, 25.4 + i * 5, 53.4); } });
  leg(31, SKIN); leg(61, SKIN);
}

/** Green sea turtle seen from above its shoulder, front flippers spread like wings in mid-stroke. */
function seaTurtle2(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), SK = K.A, PALE = '#f2ecc8', plates = (x: Ctx, x0: number, y0: number, w: number, h: number, sd: number, big = 1) => { const r = rng(sd); for (let i = 0; i < w * h / (9 * big); i++) { const px = x0 + r() * w, py = y0 + r() * h, rr = (1 + r() * 0.9) * big; dot(x, PALE, px, py, rr + 0.45, rr * 0.8 + 0.45, r() * 3); dot(x, SK[2], px, py, rr, rr * 0.8, r() * 3); } };
  const flip = (P: Pt[], R: string[], sd: number) => part(x, tubeLoop(P), R, { lw: 0.55, soft: 1.1, fn: x => { const xs = P.map(p => p[0]), ys = P.map(p => p[1]); x.fillStyle = PALE; x.fillRect(-20, -20, 140, 110); plates(x, Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), sd, 1.7); } });
  flip([[57, 26], [62, 15], [59, 5], [54.6, 1], [52, 4], [54, 13], [50, 23]], dark(SK, 0.8), 3);                                                                       // far front flipper, raised
  flip([[27, 31], [19, 26.6], [13, 27.6], [15, 31], [22, 34]], dark(SK, 0.8), 5); flip([[27, 42], [19, 46.6], [12.6, 46], [15, 42], [22, 39]], SK, 6);               // rear flippers
  part(x, tube([[66, 36, 4.8], [75, 36, 4.2]], 0.6, 0.4), SK, { lw: 0.5, fn: x => { x.fillStyle = PALE; x.fillRect(60, 28, 20, 16); plates(x, 62, 30, 16, 12, 7); } });
  const shell: Pt[] = [[22, 36.4], [29, 27], [41, 21.6], [55, 22], [65.4, 28], [69.6, 36], [65.4, 44.4], [55, 50], [41, 50.6], [29, 45.6]];
  part(x, tubeLoop(shell), K.B, { soft: 1.4, lw: 0.7, fn: x => {
    const cx = [30, 39.6, 49, 58, 65.6], top = [30.6, 28.6, 28, 29, 31.6], bot = [42, 44, 44.6, 43.6, 41];
    for (let i = 0; i < 5; i++) { const mx = i < 4 ? (cx[i] + cx[i + 1]) / 2 : 68; for (let k = -5; k <= 5; k++) { x.globalAlpha = 0.55; line(x, k % 2 ? K.B[5] : K.B[1], 0.5, cx[i], 36.2, cx[i] + k * 1.1, top[i] + 1); line(x, k % 2 ? K.B[5] : K.B[1], 0.5, cx[i], 36.2, cx[i] + k * 1.1, bot[i] - 1);
        line(x, K.B[1], 0.45, cx[i], top[i] - 1, cx[i] + k * 1.2, top[i] - 8); line(x, K.B[1], 0.45, cx[i], bot[i] + 1, cx[i] + k * 1.2, bot[i] + 8); } x.globalAlpha = 1; void mx; }
    for (let i = 0; i < 5; i++) { x.globalAlpha = 0.6; dot(x, K.B[5], cx[i] + 0.4, 36, 3, 4); dot(x, K.B[5], cx[i], top[i] - 4.6, 3, 2.6); dot(x, K.B[5], cx[i], bot[i] + 4.6, 3, 2.6); } x.globalAlpha = 1;
    const seam = (P: Pt[]) => { stroke(x, K.B[0], 2, P); };
    seam(cx.map((v, i) => [v - 4.6, top[i] + (i === 0 ? 2 : 0)] as Pt).concat([[69, 33]])); seam(cx.map((v, i) => [v - 4.6, bot[i] - (i === 0 ? 2 : 0)] as Pt).concat([[69, 39.6]]));
    for (let i = 1; i < 5; i++) { seam([[cx[i] - 4.6, top[i]], [cx[i] - 5.4, 36], [cx[i] - 4.6, bot[i]]]); seam([[cx[i] - 4.6, top[i]], [cx[i] - 3, 18]]); seam([[cx[i] - 4.6, bot[i]], [cx[i] - 3, 54]]); }
    x.save(); x.translate(46, 36.2); x.scale(0.87, 0.84); x.translate(-46, -36.2); stroke(x, K.B[0], 1.7, [...shell, shell[0]]); x.restore(); } });
  part(x, tubeLoop([[73, 31], [80, 30], [86.6, 32.4], [90, 36], [86.6, 39.8], [80, 42], [73, 41]]), SK, { lw: 0.6, fn: x => { x.fillStyle = PALE; x.fillRect(70, 28, 22, 16); plates(x, 72, 29.6, 18, 13, 9, 1.7); } });
  stroke(x, SK[0], 0.6, [[90, 37], [86.6, 38.4], [83, 38]]); eye(x, 83.6, 33.6, 1.9 * K.er, SK[0], '#2a2418');
  flip([[60, 46.6], [67.6, 54], [70.6, 64], [67.6, 69.6], [63.6, 68], [61, 58], [53.6, 49.6]], SK, 11);                                                                // near front flipper, sweeping down
}

/** Therizinosaurus standing tall: a shaggy pot-bellied giant holding out three scythe claws as long as a person on each hand. */
function theri2(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), SC = ['#14100c', '#2e261e', '#4c4034', '#6c5e4c', '#948468', '#c8b894'];
  const shag = (x: Ctx) => { const r = rng(5); for (let i = 0; i < 420; i++) { const px = r() * 100, py = r() * 62; x.globalAlpha = 0.75; line(x, r() < 0.5 ? K.B[1] : K.B[5], 0.5, px, py, px - 1.2, py + 3.2); } x.globalAlpha = 1; };
  const claws = (hx: number, hy: number, a: number, R: string[]) => { for (const d of [0.55, 0.1, -0.35]) { const b = a + d, mx = hx + Math.cos(b) * 9, my = hy + Math.sin(b) * 9, tx = hx + Math.cos(b + 0.34) * 19, ty = hy + Math.sin(b + 0.34) * 19; part(x, tube([[hx, hy, 1.9], [mx, my, 1.6], [tx, ty, 0.2]], 0.3, 0.3), R, { lw: 0.5 }); } };
  part(x, tube([[52, 24, 3.2], [61, 26, 2.6], [70, 20, 2.3]], 0.5, 0.4), K.D, { lw: 0.5, fn: shag }); claws(70, 20, 0.5, dark(SC, 0.85));                                       // far arm, raised
  part(x, tube([[40, 42, 5], [44, 51, 3.4], [41, 57.4, 2.6]], 0.5, 0.4), K.D, { lw: 0.5, fn: shag }); part(x, ell(43.6, 58.9, 4.6, 1.6), K.D, { lw: 0.4 });
  part(x, tube([[14, 46, 1.2], [22, 44, 3.6], [30, 41, 6]], 0.6, 0.5), K.B, { lw: 0.5, fn: shag }); for (let i = 0; i < 8; i++) tri(x, K.B[2], 13 + i * 2.2, 47 - i * 0.5, 15.2 + i * 2.2, 46.6 - i * 0.5, 11 + i * 2.2, 51.6 - i * 0.4);
  const spine: TubePt[] = [[28, 42, 7], [36, 41, 10.6], [44, 35.6, 11.6], [50, 27, 9.4], [54, 19, 5.6], [57, 11, 4], [61, 5, 3.4]];
  part(x, tube(spine, 0.5, 0.6), K.B, { soft: 1.4, fn: x => { x.globalAlpha = 0.8; part(x, tube([[38, 46, 5], [46, 40, 6], [52, 30, 4.6], [55.6, 20, 2.6]], 0.6, 0.6), K.BL, { line: false, flat: true }); x.globalAlpha = 1; shag(x); } });
  for (let i = 0; i < 9; i++) tri(x, K.A[2], 49.6 + i * 1, 22 - i * 2, 51.4 + i * 1, 23 - i * 2, 46.4 + i * 1, 21 - i * 2.1);                                                       // a mane of long feathers down the neck
  part(x, tubeLoop([[58.6, 2], [63.6, -1.6], [70, -2], [76, 0.6], [79.6, 3.6], [76, 6], [70, 6.6], [63, 7.6], [59, 6.6]]), K.B, { lw: 0.55, fn: shag });
  part(x, tubeLoop([[73.6, 0.4], [80, 3.6], [74.6, 5.8]]), SC, { lw: 0.4 }); stroke(x, K.B[0], 0.5, [[78.6, 4.2], [73, 4.6], [69, 4.2]]); eye(x, 69.6, 1.6, 1.15 * K.er, K.B[0], '#d8a030');
  part(x, tube([[42, 43, 6.6], [48, 51.6, 4.3], [44.6, 57.2, 3]], 0.5, 0.4), K.B, { lw: 0.5, fn: shag }); part(x, ell(47.6, 58.9, 5.2, 1.7), K.B, { lw: 0.4 }); nails(x, 48, 59, 4, 2.4, 1.7);
  part(x, tube([[52, 27, 3.8], [59, 35, 3], [68, 33, 2.6]], 0.5, 0.4), K.B, { lw: 0.5, fn: shag }); claws(68, 33, 0.72, SC);                                                          // near arm
  for (let i = 0; i < 6; i++) tri(x, K.B[2], 53.6 + i * 2, 33 + (i < 3 ? i : 5 - i) * 0.9, 55.6 + i * 2, 33 + (i < 3 ? i : 5 - i) * 0.9, 52.6 + i * 2, 39.6 + (i < 3 ? i : 5 - i) * 0.6);
}

/** Corpse flower: one great pleated bell, green outside and deep maroon within, wrapped around a tall pale spire. */
function corpse2(x: Ctx, st: number, s: Spec) {
  if (st < 2) return HP.extra(x, st, s);
  const K = kit(st, s), GR = ramp('#7aa052'), SP = K.A, MAR = K.B, rimY = 27, rx = 24, ry = 3.8;
  part(x, poly([[22, 61], [32, 58.4], [50, 57.6], [68, 58.4], [78, 61]]), SOIL, { lw: 0.5 });
  part(x, tube([[50, 60, 4], [50, 52, 3.6]], 0.3, 0.3), GR, { lw: 0.5, fn: x => { const r = rng(4); for (let i = 0; i < 22; i++) dot(x, '#eef4d0', 46 + r() * 8, 51 + r() * 9, 0.7); } });
  const rim = (k: number, dy: number, half: boolean): Pt[] => Array.from({ length: half ? 13 : 25 }, (_, i) => { const a = (half ? 0 : Math.PI) + (i / (half ? 12 : 24)) * (half ? Math.PI : Math.PI * 2), w = 1 + (i % 2 ? 0.07 : -0.03); return [50 + Math.cos(a) * rx * k * w, rimY + dy + Math.sin(a) * ry * k * w] as Pt; });
  part(x, tubeLoop(rim(1, 0, false)), MAR, { lw: 0.6, fn: x => { for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; line(x, i % 2 ? MAR[1] : MAR[5], 0.6, 50, rimY + 3, 50 + Math.cos(a) * rx, rimY + Math.sin(a) * ry); } } });   // the open mouth of the bell: maroon inside
  part(x, tube([[50, 36, 4.6], [50, 22, 4], [50.6, 6, 2.9], [51, -5, 1.6]], 1, 0.3), SP, { soft: 1.2, fn: x => { const r = rng(6); for (let i = 0; i < 80; i++) { x.globalAlpha = 0.6; dot(x, r() < 0.5 ? SP[1] : SP[5], 45 + r() * 11, -6 + r() * 44, 0.6, 0.9); } x.globalAlpha = 1; stroke(x, SP[1], 0.5, [[48.4, 34], [48.6, 18], [50, -2]], 0.7); } });   // the spire
  const front = rim(1, 0, true);                                                                                                                                                         // near half of the rim, left to right is reversed
  part(x, tubeLoop([...front, [29, 33], [38, 43], [45, 50], [46.6, 53.4], [53.4, 53.4], [55, 50], [62, 43], [71, 33]]), GR, { soft: 1.3, lw: 0.6, fn: x => { for (let i = 0; i <= 12; i++) { const p = front[i]; stroke(x, i % 2 ? GR[1] : GR[5], 0.9, [[p[0], p[1]], [50 + (p[0] - 50) * 0.62, 40], [50 + (p[0] - 50) * 0.14, 53]], 0.95); } x.globalAlpha = 0.55; for (let k = 0; k < 4; k++) stroke(x, MAR[3], 2.2 - k * 0.4, front.map(q => [q[0], q[1] + 1.4 + k * 1.5] as Pt), 0.5 - k * 0.1); x.globalAlpha = 1; const r = rng(9); for (let i = 0; i < 46; i++) { x.globalAlpha = 0.75; dot(x, '#f2f6d6', 28 + r() * 44, 32 + r() * 20, 0.5); } x.globalAlpha = 1; } });   // outside of the bell
  stroke(x, MAR[2], 1.3, front); stroke(x, MAR[4], 0.5, front, 0.8);                                                                                                                      // the frilled lip, edged maroon
}

/** Basilosaurus coiled like the sea serpent it was once taken for, long jaws open on two kinds of teeth. */
function basilo2(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s);
  part(x, tubeLoop([[6, 31], [0, 23.6], [-5, 22], [-1.4, 29.6], [-6, 36.6], [0.6, 37.4]]), K.D, { lw: 0.55 });                                                                            // fluke
  part(x, tubeLoop([[62, 52], [58, 60], [52, 64], [54.6, 56], [58, 51]]), K.D, { lw: 0.5 });
  const spine: TubePt[] = [[4, 30.6, 1.8], [10, 24.6, 3.6], [18, 20.6, 5.6], [28, 22, 7.4], [36, 30, 8.8], [42, 40, 9.8], [50, 47, 10.6], [60, 48, 11], [69, 43, 10.2], [76, 35.6, 8.6], [80, 29.6, 7.2]];
  part(x, tube(spine, 0.6, 0.5), K.B, { soft: 1.4, fn: x => { part(x, tube(spine.map(p => [p[0] + p[2] * 0.2, p[1] + p[2] * 0.62, p[2] * 0.5] as TubePt), 0.6, 0.5), K.BL, { line: false, flat: true }); pattern(x, K, 'none', -6, 10, 90, 60, 5);
    const r = rng(17); for (let i = 0; i < 16; i++) { const px = 10 + r() * 66, py = 18 + r() * 32; x.globalAlpha = 0.55; line(x, K.B[5], 0.5, px, py, px + 2 + r() * 3, py + (r() - 0.5) * 2.4); } x.globalAlpha = 1; } });
  turn(x, 80, 26.6, -0.2, 1.5, () => {
    x.save(); x.translate(0, 2.6); x.rotate(0.42); x.translate(0, -2.6);
    part(x, tubeLoop([[-2, 2.4], [7, 2.6], [15, 2.4], [22, 2], [20.4, 4.6], [12, 6], [1, 6.4]]), K.BL, { lw: 0.5 });
    for (let i = 0; i < 4; i++) tri(x, '#f6f1e2', 19.6 - i * 2.2, 2.3, 20.8 - i * 2.2, 2.3, 20.2 - i * 2.2, -0.4); for (let i = 0; i < 4; i++) tri(x, '#f6f1e2', 10.4 - i * 2.2, 2.6, 12.2 - i * 2.2, 2.6, 11.3 - i * 2.2, 0.9);
    x.restore();
    part(x, tubeLoop([[0, 1.6], [22, 0.6], [19, 8.6], [2, 5]]), MOUTH, { line: false, flat: true });
    part(x, tubeLoop([[-4, -5.6], [3, -6.6], [9, -5], [16, -2.8], [22.4, -0.8], [23.4, 1], [16, 1.7], [8, 1.7], [-1, 3]]), K.B, { lw: 0.55 });
    for (let i = 0; i < 4; i++) tri(x, '#fffaf0', 21.4 - i * 2.3, 1.2, 22.6 - i * 2.3, 1.2, 21.8 - i * 2.3, 4.2); for (let i = 0; i < 4; i++) tri(x, '#fffaf0', 11.6 - i * 2.2, 1.6, 13.6 - i * 2.2, 1.6, 12.6 - i * 2.2, 3.6);
    dot(x, K.B[0], 19.6, -1.2, 0.5, 0.3); eye(x, 3.6, -2.6, 1.2 * K.er, K.B[0], '#2a2620'); });
  part(x, tubeLoop([[66, 49], [64, 58.6], [58.6, 64.6], [59, 56.6], [61.6, 50]]), K.B, { lw: 0.55 });                                                                                     // flipper
  part(x, tube([[40, 46, 1.4], [37, 50.6, 0.9], [38.6, 53.6, 0.5]], 0.6, 0.3), K.B, { lw: 0.4 });                                                                                         // the tiny hind leg
  for (let i = 0; i < 6; i++) tri(x, K.B[1], 16 + i * 2.6, 16.6 + Math.abs(i - 1) * 0.5, 18.4 + i * 2.6, 16.4 + Math.abs(i - 1) * 0.5, 16.6 + i * 2.6, 14.4 + Math.abs(i - 1) * 0.5);
}

/** Great white shark breaching: the whole animal launched up out of the sea, jaws wide. */
let BIG = false;
/** Great white shark, third design: the close-up. The same breaching shark seen from nearer, only its front half clear of the water, so the head and jaws are big enough to carry real teeth. */
function gws3(x: Ctx, st: number, s: Spec) { BIG = true; try { gws2(x, st, s); } finally { BIG = false; } }
function gws2(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), WH = K.BL, FOAM = ['#6aa2c4', '#8ec0dc', '#b4daee', '#d4ecf8', '#eaf6fc', '#ffffff'];
  if (BIG) { x.save(); x.beginPath(); x.rect(-60, -80, 220, 144.6); x.clip(); x.translate(74.8, -0.6); x.scale(1.7, 1.7); x.translate(-74.8, 0.6); }   // the close-up: only the front half clears the water
  x.save(); x.translate(50, 29); x.rotate(-0.9); x.translate(-50, -36);
  fan(x, K.D, [[19, 36], [13, 27], [5, 14.6], [8.6, 27], [11.6, 36], [8.6, 44.6], [5, 55], [13, 45]]);
  fan(x, K.D, [[29, 31], [27.6, 27.4], [31.6, 30.4]]); fan(x, K.D, [[30, 40.6], [28, 44.6], [33, 41.6]]); fan(x, K.D, [[44, 44.6], [40, 50.6], [47, 46.4]]);
  fan(x, K.D, [[62, 44], [57, 54.6], [53, 63.6], [56, 51], [58, 44]]);
  fan(x, K.B, [[51, 24], [44, 23.6], [49, 12.4], [52.6, 8], [54.4, 14], [58.6, 23.4]]);
  const spine: TubePt[] = [[14, 36, 1.9], [24, 36, 4.6], [38, 35.4, 9.4], [52, 35, 12.2], [64, 35.4, 12], [74, 36, 9.8], [82, 36.6, 6.6], [88.6, 37, 3.4]];
  part(x, tube(spine, 1, 0.5), K.B, { soft: 1.3, fn: x => { part(x, tube(spine.map(p => [p[0], p[1] + p[2] * 0.66, p[2] * 0.5] as TubePt), 1, 0.5), WH, { line: false, flat: true }); pattern(x, K, 'none', 10, 20, 94, 50, 5);
    for (let i = 0; i < 5; i++) stroke(x, K.B[0], 0.8, [[66.6 - i * 2.2, 29], [65.4 - i * 2.2, 35.6], [66.8 - i * 2.2, 42]], 0.9);
    for (const [a, b, c, d] of [[30, 30, 37, 33], [46, 28, 50, 33], [40, 36, 45, 34.6], [57, 27.6, 60, 30.6]] as const) { x.globalAlpha = 0.7; line(x, K.B[5], 0.5, a, b, c, d); } x.globalAlpha = 1; } });
  // the jaws: a dark wedge opening under the pointed snout, the lower jaw swung down, a full row of teeth on each
  const GAPE = ramp('#3a0c12'), LIVE = !BIG; // 'live' = the jaws as released in 3.0.2
  if (BIG) { // close-up jaws: a shorter mouth, and teeth two pixels broad with a pixel of dark between, upper and lower rows interlocking
    part(x, poly([[67, 43.6], [76, 41.6], [87.6, 40.2], [86.4, 44], [82, 48.6], [74, 47.6], [67.6, 45.6]]), GAPE, { lw: 0.6, flat: true });
    part(x, tube([[63, 46, 3.2], [71, 48.2, 2.9], [77.6, 49.8, 2.2], [82.6, 50.6, 1.4]], 0.9, 0.3), WH, { lw: 0.6 });
    for (let i = 0; i < 5; i++) { const tx = 69.6 + i * 4.2, ty = 43.1 - i * 0.5; tri(x, '#ffffff', tx - 1.4, ty, tx + 1.4, ty - 0.2, tx, ty + 3); }
    for (let i = 0; i < 4; i++) { const tx = 71.7 + i * 4.2, ty = 47 + i * 0.5; tri(x, '#ffffff', tx - 1.4, ty, tx + 1.4, ty + 0.2, tx, ty - 2.8); }
  } else {
  part(x, poly(LIVE ? [[64, 43.4], [75, 41.4], [87.6, 40.2], [86, 44], [82, 49.4], [73, 47.4], [65, 45.4]] : [[64, 43.4], [75, 41.4], [87.6, 40.2], [86, 43.4], [82, 48.4], [73, 46.6], [65, 45]]), GAPE, { lw: 0.6, flat: true });
  part(x, tube(LIVE ? [[61, 46.4, 3.2], [70, 48.4, 2.9], [77, 50.2, 2.2], [82, 51.2, 1.4]] : [[61, 45.6, 3.2], [70, 47.6, 2.9], [77, 49.4, 2.2], [82, 50.4, 1.4]], 0.9, 0.3), WH, { lw: 0.6 });
  stroke(x, '#c8686e', 1.1, [[66, 43.2], [76, 41.4], [87, 40.2]]);
  for (let i = 0; i < 6; i++) { const tx = 68.4 + i * 3.4, ty = 42.6 - i * 0.44; tri(x, '#ffffff', tx - 1.7, ty, tx + 1.7, ty - 0.2, tx + 0.3, ty + 4.4); }
  for (let i = 0; i < 5; i++) { const tx = 68.6 + i * 3, ty = (LIVE ? 46 : 45.2) + i * 0.62; tri(x, '#ffffff', tx - 1.5, ty, tx + 1.5, ty + 0.3, tx + 0.4, ty - 2.9); } }
  dot(x, K.B[0], 89, 36.4, 0.6, 0.4); dot(x, '#08080c', 79.6, 32.6, 2.1, 2.1); dot(x, '#ffffff', 78.9, 31.9, 0.7);
  fan(x, K.B, [[64, 44.6], [59, 55], [52, 66], [55.6, 52], [59, 45]]);
  x.restore(); if (BIG) x.restore();
  // the sea it bursts from: spray thrown up around the body, a broken wave surface, falling drops
  const SEA = ['#0e2c4a', '#1c4c78', '#2c6ea0', '#4a94c4', '#86c0e0', '#c8e6f6'], r = rng(21);
  for (const [bx, w, h, lean] of (BIG ? [[6, 5, 18, -5], [15, 6, 27, -4], [24, 5, 15, -2], [52, 5, 13, 3], [60, 6, 22, 5], [68, 5, 13, 7], [0, 4, 10, -6], [75, 4, 8, 8]] : [[14, 5, 20, -5], [22, 6, 28, -3], [31, 5, 17, -1], [44, 5, 15, 3], [52, 6, 24, 5], [60, 5, 14, 7], [8, 4, 11, -6], [66, 4, 9, 8]]) as readonly (readonly [number, number, number, number])[])
    part(x, tubeLoop([[bx - w, 67], [bx - w * 0.5 + lean * 0.4, 67 - h * 0.6], [bx + lean, 66 - h], [bx + w * 0.5 + lean * 0.5, 67 - h * 0.5], [bx + w, 67]]), FOAM, { lw: 0.45 });
  const top: Pt[] = Array.from({ length: 19 }, (_, i) => [-2 + i * 4.4, 65.4 + Math.sin(i * 1.9) * 1.7] as Pt);
  part(x, poly([...top, [78, 77], [-2, 77]]), SEA, { lw: 0.5, fn: x => { for (let i = 0; i < 6; i++) stroke(x, SEA[5], 0.6, [[2 + i * 12, 69 + (i % 2)], [7 + i * 12, 68 + (i % 2)], [12 + i * 12, 69.4 + (i % 2)]], 0.8); } });
  stroke(x, '#ffffff', 1.3, top);
  for (let i = 0; i < 18; i++) { const px = 2 + r() * 72, py = 30 + r() * 30; if (BIG ? px > 15 : Math.abs(px - 40 - (60 - py) * 0.9) < 12) continue; dot(x, '#16385c', px, py, 1.25 + r() * 0.5); dot(x, r() < 0.5 ? '#eaf6fc' : '#b4daee', px, py, 0.8 + r() * 0.5); }
}

export const PLANS: Record<string, (x: Ctx, st: number, s: Spec) => void> = { dunk, coel, eel, piranha, ghost, proto, raff, komodo: komodo7, tortoise: tortoise2, ginkgo, saguaro, dragonTree, seaTurtle: seaTurtle2, oak, theri: theri2, corpse: corpse2, basilo: basilo2, gws: (x, st, s) => (SHARK9[+(process.env.SHARKV ?? 0) - 1] ?? gws2)(x, st, s) /* SHARKV=1..9 picks one of the nine proposals; without it, the breach as released */ };
void [komodo, komodo2, komodo3, komodo4, komodo5, komodo6, tortoise, seaTurtle, theri, corpse, basilo, gws];
void [gws3];
