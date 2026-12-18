// Original battle sprites, side views after current reconstructions. Drawn facing right.
import { part, F, shp, shade, mix, rng, sprite, use, type Ctx } from './lib';

type Ramp = Record<string, string[]>;
const young = (R: Ramp, t: number): Ramp => Object.fromEntries(Object.entries(R).map(([k, v]) => [k, v.map(c => (k === 'e' ? c : mix(c, '#f4e8c8', t)))]));
/** scale the head about a pivot: young animals have proportionally bigger heads and eyes */
function head(x: Ctx, px: number, py: number, k: number, draw: () => void) { x.save(); x.translate(px, py); x.scale(k, k); x.translate(-px, -py); draw(); x.restore(); }
const eye = (x: Ctx, cx: number, cy: number, R: Ramp, big: number) => { const { E } = shp(x); F(x, R.b[0]); E(cx, cy, 1.6 + big, 1.3 + big * .8); F(x, R.e[1]); x.fillRect(Math.round(cx - .5), Math.round(cy - .5), 1 + Math.round(big), 1); F(x, R.e[0]); x.fillRect(Math.round(cx + .5), Math.round(cy - .5), 1, 1); };

// ---------- Allosaurus (lipped, palms inward, lacrimal horns) ----------
const RA: Ramp = { b: ['#2a170c', '#55331a', '#7e4c24', '#a86a30', '#cc8a42', '#e8b066'], bl: ['#7a5a36', '#b8956a', '#dcc196', '#f2dfb6'], h: ['#4a140c', '#8a2c1a', '#c24a2c', '#e8784a'], c: ['#3a342c', '#a89c86', '#efe6d0'], e: ['#120a06', '#f0c850'] };
function allo(x: Ctx, st: number) {
  const R = young(RA, [0.18, 0.08, 0][st]), hk = [1.35, 1.15, 1][st], big = [1, 0.5, 0][st];
  const { E, P } = shp(x), D = R.b.map(c => shade(c, .68));
  const shin = 'M50 43 C55 43 59 45 58 48 L53 59 L46 59 Z', meta = 'M46 57 L53 57 L58 66 L53 67 Z', foot = 'M51 65 L62 65 L67 68 L64 69 L51 69 Z';
  const arm = 'M72 28 C76 30 80 34 82 36 L86 37 L86 39 L81 39 C78 37 74 34 71 32 Z';
  x.save(); x.translate(-9, -1); part(x, 'M33 27 C40 22 52 24 56 32 C58 40 55 45 50 46 Z', D); part(x, shin, D); part(x, meta, D); part(x, foot, D); x.restore();
  x.save(); x.translate(-3, -1); part(x, arm, D); x.restore();
  part(x, 'M40 19 Q18 17 1 24 L2 27 Q20 31 39 38 Z', R.b, { fn: x => { F(x, R.bl[1]); x.globalAlpha = .8; E(20, 30, 20, 3, 0.18); x.globalAlpha = .55; F(x, R.b[1]); for (const s of [7, 14, 21, 28, 35]) P(s, 17, s + 3.5, 17, s + 1.5, 25.5); } });
  part(x, 'M36 19 C48 12 62 13 72 20 C77 16 80 10 85 8 L91 17 C86 21 82 29 76 37 C70 44 52 46 40 40 Z', R.b, { fn: x => {
    F(x, R.bl[1]); E(60, 46, 25, 9); F(x, R.bl[2]); E(62, 46, 21, 6.5); E(84, 26, 4, 9, -0.6);
    x.globalAlpha = .6; F(x, R.b[1]); for (const s of [43, 50, 57, 64, 71]) P(s, 10, s + 4.5, 10, s + 1.5, 27); x.globalAlpha = 1; } });
  head(x, 86, 14, hk, () => {
    part(x, 'M83 9 C85 4 91 2 97 3 C102 4 106 8 108 12 L109 16 C103 19 96 21 90 23 C86 23 83 18 83 9 Z', R.b, { fn: x => {
      F(x, R.bl[2]); P(88, 22, 109, 16.5, 109, 18, 92, 24); x.globalAlpha = .75; F(x, R.b[2]); E(99, 11.5, 4.5, 2, -0.15); x.globalAlpha = 1; F(x, R.b[1]); E(99.5, 11.8, 2.2, 1);
      F(x, R.b[5]); x.fillRect(98, 4, 4, 1); } });
    x.strokeStyle = R.b[0]; use(R.b[0]); x.lineWidth = 1; x.beginPath(); x.moveTo(108.5, 16.6); x.quadraticCurveTo(98, 19.6, 88.5, 21.2); x.stroke();
    part(x, 'M89 5 C90 2 93 0 95 1 C96 2 96 4 95 5 Z', R.h, { line: false });
    eye(x, 91.5, 8.6, R, big); F(x, R.b[0]); x.fillRect(105, 10, 2, 1);
  });
  part(x, 'M33 25 C40 19 55 21 58 31 C60 39 57 46 52 48 C45 47 39 42 35 36 Z', R.b, { fn: x => { x.globalAlpha = .5; F(x, R.b[1]); P(36, 22, 40, 21, 38, 33); P(44, 21, 48, 22, 45, 31); x.globalAlpha = 1; } });
  part(x, shin, R.b); part(x, meta, R.b); part(x, foot, R.b);
  F(x, R.c[2]); x.fillRect(66, 68, 2, 1); x.fillRect(64, 66, 2, 1);
  part(x, arm, R.b); F(x, R.c[2]); x.fillRect(86, 39, 2, 1); x.fillRect(86, 37, 2, 1);
}

