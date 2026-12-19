// npm run content: builds content/*.json from the Milestone 1 base files plus the round-2 roster.
// Re-running it is safe: it always starts again from scripts/content/base.
import fs from 'fs';
import path from 'path';
import { POOLS, SHARED_MOVES, NEW_SOURCES, STAGES, T, canLearn } from './kit';
import { SPEC } from '../art/species';
import { ROSTER_SOURCES } from './sources';
import { ROSTER_1 } from './roster-1';
import { ROSTER_2 } from './roster-2';
import { ISLANDS } from '../../src/world/islands';
import { buildWorld } from './world';
import type { Sp } from './types';
import type { TraitHook } from '../../src/core/types';

const root = path.resolve(import.meta.dirname, '../..');
const base = (f: string) => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'base', f), 'utf8'));
const out = (f: string, o: unknown) => fs.writeFileSync(path.join(root, 'content', f), JSON.stringify(o, null, 1) + '\n');
const slug = (s: string) => s.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ROSTER: Sp[] = [...ROSTER_1, ...ROSTER_2];
const PERIOD: Record<string, string> = Object.fromEntries(ISLANDS.map(i => [i.id, i.era]));
const errors: string[] = [];

// ---------- traits ----------
const STAT: Record<string, string> = { atk: 'Attack', def: 'Defense', ins: 'Instinct', res: 'Resilience', spd: 'Speed', acc: 'accuracy', eva: 'evasion' };
const pct = (m: number) => Math.round(Math.abs(m - 1) * 100);
const frac = (t: number) => (t > 0.49 && t < 0.51 ? 'half' : t > 0.33 && t < 0.34 ? 'a third' : t > 0.39 && t < 0.41 ? '40%' : t > 0.29 && t < 0.31 ? '30%' : Math.round(t * 100) + '%');
function mechanic(h: TraitHook): string {
  switch (h.kind) {
    case 'statMul': return `${STAT[h.stat]} is ${pct(h.mul)}% higher.`;
    case 'lowHpStatMul': return `${STAT[h.stat]} x${h.mul} below ${frac(h.threshold)} Vitality.`;
    case 'damageTakenMul': return `Takes ${pct(h.mul)}% less ${h.category} damage.`;
    case 'typeDamageTakenMul': return `Takes ${pct(h.mul)}% less damage from ${h.type} moves.`;
    case 'critMul': return `Critical hits are ${h.mul}x as likely.`;
    case 'critImmune': return 'Immune to critical hits.';
    case 'endTurnHeal': return `Recovers ${Math.round(h.fraction * 100)}% Vitality each turn.`;
    case 'contactRecoil': return `Contact moves cost the attacker ${Math.round(h.fraction * 100)}% Vitality.`;
    case 'alwaysFlee': return 'Always escapes from wild battles.';
    case 'typePowerMul': return `${h.type} moves hit ${pct(h.mul)}% harder.`;
    case 'lowHpTypePowerMul': return `${h.type} moves hit ${pct(h.mul)}% harder below ${frac(h.threshold)} Vitality.`;
    case 'categoryPowerMul': return `${h.category} moves hit ${pct(h.mul)}% harder.`;
    case 'statusImmune': return `Can't be ${h.status}.`;
    case 'contactStatus': return `Attackers that touch it may become ${h.status} (${Math.round(h.chance * 100)}%).`;
    case 'onEntryStage': return h.target === 'self' ? `${h.delta > 1 ? 'Sharply raises' : 'Raises'} its ${STAT[h.stat]} on entering battle.` : `Lowers the foe's ${STAT[h.stat]} on entering battle.`;
    case 'drainOnHit': return `Heals ${Math.round(h.fraction * 100)}% of the damage it deals.`;
    case 'survivor': return 'At full Vitality, survives any single hit.';
    case 'superEffectiveTakenMul': return `Takes ${pct(h.mul)}% less from super-effective moves.`;
    case 'accuracyMul': return `Its moves are ${pct(h.mul)}% more accurate.`;
    case 'firstStrikeMul': return `Hits ${pct(h.mul)}% harder when it moves first.`;
    case 'statusPowerMul': return `Hits ${pct(h.mul)}% harder on a foe with a status problem.`;
    case 'finisherMul': return `Hits ${pct(h.mul)}% harder on a foe below ${frac(h.threshold)} Vitality.`;
    case 'secondaryChanceMul': return `Move side effects are ${h.mul}x as likely.`;
    case 'hitStage': return `When hit, ${Math.round(h.chance * 100)}% chance to raise its ${STAT[h.stat]}.`;
    case 'multiHitMax': return 'Multi-hit moves always hit the most times.';
  }
}
const baseTraits = base('traits.json').traits as { id: string; name: string; description: string; hook: TraitHook }[];
const traits = baseTraits.map(t => ({ ...t, description: `${t.description.split(':')[0]}: ${mechanic(t.hook)}` }));
// Harpactognathus used to share Hollow Bones with Allosaurus; every creature now has its own ability.
traits.push({ id: 'crested-snout', name: 'Crested Snout', description: `A bony crest on its snout: ${mechanic(T.pw('Sky', 1.2))}`, hook: T.pw('Sky', 1.2) });

