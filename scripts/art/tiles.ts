// Tileset: 16-unit tiles drawn at 4x (64px) with smooth shading, 16 columns. Shared by the art generator and the map builder.
// In tiles.png every tile sits in a 68px pitch: 64px of art plus its own edge pixels repeated 2px outward (margin 2, spacing 4),
// so linear filtering can never pull in a neighbour. The game reads names, families and effect frames from tiles.json.
import { pixelate } from './pixel';
const PIX = Number(process.env.PIX ?? 2);
import { S, canvas, unitCanvas, extrude, paint, fbm, ramp3, rng, mix, dk, lt, rgba, rgb, smooth, clamp, TAU, ellipse, polygon, rect, rrect, rrectPath, line, curve, lin, rad, shadow, blob, form, blade, frond, stone, plank, Path2D, type Ctx, type Canvas } from './smooth';
import { STAMP_ART } from './stamps';

export const COLS = 16;
export const TILE_PX = 16 * S, TILE_MARGIN = 2, TILE_SPACING = 4, TILE_PITCH = TILE_PX + TILE_SPACING;
export const SINGLES = ['blank', 'ground1', 'ground2', 'ground3', 'path', 'path2', 'fern', 'fern2', 'marsh', 'marsh2',
  'water', 'water-n', 'water-s', 'water-w', 'water-e', 'water-nw', 'water-ne', 'water-sw', 'water-se',
  'rock', 'cycad', 'fence', 'sign', 'lamp', 'barrel', 'crate', 'log', 'mud', 'dock', 'block',
  'floor-wood', 'floor-stone', 'wall', 'wall-window', 'counter', 'bookshelf', 'table', 'fossil-display', 'rug', 'exit-mat',
  'heal-station', 'archive', 'plant-pot', 'hatchling-bench', 'wall-shelf',
  'sand1', 'sand2', 'sand3', 'peat1', 'peat2', 'peat3', 'red1', 'red2', 'red3', 'snow1', 'snow2', 'snow3', 'shale1', 'shale2', 'shale3',
  'shallows', 'shallows2', 'reef', 'reef2', 'mat', 'mat2', 'turf', 'turf2', 'scrub', 'scrub2', 'tuft', 'tuft2', 'flowers', 'flowers2', 'tundra', 'tundra2', 'drift', 'drift2',
  'stromatolite', 'boulder', 'ice-rock', 'tent',
  'gate', 'bridge', 'bridge2', 'cliff', 'cliff2', 'stairs', 'banner', 'statue', 'torch', 'flag', 'seal-stone', 'arena', 'arena2',
  'chest', 'cannon', 'anchor', 'jolly', 'shells', 'starfish', 'bush', 'bush2', 'sapling', 'bush3', 'thick1', 'thick2', 'frost1', 'frost2', 'bones', 'skull', 'redflower', 'hall-floor', 'hall-wall', 'hall-window', 'hall-pool', 'dig', 'pack', 'den'] as const;
export const COLLIDE = new Set(['water', 'water-n', 'water-s', 'water-w', 'water-e', 'water-nw', 'water-ne', 'water-sw', 'water-se', 'rock', 'cycad', 'fence', 'sign', 'lamp', 'barrel', 'crate', 'log', 'block',
  'wall', 'wall-window', 'counter', 'bookshelf', 'table', 'fossil-display', 'heal-station', 'archive', 'plant-pot', 'hatchling-bench', 'wall-shelf', 'stromatolite', 'boulder', 'ice-rock', 'tent',
  'gate', 'cliff', 'cliff2', 'banner', 'statue', 'torch', 'flag', 'seal-stone', 'chest', 'cannon', 'anchor', 'jolly', 'bush', 'bush2', 'sapling', 'bush3', 'bones', 'skull', 'hall-wall', 'hall-window', 'hall-pool', 'dig', 'pack', 'den']);
// stamps: name -> [w, h, collide mask rows ('#' collide, '.' walk, 'A' above-player/no collide), door cell]
export const STAMPS: Record<string, { w: number; h: number; mask: string[]; door?: [number, number] }> = {
  // Buildings stand one row taller than their footprint (0.4.0): the extra top row is roof that people walk behind.
  lab: { w: 6, h: 5, mask: ['AAAAAA', 'AAAAAA', '######', '######', '###.##'], door: [3, 4] },
  camp: { w: 5, h: 5, mask: ['AAAAA', 'AAAAA', '#####', '#####', '##.##'], door: [2, 4] },
  house: { w: 4, h: 4, mask: ['AAAA', 'AAAA', '####', '####'] }, healhouse: { w: 4, h: 4, mask: ['AAAA', 'AAAA', '####', '####'] },
  araucaria: { w: 2, h: 3, mask: ['AA', 'AA', '##'] },
  treefern: { w: 1, h: 2, mask: ['A', '#'] },
  scaletree: { w: 2, h: 3, mask: ['AA', 'AA', '##'] }, palm: { w: 2, h: 3, mask: ['AA', 'AA', '##'] }, broadleaf: { w: 2, h: 3, mask: ['AA', 'AA', '##'] },
  spruce: { w: 2, h: 3, mask: ['AA', 'AA', '##'] }, archaeo: { w: 2, h: 3, mask: ['AA', 'AA', '##'] },
  trialhall: { w: 6, h: 6, mask: ['AAAAAA', 'AAAAAA', '######', '######', '######', '##..##'], door: [2, 5] },
  arch: { w: 3, h: 2, mask: ['AAA', '#.#'] },
  healpost: { w: 3, h: 2, mask: ['AAA', '#.#'] }, shoppost: { w: 3, h: 2, mask: ['AAA', '#.#'] },
  ship: { w: 4, h: 4, mask: ['AAAA', 'AAAA', '####', '####'] }, wreck: { w: 3, h: 2, mask: ['###', '###'] },
};
/** Rows a stamp rises above the spot it is placed at: map code still names the old top-left corner, the stamp starts this many rows higher. */
export const STAMP_LIFT: Record<string, number> = { lab: 1, camp: 1, house: 1, healhouse: 1, trialhall: 1 };
export const TILE: Record<string, number> = {};
SINGLES.forEach((n, i) => (TILE[n] = i));
let next = Math.ceil(SINGLES.length / COLS) * COLS;
export const STAMP_ORIGIN: Record<string, number> = {};
// pack stamps left to right in bands; a band is as tall as its tallest stamp (at least 4 rows)
{ let cx = 0, band = next, bh = 4;
  for (const [k, s] of Object.entries(STAMPS)) { if (cx + s.w > COLS) { band += COLS * bh; cx = 0; bh = 4; } STAMP_ORIGIN[k] = band + cx; cx += s.w; bh = Math.max(bh, s.h); }
  next = band + COLS * bh; }
export const TILE_COUNT = next;
export const stampTile = (name: string, dx: number, dy: number) => STAMP_ORIGIN[name] + dy * COLS + dx;
/** Pixel rectangle of a tile inside tiles.png (for tools that draw map previews). */
export const tileRect = (index: number) => ({ x: TILE_MARGIN + (index % COLS) * TILE_PITCH, y: TILE_MARGIN + Math.floor(index / COLS) * TILE_PITCH, w: TILE_PX, h: TILE_PX });

// ---------------- ground families ----------------
// A family is one kind of ground. Where two families meet, the game lays a soft overhang of the higher one over the lower one.
type Fam = 'canopy' | 'frost' | 'thicket' | 'grass' | 'marsh' | 'snow' | 'peat' | 'red' | 'shale' | 'sand' | 'mud' | 'path' | 'shallows' | 'water';
/** Highest first: each family overhangs everything after it. */
export const FAMILY_ORDER: Fam[] = ['canopy', 'frost', 'thicket', 'marsh', 'grass', 'snow', 'peat', 'red', 'shale', 'sand', 'mud', 'path', 'shallows', 'water'];
const famOf = (n: string): Fam | undefined => {
  if (/^thick\d$/.test(n)) return 'canopy'; if (/^frost\d$/.test(n)) return 'frost';
  if (/^(ground\d|flowers2?)$/.test(n)) return 'grass'; if (/^fern2?$/.test(n)) return 'thicket'; if (/^marsh2?$/.test(n)) return 'marsh';
  if (/^(sand\d|reef2?|mat2?|turf2?|tuft2?)$/.test(n)) return 'sand'; if (/^peat\d$/.test(n)) return 'peat'; if (/^(red\d|scrub2?)$/.test(n)) return 'red';
  if (/^(snow\d|tundra2?|drift2?)$/.test(n)) return 'snow'; if (/^shale\d$/.test(n)) return 'shale'; if (/^path2?$/.test(n)) return 'path'; if (n === 'mud') return 'mud';
  if (/^shallows2?$/.test(n)) return 'shallows'; if (n.startsWith('water')) return 'water'; return undefined;
};
export const FAMILY: Record<string, Fam> = {}; for (const n of SINGLES) { const f = famOf(n); if (f) FAMILY[n] = f; }
/** Tall plants you wade through, and wet ground: both hide the walker's feet. */
export const TALL = ['fern', 'fern2', 'turf', 'turf2', 'scrub', 'scrub2', 'tuft', 'tuft2', 'flowers', 'flowers2', 'tundra', 'tundra2', 'drift', 'drift2', 'reef', 'reef2', 'mat', 'mat2'];
export const WET = ['shallows', 'shallows2', 'marsh', 'marsh2', 'mud'];
/** Tiles with a see-through background. On the ground layer the game slides the nearest plain ground under them. */
export const ALPHA = ['blank', 'rock', 'cycad', 'fence', 'sign', 'lamp', 'barrel', 'crate', 'log', 'block', 'stromatolite', 'boulder', 'ice-rock', 'tent', 'gate', 'banner', 'statue', 'torch', 'flag', 'seal-stone', 'chest', 'cannon', 'anchor', 'jolly', 'shells', 'starfish', 'bush', 'bush2', 'sapling', 'bush3', 'bones', 'skull', 'redflower', 'hall-pool', 'dig', 'pack', 'den',
  'table', 'fossil-display', 'heal-station', 'archive', 'plant-pot', 'hatchling-bench', 'rug', 'exit-mat'];
/** Plain floors that may be used as that underlay. */
const BASE = new Set<string>([...SINGLES.filter(n => /^(ground|sand|peat|red|snow|shale)\d$|^path2?$/.test(n)), 'floor-wood', 'floor-stone', 'arena', 'arena2', 'hall-floor']);

const SOIL: Record<string, { c: [string, string, string]; f: number; k: number; grain: number; seed: number }> = {
  grass: { c: ['#63a44d', '#77b95b', '#8bc96c'], f: 3, k: 0.8, grain: 0.05, seed: 11 },
  // 0.7.2: the floor of forest you cannot walk into. Far darker than any walkable ground so the wall of trees reads at a glance.
  canopy: { c: ['#0f2a1c', '#173a24', '#22502c'], f: 4, k: 1.0, grain: 0.05, seed: 163 },
  frost: { c: ['#8ea4bc', '#a3b7cb', '#b9c9d9'], f: 3, k: 0.9, grain: 0.03, seed: 167 },
  thicket: { c: ['#255a30', '#2f6b36', '#3d7f3f'], f: 3, k: 1.0, grain: 0.05, seed: 23 },
  marsh: { c: ['#4b5f38', '#5f7440', '#74894b'], f: 3, k: 1.0, grain: 0.05, seed: 31 },
  sand: { c: ['#e4bf86', '#f2d8a4', '#fbeac4'], f: 3, k: 0.9, grain: 0.06, seed: 41 },
  peat: { c: ['#463e29', '#5a5036', '#6f6442'], f: 4, k: 1.0, grain: 0.07, seed: 53 },
  red: { c: ['#ae6843', '#c88056', '#db9a6e'], f: 3, k: 1.0, grain: 0.06, seed: 61 },
  snow: { c: ['#dbe5ef', '#edf3f7', '#fbfdff'], f: 2, k: 0.8, grain: 0.02, seed: 71 },
  shale: { c: ['#74756b', '#8d8e83', '#a4a59a'], f: 3, k: 0.9, grain: 0.06, seed: 83 },
  path: { c: ['#c06a3c', '#dc8a52', '#f0aa72'], f: 4, k: 0.8, grain: 0.07, seed: 97 },
  mud: { c: ['#6b573e', '#7a6445', '#8a7352'], f: 3, k: 0.8, grain: 0.05, seed: 101 },
  shallows: { c: ['#4fd0bc', '#7fe4d0', '#b4f2e0'], f: 2, k: 0.9, grain: 0.015, seed: 113 },
  water: { c: ['#0f8fa0', '#1cb0ae', '#4fd0c0'], f: 2, k: 0.6, grain: 0.015, seed: 127 },
  wood: { c: ['#9a6a3e', '#b17c49', '#c48f58'], f: 4, k: 0.5, grain: 0.04, seed: 131 },
  stone: { c: ['#b9ae93', '#cdc3a9', '#ddd5be'], f: 4, k: 0.6, grain: 0.05, seed: 139 },
  cliff: { c: ['#8a3422', '#bd5530', '#e08a52'], f: 3, k: 1.0, grain: 0.06, seed: 149 },
  arena: { c: ['#a9532f', '#c26c40', '#d68654'], f: 4, k: 0.7, grain: 0.06, seed: 151 },
  hallfloor: { c: ['#d2a878', '#e2bd90', '#efd2aa'], f: 4, k: 0.7, grain: 0.06, seed: 157 },
};
const hashN = (s: string) => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const grainAt = (x: number, y: number, s: number) => { let h = (x * 374761393 + y * 668265263 + s * 69069) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 - 0.5; };
/** Colour of a soil at a point of the tile (u,v in 0..1). Variant 0 is the shared pattern; other variants differ inside but meet it exactly at the tile border, so any two variants tile without a seam. */
function soilAt(fam: string, variant: number, u: number, v: number, x: number, y: number): [number, number, number] {
  const so = SOIL[fam], P = fbm(u, v, so.f, so.seed); let n = P;
  if (variant) { const d = Math.min(u, 1 - u, v, 1 - v) * 16, w = smooth(0, 3.5, d); n = P + (fbm(u, v, so.f, so.seed + variant * 101) - P) * w; }
  // 0.5.0: clean flat ground. One base colour with a few soft-edged lighter and darker patches, no grain (the mottled look read as clunky).
  // 0.7.0: five soft tones instead of three, plus sparse grains (sand grains, blades, pebbles of light) so the ground reads as a real surface.
  const w = 0.5 + (n - 0.5) * so.k * 1.7; let t = w < 0.3 ? 0.24 : w < 0.4 ? 0.38 : w > 0.72 ? 0.78 : w > 0.62 ? 0.63 : 0.5;
  if (fam !== 'water' && fam !== 'shallows') { const gr = grainAt(Math.floor(u * 16 * 2), Math.floor(v * 16 * 2), so.seed + variant * 7); if (gr > 0.455) t += 0.2; else if (gr < -0.46) t -= 0.2; }
  else { const gr = grainAt(Math.floor(u * 16), Math.floor(v * 16 * 2), so.seed); if (gr > 0.47) t += 0.16; }
  return RAMPS[fam](Math.max(0.05, Math.min(0.95, t)));
}
const RAMPS: Record<string, (t: number) => [number, number, number]> = {}; for (const [k, s] of Object.entries(SOIL)) RAMPS[k] = ramp3(s.c);
function soil(raw: Ctx, px: number, py: number, fam: string, variant: number) { paint(raw, px, py, TILE_PX, TILE_PX, (u, v, x, y) => { const c = soilAt(fam, variant, u, v, x, y); return [c[0], c[1], c[2], 255]; }); }

