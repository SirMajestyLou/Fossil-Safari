// npm run maps: writes Tiled-compatible .tmj maps to public/maps/. Open them in Tiled to edit by hand later.
import fs from 'fs';
import path from 'path';
import { TILE, COLLIDE, STAMPS, stampTile, TILE_COUNT, COLS } from './art/tiles';
import { mk } from './art/lib';
import { loadImage } from '@napi-rs/canvas';
import { ISLAND_PEOPLE } from './content/people';
import { ISLANDS } from '../src/world/islands';

type Prop = { name: string; type: 'string' | 'int' | 'bool'; value: string | number | boolean };
const P = (o: Record<string, string | number | boolean | undefined>): Prop[] => Object.entries(o).filter(([, v]) => v !== undefined).map(([name, value]) => ({ name, type: typeof value === 'number' ? 'int' : typeof value === 'boolean' ? 'bool' : 'string', value: value as string }));

class MapB {
  ground: number[]; decor: number[]; above: number[]; coll: number[]; zone: (string | null)[];
  objs: Record<string, any[]> = { encounters: [], warps: [], npcs: [], triggers: [] }; nid = 1;
  constructor(public name: string, public w: number, public h: number, public props: Record<string, string | number | boolean | undefined>, base = 'ground') {
    const n = w * h; this.ground = Array(n).fill(0); this.decor = Array(n).fill(0); this.above = Array(n).fill(0); this.coll = Array(n).fill(0); this.zone = Array(n).fill(null);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) this.ground[y * w + x] = TILE[base === 'ground' ? ['ground1', 'ground2', 'ground3', 'ground1', 'ground2'][(x * 7 + y * 13 + x * y) % 5] : base];
  }
  i(x: number, y: number) { return y * this.w + x; }
  in(x: number, y: number) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  set(x: number, y: number, t: string, layer: 'ground' | 'decor' = 'ground') { if (this.in(x, y)) this[layer][this.i(x, y)] = TILE[t]; }
  rect(x0: number, y0: number, w: number, h: number, t: string | string[], layer: 'ground' | 'decor' = 'ground') { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) this.set(x, y, Array.isArray(t) ? t[(x + y) % t.length] : t, layer); }
  zoneRect(x0: number, y0: number, w: number, h: number, zone: string, tiles: string[]) { this.rect(x0, y0, w, h, tiles); for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) this.zone[this.i(x, y)] = zone; }
  water(x0: number, y0: number, w: number, h: number) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { let e = ''; if (y === y0) e += 'n'; if (y === y0 + h - 1) e += 's'; if (x === x0) e += 'w'; if (x === x0 + w - 1) e += 'e'; const name = e.length === 0 ? 'water' : e.length === 1 ? 'water-' + e : 'water-' + e.slice(0, 2); this.set(x, y, TILE[name] !== undefined ? name : 'water'); } }
  stamp(name: string, x0: number, y0: number) {
    const s = STAMPS[name];
    for (let dy = 0; dy < s.h; dy++) for (let dx = 0; dx < s.w; dx++) { const x = x0 + dx, y = y0 + dy; if (!this.in(x, y)) continue; const m = s.mask[dy][dx], t = stampTile(name, dx, dy);
      if (m === 'A') this.above[this.i(x, y)] = t; else { this.decor[this.i(x, y)] = t; if (m === '#') this.coll[this.i(x, y)] = 1; } }
  }
  trees(x0: number, y0: number, x1: number, y1: number) { for (let y = y0; y <= y1 - 2; y += 2) for (let x = x0; x <= x1 - 1; x += 2) this.stamp('araucaria', x, y); }
  obj(layer: string, name: string, x: number, y: number, props: Record<string, any>, w = 1, h = 1, type = '') { this.objs[layer].push({ id: this.nid++, name, type, x: x * 16, y: y * 16, width: w * 16, height: h * 16, rotation: 0, visible: true, properties: P(props) }); }
  warp(x: number, y: number, map: string, tx: number, ty: number, dir = 'down', w = 1) { this.obj('warps', 'to-' + map, x, y, { map, tx, ty, dir }, w, 1); }
  npc(name: string, x: number, y: number, props: Record<string, any>) { this.obj('npcs', name, x, y, props, 1, 1, props.trainer ? 'trainer' : props.sprite ? 'npc' : 'sign'); }
  trigger(name: string, x: number, y: number, w: number, h: number, props: Record<string, any>) { this.obj('triggers', name, x, y, props, w, h); }
  toTmj() {
    for (let k = 0; k < this.w * this.h; k++) { for (const L of [this.ground, this.decor]) if (L[k] && COLLIDE.has(Object.keys(TILE).find(n => TILE[n] === L[k])!)) this.coll[k] = 1; }
    // encounter rectangles: merge runs per row
    for (let y = 0; y < this.h; y++) { let x = 0; while (x < this.w) { const z = this.zone[this.i(x, y)]; if (!z) { x++; continue; } let x2 = x; while (x2 < this.w && this.zone[this.i(x2, y)] === z) x2++; this.obj('encounters', z, x, y, { zone: z }, x2 - x, 1); x = x2; } }
    const gid = (a: number[]) => a.map(v => (v ? v + 1 : 0));
    const block = TILE.block + 1;
    let id = 1;
    const tl = (name: string, data: number[], visible = true) => ({ id: id++, name, type: 'tilelayer', width: this.w, height: this.h, x: 0, y: 0, opacity: 1, visible, data });
    const og = (name: string) => ({ id: id++, name, type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true, objects: this.objs[name] });
    const layers = [tl('ground', gid(this.ground)), tl('decor', gid(this.decor)), tl('above', gid(this.above)), tl('collision', this.coll.map(v => (v ? block : 0)), false), og('encounters'), og('warps'), og('npcs'), og('triggers')];
    return { type: 'map', version: '1.10', tiledversion: '1.10.2', orientation: 'orthogonal', renderorder: 'right-down', infinite: false, compressionlevel: -1,
      width: this.w, height: this.h, tilewidth: 16, tileheight: 16, nextlayerid: id, nextobjectid: this.nid, properties: P({ ...this.props, tallGids: ['fern', 'fern2', 'turf', 'turf2', 'scrub', 'scrub2', 'tuft', 'tuft2', 'flowers', 'flowers2', 'tundra', 'tundra2', 'drift', 'drift2', 'reef', 'reef2', 'mat'].filter(n => TILE[n] !== undefined).map(n => TILE[n] + 1).join(','), wetGids: ['shallows', 'shallows2', 'marsh', 'marsh2', 'mud'].filter(n => TILE[n] !== undefined).map(n => TILE[n] + 1).join(',') }),
      tilesets: [{ firstgid: 1, name: 'strata-tiles', image: '../assets/tiles.png', imagewidth: COLS * 16, imageheight: (TILE_COUNT / COLS) * 16, tilewidth: 16, tileheight: 16, tilecount: TILE_COUNT, columns: COLS, margin: 0, spacing: 0 }],
      layers };
  }
}