// ---------- moves ----------
const baseMoves = base('moves.json');
const moves: any[] = [...baseMoves.moves];
const have = new Set(moves.map(m => m.id));
const EV = { F: 'Fossil evidence', S: 'Strong inference', C: 'Contested hypothesis' } as const;
for (const r of SHARED_MOVES) {
  const [id, name, type, category, power, accuracy, stamina, contact, effects, ev, note, sourceIds, priority] = r;
  if (have.has(id)) { errors.push(`shared move ${id} already exists`); continue; }
  moves.push({ id, name, type, category, power, accuracy, stamina, ...(priority ? { priority } : {}), ...(contact ? { contact } : {}), ...(effects ? { effects } : {}), evidence: EV[ev], note, sourceIds }); have.add(id);
}
for (const [k, ids] of Object.entries(POOLS)) for (const id of ids) if (!have.has(id)) errors.push(`pool ${k} uses unknown move ${id}`);

// ---------- creatures ----------
const baseCreatures = base('creatures.json').creatures as any[];
// The 10 Milestone 1 species keep their own early moves and gain later moves that fit their bodies.
const M1_GROW: Record<string, [string[], string]> = {
  allosaurus: [['fang', 'giant'], 'jaws teeth legs tail claws'], stegosaurus: [['armor', 'browse'], 'beak legs tail herb armor'],
  camarasaurus: [['titan', 'giant'], 'jaws teeth legs tail neck herb'], dryosaurus: [['beak', 'swift'], 'beak legs tail herb grind'],
  ornitholestes: [['raptor', 'bite'], 'jaws teeth legs tail claws feathers'], fruitafossor: [['digger', 'forage'], 'jaws teeth legs tail claws fur'],
  harpactognathus: [['sky', 'bite'], 'jaws teeth wings flies tail'], glyptops: [['shell', 'aquatic'], 'beak jaws legs swims shell armor'],
  potamoceratodus: [['aquatic', 'burrow'], 'jaws swims tail fins'], equisetites: [['flora'], 'plant'],
};
const creatures: any[] = baseCreatures.map(c => {
  const [kits, tg] = M1_GROW[c.id]; const tags = new Set(tg.split(' ')); const learnset = c.learnset.slice(); const known = new Set(learnset.map((l: any) => l.move));
  const SAME: Record<string, string> = { 'claw-dig': 'dig-claw', 'air-pass': 'soaring-pass', 'beak-snip': 'beak-crop', 'tail-swipe': 'tail-sweep', 'neck-reach': 'long-neck-reach', 'herd-circle': 'herd-wall', 'ground-pound': 'stomp-quake', 'hunker-down': 'shell-brace', 'water-snap': 'snapping-bite', 'serrated-bite': 'serrated-slash', 'ambush-lunge': 'ambush-charge', 'quick-bite': 'juvenile-nip', 'zigzag-run': 'quick-turn', 'clawed-grab': 'grasping-hands', 'low-graze': 'low-browse', 'mud-splash': 'mud-gulp', 'suction-draw': 'suction-gulp', 'insect-lap': 'termite-raid' };
  const extra = kits.flatMap(k => POOLS[k]).filter(m => canLearn(m, tags) && !known.has(m) && !known.has(SAME[m])).filter((m, i, a) => a.indexOf(m) === i);
  [14, 22, 28, 34, 40, 46].forEach((lv, i) => { if (extra[i] && learnset.length < 10) learnset.push({ level: lv, move: extra[i] }); });
  learnset.sort((a: any, b: any) => a.level - b.level);
  return { ...c, learnset, island: 'marrow', trait: c.id === 'harpactognathus' ? 'crested-snout' : c.trait };
});
const STAGE_LV = { quick: [1, 12, 26], steady: [1, 16, 32], slow: [1, 20, 38] } as const;
const ISLAND_ORDER = ['marrow', 'cambria', 'devonia', 'coalmire', 'redbed', 'dunewater', 'lancebank', 'oilshale', 'mammoth'];
const ordered = [...ROSTER].sort((a, b) => ISLAND_ORDER.indexOf(a.isl) - ISLAND_ORDER.indexOf(b.isl));
let num = creatures.length;
const sigOf: Record<string, string> = {};
for (const s of ordered) {
  num++;
  const traitId = slug(s.tr[0]);
  if (traits.some(t => t.id === traitId)) errors.push(`${s.id}: trait id ${traitId} already used`);
  traits.push({ id: traitId, name: s.tr[0], description: `${s.tr[1]}: ${mechanic(s.tr[2])}`, hook: s.tr[2] });
  const [sname, stype, scat, spow, sacc, ssp, scontact, seff, sev, snote, ssrc] = s.sig;
  const sigId = slug(sname);
  if (have.has(sigId)) errors.push(`${s.id}: signature move id ${sigId} already used`);
  moves.push({ id: sigId, name: sname, type: stype, category: scat, power: scat === 'Display' ? 0 : spow, accuracy: sacc, stamina: ssp, ...(scontact ? { contact: true } : {}), ...(seff ? { effects: seff } : {}), evidence: EV[sev], note: snote, sourceIds: ssrc, signature: s.id });
  have.add(sigId); sigOf[s.id] = sigId;
  // learnset: two level-1 moves from the main kit, then alternate kits, signature at the juvenile stage
  const lv = STAGE_LV[s.gr];
  const spec = SPEC[s.id]; if (!spec?.tg) errors.push(`${s.id}: no art tags`);
  const tags = new Set((spec?.tg ?? '').split(' ').filter(Boolean));
  let pools = s.kit.map(k => { if (!POOLS[k]) errors.push(`${s.id}: unknown kit ${k}`); return (POOLS[k] ?? []).filter(m => canLearn(m, tags)); }).filter(p => p.length);
  if (pools.reduce((a, p) => a + p.length, 0) < 6) pools.push(POOLS.core.filter(m => canLearn(m, tags)));
  if (!pools[0] || pools[0].length < 2) pools = [[...(pools[0] ?? []), ...POOLS.core.filter(m => canLearn(m, tags) && !(pools[0] ?? []).includes(m))], ...pools.slice(1)];
  let main = pools[0];
  // make sure a newly hatched creature has at least one move that does damage
  const pw = (id: string) => moves.find(m => m.id === id)?.power ?? 0;
  if (!pw(main[0]) && !pw(main[1])) { const all = pools.flat(); const dm = all.find(m => pw(m) > 0); if (dm) { pools = pools.map(p => p.filter(m => m !== dm)); pools[0].splice(1, 0, dm); main = pools[0]; } }
  const learn: { level: number; move: string }[] = [{ level: 1, move: main[0] }, { level: 1, move: main[1] }];
  const used = new Set([main[0], main[1]]);
  const queue: string[] = []; const idx = pools.map((_, i) => (i === 0 ? 2 : 0));
  for (let round = 0; round < 8; round++) for (let p = 0; p < pools.length; p++) { while (idx[p] < pools[p].length && used.has(pools[p][idx[p]])) idx[p]++; if (idx[p] < pools[p].length) { const m = pools[p][idx[p]++]; if (!used.has(m)) { used.add(m); queue.push(m); } } }
  const levels = [5, 9, 13, 20, 26, 33, 40, 47];
  const sigLevel = lv[1] + 2;
  queue.slice(0, levels.length).forEach((m, i) => learn.push({ level: levels[i], move: m }));
  learn.push({ level: sigLevel, move: sigId });
  learn.sort((a, b) => a.level - b.level);
  const bst = s.bs.reduce((a, b) => a + b, 0);
  const names = STAGES[s.stg]; if (!names) errors.push(`${s.id}: unknown stage set ${s.stg}`);
  for (const id of [...s.src, ...ssrc]) if (!NEW_SOURCES[id] && !ROSTER_SOURCES[id] && !base('sources.json').sources.some((x: any) => x.id === id)) errors.push(`${s.id}: unknown source ${id}`);
  if (!PERIOD[s.isl]) errors.push(`${s.id}: unknown island ${s.isl}`);
  creatures.push({
    id: s.id, number: num, genus: s.g, ...(s.sp ? { species: s.sp } : {}), nameMeaning: s.mean, clade: s.clade, period: PERIOD[s.isl], maRange: s.ma,
    formation: s.fm, length: s.len, mass: s.mass, diet: s.diet, types: s.ty,
    baseStats: { hp: s.bs[0], atk: s.bs[1], def: s.bs[2], ins: s.bs[3], res: s.bs[4], spd: s.bs[5] }, trait: traitId,
    catchRate: s.cr, xpYield: Math.round(bst / 5.5), growthRate: s.gr,
    stages: names.map((n, i) => ({ name: n, minLevel: lv[i], sprite: `${s.id}-${i}` })),
    learnset: learn, fact: s.fact, sourceIds: [...new Set(s.src)], starter: false, simplifiedLineage: false, island: s.isl, ...(s.cont ? { contested: s.cont } : {}),
  });
}
// every creature must have its own ability, both by name and by what it does
{
  const seen = new Map<string, string>();
  for (const c of creatures) {
    const t = traits.find(x => x.id === c.trait)!; const key = JSON.stringify(t.hook);
    if (seen.has(key)) errors.push(`${c.id} and ${seen.get(key)} have the same ability effect ${key}`); else seen.set(key, c.id);
  }
  const ids = creatures.map(c => c.trait); if (new Set(ids).size !== ids.length) errors.push('two creatures share a trait id');
}
const usedTraits = new Set(creatures.map(c => c.trait));
const finalTraits = traits.filter(t => usedTraits.has(t.id));