// ---------------- ground details (drawn over the base, kept inside the tile so nothing is cut at an edge) ----------------
function mossSprig(g: Ctx, x: number, y: number, s: number, c1: string, c2: string, r: () => number) { for (let i = 0; i < 5; i++) { const a = -1.1 + i * 0.55 + (r() - 0.5) * 0.2; blade(g, x, y, s * (0.8 + r() * 0.4) * Math.cos(a * 0.6), Math.sin(a) * s, s * 0.34, i % 2 ? c1 : c2); } }
function pebble(g: Ctx, x: number, y: number, rx: number, col: string) { ellipse(g, x + rx * 0.15, y + rx * 0.3, rx * 1.05, rx * 0.5, 'rgba(30,20,10,0.22)'); ellipse(g, x, y, rx, rx * 0.72, lin(g, x, y - rx, x, y + rx, 0, lt(col, 0.3), 1, dk(col, 0.25))); ellipse(g, x - rx * 0.3, y - rx * 0.25, rx * 0.35, rx * 0.2, 'rgba(255,255,255,0.35)'); }
function detail(g: Ctx, fam: string, seed: number) {
  const r = rng(seed), R = (a: number, b: number) => a + r() * (b - a);
  switch (fam) {
    case 'canopy': { // packed dark leaves in deep shade, with a few lit leaf tips
      for (let i = 0; i < 4; i++) { const x = R(2.5, 13.5), y = R(2.5, 13.5), s = R(2, 3.2); ellipse(g, x, y, s, s * 0.75, rad(g, x, y, s, 0, 'rgba(4,14,10,0.55)', 1, 'rgba(4,14,10,0)')); }
      for (let i = 0; i < 14; i++) { const x = R(1.8, 14.2), y = R(2.2, 14.2), w = R(1, 1.7); curve(g, i % 3 ? 'rgba(52,118,60,0.85)' : 'rgba(96,160,84,0.8)', 0.36, x - w, y + 0.5, x, y - 0.8, x + w, y + 0.5); curve(g, 'rgba(4,16,10,0.6)', 0.26, x - w, y + 0.95, x, y - 0.3, x + w, y + 0.95); }
      return; }
    case 'frost': { // shaded snow under the trees with dark twigs
      for (let i = 0; i < 3; i++) { const x = R(3, 13), y = R(3, 13), s = R(2, 3); ellipse(g, x, y, s, s * 0.7, rad(g, x, y, s, 0, 'rgba(30,48,78,0.45)', 1, 'rgba(30,48,78,0)')); }
      for (let i = 0; i < 6; i++) { const x = R(2, 13), y = R(2.5, 13.5), w = R(1.2, 2.2); line(g, 'rgba(34,44,58,0.8)', 0.26, x, y, x + w, y - R(0.3, 1)); line(g, 'rgba(34,44,58,0.7)', 0.2, x + w * 0.5, y - 0.3, x + w * 0.7, y + 0.6); }
      for (let i = 0; i < 4; i++) ellipse(g, R(2, 14), R(2, 14), 0.9, 0.35, 'rgba(225,238,250,0.6)');
      return; }
    case 'grass': { // a mossy fern floor: soft mounds and small sprigs (no true grass before the Cenozoic)
      for (let i = 0; i < 5; i++) { const x = R(2.5, 13.5), y = R(2.5, 13.5), s = R(1.6, 2.6); ellipse(g, x, y, s, s * 0.7, rad(g, x - s * 0.2, y - s * 0.2, s, 0, 'rgba(170,225,120,0.30)', 1, 'rgba(170,225,120,0)')); }
      for (let i = 0; i < 4; i++) { const x = R(2.5, 13.5), y = R(3, 13.5), s = R(1.4, 2.2); ellipse(g, x, y, s, s * 0.6, rad(g, x, y, s, 0, 'rgba(40,90,40,0.22)', 1, 'rgba(40,90,40,0)')); }
      for (let i = 0; i < 4; i++) mossSprig(g, R(2.4, 13.6), R(4, 14), R(1.3, 1.9), i % 2 ? '#59a046' : '#97d374', '#68ac50', r);
      for (let i = 0; i < 26; i++) { const x = R(1.2, 14.8), y = R(2.2, 15), hh = R(0.9, 1.9), lean = R(-0.6, 0.6); line(g, i % 3 === 0 ? 'rgba(38,96,44,0.75)' : i % 3 === 1 ? 'rgba(160,222,112,0.8)' : 'rgba(78,150,62,0.8)', 0.3, x, y, x + lean, y - hh); }
      for (let i = 0; i < 3; i++) { const x = R(2, 14), y = R(2, 14); ellipse(g, x, y, 0.32, 0.32, i ? '#f6f0c8' : '#f2c8d8'); }
      if (seed % 3 === 0) { const x = R(5, 11), y = R(9, 13); for (const a of [-0.9, 0, 0.9]) frond(g, x, y, x + Math.sin(a) * 2.6, y - Math.cos(a) * 2.8, 0.3, 0.7, '#3f8136', '#8fd06c', 4, 0.16); }
      break; }
    case 'thicket': for (let i = 0; i < 5; i++) { const x = R(2, 14), y = R(2, 14), s = R(1.8, 3); ellipse(g, x, y, s, s * 0.7, rad(g, x, y, s, 0, 'rgba(20,60,30,0.35)', 1, 'rgba(20,60,30,0)')); } break;
    case 'marsh': for (let i = 0; i < 4; i++) { const x = R(3, 13), y = R(3, 13), w = R(1.6, 3); ellipse(g, x, y, w, w * 0.42, rad(g, x, y, w, 0, 'rgba(70,130,150,0.75)', 0.7, 'rgba(70,130,150,0.5)', 1, 'rgba(70,130,150,0)')); curve(g, 'rgba(220,245,250,0.55)', 0.22, x - w * 0.5, y - w * 0.1, x, y - w * 0.22, x + w * 0.4, y - w * 0.12); } break;
    case 'sand': for (let i = 0; i < 5; i++) { const y = 1.8 + i * 3 + R(-0.6, 0.6), x = R(0.8, 5); curve(g, 'rgba(176,140,84,0.3)', 0.26, x, y, x + 4, y - 0.7, x + R(7, 10), y + 0.2); curve(g, 'rgba(255,252,232,0.5)', 0.22, x, y - 0.4, x + 4, y - 1.1, x + 8, y - 0.2); }
      for (let i = 0; i < 2; i++) { const y = 4.5 + i * 6.5 + R(-1.5, 1.5), x = R(2.5, 6); curve(g, 'rgba(255,248,220,0.42)', 0.34, x, y, x + 3.2, y - 0.8, x + R(5.5, 7), y); curve(g, 'rgba(150,120,70,0.16)', 0.3, x, y + 0.5, x + 3.2, y - 0.3, x + 6.5, y + 0.5); }
      for (let i = 0; i < 2; i++) pebble(g, R(2, 14), R(2, 14), R(0.35, 0.6), i ? '#b8a888' : '#9a917e'); break;
    case 'peat': for (let i = 0; i < 16; i++) { const x = R(1.2, 14.8), y = R(1.2, 14.8); ellipse(g, x, y, R(0.25, 0.6), R(0.18, 0.32), ['rgba(30,24,14,0.6)', 'rgba(140,122,80,0.55)', 'rgba(86,104,52,0.6)'][i % 3], R(0, 3)); }
      for (let i = 0; i < 3; i++) { const x = R(2, 13), y = R(2, 13); curve(g, 'rgba(34,26,14,0.55)', 0.3, x, y, x + 1.6, y + R(-1, 1), x + 3.2, y + R(-0.5, 0.5)); }
      for (let i = 0; i < 4; i++) { const x = R(2, 12), y = R(2, 14), a = R(-0.6, 0.6); line(g, 'rgba(40,30,18,0.6)', 0.3, x, y, x + Math.cos(a) * 2.4, y + Math.sin(a) * 2.4); line(g, 'rgba(150,130,90,0.35)', 0.12, x, y - 0.15, x + Math.cos(a) * 2.4, y + Math.sin(a) * 2.4 - 0.15); }
      for (let i = 0; i < 4; i++) { const x = R(2, 14), y = R(2, 14); ellipse(g, x, y, 0.8, 0.45, i % 2 ? 'rgba(125,105,55,0.7)' : 'rgba(95,110,55,0.7)', R(0, 3)); } break;
    case 'red': for (let i = 0; i < 14; i++) { const x = R(1.2, 14.8), y = R(1.2, 14.8); ellipse(g, x, y, R(0.22, 0.5), 0.2, i % 2 ? 'rgba(110,52,28,0.5)' : 'rgba(250,196,150,0.55)'); }
      for (let i = 0; i < 3; i++) { let x = R(2, 12), y = R(2, 12); g.strokeStyle = 'rgba(110,55,30,0.5)'; g.lineWidth = 0.22; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { x += R(0.6, 1.6); y += R(-1, 1.2); g.lineTo(clamp(x, 1, 15), clamp(y, 1, 15)); } g.stroke(); }
      for (let i = 0; i < 3; i++) pebble(g, R(2, 14), R(2, 14), R(0.4, 0.75), i ? '#b8704a' : '#d6a078'); break;
    case 'snow': for (let i = 0; i < 10; i++) { const x = R(1.2, 14.8), y = R(1.2, 14.8); ellipse(g, x, y, R(0.3, 0.8), 0.22, i % 2 ? 'rgba(150,178,210,0.4)' : 'rgba(255,255,255,0.9)'); }
      for (let i = 0; i < 2; i++) { const x = R(2.5, 8), y = R(4, 12.5); curve(g, 'rgba(150,175,205,0.26)', 0.6, x, y, x + 3, y - 1.1, x + R(4.5, 6), y - 0.2); curve(g, 'rgba(255,255,255,0.8)', 0.4, x, y - 0.55, x + 3, y - 1.65, x + 5.5, y - 0.75); }
      for (let i = 0; i < 5; i++) ellipse(g, R(1.5, 14.5), R(1.5, 14.5), 0.16, 0.16, 'rgba(255,255,255,0.95)'); break;
    case 'shale': for (let i = 0; i < 12; i++) { const x = R(1.2, 14.8), y = R(1.2, 14.8); ellipse(g, x, y, R(0.25, 0.55), 0.2, i % 2 ? 'rgba(50,50,46,0.5)' : 'rgba(226,226,212,0.5)'); }
      for (let i = 0; i < 4; i++) { const y = 2.2 + i * 3.4 + R(-0.5, 0.5), x = R(1.2, 5); curve(g, 'rgba(60,60,54,0.4)', 0.22, x, y, x + 4, y + R(-0.4, 0.4), x + R(7, 9.5), y); curve(g, 'rgba(220,220,205,0.35)', 0.16, x, y + 0.3, x + 4, y + 0.4, x + 8, y + 0.3); }
      for (let i = 0; i < 2; i++) polygon(g, 'rgba(70,70,62,0.45)', ...((x, y) => [x, y, x + 1.3, y - 0.4, x + 1.7, y + 0.5, x + 0.4, y + 0.8])(R(2, 12), R(2, 13))); break;
    case 'path': { // 0.8.0: sun-baked sandstone flags split by cracks. Cracks leave every tile at the same eight points, so the paving runs on from tile to tile.
      const J = [[R(4, 6.6), R(4, 6.6)], [R(9.4, 12), R(4, 6.6)], [R(4, 6.6), R(9.4, 12)], [R(9.4, 12), R(9.4, 12)]];
      const segs: number[][] = [[0, 5, ...J[0]], [5, 0, ...J[0]], [11, 0, ...J[1]], [16, 5, ...J[1]], [0, 11, ...J[2]], [5, 16, ...J[2]], [16, 11, ...J[3]], [11, 16, ...J[3]], [...J[0], ...J[1]], [...J[0], ...J[2]], [...J[1], ...J[3]], [...J[2], ...J[3]]];
      for (let i = 0; i < 5; i++) { const x = R(2.5, 13.5), y = R(2.5, 13.5), w = R(1.6, 2.8); ellipse(g, x, y, w, w * 0.7, rad(g, x, y, w, 0, i % 2 ? 'rgba(255,206,150,0.4)' : 'rgba(150,62,30,0.22)', 1, i % 2 ? 'rgba(255,206,150,0)' : 'rgba(150,62,30,0)')); }
      for (const [x0, y0, x1, y1] of segs) { const mx = (x0 + x1) / 2 + R(-0.7, 0.7), my = (y0 + y1) / 2 + R(-0.7, 0.7); curve(g, 'rgba(255,214,160,0.6)', 0.26, x0 + 0.3, y0 + 0.35, mx + 0.3, my + 0.35, x1 + 0.3, y1 + 0.35); curve(g, 'rgba(112,42,22,0.8)', 0.36, x0, y0, mx, my, x1, y1); }
      for (let i = 0; i < 4; i++) { const x = R(2, 13), y = R(2, 13); line(g, 'rgba(112,42,22,0.5)', 0.2, x, y, x + R(-1.2, 1.2), y + R(0.6, 1.6)); }
      for (let i = 0; i < 8; i++) { const x = R(1.5, 14.5), y = R(1.5, 14.5); ellipse(g, x, y, R(0.2, 0.4), 0.2, i % 2 ? 'rgba(120,52,28,0.5)' : 'rgba(255,232,196,0.6)'); }
      for (let i = 0; i < 2; i++) pebble(g, R(2, 14), R(2, 14), R(0.3, 0.55), i ? '#c98a5c' : '#a8603c'); break; }
    case 'mud': for (let i = 0; i < 3; i++) { const x = R(3, 13), y = R(3, 13), w = R(1.2, 2); ellipse(g, x, y, w, w * 0.4, rad(g, x, y, w, 0, 'rgba(240,228,200,0.16)', 1, 'rgba(240,228,200,0)')); } break;
    case 'shallows': { // pale stone terraces just under clear water
      for (let i = 0; i < 4; i++) { const x = R(3.2, 12.8), y = R(3.2, 12.8), w = R(1.8, 2.8), p = blob(x, y, w, w * 0.72, seed + i * 17, 0.16, 9); g.fillStyle = 'rgba(206,244,214,0.55)'; g.fill(p); g.strokeStyle = 'rgba(252,240,186,0.85)'; g.lineWidth = 0.3; g.stroke(p); curve(g, 'rgba(20,120,120,0.35)', 0.24, x - w * 0.8, y + w * 0.62, x, y + w * 0.9, x + w * 0.8, y + w * 0.62); }
      for (let i = 0; i < 3; i++) { const x = R(2, 9), y = R(2.5, 13.5); curve(g, 'rgba(240,255,250,0.6)', 0.24, x, y, x + 2.2, y - 0.7, x + R(3.5, 5), y); } break; }
    case 'water': { // deep turquoise with sunken stone plates and a net of light
      for (let i = 0; i < 3; i++) { const x = R(3.4, 12.6), y = R(3.4, 12.6), w = R(1.7, 2.7), p = blob(x, y, w, w * 0.7, seed + i * 13, 0.16, 9); g.fillStyle = 'rgba(120,226,204,0.2)'; g.fill(p); g.strokeStyle = 'rgba(200,255,236,0.26)'; g.lineWidth = 0.24; g.stroke(p); curve(g, 'rgba(6,84,98,0.4)', 0.26, x - w * 0.8, y + w * 0.6, x, y + w * 0.9, x + w * 0.8, y + w * 0.6); }
      for (let i = 0; i < 4; i++) { const y = 2.4 + i * 3.7 + R(-0.7, 0.7), x = R(0.8, 6.5), w = R(4, 7.5); curve(g, 'rgba(6,90,104,0.4)', 0.4, x, y + 0.5, x + w / 2, y - 0.5, x + w, y + 0.5); curve(g, 'rgba(200,255,244,0.6)', 0.24, x + 0.5, y, x + w / 2, y - 1, x + w - 0.5, y); }
      for (let i = 0; i < 5; i++) { const x = R(2, 13), y = R(2, 13); curve(g, 'rgba(214,255,246,0.4)', 0.16, x, y, x + R(0.6, 1.4), y + R(-1, 1), x + R(1.6, 2.6), y + R(-0.4, 0.4)); }
      for (let i = 0; i < 3; i++) ellipse(g, R(2, 14), R(2, 14), 0.3, 0.16, 'rgba(255,255,255,0.8)'); break; }
  }
}

