// npm run content: builds content/*.json from the hand-written base files plus the roster (roster-1..3.ts).
// Re-running it is safe: it always starts again from scripts/content/base.
import fs from 'fs';
import path from 'path';
import { POOLS, SHARED_MOVES, NEW_SOURCES, STAGES, TAGS, canLearn } from './kit';
import { ROSTER_SOURCES } from './sources';
import { ROSTER_1 } from './roster-1';
import { ROSTER_2 } from './roster-2';
import { ROSTER_3 } from './roster-3';
import { ISLANDS } from '../../src/world/islands';
import { ISLAND_PEOPLE } from './people';
import type { Sp } from './types';
import type { TraitHook } from '../../src/core/types';

const root = path.resolve(import.meta.dirname, '../..');
const base = (f: string) => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'base', f), 'utf8'));
const out = (f: string, o: unknown) => fs.writeFileSync(path.join(root, 'content', f), JSON.stringify(o, null, 1) + '\n');
const slug = (s: string) => s.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ROSTER: Sp[] = [...ROSTER_1, ...ROSTER_2, ...ROSTER_3];
const PERIOD: Record<string, string> = Object.fromEntries(ISLANDS.map(i => [i.id, i.era]));
const SPAN: Record<string, [number, number]> = Object.fromEntries(ISLANDS.map(i => [i.id, i.span]));
/** Islands with two Strata Trials: their creatures are split into an early (1) and a late (2) tier. */
const TIERED = ['marrow', 'lancebank', 'mammoth'];
const baseSources = base('sources.json');
const ALL_NEW_SOURCES: Record<string, string> = { ...NEW_SOURCES, ...ROSTER_SOURCES };
const KNOWN_SOURCES = new Set<string>([...baseSources.sources.map((x: any) => x.id), ...Object.keys(ALL_NEW_SOURCES)]);
/** Plain-words time label for an age range in millions of years (boundaries rounded from the International Chronostratigraphic Chart). */
const EPOCHS: [string, number, number][] = [
  ['Cambrian', 539, 485], ['Ordovician', 485, 444], ['Silurian', 444, 419], ['Early Devonian', 419, 393], ['Middle Devonian', 393, 383], ['Late Devonian', 383, 359],
  ['Early Carboniferous', 359, 323], ['Late Carboniferous', 323, 299], ['Early Permian', 299, 273], ['Middle Permian', 273, 259], ['Late Permian', 259, 252],
  ['Early Triassic', 252, 247], ['Middle Triassic', 247, 237], ['Late Triassic', 237, 201], ['Early Jurassic', 201, 174], ['Middle Jurassic', 174, 161.5], ['Late Jurassic', 161.5, 145],
  ['Early Cretaceous', 145, 100.5], ['Late Cretaceous', 100.5, 66], ['Paleocene', 66, 56], ['Eocene', 56, 33.9], ['Oligocene', 33.9, 23], ['Miocene', 23, 5.3], ['Pliocene', 5.3, 2.6], ['Pleistocene', 2.6, 0.0117], ['today', 0.0117, -1],
];
function epochOf(ma: [number, number]): string {
  const at = (x: number, older: boolean) => EPOCHS.find(e => (older ? x <= e[1] && x > e[2] : x < e[1] && x >= e[2])) ?? EPOCHS[EPOCHS.length - 1];
  const a = at(ma[0], true), b = at(ma[1], false);
  if (a === b) return a[0];
  if (b[0] === 'today') return ma[1] === 0 ? `${a[0]} to today` : `${a[0]} to a few thousand years ago`;
  const [pa, pb] = [a[0].split(' ').pop()!, b[0].split(' ').pop()!];
  return pa === pb && EPOCHS.indexOf(b) - EPOCHS.indexOf(a) === (EPOCHS.filter(e => e[0].endsWith(pa)).length - 1) ? pa : pa === pb ? `${a[0].split(' ')[0]} to ${b[0]}` : `${a[0]} to ${b[0]}`;
}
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
// The five hand-written Morrison species keep their own early moves and gain later moves that fit their bodies.
const M1_KITS: Record<string, string[]> = { allosaurus: ['fang', 'giant'], stegosaurus: ['armor', 'browse'], camarasaurus: ['titan', 'giant'], dryosaurus: ['beak', 'swift'], ornitholestes: ['raptor', 'bite'] };
const badTags = (id: string, tags: string[]) => { if (!tags.length) errors.push(`${id}: no body-part tags`); for (const t of tags) if (!TAGS.includes(t)) errors.push(`${id}: unknown body-part tag ${t}`); };
const inSpan = (id: string, isl: string, ma: [number, number]) => { const sp = SPAN[isl]; if (!sp) { errors.push(`${id}: unknown island ${isl}`); return; } if (ma[0] > sp[0] || ma[1] < sp[1] || ma[0] < ma[1]) errors.push(`${id}: age ${ma[0]}-${ma[1]} Ma is outside ${isl} (${sp[0]}-${sp[1]} Ma)`); };
const m1: any[] = baseCreatures.map(c => {
  const kits = M1_KITS[c.id]; if (!kits) errors.push(`${c.id}: base species without kits`); badTags(c.id, c.tags); inSpan(c.id, 'marrow', c.maRange);
  const tags = new Set<string>(c.tags); const learnset = c.learnset.slice(); const known = new Set(learnset.map((l: any) => l.move));
  const SAME: Record<string, string> = { 'claw-dig': 'dig-claw', 'air-pass': 'soaring-pass', 'beak-snip': 'beak-crop', 'tail-swipe': 'tail-sweep', 'neck-reach': 'long-neck-reach', 'herd-circle': 'herd-wall', 'ground-pound': 'stomp-quake', 'hunker-down': 'shell-brace', 'water-snap': 'snapping-bite', 'serrated-bite': 'serrated-slash', 'ambush-lunge': 'ambush-charge', 'quick-bite': 'juvenile-nip', 'zigzag-run': 'quick-turn', 'clawed-grab': 'grasping-hands', 'low-graze': 'low-browse', 'mud-splash': 'mud-gulp', 'suction-draw': 'suction-gulp', 'insect-lap': 'termite-raid' };
  const extra = (kits ?? []).flatMap(k => POOLS[k]).filter(m => canLearn(m, tags) && !known.has(m) && !known.has(SAME[m])).filter((m, i, a) => a.indexOf(m) === i);
  [14, 22, 28, 34, 40, 46].forEach((lv, i) => { if (extra[i] && learnset.length < 10) learnset.push({ level: lv, move: extra[i] }); });
  learnset.sort((a: any, b: any) => a.level - b.level);
  return { ...c, learnset, island: 'marrow' };
});
const STAGE_LV = { quick: [1, 12, 26], steady: [1, 16, 32], slow: [1, 20, 38] } as const;
const sigOf: Record<string, string> = {};
const built: any[] = [];
for (const s of ROSTER) {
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
  const tagList = s.tg.split(' ').filter(Boolean); badTags(s.id, tagList);
  const tags = new Set(tagList);
  let pools = s.kit.map(k => { if (!POOLS[k]) errors.push(`${s.id}: unknown kit ${k}`); return (POOLS[k] ?? []).filter(m => canLearn(m, tags)); }).filter(p => p.length);
  if (pools.reduce((a, p) => a + p.length, 0) < 6) pools.push(POOLS.core.filter(m => canLearn(m, tags)));
  if (!pools[0] || pools[0].length < 2) pools = [[...(pools[0] ?? []), ...POOLS.core.filter(m => canLearn(m, tags) && !(pools[0] ?? []).includes(m))], ...pools.slice(1)];
  // Level 1: the weakest attack its body can do plus a display move. Later moves alternate between its kits, and attacks arrive weakest first,
  // so no newly hatched creature starts with a finishing move.
  const mv = (id: string) => moves.find(m => m.id === id);
  const eff = (id: string) => { const m = mv(id); if (!m || !m.power) return 0; const multi = (m.effects ?? []).find((e: any) => e.kind === 'multiHit'); return multi ? m.power * 3 : m.power; };
  const all = pools.flat().filter((m, i, a) => a.indexOf(m) === i);
  const attacks = all.filter(m => eff(m) > 0).sort((x, y) => eff(x) - eff(y));
  if (!attacks.length || eff(attacks[0]) > 60) attacks.unshift('tackle-rush');
  const first = attacks[0];
  const second = pools[0].find(m => m !== first && !eff(m)) ?? all.find(m => m !== first && !eff(m)) ?? attacks[1];
  const learn: { level: number; move: string }[] = [{ level: 1, move: first }, { level: 1, move: second }];
  const used = new Set([first, second]);
  const order: string[] = []; const idx = pools.map(() => 0);
  for (let round = 0; round < 8; round++) for (let p = 0; p < pools.length; p++) { while (idx[p] < pools[p].length && used.has(pools[p][idx[p]])) idx[p]++; if (idx[p] < pools[p].length) { const m = pools[p][idx[p]++]; if (!used.has(m)) { used.add(m); order.push(m); } } }
  const picked = order.slice(0, 8);
  const byPower = picked.filter(m => eff(m) > 0).sort((x, y) => eff(x) - eff(y)), shows = picked.filter(m => !eff(m));
  const queue = picked.map(m => (eff(m) > 0 ? byPower.shift()! : shows.shift()!));
  const levels = [5, 9, 13, 20, 26, 33, 40, 47];
  const sigLevel = lv[1] + 2;
  queue.slice(0, levels.length).forEach((m, i) => learn.push({ level: levels[i], move: m }));
  learn.push({ level: sigLevel, move: sigId });
  learn.sort((a, b) => a.level - b.level);
  const bst = s.bs.reduce((a, b) => a + b, 0);
  const names = STAGES[s.stg]; if (!names) errors.push(`${s.id}: unknown stage set ${s.stg}`);
  for (const id of [...s.src, ...ssrc]) if (!KNOWN_SOURCES.has(id)) errors.push(`${s.id}: unknown source ${id}`);
  inSpan(s.id, s.isl, s.ma);
  if (!s.cn) errors.push(`${s.id}: no everyday name`);
  if (TIERED.includes(s.isl) && !s.tier) errors.push(`${s.id}: ${s.isl} creatures need tier 1 or 2`);
  built.push({
    id: s.id, number: 0, commonName: s.cn, genus: s.g, ...(s.sp ? { species: s.sp } : {}), nameMeaning: s.mean, clade: s.clade, period: PERIOD[s.isl], epoch: s.ep ?? epochOf(s.ma), maRange: s.ma,
    formation: s.fm, length: s.len, mass: s.mass, diet: s.diet, types: s.ty,
    baseStats: { hp: s.bs[0], atk: s.bs[1], def: s.bs[2], ins: s.bs[3], res: s.bs[4], spd: s.bs[5] }, trait: traitId,
    catchRate: s.cr, xpYield: Math.round(bst / 5.5), growthRate: s.gr,
    stages: (names ?? []).map((n, i) => ({ name: n, minLevel: lv[i], sprite: `${s.id}-${i}` })),
    learnset: learn, fact: s.fact, sourceIds: [...new Set(s.src)], starter: false, simplifiedLineage: false, island: s.isl, tier: s.tier ?? 1, habitat: s.hab, tags: tagList, ...(s.cont ? { contested: s.cont } : {}),
  });
}
// Field Journal numbers follow the story: the early home island, the older islands in time order, the late home island (the Grand Trial coast), then onward to the Ice Age.
const STORY: [string, number][] = [['marrow', 1], ['cambria', 1], ['devonia', 1], ['coalmire', 1], ['redbed', 1], ['dunewater', 1], ['marrow', 2], ['lancebank', 1], ['lancebank', 2], ['oilshale', 1], ['mammoth', 1], ['mammoth', 2]];
const creatures: any[] = [];
for (const [isl, tier] of STORY) for (const c of [...m1, ...built]) if (c.island === isl && c.tier === tier) creatures.push({ ...c, number: creatures.length + 1 });
if (creatures.length !== m1.length + built.length) errors.push('some creatures are on no story step (check island and tier)');
{ const ids = creatures.map(c => c.id); for (const id of ids) if (ids.indexOf(id) !== ids.lastIndexOf(id)) errors.push(`duplicate creature id ${id}`); }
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
// only moves that some creature learns are shipped
const learned = new Set(creatures.flatMap(c => c.learnset.map((l: any) => l.move)));
const finalMoves = moves.filter(m => learned.has(m.id));