// ---------- Stegosaurus ----------
const RS: Ramp = { b: ['#171c0e', '#2b3618', '#455626', '#627838', '#81984e', '#a8ba70'], bl: ['#6a6c44', '#9c9c6a', '#c6c294'], p: ['#3a120c', '#6a2416', '#963820', '#be5630', '#de8450', '#f0b078'], k: ['#4a4232', '#a89c80', '#ece2c6'], e: ['#120a06', '#e0c040'] };
function stego(x: Ctx, st: number) {
  const R = young(RS, [0.2, 0.08, 0][st]), pk = [0.45, 0.75, 1][st], big = [1, .5, 0][st];
  const { E, P } = shp(x), D = R.b.map(c => shade(c, .66)), PD = R.p.map(c => shade(c, .6));
  const top = (v: number) => v < 26 ? 25 + (26 - v) * .3 : 24 - 13.5 * Math.sin(Math.PI * Math.min(1, (v - 26) / 38));
  const plate = (px: number, h0: number, RR: string[]) => { const h = h0 * pk, w = Math.max(3, h * .5), b = top(px) + 2.5, f = (v: number) => v.toFixed(1); part(x, `M${f(px - w / 2)} ${f(b)} L${f(px - w * .55)} ${f(b - h * .55)} L${f(px + .3)} ${f(b - h)} L${f(px + w * .6)} ${f(b - h * .5)} L${f(px + w / 2)} ${f(b)} Z`, RR, { lx: .25, lw: 1.3 }); };
  const hind = 'M34 29 C45 27 50 35 46 44 L46 52 L48 55 L39 55 L40 50 C38 44 33 38 34 29 Z', fore = 'M62 34 C67 34 68 38 66 44 L66 52 L68 55 L60 55 L61 50 C60 44 60 38 62 34 Z';
  x.save(); x.translate(-5, 0); part(x, hind, D); x.restore(); x.save(); x.translate(4, 0); part(x, fore, D); x.restore();
  ([[12, 3], [24, 8], [36, 12], [48, 12], [59, 7]] as const).forEach(([a, h]) => plate(a, h, PD));
  if (st > 0) { part(x, 'M8 31 L1 17 L6 31 Z', R.k, { line: false }); part(x, 'M13 30 L8 15 L12 30 Z', R.k, { line: false }); }
  part(x, 'M30 24 C20 24 10 28 3 34 L4 36 C12 35 22 35 32 37 Z', R.b);
  head(x, 64, 34, [1.4, 1.15, 1][st], () => {
    part(x, 'M62 27 C69 30 75 34 80 37 C84 37 88 39 87 42 C84 45 77 44 72 42 C68 40 65 39 62 39 Z', R.b, { fn: x => { F(x, R.bl[1]); P(70, 42, 87, 42, 84, 45, 74, 44); } });
    eye(x, 82.5, 39.5, R, big); F(x, R.b[0]); x.fillRect(86, 41, 1, 2);
  });
  part(x, 'M26 26 C34 10 54 9 64 23 C70 29 72 35 70 40 C60 44 40 45 30 41 C26 37 24 31 26 26 Z', R.b, { fn: x => {
    F(x, R.bl[1]); E(48, 45, 22, 6); const r = rng(9); for (let i = 0; i < 14; i++) { F(x, R.b[2]); E(30 + r() * 36, 20 + r() * 14, 1.6, 1.2); } } });
  ([[18, 9], [30, 17], [42, 21], [54, 16], [65, 8]] as const).forEach(([a, h]) => plate(a, h, R.p));
  if (st > 0) { part(x, 'M7 34 L-1 41 L6 35 Z', R.k, { line: false }); part(x, 'M12 34 L6 43 L11 35 Z', R.k, { line: false }); }
  part(x, hind, R.b); part(x, fore, R.b);
  F(x, R.k[1]); [[39, 54], [42, 54], [60, 54], [63, 54]].forEach(([a, b]) => x.fillRect(a, b, 2, 1));
}