// ---------------- tall plants (drawn back to front; the front row is also the "cover" that hides a walker's feet) ----------------
function horsetail(g: Ctx, x: number, y: number, h: number, c: string, tip: string | null) {
  line(g, dk(c, 0.35), 0.72, x, y, x, y - h); line(g, c, 0.44, x, y, x, y - h); line(g, lt(c, 0.3), 0.16, x - 0.12, y, x - 0.12, y - h);
  for (let k = 1.3; k < h - 0.4; k += 1.6) { const w = 2 * (1 - k / h) + 0.7; curve(g, dk(c, 0.15), 0.34, x, y - k, x - w * 0.6, y - k - 0.2, x - w, y - k - 1); curve(g, lt(c, 0.25), 0.34, x, y - k, x + w * 0.6, y - k - 0.2, x + w, y - k - 1); line(g, dk(c, 0.5), 0.8, x, y - k, x, y - k + 0.22); }
  if (tip) ellipse(g, x, y - h - 0.5, 0.42, 0.8, lin(g, x - 0.4, 0, x + 0.4, 0, 0, lt(tip, 0.3), 1, dk(tip, 0.25)));
}
function fernClump(g: Ctx, x: number, y: number, s: number, r: () => number, dark = '#2a6a2c', light = '#7ccb5c') {
  shadow(g, x, y + 0.2, s * 0.75, s * 0.22, 0.3);
  for (const a of [-1.3, 1.3, -0.72, 0.72, -0.1]) { const L = s * (0.85 + r() * 0.25), tx = x + Math.sin(a) * L, ty = y - Math.cos(a) * L * 0.9 - 0.4 + Math.abs(a) * s * 0.16; frond(g, x, y, tx, ty, a * 0.4, s * 0.2, dark, Math.abs(a) > 1 ? mix(light, dark, 0.3) : light, 5, 0.2); }
}
function tussock(g: Ctx, x: number, y: number, s: number, r: () => number, c1: string, c2: string, n = 11) {
  shadow(g, x, y + 0.1, s * 0.6, s * 0.18, 0.25);
  for (let i = 0; i < n; i++) { const a = -1 + (i / (n - 1)) * 2 + (r() - 0.5) * 0.2; blade(g, x + a * s * 0.12, y, s * (1.1 - Math.abs(a) * 0.4) * (0.85 + r() * 0.3), a * s * 0.75, s * 0.2, i % 3 === 0 ? c2 : i % 3 === 1 ? c1 : mix(c1, c2, 0.5)); }
}
/** Tufty kinds grow in staggered rows that cross the tile edges. The clumps on an edge are the same in both variants of a kind and are drawn wrapped,
 *  so a patch has no grid; the half that would fall outside a patch is supplied by the 'fringe' frames. */
const ROWS = ['fern', 'marsh', 'tuft', 'turf', 'flowers', 'tundra'];
function clump(g: Ctx, kind: string, x: number, y: number, r: () => number) {
  const R = (a: number, b: number) => a + r() * (b - a);
  switch (kind) {
    case 'fern': fernClump(g, x, y, R(4.2, 4.8), r); break;
    case 'marsh': ellipse(g, x, y, 2.6, 0.6, 'rgba(40,60,40,0.4)'); for (const dx of [-1.7, 1.5, 0]) horsetail(g, x + dx, y - Math.abs(dx) * 0.2, R(4.6, 6.6) - Math.abs(dx) * 0.6, '#5f9a43', dx === 0 ? '#b88a42' : null); break;
    case 'tuft': shadow(g, x, y, 2.6, 0.5, 0.22); for (const dx of [-1.6, 1.4, 0]) horsetail(g, x + dx, y - Math.abs(dx) * 0.2, R(4.4, 6.2) - Math.abs(dx) * 0.5, '#6aa84a', null); break;
    case 'turf': { const h = R(3.6, 4.8); shadow(g, x, y, 2, 0.4, 0.22); // tiny leafless stems that fork and end in spore capsules (Cooksonia and Rhynia style)
      for (const dx of [-1.2, 0, 1.2]) { const hh = h * (dx ? 0.8 : 1), tx = x + dx * 1.5; curve(g, '#3f7a34', 0.36, x + dx * 0.5, y, x + dx * 0.8, y - hh * 0.5, tx, y - hh * 0.7); for (const s of [-1, 1]) { curve(g, '#57953f', 0.28, tx, y - hh * 0.7, tx + s * 0.3, y - hh * 0.9, tx + s * 0.8, y - hh); ellipse(g, tx + s * 0.8, y - hh - 0.25, 0.42, 0.36, '#d9a53c'); ellipse(g, tx + s * 0.72, y - hh - 0.34, 0.16, 0.12, '#f6dc8a'); } } break; }
    case 'flowers': { const s = R(2.8, 3.4), k = Math.floor(R(0, 3)); shadow(g, x, y, s * 0.7, 0.36, 0.22);
      for (const a of [-1, -0.45, 0.45, 1]) blade(g, x, y, s * (1.05 - Math.abs(a) * 0.3), a * s * 0.8, 0.95, a < 0 ? '#3f8a38' : '#5aa648');
      for (const [ox, oh] of [[-1.3, 0.85], [1.1, 1.1]]) { const fx = x + ox, fy = y - s * oh; line(g, '#3f8a38', 0.24, x, y, fx, fy); const pc = ['#fbf6e6', '#f4b8c8', '#f6e28a'][(k + (ox > 0 ? 1 : 0)) % 3];
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ellipse(g, fx + Math.cos(a) * 0.66, fy + Math.sin(a) * 0.56, 0.6, 0.4, pc, a); } ellipse(g, fx, fy, 0.36, 0.32, '#d99a2a'); } break; }
    case 'tundra': tussock(g, x, y, R(3.8, 4.4), r, '#a08c4c', '#d8c684'); break;
  }
}
type Part = 'back' | 'front' | 'all' | 'fringeL' | 'fringeR';
function plants(g: Ctx, name: string, part: Part) {
  const v = name.endsWith('2') ? 2 : 1, base = name.replace(/2$/, ''), r = rng(hashN(name) % 9973), R = (a: number, b: number) => a + r() * (b - a);
  type Pl = { x: number; y: number; draw: () => void }; const L: Pl[] = [];
  const add = (x: number, y: number, draw: () => void) => L.push({ x, y, draw });
  if (ROWS.includes(base)) {
    const sh = rng(hashN(base) % 7919), cl = (x: number, y: number, seed: number) => add(x, y, () => clump(g, base, x, y, rng(seed * 31 + hashN(base) % 97)));
    cl(0, 4.4 + sh() * 0.6, 1); cl(8 + (sh() - 0.5), 3.7 + sh() * 0.6, 2); cl(4 + R(-0.5, 0.5), 9.4 + R(-0.5, 0.5), 3 + v); cl(12 + R(-0.5, 0.5), 9.8 + R(-0.5, 0.5), 5 + v); cl(0, 15 + sh() * 0.4, 7); cl(8 + R(-0.6, 0.6), 14.8 + R(-0.3, 0.4), 8 + v);
    const All: (Pl & { dx: number; dy: number })[] = []; for (const dy of [-16, 0, 16]) for (const dx of [-16, 0, 16]) for (const p of L) All.push({ ...p, dx, dy });
    All.sort((a, b) => a.y + a.dy - b.y - b.dy);
    for (const p of All) { const front = p.y + p.dy >= 13, ok = part === 'all' || (part === 'fringeL' ? p.dx === 16 : part === 'fringeR' ? p.dx === -16 : (part === 'front') === front); if (ok) { g.save(); g.translate(p.dx, p.dy); p.draw(); g.restore(); } }
    return;
  }
  if (part === 'fringeL' || part === 'fringeR') return;
  // other kinds stand as separate objects inside the tile: two back rows and one front row whose roots sit near the bottom edge
  const spots = (n: number, y0: number, y1: number, jx = 1) => Array.from({ length: n }, (_, i) => [2.2 + (i + 0.5) * (11.6 / n) + R(-jx, jx), R(y0, y1)] as [number, number]);
  switch (base) {
    case 'scrub': for (const [x, y] of [...spots(2, 6, 7.5), ...spots(2, 10.5, 11.5), ...spots(2, 14.6, 15.3, 0.6)]) { const s = R(2.3, 3); add(x, y, () => { shadow(g, x, y, s * 1.1, s * 0.3, 0.3); for (const a of [-0.9, -0.3, 0.3, 0.9]) line(g, '#6a4a2c', 0.24, x, y, x + a * s * 0.9, y - s * 0.9); const p = blob(x, y - s * 0.85, s * 1.05, s * 0.72, (x * 7 + y * 3) | 0, 0.2, 9); form(g, p, '#7d8a3c', [x - s, y - s * 1.6, s * 2, s * 1.5], { hi: 0.3, sh: 0.4, lw: 0.22 }); for (let i = 0; i < 6; i++) ellipse(g, x + R(-s * 0.7, s * 0.7), y - s * 0.85 + R(-s * 0.45, s * 0.35), 0.4, 0.26, i % 2 ? 'rgba(190,200,110,0.8)' : 'rgba(70,84,34,0.6)', R(0, 3)); }); }
      for (const [x, y] of spots(3, 12.5, 13.5)) add(x, y, () => tussock(g, x, y, 1.9, r, '#9a8a48', '#c8b86a', 6)); break;
    case 'drift': for (const [x, y] of [...spots(2, 7, 8.5), ...spots(2, 14.4, 15.2, 0.8)]) { const s = R(3.4, 4.2); add(x, y, () => { tussock(g, x + 1.2, y - 0.4, s, r, '#8f7c46', '#c2ae72', 8); const p = blob(x, y - 0.5, s * 0.95, s * 0.36, (x * 5) | 0, 0.12, 9); g.fillStyle = lin(g, 0, y - 2, 0, y + 0.8, 0, '#ffffff', 1, '#c4d2e2'); g.fill(p); }); } break;
    case 'reef': for (const [x, y] of [...spots(2, 6, 7.5), ...spots(3, 10.5, 11.6, 0.6), ...spots(3, 14.6, 15.4, 0.6)]) { const h = R(3.2, 5.2), w = R(1.1, 1.6), col = ['#c98e4a', '#b9744e', '#d6a95e'][Math.floor(R(0, 3))]; add(x, y, () => { // cup-shaped archaeocyath sponges, the Cambrian reef builders
      shadow(g, x, y, w * 1.2, 0.35, 0.25); const p = new Path2D(); p.moveTo(x - w * 0.45, y); p.quadraticCurveTo(x - w * 0.6, y - h * 0.6, x - w, y - h); p.lineTo(x + w, y - h); p.quadraticCurveTo(x + w * 0.6, y - h * 0.6, x + w * 0.45, y); p.closePath();
      form(g, p, col, [x - w, y - h, w * 2, h], { lw: 0.22 }); for (let k = 1; k < 4; k++) curve(g, rgba(dk(col, 0.5), 0.45), 0.16, x - w * (0.5 + k * 0.12), y - h * k / 4, x, y - h * k / 4 + 0.3, x + w * (0.5 + k * 0.12), y - h * k / 4);
      ellipse(g, x, y - h, w, w * 0.34, dk(col, 0.55)); ellipse(g, x, y - h + 0.08, w * 0.72, w * 0.2, dk(col, 0.75)); curve(g, lt(col, 0.5), 0.18, x - w, y - h, x, y - h - w * 0.36, x + w, y - h); }); } break;
    case 'mat': for (const [x, y] of [...spots(2, 4.5, 6.5), ...spots(2, 9, 11), ...spots(2, 13.2, 14.4, 0.8)]) { const s = R(2.4, 3.2); add(x, y, () => { const p = blob(x, y, s, s * 0.5, (x * 9 + y) | 0, 0.2, 9); g.fillStyle = 'rgba(40,40,20,0.25)'; g.fill(blob(x + 0.2, y + 0.3, s, s * 0.5, (x * 9 + y) | 0, 0.2, 9)); form(g, p, '#77885a', [x - s, y - s * 0.5, s * 2, s], { hi: 0.25, sh: 0.3, lw: 0.2 }); for (let i = 0; i < 5; i++) ellipse(g, x + R(-s * 0.6, s * 0.6), y + R(-s * 0.25, s * 0.25), 0.34, 0.2, i % 2 ? 'rgba(170,190,120,0.8)' : 'rgba(60,80,50,0.5)'); }); } break;
  }
  L.sort((a, b) => a.y - b.y);
  for (const p of L) { const front = p.y >= 13; if (part === 'all' || (part === 'front') === front) p.draw(); }
}
/** Plant painters reused by the battle backdrops, so the same era-correct plants appear in both. */
export const PLANT_KIT = { fernClump, horsetail, tussock, plants };
/** Colour of the flecks thrown up when a walker steps into a tile. */
const FLECK: Record<string, string> = { fern: '#5fb04a', turf: '#57953f', scrub: '#8a9444', tuft: '#6aa84a', flowers: '#f4b8c8', tundra: '#c8b46e', drift: '#ffffff', reef: '#d6a95e', mat: '#8a9a66' };

