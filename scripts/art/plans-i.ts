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
  const K = kit(st, s), R = K.B, RIM = K.BL, cx = 50, cy = 43, SQ = 0.74;
  part(x, poly([[12, 61], [22, 57.6], [50, 56.4], [78, 57.6], [88, 61]]), SOIL, { lw: 0.5 });
  part(x, tube([[10, 58.6, 1.6], [28, 56.6, 1.9], [50, 58.4, 1.7], [74, 56.6, 1.9], [90, 58.6, 1.5]], 0.6, 0.6), BARK, { lw: 0.4 });                                                  // the vine it lives on
  const lobe = (deg: number, seed: number) => { const a = deg * Math.PI / 180, lx = cx + Math.cos(a) * 17.4, ly = cy + Math.sin(a) * 17.4 * SQ, P: Pt[] = [];
    for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2, u = Math.cos(t) * 11.6, v = Math.sin(t) * 12.6 * (1 + 0.05 * Math.sin(t * 3 + seed)); P.push([lx + u * Math.cos(a) - v * Math.sin(a), ly + (u * Math.sin(a) + v * Math.cos(a)) * SQ]); }
    part(x, tubeLoop(P), R, { soft: 1.1, fn: x => { const r = rng(seed); for (let i = 0; i < 34; i++) { x.globalAlpha = 0.9; dot(x, r() < 0.7 ? '#f6d8b8' : '#ffeedd', lx - 11 + r() * 22, ly - 9 + r() * 18, 0.7 + r() * 1.2, 0.6 + r() * 0.8, r() * 3); } x.globalAlpha = 1; } }); };
  lobe(-90, 2); lobe(-162, 4); lobe(-18, 6); lobe(126, 8); lobe(54, 10);
  part(x, ell(cx, cy, 12.6, 12.6 * SQ), RIM, { lw: 0.55, fn: x => { const r = rng(15); for (let i = 0; i < 26; i++) { x.globalAlpha = 0.8; dot(x, '#fff0e0', cx - 12 + r() * 24, cy - 9 + r() * 18, 0.5 + r() * 0.5); } x.globalAlpha = 1; } });   // the raised collar
  part(x, ell(cx, cy + 0.6, 7.6, 7.6 * SQ), MOUTH, { lw: 0.5, flat: true });                                                                                                         // the bowl
  part(x, ell(cx, cy + 2.4, 5, 2.6), dark(R, 0.6), { lw: 0.35, flat: true }); for (let i = 0; i < 7; i++) { const px = cx - 3.6 + i * 1.2; tri(x, '#e8a070', px - 0.5, cy + 2.2, px + 0.5, cy + 2.2, px, cy - 0.6 - (i % 2) * 0.8); }               // the spiked disc inside
}

export const PLANS: Record<string, (x: Ctx, st: number, s: Spec) => void> = { dunk, coel, eel, piranha, ghost, proto, raff };
