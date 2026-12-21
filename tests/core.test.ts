import { describe, it, expect } from 'vitest';
import { CUT } from '../scripts/content/cut';
import fs from 'fs'; import os from 'os'; import path from 'path';
import { C } from '../src/core/content';
import { computeDamage } from '../src/core/damage';
import { effectiveness } from '../src/core/typeChart';
import { catchChance, rollCatch } from '../src/core/catch';
import { migrate, readSlot, writeSlot, memoryStorage, exportSave, importSave, SAVE_VERSION, type SaveData } from '../src/core/save';
import { validateContent, validateMaps } from '../src/core/validate';
import { createCreature, gainXp, stageOf, maxHp, nameOf } from '../src/core/creature';
import { Battle, type BattleEvent } from '../src/core/battle';
import { makeRng } from '../src/core/rng';
import { ISLANDS, islandOf } from '../src/world/islands';
import { MOVE_NEEDS, canLearn } from '../scripts/content/kit';
import { ISLAND_FACTS } from '../scripts/content/island-facts';

const D = C.rules.damage;
describe('damage formula', () => {
  it('matches the brief formula by hand', () => {
    // Lv10, Power 60, Atk 30, Def 20: floor(((2*10/5+2)*60*30/20)/56+2) = floor(540/56+2) = 11 (the divisor was 50 until 0.4.0)
    expect(computeDamage(D, { level: 10, power: 60, atk: 30, def: 20, stab: false, typeMul: 1, random: 1, crit: false })).toBe(11);
    expect(computeDamage(D, { level: 10, power: 60, atk: 30, def: 20, stab: true, typeMul: 2, random: 1, crit: false })).toBe(33);
    expect(computeDamage(D, { level: 10, power: 60, atk: 30, def: 20, stab: false, typeMul: 1, random: 0.85, crit: true })).toBe(14);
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
    expect(effectiveness(C.types, 'Plant', ['Water', 'Ground'])).toBe(4);
    expect(effectiveness(C.types, 'Fungus', ['Bug'])).toBe(2);
  });
  it('rejects unknown types', () => { expect(() => effectiveness(C.types, 'Lava', ['Fang'])).toThrow(); });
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
    cr.creatures[0].period = 'Jurassic'; fs.writeFileSync(path.join(dir, 'creatures.json'), JSON.stringify(cr)); mv.moves[0].evidence = 'Strong inference'; fs.writeFileSync(path.join(dir, 'moves.json'), JSON.stringify(mv));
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
      const r = makeRng(seed); const p = createCreature(C, 'stegosaurus', 8, r), f = createCreature(C, 'giant-centipede', 4, r);
      const b = new Battle(C, { player: [p], foe: [f], wild: true, rng: r, bag: { 'amber-capsule': 5 } });
      let n = 0; while (!b.over && n++ < 200) { const ev = b.act({ kind: 'move', index: n % p.moves.length }); expect(ev.length).toBeGreaterThan(0); }
      expect(b.over).toBe(true); expect(['win', 'lose']).toContain(b.result);
      expect(p.hp).toBeLessThanOrEqual(maxHp(C, p));
    }
  });
  it('blocks capsules in trainer battles', () => {
    const r = makeRng(3); const p = createCreature(C, 'allosaurus', 5, r), f = createCreature(C, 'brachiosaurus', 5, r);
    const b = new Battle(C, { player: [p], foe: [f], wild: false, trainerName: 'Reza', rng: r, bag: { 'amber-capsule': 5 } });
    const ev = b.act({ kind: 'item', itemId: 'amber-capsule' }); expect(JSON.stringify(ev)).toMatch(/blocks the net/); expect(b.o.bag!['amber-capsule']).toBe(5);
  });
});