// ---------------- single tiles ----------------
type Draw = { raw: Ctx; g: Ctx; px: number; py: number };
const wood = '#a56f3e', woodD = '#6f4526', ink = '#33241a';
function window1(g: Ctx, x: number, y: number, w: number, h: number, warm = false) {
  rrect(g, x - 0.5, y - 0.5, w + 1, h + 1, 0.5, woodD); rect(g, x, y, w, h, warm ? lin(g, 0, y, 0, y + h, 0, '#ffe7a0', 1, '#f0a840') : lin(g, 0, y, 0, y + h, 0, '#a9dcf2', 1, '#4f93c2'));
  polygon(g, 'rgba(255,255,255,0.38)', x + w * 0.1, y + h, x + w * 0.45, y, x + w * 0.7, y, x + w * 0.35, y + h);
  rect(g, x + w / 2 - 0.25, y, 0.5, h, woodD); rect(g, x, y + h * 0.45, w, 0.5, woodD); rrect(g, x - 1, y + h + 0.4, w + 2, 0.9, 0.3, '#e9dfc6', dk('#e9dfc6', 0.4), 0.15);
}
function wall(g: Ctx) {
  rect(g, 0, 0, 16, 16, lin(g, 0, 0, 0, 11, 0, '#f3ead2', 1, '#e6dabb')); rect(g, 0, 0, 16, 1.2, lin(g, 0, 0, 0, 1.2, 0, '#b49a70', 1, '#d2bd94'));
  rect(g, 0, 12.8, 16, 3.2, lin(g, 0, 12.8, 0, 16, 0, '#b08252', 1, '#7d5530')); rect(g, 0, 12.8, 16, 0.5, '#d2a56c'); rect(g, 0, 15.5, 16, 0.5, '#5c3d22'); rect(g, 0, 12.2, 16, 0.6, 'rgba(90,60,30,0.18)');
}
function drawSingle(D: Draw, name: string) {
  const { g, raw, px, py } = D, fam = FAMILY[name], base = name.replace(/\d$/, ''), v = +(/\d$/.exec(name)?.[0] ?? 1), seed = hashN(name) % 9967;
  if (fam) {
    const tall = TALL.includes(name), plain = !tall && !WET.includes(name);
    soil(raw, px, py, fam, fam === 'water' ? 0 : v + (plain ? 0 : 4)); detail(g, fam, seed);
    if (tall || base === 'marsh') plants(g, name, 'all');
    return;
  }
  switch (name) {
    case 'blank': return;
    case 'block': rect(g, 0, 0, 16, 16, 'rgba(220,40,40,0.45)'); return;
    // ---- outdoor props (see-through background) ----
    case 'rock': stone(g, 8, 9.4, 6.4, 4.6, '#8e897e', 5); stone(g, 4.2, 12, 2.3, 1.7, '#9a958a', 9, false); return;
    case 'boulder': stone(g, 8, 9, 6.6, 5, '#b56c44', 12); stone(g, 12, 12.2, 2.2, 1.6, '#c47c52', 4, false); return;
    case 'ice-rock': { stone(g, 8, 9.6, 6.4, 4.6, '#8796a3', 21); const p = blob(7.6, 6.4, 5.6, 2.6, 8, 0.14, 9); g.fillStyle = lin(g, 0, 3.6, 0, 9, 0, '#ffffff', 1, '#cfdcea'); g.fill(p); g.strokeStyle = 'rgba(120,145,175,0.5)'; g.lineWidth = 0.2; g.stroke(p); return; }
    case 'stromatolite': { shadow(g, 8.4, 13, 7, 2.2, 0.3); const p = new Path2D(); p.moveTo(2, 13); p.bezierCurveTo(1.2, 5, 14.8, 5, 14, 13); p.bezierCurveTo(11, 14.6, 5, 14.6, 2, 13); form(g, p, '#a8926c', [2, 6, 12, 8.6]);
      g.save(); g.clip(p); for (let i = 0; i < 5; i++) curve(g, i % 2 ? 'rgba(80,62,40,0.5)' : 'rgba(225,210,170,0.5)', 0.28, 1.5, 8 + i * 1.3, 8, 6.2 + i * 1.3, 14.5, 8 + i * 1.3); g.restore(); ellipse(g, 7, 7.3, 3, 0.9, 'rgba(96,130,84,0.75)', -0.08); return; }
    case 'cycad': { shadow(g, 8, 14.2, 6, 1.6, 0.3); const p = rrectPath(5.6, 8.6, 4.8, 5.8, 1.6); form(g, p, '#8a6a3c', [5.6, 8.6, 4.8, 5.8]); g.save(); g.clip(p); for (let y = 9; y < 15; y += 1.1) for (let x = 5.4 + ((y * 10 | 0) % 2) * 0.6; x < 11; x += 1.2) line(g, 'rgba(50,32,16,0.45)', 0.18, x, y, x + 0.6, y + 0.6); g.restore();
      for (const [a, c] of [[-1.5, '#2c6a2c'], [1.5, '#2c6a2c'], [-1.05, '#3a8236'], [1.05, '#3a8236'], [-0.55, '#4f9a42'], [0.55, '#4f9a42'], [0, '#66b352']] as const) frond(g, 8, 9.2, 8 + Math.sin(a) * 7.2, 9.2 - Math.cos(a) * 7 + Math.abs(a) * 1.6, a * 0.3, 1.5, dk(c, 0.3), c, 8, 0.24);
      ellipse(g, 8, 8.6, 1.3, 1.5, lin(g, 6.7, 0, 9.3, 0, 0, '#e2b552', 1, '#a8762a')); return; }
    case 'fence': { shadow(g, 8, 15, 8, 1, 0.22); for (const x of [1.6, 9.6]) { rrect(g, x, 3.4, 2.4, 11.4, 0.6, lin(g, x, 0, x + 2.4, 0, 0, lt(wood, 0.25), 1, dk(wood, 0.3)), dk(wood, 0.6), 0.22); ellipse(g, x + 1.2, 3.7, 1.2, 0.5, lt(wood, 0.35)); }
      for (const y of [5.6, 10]) { plank(g, 0, y, 16, 2, wood, y * 3 | 0); rect(g, 0, y, 16, 0.3, 'rgba(255,235,190,0.45)'); rect(g, 0, y + 1.75, 16, 0.25, 'rgba(50,30,14,0.5)'); } for (const x of [2.8, 10.8]) for (const y of [6.6, 11]) ellipse(g, x, y, 0.3, 0.3, '#4a3320'); return; }
    case 'sign': { shadow(g, 8, 14.6, 4, 1, 0.3); rrect(g, 7.2, 8, 1.6, 6.8, 0.3, lin(g, 7.2, 0, 8.8, 0, 0, lt(woodD, 0.3), 1, dk(woodD, 0.2)), dk(woodD, 0.5), 0.2);
      const p = rrect(g, 1.8, 1.8, 12.4, 7.4, 0.9, lin(g, 0, 1.8, 0, 9.2, 0, '#d9b06c', 1, '#b58848'), '#5a3c20', 0.4); g.save(); g.clip(p); rect(g, 1.8, 1.8, 12.4, 0.6, 'rgba(255,240,200,0.5)'); g.restore();
      for (const [y, w] of [[3.9, 8], [5.4, 6.4], [6.9, 7.4]]) line(g, 'rgba(84,52,24,0.75)', 0.5, 8 - w / 2, y, 8 + w / 2, y); return; }
    case 'lamp': { shadow(g, 8, 15, 3, 0.9, 0.3); ellipse(g, 8, 3, 6.2, 6.2, rad(g, 8, 3, 6.2, 0, 'rgba(255,225,130,0.5)', 1, 'rgba(255,225,130,0)'));
      rrect(g, 7.3, 4.6, 1.4, 10, 0.3, lin(g, 7.3, 0, 8.7, 0, 0, '#6a625a', 1, '#2e2924')); rrect(g, 5.8, 13.8, 4.4, 1.4, 0.5, '#3a342e'); polygon(g, '#3a342e', 5.6, 1.6, 10.4, 1.6, 9.4, 0.3, 6.6, 0.3);
      rrect(g, 6.1, 1.6, 3.8, 3.6, 0.5, lin(g, 0, 1.6, 0, 5.2, 0, '#fff6c8', 1, '#ffcf5a'), '#3a342e', 0.3); rect(g, 7.85, 1.6, 0.3, 3.6, 'rgba(58,52,46,0.7)'); return; }
    case 'chest': { shadow(g, 8.4, 14.6, 6.6, 1.5, 0.34); const b = rrect(g, 2.2, 7.4, 11.6, 7, 0.5, '#8a5a2e', '#3f2610', 0.4); g.save(); g.clip(b); for (let i = 0; i < 3; i++) plank(g, 2.2, 7.4 + i * 2.4, 11.6, 2.4, i % 2 ? '#8a5a2e' : '#9a6836', i + 11); g.restore();
      const l = new Path2D(); l.moveTo(2, 7.6); l.bezierCurveTo(2, 1.6, 14, 1.6, 14, 7.6); l.closePath(); form(g, l, '#9a6836', [2, 2.4, 12, 5.4], { lw: 0.4 }); g.save(); g.clip(l); for (const y of [4.2, 5.9]) rect(g, 2, y, 12, 0.22, 'rgba(50,28,10,0.5)'); g.restore();
      for (const x of [3.4, 11.2]) { rect(g, x, 2.6, 1.5, 12, lin(g, x, 0, x + 1.5, 0, 0, '#ffe48a', 0.5, '#d9a23c', 1, '#8f5f18')); rect(g, x, 2.6, 0.25, 12, 'rgba(60,35,10,0.5)'); }
      rect(g, 2, 7.2, 12, 0.9, lin(g, 0, 7.2, 0, 8.1, 0, '#ffe48a', 1, '#a8731f')); rrect(g, 6.9, 6.6, 2.2, 3, 0.5, lin(g, 6.9, 6.6, 9.1, 9.6, 0, '#fff2b0', 1, '#c2872a'), '#5a3a10', 0.25); ellipse(g, 8, 8.2, 0.42, 0.55, '#3a2410');
      for (const [x, y] of [[5.4, 3.3], [9.6, 3.6]]) ellipse(g, x, y, 0.7, 0.3, 'rgba(255,255,255,0.35)', -0.3); return; }
    case 'cannon': { shadow(g, 8.2, 14.8, 7, 1.3, 0.34); rrect(g, 3, 9.6, 9.6, 3.6, 0.6, lin(g, 0, 9.6, 0, 13.2, 0, '#a8703c', 1, '#6a4220'), '#3f2610', 0.35); for (const x of [5.2, 10.4]) { ellipse(g, x, 13.2, 2.1, 2.1, '#3a2614'); ellipse(g, x, 13.2, 1.5, 1.5, lin(g, x - 1.5, 11.7, x + 1.5, 14.7, 0, '#b07a44', 1, '#6f4826')); ellipse(g, x, 13.2, 0.5, 0.5, '#2a1c10'); }
      const b = new Path2D(); b.moveTo(1.6, 6.6); b.lineTo(14.2, 5.2); b.quadraticCurveTo(15, 7.4, 14.4, 9.2); b.lineTo(1.8, 10.4); b.quadraticCurveTo(0.6, 8.6, 1.6, 6.6); b.closePath(); g.fillStyle = lin(g, 0, 5.2, 0, 10.4, 0, '#8a929a', 0.35, '#4a5058', 1, '#1e2126'); g.fill(b); g.strokeStyle = '#14161a'; g.lineWidth = 0.35; g.stroke(b);
      for (const x of [3.4, 7.4, 12.4]) line(g, '#1e2126', 0.7, x, 6.5 - (x - 1.6) * 0.11 - 0.1, x + 0.1, 10.4 - (x - 1.8) * 0.095 + 0.1); ellipse(g, 14.5, 7.2, 0.7, 1.9, '#0c0d10'); ellipse(g, 1.3, 8.5, 0.9, 0.9, '#4a5058'); line(g, 'rgba(255,255,255,0.45)', 0.3, 3, 6.9, 13, 5.8); return; }
    case 'anchor': { shadow(g, 8.2, 14.8, 5.6, 1.2, 0.3); const I1 = '#5a626c', I0 = '#22262c'; for (const [c, w] of [[I0, 1.9], [I1, 1.1]] as const) { line(g, c, w, 8, 3.6, 8, 13.4); line(g, c, w, 4.6, 5.6, 11.4, 5.6); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(3, 9.6); g.quadraticCurveTo(8, 17.4, 13, 9.6); g.stroke(); g.beginPath(); g.arc(8, 2.6, 1.3, 0, TAU); g.stroke(); }
      polygon(g, I0, 1.6, 10.6, 4.4, 9.4, 3.4, 12.2); polygon(g, I0, 14.4, 10.6, 11.6, 9.4, 12.6, 12.2); line(g, 'rgba(255,255,255,0.4)', 0.3, 7.6, 4, 7.6, 12.6); curve(g, '#c9b48a', 0.5, 9.2, 2.6, 12.6, 6, 10.4, 10.4); curve(g, '#8a7850', 0.2, 9.4, 2.9, 12.8, 6.2, 10.6, 10.6); return; }
    case 'jolly': { shadow(g, 8, 15, 3, 0.9, 0.3); rrect(g, 7.2, 0.8, 1.2, 14.2, 0.4, lin(g, 7.2, 0, 8.4, 0, 0, '#b08c5a', 1, '#5f4426')); ellipse(g, 7.8, 0.9, 0.9, 0.9, lin(g, 7, 0, 9, 2, 0, '#fbe08a', 1, '#c2872a')); rrect(g, 5.8, 14.2, 4, 1.2, 0.5, '#5f584c');
      const f = new Path2D(); f.moveTo(8.4, 1.8); f.quadraticCurveTo(11.5, 0.8, 15.4, 2.4); f.quadraticCurveTo(14.4, 5, 15.4, 8); f.quadraticCurveTo(11.6, 6.8, 8.4, 8.2); f.closePath(); g.fillStyle = lin(g, 8.4, 0, 15.4, 0, 0, '#2a2a30', 0.5, '#15151a', 1, '#2e2e36'); g.fill(f); g.strokeStyle = '#08080a'; g.lineWidth = 0.3; g.stroke(f);
      ellipse(g, 11.8, 4.2, 1.25, 1.15, '#f4efe2'); rect(g, 11.1, 4.9, 1.4, 0.8, '#f4efe2'); ellipse(g, 11.35, 4.1, 0.32, 0.36, '#15151a'); ellipse(g, 12.25, 4.1, 0.32, 0.36, '#15151a'); line(g, '#f4efe2', 0.4, 10.2, 6, 13.4, 7.2); line(g, '#f4efe2', 0.4, 13.4, 6, 10.2, 7.2); return; }
    case 'shells': { for (const [x, y, c, a] of [[4.6, 10.4, '#f6d8c2', 0.3], [10.8, 6, '#f2e6d0', -0.5], [11.6, 12.4, '#e8b89a', 0.9]] as const) { ellipse(g, x + 0.2, y + 0.5, 1.5, 0.7, 'rgba(60,40,20,0.25)'); const q = new Path2D(); q.moveTo(x, y + 1.1); q.bezierCurveTo(x - 2.2, y + 0.6, x - 1.6, y - 1.6, x, y - 1.5); q.bezierCurveTo(x + 1.6, y - 1.6, x + 2.2, y + 0.6, x, y + 1.1); g.save(); g.translate(x, y); g.rotate(a); g.translate(-x, -y); form(g, q, c, [x - 1.8, y - 1.5, 3.6, 2.6], { lw: 0.2 }); for (const d of [-0.9, 0, 0.9]) line(g, 'rgba(150,100,70,0.5)', 0.14, x, y + 1, x + d, y - 1.1); g.restore(); } return; }
    case 'starfish': { ellipse(g, 8.3, 9.3, 3.6, 1.6, 'rgba(60,40,20,0.22)'); const q = new Path2D(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 1.3 : 3.8; const x = 8 + Math.cos(a) * r, y = 8.4 + Math.sin(a) * r * 0.86; i ? q.lineTo(x, y) : q.moveTo(x, y); } q.closePath(); form(g, q, '#e8743a', [4.2, 5, 7.6, 6.8], { lw: 0.25 }); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; for (const r of [1, 2, 2.9]) ellipse(g, 8 + Math.cos(a) * r, 8.4 + Math.sin(a) * r * 0.86, 0.2, 0.2, '#ffd0a0'); } return; }
    case 'bush': case 'bush3': { const snow = name === 'bush3', r = rng(seed); shadow(g, 8, 14.6, 7.4, 1.6, 0.34); const C3: [string, string, string] = snow ? ['#1c4a40', '#2c6a58', '#5a9a84'] : ['#184f26', '#2f7d38', '#74c25a'];
      for (const [x, y, rx, ry] of [[4.6, 10.4, 4.4, 4], [11.4, 10.2, 4.4, 4.2], [8, 6.6, 5.2, 4.6], [8, 11.6, 5.6, 3.4]] as const) { const p = blob(x, y, rx, ry, seed + x * 3, 0.12, 10); form(g, p, C3[1], [x - rx, y - ry, rx * 2, ry * 2], { hi: 0.34, sh: 0.5, lw: 0.3 }); g.save(); g.clip(p); for (let k = 0; k < 16; k++) { const a = r() * TAU, d = r() * 0.9, lx = x + Math.cos(a) * rx * d, ly = y + Math.sin(a) * ry * d; curve(g, ly < y ? rgba(C3[2], 0.9) : rgba(C3[0], 0.6), 0.4, lx - 1, ly + 0.3, lx, ly - 0.7, lx + 1, ly + 0.3); } g.restore(); }
      if (snow) for (const [x, y, w] of [[8, 3.2, 3.6], [4.4, 7.4, 2.6], [11.6, 7.2, 2.6]]) ellipse(g, x, y, w, 1.1, 'rgba(255,255,255,0.95)'); else for (const [x, y] of [[5, 8], [11, 6.4], [9, 11]]) ellipse(g, x, y, 0.5, 0.5, seed % 2 ? '#f6e28a' : '#e8506a'); return; }
    case 'bush2': { shadow(g, 8, 14.8, 6.6, 1.3, 0.32); for (const a of [-1.5, 1.5, -1.05, 1.05, -0.6, 0.6, -0.2, 0.2]) { const L = 7.4 - Math.abs(a) * 0.9; frond(g, 8, 13.6, 8 + Math.sin(a) * L, 13.6 - Math.cos(a) * L * 0.95 + Math.abs(a) * 1.6, a * 0.5, 1.9, '#144a24', Math.abs(a) > 1 ? '#2a7a38' : '#5fb04c', 10, 0.3); } ellipse(g, 8, 13.6, 1.6, 1, '#5a3e1e'); return; }
    case 'sapling': { shadow(g, 8.4, 14.8, 5, 1.2, 0.32); rect(g, 7.3, 10, 1.4, 5, lin(g, 7.3, 0, 8.7, 0, 0, '#8a6038', 1, '#3f2812')); ([[11.6, 5.6], [8.4, 4.4], [5.2, 3]] as const).forEach(([y, hw], i) => { const p = new Path2D(); p.moveTo(8, y - hw * 1.1 - 1.6); p.quadraticCurveTo(8 - hw * 0.5, y - 1.4, 8 - hw, y + 0.8); for (let k = 0; k < 4; k++) { const x1 = 8 - hw + ((k + 1) / 4) * 2 * hw; p.quadraticCurveTo(x1 - hw / 4, y + 1.9, x1, y + 0.8); } p.quadraticCurveTo(8 + hw * 0.5, y - 1.4, 8, y - hw * 1.1 - 1.6); p.closePath(); g.fillStyle = lin(g, 8 - hw, y - hw, 8 + hw, y + 2, 0, '#5aa85a', 0.5, '#2f7040', 1, '#143a24'); g.fill(p); g.strokeStyle = '#0c2416'; g.lineWidth = 0.28; g.stroke(p); g.save(); g.clip(p); for (let k = 0; k < 7; k++) line(g, 'rgba(150,220,130,0.7)', 0.2, 8 - hw * 0.7 + k * hw * 0.2, y - 2 + (k % 2), 8 - hw * 0.75 + k * hw * 0.2, y - 0.8 + (k % 2)); g.restore(); void i; }); return; }
    case 'den': { // an Alpha's den: a dark cave mouth in a rock mound, two amber eyes inside, claw marks and a bone at the sill
      shadow(g, 8, 14.6, 7.6, 1.6, 0.36); const m = new Path2D(); m.moveTo(0.6, 14.6); m.bezierCurveTo(0.4, 6, 4, 1.2, 8, 1.2); m.bezierCurveTo(12, 1.2, 15.6, 6, 15.4, 14.6); m.closePath(); form(g, m, '#8a7f72', [0.6, 1.2, 14.8, 13.4], { lw: 0.4 });
      g.save(); g.clip(m); for (const [x, y, w] of [[2, 5, 4], [9, 3.4, 4.4], [11, 8, 3.4], [1.4, 9.6, 2.6]] as const) rect(g, x, y, w, 0.3, 'rgba(40,34,28,0.45)'); g.restore();
      const c = new Path2D(); c.moveTo(3.6, 14.6); c.bezierCurveTo(3.4, 9, 5.4, 5.6, 8, 5.6); c.bezierCurveTo(10.6, 5.6, 12.6, 9, 12.4, 14.6); c.closePath(); g.fillStyle = '#0d0907'; g.fill(c); g.strokeStyle = '#2a211a'; g.lineWidth = 0.5; g.stroke(c);
      for (const x of [6.3, 9.7]) { ellipse(g, x, 9.6, 1.05, 0.7, '#ffb52e'); ellipse(g, x, 9.6, 0.3, 0.62, '#2a1404'); }
      for (const x of [1.6, 2.5, 3.4]) line(g, '#3a3027', 0.35, x, 3.6 + x * 0.3, x + 0.9, 6.4 + x * 0.3); line(g, '#8a7a5c', 1.2, 9.6, 14.2, 13.2, 13.4); line(g, '#f4ecd4', 0.7, 9.6, 14.2, 13.2, 13.4); break; }
    case 'pack': { // a lost field pack: canvas rucksack with a bedroll and a buckle
      shadow(g, 8, 14.2, 5.6, 1.4, 0.34); rrect(g, 3.6, 3.4, 8.8, 3, 1.4, '#c9b27a', '#5a4a2a', 0.4); rrect(g, 4, 5.6, 8, 8.6, 1.6, '#5f7a46', '#2c3a20', 0.45); rrect(g, 4.8, 6.2, 6.4, 3.2, 1, '#77935a', '#2c3a20', 0.3);
      rrect(g, 5.4, 10.4, 5.2, 3.2, 0.8, '#4d6638', '#2c3a20', 0.3); rect(g, 7.5, 7.2, 1, 1.4, '#e8c35a'); line(g, '#3f2a14', 0.6, 5.2, 5.8, 5.2, 13.6); line(g, '#3f2a14', 0.6, 10.8, 5.8, 10.8, 13.6); break; }
    case 'dig': { // a dig spot: a cracked slab with a bone tip showing and a small marker flag
      shadow(g, 8, 13.8, 7.2, 1.7, 0.32); ellipse(g, 8, 11.2, 6.6, 3.6, '#5f4a36'); ellipse(g, 8, 10.6, 6.2, 3.2, '#a88a62'); ellipse(g, 7.4, 10.1, 4.6, 2.1, '#c4a678');
      line(g, '#5f4a36', 0.45, 3.4, 10.6, 6.2, 9.6); line(g, '#5f4a36', 0.45, 6.2, 9.6, 7.4, 11.6); line(g, '#5f4a36', 0.45, 7.4, 11.6, 10.8, 10.4); line(g, '#5f4a36', 0.35, 9.2, 8.6, 10.8, 10.4);
      line(g, '#8a7a5c', 1.5, 5.2, 11.2, 8.4, 9.4); line(g, '#f4ecd4', 0.95, 5.2, 11.2, 8.4, 9.4); ellipse(g, 8.7, 9.2, 0.95, 0.8, '#f4ecd4'); ellipse(g, 4.9, 11.4, 0.9, 0.75, '#f4ecd4');
      line(g, '#3f2610', 0.6, 12.2, 12.2, 12.2, 4.2); g.fillStyle = '#e0452f'; g.beginPath(); g.moveTo(12.4, 4.2); g.lineTo(15.4, 5.4); g.lineTo(12.4, 6.8); g.closePath(); g.fill(); break; }
    case 'bones': { // a half-buried rib cage
      shadow(g, 8, 13.6, 7.4, 1.6, 0.3); const B = '#efe6cc', D = '#8a7a5c';
      for (let i = 0; i < 5; i++) { const x = 3 + i * 2.5, h = 6.4 - Math.abs(i - 2) * 1.1; curve(g, D, 1.15, x, 12.6, x - 1.6, 12.6 - h, x + 1.2, 12.4 - h * 0.92); curve(g, B, 0.75, x, 12.6, x - 1.6, 12.6 - h, x + 1.2, 12.4 - h * 0.92); curve(g, 'rgba(255,255,250,0.8)', 0.2, x - 0.5, 11.4, x - 1.5, 12.4 - h, x + 0.4, 12.5 - h); }
      curve(g, D, 1.5, 1.4, 12.9, 8, 11.6, 14.8, 13); curve(g, B, 1.05, 1.4, 12.9, 8, 11.6, 14.8, 13); for (let i = 0; i < 6; i++) ellipse(g, 2.6 + i * 2.2, 12.6 - Math.sin(i / 5 * Math.PI) * 0.9, 0.5, 0.6, D);
      ellipse(g, 3, 14.2, 2.2, 0.6, 'rgba(120,52,28,0.35)'); ellipse(g, 12.4, 14.3, 2.4, 0.6, 'rgba(120,52,28,0.35)'); return; }
    case 'skull': { // the long-jawed skull of a big hunter
      shadow(g, 8, 13.8, 7.2, 1.5, 0.3); const p = new Path2D(); p.moveTo(1.6, 9.2); p.bezierCurveTo(2, 5.6, 6.2, 4.4, 9.4, 5); p.bezierCurveTo(12.6, 4.2, 15, 6.2, 14.6, 9); p.bezierCurveTo(14.4, 10.8, 12.6, 11.2, 11.2, 10.8); p.lineTo(4.4, 11.4); p.bezierCurveTo(2.8, 11.6, 1.6, 10.8, 1.6, 9.2); p.closePath();
      form(g, p, '#ece2c6', [1.6, 4.4, 13, 7], { lw: 0.3 }); ellipse(g, 11.6, 7.6, 1.3, 1.1, '#3a2a1c'); ellipse(g, 8.2, 7.9, 0.9, 0.7, '#5a4630'); ellipse(g, 3.2, 8.6, 0.5, 0.4, '#5a4630');
      for (let i = 0; i < 6; i++) polygon(g, '#fbf6e4', 2.6 + i * 1.3, 11.2, 3.4 + i * 1.3, 11.1, 3 + i * 1.3, 12.5);
      const j = new Path2D(); j.moveTo(3, 12.6); j.quadraticCurveTo(8, 13.9, 13.4, 11.6); j.lineTo(13.2, 13); j.quadraticCurveTo(8, 15, 3.2, 13.6); j.closePath(); form(g, j, '#dccfae', [3, 11.6, 10.4, 3.4], { lw: 0.26 }); line(g, 'rgba(90,70,48,0.5)', 0.18, 6, 5.8, 8, 6.6); return; }
    case 'redflower': { // low leaves with scarlet blooms (walkable)
      const r = rng(seed); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; frond(g, 8, 10.6, 8 + Math.cos(a) * 4.4, 10.6 + Math.sin(a) * 2.6, 0.3, 1.2, '#1f5a2a', '#4f9a44', 5, 0.2); }
      for (const [x, y] of [[5, 7.6], [10.6, 6.8], [8, 9.8], [11.8, 10.6], [4.2, 11]]) { ellipse(g, x + 0.2, y + 0.5, 1.5, 0.8, 'rgba(40,10,10,0.3)'); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + r(); ellipse(g, x + Math.cos(a) * 0.8, y + Math.sin(a) * 0.6, 0.75, 0.55, k % 2 ? '#e0362c' : '#f2584a'); } ellipse(g, x, y, 0.42, 0.34, '#ffd24a'); } return; }
    case 'barrel': { shadow(g, 8.4, 14.4, 5.6, 1.5, 0.32); const p = new Path2D(); p.moveTo(4, 3); p.bezierCurveTo(1.8, 6, 1.8, 11, 4, 14); p.lineTo(12, 14); p.bezierCurveTo(14.2, 11, 14.2, 6, 12, 3); p.closePath(); form(g, p, '#9d6638', [2.5, 3, 11, 11]);
      g.save(); g.clip(p); for (const x of [5.3, 8, 10.7]) line(g, 'rgba(60,35,15,0.4)', 0.2, x, 3, x + (x - 8) * 0.12, 14); for (const y of [5, 12]) { rect(g, 0, y, 16, 1.1, '#5a5148'); rect(g, 0, y, 16, 0.3, '#9a9186'); } g.restore(); ellipse(g, 8, 3, 4, 1.1, lin(g, 0, 2, 0, 4, 0, '#c18a52', 1, '#8a5a30')); g.strokeStyle = '#5a3a1c'; g.lineWidth = 0.25; g.beginPath(); g.ellipse(8, 3, 4, 1.1, 0, 0, TAU); g.stroke(); return; }
    case 'crate': { shadow(g, 8.4, 14.6, 6.4, 1.4, 0.32); const p = rrect(g, 2, 3, 12, 11.6, 0.6, '#b98a56', '#5a3c20', 0.4); g.save(); g.clip(p); for (let i = 0; i < 4; i++) plank(g, 2, 3 + i * 2.9, 12, 2.9, i % 2 ? '#b98a56' : '#c2945e', i + 3); for (let i = 1; i < 4; i++) rect(g, 2, 3 + i * 2.9 - 0.1, 12, 0.22, 'rgba(70,42,18,0.5)');
      g.strokeStyle = '#8d6238'; g.lineWidth = 1.5; g.strokeRect(2.75, 3.75, 10.5, 10.1); line(g, '#8d6238', 1.4, 3, 4, 13, 14); g.strokeStyle = 'rgba(255,235,190,0.35)'; g.lineWidth = 0.2; g.strokeRect(2.2, 3.2, 11.6, 11.2); g.restore(); return; }
    case 'log': { shadow(g, 8, 13.8, 8, 1.6, 0.3); const p = rrectPath(0.6, 6.6, 14.2, 6.8, 3); form(g, p, '#7a4d2a', [0.6, 6.6, 14.2, 6.8]); g.save(); g.clip(p); for (let i = 0; i < 5; i++) curve(g, 'rgba(45,25,10,0.4)', 0.2, 1 + i * 2.6, 7, 2.4 + i * 2.6, 10, 1.2 + i * 2.6, 13.2); g.restore();
      ellipse(g, 13.2, 10, 2.2, 3.4, lin(g, 11, 0, 15.4, 0, 0, '#e2c08e', 1, '#b98f5c')); for (const k of [0.7, 0.4]) { g.strokeStyle = 'rgba(120,80,40,0.6)'; g.lineWidth = 0.2; g.beginPath(); g.ellipse(13.2, 10, 2.2 * k, 3.4 * k, 0, 0, TAU); g.stroke(); } ellipse(g, 4.4, 7.4, 2.2, 0.7, 'rgba(110,160,80,0.7)'); return; }
    case 'tent': { shadow(g, 8, 14.8, 8, 1.4, 0.32); polygon(g, lin(g, 0, 2, 16, 14, 0, '#f2b455', 1, '#c46f1e'), 0.6, 14.6, 8, 1.4, 15.4, 14.6); polygon(g, lin(g, 8, 0, 16, 0, 0, '#fbeed0', 1, '#d9c49a'), 8, 1.4, 15.4, 14.6, 9.4, 14.6);
      polygon(g, '#3a2818', 5.4, 14.6, 8, 7.4, 10.4, 14.6); polygon(g, '#e9a548', 5.4, 14.6, 8, 7.4, 6.8, 14.6); g.strokeStyle = '#6a3c14'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(0.6, 14.6); g.lineTo(8, 1.4); g.lineTo(15.4, 14.6); g.closePath(); g.stroke(); line(g, '#5a3c20', 0.4, 8, 0.4, 8, 2); return; }
    // ---- trail and trial pieces ----
    case 'dock': case 'bridge': case 'bridge2': { const vert = name === 'bridge2'; if (vert) { g.translate(16, 0); g.rotate(Math.PI / 2); }
      for (let i = 0; i < 4; i++) { plank(g, 0, i * 4, 16, 4, i % 2 ? '#a9774a' : '#b58352', seed + i); rect(g, 0, i * 4, 16, 0.3, 'rgba(255,230,180,0.35)'); rect(g, 0, i * 4 + 3.7, 16, 0.3, 'rgba(50,28,12,0.55)'); for (const x of i % 2 ? [3, 11] : [5.4, 13]) { ellipse(g, x, i * 4 + 2, 0.34, 0.34, '#4f3620'); ellipse(g, x - 0.08, i * 4 + 1.92, 0.14, 0.14, '#c9a57a'); } }
      if (name !== 'dock') for (const y of [0, 14.4]) { rect(g, 0, y, 16, 1.6, lin(g, 0, y, 0, y + 1.6, 0, '#8d5f36', 1, '#5c3a1e')); rect(g, 0, y, 16, 0.3, 'rgba(255,225,170,0.5)'); for (const x of [1.4, 9.4]) rrect(g, x, y - 0.2, 1.6, 2, 0.3, '#6f4526', '#3c2412', 0.2); } return; }
    case 'cliff': case 'cliff2': { soil(raw, px, py, 'cliff', 0); const r = rng(seed), k = name === 'cliff' ? 0 : 1.6;
      rect(g, 0, 4.6 + k, 16, 1.5, 'rgba(250,206,150,0.4)'); rect(g, 0, 10.2 + k, 16, 1.7, 'rgba(96,26,22,0.36)'); rect(g, 0, 13.2 + k, 16, 0.9, 'rgba(255,224,170,0.3)');
      for (let i = 0; i < 4; i++) { const y = 2 + i * 4 + k; rect(g, 0, y, 16, 1.3, lin(g, 0, y, 0, y + 1.3, 0, 'rgba(40,28,20,0.4)', 1, 'rgba(40,28,20,0)')); rect(g, 0, y - 0.45, 16, 0.45, 'rgba(235,215,190,0.3)'); }
      for (let i = 0; i < 5; i++) { const x = 2 + r() * 12, y = 2 + r() * 11; line(g, 'rgba(45,30,22,0.45)', 0.22, x, y, x + (r() - 0.5) * 1.4, y + 1.2 + r() * 2); } for (let i = 0; i < 3; i++) { const x = 2 + r() * 11, y = 2.5 + r() * 11; rrect(g, x, y, 1.6 + r() * 1.6, 0.9, 0.3, 'rgba(240,222,198,0.22)'); } return; }
    case 'stairs': { rect(g, 0, 0, 16, 16, '#b9ad96'); for (let i = 0; i < 4; i++) { const y = i * 4; rect(g, 0, y, 16, 2.7, lin(g, 0, y, 0, y + 2.7, 0, '#ddd3bd', 1, '#c5baa2')); rect(g, 0, y + 2.7, 16, 1.3, lin(g, 0, y + 2.7, 0, y + 4, 0, '#8c816c', 1, '#6f6553')); rect(g, 0, y, 16, 0.25, 'rgba(255,250,235,0.6)'); }
      for (const x of [0, 15]) rect(g, x, 0, 1, 16, 'rgba(80,70,55,0.35)'); return; }
    case 'arena': case 'arena2': { soil(raw, px, py, 'arena', 0); const a2 = name === 'arena2'; g.strokeStyle = 'rgba(80,34,16,0.55)'; g.lineWidth = 0.3; g.strokeRect(0, 0, 16, 16); g.strokeStyle = 'rgba(255,214,170,0.35)'; g.lineWidth = 0.25; g.strokeRect(0.4, 0.4, 15.2, 15.2);
      if (a2) { polygon(g, '#f1dcae', 8, 2.6, 13.4, 8, 8, 13.4, 2.6, 8); polygon(g, '#1cb0ae', 8, 4.2, 11.8, 8, 8, 11.8, 4.2, 8); polygon(g, '#7fe4d0', 8, 5.6, 10.4, 8, 8, 8.4, 5.6, 8); g.strokeStyle = 'rgba(90,40,16,0.7)'; g.lineWidth = 0.3; g.beginPath(); g.moveTo(8, 2.6); g.lineTo(13.4, 8); g.lineTo(8, 13.4); g.lineTo(2.6, 8); g.closePath(); g.stroke(); }
      else { line(g, 'rgba(80,34,16,0.4)', 0.25, 8, 0, 8, 16); line(g, 'rgba(80,34,16,0.4)', 0.25, 0, 8, 16, 8); } return; }
    case 'gate': { shadow(g, 8, 15, 8, 1.2, 0.35); for (const x of [0, 12.4]) { const p = rrect(g, x, 1.4, 3.6, 13.6, 0.5, lin(g, x, 0, x + 3.6, 0, 0, '#c9c0ac', 1, '#8a8170'), '#4f483c', 0.3); g.save(); g.clip(p); for (let y = 4; y < 15; y += 3) rect(g, x, y, 3.6, 0.25, 'rgba(60,54,44,0.5)'); g.restore(); rrect(g, x - 0.3, 0.6, 4.2, 1.6, 0.4, '#d8d0bc', '#4f483c', 0.3); }
      const d = rrect(g, 3.6, 3, 8.8, 12, 0.3, lin(g, 0, 3, 0, 15, 0, '#8f5f35', 1, '#63401f'), '#33200f', 0.35); g.save(); g.clip(d); for (let x = 5.8; x < 12; x += 2.2) rect(g, x, 3, 0.22, 12, 'rgba(40,22,8,0.55)'); for (const y of [5, 11.6]) { rect(g, 3.6, y, 8.8, 1.2, '#4a443c'); rect(g, 3.6, y, 8.8, 0.3, '#8f887c'); } g.restore();
      rect(g, 7.85, 3, 0.3, 12, '#2a180a'); ellipse(g, 8, 8.6, 1.5, 1.5, '#3a342c'); ellipse(g, 8, 8.6, 1.1, 1.1, lin(g, 7, 7.5, 9, 9.7, 0, '#f6c66a', 1, '#b9741c')); rect(g, 7.75, 8.1, 0.5, 1.1, '#3a2a12'); return; }
    case 'banner': case 'flag': { const fl = name === 'flag'; shadow(g, 8, 15, 3, 0.9, 0.3); rrect(g, 7.4, 0.8, 1.2, 14.2, 0.4, lin(g, 7.4, 0, 8.6, 0, 0, '#b08c5a', 1, '#5f4426')); ellipse(g, 8, 0.9, 0.9, 0.9, lin(g, 7, 0, 9, 2, 0, '#fbe08a', 1, '#c2872a')); rrect(g, 6, 14.2, 4, 1.2, 0.5, '#5f584c');
      if (fl) { const p = new Path2D(); p.moveTo(8.6, 2); p.bezierCurveTo(11, 0.8, 12.5, 3.4, 15.4, 2.2); p.lineTo(15.2, 7.6); p.bezierCurveTo(12.5, 8.8, 11, 6.2, 8.6, 7.4); p.closePath(); form(g, p, '#2f8f86', [8.6, 1.4, 6.8, 7], { lw: 0.25 }); g.save(); g.clip(p); rect(g, 8.6, 4.2, 7, 1, 'rgba(255,240,200,0.75)'); g.restore(); }
      else { line(g, '#5f4426', 0.6, 3.4, 2.4, 12.6, 2.4); const p = new Path2D(); p.moveTo(4, 2.6); p.lineTo(12, 2.6); p.lineTo(12, 11.4); p.lineTo(8, 9.6); p.lineTo(4, 11.4); p.closePath(); form(g, p, '#c2392b', [4, 2.6, 8, 9], { lw: 0.25 }); g.save(); g.clip(p); rect(g, 4, 2.6, 8, 0.9, '#e9b548'); g.restore(); polygon(g, '#f6c66a', 8, 4.6, 9.5, 6.3, 8, 8, 6.5, 6.3); polygon(g, '#b9741c', 8, 5.4, 8.8, 6.3, 8, 7.2, 7.2, 6.3); } return; }
    case 'statue': { shadow(g, 8.3, 14.8, 6, 1.4, 0.35); rrect(g, 3, 11, 10, 3.8, 0.5, lin(g, 3, 0, 13, 0, 0, '#d2cab6', 1, '#8a8272'), '#4f483c', 0.3); rect(g, 3.2, 11.2, 9.6, 0.4, 'rgba(255,250,235,0.6)');
      // an ammonite on a plinth: a fossil everyone recognises, so it suits every era's hall
      const cx = 8, cy = 6.4; ellipse(g, cx, cy, 4.9, 4.9, '#4f483c'); ellipse(g, cx, cy, 4.6, 4.6, lin(g, 3, 2, 13, 11, 0, '#e2dac6', 1, '#8f8776'));
      g.strokeStyle = 'rgba(70,62,50,0.75)'; g.lineWidth = 0.3; g.beginPath(); for (let t = 0; t < 3.2 * TAU; t += 0.1) { const rr = 4.4 * Math.exp(-0.16 * t); const x = cx + Math.cos(t + 0.6) * rr, y = cy + Math.sin(t + 0.6) * rr; t ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(g, 'rgba(70,62,50,0.4)', 0.18, cx + Math.cos(a) * 2.9, cy + Math.sin(a) * 2.9, cx + Math.cos(a + 0.12) * 4.5, cy + Math.sin(a + 0.12) * 4.5); } ellipse(g, cx - 1.6, cy - 2, 1.6, 0.9, 'rgba(255,255,245,0.3)', -0.6); return; }
    case 'torch': { shadow(g, 8, 15, 3, 0.9, 0.3); ellipse(g, 8, 4, 6.5, 6.5, rad(g, 8, 4, 6.5, 0, 'rgba(255,190,80,0.55)', 1, 'rgba(255,190,80,0)'));
      rrect(g, 7.2, 7.4, 1.6, 7.6, 0.3, lin(g, 7.2, 0, 8.8, 0, 0, '#9a9286', 1, '#4a443c')); rrect(g, 5.8, 14, 4.4, 1.3, 0.5, '#5f584c'); polygon(g, lin(g, 5, 0, 11, 0, 0, '#b0a898', 1, '#5f584c'), 5, 5.8, 11, 5.8, 9.6, 8, 6.4, 8);
      const f = new Path2D(); f.moveTo(8, 0.4); f.bezierCurveTo(10.6, 2.6, 10.8, 4.6, 9.8, 6); f.lineTo(6.2, 6); f.bezierCurveTo(5, 4.4, 6.4, 3.4, 6.8, 2); f.bezierCurveTo(7.4, 2.8, 7.8, 1.8, 8, 0.4); g.fillStyle = lin(g, 0, 0.4, 0, 6, 0, '#ffd24a', 0.6, '#f58a1e', 1, '#c7421a'); g.fill(f); ellipse(g, 8, 4.6, 1, 1.5, 'rgba(255,246,190,0.9)'); return; }
    case 'seal-stone': { shadow(g, 8.3, 14.8, 6.4, 1.5, 0.35); rrect(g, 2.4, 11.4, 11.2, 3.4, 0.6, lin(g, 2.4, 0, 13.6, 0, 0, '#cfc7b3', 1, '#857d6d'), '#4f483c', 0.3);
      const p = new Path2D(); p.moveTo(4, 11.6); p.lineTo(4.6, 3.4); p.quadraticCurveTo(8, 0.6, 11.4, 3.4); p.lineTo(12, 11.6); p.closePath(); form(g, p, '#b9b09c', [4, 1.6, 8, 10]);
      ellipse(g, 8, 6.4, 2.7, 2.7, '#4f483c'); ellipse(g, 8, 6.4, 2.3, 2.3, lin(g, 5.7, 4, 10.3, 8.8, 0, '#ffe08a', 0.5, '#f2a53c', 1, '#b56a16')); ellipse(g, 7.2, 5.5, 0.9, 0.55, 'rgba(255,255,235,0.7)', -0.6); for (let i = 0; i < 3; i++) line(g, 'rgba(70,62,50,0.55)', 0.22, 5.4, 9.8 + i * 0.6, 10.6, 9.8 + i * 0.6); return; }
    // ---- indoors ----
    case 'floor-wood': { soil(raw, px, py, 'wood', 0); for (let i = 0; i < 4; i++) { rect(g, 0, i * 4, 16, 0.22, 'rgba(70,42,18,0.5)'); rect(g, 0, i * 4 + 0.22, 16, 0.2, 'rgba(255,225,170,0.22)'); rect(g, i % 2 ? 5 : 12, i * 4, 0.22, 4, 'rgba(70,42,18,0.45)'); curve(g, 'rgba(90,55,25,0.22)', 0.16, 1, i * 4 + 2, 8, i * 4 + 1.4 + (i % 2), 15, i * 4 + 2.2); } return; }
    case 'hall-floor': { soil(raw, px, py, 'hallfloor', 0); for (const [x, y, w, h] of [[0, 0, 10, 8], [10, 0, 6, 8], [0, 8, 6, 8], [6, 8, 10, 8]]) { g.strokeStyle = 'rgba(128,74,40,0.6)'; g.lineWidth = 0.3; g.strokeRect(x, y, w, h); g.strokeStyle = 'rgba(255,240,214,0.45)'; g.lineWidth = 0.2; g.strokeRect(x + 0.35, y + 0.35, w - 0.7, h - 0.7); }
      line(g, 'rgba(128,74,40,0.5)', 0.2, 2, 3, 4.5, 5.2); line(g, 'rgba(128,74,40,0.5)', 0.2, 4.5, 5.2, 4, 7); line(g, 'rgba(128,74,40,0.45)', 0.2, 9, 11, 12, 12.5); line(g, 'rgba(128,74,40,0.45)', 0.2, 12, 12.5, 13, 15); return; }
    case 'hall-wall': case 'hall-window': { const bands: [number, number, string, string][] = [[0, 2.2, '#e9a36a', '#d98a54'], [2.2, 2.6, '#c9653a', '#b9542f'], [4.8, 1.6, '#f0b885', '#e3a06c'], [6.4, 3, '#bd5530', '#a8452a'], [9.4, 1.4, '#e08a52', '#cf7644'], [10.8, 2, '#9c3c26', '#8a3422']];
      for (const [y, h, a, b] of bands) { rect(g, 0, y, 16, h, lin(g, 0, y, 0, y + h, 0, a, 1, b)); rect(g, 0, y + h - 0.25, 16, 0.25, 'rgba(60,20,10,0.35)'); rect(g, 0, y, 16, 0.2, 'rgba(255,230,200,0.3)'); }
      for (const [x, y, w] of [[1, 3, 3], [9, 3.6, 4], [4, 7.4, 5], [12, 8, 3], [2, 11.6, 4], [10, 11.4, 3]]) rect(g, x, y, w, 0.3, 'rgba(70,24,12,0.35)');
      rect(g, 0, 12.8, 16, 3.2, lin(g, 0, 12.8, 0, 16, 0, '#f1dcae', 1, '#c9a66e')); rect(g, 0, 12.8, 16, 0.4, '#fff1cc'); rect(g, 0, 15.5, 16, 0.5, '#6b4424');
      for (let x = 0; x < 16; x += 4) { polygon(g, '#1cb0ae', x + 2, 13.5, x + 3.3, 14.5, x + 2, 15.3, x + 0.7, 14.5); polygon(g, '#7fe4d0', x + 2, 13.9, x + 2.7, 14.5, x + 2, 14.7, x + 1.3, 14.5); }
      if (name === 'hall-window') { rrect(g, 3.6, 1.4, 8.8, 9.6, 4.2, '#5b2a18'); rrect(g, 4.3, 2.1, 7.4, 8.9, 3.6, lin(g, 0, 2, 0, 11, 0, '#bff3ea', 1, '#3fc4bc')); line(g, '#5b2a18', 0.4, 8, 2.1, 8, 11); line(g, '#5b2a18', 0.4, 4.3, 6.4, 11.7, 6.4); line(g, 'rgba(255,255,255,0.7)', 0.4, 5.4, 4.2, 6.8, 3); }
      return; }
    case 'hall-pool': { shadow(g, 8, 9, 7.6, 5.6, 0.25); ellipse(g, 8, 8.4, 7.4, 5.4, lin(g, 0, 3, 0, 14, 0, '#fff1cc', 1, '#c9a66e')); ellipse(g, 8, 8.4, 6.2, 4.3, '#0f8fa0'); ellipse(g, 8, 8.7, 5.6, 3.7, rad(g, 8, 8.7, 5.6, 0, '#b4f2e0', 0.6, '#4fd0c0', 1, '#1cb0ae'));
      line(g, 'rgba(255,255,255,0.8)', 0.35, 5, 7.4, 7.4, 6.8); line(g, 'rgba(255,255,255,0.6)', 0.3, 8.6, 10, 10.6, 9.6); return; }
    case 'floor-stone': { soil(raw, px, py, 'stone', 0); for (const [x, y, w, h] of [[0, 0, 16, 8], [0, 8, 8, 8], [8, 8, 8, 8]]) { g.strokeStyle = 'rgba(120,108,84,0.55)'; g.lineWidth = 0.3; g.strokeRect(x, y, w, h); g.strokeStyle = 'rgba(255,250,235,0.4)'; g.lineWidth = 0.2; g.strokeRect(x + 0.35, y + 0.35, w - 0.7, h - 0.7); } return; }
    case 'wall': wall(g); return;
    case 'wall-window': wall(g); window1(g, 3.2, 1.8, 9.6, 6.6); return;
    case 'wall-shelf': wall(g); rrect(g, 1, 6.6, 14, 1.2, 0.3, lin(g, 0, 6.6, 0, 7.8, 0, '#b9884f', 1, '#6f4526')); rect(g, 1.6, 7.8, 12.8, 0.6, 'rgba(60,40,20,0.25)');
      ellipse(g, 4.2, 5.2, 1.5, 1.5, lin(g, 2.7, 3.7, 5.7, 6.7, 0, '#ffd98a', 1, '#c97b1c')); ellipse(g, 3.7, 4.6, 0.5, 0.35, 'rgba(255,255,235,0.7)'); stone(g, 10.6, 5.2, 2.2, 1.5, '#8e897e', 3, false); rrect(g, 7, 3.6, 1, 3, 0.2, '#3f6f8f'); rrect(g, 13, 4, 0.9, 2.6, 0.2, '#a03a2a'); return;
    case 'counter': { rect(g, 0, 0, 16, 16, lin(g, 0, 4, 0, 16, 0, '#8f5f35', 1, '#63401f')); rect(g, 0, 0, 16, 5, lin(g, 0, 0, 0, 5, 0, '#e6bd80', 1, '#c79352')); rect(g, 0, 0, 16, 0.4, 'rgba(255,245,215,0.7)'); rect(g, 0, 5, 16, 0.6, 'rgba(50,28,12,0.6)'); for (const x of [0, 8]) { g.strokeStyle = 'rgba(50,28,12,0.4)'; g.lineWidth = 0.25; g.strokeRect(x + 1, 7, 6, 7.4); } rect(g, 0, 15.2, 16, 0.8, '#3c2412'); return; }
    case 'bookshelf': { rect(g, 0, 0, 16, 16, lin(g, 0, 0, 16, 0, 0, '#7a5230', 1, '#5a3a1e')); const r = rng(77); for (let s = 0; s < 3; s++) { const y = 1 + s * 5; rect(g, 1, y, 14, 4.2, '#2e1c0e'); let x = 1.3; while (x < 14) { const w = 0.9 + r() * 0.9, h = 3 + r() * 1, c = ['#a8402e', '#3d6f93', '#d0a544', '#4d8f45', '#7d4f8a', '#d8d0bc'][Math.floor(r() * 6)]; if (x + w > 14.8) break; rrect(g, x, y + 4.2 - h, w, h, 0.15, lin(g, x, 0, x + w, 0, 0, lt(c, 0.25), 1, dk(c, 0.3))); rect(g, x, y + 4.2 - h + 0.6, w, 0.25, 'rgba(255,240,200,0.5)'); x += w + 0.12; } rect(g, 1, y + 4.2, 14, 0.5, '#a67848'); } return; }
    case 'table': { shadow(g, 8, 13.6, 7.4, 2, 0.3); for (const x of [2.2, 12.2]) rrect(g, x, 9, 1.6, 5.4, 0.3, '#5a3a1e'); const p = rrect(g, 1, 3, 14, 7.4, 1, lin(g, 0, 3, 0, 10.4, 0, '#d9ad6e', 1, '#b98a4c'), '#5a3a1e', 0.35); g.save(); g.clip(p); rect(g, 1, 9.2, 14, 1.2, 'rgba(90,58,30,0.6)'); rect(g, 1, 3, 14, 0.5, 'rgba(255,245,215,0.6)'); g.restore();
      rrect(g, 3.4, 4.4, 4.6, 3.4, 0.3, '#f6f0df', '#9a8f78', 0.2); for (let i = 0; i < 3; i++) line(g, 'rgba(80,70,55,0.5)', 0.18, 4, 5.2 + i * 0.8, 7.4, 5.2 + i * 0.8); ellipse(g, 11.2, 6, 1.3, 1.1, lin(g, 10, 5, 12.4, 7, 0, '#d8d0bc', 1, '#8f8776')); return; }
    case 'fossil-display': { shadow(g, 8, 14.6, 7, 1.4, 0.3); rrect(g, 1.4, 9, 13.2, 5.6, 0.5, lin(g, 0, 9, 0, 14.6, 0, '#8f5f35', 1, '#5a3a1e'), '#33200f', 0.3); const p = rrect(g, 1, 1.6, 14, 8.6, 0.8, lin(g, 0, 1.6, 0, 10.2, 0, '#d2ecf2', 1, '#a5cfdb'), '#3c2a1a', 0.4); g.save(); g.clip(p);
      curve(g, '#f3ecd8', 0.9, 3.4, 7.6, 7, 3.2, 12.4, 6.6); for (let i = 0; i < 6; i++) { const t = 0.12 + i * 0.14, x = 3.4 + 9 * t, y = 7.6 - 4.2 * Math.sin(t * 2.6) * 0.82; line(g, '#f3ecd8', 0.35, x, y, x + 0.3, y + 2.2 - Math.abs(i - 2.5) * 0.4); } ellipse(g, 12.6, 6.3, 1.4, 1, '#f3ecd8'); ellipse(g, 12.9, 6.1, 0.3, 0.3, '#6a8a96');
      polygon(g, 'rgba(255,255,255,0.35)', 2, 10.2, 5, 1.6, 7, 1.6, 4, 10.2); g.restore(); return; }
    case 'rug': { const p = rrect(g, 0, 0, 16, 16, 0, '#a8402e'); g.save(); g.clip(p); rect(g, 0, 0, 16, 16, lin(g, 0, 0, 16, 16, 0, '#b64a34', 1, '#93341f')); for (let i = -16; i < 32; i += 4) { line(g, 'rgba(240,180,80,0.35)', 0.5, i, 0, i + 16, 16); line(g, 'rgba(240,180,80,0.35)', 0.5, i + 16, 0, i, 16); } polygon(g, '#e2a542', 8, 4.4, 11.6, 8, 8, 11.6, 4.4, 8); polygon(g, '#8a2c1c', 8, 6, 10, 8, 8, 10, 6, 8); g.restore(); return; }
    case 'exit-mat': { shadow(g, 8, 9.6, 8, 5.4, 0.18); const p = rrect(g, 0.8, 4, 14.4, 10.4, 1.2, lin(g, 0, 4, 0, 14.4, 0, '#8a9c58', 1, '#66783e'), '#3f4c24', 0.35); g.save(); g.clip(p); for (let x = 2; x < 15; x += 1.6) line(g, 'rgba(50,62,28,0.35)', 0.25, x, 4, x, 14.4); g.restore(); g.strokeStyle = 'rgba(240,235,190,0.55)'; g.lineWidth = 0.3; g.stroke(rrectPath(2, 5.2, 12, 8, 0.8)); polygon(g, 'rgba(240,235,190,0.75)', 8, 11.6, 5.8, 8.8, 7.2, 8.8, 7.2, 6.6, 8.8, 6.6, 8.8, 8.8, 10.2, 8.8); return; }
    case 'heal-station': { shadow(g, 8, 14.6, 7, 1.4, 0.3); rrect(g, 1, 2, 14, 12.6, 1.2, lin(g, 0, 2, 0, 14.6, 0, '#f6f0df', 1, '#cfc5a9'), '#3c2a1a', 0.4); rrect(g, 2.4, 3.4, 11.2, 7.6, 0.8, lin(g, 0, 3.4, 0, 11, 0, '#3c7f77', 1, '#24524c'));
      ellipse(g, 8, 7.2, 3.9, 3.9, rad(g, 8, 7.2, 3.9, 0, 'rgba(255,230,140,0.7)', 1, 'rgba(255,230,140,0)')); ellipse(g, 8, 7.2, 2.5, 2.5, lin(g, 5.5, 4.7, 10.5, 9.7, 0, '#ffe08a', 0.5, '#f2a53c', 1, '#b56a16')); ellipse(g, 7.2, 6.3, 0.9, 0.55, 'rgba(255,255,235,0.75)', -0.6);
      rect(g, 7.5, 5.6, 1, 3.2, '#fff8dc'); rect(g, 6.4, 6.7, 3.2, 1, '#fff8dc'); for (const x of [4, 6, 10, 12]) ellipse(g, x, 12.6, 0.5, 0.5, x < 8 ? '#6fcf6a' : '#e9b548'); return; }
    case 'archive': { shadow(g, 8, 14.8, 6.6, 1.3, 0.3); rrect(g, 2, 1, 12, 14, 1, lin(g, 2, 0, 14, 0, 0, '#5a544c', 1, '#2e2a26'), '#1c1814', 0.4); rrect(g, 3.2, 2.2, 9.6, 7, 0.6, lin(g, 0, 2.2, 0, 9.2, 0, '#2f7a66', 1, '#184a3e')); for (const [y, w] of [[3.6, 6.4], [5, 4.6], [6.4, 7], [7.8, 3.4]]) line(g, '#9af0c0', 0.4, 4.2, y, 4.2 + w, y);
      polygon(g, 'rgba(255,255,255,0.14)', 3.2, 9.2, 6, 2.2, 8, 2.2, 5.2, 9.2); rrect(g, 3.4, 10.6, 9.2, 2.6, 0.4, '#8f887c'); for (let i = 0; i < 5; i++) rrect(g, 4 + i * 1.7, 11.1, 1.2, 0.7, 0.15, '#d8d0bc'); ellipse(g, 12, 14, 0.4, 0.4, '#6fcf6a'); return; }
    case 'plant-pot': { shadow(g, 8, 14.8, 4.6, 1.2, 0.3); for (const a of [-1.2, 1.2, -0.7, 0.7, -0.2, 0.25]) frond(g, 8, 10.4, 8 + Math.sin(a) * 6.4, 10.4 - Math.cos(a) * 7.6 + Math.abs(a), a * 0.3, 1.5, '#2c6a2c', Math.abs(a) > 1 ? '#4f9a42' : '#74c65a', 7, 0.22);
      const p = new Path2D(); p.moveTo(4.4, 9.8); p.lineTo(11.6, 9.8); p.lineTo(10.6, 14.8); p.lineTo(5.4, 14.8); p.closePath(); form(g, p, '#b5613a', [4.4, 9.8, 7.2, 5]); rrect(g, 4, 9.2, 8, 1.4, 0.4, lin(g, 4, 0, 12, 0, 0, '#d07e50', 1, '#8f4626'), '#5c2c14', 0.25); return; }
    case 'hatchling-bench': { shadow(g, 8, 14, 8, 1.8, 0.3); for (const x of [1, 13.4]) rrect(g, x, 9, 1.6, 5.4, 0.3, '#5a3a1e'); const p = rrect(g, 0, 4.4, 16, 6.4, 0.6, lin(g, 0, 4.4, 0, 10.8, 0, '#d9ad6e', 1, '#b98a4c'), '#5a3a1e', 0.35); g.save(); g.clip(p); rect(g, 0, 9.6, 16, 1.2, 'rgba(90,58,30,0.6)'); rect(g, 0, 4.4, 16, 0.5, 'rgba(255,245,215,0.6)'); g.restore();
      for (const x of [3.4, 8, 12.6]) { ellipse(g, x + 0.2, 8.4, 1.9, 0.6, 'rgba(60,35,15,0.35)'); ellipse(g, x, 6.2, 1.9, 2.3, '#8a5210'); ellipse(g, x, 6.2, 1.65, 2.05, lin(g, x - 1.6, 4, x + 1.6, 8.4, 0, '#ffe08a', 0.5, '#f2a53c', 1, '#b56a16')); ellipse(g, x - 0.6, 5.2, 0.55, 0.8, 'rgba(255,255,235,0.7)', 0.5); rect(g, x - 1.6, 6.3, 3.2, 0.25, 'rgba(120,70,16,0.7)'); } return; }
  }
}