// ---------- Camarasaurus ----------
const RM: Ramp = { b: ['#1a1c1e', '#33383c', '#50575c', '#6e767a', '#8e969a', '#b4bab8'], bl: ['#6e706a', '#9a9c92', '#c4c4b6'], k: ['#3a3228', '#a89c80', '#ece2c6'], e: ['#120a06', '#e0c040'] };
function camara(x: Ctx, st: number) {
  const R = young(RM, [0.2, 0.08, 0][st]), big = [1, .5, 0][st];
  const { E, P } = shp(x), D = R.b.map(c => shade(c, .66));
  const hind = 'M26 32 C34 30 38 36 36 42 L36 54 L38 57 L28 57 L29 52 C28 44 24 38 26 32 Z', fore = 'M54 32 C60 30 62 36 60 42 L60 54 L62 57 L53 57 L54 52 C54 44 52 38 54 32 Z';
  x.save(); x.translate(-5, -1); part(x, hind, D); x.restore(); x.save(); x.translate(5, -1); part(x, fore, D); x.restore();
  part(x, 'M24 22 C12 24 4 30 0 40 L2 41 C8 34 16 32 26 34 Z', R.b);
  part(x, 'M56 22 C64 16 70 8 76 4 L82 8 C76 14 70 24 64 34 Z', R.b, { fn: x => { F(x, R.bl[1]); P(64, 34, 82, 8, 80, 11, 66, 34); } });
  part(x, 'M20 28 C28 12 52 12 62 20 C66 26 66 34 62 40 C50 44 30 44 22 40 C18 36 18 32 20 28 Z', R.b, { fn: x => { F(x, R.bl[1]); E(42, 45, 22, 7); const r = rng(4); for (let i = 0; i < 40; i++) { F(x, r() < .5 ? R.b[4] : R.b[2]); x.fillRect(22 + r() * 40 | 0, 16 + r() * 22 | 0, 1, 1); } } });
  head(x, 78, 6, [1.5, 1.2, 1][st], () => {
    part(x, 'M76 3 C80 0 86 1 87 4 C88 7 86 10 82 10 C79 10 77 8 76 6 Z', R.b, { fn: x => { F(x, R.b[2]); E(82, 2.5, 2.5, 1.4); } });
    eye(x, 81.5, 4.5, R, big); F(x, R.b[0]); x.fillRect(84, 8, 3, 1);
  });
  part(x, hind, R.b); part(x, fore, R.b);
  F(x, R.k[1]); [[28, 56], [31, 56], [53, 56], [56, 56]].forEach(([a, b]) => x.fillRect(a, b, 2, 1));
}

