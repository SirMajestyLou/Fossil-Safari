import { describe, it, expect } from 'vitest';
import fs from 'fs'; import os from 'os'; import path from 'path';
import { C } from '../src/core/content';
import { computeDamage } from '../src/core/damage';
import { effectiveness } from '../src/core/typeChart';
import { catchChance, rollCatch } from '../src/core/catch';
import { migrate, readSlot, writeSlot, memoryStorage, exportSave, importSave, SAVE_VERSION, type SaveData } from '../src/core/save';
import { validateContent, validateMaps } from '../src/core/validate';
import { createCreature, gainXp, stageOf, maxHp } from '../src/core/creature';
import { Battle } from '../src/core/battle';
import { makeRng } from '../src/core/rng';

const D = C.rules.damage;
describe('damage formula', () => {
  it('matches the brief formula by hand', () => {
    // Lv10, Power 60, Atk 30, Def 20: floor(((2*10/5+2)*60*30/20)/50+2) = floor(540/50+2) = 12
    expect(computeDamage(D, { level: 10, power: 60, atk: 30, def: 20, stab: false, typeMul: 1, random: 1, crit: false })).toBe(12);
    expect(computeDamage(D, { level: 10, power: 60, atk: 30, def: 20, stab: true, typeMul: 2, random: 1, crit: false })).toBe(36);
    expect(computeDamage(D, { level: 10, power: 60, atk: 30, def: 20, stab: false, typeMul: 1, random: 0.85, crit: true })).toBe(15);
  });
  it('never does less than 1, and 0 when immune or no power', () => {
    expect(computeDamage(D, { level: 1, power: 10, atk: 1, def: 200, stab: false, typeMul: 0.5, random: 0.85, crit: false })).toBe(1);
    expect(computeDamage(D, { level: 50, power: 0, atk: 99, def: 1, stab: true, typeMul: 2, random: 1, crit: true })).toBe(0);
    expect(computeDamage(D, { level: 50, power: 90, atk: 99, def: 1, stab: true, typeMul: 0, random: 1, crit: true })).toBe(0);
  });
});
describe('type chart', () => {
  it('is 14x14 and follows the starter triangle Armor > Fang > Titan > Armor', () => {
    expect(C.types.types).toHaveLength(14); expect(C.types.matrix.every(r => r.length === 14)).toBe(true);
    expect(effectiveness(C.types, 'Armor', ['Fang'])).toBe(2);
    expect(effectiveness(C.types, 'Fang', ['Titan'])).toBe(2);
    expect(effectiveness(C.types, 'Titan', ['Armor'])).toBe(2);
    expect(effectiveness(C.types, 'Fang', ['Armor'])).toBe(0.5);
  });
  it('multiplies across dual types', () => {
    expect(effectiveness(C.types, 'Fang', ['Swift', 'Titan'])).toBe(4);
    expect(effectiveness(C.types, 'Flora', ['Aquatic', 'Mire'])).toBe(4);
    expect(effectiveness(C.types, 'Fungal', ['Arthropod'])).toBe(2);
  });
  it('rejects unknown types', () => { expect(() => effectiveness(C.types, 'Fire', ['Fang'])).toThrow(); });
});
describe('catch formula', () => {
  const amber = C.items['amber-capsule'], copal = C.items['copal-capsule'], fossil = C.items['fossil-grade-capsule'];
  it('is easier at low HP, with status, and with better capsules', () => {
    const full = catchChance(C.rules, 190, 20, 20, null, amber), low = catchChance(C.rules, 190, 1, 20, null, amber);
    expect(low).toBeGreaterThan(full);
    expect(catchChance(C.rules, 190, 10, 20, 'asleep', amber)).toBeGreaterThan(catchChance(C.rules, 190, 10, 20, null, amber));
    expect(catchChance(C.rules, 45, 10, 20, null, copal)).toBeCloseTo(2 * catchChance(C.rules, 45, 10, 20, null, amber));
    expect(catchChance(C.rules, 3, 20, 20, null, fossil)).toBe(1);
  });
  it('shows 0-3 wobbles and the observed rate matches the chance', () => {
    const r = makeRng(42); let caught = 0; const N = 20000;
    for (let i = 0; i < N; i++) { const res = rollCatch(r, 0.3); expect(res.wobbles).toBeGreaterThanOrEqual(0); expect(res.wobbles).toBeLessThanOrEqual(3); if (res.caught) { caught++; expect(res.wobbles).toBe(3); } }
    expect(caught / N).toBeGreaterThan(0.28); expect(caught / N).toBeLessThan(0.32);
  });
});
describe('save format', () => {
  const v1 = { version: 1, savedAt: '2026-01-01', playSeconds: 10, player: { name: 'Ada', look: 0 }, map: 'marrow-creek', x: 5, y: 5, dir: 'down', team: [], items: [{ id: 'amber-capsule', count: 3 }, { id: 'amber-capsule', count: 2 }], money: 100, flags: {} };
  it('migrates v1 saves to the current version', () => {
    const s = migrate(structuredClone(v1));
    expect(s.version).toBe(SAVE_VERSION); expect(s.bag['amber-capsule']).toBe(5); expect(s.party).toEqual([]); expect(s.seals).toEqual([]);
    expect(s.map).toBe('field-station'); expect(s.lastCamp.map).toBe('field-station'); // never chose a partner: back to the Field Station
    expect((s as any).items).toBeUndefined(); expect((s as any).team).toBeUndefined();
  });
  it('refuses saves from the future and non-saves', () => {
    expect(() => migrate({ version: 99 })).toThrow(); expect(() => migrate({ hello: 1 })).toThrow();
  });
  it('round-trips through slots and export/import', async () => {
    const st = memoryStorage(); const s = migrate(structuredClone(v1)) as SaveData;
    await writeSlot(st, 2, s); const back = await readSlot(st, 2); expect(back?.bag).toEqual(s.bag); expect(await readSlot(st, 1)).toBeNull();
    expect(importSave(exportSave(s)).player.name).toBe('Ada');
  });
});
describe('content validator', () => {
  it('passes on the shipped content and maps', () => {
    expect(validateContent(path.resolve('content'))).toEqual([]);
    expect(validateMaps(path.resolve('public/maps'), path.resolve('content'))).toEqual([]);
  });
  it('fails when a creature lacks a period, evidence tags or a valid move list', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-content-'));
    fs.cpSync('content', dir, { recursive: true });
    const cr = JSON.parse(fs.readFileSync(path.join(dir, 'creatures.json'), 'utf8')); delete cr.creatures[0].period; cr.creatures[1].learnset[0].move = 'fire-breath';
    fs.writeFileSync(path.join(dir, 'creatures.json'), JSON.stringify(cr));
    const mv = JSON.parse(fs.readFileSync(path.join(dir, 'moves.json'), 'utf8')); delete mv.moves[0].evidence; fs.writeFileSync(path.join(dir, 'moves.json'), JSON.stringify(mv));
    const probs = validateContent(dir).map(p => p.file + ' ' + p.message).join('\n');
    expect(probs).toMatch(/period/); expect(probs).toMatch(/evidence/);
    // fix schema-level problems, then the cross-reference check catches the bad move
    cr.creatures[0].period = 'Late Jurassic'; fs.writeFileSync(path.join(dir, 'creatures.json'), JSON.stringify(cr)); mv.moves[0].evidence = 'Strong inference'; fs.writeFileSync(path.join(dir, 'moves.json'), JSON.stringify(mv));
    expect(validateContent(dir).map(p => p.message).join('\n')).toMatch(/fire-breath does not exist/);
  });
});
describe('creatures, growth and battles', () => {
  it('grows through stages as it levels', () => {
    const r = makeRng(1); const a = createCreature(C, 'allosaurus', 5, r);
    expect(stageOf(C.creatures.allosaurus, a.level).name).toBe('Hatchling');
    const ups = gainXp(C, a, 3000); expect(a.level).toBeGreaterThanOrEqual(12);
    expect(ups.some(u => u.grewTo === 'Juvenile')).toBe(true); expect(a.moves.length).toBeLessThanOrEqual(4);
  });
  it('plays a seeded wild battle to an end', () => {
    for (let seed = 1; seed < 40; seed++) {
      const r = makeRng(seed); const p = createCreature(C, 'stegosaurus', 8, r), f = createCreature(C, 'dryosaurus', 4, r);
      const b = new Battle(C, { player: [p], foe: [f], wild: true, rng: r, bag: { 'amber-capsule': 5 } });
      let n = 0; while (!b.over && n++ < 200) { const ev = b.act({ kind: 'move', index: n % p.moves.length }); expect(ev.length).toBeGreaterThan(0); }
      expect(b.over).toBe(true); expect(['win', 'lose']).toContain(b.result);
      expect(p.hp).toBeLessThanOrEqual(maxHp(C, p));
    }
  });
  it('blocks capsules in trainer battles', () => {
    const r = makeRng(3); const p = createCreature(C, 'allosaurus', 5, r), f = createCreature(C, 'camarasaurus', 5, r);
    const b = new Battle(C, { player: [p], foe: [f], wild: false, trainerName: 'Reza', rng: r, bag: { 'amber-capsule': 5 } });
    const ev = b.act({ kind: 'item', itemId: 'amber-capsule' }); expect(JSON.stringify(ev)).toMatch(/blocks the capsule/); expect(b.o.bag!['amber-capsule']).toBe(5);
  });
});

