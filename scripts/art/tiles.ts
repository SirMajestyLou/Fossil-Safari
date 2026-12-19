// Tileset: 16x16 tiles, 16 columns. Shared by the art generator and the map builder.
import { mk, rr, shp, rng, crisp, type Ctx } from './lib';

export const COLS = 16;
export const SINGLES = ['blank', 'ground1', 'ground2', 'ground3', 'path', 'path2', 'fern', 'fern2', 'marsh', 'marsh2',
  'water', 'water-n', 'water-s', 'water-w', 'water-e', 'water-nw', 'water-ne', 'water-sw', 'water-se',
  'rock', 'cycad', 'fence', 'sign', 'lamp', 'barrel', 'crate', 'log', 'mud', 'dock', 'block',
  'floor-wood', 'floor-stone', 'wall', 'wall-window', 'counter', 'bookshelf', 'table', 'fossil-display', 'rug', 'exit-mat',
  'heal-station', 'archive', 'plant-pot', 'hatchling-bench', 'wall-shelf',
  'sand1', 'sand2', 'sand3', 'peat1', 'peat2', 'peat3', 'red1', 'red2', 'red3', 'snow1', 'snow2', 'snow3', 'shale1', 'shale2', 'shale3',
  'shallows', 'shallows2', 'reef', 'reef2', 'mat', 'mat2', 'turf', 'turf2', 'scrub', 'scrub2', 'tuft', 'tuft2', 'flowers', 'flowers2', 'tundra', 'tundra2', 'drift', 'drift2',
  'stromatolite', 'boulder', 'ice-rock', 'tent',
  // stand-ins for the trail and Trial Hall tiles (story branch); the world-art pass redraws them under the same names
  'gate', 'bridge', 'bridge2', 'cliff', 'cliff2', 'stairs', 'banner', 'statue', 'torch', 'flag', 'seal-stone', 'arena', 'arena2'] as const;
export const COLLIDE = new Set(['water', 'water-n', 'water-s', 'water-w', 'water-e', 'water-nw', 'water-ne', 'water-sw', 'water-se', 'rock', 'cycad', 'fence', 'sign', 'lamp', 'barrel', 'crate', 'log', 'block',
  'wall', 'wall-window', 'counter', 'bookshelf', 'table', 'fossil-display', 'heal-station', 'archive', 'plant-pot', 'hatchling-bench', 'wall-shelf', 'stromatolite', 'boulder', 'ice-rock', 'tent', 'gate', 'cliff', 'cliff2', 'banner', 'statue', 'torch', 'flag', 'seal-stone']);
// stamps: name -> [w, h, collide mask rows ('#' collide, '.' walk, 'A' above-player/no collide), door cell]
export const STAMPS: Record<string, { w: number; h: number; mask: string[]; door?: [number, number] }> = {
  lab: { w: 6, h: 4, mask: ['AAAAAA', '######', '######', '###.##'], door: [3, 3] },
  camp: { w: 5, h: 4, mask: ['AAAAA', '#####', '#####', '##.##'], door: [2, 3] },
  house: { w: 4, h: 3, mask: ['AAAA', '####', '####'] },
  araucaria: { w: 2, h: 3, mask: ['AA', 'AA', '##'] },
  treefern: { w: 1, h: 2, mask: ['A', '#'] },
  scaletree: { w: 2, h: 3, mask: ['AA', 'AA', '##'] }, palm: { w: 2, h: 3, mask: ['AA', 'AA', '##'] }, broadleaf: { w: 2, h: 3, mask: ['AA', 'AA', '##'] },
  spruce: { w: 2, h: 3, mask: ['AA', 'AA', '##'] }, archaeo: { w: 2, h: 3, mask: ['AA', 'AA', '##'] },
  trialhall: { w: 6, h: 5, mask: ['AAAAAA', '######', '######', '######', '##..##'], door: [2, 4] }, arch: { w: 3, h: 2, mask: ['AAA', '#.#'] },
};
export const TILE: Record<string, number> = {};
SINGLES.forEach((n, i) => (TILE[n] = i));
let next = Math.ceil(SINGLES.length / COLS) * COLS;
export const STAMP_ORIGIN: Record<string, number> = {};
// pack stamps left to right in bands as tall as their tallest stamp (at least 4 rows)
{ let cx = 0, band = next, bh = 4;
  for (const [k, s] of Object.entries(STAMPS)) { if (cx + s.w > COLS) { band += COLS * bh; cx = 0; bh = 4; } STAMP_ORIGIN[k] = band + cx; cx += s.w; bh = Math.max(bh, s.h); }
  next = band + COLS * bh; }
export const TILE_COUNT = next;
export const stampTile = (name: string, dx: number, dy: number) => STAMP_ORIGIN[name] + dy * COLS + dx;

