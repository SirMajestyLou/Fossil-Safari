// npm run content: builds content/*.json from the hand-written base files plus the roster (roster-1..3.ts).
// Re-running it is safe: it always starts again from scripts/content/base.
import fs from 'fs';
import path from 'path';
import { POOLS, SHARED_MOVES, NEW_SOURCES, STAGES, TAGS, canLearn } from './kit';
import { ROSTER_SOURCES } from './sources';
import { ROSTER_1 } from './roster-1';
import { ROSTER_2 } from './roster-2';
import { ROSTER_3 } from './roster-3';
import { ROSTER_4A, SOURCES_4 } from './roster-4a';
import { ROSTER_4B } from './roster-4b';
import { ROSTER_4C } from './roster-4c';
import { ROSTER_5 } from './roster-5';
import { CUT } from './cut';
import { ISLANDS } from '../../src/world/islands';
import { buildWorld } from './world';
import type { Sp } from './types';
import type { TraitHook } from '../../src/core/types';

const root = path.resolve(import.meta.dirname, '../..');
/** Battle balance: the roster writes each animal's stats true to its size and power, which leaves the giants about 1.7 times as strong as the small ones.
 *  That made early partners useless late in the story. Stats are pulled part of the way toward the middle (the order of strength never changes),
 *  and the three starters get a small partner bonus so the first friend can stay on the team to the end. */
const BAL = { mid: 420, keep: Number(process.env.BAL_KEEP ?? 0.5), starter: 1, starterTotal: 420 };
function balanced(bs: number[], starter: boolean) {
  const t = bs.reduce((a, b) => a + b, 0), f = (BAL.mid + (t - BAL.mid) * BAL.keep) / t * (starter ? BAL.starter : 1), v = bs.map(x => Math.max(20, Math.round(x * f)));
  return { hp: v[0], atk: v[1], def: v[2], ins: v[3], res: v[4], spd: v[5] };
}
/** 0.6.0 realistic power: the player asked that strength follow nature ("a rabbit won't eat a T. rex"). An organism's stat total is set from its real
 *  adult body mass on a log scale, plus a bonus for real weapons (a predator's bite, venom). The shape of its stats (fast, tough, ...) is kept.
 *  Plants and fungi cannot use their bulk to fight, so their mass counts for less. Roughly: 1 kg 385, 100 kg 427, 1 t 448, 10 t 469, 100 t 490. */
