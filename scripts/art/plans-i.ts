// Body plans, part I: organisms drawn one by one from the real animal, where a shared body plan read as generic.
// Each painter draws the adult in full; fishes use the same drawing for the young (the frame scales them), plants and fungi
// keep their earlier sprout and bud stages. All face right; the ground is y = 60, swimmers are centred near y = 36.
import type { Ctx } from './lib';
import { rng } from './lib';
import { tube, poly, ell, tubeLoop, part, stroke, eye, line, dot, tri, ramp, dark, type TubePt, type Pt } from './geom';
import { kit, pattern, type Spec } from './plans-a';
import { plant } from './plans-c';
import { PLANS as HP } from './plans-h';

const BONE = ['#3a3226', '#6a5e48', '#978a6c', '#b8ab8a', '#d4c9a8', '#ece4c8'];
const SOIL = ['#2a1c10', '#4a3620', '#6a5030', '#86683e', '#a08250', '#b89c68'];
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
  const K = kit(st, s), R = K.B, RIM = K.BL, cx = 50, cy = 38, SQ = 0.86;
  part(x, poly([[20, 61], [28, 57.6], [50, 56.4], [72, 57.6], [80, 61]]), SOIL, { lw: 0.5 });
  part(x, tube([[18, 57.6, 1.7], [32, 55.6, 2], [50, 57.4, 1.8], [68, 55.6, 2], [82, 57.6, 1.6]], 0.6, 0.6), BARK, { lw: 0.4 });                                                                     // the vine it lives on
  for (const [bx, by, br] of [[24, 54, 4.4], [78, 54.6, 3.4]] as const) part(x, ell(bx, by, br, br * 0.9), ramp('#6a3a26'), { lw: 0.5, fn: x => { for (let i = -2; i <= 2; i++) stroke(x, '#3a1c12', 0.4, [[bx + i * br * 0.4, by - br], [bx + i * br * 0.55, by], [bx + i * br * 0.3, by + br]], 0.7); } });   // buds, like brown cabbages
  const lobe = (deg: number, seed: number) => { const a = deg * Math.PI / 180, lx = cx + Math.cos(a) * 17.6, ly = cy + Math.sin(a) * 17.6 * SQ, P: Pt[] = [];
    for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2, u = Math.cos(t) * 10.6, v = Math.sin(t) * 10.2 * (1 + 0.06 * Math.sin(t * 3 + seed)); P.push([lx + u * Math.cos(a) - v * Math.sin(a), ly + (u * Math.sin(a) + v * Math.cos(a)) * SQ]); }
    part(x, tubeLoop(P), R, { soft: 1.5, lw: 0.75, fn: x => { const r = rng(seed); for (let i = 0; i < 22; i++) { const px = lx - 9 + r() * 18, py = ly - 8 + r() * 16, rr = 0.9 + r() * 1.1; dot(x, R[1], px + 0.3, py + 0.4, rr + 0.3, rr * 0.8 + 0.3, r() * 3); dot(x, r() < 0.7 ? '#f8dcc0' : '#fff2e2', px, py, rr, rr * 0.8, r() * 3); } } }); };
  lobe(-90, 2); lobe(-162, 4); lobe(-18, 6); lobe(126, 8); lobe(54, 10);
  part(x, ell(cx, cy, 11.6, 11.6 * SQ), RIM, { lw: 0.7, fn: x => { const r = rng(15); for (let i = 0; i < 30; i++) dot(x, '#fff0e0', cx - 11 + r() * 22, cy - 10 + r() * 20, 0.45 + r() * 0.4); } });      // the raised collar
  part(x, ell(cx, cy + 0.4, 7.4, 7.4 * SQ), ['#120404', '#1e0808', '#2c0c0c', '#3a1010', '#4a1616', '#5a1c1c'], { lw: 0.6, flat: true });                                                             // the bowl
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
  part(x, ell(51.6, 24, 1.3, 1.7), ['#0c0a08', '#14100c', '#1c1610', '#241c14', '#2c2218', '#34281c'], { lw: 0.4, flat: true });                                                                     // a woodpecker's nest hole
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

export const PLANS: Record<string, (x: Ctx, st: number, s: Spec) => void> = { dunk, coel, eel, piranha, ghost, proto, raff, komodo, tortoise, ginkgo, saguaro, dragonTree, seaTurtle, oak, theri, corpse, basilo, gws, hyena };
