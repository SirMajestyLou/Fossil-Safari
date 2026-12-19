// Small DSL for building Tiled-compatible maps: ground/decor/above tile layers, collision, encounter zones, warps, NPCs, triggers.
import { TILE, COLLIDE, STAMPS, STAMP_LIFT, stampTile, TILE_COUNT, COLS } from './art/tiles';

type Prop = { name: string; type: 'string' | 'int' | 'bool'; value: string | number | boolean };
export const P = (o: Record<string, string | number | boolean | undefined>): Prop[] => Object.entries(o).filter(([, v]) => v !== undefined).map(([name, value]) => ({ name, type: typeof value === 'number' ? 'int' : typeof value === 'boolean' ? 'bool' : 'string', value: value as string }));

export class MapB {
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
    const s = STAMPS[name]; y0 -= STAMP_LIFT[name] ?? 0;
    for (let dy = 0; dy < s.h; dy++) for (let dx = 0; dx < s.w; dx++) { const x = x0 + dx, y = y0 + dy; if (!this.in(x, y)) continue; const m = s.mask[dy][dx], t = stampTile(name, dx, dy);
      if (m === 'A') { if (this.above[this.i(x, y)]) throw new Error(`${name} at ${x0},${y0} would cut off another crown or roof at ${x},${y}`); this.above[this.i(x, y)] = t; } else { this.decor[this.i(x, y)] = t; if (m === '#') this.coll[this.i(x, y)] = 1; } }
  }
  trees(x0: number, y0: number, x1: number, y1: number) { for (let y = y0; y <= y1 - 2; y += 2) for (let x = x0; x <= x1 - 1; x += 2) this.stamp('araucaria', x, y); }
  obj(layer: string, name: string, x: number, y: number, props: Record<string, any>, w = 1, h = 1, type = '') { this.objs[layer].push({ id: this.nid++, name, type, x: x * 16, y: y * 16, width: w * 16, height: h * 16, rotation: 0, visible: true, properties: P(props) }); }
  warp(x: number, y: number, map: string, tx: number, ty: number, dir = 'down', w = 1) { this.obj('warps', 'to-' + map, x, y, { map, tx, ty, dir }, w, 1); }
  npc(name: string, x: number, y: number, props: Record<string, any>) { this.obj('npcs', name, x, y, props, 1, 1, props.gate ? 'gate' : props.trainer ? 'trainer' : props.sprite ? 'npc' : 'sign'); }
  trigger(name: string, x: number, y: number, w: number, h: number, props: Record<string, any>) { this.obj('triggers', name, x, y, props, w, h); }
  toTmj() {
    // 0.9.0: nobody may stand hidden under a tree crown or a roof
    for (const o of this.objs.npcs) { if (o.type === 'sign') continue; const x = o.x / 16, y = o.y / 16; if (this.above[this.i(x, y)]) throw new Error(`npc ${o.name} at ${x},${y} is hidden under a crown or roof`); }
    const nameOf: Record<number, string> = {}; for (const n of Object.keys(TILE)) nameOf[TILE[n]] ??= n;
    for (let k = 0; k < this.w * this.h; k++) { for (const L of [this.ground, this.decor]) if (L[k] && COLLIDE.has(nameOf[L[k]])) this.coll[k] = 1; }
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