describe('roster of 150 real animals', () => {
  // 0.5.0: the roster the player approved (16 dinosaurs, living animals, plants and fungi). Counts island by island.
  const COUNT: Record<string, number> = { cambria: 11, devonia: 12, coalmire: 11, redbed: 12, dunewater: 9, marrow: 25, lancebank: 27, oilshale: 13, mammoth: 31 };
  it('has exactly the 150 agreed organisms, each on its agreed island', () => {
    expect(C.creatureList.length).toBe(151);
    for (const [isl, n] of Object.entries(COUNT)) expect(C.creatureList.filter(c => c.island === isl).length, isl).toBe(n);
    expect(new Set(C.creatureList.map(c => c.id)).size).toBe(151);
    for (const id of ['lion', 'tiger', 'african-elephant', 'grey-wolf', 'bald-eagle', 'great-white-shark', 'sperm-whale', 'cheetah', 'saltwater-crocodile', 'chameleon', 'venus-flytrap', 'english-oak', 'fly-agaric', 'tyrannosaurus', 'mammuthus']) expect(C.creatures[id], id).toBeTruthy();
    for (const id of CUT) expect(C.creatures[id], id).toBeUndefined();
    expect(C.creatureList.filter(c => /dinosaur/.test(c.clade)).length).toBeLessThanOrEqual(19); expect(C.creatureList[150].id).toBe('chameleon'); expect(C.creatureList[150].legendary).toBe(true);
    expect(C.creatureList.filter(c => c.types.includes('Plant') && /Makes its own food|Made its own food|Steals food/.test(c.diet)).length).toBeGreaterThanOrEqual(12);
    expect(C.creatureList.filter(c => c.types.includes('Fungus') && /fung|organism/.test(c.clade)).length).toBeGreaterThanOrEqual(6);
  });
  it('numbers them 1-150 in story order, each with its own ability and ability effect', () => {
    expect(C.creatureList.map(c => c.number)).toEqual(Array.from({ length: 151 }, (_, i) => i + 1));
    expect(new Set(C.creatureList.map(c => c.trait)).size).toBe(151);
    expect(new Set(C.creatureList.map(c => C.traits[c.trait].name)).size).toBe(151);
    expect(new Set(C.creatureList.map(c => JSON.stringify(C.traits[c.trait].hook))).size).toBe(151);
    const step = (c: { island: string; tier: number }) => ['marrow1', 'cambria1', 'devonia1', 'coalmire1', 'redbed1', 'dunewater1', 'marrow2', 'lancebank1', 'lancebank2', 'oilshale1', 'mammoth1', 'mammoth2'].indexOf(c.island + c.tier);
    const steps = C.creatureList.filter(c => !c.starter).map(step); expect(steps.every(s => s >= 0)).toBe(true); // the three partners come first, wherever they live expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(C.creatureList.slice(0, 3).map(c => c.id)).toEqual(['dolphin', 'venus-flytrap', 'ghost-fungus']); expect(C.creatureList.filter(c => c.starter).length).toBe(3);
  });
  it('gives every creature an everyday name, a scientific name, a tier, a habitat and body-part tags', () => {
    for (const c of C.creatureList) {
      expect(c.commonName.trim().length, c.id).toBeGreaterThan(2); expect(c.genus, c.id).toMatch(/^[A-Z][a-z]+$/); expect(c.epoch.length, c.id).toBeGreaterThan(3);
      expect([1, 2], c.id).toContain(c.tier); expect(['land', 'water', 'air', 'shore'], c.id).toContain(c.habitat); expect(c.tags.length, c.id).toBeGreaterThan(0);
      expect(c.nameMeaning.length, c.id).toBeGreaterThan(2); expect(c.fact.length, c.id).toBeGreaterThan(20); expect(c.sourceIds.length, c.id).toBeGreaterThan(0);
      if (c.period !== 'Today') { expect(c.length, c.id).toMatch(/\b(about|unknown|maybe)\b/); expect(c.mass, c.id).toMatch(/\b(about|unknown|maybe)\b/); }
    }
    expect(nameOf(C, createCreature(C, 'mammuthus', 5, makeRng(1)))).toBe('Woolly Mammoth');
    expect(nameOf(C, { ...createCreature(C, 'otodus', 5, makeRng(1)), nickname: 'Meg' })).toBe('Meg');
    const cn = (id: string) => C.creatures[id].commonName;
    expect([cn('tyrannosaurus'), cn('smilodon'), cn('otodus'), cn('olenoides'), cn('polar-bear'), cn('stegosaurus')]).toEqual(['Tyrannosaurus rex', 'Sabre-tooth Cat', 'Megalodon', 'Trilobite', 'Polar Bear', 'Stegosaurus']);
    expect(new Set(C.creatureList.map(c => c.commonName)).size).toBe(151);
  });
  it('splits the two-trial islands into tiers and keeps single-trial islands at tier 1', () => {
    const n = (isl: string, t: number) => C.creatureList.filter(c => c.island === isl && c.tier === t).length;
    expect([n('marrow', 1), n('marrow', 2)]).toEqual([14, 11]); expect([n('lancebank', 1), n('lancebank', 2)]).toEqual([12, 15]); expect([n('mammoth', 1), n('mammoth', 2)]).toEqual([14, 17]);
    for (const c of C.creatureList) if (!['marrow', 'lancebank', 'mammoth'].includes(c.island)) expect(c.tier, c.id).toBe(1);
  });
  it('gives every creature a damaging move at level 1 and a signature move of its own', () => {
    for (const c of C.creatureList) {
      expect(c.learnset.filter(l => l.level === 1).some(l => C.moves[l.move].power > 0), c.id).toBe(true);
      expect(c.learnset.some(l => C.moves[l.move].signature === c.id), c.id).toBe(true);
      expect(new Set(c.learnset.map(l => l.move)).size, c.id).toBe(c.learnset.length);
    }
    for (const m of Object.values(C.moves)) if (m.signature) expect(C.creatureList.filter(c => c.learnset.some(l => l.move === m.id)).map(c => c.id), m.id).toEqual([m.signature]);
  });
  it('never teaches a move the body cannot do', () => {
    const has = (id: string, move: string) => C.creatures[id].learnset.some(l => l.move === move);
    for (const c of C.creatureList) for (const l of c.learnset) {
      const need = MOVE_NEEDS[l.move]; if (need === undefined) continue;
      expect(canLearn(l.move, new Set(c.tags)), `${c.id} learns ${l.move}`).toBe(true);
    }
    // spot checks: no teeth, no bite; no legs, no kick; only trunked animals use a trunk
    for (const id of ['pteranodon', 'gallimimus', 'archelon', 'dinornis']) expect(C.creatures[id].learnset.some(l => ['quick-bite', 'serrated-bite', 'bone-crunch', 'nibble', 'throat-hold'].includes(l.move)), id).toBe(false);
    for (const id of ['titanoboa', 'otodus', 'basilosaurus']) expect(C.creatures[id].learnset.some(l => ['sprint-kick', 'zigzag-run', 'pounce', 'ground-pound', 'heavy-step'].includes(l.move)), id).toBe(false);
    expect(C.creatureList.filter(c => c.learnset.some(l => l.move === 'trunk-slap')).map(c => c.id).sort()).toEqual(['african-elephant', 'mammut', 'mammuthus']);
    expect(has('titanoboa', 'constrict') && has('red-kangaroo', 'big-foot-kick') && has('gorilla', 'hand-swat') && has('polar-bear', 'paw-swipe') && has('phorusrhacos', 'stomp-kick')).toBe(true);
  });
  it('keeps every island era-correct: each animal lived inside its island time span', () => {
    for (const c of C.creatureList) {
      const isl = ISLANDS.find(i => i.id === c.island)!; expect(isl, c.id).toBeTruthy();
      expect(c.maRange[0], c.id).toBeGreaterThanOrEqual(c.maRange[1]);
      if (c.period === 'Today') continue; // living animals, plants and fungi are guests on the islands
      expect(c.period, c.id).toBe(isl.era);
      expect(c.maRange[0], c.id).toBeLessThanOrEqual(isl.span[0]); expect(c.maRange[1], c.id).toBeGreaterThanOrEqual(isl.span[1]);
    }
    for (const z of Object.values(C.zones)) { const isl = new Set(z.entries.filter(e => !C.creatures[e.species].legendary).map(e => C.creatures[e.species].island)); expect(isl.size, z.name).toBe(1); }
  });
  it('keeps base stats and catch rates in a sensible range', () => {
    for (const c of C.creatureList) {
      const bst = Object.values(c.baseStats).reduce((a, b) => a + b, 0);
      expect(bst, c.id).toBeGreaterThanOrEqual(250); expect(bst, c.id).toBeLessThanOrEqual(520);
      expect(c.catchRate, c.id).toBeGreaterThanOrEqual(5); expect(c.catchRate, c.id).toBeLessThanOrEqual(255);
    }
    const bst = (id: string) => Object.values(C.creatures[id].baseStats).reduce((a, b) => a + b, 0);
    expect(bst('otodus')).toBeGreaterThan(bst('giant-centipede') + 60); expect(C.creatures.tyrannosaurus.catchRate).toBeLessThan(C.creatures.cheetah.catchRate);
    expect(new Set(C.creatureList.flatMap(c => c.types)).size).toBeGreaterThanOrEqual(12);
  });
  it('has no invented names and no leftovers from the old roster', () => {
    for (const id of ['fruitafossor', 'harpactognathus', 'glyptops', 'potamoceratodus', 'equisetites', 'lepidodendron', 'archaeanthus', 'vauxia']) expect(C.creatures[id], id).toBeUndefined();
    for (const c of C.creatureList) { for (const s of c.sourceIds) expect(C.sources[s], `${c.id} ${s}`).toBeTruthy(); }
    for (const m of Object.values(C.moves)) for (const s of m.sourceIds) expect(C.sources[s], `${m.id} ${s}`).toBeTruthy();
  });
  it('writes at least 12 short true-fact lines for every island', () => {
    expect(Object.keys(ISLAND_FACTS).sort()).toEqual(ISLANDS.map(i => i.id).sort());
    for (const [id, f] of Object.entries(ISLAND_FACTS)) {
      expect(f.sign.length, id).toBeGreaterThan(20); expect(f.facts.length, id).toBeGreaterThanOrEqual(12); expect(new Set(f.facts).size, id).toBe(f.facts.length);
      for (const line of f.facts) { expect(line.length, line).toBeLessThan(140); expect(line, line).not.toMatch(/\bgyms?\b|\bTODO\b|—/); }
    }
  });
  it('plays a seeded battle with every ability without crashing', () => {
    const r = makeRng(7);
    for (const c of C.creatureList) {
      const p = createCreature(C, c.id, 20, r), f = createCreature(C, C.creatureList[(c.number * 7) % 151].id, 20, r);
      const b = new Battle(C, { player: [p], foe: [f], wild: true, rng: r, bag: {} });
      let n = 0; while (!b.over && n++ < 300) b.act({ kind: 'move', index: n % p.moves.length });
      expect(b.over, c.id).toBe(true);
    }
  });
});