export function massKg(m: string): number | null {
  const t = m.toLowerCase().replace(/,/g, '');
  const w: [RegExp, number][] = [[/thousands of tonnes/, 3e6], [/more than 1000 t/, 1e6], [/many tonnes|several tonnes/, 5000], [/hundreds of kilograms/, 300], [/tens of kilograms/, 30], [/several kilograms|a few kilograms/, 4], [/a few grams/, 0.003], [/milligram/, 0.00001], [/almost nothing/, 0.001]];
  for (const [re, v] of w) if (re.test(t)) return v;
  const all = [...t.matchAll(/(\d+(?:\.\d+)?)(?:\s*-\s*(\d+(?:\.\d+)?))?\s*(t|kg|g|mg)\b/g)]; if (!all.length) return null;
  const [, a, b, u] = all[0], n = b ? (Number(a) + Number(b)) / 2 : Number(a); return n * ({ t: 1000, kg: 1, g: 0.001, mg: 0.000001 } as Record<string, number>)[u];
}
function mightTotal(c: any): number | null {
  const kg = massKg(String(c.mass ?? '')); if (kg == null) return null;
  const sessile = (c.tags ?? []).some((t: string) => t === 'roots' || t === 'spores');
  let total = 385 + 21 * Math.max(-2, Math.min(5.2, Math.log10(kg))) * (sessile ? 0.45 : 1);
  if (c.types.includes('Fang')) total += 12; if (c.types.includes('Poison')) total += 14; if (sessile) total += 18;
  return Math.round(Math.max(350, Math.min(505, total)));
}
const base = (f: string) => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'base', f), 'utf8'));
const out = (f: string, o: unknown) => fs.writeFileSync(path.join(root, 'content', f), JSON.stringify(o, null, 1) + '\n');
const slug = (s: string) => s.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ROSTER: Sp[] = [...ROSTER_1, ...ROSTER_2, ...ROSTER_3, ...ROSTER_4A, ...ROSTER_4B, ...ROSTER_4C, ...ROSTER_5].filter(s => !CUT.has(s.id));
// 2.0 type rebalance: Fire, Fungus and Primordial had too few members to build a team around (6, 6 and 4). Each now has ten:
// sun-baked desert and savanna animals carry Fire, living fossils carry Primordial, and trees and litter feeders that live joined
// with fungi carry Fungus. Most swaps take a second type from the overfull Titan, Armor and Water groups.
const TYPE_2_0: Record<string, [string, string]> = {
  lion: ['Fang', 'Fire'], 'red-kangaroo': ['Swift', 'Fire'], 'spotted-hyena': ['Fang', 'Fire'], ostrich: ['Swift', 'Fire'],
  'tree-fern': ['Plant', 'Primordial'], plesiosaurus: ['Water', 'Primordial'], 'horseshoe-crab': ['Armor', 'Primordial'], nautilus: ['Water', 'Primordial'], 'monkey-puzzle': ['Plant', 'Primordial'], 'scale-tree': ['Plant', 'Primordial'],
  'english-oak': ['Plant', 'Fungus'], 'strangler-fig': ['Plant', 'Fungus'], 'coast-redwood': ['Plant', 'Fungus'], arthropleura: ['Bug', 'Fungus'],
};
for (const [id, ty] of Object.entries(TYPE_2_0)) { const sp = ROSTER.find(x => x.id === id); if (!sp) throw new Error(`type rebalance: no organism ${id}`); (sp as { ty: string[] }).ty = ty; }
const PERIOD: Record<string, string> = Object.fromEntries(ISLANDS.map(i => [i.id, i.era]));
const SPAN: Record<string, [number, number]> = Object.fromEntries(ISLANDS.map(i => [i.id, i.span]));
/** Islands with two Strata Trials: their creatures are split into an early (1) and a late (2) tier. */
const TIERED = ['marrow', 'lancebank', 'mammoth'];
const baseSources = base('sources.json');
const ALL_NEW_SOURCES: Record<string, string> = { ...NEW_SOURCES, ...ROSTER_SOURCES, ...SOURCES_4 };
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
const baseCreatures = (base('creatures.json').creatures as any[]).filter(c => !CUT.has(c.id));
// The five hand-written Morrison species keep their own early moves and gain later moves that fit their bodies.
const M1_KITS: Record<string, string[]> = { allosaurus: ['fang', 'giant'], stegosaurus: ['armor', 'browse'], dryosaurus: ['beak', 'swift'], ornitholestes: ['raptor', 'bite'] };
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
  const levels = [4, 8, 13, 19, 26, 34, 43, 52]; // weakest moves first, the strongest arrive near the level cap of 60
  const sigLevel = lv[1] + 2;
  queue.slice(0, levels.length).forEach((m, i) => learn.push({ level: levels[i], move: m }));
  learn.push({ level: sigLevel, move: sigId });
  learn.sort((a, b) => a.level - b.level);
  const bst = s.bs.reduce((a, b) => a + b, 0);
  const names = STAGES[s.stg]; if (!names) errors.push(`${s.id}: unknown stage set ${s.stg}`);
  for (const id of [...s.src, ...ssrc]) if (!KNOWN_SOURCES.has(id)) errors.push(`${s.id}: unknown source ${id}`);
  if (!s.live) inSpan(s.id, s.isl, s.ma);
  if (!s.cn) errors.push(`${s.id}: no everyday name`);
  if (TIERED.includes(s.isl) && !s.tier) errors.push(`${s.id}: ${s.isl} creatures need tier 1 or 2`);
  built.push({
    id: s.id, number: 0, commonName: s.cn, genus: s.g, ...(s.sp ? { species: s.sp } : {}), nameMeaning: s.mean, clade: s.clade, period: s.live ? 'Today' : PERIOD[s.isl], epoch: s.live ?? s.ep ?? epochOf(s.ma), maRange: s.ma,
    formation: s.fm, length: s.len, mass: s.mass, diet: s.diet, types: s.ty,
    baseStats: balanced(s.bs, false), trait: traitId,
    catchRate: s.cr, xpYield: Math.round(bst / 5.5), growthRate: s.gr,
    stages: (names ?? []).map((n, i) => ({ name: n, minLevel: lv[i], sprite: `${s.id}-${i}` })),
    learnset: learn, fact: s.fact, sourceIds: [...new Set(s.src)], starter: false, simplifiedLineage: false, island: s.isl, tier: s.tier ?? 1, habitat: s.hab, tags: tagList, ...(s.cont ? { contested: s.cont } : {}),
  });
}
// Field Journal numbers follow the story: the early home island, the older islands in time order, the late home island (the Grand Trial coast), then onward to the Ice Age.
const STORY: [string, number][] = [['marrow', 1], ['cambria', 1], ['devonia', 1], ['coalmire', 1], ['redbed', 1], ['dunewater', 1], ['marrow', 2], ['lancebank', 1], ['lancebank', 2], ['oilshale', 1], ['mammoth', 1], ['mammoth', 2]];
const creatures: any[] = [];
// The three partners offered at the Field Station: famous Late Jurassic animals of the Morrison Formation. They open the Journal, grow up on the same
// schedule, live on the first trail and carry the partner bonus. (Camarasaurus, then Brachiosaurus, was the third partner; in 0.4.0 the player asked for the Woolly Mammoth instead. It is an Ice Age animal, far from the Jurassic pair in time: the professor says so when offering it.)
// 2.0: the player asked for the three partners to be an animal, a plant and a fungus. Each beats the next: the dolphin beats the
// fungus, the fungus beats the flytrap, the flytrap beats the dolphin. The old three now live wild on their own islands.
const STARTERS = ['dolphin', 'venus-flytrap', 'ghost-fungus'];
/** 0.6.0: number 151, the legendary chameleon the player asked for. It is the rarest organism: it is in no trainer's team and no normal wild list, only a faint chance deep in each trail. */
const LEGEND = 'chameleon';
{ const all = [...m1, ...built], raw = (c: any) => [c.baseStats.hp, c.baseStats.atk, c.baseStats.def, c.baseStats.ins, c.baseStats.res, c.baseStats.spd];
  for (const c of m1) c.baseStats = balanced(raw(c), false);
  for (const c of all) { c.starter = STARTERS.includes(c.id); }
  for (const c of all) { const want = c.id === LEGEND ? null : mightTotal(c); if (want == null) continue; const cur = raw(c).reduce((x: number, y: number) => x + y, 0), f = want / cur; for (const k of Object.keys(c.baseStats)) c.baseStats[k] = Math.max(20, Math.round(c.baseStats[k] * f)); c.xpYield = Math.round(want / 5.5); }
  for (const id of STARTERS) { const c = all.find(x => x.id === id); if (!c) { errors.push(`starter ${id} is not in the roster`); continue; }
    c.tier = 1; c.growthRate = 'steady'; c.catchRate = 45; c.stages.forEach((st: any, i: number) => (st.minLevel = [1, 12, 30][i])); const f = BAL.starterTotal / Object.values(c.baseStats as Record<string, number>).reduce((x, y) => x + y, 0); for (const k of Object.keys(c.baseStats)) c.baseStats[k] = Math.round(c.baseStats[k] * f); }
  const rank = (c: any) => { const i = STARTERS.indexOf(c.id); return i < 0 ? 9 : i; }; const sorted = [...all].sort((a, b) => rank(a) - rank(b)); m1.length = 0; built.length = 0; built.push(...sorted); }