// ---------------- Marrow Creek (town) ----------------
function town() {
  const m = new MapB('marrow-creek', 30, 24, { title: 'Marrow Creek', music: 'town', battleBg: 'ferns' });
  m.trees(0, 0, 13, 2); m.trees(16, 0, 29, 2); m.trees(0, 21, 29, 23);
  for (let y = 3; y <= 19; y += 2) { m.stamp('araucaria', 0, y - 1 < 3 ? 3 : y - 1); m.stamp('araucaria', 28, y - 1 < 3 ? 3 : y - 1); }
  m.rect(14, 0, 2, 21, ['path', 'path2']); m.rect(3, 12, 24, 2, ['path', 'path2']);
  m.stamp('lab', 4, 6); m.rect(7, 10, 1, 2, 'path');
  m.stamp('camp', 19, 6); m.rect(21, 10, 1, 2, 'path');
  m.stamp('house', 20, 15); m.rect(21, 18, 1, 1, 'path'); m.rect(21, 14, 1, 4, 'path');
  m.water(3, 15, 7, 5); m.set(10, 16, 'rock', 'decor'); m.set(2, 18, 'rock', 'decor'); m.stamp('treefern', 11, 17); m.stamp('treefern', 12, 4);
  ['cycad'].forEach(t => { m.set(11, 7, t, 'decor'); m.set(17, 9, t, 'decor'); m.set(25, 16, t, 'decor'); m.set(17, 18, t, 'decor'); });
  m.set(13, 11, 'lamp', 'decor'); m.set(16, 14, 'lamp', 'decor'); m.set(25, 10, 'barrel', 'decor'); m.set(26, 10, 'barrel', 'decor'); m.set(24, 10, 'crate', 'decor');
  m.rect(3, 4, 8, 1, 'fence', 'decor'); m.rect(17, 4, 10, 1, 'fence', 'decor');
  m.set(16, 3, 'sign', 'decor'); m.npc('town-sign', 16, 3, { script: 'sign-town' });
  m.set(10, 10, 'sign', 'decor'); m.npc('plaque', 10, 10, { script: 'plaque' });
  m.npc('kid', 11, 14, { sprite: 'kid', dir: 'down', script: 'kid-town', wander: true });
  m.npc('hunter', 18, 16, { sprite: 'hunter', dir: 'left', script: 'elder-town' });
  m.npc('gate-ranger', 13, 4, { sprite: 'ranger', dir: 'right', script: 'need-starter', hideIfFlag: 'gotStarter' });
  m.trigger('need-starter', 14, 3, 2, 1, { script: 'need-starter', ifNotFlag: 'gotStarter', pushBack: true });
  m.warp(7, 9, 'field-station', 5, 8, 'up'); m.warp(21, 9, 'ranger-camp', 5, 8, 'up');
  m.warp(14, 0, 'morrison-trail', 10, 38, 'up', 2);
  return m;
}
// ---------------- Field Station interior ----------------
function station() {
  const m = new MapB('field-station', 12, 10, { title: 'Marrow Creek Field Station', music: 'station', indoor: true, onEnter: 'calder-intro', onEnterIfNotFlag: 'gotStarter' }, 'floor-stone');
  m.rect(0, 0, 12, 2, 'wall'); m.set(3, 0, 'wall-window'); m.set(8, 0, 'wall-window'); m.set(5, 1, 'wall-shelf');
  m.rect(0, 2, 1, 8, 'bookshelf'); m.rect(11, 2, 1, 8, 'bookshelf'); m.set(11, 3, 'floor-stone'); m.set(10, 2, 'archive');
  m.set(4, 3, 'hatchling-bench'); m.set(5, 3, 'hatchling-bench'); m.set(6, 3, 'hatchling-bench');
  m.set(2, 2, 'fossil-display'); m.set(2, 6, 'fossil-display'); m.set(9, 6, 'fossil-display'); m.set(9, 4, 'table'); m.set(8, 4, 'plant-pot');
  m.rect(4, 6, 4, 2, 'rug'); m.set(5, 9, 'exit-mat'); m.set(6, 9, 'exit-mat');
  m.npc('calder', 5, 2, { sprite: 'professor', dir: 'down', script: 'calder-after' });
  m.npc('assistant', 3, 5, { sprite: 'assistant', dir: 'right', script: 'assistant-lab' });
  m.npc('rival', 7, 5, { sprite: 'rival', dir: 'left', script: 'rival-battle-lose', hideIfFlag: 'gotStarter' });
  m.npc('archive', 10, 2, { script: 'archive-pc' });
  m.warp(5, 9, 'marrow-creek', 7, 10, 'down', 2);
  return m;
}
// ---------------- Ranger Camp interior ----------------
function rangerCamp() {
  const m = new MapB('ranger-camp', 12, 10, { title: 'Ranger Camp', music: 'camp', indoor: true }, 'floor-wood');
  m.rect(0, 0, 12, 2, 'wall'); m.set(2, 0, 'wall-window'); m.set(9, 0, 'wall-window');
  m.rect(2, 3, 8, 1, 'counter'); m.set(3, 2, 'heal-station'); m.set(10, 3, 'archive');
  m.set(1, 7, 'plant-pot'); m.set(10, 7, 'plant-pot'); m.set(2, 6, 'table'); m.rect(4, 5, 4, 3, 'rug'); m.set(5, 9, 'exit-mat'); m.set(6, 9, 'exit-mat');
  m.npc('ranger', 4, 2, { sprite: 'ranger', dir: 'down', script: 'ranger-heal' });
  m.npc('outfitter', 8, 2, { sprite: 'outfitter', dir: 'down', script: 'outfitter' });
  m.npc('hiker', 2, 7, { sprite: 'hiker', dir: 'right', script: 'camp-guest' });
  m.npc('archive', 10, 3, { script: 'archive-pc' });
  m.warp(5, 9, 'marrow-creek', 21, 10, 'down', 2);
  return m;
}
// ---------------- Morrison Basin Trail (route) ----------------
function trail() {
  const m = new MapB('morrison-trail', 22, 40, { title: 'Morrison Basin Trail', music: 'route', battleBg: 'ferns' });
  m.trees(0, 0, 3, 39); m.trees(18, 0, 21, 39);
  m.rect(10, 30, 2, 10, ['path', 'path2']); m.rect(10, 22, 2, 8, ['path', 'path2']);
  m.zoneRect(4, 30, 5, 7, 'basin-ferns', ['fern', 'fern2']); m.zoneRect(13, 31, 5, 6, 'basin-ferns', ['fern', 'fern2']);
  m.zoneRect(6, 23, 4, 5, 'basin-ferns', ['fern', 'fern2']);
  m.set(12, 33, 'rock', 'decor'); m.set(9, 28, 'cycad', 'decor'); m.set(13, 25, 'cycad', 'decor'); m.set(16, 28, 'log', 'decor');
  m.set(12, 37, 'sign', 'decor'); m.npc('route-sign', 12, 37, { script: 'sign-route' });
  // creek with dock-plank crossing and horsetail marsh
  m.water(4, 17, 14, 4); m.rect(10, 17, 2, 4, 'dock');
  m.zoneRect(4, 13, 6, 4, 'basin-marsh', ['marsh', 'marsh2']); m.zoneRect(13, 14, 5, 3, 'basin-marsh', ['marsh', 'marsh2']);
  m.rect(10, 6, 2, 11, ['path', 'path2']); m.rect(4, 21, 14, 1, 'mud');
  m.stamp('treefern', 7, 9); m.stamp('treefern', 15, 10); m.set(14, 8, 'rock', 'decor'); m.set(6, 7, 'cycad', 'decor'); m.zoneRect(13, 5, 5, 3, 'basin-grove', ['fern2', 'ground2']); m.zoneRect(4, 4, 5, 3, 'basin-grove', ['fern2', 'ground2']); m.stamp('araucaria', 5, 7);
  // ferry dock at the north end
  m.rect(4, 0, 14, 3, 'water'); m.water(4, 0, 14, 3); m.rect(9, 0, 4, 4, 'dock'); m.rect(9, 4, 4, 2, 'path');
  m.set(13, 4, 'sign', 'decor'); m.npc('ferry-sign', 13, 4, { script: 'sign-ferry' });
  m.npc('captain', 12, 3, { sprite: 'hiker', dir: 'down', script: 'ferry-marrow', showIfFlag: 'gotStarter' });
  m.npc('captain-wait', 12, 3, { sprite: 'hiker', dir: 'down', script: 'ferry-marrow-locked', hideIfFlag: 'gotStarter' });
  m.npc('birdwatcher', 15, 9, { sprite: 'assistant', dir: 'left', script: 'grove-watcher' });
  m.npc('ines', 12, 26, { sprite: 'student', dir: 'left', trainer: 'student-ines', script: 'ines-after', sight: 3 });
  m.warp(10, 39, 'marrow-creek', 14, 1, 'down', 2);
  return m;
}