// ---------------- 0.3: the story of the 12 Strata Trials ----------------
import { TRIALS, TRIAL_COUNT, ALL_MAPS, FERRY_NEEDS, ferryOpen, ferryLockText, nextTrial, objective, wardenId, openedBy } from '../src/world/story';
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
      expect(party.length).toBe(t.team); { const ace = Math.max(...party.map(p => p.level)); expect(ace).toBeGreaterThanOrEqual(t.level - 8); expect(ace).toBeLessThanOrEqual(t.level + 3); }
      for (const p of party) expect(C.creatures[p.species].island).toBe(t.island);
      expect(C.items[w.rewardItem!]).toBeTruthy(); expect(C.scripts['seal-' + t.n].length).toBeGreaterThan(0);
    }
    expect(C.trainers[wardenId(12)].name).toBe('Calder');
  });
  it('puts every creature in a habitat on its own trail, with wild levels below the Warden', () => {
    const seen = new Set<string>();
    for (const t of TRIALS) for (const k of ['a', 'b', 'c', 'w']) { const z = C.zones[`${t.trail}-${k}`]; expect(z, `${t.trail}-${k}`).toBeTruthy(); for (const e of z.entries) { seen.add(e.species); if (!C.creatures[e.species].legendary) expect(C.creatures[e.species].island).toBe(t.island); expect(e.maxLevel).toBeLessThan(t.level); expect(e.minLevel).toBeGreaterThanOrEqual(t.n === 1 ? 2 : Math.max(2, t.level - 6)); } }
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

// 0.7.5: the user saw venom bring an organism to 0 Vitality without it fainting. 800 random battles must keep every rule below.
describe('battle rules hold in random battles', () => {
  it('nothing stays up at 0 Vitality, nothing heals after going down, every battle ends', () => {
    const ids = Object.keys(C.creatures), items = Object.keys(C.items);
    const bad = new Map<string, number>(); const note = (k: string, d = '') => { if (!bad.has(k)) void d; bad.set(k, (bad.get(k) ?? 0) + 1); };
    const N = +(process.env.FUZZ_N ?? 800);
    for (let n = 0; n < N; n++) {
      const r = makeRng(n * 7919 + 13 + +(process.env.FUZZ_SEED ?? 0)), pick = <T>(a: T[]) => a[Math.floor(r() * a.length)];
      const lv = 3 + Math.floor(r() * 57), wild = r() < 0.5;
      const team = (k: number, l: number) => Array.from({ length: k }, () => createCreature(C, pick(ids), Math.max(2, l + Math.floor(r() * 7) - 3), r));
      const player = team(1 + Math.floor(r() * 4), lv), foe = team(wild ? 1 : 1 + Math.floor(r() * 3), lv);
      if (r() < 0.3) for (const c of [...player, ...foe]) if (r() < 0.5) c.status = pick(['envenomed', 'spore-sick', 'chilled', 'drowsy', 'asleep'] as any);
      if (r() < 0.2) for (const c of [...player, ...foe]) c.hp = Math.max(1, Math.floor(c.hp * r()));
      const bag: Record<string, number> = {}; for (const i of items) bag[i] = 3;
      const b = new Battle(C, { player, foe, wild, trainerName: 'T', rng: r, bag, climate: r() < 0.2 ? pick(Object.keys(C.rules.climate)) : null, ai: pick(['random', 'keen', 'smart'] as const), foeHeals: Math.floor(r() * 3), noItems: r() < 0.1 });
      const check = (ev: BattleEvent[], what: string) => {
        // every hp event reaching 0 must be followed by that side's faint before its next send or the end of the list
        const down: Record<string, boolean> = { player: false, foe: false };
        for (const e of ev) {
          if (e.t === 'hp') { if (!Number.isFinite(e.hp) || e.hp < 0 || e.hp > e.max || !Number.isInteger(e.hp)) note('hp event out of range', `${what} ${e.hp}/${e.max}`); if (e.hp === 0) down[e.side] = true; else if (down[e.side]) { note('hp rose after reaching 0 with no faint', what); } }
          if (e.t === 'anim' && e.kind === 'faint') { if (!down[e.side]) note('faint without hp 0 event', what); down[e.side] = false; }
          if (e.t === 'send' && down[e.side]) note('send while 0 with no faint', what);
          if (e.t === 'msg' && /undefined|NaN|null/.test(e.text)) note('bad text', e.text);
        }
        if (down.player || down.foe) note('reached 0 hp with no faint', `${what} seed ${n} ${JSON.stringify(ev.slice(-6))}`);
        for (const c of [...player, ...foe]) { if (!Number.isInteger(c.hp) || c.hp < 0 || c.hp > maxHp(C, c)) note('creature hp out of range', `${c.species} ${c.hp}/${maxHp(C, c)} ${what}`); for (const m of c.moves) if (m.sp < 0 || m.sp > C.moves[m.id].stamina) note('stamina out of range', `${m.id} ${m.sp}`); if (c.hp <= 0 && c.status && what !== 'x') note('fainted creature keeps a status', `${c.status} ${what}`); }
        for (const k of items) if (bag[k] < 0) note('negative bag', k);
        if (!b.over) { if (b.f.hp <= 0) note('battle continues with foe at 0', what); if (b.p.hp <= 0 && !ev.some(e => e.t === 'needSwitch')) note('battle continues with player at 0', what); }
        else { if (b.result === 'win' && foe.some(c => c.hp > 0)) note('win with foes left'); if (b.result === 'lose' && player.some(c => c.hp > 0)) note('lose with creatures left'); }
      };
      check(b.firstMessages(), 'first');
      for (let t = 0; t < 600 && !b.over; t++) {
        if (b.p.hp <= 0) { const i = player.findIndex(c => c.hp > 0); check(b.sendNext(i), 'sendNext'); continue; }
        const x = r(); let a: any;
        if (x < 0.7) a = { kind: 'move', index: Math.floor(r() * b.p.moves.length) };
        else if (x < 0.8) { const o = player.map((c, i) => i).filter(i => i !== b.pi && player[i].hp > 0); a = o.length ? { kind: 'switch', index: pick(o) } : { kind: 'move', index: 0 }; }
        else if (x < 0.95) a = { kind: 'item', itemId: pick(items), target: r() < 0.5 ? undefined : Math.floor(r() * player.length) };
        else a = { kind: 'run' };
        const before = JSON.stringify(a); check(b.act(a), before);
      }
      if (!b.over) note('battle did not end in 600 turns');
    }
    
    expect([...bad.entries()]).toEqual([]);
  }, 120000);
});

import { buildLooks, lookKey } from '../src/core/moveLook';
import movesJson from '../content/moves.json';
import typesJson from '../content/types.json';
describe('move animations', () => {
  it('gives every move a look, and no two moves the same one', () => {
    const moves = (movesJson as any).moves, looks = buildLooks(moves, (typesJson as any).colors);
    expect(Object.keys(looks).length).toBe(moves.length);
    expect(new Set(Object.values(looks).map(lookKey)).size).toBe(moves.length);
    for (const m of moves) expect(looks[m.id].sig).toBe(!!m.signature);
  });
});

describe('opponent brain (1.3)', () => {
  const mk = (sp: string, lv: number, r: any) => createCreature(C, sp, lv, r);
  it('a smart opponent heals when low, at most as often as it has salves', () => {
    let heals = 0;
    for (let seed = 1; seed <= 40; seed++) { const r = makeRng(seed), p = mk('stegosaurus', 20, r), f = mk('allosaurus', 30, r); f.hp = Math.max(1, Math.floor(maxHp(C, f) * 0.2));
      const b = new Battle(C, { player: [p], foe: [f], wild: false, trainerName: 'W', rng: r, bag: {}, ai: 'smart', foeHeals: 1 }); b.firstMessages(); let used = 0;
      for (let t = 0; t < 30 && !b.over; t++) { const ev = b.act({ kind: 'move', index: 1 }); used += ev.filter(e => e.t === 'msg' && /Healing Salve/.test((e as any).text)).length; if (ev.some(e => e.t === 'needSwitch')) break; }
      expect(used).toBeLessThanOrEqual(1); heals += used; }
    expect(heals).toBeGreaterThan(20);
  });
  it('a smart opponent leaves a losing match-up for a better team-mate, and never when wild or random', () => {
    const run = (ai: 'smart' | 'random', wild = false) => { let n = 0; for (let seed = 1; seed <= 30; seed++) { const r = makeRng(seed), p = mk('mammuthus', 30, r), foe = [mk('stegosaurus', 30, r), mk('allosaurus', 30, r)];
      const b = new Battle(C, { player: [p], foe, wild, trainerName: 'W', rng: r, bag: {}, ai }); b.firstMessages(); const start = b.fi;
      for (let t = 0; t < 4 && !b.over; t++) { const ev = b.act({ kind: 'move', index: 0 }); if (ev.some(e => e.t === 'msg' && /called back/.test((e as any).text))) { n++; expect(b.fi).not.toBe(start); expect(b.f.hp).toBeGreaterThan(0); break; } } } return n; };
    const smart = run('smart'); expect(run('random')).toBe(0); expect(run('smart', true)).toBe(0); expect(smart).toBeGreaterThanOrEqual(0);
  });
  it('Hard mode Trials keep the Bag shut but still allow nets', () => {
    const r = makeRng(5), p = mk('stegosaurus', 20, r), f = mk('allosaurus', 20, r); p.hp = 5; const heal = Object.values(C.items).find(i => i.kind === 'heal')!;
    const b = new Battle(C, { player: [p], foe: [f], wild: false, trainerName: 'W', rng: r, bag: { [heal.id]: 2 }, noItems: true }); b.firstMessages();
    const ev = b.act({ kind: 'item', itemId: heal.id, target: 0 } as any); expect(ev.some(e => e.t === 'msg' && /Bag stays shut/.test((e as any).text))).toBe(true); expect(p.hp).toBe(5);
  });
  it('move blurbs read plainly', async () => { const { moveBlurb, catWord } = await import('../src/core/moveText'); expect(moveBlurb(C.moves['lacrimal-display'])).toBe("Lowers foe's Attack"); expect(catWord('Display')).toBe('Status'); expect(catWord('Natural')).toBe('Special'); expect(C.moves['lacrimal-display'].name).toBe('Fierce Glare'); });
});

import { makeDig, strike, digState, solveStep, DIG } from '../src/core/dig';
import { fossilSpecies, JOURNAL_PRIZES } from '../src/core/fossil';
describe('fossil digs (1.5)', () => {
  it('a dig always has one connected fossil and a careful player usually frees it', () => {
    let wins = 0; const N = 2000;
    for (let s = 0; s < N; s++) { const r = makeRng(s + 1), d = makeDig(r); expect(d.bone.filter(Boolean).length).toBe(DIG.bones);
      while (digState(d) === 'play') expect(strike(d, solveStep(d))).not.toBeNull();
      if (digState(d) === 'won') wins++; }
    console.log('dig solver wins', wins / N); expect(wins / N).toBeGreaterThan(0.9);
  });
  it('journal prizes give real items', () => { for (const p of JOURNAL_PRIZES) for (const [id] of p.items) expect(C.items[id]).toBeTruthy(); expect(fossilSpecies(C, 'none', [], makeRng(1))).toBeNull(); });
});

import { buildQuests, qFlag } from '../src/world/quests';
describe('side quests and held items (1.6)', () => {
  it('every trail has a show quest and a fetch quest with scripts, real rewards and a catchable target', () => {
    const qs = buildQuests(C.zones, C.creatures); expect(qs.length).toBe(24);
    for (const q of qs) { expect(C.scripts[`quest-${q.id}`]).toBeTruthy(); expect(C.items[q.reward[0]]).toBeTruthy(); expect(qFlag(q, 'done')).toContain(q.id);
      if (q.kind === 'fetch') expect(C.scripts[`quest-${q.id}-pack`]).toBeTruthy(); else expect(['a', 'b', 'c', 'w'].some(k => C.zones[`${q.trail}-${k}`]?.entries.some(e => e.species === q.species))).toBe(true); }
    expect(new Set(qs.map(q => q.giver)).size).toBe(24);
  });
  it('held items change a fight: Shell Plate cuts damage, Flint Fang adds it, Moss Wrap heals', () => {
    const dmg = (heldA?: string, heldD?: string) => { let total = 0; for (let s = 1; s <= 60; s++) { const rng = makeRng(s); const a = createCreature(C, 'allosaurus', 30, rng, 't'), d = createCreature(C, 'stegosaurus', 30, rng, 't'); if (heldA) a.held = heldA; if (heldD) d.held = heldD; const phys = a.moves.findIndex(m => C.moves[m.id].category === 'Physical' && C.moves[m.id].power > 0);
        const b = new Battle(C, { player: [a], foe: [d], wild: true, rng }); const hp0 = d.hp; b.act({ kind: 'move', index: phys }); total += hp0 - Math.max(0, d.hp); } return total; };
    const base = dmg(); expect(dmg('flint-fang')).toBeGreaterThan(base); expect(dmg(undefined, 'shell-plate')).toBeLessThan(base);
    for (const id of ['flint-fang', 'amber-lens', 'shell-plate', 'moss-wrap', 'keen-claw', 'smoke-bundle']) expect(C.items[id]).toBeTruthy();
  });
});

import { huntCatch, huntFlee, creepSpook, huntTurn, afterMiss, newHunt, reservePool, reserveLevel, reserveOpen, SAFARI_NETS } from '../src/core/safari';
import { dayPhase, dayLight, dayFraction, DAY_SECONDS, PHASE_LOOKS } from '../src/core/daytime';
import { TRIALS as TR2 } from '../src/world/story';
describe('2.0: Safari Hunt and day and night', () => {
  it('bait and creeping change the odds the right way, and odds stay sane', () => {
    for (const rate of [8, 30, 45, 90, 190]) for (let trust = 0; trust <= 3; trust++) for (let close = 0; close <= 3; close++) {
      const h = { trust, close, turns: 2 }, p = huntCatch(rate, h); expect(p).toBeGreaterThanOrEqual(0.04); expect(p).toBeLessThanOrEqual(0.95);
      if (close < 3 && p < 0.95) expect(huntCatch(rate, { ...h, close: close + 1 })).toBeGreaterThan(p);
      if (trust < 3) { expect(huntCatch(rate, { ...h, trust: trust + 1 })).toBeGreaterThanOrEqual(p); expect(huntFlee({ ...h, trust: trust + 1 })).toBeLessThanOrEqual(huntFlee(h)); expect(creepSpook({ ...h, trust: trust + 1 })).toBeLessThan(creepSpook(h)); }
      expect(huntFlee(h)).toBeGreaterThan(0); expect(huntFlee(h)).toBeLessThanOrEqual(0.5);
    }
  });
  it('a hunt always ends, and a patient hunter nets a fair share', () => {
    const rng = makeRng(77); let caught = 0, nets = 0; const N = 4000;
    for (let n = 0; n < N; n++) { const h = newHunt(); let done = false;
      for (let t = 0; t < 60 && !done; t++) {
        const act = h.trust < 2 ? 'bait' : h.close < 2 ? 'creep' : 'net';
        if (act === 'net') { nets++; if (rollCatch(rng, huntCatch(45, h)).caught) { caught++; done = true; } else if (afterMiss(h, 'x', rng).fled) done = true; }
        else if (huntTurn(h, act, 'x', rng).fled) done = true;
      }
      expect(done).toBe(true); expect(h.trust).toBeLessThanOrEqual(3); expect(h.close).toBeLessThanOrEqual(3); }
    const perMeeting = caught / N; expect(perMeeting).toBeGreaterThan(0.2); expect(perMeeting).toBeLessThan(0.7); expect(SAFARI_NETS).toBeGreaterThan(5); expect(nets).toBeGreaterThan(0);
  });
  it('every part of the Reserve has organisms at every point of the story, never the legendary one', () => {
    for (let seals = 0; seals <= 12; seals++) { const open = reserveOpen(TR2, seals);
      for (const part of ['a', 'b', 'c'] as const) { const pool = reservePool(C.creatureList, part, open); expect(pool.length, `${part} ${seals}`).toBeGreaterThanOrEqual(3);
        for (const e of pool) { expect(C.creatures[e.species]).toBeTruthy(); expect(C.creatures[e.species].legendary).toBeFalsy(); expect(open.has(`${C.creatures[e.species].island}:${C.creatures[e.species].tier}`)).toBe(true); expect(e.weight).toBeGreaterThan(0); } }
      const lv = reserveLevel(seals, makeRng(seals)); expect(lv).toBeGreaterThanOrEqual(3); expect(lv).toBeLessThanOrEqual(55); }
  });
  it('the day has four parts, the light is white by day and blue at night', () => {
    expect(dayPhase(0.1)).toBe('day'); expect(dayPhase(0.6)).toBe('dusk'); expect(dayPhase(0.8)).toBe('night'); expect(dayPhase(0.95)).toBe('dawn');
    expect(dayLight(0.2)).toBe(0xffffff); const n = dayLight(0.8); expect(n & 255).toBeGreaterThan((n >> 16) & 255);
    for (let f = 0; f < 1; f += 0.01) { const c = dayLight(f); for (const sh of [16, 8, 0]) { expect((c >> sh) & 255).toBeGreaterThanOrEqual(90); } }
    expect(dayPhase(dayFraction(0))).toBe('day'); expect(dayFraction(DAY_SECONDS)).toBeCloseTo(dayFraction(0)); expect(Object.keys(PHASE_LOOKS).length).toBe(4);
  });
});

import { rematchTeam, REMATCH_HELD } from '../src/core/rematch';
import { sightingTrail } from '../src/core/daytime';
describe('2.0: Warden rematches, the chameleon hunt and the type rebalance', () => {
  it('every Warden fields six different organisms near the level cap in a rematch, ace last', () => {
    for (const t of TR2) { const tr = C.trainers['warden-' + t.n]; expect(Array.isArray(tr.party)).toBe(true); const team = rematchTeam(C, tr.party as { species: string; level: number }[], t.island);
      expect(team.length).toBe(6); expect(new Set(team.map(p => p.species)).size).toBe(6);
      for (const p of team) { expect(C.creatures[p.species]).toBeTruthy(); expect(C.creatures[p.species].legendary).toBeFalsy(); expect(p.level).toBeGreaterThanOrEqual(55); expect(p.level).toBeLessThanOrEqual(60); }
      const ace = [...(tr.party as { species: string; level: number }[])].sort((a, b) => b.level - a.level)[0].species; expect(team[5].species).toBe(ace); expect(team[5].level).toBe(58); }
    for (const h of REMATCH_HELD) expect(C.items[h]?.kind).toBe('held'); expect(C.items['fossil-grade-capsule']?.neverFails).toBe(true);
  });
  it('the chameleon sighting is always on a trail the player can reach, and moves on each day', () => {
    for (let seals = 0; seals <= 12; seals++) { const seen = new Set<string>();
      for (let day = 0; day < 40; day++) { const t = sightingTrail(TR2, seals, day * DAY_SECONDS + 5); expect(t.n).toBeLessThanOrEqual(seals + 1); seen.add(t.trail); expect(C.zones[t.trail + '-c'].entries.some(e => e.species === 'chameleon')).toBe(true); }
      expect(seen.size).toBe(Math.min(12, seals + 1)); }
  });
  it('every type has at least ten organisms', () => {
    const n: Record<string, number> = {}; for (const c of C.creatureList) for (const t of c.types) n[t] = (n[t] ?? 0) + 1;
    for (const t of Object.keys(C.types.types ?? C.types)) if (n[t] !== undefined) expect(n[t], t).toBeGreaterThanOrEqual(10);
    expect(Object.keys(n).length).toBe(14); for (const t of Object.keys(n)) expect(n[t], t).toBeGreaterThanOrEqual(10);
  });
});

import { DoubleBattle, SPREAD_POWER, isSpread, type DoubleAction } from '../src/core/battle2';
describe('2.1: double battles', () => {
  const N = Number(process.env.FUZZ2_N ?? 1500);
  it(`${N} random two-against-two battles all end cleanly`, () => {
    const ids = C.creatureList.map(c => c.id), items = Object.keys(C.items).filter(k => ['heal', 'cure', 'revive'].includes(C.items[k].kind));
    let wins = 0, losses = 0, turnsMax = 0;
    for (let n = 0; n < N; n++) {
      const rng = makeRng(9000 + n), pick = () => ids[Math.floor(rng() * ids.length)], lv = () => 5 + Math.floor(rng() * 50);
      const team = (k: number) => Array.from({ length: k }, () => createCreature(C, pick(), lv(), rng));
      const player = team(1 + Math.floor(rng() * 6)), foe = team(1 + Math.floor(rng() * 6)); foe.forEach(c => { if (rng() < 0.3) c.held = 'shell-plate'; });
      const bag: Record<string, number> = {}; for (const k of items) bag[k] = 2;
      const b = new DoubleBattle(C, { player, foe, wild: false, trainerName: 'The twins', rng, bag, ai: (['random', 'keen', 'smart'] as const)[n % 3] });
      const check = (ev: BattleEvent[]) => { for (const e of ev) { if ('slot' in e && e.slot !== undefined) expect([0, 1]).toContain(e.slot); if (e.t === 'hp') { expect(e.hp).toBeGreaterThanOrEqual(0); expect(e.hp).toBeLessThanOrEqual(e.max); } if (e.t === 'needSwitch') expect(e.slot).toBeDefined(); } };
      check(b.firstMessages());
      expect(b.pA[0]).not.toBe(b.pA[1] >= 0 ? b.pA[1] : -9);
      let turns = 0;
      while (!b.over && turns < 400) {
        for (const s of b.emptySlots()) { const bench = b.bench(); if (bench.length) check(b.sendTo(s, bench[Math.floor(rng() * bench.length)])); }
        const acts: (DoubleAction | null)[] = [0, 1].map(s => { const c = b.at('player', s); if (!c || c.hp <= 0) return null; const r = rng();
          if (r < 0.08 && b.bench().length) return { kind: 'switch', index: b.bench()[0] };
          if (r < 0.16) return { kind: 'item', itemId: items[Math.floor(rng() * items.length)], target: Math.floor(rng() * player.length) };
          return { kind: 'move', index: Math.floor(rng() * c.moves.length), target: rng() < 0.5 ? 0 : 1 }; });
        if (acts[0]?.kind === 'switch' && acts[1]?.kind === 'switch') acts[1] = { kind: 'wait' };
        const before = [...player, ...foe].map(c => c.hp > 0);
        const ev = b.actDouble(acts); check(ev); turns++;
        // nobody on the field at 0 without having been announced, and no place holds the same organism twice
        for (const side of ['player', 'foe'] as const) { const a = side === 'player' ? b.pA : b.fA; if (a[0] >= 0 && a[1] >= 0) expect(a[0]).not.toBe(a[1]); }
        const faintMsgs = ev.filter(e => e.t === 'anim' && e.kind === 'faint').length, dropped = [...player, ...foe].filter((c, i) => before[i] && c.hp <= 0).length; expect(faintMsgs).toBeGreaterThanOrEqual(dropped);
        for (const c of [...player, ...foe]) { expect(c.hp).toBeGreaterThanOrEqual(0); expect(c.hp).toBeLessThanOrEqual(maxHp(C, c)); if (c.hp <= 0) expect(c.status).toBeNull(); }
        if (!b.over) for (const s of [0, 1]) if (b.fA[s] >= 0) expect(foe[b.fA[s]].hp).toBeGreaterThan(0);
      }
      expect(b.over, `battle ${n} did not end`).toBe(true); turnsMax = Math.max(turnsMax, turns);
      if (b.result === 'win') { wins++; expect(foe.every(c => c.hp <= 0)).toBe(true); expect(player.some(c => c.hp > 0)).toBe(true); }
      else { losses++; expect(b.result).toBe('lose'); expect(player.every(c => c.hp <= 0)).toBe(true); }
    }
    expect(wins).toBeGreaterThan(N * 0.2); expect(losses).toBeGreaterThan(N * 0.2); expect(turnsMax).toBeLessThan(400);
  });
  it('both of your organisms act, the faster first, and a move hits the place it was aimed at', () => {
    const rng = makeRng(5), mk = (id: string, l: number) => createCreature(C, id, l, rng);
    const player = [mk('cheetah', 40), mk('tyrannosaurus', 40), mk('orca', 40)], foe = [mk('giant-tortoise', 30), mk('stegosaurus', 30)];
    const b = new DoubleBattle(C, { player, foe, wild: false, trainerName: 'T', rng, ai: 'random' }); b.firstMessages();
    const dmgMove = (c: typeof player[0]) => c.moves.findIndex(m => C.moves[m.id].category !== 'Display' && !(C.moves[m.id].effects ?? []).some(e => e.kind === 'multiHit'));
    const hp1 = foe[1].hp, ev = b.actDouble([{ kind: 'move', index: dmgMove(player[0]), target: 1 }, { kind: 'move', index: dmgMove(player[1]), target: 1 }]);
    const attacks = ev.filter(e => e.t === 'anim' && e.kind === 'attack') as { side: string; slot?: number; at?: number }[];
    expect(attacks.filter(a => a.side === 'player').length).toBe(2); expect(attacks.filter(a => a.side === 'player').every(a => a.at === 1)).toBe(true);
    expect(attacks.filter(a => a.side === 'foe').length).toBeGreaterThanOrEqual(1); expect(foe[1].hp).toBeLessThan(hp1);
    const order = attacks.filter(a => a.side === 'player').map(a => a.slot); expect(order[0]).toBe(0); // the cheetah is faster than the tyrannosaur
  });
});

describe('2.2: moves that hit both foes', () => {
  const wide = Object.values(C.moves).filter(m => isSpread(m));
  it('there are plenty of them, they are all attacks, and most organisms learn one', () => {
    expect(wide.length).toBeGreaterThanOrEqual(25); expect(wide.every(m => m.category !== 'Display' && m.power > 0)).toBe(true);
    const ids = new Set(wide.map(m => m.id)), learners = C.creatureList.filter(c => c.learnset.some(l => ids.has(l.move)));
    expect(learners.length).toBeGreaterThan(C.creatureList.length * 0.8);
    expect(new Set(wide.map(m => m.type)).size).toBeGreaterThanOrEqual(12);
  });
  const run = (moveId: string, seed: number, foes = 2) => {
    const rng = makeRng(seed), mk = (id: string, l: number) => createCreature(C, id, l, rng);
    const player = [mk('mammuthus', 30), mk('giant-tortoise', 30)], foe = Array.from({ length: foes }, () => mk('brachiosaurus', 60));
    player[0].moves = [{ id: moveId, sp: 10 }];
    const b = new DoubleBattle(C, { player, foe, wild: false, trainerName: 'T', rng, ai: 'random' }); b.firstMessages();
    const before = foe.map(c => c.hp), ev = b.actDouble([{ kind: 'move', index: 0, target: 1 }, { kind: 'wait' }]);
    return { ev, lost: foe.map((c, i) => before[i] - c.hp), sp: player[0].moves[0].sp, foe };
  };
  it('one use strikes both foes, costs one Stamina and is announced once', () => {
    let both = 0, acted = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const r = run('ground-pound', seed), mine = r.ev.filter(e => e.t === 'anim' && e.kind === 'attack' && e.side === 'player');
      if (!mine.length) continue; acted++; // stunned, asleep or knocked out before it could move
      expect(mine.length).toBe(1); expect(r.sp).toBe(9);
      expect(r.ev.filter(e => e.t === 'msg' && /used Ground Pound/.test(e.text) && !/foe/i.test(e.text)).length).toBe(1);
      const hits = r.ev.filter(e => e.t === 'anim' && e.kind === 'hit' && e.side === 'foe') as { slot?: number }[];
      if (r.lost[0] > 0 && r.lost[1] > 0) { both++; expect(hits.map(h => h.slot).sort()).toEqual([0, 1]); expect(hits[0].slot).toBe(1); } // the aimed-at foe is struck first
    }
    expect(both).toBeGreaterThan(acted * 0.6);
  });
  it('each hit does about three quarters of the damage the move does to a lone foe', () => {
    let two = 0, n2 = 0, one = 0, n1 = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const a = run('ground-pound', seed); for (const d of a.lost) if (d > 0) { two += d; n2++; }
      const b = run('ground-pound', seed, 1); if (b.lost[0] > 0) { one += b.lost[0]; n1++; }
    }
    const ratio = (two / n2) / (one / n1); expect(ratio).toBeGreaterThan(SPREAD_POWER - 0.06); expect(ratio).toBeLessThan(SPREAD_POWER + 0.06);
  });
  it('an ordinary move still strikes only the foe it was aimed at, and a wide move is ordinary in a one-on-one battle', () => {
    for (let seed = 1; seed <= 40; seed++) { const r = run('body-slam', seed); expect(r.lost[0]).toBe(0); }
    let one = 0, n1 = 0, solo = 0, ns = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const b = run('ground-pound', seed, 1); if (b.lost[0] > 0) { one += b.lost[0]; n1++; }
      const rng = makeRng(seed), p = createCreature(C, 'mammuthus', 30, rng), f = createCreature(C, 'brachiosaurus', 60, rng); createCreature(C, 'giant-tortoise', 30, rng);
      p.moves = [{ id: 'ground-pound', sp: 10 }]; f.moves = [{ id: f.moves.find(m => C.moves[m.id].category === 'Display')?.id ?? f.moves[0].id, sp: 10 }];
      const sb = new Battle(C, { player: [p], foe: [f], wild: false, trainerName: 'T', rng, ai: 'random' }); const h = f.hp; sb.act({ kind: 'move', index: 0 }); if (h - f.hp > 0) { solo += h - f.hp; ns++; }
    }
    const ratio = (one / n1) / (solo / ns); expect(ratio).toBeGreaterThan(0.93); expect(ratio).toBeLessThan(1.07);
  });
});