// ---------- sources ----------
const sources = base('sources.json');
for (const [id, citation] of Object.entries({ ...NEW_SOURCES, ...ROSTER_SOURCES })) if (!sources.sources.some((s: any) => s.id === id)) sources.sources.push({ id, citation });

// ---------- items, encounters, trainers, dialogue: the story half lives in ./world.ts ----------
const items = base('items.json');
const enc = base('encounters.json');
const trainers = base('trainers.json');
const dialogue = base('dialogue.json');
// true era facts for locals and signs come from the roster (scripts/content/island-facts.ts) when it provides them
let ISLAND_FACTS: Record<string, { sign: string; facts: string[] }> | undefined;
try { ISLAND_FACTS = (await import('./island-facts' as string)).ISLAND_FACTS; } catch { ISLAND_FACTS = undefined; }
buildWorld({ creatures, enc, trainers, dialogue, errors, facts: ISLAND_FACTS });

if (errors.length) { console.error('Content generation failed:\n  ' + errors.join('\n  ')); process.exit(1); }
out('creatures.json', { creatures }); out('moves.json', { _comment: baseMoves._comment, moves }); out('traits.json', { traits: finalTraits });
out('sources.json', sources); out('items.json', items); out('encounters.json', enc); out('trainers.json', trainers); out('dialogue.json', dialogue);
console.log(`content built: ${creatures.length} creatures, ${moves.length} moves, ${finalTraits.length} abilities, ${Object.keys(enc.zones).length} zones, ${trainers.trainers.length} trainers`);