// ---------------- tileset ----------------
// Nothing may be cut off at the edge of its own cells. Props and buildings that would poke past the top or sides (a lamp's
// glow, a roof's eaves, a wide crown) are drawn a little smaller, anchored at the middle of their base, until they fit.
const FIT_SINGLES = new Set(['lamp', 'log', 'banner', 'torch', 'flag']);
function fit(w: number, h: number, draw: (g: Ctx) => void): [number, number] {
  let sx = 1, sy = 1;
  for (let n = 0; n < 14; n++) {
    const c = canvas(w * TILE_PX, h * TILE_PX), t = c.getContext('2d'); t.lineJoin = 'round'; t.lineCap = 'round'; t.scale(S, S); t.translate(w * 8, h * 16); t.scale(sx, sy); t.translate(-w * 8, -h * 16); draw(t);
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, at = (x: number, y: number) => d[(y * c.width + x) * 4 + 3] > 24; let side = false, top = false;
    for (let y = 0; y < c.height; y++) for (let k = 0; k < PIX; k++) if (at(k, y) || at(c.width - 1 - k, y)) side = true;
    for (let x = 0; x < c.width; x++) for (let k = 0; k < PIX; k++) if (at(x, k)) top = true;
    if (!side && !top) break; if (side) sx -= 0.025; if (top) sy -= 0.025;
  }
  return [sx, sy];
}
/** Draw every tile on a plain 64px grid (no padding). */
function drawSheet() {
  const rows = TILE_COUNT / COLS, c = canvas(COLS * TILE_PX, rows * TILE_PX), raw = c.getContext('2d');
  const g = c.getContext('2d'); g.lineJoin = 'round'; g.lineCap = 'round';
  SINGLES.forEach((n, i) => { const px = (i % COLS) * TILE_PX, py = Math.floor(i / COLS) * TILE_PX; g.save(); g.translate(px, py); g.scale(S, S); g.beginPath(); g.rect(0, 0, 16, 16); g.clip();
    if (FIT_SINGLES.has(n)) { const [sx, sy] = fit(1, 1, t => drawSingle({ raw: t, g: t, px: 0, py: 0 }, n)); g.translate(8, 16); g.scale(sx, sy); g.translate(-8, -16); }
    drawSingle({ raw, g, px, py }, n); g.restore(); });
  for (const [k, s] of Object.entries(STAMPS)) { const o = STAMP_ORIGIN[k]; g.save(); g.translate((o % COLS) * TILE_PX, Math.floor(o / COLS) * TILE_PX); g.scale(S, S); g.beginPath(); g.rect(0, 0, s.w * 16, s.h * 16); g.clip();
    const tall = STAMP_LIFT[k] ? s.h / (s.h - STAMP_LIFT[k]) : 1, art = (t: Ctx) => { t.save(); t.scale(1, tall); STAMP_ART[k]?.(t); t.restore(); }; // taller buildings: the same drawing, stretched upward before the pixel pass
    const [sx, sy] = fit(s.w, s.h, art); g.translate(s.w * 8, s.h * 16); g.scale(sx, sy); g.translate(-s.w * 8, -s.h * 16); art(g); g.restore(); }
  return c;
}
function pad(src: Canvas, cols: number, count: number) {
  src = pixelate(src, PIX, { step: 6, colors: Number(process.env.PCOL ?? 160) }); // hard pixels, one per map pixel (16 to a tile)
  const rows = Math.ceil(count / cols), out = canvas(cols * TILE_PITCH, rows * TILE_PITCH), x = out.getContext('2d'); x.imageSmoothingEnabled = false;
  for (let i = 0; i < count; i++) extrude(x, src, (i % cols) * TILE_PX, Math.floor(i / cols) * TILE_PX, TILE_PX, TILE_PX, TILE_MARGIN + (i % cols) * TILE_PITCH, TILE_MARGIN + Math.floor(i / cols) * TILE_PITCH, TILE_MARGIN);
  return out;
}
export function buildTileset() { return pad(drawSheet(), COLS, TILE_COUNT); }
/** The unpadded sheet at a given tile size, for map previews. */
export function buildTilesetPlain() { return drawSheet(); }