// ---------- Dryosaurus: small beaked ornithopod, long shins, stiff tail ----------
const RD: Ramp = { b: ['#1e1a0c', '#3e3618', '#62562a', '#86783c', '#a89a52', '#cabc76'], bl: ['#8a8058', '#b8ae84', '#e0d6aa'], s: ['#2e2410', '#4a3a1a'], k: ['#3a3228', '#8a7a60', '#d8ccae'], e: ['#120a06', '#d8b040'] };
function dryo(x: Ctx, st: number) {
  const R = young(RD, [0.15, 0.06, 0][st]), big = [1, .5, 0][st];
  const { E, P } = shp(x), D = R.b.map(c => shade(c, .66));
  const thigh = 'M38 30 C46 27 52 33 50 41 C48 45 44 46 40 44 Z', shin = 'M44 40 C48 41 50 43 49 46 L47 58 L42 58 Z', foot = 'M42 56 L48 56 L54 61 L51 62 L42 62 Z';
  x.save(); x.translate(-7, 0); part(x, thigh, D); part(x, shin, D); part(x, foot, D); x.restore();
  part(x, 'M36 24 Q16 22 0 30 L1 32 Q18 33 36 36 Z', R.b, { fn: x => { F(x, R.s[1]); x.globalAlpha = .6; for (const s of [8, 16, 24, 32]) P(s, 25, s + 3, 25, s + 1, 31); x.globalAlpha = 1; } });
  part(x, 'M33 25 C40 17 56 17 62 23 C66 21 69 17 72 14 L76 18 C73 22 70 28 64 34 C56 40 42 40 34 34 Z', R.b, { fn: x => { F(x, R.bl[1]); E(50, 40, 18, 6); x.globalAlpha = .6; F(x, R.s[1]); for (const s of [40, 47, 54]) P(s, 18, s + 3, 18, s + 1, 30); x.globalAlpha = 1; } });
  part(x, 'M62 30 C64 33 66 36 68 38 L70 38 L70 40 L67 40 C64 38 61 35 59 33 Z', R.b);
  head(x, 74, 16, [1.45, 1.18, 1][st], () => {
    part(x, 'M71 12 C73 8 79 7 83 9 C86 11 88 14 88 16 C85 18 80 19 75 19 C72 18 70 15 71 12 Z', R.b, { fn: x => { F(x, R.bl[2]); P(76, 19, 88, 16, 87, 18, 78, 20); } });
    part(x, 'M85 13 L90 15 L88 17 L85 17 Z', R.k, { line: false });
    eye(x, 78, 12, R, big + 0.4);
  });
  part(x, thigh, R.b); part(x, shin, R.b); part(x, foot, R.b);
  F(x, R.k[1]); x.fillRect(52, 61, 2, 1);
}

// ---------- Ornitholestes: feathered coelurosaur, inward palms, lipped jaw ----------
const RO: Ramp = { b: ['#20100a', '#432014', '#6a3620', '#904e2c', '#b06a3a', '#d4925a'], f: ['#1a0e08', '#3a2218', '#5e3a24'], bl: ['#8a6a4a', '#c0a07a', '#ead2aa'], c: ['#3a342c', '#a89c86', '#efe6d0'], e: ['#120a06', '#f0d050'] };
function orni(x: Ctx, st: number) {
  const R = young(RO, [0.15, 0.06, 0][st]), big = [1, .5, 0][st];
  const { E, P } = shp(x), D = R.b.map(c => shade(c, .66));
  const thigh = 'M36 30 C44 26 50 32 48 40 C46 44 42 45 38 43 Z', shin = 'M42 40 C46 41 48 43 47 46 L45 57 L40 57 Z', foot = 'M40 55 L46 55 L52 60 L49 61 L40 61 Z';
  x.save(); x.translate(-6, 0); part(x, thigh, D); part(x, shin, D); part(x, foot, D); x.restore();
  // tail with a feather fan at the tip
  part(x, 'M34 24 Q16 20 2 26 L0 31 Q18 32 34 35 Z', R.b, { fn: x => { F(x, R.f[2]); x.globalAlpha = .7; for (const s of [6, 12, 18, 24]) P(s, 23, s + 3, 23, s + 1.5, 32); x.globalAlpha = 1; } });
  part(x, 'M10 26 L-2 22 L0 26 L-3 29 L0 31 L-1 35 L10 31 Z', R.f, { line: true });
  part(x, 'M31 24 C38 15 54 15 60 21 C64 18 67 14 70 11 L74 15 C72 19 69 26 63 32 C55 38 40 38 32 33 Z', R.b, { fn: x => {
    F(x, R.bl[1]); E(48, 38, 17, 6); const r = rng(13); for (let i = 0; i < 40; i++) { F(x, r() < .5 ? R.b[4] : R.f[2]); x.fillRect(32 + r() * 34 | 0, 16 + r() * 18 | 0, 1, 2); }
    F(x, R.f[1]); x.globalAlpha = .6; for (const s of [38, 45, 52]) P(s, 16, s + 3, 16, s + 1, 26); x.globalAlpha = 1; } });
  // arm: feathered forearm, long hand, palm facing inward (side view shows the back of the hand)
  part(x, 'M58 27 C62 29 66 32 69 35 L74 37 L75 39 L70 40 C66 38 61 34 57 31 Z', R.b, { fn: x => { F(x, R.f[1]); P(58, 31, 68, 38, 62, 39); } });
  F(x, R.c[2]); x.fillRect(75, 38, 2, 1); x.fillRect(74, 40, 2, 1);
  head(x, 72, 12, [1.4, 1.15, 1][st], () => {
    part(x, 'M69 9 C71 5 77 4 82 6 C86 8 89 11 90 14 C86 16 80 17 75 17 C71 16 68 13 69 9 Z', R.b, { fn: x => { F(x, R.bl[2]); P(75, 17, 90, 14, 89, 16, 78, 18); } });
    x.strokeStyle = R.b[0]; x.lineWidth = .9; x.beginPath(); x.moveTo(89.5, 14.5); x.quadraticCurveTo(82, 16.5, 75, 16.5); x.stroke();
    eye(x, 76, 9.5, R, big);
  });
  part(x, thigh, R.b); part(x, shin, R.b); part(x, foot, R.b);
  F(x, R.c[2]); x.fillRect(50, 60, 2, 1);
}

