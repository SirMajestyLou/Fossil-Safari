// Content validator: JSON Schema (Ajv) plus cross-reference checks. Run by `npm run validate` before every build.
import Ajv from 'ajv';
import fs from 'fs';
import path from 'path';
import { ISLANDS } from '../world/islands';
import { TRIALS, wardenId, ALL_MAPS } from '../world/story';

export interface Problem { file: string; message: string }
export function validateContent(dir: string): Problem[] {
  const ajv = new Ajv({ allErrors: true, strict: false });
  const problems: Problem[] = [];
  const read = (f: string) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const data: Record<string, any> = {};
  for (const name of ['creatures', 'moves', 'types', 'traits', 'items', 'encounters', 'trainers', 'dialogue', 'rules', 'sources']) {
    data[name] = read(name + '.json');
    const schemaFile = path.join(dir, 'schemas', name + '.schema.json');
    if (!fs.existsSync(schemaFile)) { problems.push({ file: name, message: 'missing schema' }); continue; }
    const validate = ajv.compile(JSON.parse(fs.readFileSync(schemaFile, 'utf8')));
    if (!validate(data[name])) for (const e of validate.errors ?? []) problems.push({ file: name + '.json', message: `${e.instancePath || '/'} ${e.message}` });
  }
  if (problems.length) return problems;
  const types: string[] = data.types.types; const moves = new Set(data.moves.moves.map((m: any) => m.id));
  const traits = new Set(data.traits.traits.map((t: any) => t.id)); const sources = new Set(data.sources.sources.map((s: any) => s.id));
  const species = new Set(data.creatures.creatures.map((c: any) => c.id));
  const p = (file: string, message: string) => problems.push({ file, message });
  if (data.types.matrix.length !== types.length || data.types.matrix.some((r: number[]) => r.length !== types.length)) p('types.json', 'matrix must be square and match the type list');
  for (const t of types) { if (!data.types.colors[t]) p('types.json', `no colour for ${t}`); if (!data.types.abbr[t]) p('types.json', `no abbreviation for ${t}`); }
  const nums = new Set<number>(), ids = new Set<string>(), hooks = new Map<string, string>(), traitUse = new Map<string, string>();
  const spans: Record<string, [number, number]> = Object.fromEntries(ISLANDS.map(i => [i.id, i.span]));
  const sigs = new Map<string, string[]>(); for (const m of data.moves.moves) if (m.signature) sigs.set(m.signature, [...(sigs.get(m.signature) ?? []), m.id]);
  const moveById: Record<string, any> = Object.fromEntries(data.moves.moves.map((m: any) => [m.id, m]));
  for (const c of data.creatures.creatures) {
    const f = `creatures.json:${c.id}`;
    if (ids.has(c.id)) p(f, 'duplicate creature id'); ids.add(c.id);
    if (nums.has(c.number)) p(f, `duplicate journal number ${c.number}`); nums.add(c.number);
    if (!c.commonName?.trim()) p(f, 'missing everyday name (commonName)');
    const span = spans[c.island];
    if (!span) p(f, `unknown island ${c.island}`);
    else if (c.period !== 'Today' && (c.maRange[0] > span[0] || c.maRange[1] < span[1])) p(f, `lived ${c.maRange[0]}-${c.maRange[1]} Ma, outside its island's span ${span[0]}-${span[1]} Ma`);
    if (traitUse.has(c.trait)) p(f, `shares the ability ${c.trait} with ${traitUse.get(c.trait)}`); traitUse.set(c.trait, c.id);
    const hook = JSON.stringify(data.traits.traits.find((t: any) => t.id === c.trait)?.hook);
    if (hook && hooks.has(hook)) p(f, `has the same ability effect as ${hooks.get(hook)}`); if (hook) hooks.set(hook, c.id);
    if (!c.learnset.some((l: any) => l.level === 1 && moveById[l.move]?.power > 0)) p(f, 'needs a damaging move at level 1');
    if (!(sigs.get(c.id) ?? []).some(m => c.learnset.some((l: any) => l.move === m))) p(f, 'needs a signature move in its learnset');
    for (const t of c.types) if (!types.includes(t)) p(f, `unknown type ${t}`);
    if (!traits.has(c.trait)) p(f, `unknown trait ${c.trait}`);
    if (!c.period) p(f, 'missing period');
    for (const s of c.sourceIds) if (!sources.has(s)) p(f, `unknown source ${s}`);
    if (!c.learnset.some((l: any) => l.level === 1)) p(f, 'learnset needs at least one level-1 move');
    for (const l of c.learnset) if (!moves.has(l.move)) p(f, `learnset move ${l.move} does not exist`);
    for (let i = 1; i < c.stages.length; i++) if (c.stages[i].minLevel <= c.stages[i - 1].minLevel) p(f, 'growth stage levels must increase');
    if (c.stages[0].minLevel !== 1) p(f, 'first growth stage must start at level 1');
    if (c.period !== 'Today' && (!/\b(about|unknown|maybe)\b/.test(c.length) || !/\b(about|unknown|maybe)\b/.test(c.mass))) p(f, 'length and mass are estimates and must say "about" (or "unknown")');
    if (c.maRange[0] < c.maRange[1]) p(f, 'maRange must be [older, younger]');
  }
  if (nums.size && (Math.min(...nums) !== 1 || Math.max(...nums) !== nums.size)) p('creatures.json', 'journal numbers must run from 1 with no gaps');
  for (const m of data.moves.moves) {
    const f = `moves.json:${m.id}`;
    if (m.signature && !species.has(m.signature)) p(f, `signature of unknown creature ${m.signature}`);
    if (!types.includes(m.type)) p(f, `unknown type ${m.type}`);
    if (!m.evidence) p(f, 'missing evidence tag');
    if (m.evidence === 'Contested hypothesis' && !/Contested|hypothesis/i.test(m.note)) p(f, 'contested moves must say so in their note');
    if (m.category !== 'Display' && m.power <= 0) p(f, 'damaging move needs power');
    for (const s of m.sourceIds) if (!sources.has(s)) p(f, `unknown source ${s}`);
  }
  for (const [z, zone] of Object.entries<any>(data.encounters.zones)) for (const e of zone.entries) { if (!species.has(e.species)) p(`encounters.json:${z}`, `unknown species ${e.species}`); if (e.minLevel > e.maxLevel) p(`encounters.json:${z}`, 'minLevel > maxLevel'); }
  for (const t of data.trainers.trainers) { for (const k of ['intro', 'defeat', 'victory']) if (!data.dialogue.scripts[t[k]]) p(`trainers.json:${t.id}`, `missing script ${t[k]}`); if (Array.isArray(t.party)) for (const e of t.party) if (e.species !== '$rival' && !species.has(e.species)) p(`trainers.json:${t.id}`, `unknown species ${e.species}`);
    if (t.rewardItem && !data.items.items.some((i: any) => i.id === t.rewardItem)) p(`trainers.json:${t.id}`, `unknown reward item ${t.rewardItem}`); }
  // the story spine: 12 Wardens with rising teams, four habitats per trail, and every creature catchable on its own trail
  const str = (c: any) => Object.values<number>(c.baseStats).reduce((a, b) => a + b, 0) + (255 - c.catchRate) * 0.5;
  for (const t of TRIALS) {
    const w = data.trainers.trainers.find((x: any) => x.id === wardenId(t.n)), f = `trial ${t.n}`;
    if (!w) { p('trainers.json', `${f}: no Warden ${wardenId(t.n)}`); continue; }
    if (w.seal !== t.n) p('trainers.json', `${f}: Warden must award Seal ${t.n}`);
    if (!Array.isArray(w.party) || w.party.length < Math.min(3, t.team) || w.party.length > 6) p('trainers.json', `${f}: Warden team size ${w.party?.length}`);
    else { { const ace = Math.max(...w.party.map((e: any) => e.level)); if (ace > t.level + 3 || ace < t.level - 8) p('trainers.json', `${f}: Warden ace is level ${ace}; it must stay near the trial level ${t.level} (balance allows 8 below to 3 above)`); } for (const e of w.party) if (data.creatures.creatures.find((c: any) => c.id === e.species)?.island !== t.island) p('trainers.json', `${f}: Warden uses ${e.species}, which is not from ${t.island}`); }
    for (const k of ['intro', 'lose', 'win', 'after']) if (!data.dialogue.scripts[`${wardenId(t.n)}-${k}`]) p('dialogue.json', `${f}: missing Warden script ${k}`);
    if (!data.dialogue.scripts[`seal-${t.n}`]) p('dialogue.json', `${f}: missing seal-${t.n}`);
    const zones = ['a', 'b', 'c', 'w'].map(k => data.encounters.zones[`${t.trail}-${k}`]);
    if (zones.some(z => !z)) { p('encounters.json', `${f}: ${t.trail} needs zones a, b, c and w`); continue; }
    const here = new Set(zones.flatMap((z: any) => z.entries.map((e: any) => e.species)));
    for (const id of here) if (!data.creatures.creatures.find((c: any) => c.id === id)?.legendary && data.creatures.creatures.find((c: any) => c.id === id)?.island !== t.island) p('encounters.json', `${f}: ${id} does not belong on ${t.island}`);
    for (const z of zones) for (const e of z.entries) if (e.maxLevel >= t.level) p('encounters.json', `${f}: wild ${e.species} Lv ${e.maxLevel} is not below the Warden (Lv ${t.level})`);
    // which creatures must live here: this island's, split by tier where it has two trials (by strength if the roster gives no tiers)
    const all = data.creatures.creatures.filter((c: any) => c.island === t.island).sort((a: any, b: any) => str(a) - str(b) || a.id.localeCompare(b.id));
    const two = TRIALS.filter(x => x.island === t.island).length > 1, tiered = all.some((c: any) => c.tier === 2), half = Math.ceil(all.length / 2);
    const want = !two ? all : tiered ? all.filter((c: any) => (c.tier ?? 1) === t.tier) : t.tier === 1 ? all.slice(0, half) : all.slice(half);
    for (const c of want) if (!here.has(c.id)) p('encounters.json', `${f}: ${c.id} cannot be caught anywhere on ${t.trail}`);
  }
  for (const it of data.items.items) if (it.kind === 'revive' && !it.revive) p('items.json', `${it.id}: revive item needs a revive fraction`);
  if (!data.items.items.some((i: any) => i.kind === 'revive')) p('items.json', 'no revive item');
  for (const [k, steps] of Object.entries<any[]>(data.dialogue.scripts)) for (const s of steps) { if (s.battle && !data.trainers.trainers.some((t: any) => t.id === s.battle)) p(`dialogue.json:${k}`, `unknown trainer ${s.battle}`); if (s.give && !data.items.items.some((i: any) => i.id === s.give)) p(`dialogue.json:${k}`, `unknown item ${s.give}`); for (const it of s.shop ?? []) if (!data.items.items.some((i: any) => i.id === it)) p(`dialogue.json:${k}`, `unknown item ${it}`); }
  for (const c of Object.values<any>(data.rules.climate)) for (const t of [...c.boost, ...c.weaken]) if (!types.includes(t)) p('rules.json', `climate uses unknown type ${t}`);
  return problems;
}
/** Maps: every warp target, script and encounter zone they reference must exist. */
export function validateMaps(mapDir: string, contentDir: string): Problem[] {
  const problems: Problem[] = [];
  const scripts = JSON.parse(fs.readFileSync(path.join(contentDir, 'dialogue.json'), 'utf8')).scripts;
  const zones = JSON.parse(fs.readFileSync(path.join(contentDir, 'encounters.json'), 'utf8')).zones;
  const trainers = JSON.parse(fs.readFileSync(path.join(contentDir, 'trainers.json'), 'utf8')).trainers.map((t: any) => t.id);
  const files = fs.readdirSync(mapDir).filter(f => f.endsWith('.tmj')); const names = files.map(f => f.replace('.tmj', ''));
  const placed = new Set<string>(), usedZones = new Set<string>(), walk: Record<string, (x: number, y: number) => boolean> = {}, all: Record<string, any> = {};
  for (const i of ISLANDS) if (!names.includes(i.dock.map)) problems.push({ file: 'islands.ts', message: `${i.id} docks at unknown map ${i.dock.map}` });
  for (const f of files) {
    const m = JSON.parse(fs.readFileSync(path.join(mapDir, f), 'utf8'));
    for (const need of ['ground', 'decor', 'collision', 'encounters', 'warps', 'npcs', 'triggers']) if (!m.layers.some((l: any) => l.name === need)) problems.push({ file: f, message: `missing layer ${need}` });
    const prop = (o: any, k: string) => o.properties?.find((p: any) => p.name === k)?.value;
    for (const L of m.layers) if (L.type === 'objectgroup') for (const o of L.objects) {
      if (L.name === 'warps' && !names.includes(prop(o, 'map'))) problems.push({ file: f, message: `warp to unknown map ${prop(o, 'map')}` });
      if ((L.name === 'npcs' || L.name === 'triggers') && prop(o, 'script') && !scripts[prop(o, 'script')]) problems.push({ file: f, message: `unknown script ${prop(o, 'script')}` });
      if (L.name === 'npcs' && !prop(o, 'script') && !prop(o, 'line') && !prop(o, 'gate')) problems.push({ file: f, message: `${o.name} has nothing to say (every NPC must be talkable)` });
      if (L.name === 'npcs' && prop(o, 'trainer') && !trainers.includes(prop(o, 'trainer'))) problems.push({ file: f, message: `unknown trainer ${prop(o, 'trainer')}` });
      if (L.name === 'encounters' && !zones[prop(o, 'zone')]) problems.push({ file: f, message: `unknown encounter zone ${prop(o, 'zone')}` });
    }
    const onEnter = m.properties?.find((p: any) => p.name === 'onEnter')?.value; if (onEnter && !scripts[onEnter]) problems.push({ file: f, message: `unknown onEnter script ${onEnter}` });
    // nothing may stand on a solid tile, and no two people may share a tile
    const coll = m.layers.find((l: any) => l.name === 'collision')?.data ?? []; const seen = new Map<string, string>();
    for (const o of m.layers.find((l: any) => l.name === 'npcs')?.objects ?? []) { const tx = o.x / 16, ty = o.y / 16, k = `${tx},${ty}`;
      if (prop(o, 'sprite') && coll[ty * m.width + tx]) problems.push({ file: f, message: `${o.name} stands on a solid tile at ${k}` });
      const key = k + ' s:' + (prop(o, 'showIfFlag') ?? '') + ' h:' + (prop(o, 'hideIfFlag') ?? ''); if (seen.has(key)) problems.push({ file: f, message: `${o.name} and ${seen.get(key)} share ${k}` }); seen.set(key, o.name); }
    for (const L of m.layers) if (L.name === 'npcs') for (const o of L.objects) placed.add(prop(o, 'trainer'));
    for (const L of m.layers) if (L.name === 'encounters') for (const o of L.objects) usedZones.add(prop(o, 'zone'));
    walk[f.replace('.tmj', '')] = (x: number, y: number) => !coll[y * m.width + x] && !(m.layers.find((l: any) => l.name === 'npcs')?.objects ?? []).some((o: any) => o.x / 16 === x && o.y / 16 === y);
    for (const msg of checkMapFlow(m)) problems.push({ file: f, message: msg });
    all[f.replace('.tmj', '')] = m;
  }
  for (const n of ALL_MAPS) if (!names.includes(n)) problems.push({ file: 'maps', message: `map ${n} was not built` });
  // warps must land on open ground, and every Trial Hall must hold its Warden behind its trail's gate
  for (const [n, m] of Object.entries<any>(all)) for (const o of m.layers.find((l: any) => l.name === 'warps')?.objects ?? []) { const pr = (k: string) => o.properties?.find((p: any) => p.name === k)?.value; const to = pr('map'); if (walk[to] && !walk[to](pr('tx'), pr('ty'))) problems.push({ file: n + '.tmj', message: `warp to ${to} lands on a blocked tile ${pr('tx')},${pr('ty')}` }); }
  for (const t of TRIALS) {
    const hall = all[t.hall], trail = all[t.trail]; if (!hall || !trail) continue; const objs = (m: any, l: string) => m.layers.find((x: any) => x.name === l)?.objects ?? [], pr = (o: any, k: string) => o.properties?.find((p: any) => p.name === k)?.value;
    if (!objs(hall, 'npcs').some((o: any) => pr(o, 'trainer') === wardenId(t.n))) problems.push({ file: t.hall + '.tmj', message: `Warden ${wardenId(t.n)} is not in the hall` });
    if (!objs(trail, 'warps').some((o: any) => pr(o, 'map') === t.hall)) problems.push({ file: t.trail + '.tmj', message: `no door to ${t.hall}` });
    const gates = objs(trail, 'npcs').filter((o: any) => pr(o, 'gate') === 'trail'); if (!gates.length) problems.push({ file: t.trail + '.tmj', message: 'no Trial Gate' });
    for (const g of gates) for (const id of String(pr(g, 'need') ?? '').split(',')) if (!objs(trail, 'npcs').some((o: any) => pr(o, 'trainer') === id)) problems.push({ file: t.trail + '.tmj', message: `gate needs trainer ${id}, who is not on this trail` });
    for (const k of ['a', 'b', 'c', 'w']) if (objs(trail, 'encounters').filter((o: any) => pr(o, 'zone') === `${t.trail}-${k}`).reduce((a: number, o: any) => a + (o.width / 16) * (o.height / 16), 0) < 10) problems.push({ file: t.trail + '.tmj', message: `habitat ${k} is smaller than 10 tiles` });
  }
  for (const [map, x, y] of [['marrow-creek', 14, 12], ['ranger-camp', 5, 7], ['field-station', 5, 7], ['field-station', 5, 6]] as const) if (walk[map] && !walk[map](x, y)) problems.push({ file: map + '.tmj', message: `save landing spot ${x},${y} is blocked` });
  for (const t of trainers) if (!placed.has(t) && t !== 'rival-1') problems.push({ file: 'trainers.json', message: `trainer ${t} is not on any map` });
  for (const z of Object.keys(zones)) if (!usedZones.has(z)) problems.push({ file: 'encounters.json', message: `zone ${z} is not on any map` });
  for (const i of ISLANDS) { const m = all[i.dock.map]; if (!m) continue; const dx = m.properties?.find((p: any) => p.name === 'dockX')?.value, dy = m.properties?.find((p: any) => p.name === 'dockY')?.value; if (dx === undefined || dy === undefined) problems.push({ file: i.dock.map + '.tmj', message: 'no ferry dock (dockX/dockY)' }); else if (!walk[i.dock.map](dx, dy)) problems.push({ file: i.dock.map + '.tmj', message: `ferry dock ${dx},${dy} is blocked` }); }
  return problems;
}