// ---------- sources ----------
const usedSources = new Set<string>([...creatures.flatMap(c => c.sourceIds), ...finalMoves.flatMap(m => m.sourceIds)]);
const sources = { ...baseSources, sources: [...baseSources.sources, ...Object.entries(ALL_NEW_SOURCES).filter(([id]) => !baseSources.sources.some((s: any) => s.id === id)).map(([id, citation]) => ({ id, citation }))].filter((s: any) => usedSources.has(s.id)) };

// ---------- items ----------
const items = base('items.json');
items.items.push(
  { id: 'horsetail-tonic', name: 'Horsetail Tonic', kind: 'heal', price: 900, heal: 120, description: 'Restores 120 Vitality.' },
  { id: 'ginkgo-draught', name: 'Ginkgo Draught', kind: 'heal', price: 2000, heal: 999, description: 'Restores all Vitality.' },
);

// ---------- encounters, trainers, dialogue ----------
const enc = base('encounters.json');
const trainers = base('trainers.json');
const dialogue = base('dialogue.json');
const byIsland = (id: string) => creatures.filter(c => c.island === id);
// home island: the Morrison additions live in a conifer grove near the ferry dock
enc.zones['basin-grove'] = { name: 'Conifer grove', rate: 0.12, entries: [
  { species: 'camptosaurus', minLevel: 5, maxLevel: 8, weight: 22 }, { species: 'compsognathus', minLevel: 5, maxLevel: 8, weight: 22 },
  { species: 'archaeopteryx', minLevel: 6, maxLevel: 8, weight: 14 }, { species: 'rhamphorhynchus', minLevel: 6, maxLevel: 8, weight: 14 },
  { species: 'gargoyleosaurus', minLevel: 6, maxLevel: 9, weight: 10 }, { species: 'ceratosaurus', minLevel: 7, maxLevel: 9, weight: 6 },
  { species: 'diplodocus', minLevel: 7, maxLevel: 10, weight: 5 }, { species: 'apatosaurus', minLevel: 7, maxLevel: 10, weight: 4 },
  { species: 'brachiosaurus', minLevel: 8, maxLevel: 10, weight: 2 }, { species: 'torvosaurus', minLevel: 8, maxLevel: 10, weight: 1 } ] };