// ---------- Fruitafossor: tiny digging mammal ----------
const RF: Ramp = { b: ['#24160c', '#4a301a', '#704a28', '#946638', '#b6864e', '#d6aa72'], bl: ['#a08462', '#ccb08a', '#ecd8b6'], c: ['#3a342c', '#9a8c76', '#efe6d0'], n: ['#4a2a22', '#8a5a4a', '#c08878'], e: ['#080604', '#606060'] };
function fruita(x: Ctx, st: number) {
  const R = young(RF, [0.15, 0.06, 0][st]), big = [0.6, .3, 0][st];
  const { E, P } = shp(x);
  part(x, 'M10 40 C4 40 1 42 0 45 L2 46 C5 44 8 44 12 44 Z', R.b);
  part(x, 'M8 38 C10 24 28 18 44 22 C54 25 60 32 60 40 C58 47 48 50 30 50 C16 50 8 46 8 38 Z', R.b, { fn: x => {
    F(x, R.bl[1]); E(34, 50, 22, 6); const r = rng(5); for (let i = 0; i < 60; i++) { F(x, r() < .5 ? R.b[4] : R.b[2]); x.fillRect(10 + r() * 48 | 0, 22 + r() * 24 | 0, 2, 1); } } });
  part(x, 'M14 44 C18 42 22 44 22 48 L22 52 L14 52 Z', R.b);
  // strong digging forelimb with big claws
  part(x, 'M46 40 C52 38 56 42 55 47 L56 51 L48 52 L47 48 Z', R.b, { fn: x => { F(x, R.bl[1]); E(50, 46, 3, 2); } });
  F(x, R.c[2]); x.fillRect(55, 51, 3, 1); x.fillRect(56, 50, 2, 1); x.fillRect(57, 52, 2, 1); use(R.c[2]);
  head(x, 56, 32, [1.3, 1.12, 1][st], () => {
    part(x, 'M50 26 C56 22 64 24 70 30 C74 32 77 34 78 36 C74 38 66 38 58 38 C52 36 49 31 50 26 Z', R.b, { fn: x => { F(x, R.bl[2]); P(58, 38, 78, 36, 76, 38, 62, 39); } });
    part(x, 'M76 34 L80 35 L79 37 L76 37 Z', R.n, { line: false });
    part(x, 'M52 24 C52 20 56 19 57 22 L56 26 Z', R.n);
    eye(x, 61, 29, R, big);
  });
}