// ---------------- Era islands ----------------
// Every island shares one layout (dock at the bottom, camp, three habitats, three trainers) dressed in its own era's
// ground, plants and rocks. Plants and props are chosen so nothing appears before its time (no land plants in the Cambrian).
type Theme = { soil: string[]; wet: string[]; dry: string[]; deep: string[]; trees: string[]; rocks: string[]; music: string };
const THEMES: Record<string, Theme> = {
  cambria: { soil: ['sand1', 'sand2', 'sand3'], wet: ['shallows', 'shallows2'], dry: ['reef', 'mat'], deep: ['reef', 'reef2'], trees: [], rocks: ['stromatolite', 'rock'], music: 'cambria' },
  devonia: { soil: ['sand1', 'sand2', 'sand3'], wet: ['shallows', 'shallows2'], dry: ['turf', 'turf2'], deep: ['shallows2', 'reef'], trees: ['archaeo'], rocks: ['rock', 'stromatolite'], music: 'devonia' },
  coalmire: { soil: ['peat1', 'peat2', 'peat3'], wet: ['marsh', 'marsh2'], dry: ['turf', 'turf2'], deep: ['fern', 'fern2'], trees: ['scaletree', 'treefern'], rocks: ['log', 'rock'], music: 'coalmire' },
  redbed: { soil: ['red1', 'red2', 'red3'], wet: ['shallows', 'mud'], dry: ['scrub', 'scrub2'], deep: ['fern', 'fern2'], trees: ['araucaria'], rocks: ['boulder', 'boulder'], music: 'redbed' },
  dunewater: { soil: ['sand1', 'sand2', 'sand3'], wet: ['shallows', 'shallows2'], dry: ['tuft', 'tuft2'], deep: ['fern', 'tuft'], trees: ['araucaria'], rocks: ['boulder', 'cycad'], music: 'dunewater' },
  lancebank: { soil: ['ground1', 'ground2', 'ground3'], wet: ['shallows', 'marsh'], dry: ['flowers', 'flowers2'], deep: ['fern', 'flowers'], trees: ['broadleaf', 'araucaria', 'palm'], rocks: ['rock', 'cycad'], music: 'lancebank' },
  oilshale: { soil: ['ground1', 'ground2', 'ground3'], wet: ['shallows', 'shallows2'], dry: ['fern', 'fern2'], deep: ['flowers', 'marsh2'], trees: ['palm', 'broadleaf'], rocks: ['log', 'rock'], music: 'oilshale' },
  mammoth: { soil: ['snow1', 'snow2', 'snow3'], wet: ['shallows', 'drift'], dry: ['tundra', 'tundra2'], deep: ['drift', 'drift2'], trees: ['spruce'], rocks: ['ice-rock', 'ice-rock'], music: 'mammoth' },
};
export const ISLE_IDS = Object.keys(THEMES);
function island(id: string) {
  const T = THEMES[id], P = ISLAND_PEOPLE[id], W = 26, H = 30;
  const m = new MapB('isle-' + id, W, H, { title: '', music: T.music, battleBg: id });
  m.props.title = ISLANDS.find(i => i.id === id)!.name;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) m.set(x, y, T.soil[(x * 7 + y * 13 + x * y) % T.soil.length]);
  const free = new Set<number>(); // cells kept clear of props
  const keep = (x0: number, y0: number, w: number, h: number) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) free.add(m.i(x, y)); };
  // sea and ferry dock
  m.water(0, 26, W, 4); m.rect(11, 24, 4, 6, 'dock'); keep(10, 23, 6, 7);
  // main trail from the dock to the warden's lookout
  m.rect(12, 2, 2, 22, ['path', 'path2']); keep(11, 1, 4, 23);
  // habitats
  m.water(2, 8, 6, 3); keep(2, 8, 6, 3);
  m.zoneRect(2, 12, 8, 5, id + '-wet', T.wet); keep(2, 12, 8, 5);
  m.zoneRect(16, 11, 8, 6, id + '-dry', T.dry); keep(16, 11, 8, 6);
  m.zoneRect(3, 3, 8, 4, id + '-deep', T.deep); m.zoneRect(15, 3, 8, 4, id + '-deep', T.deep); keep(3, 3, 8, 4); keep(15, 3, 8, 4);
  // camp: cottage with the ranger, tents with the outfitter, a sign by the trail
  m.stamp('house', 3, 18); keep(2, 17, 7, 6);
  m.set(16, 19, 'tent', 'decor'); m.set(19, 19, 'tent', 'decor'); keep(15, 18, 7, 5);
  m.set(15, 23, 'sign', 'decor'); m.npc('island-sign', 15, 23, { script: 'sign-' + id });
  m.npc('ranger', 5, 21, { sprite: 'ranger', dir: 'down', script: 'ranger-' + id });
  m.npc('outfitter', 17, 20, { sprite: 'outfitter', dir: 'down', script: 'shop-' + id });
  m.npc('captain', 14, 26, { sprite: 'hiker', dir: 'left', script: 'ferry-' + id });
  // trainers watch the trail; the Strata Warden waits at the top
  const [t1, t2, t3] = P.trainers;
  m.npc(t1.id, 10, 17, { sprite: t1.sprite, dir: 'right', trainer: t1.id, script: t1.id + '-after', sight: 3 });
  m.npc(t2.id, 15, 10, { sprite: t2.sprite, dir: 'left', trainer: t2.id, script: t2.id + '-after', sight: 3 });
  m.npc(t3.id, 12, 2, { sprite: t3.sprite, dir: 'down', trainer: t3.id, script: t3.id + '-after', sight: 4 });
  keep(9, 16, 2, 3); keep(15, 9, 2, 3);
  // locals
  P.locals.forEach((l, i) => { const [x, y] = [[9, 21], [21, 9], [6, 8 + 3]][i]; m.npc('local-' + i, x, y, { sprite: l.sprite, dir: ['down', 'left', 'up'][i], script: `local-${id}-${i}`, wander: i === 0 }); keep(x - 1, y - 1, 3, 3); });
  // border: trees (or rocks where no land plants exist yet), always solid
  for (let y = 0; y < 26; y++) for (const x of [0, 1, W - 2, W - 1]) m.coll[m.i(x, y)] = 1;
  for (let x = 0; x < W; x++) m.coll[m.i(x, 0)] = 1;
  if (T.trees.length) { let k = 0; for (let y = -1; y < 24; y += 2) { m.stamp(T.trees[k++ % T.trees.length], 0, y); m.stamp(T.trees[k++ % T.trees.length], W - 2, y); } for (let x = 2; x < W - 2; x += 2) if (x < 11 || x > 13) m.stamp(T.trees[k++ % T.trees.length], x, -1); }
  else { for (let y = 0; y < 26; y++) for (const x of [0, 1, W - 2, W - 1]) m.set(x, y, T.rocks[(x + y) % 2], 'decor'); for (let x = 2; x < W - 2; x++) m.set(x, 0, T.rocks[x % 2], 'decor'); }
  // scattered props on open ground
  let seed = id.length * 97; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let n = 0, tries = 0; n < 14 && tries < 400; tries++) {
    const x = 2 + Math.floor(rnd() * (W - 4)), y = 2 + Math.floor(rnd() * 22);
    if (free.has(m.i(x, y)) || m.decor[m.i(x, y)] || m.coll[m.i(x, y)]) continue;
    if (T.trees.length && n % 3 === 0 && x + 1 < W - 2 && y + 2 < 24 && ![0, 1, 2].some(dy => [0, 1].some(dx => free.has(m.i(x + dx, y + dy)) || m.decor[m.i(x + dx, y + dy)]))) { m.stamp(T.trees[n % T.trees.length], x, y); [0, 1, 2].forEach(dy => keep(x, y + dy, 2, 1)); }
    else m.set(x, y, T.rocks[n % 2], 'decor');
    keep(x, y, 1, 1); n++;
  }
  return m;
}

