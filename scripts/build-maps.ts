// npm run maps: writes Tiled-compatible .tmj maps to public/maps/. Open them in Tiled to look at them.
// The town and its two interiors are laid out by hand; the twelve trails are grown by scripts/trail-gen.ts from a seed each;
// the twelve Trial Halls share one template dressed for their era. Every map is flood-fill checked before it is written.
import fs from 'fs';
import path from 'path';
import { COLS } from './art/tiles';
import { mk } from './art/lib';
import { loadImage } from '@napi-rs/canvas';
import { WARDENS } from './content/people';
import { TRIALS, wardenId, ALL_MAPS } from '../src/world/story';
import { checkMapFlow } from '../src/core/validate';
import { MapB } from './map-kit';
import { genTrail, THEMES, type TrailSpec, type Built } from './trail-gen';

// ---------------- Marrow Creek (town) ----------------
function town(trail: Built) {
  const m = new MapB('marrow-creek', 30, 24, { title: 'Marrow Creek', music: 'town', battleBg: 'ferns', spawnX: 14, spawnY: 12 });
  m.trees(0, 0, 13, 2); m.trees(16, 0, 29, 2); m.trees(0, 21, 29, 23);
  for (let x = 0; x < 30; x++) for (const y of [0, 1, 2, 21, 22, 23]) if (!(x >= 14 && x <= 15 && y < 3)) { m.set(x, y, (x + y) % 2 ? 'thick1' : 'thick2'); if (!m.decor[m.i(x, y)]) m.set(x, y, ['bush', 'bush2', 'sapling'][(x * 7 + y * 3) % 3], 'decor'); }
  for (let y = 2; y <= 18; y += 2) { m.stamp('araucaria', 0, y); m.stamp('araucaria', 28, y); } // every 2 rows: a crown never lands on another crown
  for (let y = 3; y <= 20; y++) for (const x of [0, 1, 28, 29]) { m.coll[m.i(x, y)] = 1; m.set(x, y, (x + y) % 2 ? 'thick1' : 'thick2'); if (!m.decor[m.i(x, y)]) m.set(x, y, ['bush', 'bush2', 'sapling'][(x * 5 + y * 3) % 3], 'decor'); }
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
  m.npc('hunter', 16, 16, { sprite: 'elder', dir: 'left', script: 'elder-town' });
  m.set(12, 15, 'crate', 'decor'); m.set(13, 16, 'barrel', 'decor'); m.npc('shipwright', 12, 16, { sprite: 'shipwright', dir: 'up', script: 'shipwright' });
  m.stamp('palm', 25, 17); m.stamp('palm', 17, 15); m.set(17, 5, 'cannon', 'decor'); m.set(11, 4, 'jolly', 'decor'); m.set(9, 14, 'anchor', 'decor'); m.set(11, 15, 'jolly', 'decor'); m.set(24, 12, 'shells', 'decor'); m.set(5, 14, 'chest', 'decor'); m.npc('town-chest', 5, 14, { script: 'town-chest' });
  m.npc('reserve-keeper', 23, 11, { sprite: 'hunter', dir: 'down', script: 'reserve-keeper' });
  m.npc('league-herald', 18, 11, { sprite: 'student', dir: 'down', script: 'league-herald' }); // 2.5: the Fossil League
  m.npc('gate-ranger', 13, 4, { sprite: 'ranger', dir: 'right', script: 'need-starter', hideIfFlag: 'gotStarter' });
  m.trigger('need-starter', 14, 3, 2, 1, { script: 'need-starter', ifNotFlag: 'gotStarter', pushBack: true });
  m.warp(7, 9, 'field-station', 5, 8, 'up'); m.warp(21, 9, 'ranger-camp', 5, 8, 'up');
  m.warp(14, 0, 'morrison-trail', trail.entry.x, trail.entry.y, trail.entryDir, 2);
  return m;
}
// ---------------- the Strata Reserve (2.0 Safari Hunt): open grass, a marsh and a deep thicket, no trainers ----------------
function reserve() {
  const m = new MapB('wild-reserve', 30, 24, { title: 'Strata Reserve', music: 'route', battleBg: 'ferns', safari: true, spawnX: 14, spawnY: 3 });
  m.trees(0, 0, 13, 2); m.trees(16, 0, 29, 2); m.trees(0, 21, 29, 23);
  for (let x = 0; x < 30; x++) for (const y of [0, 1, 2, 21, 22, 23]) if (!(x >= 14 && x <= 15 && y < 3)) { m.set(x, y, (x + y) % 2 ? 'thick1' : 'thick2'); if (!m.decor[m.i(x, y)]) m.set(x, y, ['bush', 'bush2', 'sapling'][(x * 7 + y * 3) % 3], 'decor'); }
  for (let y = 2; y <= 18; y += 2) { m.stamp('araucaria', 0, y); m.stamp('araucaria', 28, y); }
  for (let y = 3; y <= 20; y++) for (const x of [0, 1, 28, 29]) { m.coll[m.i(x, y)] = 1; m.set(x, y, (x + y) % 2 ? 'thick1' : 'thick2'); if (!m.decor[m.i(x, y)]) m.set(x, y, ['bush', 'bush2', 'sapling'][(x * 5 + y * 3) % 3], 'decor'); }
  m.rect(14, 0, 2, 12, ['path', 'path2']); m.rect(3, 10, 24, 2, ['path', 'path2']); m.rect(8, 12, 2, 2, ['path', 'path2']); m.rect(21, 12, 2, 2, ['path', 'path2']);
  m.zoneRect(3, 4, 10, 5, 'reserve-a', ['fern', 'fern2']); m.zoneRect(17, 4, 10, 5, 'reserve-a', ['flowers', 'flowers2', 'fern']);
  m.zoneRect(3, 14, 11, 6, 'reserve-b', ['marsh', 'marsh2']); m.zoneRect(16, 14, 11, 6, 'reserve-c', ['fern2', 'tuft2', 'fern2', 'tuft']);
  for (const [x, y, t] of [[13, 5, 'cycad'], [16, 8, 'rock'], [2, 9, 'rock'], [27, 12, 'cycad'], [14, 13, 'rock'], [15, 16, 'cycad'], [2, 13, 'cycad'], [12, 12, 'rock'], [18, 12, 'cycad']] as const) m.set(x, y, t, 'decor');
  m.set(16, 3, 'sign', 'decor'); m.npc('reserve-sign', 16, 3, { script: 'reserve-sign' });
  m.warp(14, 0, 'marrow-creek', 23, 12, 'down', 2);
  return m;
}
// ---------------- Field Station interior ----------------
function station() {
  const m = new MapB('field-station', 12, 10, { title: 'Marrow Creek Field Station', music: 'station', indoor: true, onEnter: 'calder-intro', onEnterIfNotFlag: 'gotStarter', spawnX: 5, spawnY: 7 }, 'floor-stone');
  m.rect(0, 0, 12, 2, 'wall'); m.set(3, 0, 'wall-window'); m.set(8, 0, 'wall-window'); m.set(5, 1, 'wall-shelf');
  m.rect(0, 2, 1, 8, 'bookshelf'); m.rect(11, 2, 1, 8, 'bookshelf'); m.set(11, 3, 'floor-stone'); m.set(10, 2, 'archive');
  m.set(4, 3, 'hatchling-bench'); m.set(5, 3, 'hatchling-bench'); m.set(6, 3, 'hatchling-bench');
  m.set(2, 2, 'fossil-display'); m.set(2, 6, 'fossil-display'); m.set(9, 6, 'fossil-display'); m.set(9, 4, 'table'); m.set(8, 4, 'plant-pot');
  m.rect(4, 6, 4, 2, 'rug'); m.set(5, 9, 'exit-mat'); m.set(6, 9, 'exit-mat');
  m.npc('calder', 5, 2, { sprite: 'professor', dir: 'down', script: 'calder-after', hideIfFlag: 'seal:11' });
  m.npc('assistant', 3, 5, { sprite: 'assistant', dir: 'right', script: 'assistant-lab' });
  m.npc('rival', 7, 5, { sprite: 'rival', dir: 'left', script: 'rival-battle-lose', hideIfFlag: 'gotStarter' });
  m.npc('archive', 10, 2, { script: 'archive-pc' });
  m.warp(5, 9, 'marrow-creek', 7, 10, 'down', 2);
  return m;
}
// ---------------- Ranger Camp interior ----------------
function rangerCamp() {
  const m = new MapB('ranger-camp', 12, 10, { title: 'Ranger Camp', music: 'camp', indoor: true, spawnX: 5, spawnY: 7 }, 'floor-wood');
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

// ---------------- the twelve trails ----------------
// One spec per trail: its own seed, shape, direction and number of switchbacks, so no two islands share a layout.
const SPECS: TrailSpec[] = [
  { name: 'morrison-trail', theme: 'marrow', seed: 11, U: 38, bands: 5, orient: 'N', start: 'warp', endDock: true, extra: 'rival-a', onward: { side: 'side', seal: 6 } },
  { name: 'isle-cambria', theme: 'cambria', seed: 21, U: 40, bands: 4, orient: 'E', start: 'dock', extra: 'reza-talk' },
  { name: 'isle-devonia', theme: 'devonia', seed: 31, U: 42, bands: 5, orient: 'N', flip: true, start: 'dock', extra: 'rival-2' },
  { name: 'isle-coalmire', theme: 'coalmire', seed: 41, U: 44, bands: 5, orient: 'W', start: 'dock', extra: 'rival-b' },
  { name: 'isle-redbed', theme: 'redbed', seed: 51, U: 46, bands: 5, orient: 'S', start: 'dock', extra: 'reza-gift' },
  { name: 'isle-dunewater', theme: 'dunewater', seed: 61, U: 42, bands: 6, orient: 'E', flip: true, start: 'dock', extra: 'rival-3' },
  { name: 'marrow-coast', theme: 'coast', seed: 71, U: 40, bands: 5, orient: 'E', start: 'warp', extra: 'rival-c' },
  { name: 'isle-lancebank', theme: 'lancebank', seed: 81, U: 44, bands: 5, orient: 'N', start: 'dock', extra: 'reza-talk', onward: { side: 'far', seal: 8 } },
  { name: 'isle-lancebank-2', theme: 'badlands', seed: 91, U: 42, bands: 5, orient: 'N', flip: true, start: 'warp', restBand: 1, extra: 'rival-4' },
  { name: 'isle-oilshale', theme: 'oilshale', seed: 101, U: 46, bands: 6, orient: 'S', flip: true, start: 'dock', extra: 'reza-talk' },
  { name: 'isle-mammoth', theme: 'mammoth', seed: 111, U: 44, bands: 5, orient: 'W', flip: true, start: 'dock', extra: 'rival-d', onward: { side: 'far', seal: 11 } },
  { name: 'isle-mammoth-2', theme: 'glacier', seed: 121, U: 40, bands: 6, orient: 'W', start: 'warp', restBand: 1, extra: 'reza-fire' },
];
const trails: Record<string, Built> = Object.fromEntries(SPECS.map(s => [s.name, genTrail(s)]));
for (const t of TRIALS) if (!trails[t.trail]) throw new Error(`no trail spec for ${t.trail}`);
const one = (b: Built, cells: { x: number; y: number }[], map: string, to: { x: number; y: number }, dir: string) => cells.forEach(c => b.m.warp(c.x, c.y, map, to.x, to.y, dir));
// home: town <-> Morrison Trail; Morrison plaza <-> Sundance Coast; and the second trails of the two-trial islands
one(trails['morrison-trail'], trails['morrison-trail'].startWarps, 'marrow-creek', { x: 14, y: 1 }, 'down');
for (const [a, b] of [['morrison-trail', 'marrow-coast'], ['isle-lancebank', 'isle-lancebank-2'], ['isle-mammoth', 'isle-mammoth-2']]) {
  const A = trails[a], B = trails[b]; if (!A.onwardInside || !A.onwardWarps.length || !B.startWarps.length) throw new Error(`${a} -> ${b}: missing way onward`);
  one(A, A.onwardWarps, b, B.entry, B.entryDir); one(B, B.startWarps, a, A.onwardInside, A.onwardBack!);
}
// ---------------- Trial Halls: one template, dressed with the soil and rocks of its era ----------------
function trialHall(n: number) {
  const t = TRIALS[n - 1], B = trails[t.trail], T = THEMES[B.spec.theme], W = WARDENS[n];
  const m = new MapB(t.hall, 14, 12, { title: `${t.place} Trial Hall`, music: 'trial', indoor: true, battleBg: T.bg, trial: n, spawnX: 6, spawnY: 10 }, 'hall-floor');
  m.rect(0, 0, 14, 2, 'hall-wall'); m.set(3, 0, 'hall-window'); m.set(10, 0, 'hall-window'); m.set(6, 0, 'hall-window'); m.set(7, 0, 'hall-window');
  for (let y = 2; y < 12; y++) for (const x of [0, 13]) { m.set(x, y, T.soil[y % T.soil.length]); m.coll[m.i(x, y)] = 1; if (y % 2 === 0) m.set(x, y, T.rocks[(y / 2) % T.rocks.length], 'decor'); }
  for (let y = 4; y <= 8; y++) for (let x = 3; x <= 10; x++) m.set(x, y, (x + y) % 2 ? 'arena' : 'arena2');
  for (const [x, y, tile] of [[1, 2, 'flag'], [12, 2, 'flag'], [4, 2, 'banner'], [9, 2, 'banner'], [2, 4, 'statue'], [11, 4, 'statue'], [2, 9, 'torch'], [11, 9, 'torch'], [2, 6, 'hall-pool'], [11, 6, 'hall-pool'], [1, 10, 'hall-pool'], [12, 10, 'hall-pool']] as const) m.set(x, y, tile, 'decor');
  m.set(7, 2, 'seal-stone', 'decor'); m.npc('seal-stone', 7, 2, { script: `sealstone-${n}` });
  m.npc('warden', 6, 3, { sprite: n === 12 ? 'professor' : 'warden', dir: 'down', trainer: wardenId(n), script: `${wardenId(n)}-after`, sight: 0 });
  if (n === 12) m.npc('reza', 9, 5, { sprite: 'rival', dir: 'left', script: 'reza-warden', showIfFlag: 'rift-mended' });
  m.set(6, 11, 'exit-mat'); m.set(7, 11, 'exit-mat'); m.warp(6, 11, t.trail, B.hallFront.x, B.hallFront.y, 'down', 2);
  one(B, B.hallDoor, t.hall, { x: 6, y: 10 }, 'up');
  return m;
}
const halls = TRIALS.map(t => trialHall(t.n));

const outDir = path.resolve(import.meta.dirname, '../public/maps');
fs.mkdirSync(outDir, { recursive: true });
for (const f of fs.readdirSync(outDir)) if (f.endsWith('.tmj')) fs.unlinkSync(path.join(outDir, f));
const maps = [town(trails['morrison-trail']), station(), rangerCamp(), reserve(), ...SPECS.map(s => trails[s.name].m), ...halls];
for (const n of ALL_MAPS) if (!maps.some(m => m.name === n)) throw new Error(`map ${n} was not built`);
const preview = process.argv.includes('--preview') ? (process.env.MAP_PREVIEW_DIR ?? 'map-previews') : null;
const tiles = preview ? await loadImage(path.resolve(import.meta.dirname, '../public/assets/tiles.png')) : null;
const bad: string[] = [];
for (const m of maps) {
  const tmj = m.toTmj(); fs.writeFileSync(path.join(outDir, m.name + '.tmj'), JSON.stringify(tmj));
  for (const p of checkMapFlow(tmj)) bad.push(`${m.name}: ${p}`);
  if (preview && tiles) {
    fs.mkdirSync(preview, { recursive: true });
    const c = mk(m.w * 16, m.h * 16), g = c.getContext('2d');
    for (const L of ['ground', 'decor', 'above'] as const) m[L].forEach((t, k) => { if (t) g.drawImage(tiles, (t % COLS) * 16, Math.floor(t / COLS) * 16, 16, 16, (k % m.w) * 16, Math.floor(k / m.w) * 16, 16, 16); });
    for (const o of [...m.objs.npcs, ...m.objs.warps, ...m.objs.triggers]) { g.strokeStyle = o.type === 'trainer' ? '#ff2020' : o.type === 'npc' ? '#ff00ff' : o.type === 'gate' ? '#ffff00' : o.type === 'sign' ? '#ffffff' : '#00ffff'; g.lineWidth = 2; g.strokeRect(o.x + 1, o.y + 1, o.width - 2, o.height - 2); }
    fs.writeFileSync(path.join(preview, `map-${m.name}.png`), c.toBuffer('image/png'));
  }
}
if (bad.length) { console.error('Map checks failed:\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('maps built:', maps.map(m => `${m.name} ${m.w}x${m.h}`).join(', '));
for (const s of SPECS) console.log(' ', s.name, JSON.stringify(trails[s.name].stats));