for (const c of built) if (c.starter) creatures.push({ ...c, number: creatures.length + 1 }); // the three partners open the Journal, wherever they live
for (const [isl, tier] of STORY) for (const c of [...m1, ...built]) if (!c.starter && c.id !== LEGEND && c.island === isl && c.tier === tier) creatures.push({ ...c, number: creatures.length + 1 });
{ const c = built.find(x => x.id === LEGEND); if (c) creatures.push({ ...c, legendary: true, number: creatures.length + 1 }); else errors.push('the legendary chameleon is missing'); }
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

// ---------- items, encounters, trainers, dialogue: the story half lives in ./world.ts ----------
const items = base('items.json');
const enc = base('encounters.json');
const trainers = base('trainers.json');
const dialogue = base('dialogue.json');
// true era facts for locals and signs come from the roster (scripts/content/island-facts.ts) when it provides them
let ISLAND_FACTS: Record<string, { sign: string; facts: string[] }> | undefined;
try { ISLAND_FACTS = (await import('./island-facts' as string)).ISLAND_FACTS; } catch { ISLAND_FACTS = undefined; }
// 0.5.0: island people only talk about organisms that still live on their island. Lines about removed animals are dropped,
// and the new living animals, plants and fungi add their own Journal fact.
if (ISLAND_FACTS) {
  const gone = [...ROSTER_1, ...ROSTER_2, ...ROSTER_3].filter(r => CUT.has(r.id)).flatMap(r => [r.cn, r.g]).concat(['Dryosaurus', 'Ornitholestes', 'Megalania', 'Steppe bison', 'steppe bison']);
  const mentions = (line: string, n: string) => new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i').test(line);
  for (const [isl, F] of Object.entries(ISLAND_FACTS)) {
    const kept = F.facts.filter(l => !gone.some(n => mentions(l, n)));
    const fresh = [...ROSTER_4A, ...ROSTER_4B, ...ROSTER_4C, ...ROSTER_5].filter(r => r.isl === isl).map(r => r.fact.split(/(?<=[.!?])\s/)[0]).filter(l => l.length <= 140);
    ISLAND_FACTS[isl] = { sign: F.sign, facts: [...kept, ...fresh] };
  }
}
buildWorld({ creatures, enc, trainers, dialogue, errors, facts: ISLAND_FACTS, items });