/** Walk the map by flood fill. With every gate open, each warp, person, sign, habitat and the dock must be reachable from the
 *  map's spawn point; with a gate shut, what it guards (the Trial Hall door, the way onward) must NOT be. Nothing may stand on a wall. */
export function checkMapFlow(m: any): string[] {
  const out: string[] = [], W: number = m.width, H: number = m.height;
  const mp = (k: string) => m.properties?.find((p: any) => p.name === k)?.value, pr = (o: any, k: string) => o.properties?.find((p: any) => p.name === k)?.value;
  const objs = (l: string): any[] => m.layers.find((x: any) => x.name === l)?.objects ?? [];
  const coll: number[] = m.layers.find((l: any) => l.name === 'collision')?.data ?? [], ground: number[] = m.layers.find((l: any) => l.name === 'ground')?.data ?? [];
  const sx = mp('spawnX'), sy = mp('spawnY'); if (sx === undefined || sy === undefined) return ['no spawn point (spawnX/spawnY)'];
  const tc = m.tilesets?.[0]?.tilecount ?? Infinity; for (const L of m.layers) if (L.data && L.data.some((v: any) => typeof v !== 'number' || v < 0 || v > tc)) out.push(`layer ${L.name} uses a tile that is not in the tileset`);
  const npcs = objs('npcs').map(o => ({ o, x: o.x / 16, y: o.y / 16, gate: pr(o, 'gate') as string | undefined }));
  const gates = npcs.filter(n => n.gate), people = npcs.filter(n => !n.gate);
  const body = new Set(people.map(n => n.y * W + n.x));
  const flood = (shut: typeof gates) => {
    const closed = new Set(shut.map(g => g.y * W + g.x)), open = new Set(gates.filter(g => !shut.includes(g)).map(g => g.y * W + g.x));
    const seen = new Uint8Array(W * H), q = [sy * W + sx]; seen[q[0]] = 1;
    while (q.length) { const c = q.pop()!, x = c % W, y = (c - x) / W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = ny * W + nx; if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen[k] || body.has(k) || closed.has(k) || (coll[k] && !open.has(k))) continue; seen[k] = 1; q.push(k); } }
    return (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && !!seen[y * W + x];
  };
  if (coll[sy * W + sx] || body.has(sy * W + sx)) out.push(`spawn point ${sx},${sy} is blocked`);
  const ok = flood([]);
  for (const w of objs('warps')) for (let i = 0; i < w.width / 16; i++) { const x = w.x / 16 + i, y = w.y / 16; if (!ok(x, y)) out.push(`warp at ${x},${y} cannot be reached`); }
  for (const n of people) {
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => ok(n.x + dx, n.y + dy) || (coll[(n.y + dy) * W + n.x + dx] && ok(n.x + dx * 2, n.y + dy * 2) && m.tilesets && ground[(n.y + dy) * W + n.x + dx] - 1 === 34 /* across a counter */));
    if (!near) out.push(`${n.o.name} at ${n.x},${n.y} cannot be reached`);
    if (pr(n.o, 'sprite') && coll[n.y * W + n.x]) out.push(`${n.o.name} stands on a solid tile at ${n.x},${n.y}`);
    if (pr(n.o, 'trainer') && (pr(n.o, 'sight') ?? 3) > 0) { const [dx, dy] = ({ up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as Record<string, number[]>)[pr(n.o, 'dir') ?? 'down']; if (!ok(n.x + dx, n.y + dy)) out.push(`trainer ${n.o.name} faces a wall`); }
  }
  for (const z of objs('encounters')) { let any = false; for (let i = 0; i < z.width / 16; i++) if (ok(z.x / 16 + i, z.y / 16)) any = true; if (!any) out.push(`habitat strip at ${z.x / 16},${z.y / 16} cannot be reached`); }
  const dx = mp('dockX'), dy = mp('dockY'); if (dx !== undefined && !ok(dx, dy)) out.push(`ferry dock ${dx},${dy} cannot be reached`);
  // gates really block: shut each kind of gate in turn and try to reach what it guards
  for (const kind of new Set(gates.map(g => g.gate))) {
    const set = gates.filter(g => g.gate === kind), shut = flood(set);
    for (const g of set) { const [gx, gy] = String(pr(g.o, 'guards') ?? '').split(',').map(Number); if (Number.isNaN(gx) || Number.isNaN(gy)) { out.push(`gate ${g.o.name} guards nothing`); continue; } if (!ok(gx, gy)) out.push(`gate ${g.o.name}: ${gx},${gy} cannot be reached even when open`); if (shut(gx, gy)) out.push(`gate ${g.o.name} does not block the way to ${gx},${gy}`); if (!ok(g.x, g.y)) out.push(`gate ${g.o.name} cannot be reached`); }
  }
  return out;
}