describe('round 2 roster', () => {
  it('has 150 creatures numbered 1-150, each with its own ability effect', () => {
    expect(C.creatureList.length).toBe(150);
    expect(C.creatureList.map(c => c.number)).toEqual(Array.from({ length: 150 }, (_, i) => i + 1));
    const hooks = C.creatureList.map(c => JSON.stringify(C.traits[c.trait].hook));
    expect(new Set(hooks).size).toBe(150);
  });
  it('gives every creature a damaging move at level 1 and a signature move', () => {
    for (const c of C.creatureList) {
      expect(c.learnset.filter(l => l.level === 1).some(l => C.moves[l.move].power > 0), c.id).toBe(true);
      if (c.number > 10) expect(c.learnset.some(l => (C.moves[l.move] as any).signature === c.id), c.id).toBe(true);
    }
  });
  it('keeps every island era-correct', () => {
    const era: Record<string, string> = { cambria: 'Cambrian', devonia: 'Devonian', coalmire: 'Carboniferous', redbed: 'Permian', dunewater: 'Triassic', marrow: 'Late Jurassic', lancebank: 'Late Cretaceous', oilshale: 'Eocene', mammoth: 'Pleistocene' };
    for (const c of C.creatureList) expect(c.period, c.id).toContain(era[c.island].replace('Late ', ''));
    for (const z of Object.values(C.zones)) { const isl = new Set(z.entries.map(e => C.creatures[e.species].island)); expect(isl.size, z.name).toBe(1); }
  });
  it('plays a seeded battle with every new ability without crashing', () => {
    const r = makeRng(7);
    for (const c of C.creatureList.slice(10)) {
      const p = createCreature(C, c.id, 20, r), f = createCreature(C, C.creatureList[(c.number * 7) % 150].id, 20, r);
      const b = new Battle(C, { player: [p], foe: [f], wild: true, rng: r, bag: {} });
      let n = 0; while (!b.over && n++ < 300) b.act({ kind: 'move', index: n % p.moves.length });
      expect(b.over, c.id).toBe(true);
    }
  });
});