// ---------- Harpactognathus: rhamphorhynchid pterosaur, snout crest, tail vane, pycnofibres ----------
const RH: Ramp = { b: ['#1c1410', '#3a2a22', '#5a4234', '#7a5c48', '#9a7a62', '#c0a080'], w: ['#2a1410', '#5a2a20', '#8a4430', '#b06644', '#d08a5e'], cr: ['#4a0e0a', '#8a2016', '#c83a22', '#f06a3a'], t: ['#3a342c', '#efe6d0'], e: ['#120a06', '#f0c040'] };
function harpa(x: Ctx, st: number) {
  const R = young(RH, [0.15, 0.06, 0][st]), big = [1, .5, 0][st], wk = [0.75, 0.9, 1][st];
  const { E, P } = shp(x);
  // far wing (darker), raised high behind the body
  x.save(); x.translate(46, 28); x.scale(wk, wk); x.translate(-46, -28);
  part(x, 'M46 27 L60 12 L80 0 C76 10 68 22 56 32 C52 32 48 31 44 30 Z', R.w.map(c => shade(c, .62)));
  x.restore();
  // tail with diamond vane
  part(x, 'M30 32 Q16 34 4 40 L5 41 Q18 37 30 35 Z', R.b);
  part(x, 'M6 37 L0 40 L5 45 L10 41 Z', R.cr, { line: true });
  // body covered in pycnofibres
  part(x, 'M28 30 C32 24 44 22 52 26 C56 30 54 36 48 38 C40 40 32 38 28 34 Z', R.b, { fn: x => { const r = rng(3); for (let i = 0; i < 30; i++) { F(x, r() < .5 ? R.b[4] : R.b[2]); x.fillRect(30 + r() * 22 | 0, 24 + r() * 13 | 0, 1, 1); } } });
  // near wing: membrane from the arm and long 4th finger back to the hind limb
  x.save(); x.translate(46, 30); x.scale(wk, wk); x.translate(-46, -30);
  part(x, 'M46 28 L28 14 L4 2 C10 14 18 26 30 36 C36 37 42 34 46 31 Z', R.w, { lx: .7, fn: x => { F(x, R.w[1]); x.globalAlpha = .5; for (let i = 0; i < 5; i++) x.fillRect(12 + i * 5, 12 + i * 5, 4, 1); x.globalAlpha = 1; } });
  x.strokeStyle = R.w[0]; x.lineWidth = 1.3; x.beginPath(); x.moveTo(46, 28); x.lineTo(28, 14); x.lineTo(4, 2); x.stroke();
  F(x, R.t[1]); x.fillRect(27, 13, 2, 1);
  x.restore();
  // hind leg
  part(x, 'M34 36 L30 44 L32 45 L37 38 Z', R.b);
  // neck + head with long toothed snout and thin crest
  part(x, 'M50 27 C54 24 58 21 62 20 L64 24 C60 26 56 29 52 32 Z', R.b);
  head(x, 63, 21, [1.35, 1.15, 1][st], () => {
    part(x, 'M66 14 C70 12 80 12 90 15 C88 13 86 10 84 9 C78 8 72 10 66 14 Z', R.cr, { line: false });
    part(x, 'M60 18 C62 13 70 12 80 14 C86 15 92 17 96 19 C92 21 84 22 74 23 C66 24 60 22 60 18 Z', R.b, { fn: x => { F(x, R.b[4]); P(66, 15, 90, 17, 90, 18, 66, 17); } });
    F(x, R.t[1]); for (let i = 0; i < 6; i++) x.fillRect(74 + i * 3.5 | 0, 21 + (i % 2), 1, 2);
    eye(x, 66, 17, R, big);
  });
}

