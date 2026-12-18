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
    expect(s.version).toBe(SAVE_VERSION); expect(s.bag['amber-capsule']).toBe(5); expect(s.party).toEqual([]); expect(s.lastCamp.map).toBe('ranger-camp');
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