// ---------------- 0.3: the story of the 12 Strata Trials ----------------
import { TRIALS, TRIAL_COUNT, ALL_MAPS, FERRY_NEEDS, ferryOpen, ferryLockText, nextTrial, objective, wardenId, openedBy } from '../src/world/story';
import { ISLANDS, islandOf } from '../src/world/islands';
import { useItemOn } from '../src/core/items';
import { repair } from '../src/state';
import { genTrail, type TrailSpec } from '../scripts/trail-gen';
import { checkMapFlow } from '../src/core/validate';

describe('story: 12 Strata Trials on 9 islands', () => {
  const blank = (seals: number[] = [], flags: Record<string, boolean> = { gotStarter: true }, map = 'marrow-creek') => ({ seals, flags, map });
  it('has 12 trials in order, two on each of the three big islands, with a rising level curve', () => {
    expect(TRIALS.map(t => t.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]); expect(TRIAL_COUNT).toBe(12);
    expect(TRIALS.map(t => t.level)).toEqual([9, 13, 17, 21, 25, 29, 33, 37, 41, 45, 49, 53]);
    const per: Record<string, number> = {}; for (const t of TRIALS) per[t.island] = (per[t.island] ?? 0) + 1;
    expect(Object.keys(per).length).toBe(9); expect(per.marrow).toBe(2); expect(per.lancebank).toBe(2); expect(per.mammoth).toBe(2);
    expect(new Set(TRIALS.map(t => t.seal)).size).toBe(12); expect(TRIALS[11].team).toBe(6);
    for (const t of TRIALS) { expect(ISLANDS.find(i => i.id === t.island)!.maps, t.trail).toContain(t.trail); expect(islandOf(t.hall)!.id).toBe(t.island); }
    expect(new Set(ALL_MAPS).size).toBe(ALL_MAPS.length); for (const i of ISLANDS) for (const m of i.maps) expect(ALL_MAPS, m).toContain(m);
  });
  it('opens the ferry one island at a time, each on the Seal before it', () => {
    expect(ISLANDS.filter(i => ferryOpen(blank(), i.id)).map(i => i.id)).toEqual(['marrow']);
    expect(ferryOpen(blank([1]), 'cambria')).toBe(true); expect(ferryOpen(blank([1]), 'devonia')).toBe(false);
    expect(ferryLockText('devonia')).toBe('Earn the Shoal Seal first'); expect(FERRY_NEEDS.lancebank).toBe(7); expect(FERRY_NEEDS.oilshale).toBe(9); expect(FERRY_NEEDS.mammoth).toBe(10);
    expect(openedBy(6)).toBeUndefined(); expect(openedBy(7)!.id).toBe('lancebank'); expect(openedBy(8)).toBeUndefined();
    const all = Array.from({ length: 12 }, (_, i) => i + 1); expect(ISLANDS.every(i => ferryOpen(blank(all), i.id))).toBe(true);
  });
  it('always has a next objective that names where to go', () => {
    expect(objective(blank([], {}))).toMatch(/Calder/);
    expect(objective(blank())).toMatch(/Morrison Trail/);
    expect(objective(blank([1]))).toMatch(/ferry to Cambria Shoals/);
    expect(objective(blank([1], { gotStarter: true }, 'isle-cambria'))).toMatch(/Follow the trail to the Cambria Shoals Trial Hall/);
    expect(objective(blank([1], { gotStarter: true }, 'trial-2'))).toMatch(/Challenge Trial Warden Pearl for the Shoal Seal/);
    expect(objective(blank([1, 2, 3, 4, 5, 6]))).toMatch(/Sundance Coast/);
    expect(objective(blank([1, 2, 3, 4, 5, 6, 7, 8], { gotStarter: true }, 'isle-lancebank'))).toMatch(/gate past the Lancebank Trial Hall/);
    const all = Array.from({ length: 12 }, (_, i) => i + 1); expect(nextTrial(blank(all))).toBeUndefined(); expect(objective(blank(all, { gotStarter: true, 'rift-mended': true }))).toMatch(/mended/);
    for (let k = 0; k <= 12; k++) expect(objective(blank(all.slice(0, k))).length).toBeLessThan(110);
  });
  it('gives every Warden a team from their own island at the trial level, and a Seal', () => {
    for (const t of TRIALS) {
      const w = C.trainers[wardenId(t.n)]; expect(w, t.hall).toBeTruthy(); expect(w.seal).toBe(t.n); const party = w.party as { species: string; level: number }[];
      expect(party.length).toBe(t.team); expect(Math.max(...party.map(p => p.level))).toBe(t.level);
      for (const p of party) expect(C.creatures[p.species].island).toBe(t.island);
      expect(C.items[w.rewardItem!]).toBeTruthy(); expect(C.scripts['seal-' + t.n].length).toBeGreaterThan(0);
    }
    expect(C.trainers[wardenId(12)].name).toBe('Calder');
  });
  it('puts every creature in a habitat on its own trail, with wild levels below the Warden', () => {
    const seen = new Set<string>();
    for (const t of TRIALS) for (const k of ['a', 'b', 'c', 'w']) { const z = C.zones[`${t.trail}-${k}`]; expect(z, `${t.trail}-${k}`).toBeTruthy(); for (const e of z.entries) { seen.add(e.species); expect(C.creatures[e.species].island).toBe(t.island); expect(e.maxLevel).toBeLessThan(t.level); expect(e.minLevel).toBeGreaterThanOrEqual(Math.max(2, t.level - 6)); } }
    for (const c of C.creatureList) expect(seen.has(c.id), c.id).toBe(true);
  });
  it('never uses the word gym, and every script line fits the story glossary', () => {
    const text = JSON.stringify(C.scripts) + JSON.stringify(Object.values(C.trainers)) + JSON.stringify(Object.values(C.items)) + JSON.stringify(Object.values(C.zones).map(z => z.name));
    expect(text).not.toMatch(/\bgyms?\b/i); expect(text).not.toMatch(/badge/i); expect(text).not.toMatch(/pok[eé]/i);
  });
  it('stocks the Outfitter by Seals and has a revive and a full heal', () => {
    const stock = (n: number) => Object.values(C.items).filter(i => !i.storyOnly && (i.minSeals ?? 0) <= n).map(i => i.id);
    expect(stock(0)).toEqual(expect.arrayContaining(['amber-capsule', 'fern-poultice', 'clay-wrap'])); expect(stock(0)).not.toContain('deep-amber-capsule');
    for (let n = 1; n <= 12; n++) expect(stock(n).length).toBeGreaterThanOrEqual(stock(n - 1).length);
    expect(stock(12)).toEqual(expect.arrayContaining(['deep-amber-capsule', 'reviving-root', 'spring-flask']));
    const caps = Object.values(C.items).filter(i => i.kind === 'capsule' && !i.storyOnly).sort((a, b) => a.price - b.price); for (let i = 1; i < caps.length; i++) expect(caps[i].catchMul!).toBeGreaterThan(caps[i - 1].catchMul!);
    const r = makeRng(5), c = createCreature(C, C.creatureList[0].id, 20, r), mx = maxHp(C, c);
    expect(useItemOn(C, C.items['reviving-root'], c)).toBeNull(); c.hp = 0; expect(useItemOn(C, C.items['reviving-root'], c)).toMatch(/woke up/); expect(c.hp).toBe(Math.ceil(mx / 2));
    expect(useItemOn(C, C.items['fern-poultice'], { ...c, hp: 0 })).toBeNull();
    c.hp = 1; c.status = 'chilled'; c.moves[0].sp = 0; expect(useItemOn(C, C.items['spring-flask'], c)).toMatch(/fully restored/); expect(c.hp).toBe(mx); expect(c.status).toBeNull(); expect(c.moves[0].sp).toBe(C.moves[c.moves[0].id].stamina);
    expect(useItemOn(C, C.items['spring-flask'], c)).toBeNull();
  });
  it('revives a fainted party member in battle', () => {
    const r = makeRng(9), a = createCreature(C, C.creatureList[0].id, 30, r), b2 = createCreature(C, C.creatureList[1].id, 30, r), f = createCreature(C, C.creatureList[2].id, 5, r); b2.hp = 0;
    const bag = { 'reviving-root': 1 }; const b = new Battle(C, { player: [a, b2], foe: [f], wild: true, rng: r, bag });
    b.act({ kind: 'item', itemId: 'reviving-root', target: 1 }); expect(b2.hp).toBeGreaterThan(0); expect(bag['reviving-root']).toBe(0);
  });
  it('loads a 0.2 save: keeps the team, moves the player home, and starts with no Seals', () => {
    const r = makeRng(2), old = { version: 2, savedAt: '2026-06-01', playSeconds: 500, player: { name: 'Ada', look: 1 }, map: 'isle-mammoth', x: 12, y: 26, dir: 'down', money: 4321, bag: { 'amber-capsule': 2, 'old-thing': 1 },
      party: [createCreature(C, C.creatureList[0].id, 22, r), { ...createCreature(C, C.creatureList[1].id, 9, r), species: 'fruitafossor-gone' }], archive: [], flags: { gotStarter: true, 'beat:mammoth-warden': true, 'visited:mammoth': true }, journal: { seen: [C.creatureList[0].id, 'fruitafossor-gone'], caught: [C.creatureList[0].id] }, lastCamp: { map: 'isle-mammoth', x: 5, y: 21 }, starter: C.creatureList[0].id };
    const s = repair(migrate(structuredClone(old)));
    expect(s.version).toBe(SAVE_VERSION); expect(s.seals).toEqual([]); expect(s.map).toBe('marrow-creek'); expect(s.lastCamp.map).toBe('ranger-camp'); expect(s.money).toBe(4321);
    expect(s.party.length).toBe(1); expect(s.party[0].level).toBe(22); expect(s.journal.seen).toEqual([C.creatureList[0].id]); expect(s.bag['old-thing']).toBeUndefined(); expect(s.flags.gotStarter).toBe(true); expect(s.flags['beat:mammoth-warden']).toBeUndefined();
    // a save whose every creature was removed from the roster still gets a partner back
    const lost = repair(migrate({ ...structuredClone(old), party: [{ ...old.party[0], species: 'gone-1' }], starter: 'gone-1' })); expect(lost.party.length).toBe(1); expect(C.creatures[lost.party[0].species]).toBeTruthy(); expect(lost.party[0].level).toBe(22);
    expect(ALL_MAPS).toContain(s.map); expect(ALL_MAPS).toContain(s.lastCamp.map);
  });
});
describe('trail generator', () => {
  const spec: TrailSpec = { name: 'isle-devonia', theme: 'devonia', seed: 7, U: 42, bands: 5, orient: 'N', start: 'dock' };
  it('is deterministic: the same seed gives the same map, another seed a different one', () => {
    const a = JSON.stringify(genTrail(spec).m.toTmj()), b = JSON.stringify(genTrail(spec).m.toTmj()), c = JSON.stringify(genTrail({ ...spec, seed: 8 }).m.toTmj());
    expect(a).toBe(b); expect(a).not.toBe(c);
  });
  it('gives every island its own layout', () => {
    const layers = TRIALS.map(t => JSON.stringify(JSON.parse(fs.readFileSync(path.resolve('public/maps', t.trail + '.tmj'), 'utf8')).layers.find((l: any) => l.name === 'collision').data));
    expect(new Set(layers).size).toBe(12);
    const sizes = TRIALS.map(t => { const m = JSON.parse(fs.readFileSync(path.resolve('public/maps', t.trail + '.tmj'), 'utf8')); return [m.width, m.height]; });
    for (const [w, h] of sizes) { expect(Math.max(w, h)).toBeGreaterThanOrEqual(55); expect(Math.min(w, h)).toBeGreaterThanOrEqual(36); }
    expect(sizes.some(([w, h]) => w > h)).toBe(true); expect(sizes.some(([w, h]) => h > w)).toBe(true);
  });
  it('works for many seeds in every direction: all reachable, gates really block', () => {
    for (let seed = 200; seed < 230; seed++) for (const orient of ['N', 'S', 'E', 'W'] as const) {
      let built; try { built = genTrail({ ...spec, seed, orient, flip: seed % 2 === 0, start: seed % 3 ? 'dock' : 'warp', onward: seed % 5 === 0 ? { side: seed % 2 ? 'far' : 'side', seal: 3 } : undefined }); } catch (e: any) { if (/no room|only \d+ tiles|crossing/.test(e.message)) continue; throw e; }
      expect(checkMapFlow(built.m.toTmj()), `seed ${seed} ${orient}`).toEqual([]);
    }
  });
  it('catches a gate that does not block and a person walled in', () => {
    const tmj: any = genTrail(spec).m.toTmj(); expect(checkMapFlow(tmj)).toEqual([]);
    const npcs = tmj.layers.find((l: any) => l.name === 'npcs').objects; const coll = tmj.layers.find((l: any) => l.name === 'collision').data as number[];
    const gate = npcs.find((o: any) => o.type === 'gate'); const [gx, gy] = [gate.x / 16, gate.y / 16];
    // knock a hole in the plaza wall beside the gate: now the gate no longer blocks
    const open = structuredClone(tmj), oc = open.layers.find((l: any) => l.name === 'collision').data as number[]; for (let x = 2; x < open.width - 2; x++) for (let d = -2; d <= 2; d++) if (gy + d >= 0 && gy + d < open.height) oc[(gy + d) * open.width + x] = 0;
    expect(checkMapFlow(open).join(' ')).toMatch(/does not block/);
    // wall a person in
    const shut = structuredClone(tmj), sc = shut.layers.find((l: any) => l.name === 'collision').data as number[], who = npcs.find((o: any) => o.name === 'medic');
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) sc[(who.y / 16 + dy) * shut.width + who.x / 16 + dx] = 1;
    expect(checkMapFlow(shut).join(' ')).toMatch(/medic .* cannot be reached/); expect(coll.length).toBe(tmj.width * tmj.height); expect(gx).toBeGreaterThan(0);
  });
});