const lvl = (isl: string) => ISLANDS.find(i => i.id === isl)!.levels.split('-').map(Number);
const W = (c: any) => Math.max(1, Math.round(c.catchRate / 12));
const ZONE_NAMES: Record<string, [string, string, string]> = {
  cambria: ['Stromatolite shallows', 'Sponge reef', 'Deep reef'], devonia: ['Reef shallows', 'Early forest', 'Lagoon deeps'],
  coalmire: ['Coal swamp pools', 'Club moss forest', 'Fern brake'], redbed: ['Drying lake', 'Red plains', 'Seed fern stand'],
  dunewater: ['Oasis lagoon', 'Dune scrub', 'Conifer wash'], lancebank: ['Inland sea shore', 'Magnolia woods', 'Flood plain'],
  oilshale: ['Messel lake', 'Palm forest', 'Riverbank'], mammoth: ['Frozen lakeshore', 'Steppe grassland', 'Tundra'],
};
for (const isl of ISLANDS) {
  if (isl.id === 'marrow') continue;
  const [lo, hi] = lvl(isl.id); const sp = byIsland(isl.id);
  const wet = sp.filter(c => c.types.includes('Aquatic') || /Filter|Fish/.test(c.diet) || c.types.includes('Mire'));
  const dry = sp.filter(c => !wet.includes(c));
  const big = (c: any) => c.catchRate <= 30;
  const z = ZONE_NAMES[isl.id];
  const zone = (list: any[], extraLo = 0) => list.map(c => ({ species: c.id, minLevel: Math.min(hi, lo + extraLo + (big(c) ? 3 : 0)), maxLevel: Math.min(hi, lo + extraLo + (big(c) ? 6 : 4)), weight: W(c) }));
  enc.zones[`${isl.id}-wet`] = { name: z[0], rate: 0.12, bg: `battle-${isl.id}`, entries: zone(wet.length ? wet : sp) };
  enc.zones[`${isl.id}-dry`] = { name: z[1], rate: 0.12, bg: `battle-${isl.id}`, entries: zone(dry.length ? dry : sp) };
  enc.zones[`${isl.id}-deep`] = { name: z[2], rate: 0.1, bg: `battle-${isl.id}`, entries: zone(sp, Math.max(0, hi - lo - 5)) };
  const P = ISLAND_PEOPLE[isl.id];
  P.trainers.forEach((t, i) => {
    const party = t.party.map(([species, d]) => ({ species, level: Math.min(hi + 2, lo + d) }));
    for (const p of party) if (!creatures.some(c => c.id === p.species)) errors.push(`${t.id}: unknown species ${p.species}`);
    trainers.trainers.push({ id: t.id, name: t.name, title: t.title, sprite: t.sprite, reward: 60 * (lo + 4) * (i + 1), bg: `battle-${isl.id}`, party, intro: `${t.id}-intro`, defeat: `${t.id}-lose`, victory: `${t.id}-win` });
    dialogue.scripts[`${t.id}-intro`] = [{ say: t.intro, speaker: `${t.title} ${t.name}` }];
    dialogue.scripts[`${t.id}-lose`] = [{ say: t.lose, speaker: `${t.title} ${t.name}` }];
    dialogue.scripts[`${t.id}-win`] = [{ say: t.win, speaker: `${t.title} ${t.name}` }];
    dialogue.scripts[`${t.id}-after`] = [{ say: t.after, speaker: `${t.title} ${t.name}` }];
  });
  dialogue.scripts[`sign-${isl.id}`] = [{ say: P.sign }];
  dialogue.scripts[`ranger-${isl.id}`] = [{ say: P.ranger, speaker: `Ranger ${P.rangerName}` }, { heal: true }, { say: 'All rested. Their Stamina is full again.', speaker: `Ranger ${P.rangerName}` }];
  dialogue.scripts[`shop-${isl.id}`] = [{ say: 'Outfitter Post. Supplies for the crossing.', speaker: 'Outfitter' }, { shop: ['amber-capsule', 'resin-capsule', 'copal-capsule', 'fern-poultice', 'cycad-salve', 'horsetail-tonic', 'ginkgo-draught', 'clay-wrap'] }];
  dialogue.scripts[`ferry-${isl.id}`] = [{ say: 'All aboard the rift ferry! Where to?', speaker: `Captain ${P.captain}` }, { ferry: true }];
  P.locals.forEach((l, i) => { dialogue.scripts[`local-${isl.id}-${i}`] = [{ say: l.line, speaker: l.name }]; });
}
// home island ferry and new grove locals
dialogue.scripts['sign-ferry'] = [{ say: 'RIFT FERRY DOCK. Crossings to every era island, from the Cambrian seas to the Ice Age steppe.' }, { say: 'Each island is from one slice of time only. Check the level range before you sail.' }];
dialogue.scripts['ferry-marrow'] = [{ say: 'All aboard the rift ferry! Where to?', speaker: 'Captain Ode' }, { ferry: true }];
dialogue.scripts['ferry-marrow-locked'] = [{ say: 'The rift is rough out there. Come back once you have a partner creature.', speaker: 'Captain Ode' }];
dialogue.scripts['grove-watcher'] = [{ say: 'The conifer grove by the dock is where the big sauropods come to feed. Tread lightly!', speaker: 'Birdwatcher' }];
dialogue.scripts['outfitter'][1].shop = ['amber-capsule', 'resin-capsule', 'fern-poultice', 'cycad-salve', 'horsetail-tonic', 'clay-wrap'];

if (errors.length) { console.error('Content generation failed:\n  ' + errors.join('\n  ')); process.exit(1); }
out('creatures.json', { creatures }); out('moves.json', { _comment: baseMoves._comment, moves: finalMoves }); out('traits.json', { traits: finalTraits });
out('sources.json', sources); out('items.json', items); out('encounters.json', enc); out('trainers.json', trainers); out('dialogue.json', dialogue);
console.log(`content built: ${creatures.length} creatures, ${finalMoves.length} moves, ${finalTraits.length} abilities, ${Object.keys(enc.zones).length} zones, ${trainers.trainers.length} trainers`);