// ---------- Glyptops: freshwater turtle with carved shell ----------
const RG: Ramp = { b: ['#14180e', '#283020', '#3e4a32', '#566446', '#70805a', '#94a078'], sh: ['#1e140c', '#3a2a18', '#5a4228', '#7a5c38', '#9a7a4e', '#bea06c'], pl: ['#6a6a4a', '#9a9a70', '#c8c49a'], e: ['#120a06', '#d0b040'] };
function glypt(x: Ctx, st: number) {
  const R = young(RG, [0.15, 0.06, 0][st]), big = [0.8, .4, 0][st];
  const { E, P } = shp(x);
  part(x, 'M14 42 C10 44 6 48 4 50 L8 51 C12 49 16 46 18 44 Z', R.b);
  part(x, 'M50 42 C54 44 58 48 60 52 L54 53 C52 50 50 47 47 45 Z', R.b.map(c => shade(c, .7)));
  part(x, 'M22 44 C20 48 18 52 16 54 L23 54 C24 51 26 48 28 45 Z', R.b.map(c => shade(c, .7)));
  part(x, 'M56 36 C62 32 68 30 74 30 C80 30 84 33 84 37 C82 40 76 41 70 40 C64 40 60 40 56 40 Z', R.b, { fn: x => { F(x, R.pl[1]); P(64, 40, 84, 37, 82, 40, 68, 41); } });
  eye(x, 77, 33.5, R, big);
  F(x, R.b[0]); x.fillRect(81, 38, 3, 1);
  part(x, 'M12 42 C14 26 28 16 40 16 C52 16 62 26 62 40 C62 43 58 45 54 45 L18 45 C14 45 12 44 12 42 Z', R.sh, { fn: x => {
    x.strokeStyle = R.sh[1]; x.lineWidth = 1; // carved scute pattern
    for (const [cx, cy, rx, ry] of [[24, 34, 7, 6], [37, 26, 8, 6], [50, 33, 7, 6], [37, 38, 7, 4]]) { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.stroke(); }
    const r = rng(8); for (let i = 0; i < 45; i++) { F(x, r() < .5 ? R.sh[1] : R.sh[4]); x.fillRect(14 + r() * 46 | 0, 18 + r() * 25 | 0, 1, 1); } } });
  part(x, 'M12 42 L62 42 L60 46 L14 46 Z', R.pl);
  part(x, 'M40 44 C42 48 44 52 44 54 L51 54 C50 50 48 47 46 44 Z', R.b);
}

// ---------- Potamoceratodus: lungfish with paddle lobe fins ----------
const RL: Ramp = { b: ['#101a1c', '#203238', '#344c54', '#4a6870', '#64868c', '#88a8aa'], bl: ['#7a8a7a', '#a8b8a0', '#d0dcc4'], f: ['#1a2a2a', '#2e4644', '#46645e', '#6a8a7e'], w: ['#2a5f96', '#5aa2d8', '#a8dcf8'], e: ['#080604', '#c8b040'] };
function lung(x: Ctx, st: number) {
  const R = young(RL, [0.15, 0.06, 0][st]), big = [0.8, .4, 0][st];
  const { E, P } = shp(x);
  part(x, 'M8 30 C14 22 24 20 34 22 L70 24 L70 26 L34 26 Z', R.f, { line: true });
  part(x, 'M2 34 C10 24 30 22 50 24 C66 26 80 28 88 34 C86 40 72 44 52 44 C30 44 10 42 2 34 Z', R.b, { fn: x => {
    F(x, R.bl[1]); E(50, 44, 34, 5);
    x.strokeStyle = R.b[2]; x.lineWidth = .8; for (let s = 10; s < 80; s += 5) for (let r0 = 26; r0 < 42; r0 += 4) { x.beginPath(); x.arc(s + ((r0 / 4) % 2) * 2.5, r0, 2.2, -0.9, 0.9); x.stroke(); }
    const r = rng(2); for (let i = 0; i < 18; i++) { F(x, R.b[1]); E(12 + r() * 64, 27 + r() * 10, 1.4, 1); } } });
  part(x, 'M2 34 C-2 30 -2 38 2 40 C6 40 6 36 4 34 Z', R.f);
  part(x, 'M58 40 C56 46 52 52 46 56 C50 56 58 52 62 44 Z', R.f);
  part(x, 'M30 42 C28 48 24 52 20 54 C24 54 30 50 34 44 Z', R.f);
  head(x, 80, 32, [1.3, 1.12, 1][st], () => { F(x, R.b[0]); x.fillRect(84, 37, 4, 1); eye(x, 80, 31, R, big); });
  F(x, R.w[1]); x.globalAlpha = .55; x.fillRect(0, 50, 96, 2); x.globalAlpha = 1; F(x, R.w[2]); [[10, 50, 8], [40, 51, 10], [70, 50, 7]].forEach(([a, b, w]) => x.fillRect(a, b, w, 1));
}