const outDir = path.resolve(import.meta.dirname, '../public/maps');
fs.mkdirSync(outDir, { recursive: true });
const maps = [town(), station(), rangerCamp(), trail(), ...ISLE_IDS.map(island)];
const tiles = await loadImage(path.resolve(import.meta.dirname, '../public/assets/tiles.png'));
for (const m of maps) {
  const tmj = m.toTmj(); fs.writeFileSync(path.join(outDir, m.name + '.tmj'), JSON.stringify(tmj));
  if (process.argv.includes('--preview')) {
    const c = mk(m.w * 16, m.h * 16), g = c.getContext('2d');
    for (const L of ['ground', 'decor', 'above'] as const) m[L].forEach((t, k) => { if (t) g.drawImage(tiles, (t % COLS) * 16, Math.floor(t / COLS) * 16, 16, 16, (k % m.w) * 16, Math.floor(k / m.w) * 16, 16, 16); });
    for (const o of [...m.objs.npcs, ...m.objs.warps, ...m.objs.triggers]) { g.strokeStyle = o.type === 'npc' || o.type === 'trainer' ? '#ff00ff' : '#00ffff'; g.strokeRect(o.x + .5, o.y + .5, o.width - 1, o.height - 1); }
    fs.writeFileSync(`/home/user/scratch/map-${m.name}.png`, c.toBuffer('image/png'));
  }
}
console.log('maps built:', maps.map(m => m.name).join(', '));
