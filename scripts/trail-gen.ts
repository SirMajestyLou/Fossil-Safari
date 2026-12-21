// Seeded trail generator. Every island gets its OWN long winding trail: the path snakes back and forth across bands of
// habitat, crossing rivers by bridge, cliffs by stairs and tree walls by gaps, from the dock and Ranger Camp to the gated
// Trial Hall plaza. The same seed always gives the same map. The layout is planned on an abstract (u across, v along) grid,
// then turned and mirrored into real map space, so islands differ in shape and direction as well as in detail.
import { MapB } from './map-kit';
import { CAST } from './content/people';
import { ISLANDS } from '../src/world/islands';
import { TRIALS } from '../src/world/story';

export type Sep = 'water' | 'cliff' | 'trees' | 'rocks';
export interface Theme { soil: string[]; wet: string[]; dry: string[]; mid: string[]; deep: string[]; trees: string[]; rocks: string[]; music: string; bg: string;
  /** What the solid land outside the trail is made of, what walls in the Trial Hall plaza, and the obstacles the trail has to cross. */
  fill: Sep; wall: Exclude<Sep, 'water'>; seps: Sep[] }
// Plants and props are chosen so nothing appears before its time (no land plants in the Cambrian, no flowers before the Cretaceous).
export const THEMES: Record<string, Theme> = {
  marrow: { soil: ['ground1', 'ground2', 'ground3'], wet: ['marsh', 'marsh2'], dry: ['fern', 'fern2'], mid: ['fern2', 'fern'], deep: ['fern2', 'fern2', 'fern'], trees: ['palm', 'araucaria', 'palm'], rocks: ['rock', 'cycad'], music: 'route', bg: 'ferns', fill: 'trees', wall: 'trees', seps: ['water', 'trees', 'water', 'cliff'] },
  coast: { soil: ['sand1', 'sand2', 'sand3'], wet: ['shallows', 'shallows2'], dry: ['fern', 'fern2'], mid: ['tuft', 'fern'], deep: ['fern2', 'tuft2'], trees: ['palm', 'araucaria', 'palm'], rocks: ['rock', 'cycad'], music: 'route', bg: 'ferns', fill: 'cliff', wall: 'cliff', seps: ['water', 'cliff', 'water', 'rocks'] },
  cambria: { soil: ['sand1', 'sand2', 'sand3'], wet: ['shallows', 'shallows2'], dry: ['mat', 'mat2'], mid: ['reef', 'mat'], deep: ['reef', 'reef2'], trees: ['palm'], rocks: ['stromatolite', 'rock'], music: 'cambria', bg: 'cambria', fill: 'water', wall: 'rocks', seps: ['water', 'rocks', 'water'] },
  devonia: { soil: ['sand1', 'sand2', 'sand3'], wet: ['shallows', 'shallows2'], dry: ['turf', 'turf2'], mid: ['turf2', 'mat'], deep: ['shallows2', 'reef'], trees: ['archaeo', 'palm'], rocks: ['rock', 'stromatolite'], music: 'devonia', bg: 'devonia', fill: 'water', wall: 'cliff', seps: ['water', 'cliff', 'water', 'trees'] },
  coalmire: { soil: ['peat1', 'peat2', 'peat3'], wet: ['marsh', 'marsh2'], dry: ['turf', 'turf2'], mid: ['fern', 'turf'], deep: ['fern', 'fern2'], trees: ['scaletree'], rocks: ['log', 'rock'], music: 'coalmire', bg: 'coalmire', fill: 'trees', wall: 'trees', seps: ['water', 'trees', 'water'] },
  redbed: { soil: ['red1', 'red2', 'red3'], wet: ['shallows', 'mud'], dry: ['scrub', 'scrub2'], mid: ['scrub2', 'tuft'], deep: ['fern', 'fern2'], trees: ['palm', 'araucaria', 'palm'], rocks: ['boulder', 'boulder'], music: 'redbed', bg: 'redbed', fill: 'cliff', wall: 'cliff', seps: ['cliff', 'rocks', 'cliff', 'water'] },
  dunewater: { soil: ['sand1', 'sand2', 'sand3'], wet: ['shallows', 'shallows2'], dry: ['tuft', 'tuft2'], mid: ['tuft2', 'scrub'], deep: ['fern', 'tuft'], trees: ['palm', 'araucaria', 'palm'], rocks: ['boulder', 'cycad'], music: 'dunewater', bg: 'dunewater', fill: 'cliff', wall: 'cliff', seps: ['water', 'cliff', 'rocks'] },
  lancebank: { soil: ['ground1', 'ground2', 'ground3'], wet: ['shallows', 'marsh'], dry: ['flowers', 'flowers2'], mid: ['fern', 'flowers2'], deep: ['fern', 'flowers'], trees: ['broadleaf', 'araucaria', 'palm'], rocks: ['rock', 'cycad'], music: 'lancebank', bg: 'lancebank', fill: 'trees', wall: 'trees', seps: ['water', 'trees', 'cliff'] },
  badlands: { soil: ['shale1', 'shale2', 'shale3'], wet: ['shallows', 'mud'], dry: ['scrub', 'tuft'], mid: ['tuft2', 'scrub2'], deep: ['fern', 'scrub2'], trees: ['araucaria', 'palm'], rocks: ['boulder', 'rock'], music: 'lancebank', bg: 'lancebank', fill: 'cliff', wall: 'cliff', seps: ['cliff', 'water', 'rocks'] },
  oilshale: { soil: ['ground1', 'ground2', 'ground3'], wet: ['shallows', 'shallows2'], dry: ['fern', 'fern2'], mid: ['flowers', 'fern'], deep: ['flowers', 'marsh2'], trees: ['palm', 'broadleaf'], rocks: ['log', 'rock'], music: 'oilshale', bg: 'oilshale', fill: 'trees', wall: 'trees', seps: ['water', 'trees', 'water', 'cliff'] },
  mammoth: { soil: ['snow1', 'snow2', 'snow3'], wet: ['shallows', 'drift'], dry: ['tundra', 'tundra2'], mid: ['tundra2', 'drift'], deep: ['drift', 'drift2'], trees: ['spruce'], rocks: ['ice-rock', 'ice-rock'], music: 'mammoth', bg: 'mammoth', fill: 'trees', wall: 'trees', seps: ['cliff', 'water', 'trees'] },
  glacier: { soil: ['snow1', 'snow2', 'snow3'], wet: ['shallows', 'drift'], dry: ['tundra', 'drift'], mid: ['tundra2', 'tundra'], deep: ['drift', 'drift2'], trees: ['spruce'], rocks: ['ice-rock', 'ice-rock'], music: 'mammoth', bg: 'mammoth', fill: 'cliff', wall: 'cliff', seps: ['cliff', 'water', 'rocks', 'cliff'] },
};
export type Dir = 'up' | 'down' | 'left' | 'right';
export interface TrailSpec {
  name: string; theme: string; seed: number;
  /** Width across the trail, and how many switchback bands it winds through. */
  U: number; bands: number;
  /** Which way the trail runs overall (N: from the bottom of the map to the top). */
  orient: 'N' | 'S' | 'E' | 'W'; flip?: boolean;
  /** dock: the ferry lands here and there is a Ranger Camp. warp: walked into from another map. */
  start: 'dock' | 'warp';
  /** The ferry dock sits in the hall plaza at the far end instead (home island). */
  endDock?: boolean;
  /** A second gate in the plaza, opened by a Seal, leading on to another trail. */
  onward?: { side: 'far' | 'side'; seal: number };
  restBand?: number; extra?: string;
}
type XY = { x: number; y: number };
export interface Built { m: MapB; spec: TrailSpec; entry: XY; entryDir: Dir; startWarps: XY[]; hallDoor: XY[]; hallFront: XY; onwardWarps: XY[]; onwardInside?: XY; onwardBack?: Dir; dock?: XY; stats: Record<string, number> }