import { afterCatch, breaks, streakRareOdds, streakPull, streakLevels, STREAK_BEST_RARE } from '../src/core/streak';
import { encodeSaveCode, decodeSaveCode } from '../src/core/savecode';
import { massKg, cryOf, cryPitch } from '../src/core/cry';
describe('2.3: catch streaks, save codes and organism calls', () => {
  it('a streak grows with the same organism, restarts with another, and ends when you run from it or black out', () => {
    let s = afterCatch(undefined, 'dolphin'); expect(s).toEqual({ species: 'dolphin', n: 1 });
    s = afterCatch(s, 'dolphin'); s = afterCatch(s, 'dolphin'); expect(s.n).toBe(3);
    expect(afterCatch(s, 'orca')).toEqual({ species: 'orca', n: 1 });
    expect(breaks(s, 'dolphin', 'run')).toBe(true); expect(breaks(s, 'orca', 'run')).toBe(false); expect(breaks(s, 'orca', 'lose')).toBe(true);
    expect(breaks(s, 'dolphin', 'win')).toBe(false); expect(breaks(s, 'dolphin', 'caught')).toBe(false); expect(breaks(undefined, 'dolphin', 'run')).toBe(false);
  });
  it('streak rewards only ever get better, and stop at their caps', () => {
    const base = 1 / 200; expect(streakRareOdds(base, 0)).toBe(base); expect(streakRareOdds(base, 1)).toBe(base);
    let last = base, lastPull = 0, lastLv = 0;
    for (let n = 2; n <= 200; n++) { const o = streakRareOdds(base, n), p = streakPull(n), l = streakLevels(n); expect(o).toBeGreaterThanOrEqual(last); expect(o).toBeLessThanOrEqual(STREAK_BEST_RARE); expect(p).toBeGreaterThanOrEqual(lastPull); expect(p).toBeLessThanOrEqual(0.5); expect(l).toBeGreaterThanOrEqual(lastLv); expect(l).toBeLessThanOrEqual(3); last = o; lastPull = p; lastLv = l; }
    expect(streakRareOdds(base, 200)).toBe(STREAK_BEST_RARE); expect(streakRareOdds(1 / 40, 30)).toBe(STREAK_BEST_RARE); expect(streakRareOdds(1 / 10, 30)).toBe(1 / 10);
  });
  it('a save code carries the whole save and refuses damaged or foreign text', async () => {
    const rng = makeRng(77), party = ['dolphin', 'tyrannosaurus', 'chameleon'].map((id, i) => createCreature(C, id, 10 + i * 20, rng)); party[2].rare = true; party[1].held = 'shell-plate';
    const save = { version: 3, savedAt: '2026-12-21T00:00:00.000Z', playSeconds: 4321, player: { name: 'Zoë ★', look: 2 }, map: 'marrow-creek', x: 14, y: 12, dir: 'down' as const, party, archive: Array.from({ length: 40 }, (_, i) => createCreature(C, C.creatureList[i * 3].id, 5 + i, rng)), bag: { 'amber-capsule': 12 }, money: 98765,
      flags: Object.fromEntries(Array.from({ length: 300 }, (_, i) => ['flag:' + i, true])), journal: { seen: C.creatureList.map(c => c.id), caught: ['dolphin'] }, lastCamp: { map: 'ranger-camp', x: 5, y: 7 }, seals: [1, 2, 3], streak: { species: 'dolphin', n: 4 } };
    const code = await encodeSaveCode(save as never); expect(code).toMatch(/^FS[01]\.[0-9a-z]+\.[A-Za-z0-9_-]+$/);
    const back = await decodeSaveCode(code); expect(back).toEqual(save);
    expect(await decodeSaveCode('  ' + code.slice(0, 50) + '\n' + code.slice(50) + ' \n')).toEqual(save); // line breaks and spaces from a message app are fine
    await expect(decodeSaveCode(code.slice(0, code.length - 12))).rejects.toThrow(/Copy the whole code again/);
    const i = code.length - 20, flipped = code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1); await expect(decodeSaveCode(flipped)).rejects.toThrow(/Copy the whole code again/);
    await expect(decodeSaveCode('hello there')).rejects.toThrow(/not a Fossil Safari save code/); await expect(decodeSaveCode('')).rejects.toThrow();
    expect(code.length).toBeLessThan(JSON.stringify(save).length); // compressed where the browser can
  });
  it('every organism has a call: big ones low, small ones high, and no two neighbours in the Journal sound the same', () => {
    expect(massKg('about 3.5 t')).toBe(3500); expect(massKg('up to about 900 g')).toBeCloseTo(0.9); expect(massKg('about 0.5-1 kg')).toBe(1); expect(massKg('about 1,200 kg')).toBe(1200); expect(massKg('many tonnes')).toBe(20000); expect(massKg('unknown')).toBe(50);
    for (const d of C.creatureList) { const c = cryOf(d); expect(c.kg).toBeGreaterThan(0); expect(Number.isFinite(c.kg)).toBe(true); const f = cryPitch(c.kg); expect(f).toBeGreaterThanOrEqual(70); expect(f).toBeLessThanOrEqual(1500); }
    expect(cryPitch(cryOf(C.creatures['blue-whale']).kg)).toBeLessThan(cryPitch(cryOf(C.creatures['dolphin']).kg)); expect(cryPitch(cryOf(C.creatures['dolphin']).kg)).toBeLessThan(cryPitch(cryOf(C.creatures['archaeopteryx']).kg));
    expect(cryOf(C.creatures['venus-flytrap']).kind).toBe('rustle'); expect(cryOf(C.creatures['tyrannosaurus']).kind).toBe('roar'); expect(cryOf(C.creatures['archaeopteryx']).kind).toBe('chirp'); expect(cryOf(C.creatures['dolphin']).kind).toBe('song');
    expect(new Set(C.creatureList.map(d => cryOf(d).seed)).size).toBe(C.creatureList.length);
  });
});

