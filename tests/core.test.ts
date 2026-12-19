import { describe, it, expect } from 'vitest';
import fs from 'fs'; import os from 'os'; import path from 'path';
import { C } from '../src/core/content';
import { computeDamage } from '../src/core/damage';
import { effectiveness } from '../src/core/typeChart';
import { catchChance, rollCatch } from '../src/core/catch';
import { migrate, readSlot, writeSlot, memoryStorage, exportSave, importSave, SAVE_VERSION, type SaveData } from '../src/core/save';
import { validateContent, validateMaps } from '../src/core/validate';
import { createCreature, gainXp, stageOf, maxHp, nameOf } from '../src/core/creature';
import { Battle } from '../src/core/battle';
import { makeRng } from '../src/core/rng';
import { ISLANDS } from '../src/world/islands';
import { MOVE_NEEDS, canLearn } from '../scripts/content/kit';
import { ISLAND_FACTS } from '../scripts/content/island-facts';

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

describe('roster of 150 real animals', () => {
  // the agreed ids, island by island (briefs/COMMON.md)
  const AGREED: Record<string, string> = {
    cambria: 'anomalocaris olenoides hallucigenia opabinia wiwaxia pikaia marrella',
    devonia: 'dunkleosteus tiktaalik ichthyostega acanthostega jaekelopterus cladoselache bothriolepis eusthenopteron agoniatites',
    coalmire: 'meganeura arthropleura pulmonoscorpius hylonomus tullimonstrum edestus stethacanthus megarachne crassigyrinus',
    redbed: 'dimetrodon edaphosaurus inostrancevia helicoprion diplocaulus scutosaurus moschops lystrosaurus eryops estemmenosuchus cotylorhynchus',
    dunewater: 'coelophysis eoraptor herrerasaurus plateosaurus postosuchus desmatosuchus placerias nothosaurus shonisaurus tanystropheus eudimorphodon cynognathus mastodonsaurus',
    marrow: 'allosaurus stegosaurus camarasaurus dryosaurus ornitholestes brachiosaurus diplodocus apatosaurus brontosaurus ceratosaurus torvosaurus camptosaurus gargoyleosaurus archaeopteryx compsognathus rhamphorhynchus dilophosaurus megalosaurus kentrosaurus pterodactylus dimorphodon ichthyosaurus plesiosaurus liopleurodon mamenchisaurus yangchuanosaurus',
    lancebank: 'tyrannosaurus triceratops velociraptor ankylosaurus spinosaurus giganotosaurus carnotaurus deinonychus utahraptor therizinosaurus gallimimus oviraptor iguanodon parasaurolophus edmontosaurus maiasaura pachycephalosaurus styracosaurus protoceratops argentinosaurus pteranodon quetzalcoatlus mosasaurus elasmosaurus archelon deinosuchus sarcosuchus microraptor baryonyx struthiomimus albertosaurus',
    oilshale: 'otodus titanoboa basilosaurus paraceratherium gastornis andrewsarchus uintatherium phorusrhacos daeodon eohippus deinotherium platybelodon alligator megacerops ambulocetus hyaenodon chalicotherium moeritherium',
    mammoth: 'mammuthus mammut palaeoloxodon smilodon homotherium panthera polar-bear cave-bear arctodus coelodonta elasmotherium megaloceros aenocyon megatherium glyptodon doedicurus castoroides diprotodon thylacoleo varanus dinornis teratornis macrauchenia gigantopithecus bison procoptodon',
  };
  it('has exactly the 150 agreed animals, each on its agreed island', () => {
    expect(C.creatureList.length).toBe(150);
    for (const [isl, ids] of Object.entries(AGREED)) expect(C.creatureList.filter(c => c.island === isl).map(c => c.id).sort(), isl).toEqual(ids.split(' ').sort());
    expect(new Set(C.creatureList.map(c => c.id)).size).toBe(150);
  });
  it('numbers them 1-150 in story order, each with its own ability and ability effect', () => {
    expect(C.creatureList.map(c => c.number)).toEqual(Array.from({ length: 150 }, (_, i) => i + 1));
    expect(new Set(C.creatureList.map(c => c.trait)).size).toBe(150);
    expect(new Set(C.creatureList.map(c => C.traits[c.trait].name)).size).toBe(150);
    expect(new Set(C.creatureList.map(c => JSON.stringify(C.traits[c.trait].hook))).size).toBe(150);
    const step = (c: { island: string; tier: number }) => ['marrow1', 'cambria1', 'devonia1', 'coalmire1', 'redbed1', 'dunewater1', 'marrow2', 'lancebank1', 'lancebank2', 'oilshale1', 'mammoth1', 'mammoth2'].indexOf(c.island + c.tier);
    const steps = C.creatureList.map(step); expect(steps.every(s => s >= 0)).toBe(true); expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(C.creatureList.slice(0, 3).map(c => c.id)).toEqual(['allosaurus', 'stegosaurus', 'camarasaurus']); expect(C.creatureList.filter(c => c.starter).length).toBe(3);
  });
  it('gives every creature an everyday name, a scientific name, a tier, a habitat and body-part tags', () => {
    for (const c of C.creatureList) {
      expect(c.commonName.trim().length, c.id).toBeGreaterThan(2); expect(c.genus, c.id).toMatch(/^[A-Z][a-z]+$/); expect(c.epoch.length, c.id).toBeGreaterThan(3);
      expect([1, 2], c.id).toContain(c.tier); expect(['land', 'water', 'air', 'shore'], c.id).toContain(c.habitat); expect(c.tags.length, c.id).toBeGreaterThan(0);
      expect(c.nameMeaning.length, c.id).toBeGreaterThan(2); expect(c.fact.length, c.id).toBeGreaterThan(20); expect(c.sourceIds.length, c.id).toBeGreaterThan(0);
      expect(c.length, c.id).toMatch(/^about /); expect(c.mass, c.id).toMatch(/^about /);
    }
    expect(nameOf(C, createCreature(C, 'mammuthus', 5, makeRng(1)))).toBe('Woolly Mammoth');
    expect(nameOf(C, { ...createCreature(C, 'otodus', 5, makeRng(1)), nickname: 'Meg' })).toBe('Meg');
    const cn = (id: string) => C.creatures[id].commonName;
    expect([cn('tyrannosaurus'), cn('smilodon'), cn('otodus'), cn('olenoides'), cn('polar-bear'), cn('stegosaurus')]).toEqual(['Tyrannosaurus rex', 'Sabre-tooth Cat', 'Megalodon', 'Trilobite', 'Polar Bear', 'Stegosaurus']);
    expect(new Set(C.creatureList.map(c => c.commonName)).size).toBe(150);
  });
  it('splits the two-trial islands into tiers and keeps single-trial islands at tier 1', () => {
    const n = (isl: string, t: number) => C.creatureList.filter(c => c.island === isl && c.tier === t).length;
    expect([n('marrow', 1), n('marrow', 2)]).toEqual([12, 14]); expect([n('lancebank', 1), n('lancebank', 2)]).toEqual([16, 15]); expect([n('mammoth', 1), n('mammoth', 2)]).toEqual([13, 13]);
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
    expect(C.creatureList.filter(c => c.learnset.some(l => l.move === 'trunk-slap')).map(c => c.id).sort()).toEqual(['deinotherium', 'mammut', 'mammuthus', 'palaeoloxodon', 'platybelodon']);
    expect(has('titanoboa', 'constrict') && has('procoptodon', 'big-foot-kick') && has('gigantopithecus', 'hand-swat') && has('polar-bear', 'paw-swipe') && has('phorusrhacos', 'stomp-kick')).toBe(true);
  });
  it('keeps every island era-correct: each animal lived inside its island time span', () => {
    for (const c of C.creatureList) {
      const isl = ISLANDS.find(i => i.id === c.island)!; expect(isl, c.id).toBeTruthy();
      expect(c.period, c.id).toBe(isl.era);
      expect(c.maRange[0], c.id).toBeGreaterThanOrEqual(c.maRange[1]);
      expect(c.maRange[0], c.id).toBeLessThanOrEqual(isl.span[0]); expect(c.maRange[1], c.id).toBeGreaterThanOrEqual(isl.span[1]);
    }
    for (const z of Object.values(C.zones)) { const isl = new Set(z.entries.map(e => C.creatures[e.species].island)); expect(isl.size, z.name).toBe(1); }
  });
  it('keeps base stats and catch rates in a sensible range', () => {
    for (const c of C.creatureList) {
      const bst = Object.values(c.baseStats).reduce((a, b) => a + b, 0);
      expect(bst, c.id).toBeGreaterThanOrEqual(250); expect(bst, c.id).toBeLessThanOrEqual(520);
      expect(c.catchRate, c.id).toBeGreaterThanOrEqual(5); expect(c.catchRate, c.id).toBeLessThanOrEqual(255);
    }
    const bst = (id: string) => Object.values(C.creatures[id].baseStats).reduce((a, b) => a + b, 0);
    expect(bst('otodus')).toBeGreaterThan(bst('compsognathus') + 150); expect(C.creatures.tyrannosaurus.catchRate).toBeLessThan(C.creatures.eohippus.catchRate);
    expect(new Set(C.creatureList.flatMap(c => c.types)).size).toBeGreaterThanOrEqual(12);
  });
  it('has no plants, no invented names and no leftovers from the old roster', () => {
    for (const id of ['fruitafossor', 'harpactognathus', 'glyptops', 'potamoceratodus', 'equisetites', 'lepidodendron', 'archaeanthus', 'vauxia', 'prototaxites']) expect(C.creatures[id], id).toBeUndefined();
    for (const c of C.creatureList) { expect(c.diet, c.id).not.toMatch(/Makes its own food/); for (const s of c.sourceIds) expect(C.sources[s], `${c.id} ${s}`).toBeTruthy(); }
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
      const p = createCreature(C, c.id, 20, r), f = createCreature(C, C.creatureList[(c.number * 7) % 150].id, 20, r);
      const b = new Battle(C, { player: [p], foe: [f], wild: true, rng: r, bag: {} });
      let n = 0; while (!b.over && n++ < 300) b.act({ kind: 'move', index: n % p.moves.length });
      expect(b.over, c.id).toBe(true);
    }
  });
});