if (errors.length) { console.error('Content generation failed:\n  ' + errors.join('\n  ')); process.exit(1); }
// 1.3: plain move names a ten-year-old reads at a glance (ids, and the facts in each note, stay as they were)
const PLAIN: Record<string, string> = { 'lacrimal-display': 'Fierce Glare', 'juvenile-nip': 'Nip', thagomizer: 'Tail Spikes', enroll: 'Roll Up', 'chelicera-crush': 'Fang Crush', 'raptorial-grasp': 'Claw Snatch', amatoxin: 'Deadly Toxin',
  'compound-gaze': 'Wide Gaze', 'plate-flush': 'Plate Flare', 'low-browse': 'Leaf Snack', 'low-graze': 'Graze', 'cambrian-burst': 'Ancient Burst', 'lobe-fin-drift': 'Fin Drift', 'bootlace-spread': 'Root Spread', 'mycelium-mend': 'Fungus Mend',
  'guillotine-jaw': 'Blade Jaw', 'dome-tuck': 'Shell Tuck', 'tail-prop': 'Tail Stand', 'fin-push-up': 'Fin Shove', 'suction-draw': 'Suck In', 'filter-sweep': 'Filter Gulp', 'grasp-spines': 'Spine Grab', 'primal-grasp': 'Ancient Grab', 'ancient-pulse': 'Ancient Pulse',
  'sun-warmed-rush': 'Sun Rush', 'canopy-crane': 'Treetop Reach', 'whip-crack-tail': 'Whip Tail', 'many-leg-roll': 'Leg Roll', 'upside-down-roots': 'Root Burst', 'thumb-spike-jab': 'Spike Jab', 'den-guard-swipe': 'Guard Swipe', 'high-voltage-shock': 'Shock' };
for (const m of finalMoves as any[]) if (PLAIN[m.id]) m.name = PLAIN[m.id];
for (const id of Object.keys(PLAIN)) if (!(finalMoves as any[]).some(m => m.id === id)) throw new Error('PLAIN: no move ' + id);
// 2.2: wide moves strike both opponents in a double battle (each hit at three quarters power); in a one-on-one fight they are ordinary moves
const SPREAD = ['tail-sweep', 'tail-swipe', 'pollen-cloud', 'gust-flap', 'wing-buffet', 'spore-storm', 'spore-puff', 'poison-spray', 'scorching-sand', 'thermal-surge', 'ground-pound', 'herd-stampede', 'heavy-step', 'mud-splash', 'mud-slam',
  'tusk-sweep', 'blizzard-charge', 'cold-snap', 'ancient-pulse', 'cambrian-burst', 'jet-burst', 'tidal-lunge', 'flipper-surge', 'timber-fall', 'swarm-rush', 'double-kick', 'stomp-kick', 'sickle-slash', 'serrated-slash', 'paw-swipe', 'crest-call'];
for (const id of SPREAD) { const m = (finalMoves as any[]).find(x => x.id === id); if (!m || m.category === 'Display') throw new Error('SPREAD: no attacking move ' + id); m.effects = [...(m.effects ?? []), { kind: 'spread' }]; }
// 1.3: every starter has a third choice by level 6 (Stegosaurus learned its healing snack at 7)
{ const st = (creatures as any[]).find(c => c.id === 'stegosaurus'), l = st?.learnset.find((x: any) => x.move === 'low-browse'); if (l) l.level = 5; st?.learnset.sort((a: any, b: any) => a.level - b.level); }
out('creatures.json', { creatures }); out('moves.json', { _comment: baseMoves._comment, moves: finalMoves }); out('traits.json', { traits: finalTraits });
out('sources.json', sources); out('items.json', items); out('encounters.json', enc); out('trainers.json', trainers); out('dialogue.json', dialogue);
console.log(`content built: ${creatures.length} creatures, ${finalMoves.length} moves, ${finalTraits.length} abilities, ${Object.keys(enc.zones).length} zones, ${trainers.trainers.length} trainers`);