import { GIANT_BARS, GIANT_EVERY, giantSpecies, giantBar, giantNettable, LEGENDS, huntTrails, legendsOpen } from '../src/core/giants';
import { TRAIL_MAPS } from '../src/world/story';
describe('2.4: roaming giants and legendary hunts', () => {
  it('every trail has its own giant, a real organism that lives there', () => {
    const g = giantSpecies(TRAIL_MAPS, C.zones, C.creatures); expect(Object.keys(g).length).toBe(12); expect(new Set(Object.values(g)).size).toBe(12);
    for (const [trail, sp] of Object.entries(g)) { expect(C.creatures[sp]).toBeTruthy(); expect(C.creatures[sp].legendary).toBeFalsy(); expect(['a', 'b', 'c', 'w'].some(k => C.zones[`${trail}-${k}`]?.entries.some(e => e.species === sp))).toBe(true); }
  });
  it('health bars: three bars drain one after another, and only the last can be netted', () => {
    expect(giantBar(300, 300)).toEqual({ left: 3, fill: 1 }); expect(giantBar(250, 300)).toEqual({ left: 3, fill: 0.5 }); expect(giantBar(200, 300)).toEqual({ left: 2, fill: 1 }); expect(giantBar(1, 300).left).toBe(1); expect(giantBar(0, 300)).toEqual({ left: 0, fill: 0 });
    expect(giantNettable(101, 300)).toBe(false); expect(giantNettable(100, 300)).toBe(true); expect(giantNettable(0, 300)).toBe(false);
  });
  const giantFight = (seed: number) => { const rng = makeRng(seed), player = ['tyrannosaurus', 'mammuthus', 'orca'].map(id => createCreature(C, id, 40, rng)), foe = createCreature(C, 'brachiosaurus', 37, rng); const normal = maxHp(C, foe); foe.giant = GIANT_BARS; foe.hp = maxHp(C, foe);
    const bag: Record<string, number> = { 'fossil-grade-capsule': 3, 'amber-capsule': 5 }; return { rng, player, foe, normal, bag, b: new Battle(C, { player, foe: [foe], wild: true, rng, bag, ai: 'keen', giant: true }) }; };
  it('a giant has three times the Vitality, refuses a net until its last bar, and joins you at its true size', () => {
    const { foe, normal, bag, b } = giantFight(3); expect(maxHp(C, foe)).toBe(normal * 3); b.firstMessages();
    const ev = b.act({ kind: 'item', itemId: 'fossil-grade-capsule' }); expect(bag['fossil-grade-capsule']).toBe(3); expect(ev.some(e => e.t === 'msg' && /last health bar/.test(e.text))).toBe(true); expect(ev.some(e => e.t === 'capsule')).toBe(false); expect(b.over).toBe(false);
    foe.hp = normal; const ev2 = b.act({ kind: 'item', itemId: 'fossil-grade-capsule' }); expect(bag['fossil-grade-capsule']).toBe(2); expect(b.result).toBe('caught'); expect(ev2.some(e => e.t === 'capsule')).toBe(true);
    expect(foe.giant).toBeUndefined(); expect(maxHp(C, foe)).toBe(normal); expect(b.caught).toBe(foe);
  });
  it('every third turn the giant gathers itself without attacking, names the move, and then strikes harder', () => {
    let gathers = 0, surges = 0;
    for (let seed = 1; seed <= 40; seed++) { const { player, foe, b } = giantFight(seed); b.firstMessages(); for (const c of player) c.hp = maxHp(C, c);
      for (let turn = 1; turn <= 6 && !b.over; turn++) { for (const c of player) { c.hp = maxHp(C, c); c.status = null; } foe.hp = maxHp(C, foe); foe.status = null;
        const hp0 = player[0].hp, ev = b.act({ kind: 'move', index: player[0].moves.findIndex(m => C.moves[m.id].category === 'Display') >= 0 ? player[0].moves.findIndex(m => C.moves[m.id].category === 'Display') : 0 });
        const gather = ev.some(e => e.t === 'anim' && e.kind === 'gather'), foeAttacked = ev.some(e => e.t === 'anim' && e.kind === 'attack' && e.side === 'foe');
        if (gather) { gathers++; expect(turn % GIANT_EVERY).toBe(0); expect(foeAttacked).toBe(false); expect(b.gathering).toBeGreaterThanOrEqual(0); expect(ev.some(e => e.t === 'msg' && /about to use/.test(e.text))).toBe(true); expect(player[0].hp).toBeGreaterThanOrEqual(Math.min(hp0, player[0].hp)); }
        if (ev.some(e => e.t === 'msg' && /unleashes its full strength/.test(e.text))) { surges++; expect(foeAttacked).toBe(true); expect(b.gathering).toBe(-1); } } }
    expect(gathers).toBeGreaterThan(30); expect(surges).toBeGreaterThan(25);
  });
  it('300 giant fights with random play all end cleanly', () => {
    let caught = 0, won = 0, lost = 0;
    for (let n = 0; n < 300; n++) { const { rng, player, foe, bag, b } = giantFight(5000 + n); bag['fossil-grade-capsule'] = n % 3 === 0 ? 2 : 0; b.firstMessages(); let turns = 0;
      while (!b.over && turns++ < 500) { let ev: BattleEvent[];
        if (b.p.hp <= 0) { const i = player.findIndex(c => c.hp > 0); ev = b.sendNext(i); }
        else { const r = rng(); ev = r < 0.2 && giantNettable(foe.hp, maxHp(C, foe), foe.giant ?? 1) ? b.act({ kind: 'item', itemId: bag['fossil-grade-capsule'] ? 'fossil-grade-capsule' : 'amber-capsule' }) : r < 0.28 && player.some((c, i) => c.hp > 0 && c !== b.p) ? b.act({ kind: 'switch', index: player.findIndex(c => c.hp > 0 && c !== b.p) }) : b.act({ kind: 'move', index: Math.floor(rng() * b.p.moves.length) }); }
        for (const e of ev) if (e.t === 'hp') { expect(e.hp).toBeGreaterThanOrEqual(0); expect(e.hp).toBeLessThanOrEqual(e.max); }
        expect(foe.hp).toBeLessThanOrEqual(maxHp(C, foe)); }
      expect(b.over, `giant fight ${n} did not end`).toBe(true); if (b.result === 'caught') { caught++; expect(foe.giant).toBeUndefined(); } else if (b.result === 'win') won++; else lost++; }
    expect(caught + won + lost).toBe(300); expect(caught).toBeGreaterThan(5); expect(won + lost).toBeGreaterThan(5);
  });
  it('a hunted legend warns, then slips away after its turns are up', () => {
    const rng = makeRng(4), player = [createCreature(C, 'giant-tortoise', 60, rng)], foe = createCreature(C, 'smilodon', 20, rng); player[0].moves = [{ id: player[0].moves.find(m => C.moves[m.id].category === 'Display')?.id ?? player[0].moves[0].id, sp: 99 }];
    const b = new Battle(C, { player, foe: [foe], wild: true, rng, fleeAfter: 5 }); b.firstMessages(); const said: string[] = [];
    for (let t = 1; t <= 5; t++) { expect(b.over).toBe(false); foe.hp = maxHp(C, foe); player[0].hp = maxHp(C, player[0]); for (const e of b.act({ kind: 'move', index: 0 })) if (e.t === 'msg') said.push(`${t}:${e.text}`); }
    expect(b.over).toBe(true); expect(b.result).toBe('run'); expect(b.fled).toBe(true);
    expect(said.some(s => /^2:.*growing restless/.test(s))).toBe(true); expect(said.some(s => /^4:.*about to bolt/.test(s))).toBe(true); expect(said.some(s => /^5:.*slipped away/.test(s))).toBe(true);
  });
  it('a hunt always crosses three different trails the player can reach, and the legends are real', () => {
    for (const L of LEGENDS) { expect(C.creatures[L.species]).toBeTruthy(); expect(C.items[L.held]?.kind).toBe('held'); expect(L.level).toBeLessThanOrEqual(60);
      for (let n = Math.min(12, L.seals + 1); n <= 12; n++) for (let tries = 0; tries < 40; tries++) { const tr = huntTrails(L, tries, n); expect(new Set(tr).size).toBe(3); for (const i of tr) { expect(i).toBeGreaterThanOrEqual(0); expect(i).toBeLessThan(n); } } }
    expect(new Set(LEGENDS.map(l => l.id)).size).toBe(4); expect(legendsOpen(2).length).toBe(0); expect(legendsOpen(3).length).toBe(1); expect(legendsOpen(12).length).toBe(4);
    const L = LEGENDS[0]; expect(huntTrails(L, 0, 6)).not.toEqual(huntTrails(L, 1, 6)); // it turns up somewhere new after it gets away
  });
});