// ---------- Equisetites: horsetail stand, jointed stems with dark node sheaths and cone tips ----------
const RE: Ramp = { b: ['#0e1c0c', '#1e3618', '#2e5226', '#447034', '#5e9046', '#86b464'], n: ['#1a1208', '#3a2a14', '#5a4222'], c: ['#3a2a10', '#6a5020', '#9a7a34', '#c8a450'], m: ['#2a1c10', '#4a3620', '#6a5030'], e: ['#000000', '#000000'] };
function equis(x: Ctx, st: number) {
  const R = young(RE, [0.12, 0.05, 0][st]), n = [3, 4, 6][st];
  const { E } = shp(x);
  part(x, 'M6 58 C14 52 66 52 74 58 L72 62 L8 62 Z', R.m);
  const r = rng(31);
  const stems = [[40, 8, 4], [28, 16, 3.5], [52, 14, 3.5], [18, 26, 3], [62, 24, 3], [34, 30, 2.6]].slice(0, n);
  for (const [sx, top, w] of stems) {
    const lean = (r() - .5) * 6;
    const p = `M${sx - w / 2} 56 L${sx - w / 2 + lean} ${top} L${sx + w / 2 + lean} ${top} L${sx + w / 2} 56 Z`;
    part(x, p, R.b, { lx: .2, fn: x => {
      for (let y = top + 6; y < 54; y += 7) { const k = (y - top) / (56 - top), cx = sx + lean * (1 - k); F(x, R.n[1]); x.fillRect(Math.round(cx - w / 2 - .5), y, Math.ceil(w + 1), 1); F(x, R.n[2]); x.fillRect(Math.round(cx - w / 2), y + 1, 1, 1); }
      F(x, R.b[5]); x.globalAlpha = .6; x.fillRect(Math.round(sx - w / 2 + lean * .5), top + 2, 1, 50); x.globalAlpha = 1; } });
    // whorled branchlets on mature stems
    if (st > 0) for (let y = top + 10; y < 46; y += 7) { const k = (y - top) / (56 - top), cx = sx + lean * (1 - k); x.strokeStyle = R.b[3]; use(R.b[3]); x.lineWidth = .8; x.beginPath(); x.moveTo(cx, y); x.lineTo(cx - 5, y - 3); x.moveTo(cx, y); x.lineTo(cx + 5, y - 3); x.stroke(); }
    part(x, `M${sx + lean - w / 2 - .5} ${top + 1} C${sx + lean - w / 2} ${top - 5} ${sx + lean + w / 2} ${top - 5} ${sx + lean + w / 2 + .5} ${top + 1} Z`, R.c);
  }
}

export interface CreatureArt { draw: (x: Ctx, st: number) => void; box: [number, number, number, number] } // box = x0,y0,x1,y1 of the drawing
export const ART: Record<string, CreatureArt> = {
  allosaurus: { draw: allo, box: [-2, -4, 112, 70] },
  stegosaurus: { draw: stego, box: [-2, 2, 90, 56] },
  camarasaurus: { draw: camara, box: [-1, -2, 90, 58] },
  dryosaurus: { draw: dryo, box: [-1, 3, 92, 63] },
  ornitholestes: { draw: orni, box: [-3, 1, 92, 62] },
  fruitafossor: { draw: fruita, box: [-1, 16, 82, 54] },
  harpactognathus: { draw: harpa, box: [-1, -1, 98, 48] },
  glyptops: { draw: glypt, box: [3, 14, 86, 56] },
  potamoceratodus: { draw: lung, box: [-3, 18, 96, 58] },
  equisetites: { draw: equis, box: [4, -6, 76, 63] },
};
const STAGE_SCALE = [0.58, 0.8, 1];

/** Render a battle sprite facing right into a size x size canvas, feet on the bottom edge. */
export function creatureSprite(id: string, stage: number, size: number) {
  const a = ART[id]; const [x0, y0, x1, y1] = a.box; const bw = x1 - x0, bh = y1 - y0;
  const k = (size - 4) / Math.max(bw, bh) * STAGE_SCALE[stage];
  return sprite(size, size, x => {
    x.translate((size - bw * k) / 2 - x0 * k, size - 2 - bh * k - y0 * k); x.scale(k, k); a.draw(x, stage);
  }, { dither: 10 });
}