// ---------------- drawing ----------------
const GROUND = '#6fae52', GROUND_D = '#5a9644', GROUND_L = '#8cc466';
function ground(g: Ctx, x: number, y: number, seed: number) {
  const r = rng(seed); rr(g, x, y, 16, 16, GROUND);
  for (let i = 0; i < 10; i++) { const a = x + (r() * 15 | 0), b = y + (r() * 15 | 0); rr(g, a, b, 1, 1, GROUND_D); if (r() < .5) rr(g, a + 1, b - 1 < y ? b : b - 1, 1, 1, GROUND_L); }
  if (seed % 3 === 2) { const a = x + 5 + (r() * 6 | 0), b = y + 6 + (r() * 6 | 0); rr(g, a, b, 1, 1, '#4a8a3a'); rr(g, a - 1, b - 1, 1, 1, '#4a8a3a'); rr(g, a + 1, b - 1, 1, 1, '#4a8a3a'); rr(g, a, b - 2, 1, 1, '#9ad070'); }
}
function path(g: Ctx, x: number, y: number, seed: number) {
  const r = rng(seed); rr(g, x, y, 16, 16, '#dcc088');
  for (let i = 0; i < 14; i++) rr(g, x + (r() * 16 | 0), y + (r() * 16 | 0), 1, 1, r() < .5 ? '#c4a468' : '#efd8a8');
  if (seed % 2) { rr(g, x + 9, y + 10, 2, 1, '#9a9488'); rr(g, x + 9, y + 9, 1, 1, '#d0ccc0'); }
}
function fern(g: Ctx, x: number, y: number, seed: number) {
  const r = rng(seed); rr(g, x, y, 16, 16, '#3a7434'); rr(g, x, y + 12, 16, 4, '#2c6028');
  for (let f = 0; f < 3; f++) {
    const bx = x + 3 + f * 5 + (r() * 2 | 0), tx = bx + (r() - .5) * 8, ty = y + r() * 3;
    for (let t = 0; t <= 1; t += .09) { const px = bx + (tx - bx) * t, py = y + 15 + (ty - y - 15) * t; rr(g, px | 0, py | 0, 1, 1, '#24521f'); const l = (1 - t) * 3 + 1; rr(g, (px - l) | 0, (py + 1) | 0, l | 0, 1, t > .7 ? '#a8dc7c' : '#5fa048'); rr(g, (px + 1) | 0, (py + 1) | 0, l | 0, 1, t > .7 ? '#8cc866' : '#4a8c3c'); }
  }
}
function marsh(g: Ctx, x: number, y: number, seed: number) {
  const r = rng(seed); rr(g, x, y, 16, 16, '#5a6a3a'); for (let i = 0; i < 8; i++) rr(g, x + (r() * 15 | 0), y + 10 + (r() * 6 | 0), 2, 1, '#4a7a8a');
  for (let i = 0; i < 6; i++) { const sx = x + 1 + i * 2.6 + (r() * 2 | 0) | 0, h = 9 + (r() * 5 | 0); rr(g, sx, y + 15 - h, 1, h, '#4f8a3a'); rr(g, sx, y + 15 - h, 1, 1, '#c8a450'); for (let k = y + 17 - h; k < y + 15; k += 3) rr(g, sx, k, 1, 1, '#2a3a1a'); }
}
function water(g: Ctx, x: number, y: number, e: string) {
  rr(g, x, y, 16, 16, '#3d82be'); rr(g, x + 2, y + 5, 5, 1, '#5aa2d8'); rr(g, x + 9, y + 11, 5, 1, '#5aa2d8'); rr(g, x + 10, y + 3, 3, 1, '#a8dcf8');
  const S = '#cdb07a', SD = '#8a7a50';
  if (e.includes('n')) { rr(g, x, y, 16, 3, S); rr(g, x, y + 3, 16, 1, SD); }
  if (e.includes('s')) { rr(g, x, y + 13, 16, 3, S); rr(g, x, y + 12, 16, 1, '#a8dcf8'); }
  if (e.includes('w')) { rr(g, x, y, 3, 16, S); rr(g, x + 3, y, 1, 16, SD); }
  if (e.includes('e')) { rr(g, x + 13, y, 3, 16, S); rr(g, x + 12, y, 1, 16, SD); }
}
function window1(g: Ctx, x: number, y: number, warm = false) {
  rr(g, x, y, 12, 11, '#3b2a1c'); rr(g, x + 1, y + 1, 10, 9, warm ? '#f0b04a' : '#4e90bc'); rr(g, x + 1, y + 1, 10, 4, warm ? '#ffd88a' : '#86c8ea');
  rr(g, x + 2, y + 2, 2, 1, '#fffbe8'); rr(g, x + 6, y + 1, 1, 9, '#3b2a1c'); rr(g, x + 1, y + 5, 10, 1, '#3b2a1c'); rr(g, x - 1, y + 11, 14, 2, '#d8ccb0');
}
function lab(g: Ctx, X: number, Y: number) { // 96x64, stone and timber field station with a dome
  const { E, P } = shp(g);
  rr(g, X + 2, Y + 56, 92, 8, '#8b8477'); rr(g, X + 2, Y + 56, 92, 1, '#b4ae9e');
  rr(g, X + 4, Y + 30, 88, 26, '#f2e8cf'); rr(g, X + 4, Y + 30, 88, 2, '#c8b994'); rr(g, X + 4, Y + 53, 88, 3, '#e2d6b8');
  [4, 40, 60, 90].forEach(a => { rr(g, X + a, Y + 30, 2, 26, '#6b4528'); rr(g, X + a, Y + 30, 1, 26, '#8f6238'); });
  window1(g, X + 14, Y + 37); window1(g, X + 70, Y + 37);
  rr(g, X + 49, Y + 43, 14, 13, '#3b2a1c'); g.fillStyle = '#3b2a1c'; E(X + 56, Y + 44, 7, 4, 0, Math.PI, 0); rr(g, X + 50, Y + 44, 12, 12, '#8a5530'); rr(g, X + 55, Y + 44, 1, 12, '#6a3e20'); rr(g, X + 59, Y + 50, 1, 1, '#f0c050');
  g.fillStyle = '#4b6c8c'; P(X, Y + 31, X + 12, Y + 8, X + 84, Y + 8, X + 96, Y + 31);
  for (let y = Y + 10, k = 0; y < Y + 31; y += 3, k++) { const a = X + 12 * (Y + 31 - y) / 23 | 0, b = X + 96 - 12 * (Y + 31 - y) / 23 | 0; rr(g, a, y - 2, b - a, 1, k < 2 ? '#6a8eb0' : '#5a7ea0'); rr(g, a, y, b - a, 1, '#34506a'); }
  rr(g, X - 1, Y + 29, 98, 2, '#efe6d0'); rr(g, X - 1, Y + 31, 98, 1, '#8a7e64');
  g.fillStyle = '#1e3a34'; E(X + 72, Y + 12.5, 12.5, 11, 0, Math.PI, 0); g.fillStyle = '#3f8a78'; E(X + 72, Y + 12, 11.5, 10, 0, Math.PI, 0); g.fillStyle = '#5fae98'; E(X + 69, Y + 8, 5, 4, -.4); rr(g, X + 71, Y + 2, 3, 10, '#16302a');
  rr(g, X + 24, Y + 18, 30, 9, '#3b2a1c'); rr(g, X + 25, Y + 19, 28, 7, '#c79a5a'); // name board
  for (let i = 0; i < 6; i++) rr(g, X + 28 + i * 4, Y + 22, 2, 1, '#5a3a1c');
}
function camp(g: Ctx, X: number, Y: number) { // 80x64 log cabin with amber awning
  const { E, P } = shp(g);
  rr(g, X + 2, Y + 58, 76, 6, '#8b8477'); rr(g, X + 2, Y + 58, 76, 1, '#b4ae9e');
  for (let ly = Y + 28; ly < Y + 58; ly += 3) { rr(g, X + 3, ly, 74, 3, '#8a5a30'); rr(g, X + 3, ly, 74, 1, '#b47e46'); rr(g, X + 3, ly + 2, 74, 1, '#5a381c'); }
  window1(g, X + 8, Y + 36, true); window1(g, X + 60, Y + 36, true);
  rr(g, X + 33, Y + 42, 14, 16, '#3b2a1c'); rr(g, X + 34, Y + 43, 12, 15, '#7a4a26'); rr(g, X + 43, Y + 50, 1, 1, '#f0c050');
  for (let i = 0; i < 26; i++) rr(g, X + 27 + i, Y + 36, 1, 5, (i >> 1) % 2 ? '#d8862a' : '#f4e2b8');
  g.fillStyle = '#8a4a14'; P(X - 2, Y + 29, X + 12, Y + 6, X + 68, Y + 6, X + 82, Y + 29);
  for (let y = Y + 8, k = 0; y < Y + 29; y += 3, k++) { const a = X - 2 + 14 * (Y + 29 - y) / 23 | 0, b = X + 82 - 14 * (Y + 29 - y) / 23 | 0; rr(g, a, y - 1, b - a, 2, k < 2 ? '#e8943e' : '#d07c2c'); rr(g, a, y + 1, b - a, 1, '#9a5418'); }
  rr(g, X - 2, Y + 28, 84, 2, '#5a381c');
  g.fillStyle = '#3b2a1c'; E(X + 40, Y + 17, 6.5, 6.5); g.fillStyle = '#f4e2b0'; E(X + 40, Y + 17, 5.5, 5.5); g.fillStyle = '#e0902a'; P(X + 40, Y + 12.5, X + 43.5, Y + 18, X + 40, Y + 21.5, X + 36.5, Y + 18);
}
function house(g: Ctx, X: number, Y: number) { // 64x48 researcher cottage
  const { P } = shp(g);
  rr(g, X + 4, Y + 18, 56, 28, '#e8dcc0'); rr(g, X + 4, Y + 44, 56, 4, '#8b8477');
  window1(g, X + 10, Y + 26); rr(g, X + 38, Y + 28, 12, 18, '#3b2a1c'); rr(g, X + 39, Y + 29, 10, 17, '#6a8a5a');
  g.fillStyle = '#7a4a3a'; P(X, Y + 19, X + 10, Y + 2, X + 54, Y + 2, X + 64, Y + 19);
  for (let y = Y + 4; y < Y + 19; y += 3) rr(g, X + 2, y, 60, 1, '#5a3428');
  rr(g, X, Y + 18, 64, 2, '#4a2a20');
}
function araucaria(g: Ctx, x: number, y: number, C = ['#173822', '#2a5e34', '#4a8a46']) { // 32x48
  const { E } = shp(g);
  rr(g, x + 14, y + 20, 4, 26, '#5a361e'); rr(g, x + 14, y + 20, 1, 26, '#8f5c34'); rr(g, x + 12, y + 44, 8, 3, '#3a2414');
  ([[36, 14], [28, 13], [20, 11], [13, 9], [7, 6], [2, 4]] as const).forEach(([dy, hw]) => { g.fillStyle = C[0]; E(x + 16, y + dy + 1.5, hw + .5, 3.2); g.fillStyle = C[1]; E(x + 16, y + dy, hw, 2.8); g.fillStyle = C[2]; E(x + 14, y + dy - .8, hw * .62, 1.4); rr(g, x + 16 - hw, y + dy, 1, 1, '#86c066'); });
}
function scaletree(g: Ctx, x: number, y: number) { // 32x48 Lepidodendron: scaly trunk, forked crown of grassy leaves
  rr(g, x + 13, y + 14, 6, 33, '#4a5a30'); for (let yy = y + 15; yy < y + 46; yy += 3) for (let xx = x + 13 + ((yy / 3) % 2); xx < x + 19; xx += 2) rr(g, xx, yy, 1, 1, '#2e3a1e');
  rr(g, x + 13, y + 14, 1, 33, '#6a7a44'); g.strokeStyle = '#4a5a30'; g.lineWidth = 2;
  for (const [a, b] of [[5, 6], [27, 6], [9, 2], [23, 2]] as const) { g.beginPath(); g.moveTo(x + 16, y + 15); g.lineTo(x + a, y + b + 4); g.stroke(); }
  const { E } = shp(g); for (const [a, b] of [[5, 8], [27, 8], [10, 4], [22, 4], [16, 2]] as const) { g.fillStyle = '#2a4a24'; E(x + a, y + b + 1, 5, 4); g.fillStyle = '#4e7a38'; E(x + a - 1, y + b, 3.6, 2.6); }
}
function palmTree(g: Ctx, x: number, y: number) { // 32x48
  for (let i = 0; i < 30; i++) rr(g, x + 15 + Math.round(Math.sin(i / 9) * 2), y + 16 + i, 3, 1, i % 3 ? '#7a5a34' : '#5a3e22');
  g.lineWidth = 2; for (const [dx, dy, c] of [[-14, 6, '#2e6a2e'], [14, 6, '#2e6a2e'], [-10, -6, '#4a8a3a'], [10, -6, '#4a8a3a'], [-15, -1, '#3e7a34'], [15, -1, '#3e7a34'], [0, -10, '#5a9a44']] as const) {
    g.strokeStyle = c; g.beginPath(); g.moveTo(x + 16, y + 16); g.quadraticCurveTo(x + 16 + dx * 0.5, y + 16 + dy - 6, x + 16 + dx, y + 16 + dy); g.stroke(); }
  rr(g, x + 14, y + 15, 4, 3, '#6a4a2a');
}
function broadleaf(g: Ctx, x: number, y: number) { // 32x48 early flowering tree
  rr(g, x + 14, y + 24, 4, 23, '#5a3e24'); rr(g, x + 14, y + 24, 1, 23, '#8a6038'); rr(g, x + 11, y + 45, 10, 2, '#3a2814');
  const { E } = shp(g); for (const [a, b, rx, ry] of [[16, 16, 13, 10], [8, 20, 7, 6], [24, 20, 7, 6], [16, 8, 9, 7]] as const) { g.fillStyle = '#1e4a24'; E(x + a, y + b + 1.5, rx, ry); g.fillStyle = '#3a7a34'; E(x + a - 1, y + b, rx - 1.5, ry - 1.5); g.fillStyle = '#5aa04a'; E(x + a - 3, y + b - 2, rx * 0.4, ry * 0.4); }
  rr(g, x + 10, y + 14, 2, 2, '#f4f0e0'); rr(g, x + 20, y + 10, 2, 2, '#f4f0e0');
}
function spruce(g: Ctx, x: number, y: number) { // 32x48 snowy spruce
  rr(g, x + 14, y + 38, 4, 9, '#4a3220'); const { P } = shp(g);
  ([[38, 13], [30, 11], [22, 9], [14, 7], [7, 4]] as const).forEach(([dy, hw]) => { g.fillStyle = '#1a3a30'; P(x + 16 - hw, y + dy + 4, x + 16, y + dy - 6, x + 16 + hw, y + dy + 4); g.fillStyle = '#2e5a46'; P(x + 16 - hw + 2, y + dy + 2, x + 16, y + dy - 5, x + 16, y + dy + 2); g.fillStyle = '#f4f8f8'; P(x + 16 - hw * 0.5, y + dy - 1, x + 16, y + dy - 6, x + 16 + hw * 0.4, y + dy - 1); });
}
function treefern(g: Ctx, x: number, y: number) { // 16x32
  rr(g, x + 7, y + 12, 3, 19, '#4a2e1a'); for (let i = 0; i < 18; i += 2) rr(g, x + 7 + (i % 4 ? 0 : 2), y + 12 + i, 1, 1, '#6e4a2a');
  g.lineWidth = 1;
  ([[-8, 8], [-6, 1], [-2, -4], [3, -4], [7, 1], [8, 8]] as const).forEach(([dx, dy], i) => { g.strokeStyle = i % 2 ? '#2f6a30' : '#3f8a3a'; g.beginPath(); g.moveTo(x + 8.5, y + 12); g.quadraticCurveTo(x + 8.5 + dx * .6, y + dy + 2, x + 8.5 + dx, y + 12 + dy); g.stroke(); });
  rr(g, x + 7, y + 10, 3, 3, '#5a9a40');
}
function cycad(g: Ctx, x: number, y: number) {
  const { P } = shp(g); rr(g, x + 5, y + 9, 7, 7, '#2e1c10'); rr(g, x + 6, y + 9, 5, 6, '#8a6a3a');
  ([[-1, 6, '#2a5a28'], [16, 6, '#2a5a28'], [1, 1, '#3f8a36'], [15, 1, '#3f8a36'], [4, -1, '#5aa046'], [12, -1, '#5aa046'], [8, 0, '#6fb850']] as const).forEach(([a, b, c]) => { g.fillStyle = c; P(x + 8, y + 10, x + a, y + b + 1, x + a + (a < 8 ? 2 : -2), y + b + 3.5); });
  rr(g, x + 7, y + 7, 3, 3, '#c89a3a');
}
const SOIL: Record<string, [string, string, string]> = { sand: ['#e0cc98', '#c8b07a', '#f2e4b8'], peat: ['#5a5032', '#463e26', '#6e6640'], red: ['#c47a4a', '#a8623a', '#dc9a68'], snow: ['#e8eeee', '#c8d2d6', '#ffffff'], shale: ['#8a8a7a', '#6e6e60', '#a8a898'] };
function soil(g: Ctx, kind: string, x: number, y: number, seed: number) {
  const [b, d, l] = SOIL[kind], r = rng(seed * 7 + kind.length); rr(g, x, y, 16, 16, b);
  for (let i = 0; i < 12; i++) { const a = x + (r() * 15 | 0), c = y + (r() * 15 | 0); rr(g, a, c, 1 + (r() < .3 ? 1 : 0), 1, r() < .55 ? d : l); }
  if (kind === 'shale') for (let i = 0; i < 3; i++) rr(g, x, y + 3 + i * 5 + (seed % 2), 16, 1, d);
}
function blades(g: Ctx, x: number, y: number, seed: number, n: number, hMin: number, hMax: number, c: string, tip?: string) {
  const r = rng(seed); for (let i = 0; i < n; i++) { const bx = x + 1 + (r() * 14 | 0), h = hMin + (r() * (hMax - hMin) | 0); rr(g, bx, y + 15 - h, 1, h, c); if (tip) rr(g, bx, y + 15 - h, 1, 1, tip); }
}
function enc(g: Ctx, name: string, x: number, y: number) {
  const v = name.endsWith('2') ? 2 : 1, base = name.replace(/2$/, ''), { E } = shp(g), r = rng(v * 13 + base.length);
  switch (base) {
    case 'shallows': rr(g, x, y, 16, 16, '#6cb8b4'); for (let i = 0; i < 5; i++) rr(g, x + (r() * 13 | 0), y + (r() * 15 | 0), 3, 1, '#a8e0d8'); for (let i = 0; i < 4; i++) rr(g, x + (r() * 15 | 0), y + (r() * 15 | 0), 2, 1, '#d8c898'); return;
    case 'reef': soil(g, 'sand', x, y, v); for (let i = 0; i < 3; i++) { const bx = x + 2 + i * 5, h = 6 + (r() * 6 | 0); rr(g, bx, y + 15 - h, 3, h, i % 2 ? '#c89048' : '#a8784a'); rr(g, bx, y + 15 - h, 3, 1, '#ecc078'); rr(g, bx + 1, y + 15 - h, 1, 2, '#6a4a2a'); } rr(g, x, y + 15, 16, 1, '#a89060'); return;
    case 'mat': soil(g, 'sand', x, y, v + 4); g.fillStyle = '#7a8a5a'; for (let i = 0; i < 4; i++) E(x + 2 + r() * 12, y + 2 + r() * 12, 3, 1.6); g.fillStyle = '#9aa870'; for (let i = 0; i < 3; i++) E(x + 2 + r() * 12, y + 2 + r() * 12, 2, 1); return;
    case 'turf': soil(g, 'sand', x, y, v + 2); blades(g, x, y, v * 5, 9, 5, 10, '#3e7a30', '#d0a040'); return;
    case 'scrub': soil(g, 'red', x, y, v + 2); g.fillStyle = '#6a6a30'; E(x + 4, y + 10, 4, 3); E(x + 11, y + 6, 4, 3); g.fillStyle = '#9a9a48'; E(x + 3, y + 9, 2, 1.4); E(x + 10, y + 5, 2, 1.4); blades(g, x, y, v * 3, 4, 3, 6, '#7a6a34'); return;
    case 'tuft': soil(g, 'sand', x, y, v + 6); for (let k = 0; k < 3; k++) { const bx = x + 2 + k * 5 + (v - 1) * 2, h = 9 + (k % 2) * 3; rr(g, bx, y + 15 - h, 1, h, '#4a7a3a'); for (let j = 0; j < 3; j++) rr(g, bx - 1, y + 15 - h + 2 + j * 3, 3, 1, '#7aaa50'); } return;
    case 'flowers': ground(g, x, y, 5 + v); blades(g, x, y, v * 9, 7, 3, 7, '#3a7a34'); for (let i = 0; i < 4; i++) { const a = x + 1 + (r() * 13 | 0), b = y + 3 + (r() * 9 | 0); rr(g, a, b, 2, 2, ['#f0e090', '#e8a0b0', '#f4f0e0'][i % 3]); rr(g, a, b, 1, 1, '#c87a30'); } return;
    case 'tundra': soil(g, 'snow', x, y, v); for (let k = 0; k < 3; k++) { const bx = x + 3 + k * 5, by = y + 12 - (k % 2) * 4; g.strokeStyle = '#9a8a50'; g.lineWidth = 1; for (const dx of [-3, -1, 1, 3]) { g.beginPath(); g.moveTo(bx, by + 3); g.lineTo(bx + dx, by - 3 + Math.abs(dx) * 0.6); g.stroke(); } rr(g, bx - 1, by - 3, 1, 1, '#d8c888'); } return;
    case 'drift': soil(g, 'snow', x, y, v + 3); g.fillStyle = '#ffffff'; E(x + 8, y + 9, 8, 5); g.fillStyle = '#c8d4dc'; E(x + 9, y + 12, 7, 2); blades(g, x, y, v * 4, 5, 3, 7, '#8a7a48'); return;
  }
}
function single(g: Ctx, name: string, x: number, y: number) {
  const { E } = shp(g);
  switch (name) {
    case 'blank': return;
    // --- story stand-ins ---
    case 'gate': rr(g, x, y + 1, 16, 14, '#3b2a1c'); for (let i = 1; i < 16; i += 4) rr(g, x + i, y + 2, 2, 12, '#8a6a3a'); rr(g, x, y + 4, 16, 2, '#d98e2b'); rr(g, x, y + 11, 16, 2, '#d98e2b'); return;
    case 'bridge': rr(g, x, y, 16, 16, '#9a6a3a'); for (let i = 0; i < 16; i += 4) rr(g, x, y + i, 16, 1, '#5a3a1c'); rr(g, x, y, 2, 16, '#3b2a1c'); rr(g, x + 14, y, 2, 16, '#3b2a1c'); return;
    case 'bridge2': rr(g, x, y, 16, 16, '#9a6a3a'); for (let i = 0; i < 16; i += 4) rr(g, x + i, y, 1, 16, '#5a3a1c'); rr(g, x, y, 16, 2, '#3b2a1c'); rr(g, x, y + 14, 16, 2, '#3b2a1c'); return;
    case 'cliff': case 'cliff2': rr(g, x, y, 16, 16, '#6a5a48'); rr(g, x, y, 16, 3, '#9a8a70'); rr(g, x, y + 13, 16, 3, '#3e342a'); for (let i = 0; i < 4; i++) rr(g, x + (name === 'cliff' ? 2 : 5) + i * 4 - (i % 2), y + 4 + (i % 2) * 3, 1, 6, '#4a3e32'); return;
    case 'stairs': rr(g, x, y, 16, 16, '#8a7a62'); for (let i = 0; i < 16; i += 4) { rr(g, x, y + i, 16, 1, '#b8a888'); rr(g, x, y + i + 3, 16, 1, '#4a3e32'); } return;
    case 'banner': rr(g, x + 7, y + 1, 2, 14, '#3b2a1c'); rr(g, x + 3, y + 2, 10, 9, '#9a3a2a'); rr(g, x + 5, y + 4, 6, 5, '#d98e2b'); return;
    case 'statue': rr(g, x + 3, y + 11, 10, 4, '#4f4a42'); rr(g, x + 5, y + 4, 6, 8, '#8a857a'); g.fillStyle = '#b4ae9e'; E(x + 8, y + 4, 3, 3); return;
    case 'torch': rr(g, x + 7, y + 7, 2, 8, '#3b2a1c'); g.fillStyle = '#e0602a'; E(x + 8, y + 5, 3, 4); g.fillStyle = '#ffd060'; E(x + 8, y + 6, 1.5, 2.2); return;
    case 'flag': rr(g, x + 3, y + 1, 2, 14, '#3b2a1c'); g.fillStyle = '#d98e2b'; g.beginPath(); g.moveTo(x + 5, y + 2); g.lineTo(x + 14, y + 5); g.lineTo(x + 5, y + 8); g.fill(); return;
    case 'seal-stone': g.fillStyle = '#4f4a42'; E(x + 8, y + 9, 7, 6.5); g.fillStyle = '#8a857a'; E(x + 8, y + 8, 6, 5.5); g.fillStyle = '#d98e2b'; E(x + 8, y + 8, 3, 3); g.fillStyle = '#fff2c0'; E(x + 7.5, y + 7.5, 1.2, 1.2); return;
    case 'arena': rr(g, x, y, 16, 16, '#cbb98f'); rr(g, x, y, 16, 1, '#a89468'); rr(g, x, y, 1, 16, '#a89468'); return;
    case 'arena2': rr(g, x, y, 16, 16, '#b8a276'); rr(g, x, y, 16, 1, '#96825a'); rr(g, x, y, 1, 16, '#96825a'); return;
    case 'stromatolite': g.fillStyle = '#5a4a34'; E(x + 8, y + 11, 7, 4.5); g.fillStyle = '#9a8460'; E(x + 8, y + 9, 6.5, 5); g.fillStyle = '#b8a07a'; for (let i = 0; i < 3; i++) E(x + 8, y + 7 + i * 2, 5 - i, 1); g.fillStyle = '#6a8a5a'; E(x + 7, y + 6, 3, 1.2); return;
    case 'boulder': g.fillStyle = '#5a2e1c'; E(x + 8, y + 10, 7.5, 5.5); g.fillStyle = '#a8603a'; E(x + 7, y + 9, 6.5, 4.5); g.fillStyle = '#d08a5a'; E(x + 5, y + 7, 3, 2); return;
    case 'ice-rock': g.fillStyle = '#4a5a64'; E(x + 8, y + 10, 7, 5); g.fillStyle = '#8a9aa4'; E(x + 7, y + 9, 6, 4); g.fillStyle = '#ffffff'; E(x + 7, y + 6.5, 5.5, 2); return;
    case 'tent': { const { P } = shp(g); g.fillStyle = '#3b2a1c'; P(x, y + 15, x + 8, y + 1, x + 16, y + 15); g.fillStyle = '#d8862a'; P(x + 1, y + 14, x + 8, y + 2, x + 15, y + 14); g.fillStyle = '#f4e2b8'; P(x + 8, y + 2, x + 15, y + 14, x + 9, y + 14); g.fillStyle = '#3b2a1c'; P(x + 6, y + 14, x + 8, y + 8, x + 10, y + 14); return; }
    case 'ground1': return ground(g, x, y, 1); case 'ground2': return ground(g, x, y, 5); case 'ground3': return ground(g, x, y, 8);
    case 'path': return path(g, x, y, 2); case 'path2': return path(g, x, y, 3);
    case 'fern': return fern(g, x, y, 11); case 'fern2': return fern(g, x, y, 17);
    case 'marsh': return marsh(g, x, y, 4); case 'marsh2': return marsh(g, x, y, 9);
    case 'mud': rr(g, x, y, 16, 16, '#7a6440'); for (let i = 0; i < 6; i++) rr(g, x + i * 3 % 15, y + (i * 7) % 15, 2, 1, '#5a4a30'); return;
    case 'dock': rr(g, x, y, 16, 16, '#9a6a3a'); for (let i = 0; i < 16; i += 4) { rr(g, x, y + i, 16, 1, '#5a3a1c'); rr(g, x + (i % 8 ? 3 : 11), y + i + 2, 1, 1, '#3a2414'); } return;
    case 'rock': g.fillStyle = '#4f4a42'; E(x + 8, y + 10, 7, 5); g.fillStyle = '#8a857a'; E(x + 7, y + 9, 6, 4); g.fillStyle = '#b4ae9e'; E(x + 6, y + 8, 3, 2); return;
    case 'cycad': return cycad(g, x, y);
    case 'fence': rr(g, x, y + 6, 16, 2, '#6b4528'); rr(g, x, y + 10, 16, 2, '#6b4528'); rr(g, x + 2, y + 4, 2, 11, '#5a381c'); rr(g, x + 12, y + 4, 2, 11, '#5a381c'); rr(g, x, y + 6, 16, 1, '#9a6a3a'); return;
    case 'sign': rr(g, x + 2, y + 2, 12, 8, '#3b2a1c'); rr(g, x + 3, y + 3, 10, 6, '#c79a5a'); rr(g, x + 5, y + 5, 6, 1, '#7a5430'); rr(g, x + 7, y + 10, 2, 5, '#3b2a1c'); return;
    case 'lamp': rr(g, x + 7, y + 4, 2, 11, '#3b3530'); rr(g, x + 6, y, 4, 5, '#3b3530'); rr(g, x + 7, y + 1, 2, 3, '#ffe080'); rr(g, x + 5, y + 14, 6, 2, '#3b3530'); return;
    case 'barrel': g.fillStyle = '#3b2a1c'; E(x + 8, y + 9, 6, 6.5); g.fillStyle = '#9a6234'; E(x + 8, y + 9, 5, 5.8); rr(g, x + 3, y + 6, 10, 1, '#4a3a2a'); rr(g, x + 3, y + 11, 10, 1, '#4a3a2a'); return;
    case 'crate': rr(g, x + 2, y + 3, 12, 12, '#3b2a1c'); rr(g, x + 3, y + 4, 10, 10, '#b08050'); rr(g, x + 3, y + 8, 10, 1, '#7a5430'); rr(g, x + 7, y + 4, 1, 10, '#7a5430'); return;
    case 'log': rr(g, x, y + 7, 16, 7, '#5a361e'); rr(g, x, y + 7, 16, 2, '#8a5a30'); g.fillStyle = '#c8a070'; E(x + 14, y + 10.5, 2, 3.2); return;
    case 'block': g.fillStyle = 'rgba(220,40,40,0.45)'; g.fillRect(x, y, 16, 16); return;
    case 'floor-wood': rr(g, x, y, 16, 16, '#b07a46'); for (let i = 0; i < 16; i += 4) { rr(g, x, y + i, 16, 1, '#8a5a30'); rr(g, x + (i % 8 ? 5 : 12), y + i, 1, 4, '#8a5a30'); } return;
    case 'floor-stone': rr(g, x, y, 16, 16, '#cfc4a8'); rr(g, x, y, 16, 1, '#a89c80'); rr(g, x, y, 1, 16, '#a89c80'); rr(g, x + 8, y + 8, 8, 1, '#a89c80'); rr(g, x + 8, y + 8, 1, 8, '#a89c80'); return;
    case 'wall': rr(g, x, y, 16, 16, '#e8dcc0'); rr(g, x, y + 12, 16, 4, '#8a6a46'); rr(g, x, y + 12, 16, 1, '#b08a5a'); rr(g, x, y, 16, 2, '#c8b994'); return;
    case 'wall-window': single(g, 'wall', x, y); window1(g, x + 2, y + 1); return;
    case 'wall-shelf': single(g, 'wall', x, y); rr(g, x + 1, y + 6, 14, 2, '#6b4528'); rr(g, x + 3, y + 3, 3, 3, '#c8a450'); rr(g, x + 9, y + 2, 4, 4, '#8a857a'); return;
    case 'counter': rr(g, x, y, 16, 16, '#b07a46'); rr(g, x, y + 2, 16, 12, '#7a4a26'); rr(g, x, y + 2, 16, 3, '#d8a868'); rr(g, x, y + 13, 16, 1, '#3b2a1c'); return;
    case 'bookshelf': rr(g, x, y, 16, 16, '#5a381c'); for (let s = 2; s < 16; s += 5) { rr(g, x + 1, y + s, 14, 4, '#3a2414'); for (let b = 1; b < 15; b += 2) rr(g, x + b, y + s, 1, 4, ['#a03a2a', '#3a6a8a', '#c8a450', '#4a8a3a'][(b + s) % 4]); } return;
    case 'table': single(g, 'floor-wood', x, y); rr(g, x + 1, y + 3, 14, 9, '#3b2a1c'); rr(g, x + 2, y + 4, 12, 6, '#c79a5a'); rr(g, x + 2, y + 12, 2, 3, '#3b2a1c'); rr(g, x + 12, y + 12, 2, 3, '#3b2a1c'); return;
    case 'fossil-display': single(g, 'floor-stone', x, y); rr(g, x + 1, y + 2, 14, 13, '#3b2a1c'); rr(g, x + 2, y + 3, 12, 11, '#bcd8e0'); g.fillStyle = '#efe6d0'; E(x + 8, y + 8, 4, 2); rr(g, x + 4, y + 8, 8, 1, '#efe6d0'); rr(g, x + 11, y + 6, 2, 1, '#efe6d0'); return;
    case 'rug': single(g, 'floor-wood', x, y); rr(g, x + 1, y + 1, 14, 14, '#9a3a2a'); rr(g, x + 3, y + 3, 10, 10, '#d8862a'); rr(g, x + 6, y + 6, 4, 4, '#9a3a2a'); return;
    case 'exit-mat': single(g, 'floor-wood', x, y); rr(g, x + 1, y + 4, 14, 10, '#5a6a3a'); rr(g, x + 2, y + 5, 12, 8, '#7a8a4a'); return;
    case 'heal-station': single(g, 'floor-stone', x, y); rr(g, x + 1, y + 2, 14, 12, '#3b2a1c'); rr(g, x + 2, y + 3, 12, 10, '#e8dcc0'); g.fillStyle = '#e0902a'; E(x + 8, y + 8, 3.5, 3.5); rr(g, x + 7, y + 6, 2, 4, '#fff2c0'); return;
    case 'archive': single(g, 'floor-stone', x, y); rr(g, x + 2, y + 1, 12, 14, '#3b3530'); rr(g, x + 3, y + 2, 10, 7, '#2a5a4a'); rr(g, x + 4, y + 3, 6, 1, '#8ae0b0'); rr(g, x + 4, y + 5, 4, 1, '#8ae0b0'); rr(g, x + 4, y + 11, 8, 2, '#8a857a'); return;
    case 'plant-pot': single(g, 'floor-wood', x, y); rr(g, x + 4, y + 10, 8, 5, '#a8542a'); fernMini(g, x, y); return;
    case 'hatchling-bench': single(g, 'floor-stone', x, y); rr(g, x, y + 4, 16, 9, '#3b2a1c'); rr(g, x + 1, y + 5, 14, 6, '#c79a5a'); g.fillStyle = '#f2a541'; E(x + 4, y + 6, 2, 2); E(x + 8, y + 6, 2, 2); E(x + 12, y + 6, 2, 2); rr(g, x + 3, y + 5, 1, 1, '#fff2c0'); rr(g, x + 7, y + 5, 1, 1, '#fff2c0'); rr(g, x + 11, y + 5, 1, 1, '#fff2c0'); return;
  }
  if (name.startsWith('water')) return water(g, x, y, name.slice(6));
  const m = /^(sand|peat|red|snow|shale)(\d)$/.exec(name); if (m) return soil(g, m[1], x, y, +m[2]);
  enc(g, name, x, y);
}
function fernMini(g: Ctx, x: number, y: number) { g.strokeStyle = '#3f8a3a'; g.lineWidth = 1; for (const dx of [-5, -2, 2, 5]) { g.beginPath(); g.moveTo(x + 8, y + 10); g.quadraticCurveTo(x + 8 + dx * .4, y + 2, x + 8 + dx, y + 4); g.stroke(); } }