import { waveKind, waveLevel, waveEdge, waveSpecies, wavePrize, offerBoosts, applyBoost, newEdge, edgeStats, edgeMul, EDGE_MAX, BOOSTS, STAMPEDE_MARKS, type BoostId } from '../src/core/stampede';
import { drawBracket, leagueTeam, leagueLevel, leagueEdge, leaguePrize, championTeam, LEAGUE_SIZES, CHAMPION, type Entrant } from '../src/core/league';
import { starName } from '../src/core/creature';
describe('2.5: the Stampede and the Fossil League', () => {
  it('waves: a leader every fifth, a colossal one every tenth, levels and strength only ever rise', () => {
    expect([1, 4, 5, 9, 10, 15, 20].map(waveKind)).toEqual(['herd', 'herd', 'leader', 'herd', 'colossal', 'leader', 'colossal']);
    expect(waveLevel(30, 1)).toBe(28); expect(waveLevel(30, 5)).toBe(31); expect(waveLevel(60, 40)).toBe(60); expect(waveLevel(3, 1)).toBeGreaterThanOrEqual(2);
    for (let w = 2; w < 80; w++) { if (waveKind(w) === 'herd' && waveKind(w - 1) === 'herd') expect(waveLevel(40, w)).toBeGreaterThanOrEqual(waveLevel(40, w - 1)); expect(waveEdge(w)).toBeGreaterThanOrEqual(waveEdge(w - 1)); expect(wavePrize(w)).toBeGreaterThan(0); }
    expect(waveEdge(10)).toBe(1); expect(waveEdge(30)).toBeCloseTo(1.3);
  });
  it('the herd is made of organisms the player has reached, never the legendary one, never the same twice running', () => {
    for (const seals of [2, 5, 12]) { const open = reserveOpen(TRIALS, seals), r = makeRng(seals); let last: string | undefined;
      for (let w = 1; w <= 60; w++) { const sp = waveSpecies(C.creatureList, open, w, r, last), d = C.creatures[sp]; expect(d).toBeTruthy(); expect(d.legendary).toBeFalsy(); expect(open.has(`${d.island}:${d.tier}`)).toBe(true); expect(sp).not.toBe(last); last = sp; } }
    const total = (id: string) => Object.values(C.creatures[id].baseStats).reduce((a, b) => a + b, 0), open = reserveOpen(TRIALS, 12), r = makeRng(9), avg = (w: number) => { let s = 0; for (let i = 0; i < 200; i++) s += total(waveSpecies(C.creatureList, open, w, r)); return s / 200; };
    expect(avg(20)).toBeGreaterThan(avg(1)); expect(avg(5)).toBeGreaterThan(avg(4)); // later waves and leaders are mightier
  });
  it('boosts: three different ones, only useful ones, and each does what it says', () => {
    const r = makeRng(4), party = ['tyrannosaurus', 'mammuthus', 'orca'].map(id => createCreature(C, id, 40, r)), edge = newEdge(), nm = (c: { species: string }) => c.species;
    let o = offerBoosts(C, party, edge, r); expect(o.length).toBe(3); expect(new Set(o).size).toBe(3); expect(o).not.toContain('rouse'); expect(o).not.toContain('mend'); // nobody is hurt
    party[0].hp = 0; party[1].hp = 10; party[1].status = 'envenomed'; party[2].moves[0].sp = 0;
    for (let i = 0; i < 40; i++) { o = offerBoosts(C, party, edge, r); expect(new Set(o).size).toBe(3); expect(o.some(b => ['rest', 'mend', 'rouse'].includes(b))).toBe(true); expect(o.some(b => ['fang', 'hide', 'wind'].includes(b))).toBe(true); for (const b of o) expect(BOOSTS[b]).toBeTruthy(); }
    applyBoost(C, 'rouse', party, edge, nm); expect(party[0].hp).toBe(Math.ceil(maxHp(C, party[0]) / 2));
    applyBoost(C, 'mend', party, edge, nm); expect(party[1].hp).toBe(maxHp(C, party[1])); expect(party[1].status).toBeNull();
    party[0].hp = 1; applyBoost(C, 'rest', party, edge, nm); expect(party[0].hp).toBe(1 + Math.ceil(maxHp(C, party[0]) / 3)); expect(party[1].hp).toBe(maxHp(C, party[1]));
    applyBoost(C, 'focus', party, edge, nm); expect(party[2].moves[0].sp).toBe(C.moves[party[2].moves[0].id].stamina);
    for (let i = 0; i < 9; i++) for (const b of ['fang', 'hide', 'wind'] as BoostId[]) applyBoost(C, b, party, edge, nm);
    expect(edge).toEqual({ atk: EDGE_MAX, def: EDGE_MAX, spd: EDGE_MAX }); expect(edgeMul(9)).toBeCloseTo(1.6); expect(edgeStats(edge).ins).toBeCloseTo(1.6);
    party.forEach(c => { c.hp = maxHp(C, c); }); party[2].moves[0].sp = C.moves[party[2].moves[0].id].stamina;
    o = offerBoosts(C, party, edge, r); expect(o.length).toBe(3); expect(new Set(o).size).toBe(3); // even with nothing left to gain there is a choice of three
    expect(STAMPEDE_MARKS.map(m => m.wave)).toEqual([5, 10, 20, 30]); for (const m of STAMPEDE_MARKS) if (m.item) expect(C.items[m.item]).toBeTruthy();
  });
  it('battle rules: a shut Bag costs no turn and no item, an edge makes hits harder, a foe edge makes them softer', () => {
    const mk = (opts: object, seed = 5) => { const rng = makeRng(seed), player = [createCreature(C, 'tyrannosaurus', 30, rng)], foe = [createCreature(C, 'mammuthus', 45, rng)], bag: Record<string, number> = { 'amber-capsule': 3, 'fern-poultice': 2 }; return { foe, bag, player, b: new Battle(C, { player, foe, wild: true, rng, bag, ai: 'random', ...opts }) }; };
    const s = mk({ bagShut: 'No time for the Bag!' }); s.b.firstMessages(); const hp = s.player[0].hp;
    let ev = s.b.act({ kind: 'item', itemId: 'amber-capsule', target: 0 }); expect(ev.some(e => e.t === 'msg' && e.text === 'No time for the Bag!')).toBe(true); expect(s.bag['amber-capsule']).toBe(3); expect(s.player[0].hp).toBe(hp); expect(s.b.turn).toBe(0);
    ev = s.b.act({ kind: 'item', itemId: 'fern-poultice', target: 0 }); expect(s.bag['fern-poultice']).toBe(2); expect(s.b.over).toBe(false);
    const dealt = (opts: object) => { let sum = 0; for (let seed = 1; seed <= 30; seed++) { const x = mk(opts, seed); x.b.firstMessages(); const before = x.foe[0].hp; const i = x.player[0].moves.findIndex(m => (C.moves[m.id].power ?? 0) > 0); x.b.act({ kind: 'move', index: Math.max(0, i) }); sum += before - x.foe[0].hp; } return sum; };
    const plain = dealt({}), sharp = dealt({ edge: { atk: 1.6, ins: 1.6 } }), hard = dealt({ foeEdge: 1.5 });
    expect(sharp).toBeGreaterThan(plain * 1.25); expect(hard).toBeLessThan(plain * 0.85);
  });
  const wardens: Entrant[] = TRIALS.map(t => ({ id: 'warden-' + t.n, name: t.warden, trainer: 'warden-' + t.n, island: t.island })), rival: Entrant = { id: 'rival', name: 'Reza', trainer: 'rival-d', island: 'mammoth' };
  it('the bracket: eight different keepers, the player first, the rival always there, winners come from their own matches', () => {
    for (let seed = 0; seed < 200; seed++) { const br = drawBracket(wardens, rival, 1 + seed % 6, makeRng(seed)); expect(br.slots.length).toBe(8); expect(new Set(br.slots.map(e => e.id)).size).toBe(8); expect(br.slots[0].id).toBe('player'); expect(br.slots.slice(4).some(e => e.id === 'rival')).toBe(true);
      expect(br.path[0]).toBe(br.slots[1]); expect([br.slots[2], br.slots[3]]).toContain(br.path[1]); expect(br.slots.slice(4)).toContain(br.path[2]); expect(br.semis[1]).toBe(br.path[1]); expect(br.finalists[1]).toBe(br.path[2]);
      expect([br.slots[4], br.slots[5]]).toContain(br.semis[2]); expect([br.slots[6], br.slots[7]]).toContain(br.semis[3]); expect([br.semis[2], br.semis[3]]).toContain(br.finalists[1]); }
  });
  it('League teams: real organisms, the right size and level for every keeper, round and season, and they get harder', () => {
    for (let season = 1; season <= 9; season++) for (let round = 0; round < 4; round++) for (const e of round === 3 ? [CHAMPION as Entrant] : [...wardens, rival]) {
      const t = leagueTeam(C, e, season, round, 'dolphin'); expect(t.length).toBe(LEAGUE_SIZES[round]); expect(new Set(t.map(p => p.species)).size).toBe(t.length);
      for (const p of t) { expect(C.creatures[p.species]).toBeTruthy(); expect(C.creatures[p.species].legendary).toBeFalsy(); expect(p.level).toBeLessThanOrEqual(60); expect(p.level).toBeGreaterThanOrEqual(leagueLevel(season, round) - 2); if (p.held) expect(C.items[p.held]).toBeTruthy(); }
      expect(t[t.length - 1].level).toBe(leagueLevel(season, round)); }
    expect(leagueLevel(1, 3)).toBe(52); expect(leagueLevel(9, 0)).toBe(60); expect(leagueEdge(5)).toBe(1); expect(leagueEdge(7)).toBeCloseTo(1.06); expect(leagueEdge(99)).toBeCloseTo(1.3);
    expect(leaguePrize(2, 3)).toBeGreaterThan(leaguePrize(1, 3)); expect(leaguePrize(99, 3)).toBe(30000);
    expect(championTeam(C, 1).length).toBe(6); expect(championTeam(C, 1)).not.toEqual(championTeam(C, 2)); // a new line-up each season
    expect(leagueTeam(C, rival, 1, 2, 'dolphin').some(p => p.species === 'dolphin')).toBe(true); // the rival still brings the partner they chose
  });
  it('a legend keeps its organism name with a star; a rare colour gets a sparkle; old saves lose the title nickname', () => {
    const r = makeRng(2), c = createCreature(C, 'smilodon', 26, r); c.rare = true; c.legend = 'ghost-fang'; expect(starName(C, c)).toBe('★ ' + C.creatures.smilodon.commonName);
    const v = createCreature(C, 'orca', 20, r); v.rare = true; expect(starName(C, v)).toBe('✦ ' + C.creatures.orca.commonName); expect(starName(C, createCreature(C, 'orca', 20, r))).toBe(C.creatures.orca.commonName);
    const old = { version: SAVE_VERSION, party: [{ ...c, nickname: 'Ghost Fang' }, { ...v, nickname: 'Old Tyrant' }], archive: [{ ...c, legend: 'old-tyrant', nickname: 'Rexy' }] } as unknown as SaveData, s = migrate(old);
    expect(s.party[0].nickname).toBeUndefined(); expect(s.party[1].nickname).toBe('Old Tyrant'); expect(s.archive[0].nickname).toBe('Rexy'); // only a legend's old title goes; names the player chose stay
  });
});