// ---------------- effect frames: soft edges between ground families, foot covers, sway overlays ----------------
const N = 1, E = 2, So = 4, Wd = 8;
const R0 = 4.3; // overhang depth at tile corners, where neighbouring edge pieces must meet
// Two edge shapes (v) so a long border does not repeat every tile. Both leave a corner at the same depth and slope, so any two pieces join smoothly.
const profPlain = (t: number, k: number, v: number) => { const a = t / 16 * TAU, s = k === 1 || k === 2 ? -1 : 1; return R0 + s * (v ? 0.3 * Math.sin(a) + 0.2 * Math.sin(2 * a) : 0.5 * Math.sin(a) + 0.1 * Math.sin(2 * a)) /* 0.7.4: gentle waves, so path borders run clean */; };
/** Signed depth inside the overhang (positive = covered) for a pixel at unit coords (x,y). mask = edges with the higher family; corner = lone diagonal (0 NE, 1 SE, 2 SW, 3 NW) or -1. */
// 0.7.3: forest edges are rounded leafy bumps that start and end level, so long borders flow and corners stay round.
const profLeaf = (t: number, _k: number, v: number) => { const a = t / 16 * TAU; return R0 + (v ? 1.5 * (1 - Math.cos(2 * a)) / 2 : 1.2 * (1 - Math.cos(3 * a)) / 2 + 0.5 * (1 - Math.cos(a)) / 2); };
function reach(x: number, y: number, mask: number, corner: number, v: number, leaf = false) {
  const prof = leaf ? profLeaf : profPlain; let s = -99;
  if (mask & N) s = Math.max(s, prof(x, 0, v) - y); if (mask & E) s = Math.max(s, prof(y, 1, v) - (16 - x)); if (mask & So) s = Math.max(s, prof(x, 2, v) - (16 - y)); if (mask & Wd) s = Math.max(s, prof(y, 3, v) - x);
  if (corner >= 0) { const cx = corner === 0 || corner === 1 ? 16 : 0, cy = corner === 1 || corner === 2 ? 16 : 0; s = Math.max(s, R0 - Math.hypot(x - cx, y - cy)); }
  return s;
}
const FX_COLS = 16, EDGE_FAMS: (Fam | 'foam')[] = ['canopy', 'frost', 'thicket', 'marsh', 'grass', 'snow', 'peat', 'red', 'shale', 'sand', 'mud', 'path', 'shallows', 'foam'];
export function buildTileFx() {
  const frames: ((raw: Ctx, g: Ctx, px: number, py: number) => void)[] = [];
  const edge: Record<string, number> = {}, cover: Record<string, number> = {}, sway: Record<string, number> = {}, fringe: Record<string, [number, number]> = {};
  for (const fam of EDGE_FAMS) {
    edge[fam] = frames.length;
    for (let k = 0; k < 34; k++) { const mask = k < 30 ? (k % 15) + 1 : 0, corner = k < 30 ? -1 : k - 30, vv = k < 15 ? 0 : 1;
      frames.push((raw, _g, px, py) => paint(raw, px, py, TILE_PX, TILE_PX, (u, v, x, y) => {
        const leaf = fam === 'canopy' || fam === 'frost', s = reach(u * 16, v * 16, mask, corner, vv, leaf);
        if (fam === 'foam') { // wet sand and a broken foam line just beyond the land
          if (s > 0.4 || s < -4.6) return [0, 0, 0, 0]; const n = fbm(u, v, 5, 211);
          const line1 = Math.exp(-(((s + 0.7) / 0.42) ** 2)) * (0.6 + n * 0.35), line2 = Math.exp(-(((s + 2.2 + n * 0.8) / 0.32) ** 2)) * 0.3 * smooth(0.3, 0.6, n), tint = 0.36 * smooth(-4.6, -0.2, s);
          const a = clamp(Math.max(tint, line1, line2)), w = clamp(Math.max(line1, line2) / (a || 1)); return [130 + 125 * w, 216 + 30 * w, 196 + 10 * w, a * 255] /* 0.8.0: a cream mineral rim, like a hot-spring terrace */; }
        const soft = fam === 'shallows' ? 1.6 : leaf ? 1.1 : 0.3, a = smooth(-soft, soft, s); if (a <= 0) { // a faint shade just beyond the edge gives the upper layer some thickness
          const sh = fam === 'shallows' || fam === 'path' ? 0 : leaf ? 0.3 * smooth(-3, -0.6, s) : 0.2 * smooth(-1.3, -0.2, s); return [30, 22, 12, sh * 255]; }
        const c = soilAt(fam, 0, u, v, x, y), lip = leaf ? 0.5 * smooth(3.4, 0.4, s) - 0.25 * smooth(1.2, -1, s) : fam === 'thicket' || fam === 'grass' || fam === 'marsh' ? -0.3 * smooth(1.0, 0.2, s) : fam === 'snow' ? -0.07 * smooth(1.1, 0, s) : 0.06 * smooth(1.1, 0, s);
        return [clamp(c[0] * (1 + lip), 0, 255), clamp(c[1] * (1 + lip), 0, 255), clamp(c[2] * (1 + lip), 0, 255), a * 255];
      })); }
  }
  // a lone tile of shallow water becomes a round puddle set into whatever ground surrounds it (two shapes per family)
  const pool: Record<string, number> = {};
  for (const fam of EDGE_FAMS) { if (fam === 'foam' || fam === 'shallows') continue; pool[fam] = frames.length;
    for (let k = 0; k < 2; k++) frames.push((raw, _g, px, py) => paint(raw, px, py, TILE_PX, TILE_PX, (u, v, x, y) => {
      const dx = u * 16 - 8 - (k ? 0.4 : -0.3), dy = (v * 16 - 8.3) * 1.22, th = Math.atan2(dy, dx), r = 5.3 + (k ? 0.55 * Math.sin(2 * th + 1) + 0.3 * Math.sin(3 * th) : 0.5 * Math.sin(2 * th - 0.6) + 0.35 * Math.sin(3 * th + 2)), s = Math.hypot(dx, dy) - r;
      const a = smooth(-0.5, 0.5, s); if (a <= 0) { const sh = 0.34 * smooth(-1.7, -0.3, s) * (dy < 0 ? 1 : 0.45), hi = 0.5 * Math.exp(-(((s + 2.3) / 0.3) ** 2)) * smooth(0.2, 0.9, Math.sin(th * 2 + k) * 0.5 + 0.5) * (dy > 0 ? 1 : 0.3); return hi > sh ? [235, 250, 255, hi * 255] : [24, 30, 30, sh * 255]; }
      const c = soilAt(fam, 0, u, v, x, y), wetRim = 1 - 0.2 * smooth(1.6, 0, s); return [c[0] * wetRim, c[1] * wetRim, c[2] * wetRim, a * 255];
    })); }
  for (const n of [...TALL, ...WET]) { if (TILE[n] === undefined) continue;
    cover[n] = frames.length; frames.push((raw, g, px, py) => { if (WET.includes(n) && n !== 'marsh' && n !== 'marsh2') { // water closes over the feet
      const fam = FAMILY[n]; paint(raw, px, py, TILE_PX, TILE_PX, (u, v, x, y) => { const c = soilAt(fam, 0, u, v, x, y), a = smooth(11.2, 12.6, v * 16) * 0.86; return [c[0], c[1], c[2], a * 255]; }); curve(g, 'rgba(255,255,255,0.7)', 0.3, 4.6, 12.1, 8, 11.5, 11.4, 12.1); }
    else { if (n.startsWith('marsh')) { ellipse(g, 8, 14.2, 6, 1.5, 'rgba(80,140,160,0.6)'); curve(g, 'rgba(230,250,255,0.6)', 0.26, 4.6, 13.6, 8, 13, 11.4, 13.6); } plants(g, n, 'front'); } });
    if (TALL.includes(n) || n.startsWith('marsh')) { sway[n] = frames.length; frames.push((_raw, g) => plants(g, n, 'all')); }
    if (ROWS.includes(n.replace(/2$/, ''))) { fringe[n] = [frames.length, frames.length + 1]; frames.push((_raw, g) => plants(g, n, 'fringeL')); frames.push((_raw, g) => plants(g, n, 'fringeR')); }
  }
  // soft glints for open water; the game scatters them and fades them in and out
  const glint = frames.length;
  for (let k = 0; k < 4; k++) frames.push((_raw, g) => { const r = rng(900 + k); for (let i = 0; i < 2; i++) { const x = 2.5 + r() * 5, y = 4 + i * 7 + (r() - 0.5) * 3, w = 4 + r() * 3; curve(g, 'rgba(215,240,255,0.5)', 0.5, x, y, x + w / 2, y - 1, x + w, y); curve(g, 'rgba(255,255,255,0.75)', 0.2, x + 0.9, y - 0.3, x + w / 2, y - 1.1, x + w - 0.9, y - 0.3); } if (k % 2) ellipse(g, 4 + r() * 8, 3 + r() * 10, 0.5, 0.22, 'rgba(255,255,255,0.8)'); });
  const rows = Math.ceil(frames.length / FX_COLS), c = canvas(FX_COLS * TILE_PX, rows * TILE_PX), raw = c.getContext('2d'), g = c.getContext('2d'); g.lineJoin = 'round'; g.lineCap = 'round';
  frames.forEach((f, i) => { const px = (i % FX_COLS) * TILE_PX, py = Math.floor(i / FX_COLS) * TILE_PX; g.save(); g.translate(px, py); g.scale(S, S); g.beginPath(); g.rect(0, 0, 16, 16); g.clip(); f(raw, g, px, py); g.restore(); });
  const fleck: Record<string, number> = {}; for (const n of TALL) fleck[n] = parseInt((FLECK[n.replace(/2$/, '')] ?? '#5fb04a').slice(1), 16);
  const info = { px: TILE_PX, margin: TILE_MARGIN, spacing: TILE_SPACING, cols: COLS, names: Object.fromEntries(Object.entries(TILE).map(([n, i]) => [i, n])), family: FAMILY, order: FAMILY_ORDER, edge, pool, cover, sway, fringe, glint, fleck,
    tall: TALL, wet: WET, alpha: ALPHA, base: [...BASE], frames: frames.length };
  return { canvas: pad(c, FX_COLS, frames.length), info };
}
/** 512px seamless light-and-shade mottle. The game lays it over outdoor ground at low strength so large areas never look like one repeated tile. */
export function buildMottle() {
  const n = 512, c = canvas(n, n), g = c.getContext('2d');
  paint(g, 0, 0, n, n, (u, v) => { const t = (fbm(u, v, 3, 501) * 2 + fbm(u, v, 7, 733)) / 3 - 0.5, a = clamp(Math.abs(t) * 2.6, 0, 1) * 0.6; return t > 0 ? [255, 250, 220, a * 255] : [20, 40, 30, a * 255]; });
  return pixelate(c, PIX, { step: 16 });
}
export { rgb, mix, lt, dk };