export function buildTileset() {
  const rows = TILE_COUNT / COLS, c = mk(COLS * 16, rows * 16), g = c.getContext('2d');
  SINGLES.forEach((n, i) => single(g, n, (i % COLS) * 16, Math.floor(i / COLS) * 16));
  // stamps: draw ground first under the "walkable" cells so trees sit on moss
  const at = (name: string) => { const o = STAMP_ORIGIN[name]; return [(o % COLS) * 16, Math.floor(o / COLS) * 16]; };
  for (const [k, s] of Object.entries(STAMPS)) {
    const [X, Y] = at(k);
    for (let dy = 0; dy < s.h; dy++) for (let dx = 0; dx < s.w; dx++) if (k === 'lab' || k === 'camp') { if (dy > 0) ground(g, X + dx * 16, Y + dy * 16, 1 + ((dx + dy) % 3) * 4); }
    if (k === 'lab') lab(g, X, Y); if (k === 'camp') camp(g, X, Y); if (k === 'house') house(g, X, Y);
    if (k === 'araucaria') araucaria(g, X, Y); if (k === 'treefern') treefern(g, X, Y);
    if (k === 'archaeo') araucaria(g, X, Y, ['#1e3a24', '#3a6a3a', '#5a8a48']);
    if (k === 'trialhall') { rr(g, X, Y + 16, 96, 64, '#8a7a62'); rr(g, X, Y + 4, 96, 22, '#7a4a26'); rr(g, X, Y + 24, 96, 3, '#3b2a1c'); for (let i = 0; i < 6; i++) rr(g, X + 4 + i * 16, Y + 30, 8, 46, '#b8a888'); rr(g, X + 32, Y + 48, 32, 32, '#3b2a1c'); rr(g, X + 34, Y + 50, 28, 30, '#1c1710'); rr(g, X + 40, Y + 8, 16, 12, '#d98e2b'); }
    if (k === 'arch') { rr(g, X, Y + 4, 48, 10, '#8a857a'); rr(g, X, Y + 14, 12, 18, '#8a857a'); rr(g, X + 36, Y + 14, 12, 18, '#8a857a'); rr(g, X + 18, Y + 6, 12, 6, '#d98e2b'); }
    if (k === 'scaletree') scaletree(g, X, Y); if (k === 'palm') palmTree(g, X, Y); if (k === 'broadleaf') broadleaf(g, X, Y); if (k === 'spruce') spruce(g, X, Y);
  }
  return crisp(c);
}