const SOLID = 0, OPEN = 1, PATH = 2, WATER = 3, BRIDGE = 4, CLIFF = 5, STAIRS = 6, TREES = 7, SEA = 8, DOCK = 9, GATE = 10, WALL = 11, EXITGATE = 12, ROCKS = 13, FURN = 14; // FURN: blocked by a building or prop
const WALK = new Set([OPEN, PATH, BRIDGE, STAIRS, DOCK, GATE, EXITGATE]);
const SEPK: Record<Sep, number> = { water: WATER, cliff: CLIFF, trees: TREES, rocks: ROCKS };
const COMPASS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];

export function genTrail(sp: TrailSpec): Built {
  const trial = TRIALS.find(t => t.trail === sp.name)!, T = THEMES[sp.theme], cast = CAST[sp.name];
  if (!trial || !T || !cast) throw new Error(`${sp.name}: missing trial, theme or cast`);
  let seed = (sp.seed * 2654435761) >>> 0; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const ri = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
  const U = sp.U, N = sp.bands, fail = (what: string): never => { throw new Error(`${sp.name} (seed ${sp.seed}): ${what}`); };

  // ---------------- 1. plan along the trail (v): start, bands and the obstacles between them, plaza wall, plaza, end ----------------
  const startRows = sp.start === 'dock' ? 4 : 2;
  const bandLo: number[] = [], bandHi: number[] = [], sepKind: Sep[] = [], sepLo: number[] = [], sepT: number[] = [];
  let v = startRows; const sepShift = ri(0, T.seps.length - 1);
  for (let k = 0; k < N; k++) {
    const h = k === 0 ? (sp.start === 'dock' ? ri(10, 11) : 8) : ri(6, 8);
    bandLo[k] = v; bandHi[k] = v + h - 1; v += h;
    if (k < N - 1) { sepKind[k] = T.seps[(k + sepShift) % T.seps.length]; sepT[k] = sepKind[k] === 'water' ? ri(2, 3) : 2; sepLo[k] = v; v += sepT[k]; }
  }
  const wallLo = v; v += 2; const pLo = v; v += 10; const pHi = v - 1; const V = v + (sp.endDock ? 4 : 2);
  const K = new Uint8Array(U * V).fill(SOLID); const at = (u: number, w: number) => w * U + u;
  for (let w = 0; w < V; w++) for (let u = 0; u < U; u++) {
    const inner = u >= 2 && u <= U - 3;
    if ((sp.start === 'dock' && w < startRows) || (sp.endDock && w > pHi)) K[at(u, w)] = SEA;
    else if (!inner) K[at(u, w)] = SOLID;
    else if (w >= wallLo && w < pLo) K[at(u, w)] = WALL;
    else if (w >= startRows && w <= pHi) K[at(u, w)] = OPEN;
  }
  // where the trail crosses each obstacle: alternately near one side then the other, so the path has to snake
  const side = (k: number) => (k % 2 === 0 ? 1 : -1);
  const pockets = new Set<number>(); if (N >= 3) { const a = ri(0, N - 2); pockets.add(a); let b = ri(0, N - 2); if (b === a) b = (a + 1) % (N - 1); pockets.add(b); }
  const passU: number[] = []; for (let k = 0; k < N; k++) { const inset = k === N - 1 ? ri(3, 7) : pockets.has(k) ? ri(7, 8) : ri(1, 4); passU[k] = side(k) > 0 ? U - 4 - inset : 2 + inset; }
  // obstacles wander a little (never near a crossing), so no two rivers or ridges are alike
  const off: number[][] = [];
  for (let k = 0; k < N - 1; k++) {
    const o: number[] = Array(U).fill(0); if (sepKind[k] !== 'cliff') { let cur = 0, run = 0; for (let u = 2; u <= U - 3; u++) { if (run-- <= 0) { cur = Math.max(-1, Math.min(1, cur + ri(-1, 1))); run = ri(3, 6); } o[u] = Math.abs(u - passU[k]) <= 4 ? 0 : cur; }
      for (let u = 3; u <= U - 3; u++) if (Math.abs(o[u] - o[u - 1]) > 1) o[u] = o[u - 1] + Math.sign(o[u] - o[u - 1]); }
    off.push(o);
    for (let u = 2; u <= U - 3; u++) for (let w = sepLo[k] - 1; w <= sepLo[k] + sepT[k]; w++) K[at(u, w)] = w >= sepLo[k] + o[u] && w < sepLo[k] + o[u] + sepT[k] ? SEPK[sepKind[k]] : OPEN;
  }
  // start: ferry dock sticking out into the sea, or a gap in the border where another map joins
  const su = ri(4, 9);
  if (sp.start === 'dock') for (let w = 1; w < startRows; w++) { K[at(su, w)] = DOCK; K[at(su + 1, w)] = DOCK; } else for (let w = 0; w < startRows; w++) { K[at(su, w)] = PATH; K[at(su + 1, w)] = PATH; }
  // ---------------- 2. carve the winding path ----------------
  const carve1 = (u: number, w: number) => { const k = K[at(u, w)]; K[at(u, w)] = k === WATER ? BRIDGE : k === CLIFF ? STAIRS : k === SEA || k === DOCK || k === BRIDGE || k === STAIRS ? k : PATH; };
  const carve = (u: number, w: number) => { carve1(u, w); carve1(u + 1, w); carve1(u, w + 1); carve1(u + 1, w + 1); };
  let cu = su, cv = startRows; carve(cu, cv);
  const vmove = (to: number) => { while (cv !== to) { cv += Math.sign(to - cv); carve(cu, cv); } };
  const lanes: number[] = [];
  for (let k = 0; k < N; k++) {
    const lo = bandLo[k] + 1, hi = bandHi[k] - 2, pu = passU[k], dir = Math.sign(pu - cu) || 1, camp = k === 0 && sp.start === 'dock';
    let lane = camp ? hi - ri(0, 1) : ri(lo, hi); lanes[k] = lane; vmove(lane);
    while (cu !== pu) {
      let run = ri(4, 8); while (run-- > 0 && cu !== pu) { cu += dir; carve(cu, cv); }
      if (!camp && Math.abs(pu - cu) > 4) { let nl = ri(lo, hi); if (Math.abs(nl - lane) < 2) nl = lane + (lane - lo >= hi - lane ? -2 : 2); lane = Math.max(lo, Math.min(hi, nl)); vmove(lane); }
    }
    vmove(k < N - 1 ? bandLo[k + 1] : pLo);
  }
  const gu = passU[N - 1]; K[at(gu, wallLo)] = GATE; K[at(gu + 1, wallLo)] = GATE;
  // side pockets: the stretch of a band beyond a crossing, screened off by a ridge with one gap
  const pocketRects: { u0: number; u1: number; v0: number; v1: number; door: number }[] = [];
  for (const k of pockets) {
    const s = side(k), pu = passU[k], b = k + 1, wu = s > 0 ? pu + 3 : pu - 2, door = bandHi[b] - 2;
    for (let w = bandLo[b] - 1; w <= bandHi[b] + 1; w++) if (w !== door && w !== door + 1 && K[at(wu, w)] === OPEN) K[at(wu, w)] = ROCKS;
    pocketRects.push({ u0: s > 0 ? pu + 4 : 2, u1: s > 0 ? U - 3 : pu - 3, v0: bandLo[b], v1: bandHi[b], door });
  }
  // the far end: a second, Seal-locked gate leading on, and (at home) the ferry dock
  let exitCells: [number, number][] = [], exitWarp: [number, number][] = [], exitInside: [number, number] | null = null, exitVec: [number, number] = [0, 1];
  if (sp.onward?.side === 'far') { const eu = side(N - 1) > 0 ? ri(4, 7) : U - ri(7, 10); for (const d of [0, 1]) { K[at(eu + d, pHi + 1)] = EXITGATE; K[at(eu + d, pHi + 2)] = PATH; exitCells.push([eu + d, pHi + 1]); exitWarp.push([eu + d, pHi + 2]); } exitInside = [eu, pHi]; }
  if (sp.onward?.side === 'side') { const ev = pLo + 4; for (const d of [0, 1]) { K[at(U - 2, ev + d)] = EXITGATE; K[at(U - 1, ev + d)] = PATH; exitCells.push([U - 2, ev + d]); exitWarp.push([U - 1, ev + d]); } exitInside = [U - 3, ev]; exitVec = [1, 0]; }
  const du = Math.floor(U / 2) - 1; if (sp.endDock) for (let w = pHi + 1; w <= pHi + 3; w++) { K[at(du, w)] = DOCK; K[at(du + 1, w)] = DOCK; }

  // ---------------- 3. turn the plan into real map space ----------------
  const tall = sp.orient === 'N' || sp.orient === 'S', W = tall ? U : V, H = tall ? V : U, f = (u: number) => (sp.flip ? U - 1 - u : u);
  const R = (u: number, w: number): [number, number] => (sp.orient === 'N' ? [f(u), V - 1 - w] : sp.orient === 'S' ? [f(u), w] : sp.orient === 'E' ? [w, f(u)] : [V - 1 - w, f(u)]);
  const dirOf = (duu: number, dvv: number): Dir => { const [x0, y0] = R(5, 5), [x1, y1] = R(5 + duu, 5 + dvv); return x1 > x0 ? 'right' : x1 < x0 ? 'left' : y1 > y0 ? 'down' : 'up'; };
  const OPP: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };
  const isle = ISLANDS.find(i => i.id === trial.island)!;
  const m = new MapB(sp.name, W, H, { title: isle.map === sp.name ? isle.name : trial.place, music: T.music, battleBg: T.bg, trial: trial.n, onEnter: `arrive-${sp.name}`, onEnterIfNotFlag: `arrived:${sp.name}` });
  const I = (x: number, y: number) => y * W + x, inb = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H;
  const KR = new Uint8Array(W * H); for (let w = 0; w < V; w++) for (let u = 0; u < U; u++) { const [x, y] = R(u, w); KR[I(x, y)] = K[at(u, w)]; }
  const zone: (string | null)[] = Array(W * H).fill(null), resv = new Uint8Array(W * H), show = new Uint8Array(W * H), npcAt = new Uint8Array(W * H);
  const rect = (u0: number, v0: number, u1: number, v1: number) => { const [xa, ya] = R(u0, v0), [xb, yb] = R(u1, v1); return { x0: Math.min(xa, xb), y0: Math.min(ya, yb), x1: Math.max(xa, xb), y1: Math.max(ya, yb) }; };
  type Rect = ReturnType<typeof rect>;
  const bandRect = (k: number) => rect(2, bandLo[k], U - 3, bandHi[k]), plaza = rect(2, pLo, U - 3, pHi);
  const free = (x: number, y: number) => inb(x, y) && KR[I(x, y)] === OPEN && !resv[I(x, y)] && !zone[I(x, y)];
  const walk = (x: number, y: number) => inb(x, y) && WALK.has(KR[I(x, y)]);
  const keep = (x0: number, y0: number, w = 1, h = 1, visible = false) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (inb(x, y)) { resv[I(x, y)] = 1; if (visible) show[I(x, y)] = 1; } };
  /** Best free w x h spot inside r (lowest score); null if there is none. */
  const findSpot = (r: Rect, w: number, h: number, score: (x: number, y: number) => number) => {
    let best: XY | null = null, bs = Infinity;
    for (let y = r.y0; y + h - 1 <= r.y1; y++) for (let x = r.x0; x + w - 1 <= r.x1; x++) { let ok = true; for (let dy = 0; dy < h && ok; dy++) for (let dx = 0; dx < w; dx++) if (!free(x + dx, y + dy)) { ok = false; break; } if (!ok) continue; const s = score(x, y) + rnd() * 0.5; if (s < bs) { bs = s; best = { x, y }; } }
    return best;
  };
  const dist = (x: number, y: number, p: XY) => Math.abs(x - p.x) + Math.abs(y - p.y);
  const xy = (u: number, w: number): XY => { const [x, y] = R(u, w); return { x, y }; };
  const fwd = dirOf(0, 1);
  const person = (name: string, p: XY, props: Record<string, any>) => { m.npc(name, p.x, p.y, props); npcAt[I(p.x, p.y)] = 1; keep(p.x - 1, p.y - 1, 3, 3); show[I(p.x, p.y)] = 1; if (inb(p.x, p.y - 1)) show[I(p.x, p.y - 1)] = 1; };
  const post = (name: string, p: XY, tile: string, props: Record<string, any>) => { m.set(p.x, p.y, tile, 'decor'); m.npc(name, p.x, p.y, props); npcAt[I(p.x, p.y)] = 1; keep(p.x - 1, p.y - 1, 3, 3); show[I(p.x, p.y)] = 1; };
  const nearPath = (r: Rect, target: XY, name: string, gap = 2) => findSpot(r, 1, 1, (x, y) => { let d = 9; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (inb(x + dx, y + dy) && KR[I(x + dx, y + dy)] === PATH) d = Math.min(d, Math.abs(dx) + Math.abs(dy)); return Math.abs(d - gap) * 6 + dist(x, y, target); }) ?? fail(`no room for ${name}`);

  const entry = sp.start === 'dock' ? xy(su, 2) : xy(su, 1); const startWarps = sp.start === 'warp' ? [xy(su, 0), xy(su + 1, 0)] : [];
  keep(entry.x - 1, entry.y - 1, 3, 3);
  const gateIn = xy(gu, pLo), gateCells = [xy(gu, wallLo), xy(gu + 1, wallLo)];
  for (const g of gateCells) { show[I(g.x, g.y)] = 1; keep(g.x, g.y); }
  // keep the mouths of every crossing clear
  for (let k = 0; k < N; k++) for (const w of k < N - 1 ? [bandHi[k], bandHi[k] - 1, bandLo[k + 1], bandLo[k + 1] + 1] : [bandHi[k], bandHi[k] - 1]) for (let d = -1; d <= 2; d++) { const p = xy(passU[k] + d, w); keep(p.x, p.y); }
  // ...and never let a tree crown hang over the crossing itself, so the way through a wall of trees is always plain to see
  for (let k = 0; k < N; k++) for (let w = bandHi[k] - 1; w <= (k < N - 1 ? bandLo[k + 1] + 1 : pLo + 1); w++) for (const d of [0, 1]) { const p = xy(passU[k] + d, w); show[I(p.x, p.y)] = 1; }

  // ---------------- 4. the Trial Hall plaza ----------------
  if (exitInside) { const p = xy(exitInside[0], exitInside[1]); keep(p.x - 1, p.y - 1, 3, 3); }
  if (sp.endDock) { const p = xy(du, pHi); keep(p.x - 1, p.y - 1, 4, 3); }
  const hall = findSpot(plaza, 8, 7, (x, y) => -dist(x + 4, y + 5, gateIn) - (exitInside ? Math.min(12, dist(x + 4, y + 5, xy(exitInside[0], exitInside[1]))) : 0) - (sp.endDock ? Math.min(10, dist(x + 4, y + 5, xy(du, pHi))) : 0)) ?? fail('no room for the Trial Hall');
  keep(hall.x, hall.y, 8, 7, true); m.stamp('trialhall', hall.x + 1, hall.y); keep(hall.x + 1, hall.y - 1, 6, 1, true); // the roof rises one row above the footprint: nothing may stand hidden behind it
  const hallDoor = [{ x: hall.x + 3, y: hall.y + 4 }, { x: hall.x + 4, y: hall.y + 4 }], hallFront = { x: hall.x + 3, y: hall.y + 5 };
  for (let dy = 1; dy <= 4; dy++) for (let dx = 1; dx <= 6; dx++) KR[I(hall.x + dx, hall.y + dy)] = dy === 4 && (dx === 3 || dx === 4) ? PATH : FURN;
  for (const [dx, t] of [[0, 'flag'], [7, 'flag']] as const) { m.set(hall.x + dx, hall.y + 4, t, 'decor'); KR[I(hall.x + dx, hall.y + 4)] = FURN; }
  for (const dx of [0, 7]) { m.set(hall.x + dx, hall.y + 5, 'torch', 'decor'); KR[I(hall.x + dx, hall.y + 5)] = FURN; }
  post('hall-sign', { x: hall.x + 6, y: hall.y + 5 }, 'sign', { script: `hall-sign-${trial.n}` });
  // a paved walk from the gate to the hall door
  { let { x, y } = gateIn; const pave = () => { if (KR[I(x, y)] === OPEN) { KR[I(x, y)] = PATH; keep(x, y); } }; const ty = hallFront.y + 1 <= plaza.y1 ? hallFront.y + 1 : hallFront.y;
    if (tall) { while (y !== ty) { y += Math.sign(ty - y); pave(); } while (x !== hallFront.x) { x += Math.sign(hallFront.x - x); pave(); } } else { while (x !== hallFront.x) { x += Math.sign(hallFront.x - x); pave(); } while (y !== ty) { y += Math.sign(ty - y); pave(); } }
    for (const p of [hallFront, { x: hallFront.x + 1, y: hallFront.y }, { x: hallFront.x, y: ty }]) if (KR[I(p.x, p.y)] === OPEN) KR[I(p.x, p.y)] = PATH; }
  const req = cast.trainers.filter(t => !t.optional), opt = cast.trainers.filter(t => t.optional);
  gateCells.forEach((g, i) => m.npc(`trial-gate-${i}`, g.x, g.y, { gate: 'trail', need: req.map(t => t.id).join(','), guards: `${hallDoor[0].x},${hallDoor[0].y}` }));
  for (const d of [-1, 2]) { const p = xy(gu + d, wallLo - 1); if (free(p.x, p.y)) { m.set(p.x, p.y, 'statue', 'decor'); KR[I(p.x, p.y)] = FURN; show[I(p.x, p.y)] = 1; } }
  let onwardInside: XY | undefined, onwardBack: Dir | undefined; const onwardWarps = exitWarp.map(([u, w]) => xy(u, w));
  if (sp.onward && exitInside) {
    onwardInside = xy(exitInside[0], exitInside[1]); onwardBack = dirOf(-exitVec[0], -exitVec[1]); keep(onwardInside.x - 1, onwardInside.y - 1, 3, 3);
    exitCells.forEach(([u, w], i) => { const p = xy(u, w); show[I(p.x, p.y)] = 1; m.npc(`seal-gate-${i}`, p.x, p.y, { gate: 'seal', seal: sp.onward!.seal, guards: `${onwardWarps[0].x},${onwardWarps[0].y}` }); });
    const s = nearPath(plaza, onwardInside, 'the onward sign', 9); post('onward-sign', s, 'sign', { line: `This gate opens for a holder of the ${TRIALS[sp.onward.seal - 1].seal}. Beyond it: ${TRIALS[sp.onward.seal].place}.` });
  }
  let dock: XY | undefined;
  if (sp.start === 'dock') { dock = entry; person('captain', xy(su + 1, 1), { sprite: 'captain', dir: dirOf(-1, 0), script: `ferry-${trial.island}` }); }
  if (sp.endDock) {
    dock = xy(du, pHi + 2); person('captain', xy(du + 1, pHi + 3), { sprite: 'captain', dir: dirOf(-1, 0), script: `ferry-${trial.island}` });
    const base = xy(du, pHi); keep(base.x - 1, base.y - 1, 4, 3);
    post('ferry-sign', nearPath(plaza, base, 'the ferry sign', 9), 'sign', { script: 'sign-ferry' });
    person('dock-ranger', findSpot(plaza, 1, 1, (x, y) => Math.abs(dist(x, y, base) - 4)) ?? fail('no room for the dock ranger'), { sprite: 'ranger', dir: 'down', script: 'dock-ranger' });
  }
  // ---------------- 5. Ranger Camp by the dock, rest spot halfway, signs ----------------
  const b0 = bandRect(0);
  if (sp.start === 'dock') {
    const hs = findSpot(b0, 4, 4, (x, y) => dist(x + 2, y + 3, entry)) ?? fail('no room for the ranger cottage'); keep(hs.x - 1, hs.y, 6, 5, true); m.stamp('healhouse', hs.x, hs.y); keep(hs.x, hs.y - 1, 4, 1, true);
    for (let dy = 1; dy < 3; dy++) for (let dx = 0; dx < 4; dx++) KR[I(hs.x + dx, hs.y + dy)] = FURN;
    person('ranger', { x: hs.x + 1, y: hs.y + 3 }, { sprite: 'ranger', dir: 'down', script: `ranger-${sp.name}` });
    const ts = findSpot(b0, 5, 2, (x, y) => dist(x + 2, y + 1, entry)) ?? fail('no room for the Outfitter tents'); keep(ts.x - 1, ts.y - 1, 7, 4, true);
    m.stamp('shoppost', ts.x, ts.y - 1); KR[I(ts.x, ts.y)] = KR[I(ts.x + 2, ts.y)] = FURN;
    for (const [dx, t] of [[3, 'crate'], [4, 'barrel']] as const) { m.set(ts.x + dx, ts.y, t, 'decor'); KR[I(ts.x + dx, ts.y)] = FURN; }
    person('outfitter', { x: ts.x + 1, y: ts.y }, { sprite: 'outfitter', dir: 'down', script: `shop-${sp.name}` });
  }
  post('trail-sign', nearPath(b0, entry, 'the trail sign', 1), 'sign', { script: `sign-${sp.name}` });
  const rb = sp.restBand ?? Math.floor(N / 2), rbR = bandRect(rb), rbMid = xy(Math.floor(U / 2), lanes[rb]);
  const rest = findSpot(rbR, 3, 2, (x, y) => dist(x + 1, y + 1, rbMid)) ?? fail('no room for the rest tent'); keep(rest.x - 1, rest.y - 1, 5, 4, true);
  m.stamp('healpost', rest.x, rest.y - 1); KR[I(rest.x, rest.y)] = FURN; KR[I(rest.x + 2, rest.y)] = FURN;
  person('medic', { x: rest.x + 1, y: rest.y }, { sprite: 'assistant', dir: 'down', script: `medic-${sp.name}` });
  if (sp.extra === 'reza-gift' || sp.extra === 'reza-talk') person('reza', nearPath(rbR, rest, 'Reza', 2), { sprite: 'rival', dir: 'down', script: sp.extra === 'reza-talk' ? `reza-talk-${sp.name}` : 'reza-gift' });
  // direction signs with story hints: after the first crossing, at the rest spot and before the gate
  const compass = (p: XY) => COMPASS[(Math.round(Math.atan2(hallFront.y - p.y, hallFront.x - p.x) / (Math.PI / 4)) + 8) % 8];
  const signAt = (i: number, band: number, target: XY) => { const p = nearPath(bandRect(band), target, 'a trail sign', 1), left = N - band; post(`sign-${i}`, p, 'sign', { script: `hint-${sp.name}-${i}`, line: band === N - 1 ? `TRIAL GATE. The ${trial.place} Trial Hall stands just beyond, to the ${compass(p)}.` : `TRAIL SIGN. The Trial Hall lies to the ${compass(p)}, ${left} crossing${left > 1 ? 's' : ''} ahead.` }); };
  signAt(0, Math.min(1, N - 1), xy(passU[0], bandLo[Math.min(1, N - 1)] + 1)); signAt(1, rb, rest); signAt(2, N - 1, xy(gu, bandHi[N - 1] - 1));
  // ---------------- 6. trainers at the crossings (you cannot slip past), the rival, optional trainers and caches in pockets ----------------
  const usedPass = new Set<number>();
  const watch = (k: number) => { const s = side(k), pu = passU[k], tu = s > 0 ? pu + 2 : pu - 1, p = xy(tu, bandLo[k + 1]); if (KR[I(p.x, p.y)] !== OPEN || npcAt[I(p.x, p.y)]) fail(`no room for a trainer at crossing ${k}`); for (let d = 0; d <= 3; d++) { const q = xy(tu - s * d, bandLo[k + 1]); keep(q.x, q.y); } usedPass.add(k); return { p, dir: dirOf(-s, 0) }; };
  req.forEach((t, j) => { let k = Math.min(N - 2, Math.floor((j + 0.5) * (N - 1) / req.length)); while (usedPass.has(k) && k < N - 2) k++; if (usedPass.has(k)) fail('more trail trainers than crossings'); const { p, dir } = watch(k); person(t.id, p, { sprite: t.sprite, dir, trainer: t.id, script: `${t.id}-after`, sight: 3 }); });
  if (sp.extra?.startsWith('rival')) { const k = [...Array(N - 1).keys()].reverse().find(i => !usedPass.has(i)); if (k === undefined) fail('no crossing left for the rival'); const { p, dir } = watch(k!); person(sp.extra, p, { sprite: 'rival', dir, trainer: sp.extra, script: `${sp.extra}-after`, sight: 3 }); }
  if (sp.extra === 'reza-fire') { const p = nearPath(bandRect(N - 1), xy(gu, bandHi[N - 1] - 2), 'Reza', 2); person('reza', p, { sprite: 'rival', dir: 'down', script: 'reza-fire', hideIfFlag: 'rift-mended' }); const l = { x: p.x + 1, y: p.y }; if (KR[I(l.x, l.y)] === OPEN && !npcAt[I(l.x, l.y)]) { m.set(l.x, l.y, 'lamp', 'decor'); KR[I(l.x, l.y)] = FURN; } }
  const pr = pocketRects.map(p => ({ r: rect(p.u0, p.v0, p.u1, p.v1), door: xy(p.u0 === 2 ? p.u1 + 1 : p.u0 - 1, p.door) }));
  const anyBand = (i: number) => bandRect(Math.max(1, Math.min(N - 1, 1 + ((i * 2) % Math.max(1, N - 1)))));
  [0, 1, 2, 3].forEach(i => { const P = pr[i]; const p = (P && findSpot(P.r, 1, 1, (x, y) => -dist(x, y, P.door))) ?? nearPath(anyBand(i), xy(Math.floor(U / 2), bandLo[1]), 'a supply cache', 4); post(`cache-${i}`, p, 'chest', { script: `cache-${sp.name}-${i}` }); });
  // 1.7: the Alpha den, well off the path near the far end of the trail
  post('den', nearPath(bandRect(Math.max(1, N - 2)), xy(4, lanes[Math.max(1, N - 2)]), 'the alpha den', 5), 'den', { script: `den-${sp.name}` });
  // 1.6: two quest givers by the path and one lost pack well off it
  { const mid = Math.max(1, Math.min(N - 1, Math.floor(N / 2)));
    person('quest-show', nearPath(bandRect(mid), xy(U - 5, lanes[mid]), 'a quest giver', 2), { sprite: 'student', dir: 'down', script: `quest-${sp.name}-show` });
    person('quest-fetch', nearPath(bandRect(Math.min(1, N - 1)), xy(5, lanes[Math.min(1, N - 1)]), 'a quest giver', 2), { sprite: 'hiker', dir: 'down', script: `quest-${sp.name}-fetch` });
    post('quest-pack', nearPath(bandRect(N - 1), xy(U - 4, lanes[N - 1]), 'the lost pack', 4), 'pack', { script: `quest-${sp.name}-fetch-pack` }); }
  opt.forEach((t, j) => { const P = pr[j % Math.max(1, pr.length)]; const p = (P && findSpot(P.r, 1, 1, (x, y) => Math.abs(dist(x, y, P.door) - 3))) ?? nearPath(anyBand(j + 1), xy(Math.floor(U / 2), bandLo[2 % N]), t.id, 3);
    const d: Dir = P ? (Math.abs(P.door.x - p.x) > Math.abs(P.door.y - p.y) ? (P.door.x > p.x ? 'right' : 'left') : (P.door.y > p.y ? 'down' : 'up')) : 'down'; person(t.id, p, { sprite: t.sprite, dir: d, trainer: t.id, script: `${t.id}-after`, sight: 2 }); });
  // locals, spread along the trail
  cast.locals.forEach((l, i) => { const band = Math.max(sp.start === 'dock' && i === 0 ? 0 : 1, Math.min(N - 1, Math.round((i + 0.5) * N / cast.locals.length))); person(`local-${i}`, nearPath(bandRect(band), xy(Math.floor(U / 2), lanes[band]), l.name, 2), { sprite: l.sprite, dir: 'down', script: `local-${sp.name}-${i}` }); });

  // ---------------- 7. encounter habitats ----------------
  const paint = (r: Rect, kind: string, across: boolean) => { let n = 0; for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) if (free(x, y) || (across && inb(x, y) && KR[I(x, y)] === PATH && !resv[I(x, y)] && !zone[I(x, y)])) { zone[I(x, y)] = kind; n++; } return n; };
  // shallows hug every river bank
  for (let k = 0; k < N - 1; k++) if (sepKind[k] === 'water') for (const below of [true, false]) {
    const len = ri(6, 10), u0 = ri(3, U - 4 - len);
    for (let u = u0; u < u0 + len; u++) for (let d = 1; d <= 2; d++) { const w = below ? sepLo[k] + off[k][u] - d : sepLo[k] + off[k][u] + sepT[k] - 1 + d; const [x, y] = R(u, w); if (free(x, y)) zone[I(x, y)] = 'w'; }
  }
  for (let k = 0; k < N; k++) {
    const kind = k < N / 3 ? 'a' : k < (2 * N) / 3 ? 'b' : 'c';
    for (let j = 0; j < (k === 0 ? 1 : 2); j++) { const len = ri(5, 9), h = ri(3, 4), u0 = ri(2, U - 3 - len), v0 = ri(bandLo[k], bandHi[k] - h + 1); paint(rect(u0, v0, u0 + len - 1, v0 + h - 1), kind, (k + j) % 3 === 1); }
  }
  pr.forEach(P => { const r = { ...P.r }; if (r.x1 - r.x0 > r.y1 - r.y0) { if (P.door.x < r.x0) r.x0 += 2; else r.x1 -= 2; } paint(r, 'c', false); });
  const count = (kind: string) => zone.filter(z => z === kind).length;
  // islands with little open water get ponds ringed with shallows
  for (let tries = 0; count('w') < 16 && tries < 4; tries++) {
    const band = (1 + tries * 2) % N, s = findSpot(bandRect(band), 6, 4, () => rnd() * 20); if (!s) continue;
    for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 6; dx++) { const x = s.x + dx, y = s.y + dy; if (dx >= 1 && dx <= 4 && dy >= 1 && dy <= 2) KR[I(x, y)] = WATER; else zone[I(x, y)] = 'w'; }
  }
  for (const kind of ['a', 'b', 'c']) for (let tries = 0; count(kind) < 14 && tries < 6; tries++) { const k = kind === 'a' ? 0 : kind === 'b' ? Math.floor(N / 2) : N - 1, len = ri(5, 8), u0 = ri(2, U - 3 - len), v0 = ri(bandLo[k], bandHi[k] - 3); paint(rect(u0, v0, u0 + len - 1, v0 + 3), kind, false); }

  // ---------------- 8. clumps of trees and rocks: always islands of their own, so they can never wall anything off ----------------
  const isolated = (x0: number, y0: number, w: number, h: number) => { for (let y = y0 - 1; y <= y0 + h; y++) for (let x = x0 - 1; x <= x0 + w; x++) { if (!inb(x, y)) return false; const innerCell = x >= x0 && x < x0 + w && y >= y0 && y < y0 + h; if (innerCell ? !free(x, y) : !walk(x, y) || npcAt[I(x, y)]) return false; } return true; };
  /** A tree clump must not hang its crown over the trail: the walker should stay in view on the main path. */
  const crownClear = (x0: number, y0: number, w: number) => { for (let dy = 1; dy <= 2; dy++) for (let x = x0; x < x0 + w; x++) if (inb(x, y0 - dy) && (KR[I(x, y0 - dy)] === PATH || show[I(x, y0 - dy)])) return false; return true; };
  const clumpKind = T.trees.length ? TREES : ROCKS; let clumps = 0;
  for (let k = 0; k <= N; k++) {
    const r = k < N ? bandRect(k) : plaza, area = (r.x1 - r.x0 + 1) * (r.y1 - r.y0 + 1);
    for (let n = 0, tries = 0; n < area / (k < N ? 26 : 60) && tries < 400; tries++) {
      const w = clumpKind === TREES ? 2 * ri(1, 2) : ri(1, 3), h = ri(1, 2), x = ri(r.x0, r.x1 - w + 1), y = ri(r.y0, r.y1 - h + 1);
      if (!isolated(x, y, w, h)) continue; const kk = n % 4 === 3 || (clumpKind === TREES && !crownClear(x, y, w)) ? ROCKS : clumpKind;
      for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) KR[I(x + dx, y + dy)] = kk; n++; clumps++;
    }
  }
  // anything left that cannot be walked to becomes solid ground
  const reach = new Uint8Array(W * H); { const q = [I(entry.x, entry.y)]; reach[q[0]] = 1; while (q.length) { const c = q.pop()!, x = c % W, y = (c - x) / W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!walk(nx, ny) || reach[I(nx, ny)] || npcAt[I(nx, ny)]) continue; reach[I(nx, ny)] = 1; q.push(I(nx, ny)); } } }
  for (let i = 0; i < W * H; i++) if (!reach[i] && !npcAt[i] && KR[i] === OPEN) { KR[i] = SOLID; zone[i] = null; } else if (!reach[i] && zone[i]) zone[i] = null;
  for (const kind of ['a', 'b', 'c', 'w']) if (count(kind) < 10) fail(`habitat ${kind} has only ${count(kind)} tiles`);

  // ---------------- 9. dress the map ----------------
  const wetLike = (x: number, y: number) => { if (!inb(x, y)) return true; const k = KR[I(x, y)]; return k === WATER || k === SEA || k === BRIDGE || k === DOCK || ((k === SOLID) && T.fill === 'water'); };
  const kindAt = (x: number, y: number): Sep | null => { const k = KR[I(x, y)]; return k === SOLID ? T.fill : k === WALL ? T.wall : k === WATER || k === SEA ? 'water' : k === CLIFF ? 'cliff' : k === TREES ? 'trees' : k === ROCKS ? 'rocks' : null; };
  const cold = sp.theme === 'mammoth' || sp.theme === 'glacier';
  const trunk = new Uint8Array(W * H), wantTree = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = I(x, y), k = KR[i]; m.ground[i] = 0; m.set(x, y, T.soil[(x * 7 + y * 13 + x * y) % T.soil.length]);
    const z = zone[i]; if (z) { const tiles = z === 'a' ? T.dry : z === 'b' ? T.mid : z === 'c' ? T.deep : T.wet; m.set(x, y, tiles[((x * 7 + y * 13 + ((x * y) >> 1)) >>> 0) % tiles.length]); m.zone[i] = `${sp.name}-${z}`; continue; }
    if (k === PATH || k === GATE || k === EXITGATE) m.set(x, y, (x + y) % 2 ? 'path' : 'path2');
    if (k === GATE || k === EXITGATE) m.set(x, y, 'gate', 'decor');
    if (k === BRIDGE) m.set(x, y, tall ? 'bridge' : 'bridge2'); if (k === STAIRS) m.set(x, y, 'stairs'); if (k === DOCK) m.set(x, y, 'dock');
    const s = kindAt(x, y); if (!s) continue; m.coll[i] = 1;
    if (s === 'water') { let e = ''; if (!wetLike(x, y - 1)) e += 'n'; else if (!wetLike(x, y + 1)) e += 's'; if (!wetLike(x - 1, y)) e += 'w'; else if (!wetLike(x + 1, y)) e += 'e'; m.set(x, y, e ? 'water-' + e : 'water'); }
    else if (s === 'cliff') m.set(x, y, inb(x, y + 1) && kindAt(x, y + 1) === 'cliff' ? 'cliff2' : 'cliff');
    else if (s === 'trees' && T.trees.length) wantTree[i] = 1;
    else if (!m.decor[i]) m.set(x, y, T.rocks[(x + y * 3) % T.rocks.length], 'decor');
  }
  // forests: trunks in pairs, canopies overlapping upward; a tree is not planted where its crown would hide a person, sign or door
  // Planted from the bottom row up, and never where a crown would land on another tree's crown: two crowns cannot share a
  // map cell, so an overlap would cut one of them off square. The front edge of a forest therefore always gets whole trees.
  const crownFree = (x: number, y: number) => { for (let dy = 1; dy <= 2; dy++) for (let dx = 0; dx < 2; dx++) if (inb(x + dx, y - dy) && m.above[I(x + dx, y - dy)]) return false; return true; };
  // 0.7.1: two passes. The first plants a staggered grid (every second pair sits one row lower), the second fills whatever room is left, so forests are packed.
  for (const pass of [0, 1]) for (let y = H - 1; y >= 2; y--) for (let x = 0; x < W - 1; x++) {
    if (pass === 0 && (y + ((x >> 1) & 1)) % 2) continue;
    if (!wantTree[I(x, y)] || !wantTree[I(x + 1, y)] || trunk[I(x, y)] || trunk[I(x + 1, y)] || !crownFree(x, y)) continue;
    let hides = false; for (let dy = 1; dy <= 2; dy++) for (let dx = 0; dx < 2; dx++) if (inb(x + dx, y - dy) && show[I(x + dx, y - dy)]) hides = true; if (hides) continue;
    m.stamp(T.trees[(x * 3 + y * 5 + ((x * y) >> 1)) % T.trees.length], x, y - 2); trunk[I(x, y)] = trunk[I(x + 1, y)] = 1; x++;
  }
  // undergrowth: every forest cell without a trunk gets a bush, a young palm or a sapling, and green islands get a dark fern floor, so no bare ground shows between the crowns
  const under = cold ? ['bush3', 'sapling', 'bush3'] : T.trees.includes('palm') ? ['bush', 'bush2', 'sapling', 'bush', 'bush2'] : ['bush', 'sapling', 'bush', 'bush2'];
  for (let i = 0; i < W * H; i++) if (wantTree[i]) { m.coll[i] = 1; const x = i % W, y = Math.floor(i / W); m.set(x, y, cold ? ((x + y) % 2 ? 'frost1' : 'frost2') : (x + y) % 2 ? 'thick1' : 'thick2'); if (!trunk[i]) m.set(x, y, under[((x * 7 + y * 13 + ((x * y) >> 1)) >>> 0) % under.length], 'decor'); }
  // a few lone rocks on open ground
  for (let n = 0, tries = 0; n < (W * H) / 90 && tries < 600; tries++) { const x = ri(2, W - 3), y = ri(2, H - 3); if (!isolated(x, y, 1, 1)) continue; KR[I(x, y)] = ROCKS; m.set(x, y, T.rocks[n % T.rocks.length], 'decor'); n++; }
  // ---- 0.7.0 pirate islands: a moored ship by the ferry dock, a wreck or two, lone palms, and sea-dog clutter ----
  if (dock) { let best: XY | null = null, bd = 1e9; for (let y = 0; y <= H - 4; y++) for (let x = 0; x <= W - 4; x++) { let ok = true; for (let dy = 0; dy < 4 && ok; dy++) for (let dx = 0; dx < 4; dx++) { const i = I(x + dx, y + dy); if (KR[i] !== SEA || m.decor[i] || m.above[i] || npcAt[i]) { ok = false; break; } } if (!ok) continue; const d = dist(x + 1.5, y + 2.5, dock); if (d > 3.2 && d < bd) { bd = d; best = { x, y }; } }
    if (best) m.stamp('ship', best.x, best.y); }
  for (let n = 0, tries = 0; n < 2 && tries < 900; tries++) { const x = ri(3, W - 6), y = ri(3, H - 5); if (!isolated(x, y, 3, 2)) continue; let clear = true; for (let dy = -1; dy < 2 && clear; dy++) for (let dx = 0; dx < 3; dx++) if (show[I(x + dx, y + dy)] || m.above[I(x + dx, y + dy)]) clear = false; if (!clear) continue; for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 3; dx++) KR[I(x + dx, y + dy)] = ROCKS; m.stamp('wreck', x, y); n++; }
  if (!cold && T.trees.includes('palm')) for (let n = 0, tries = 0; n < (W * H) / 150 && tries < 1500; tries++) { const x = ri(2, W - 4), y = ri(4, H - 3); if (!isolated(x, y, 2, 1) || !crownFree(x, y)) continue; let hides = false; for (let dy = 1; dy <= 2; dy++) for (let dx = 0; dx < 2; dx++) if (show[I(x + dx, y - dy)]) hides = true; if (hides) continue; KR[I(x, y)] = KR[I(x + 1, y)] = ROCKS; m.stamp('palm', x, y - 2); n++; }
  const clutter = ['barrel', 'bones', 'cannon', 'anchor', 'skull', 'jolly', 'crate', 'bones'];
  for (let n = 0, tries = 0; n < (W * H) / 260 && tries < 900; tries++) { const x = ri(2, W - 3), y = ri(2, H - 3); if (!isolated(x, y, 1, 1)) continue; let near = false; for (let dy = -3; dy <= 3 && !near; dy++) for (let dx = -3; dx <= 3; dx++) if (inb(x + dx, y + dy) && (KR[I(x + dx, y + dy)] === PATH || KR[I(x + dx, y + dy)] === DOCK)) { near = true; break; } if (!near) continue; KR[I(x, y)] = ROCKS; m.set(x, y, clutter[n % clutter.length], 'decor'); n++; }
  // beach litter that can be walked over: shells and starfish on bare sand
  // 0.8.0: scarlet flowers on open ground of every warm island
  // 1.6.3: the scattered scarlet flowers are gone. The player read every small thing on the ground as a pick-up, so only searchable objects lie loose now.
  if (T.soil[0].startsWith('sand')) for (let n = 0, tries = 0; n < (W * H) / 70 && tries < 2000; tries++) { const x = ri(2, W - 3), y = ri(2, H - 3), i = I(x, y); if (KR[i] !== OPEN || zone[i] || m.decor[i] || npcAt[i]) continue; m.set(x, y, n % 3 ? 'shells' : 'starfish', 'decor'); n++; }
  for (const p of startWarps) keep(p.x, p.y);
  m.props.spawnX = entry.x; m.props.spawnY = entry.y; if (dock) { m.props.dockX = dock.x; m.props.dockY = dock.y; }
  return { m, spec: sp, entry, entryDir: fwd, startWarps, hallDoor, hallFront, onwardWarps, onwardInside, onwardBack, dock, stats: { W, H, clumps, a: count('a'), b: count('b'), c: count('c'), w: count('w') } };
}
