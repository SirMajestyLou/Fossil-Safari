// How hard are the Fossil League and the Stampede? A sensible player (always the best move, no items in battle) brings six organisms.
// Run: npx tsx scripts/sim-league.ts [runs]   env: LV (team level, default 56), SEASONS (default 5), TEND (1 = a modest Bag between League rounds, 2 = a full Bag: everyone healed), SEALS (Stampede: Seals held, default 12)
import { C } from '../src/core/content';
import { Battle } from '../src/core/battle';
import { createCreature, maxHp } from '../src/core/creature';
import { effectiveness, typeDamage } from '../src/core/typeChart';
import { makeRng, type Rng } from '../src/core/rng';
import { TRIALS } from '../src/world/story';
import { reserveOpen } from '../src/core/safari';
import { drawBracket, leagueTeam, leagueEdge, leagueHeals, CHAMPION, type Entrant } from '../src/core/league';
import { waveKind, waveLevel, waveEdge, waveSpecies, offerBoosts, applyBoost, newEdge, edgeStats, type BoostId } from '../src/core/stampede';
import type { Creature } from '../src/core/types';
const RUNS = Number(process.argv[2] ?? 200), LV = Number(process.env.LV ?? 56), SEASONS = Number(process.env.SEASONS ?? 5), TEND = Number(process.env.TEND ?? 0), SEALS = Number(process.env.SEALS ?? 12);
const score = (c: Creature, foe: Creature, id: string) => { const m = C.moves[id]; if (m.category === 'Display' || !m.power) return 0; return m.power * (m.accuracy ?? 100) / 100 * (C.creatures[c.species].types.includes(m.type) ? 1.5 : 1) * typeDamage(effectiveness(C.types, m.type, C.creatures[foe.species].types), C.rules.typeScale); };
const best = (c: Creature, foe: Creature) => { let bi = 0, bs = -1; c.moves.forEach((m, i) => { const s = m.sp > 0 ? score(c, foe, m.id) : -1; if (s > bs) { bs = s; bi = i; } }); return bi; };
const total = (id: string) => Object.values(C.creatures[id].baseStats).reduce((a, b) => a + b, 0);
const strong = C.creatureList.filter(c => !c.legendary).sort((a, b) => total(b.id) - total(a.id)).slice(0, 90).map(c => c.id);
const team = (r: Rng) => Array.from({ length: 6 }, () => createCreature(C, strong[Math.floor(r() * strong.length)], LV - Math.floor(r() * 3), r));
function fight(b: Battle, party: Creature[]) { b.firstMessages(); let k = 0;
  while (!b.over && k++ < 600) { const ev = b.act({ kind: 'move', index: best(b.p, b.f) }); if (ev.some(e => e.t === 'needSwitch')) { let bi = -1, bs = -1; party.forEach((c, i) => { if (c.hp > 0) { const s = Math.max(...c.moves.map(m => score(c, b.f, m.id))) * c.level; if (s > bs) { bs = s; bi = i; } } }); if (bi < 0) break; b.sendNext(bi); } }
  return b.result === 'win'; }
const wardens: Entrant[] = TRIALS.map(t => ({ id: 'warden-' + t.n, name: t.warden, trainer: 'warden-' + t.n, island: t.island })), rival: Entrant = { id: 'rival', name: 'Reza', trainer: 'rival-d', island: 'mammoth' };
console.log(`League, team level ${LV}${TEND ? ', tending between rounds' : ''}`);
for (let season = 1; season <= SEASONS; season++) {
  const reach = [0, 0, 0, 0, 0];
  for (let n = 0; n < RUNS; n++) { const r = makeRng(n * 97 + season), party = team(r), br = drawBracket(wardens, rival, season, r), path = [...br.path, CHAMPION as Entrant]; let round = 0;
    for (; round < 4; round++) { const foe = leagueTeam(C, path[round], season, round, 'dolphin').map(p => { const c = createCreature(C, p.species, p.level, r); c.held = p.held; return c; });
      const lead = party.findIndex(c => c.hp > 0); if (lead > 0) [party[0], party[lead]] = [party[lead], party[0]];
      if (!fight(new Battle(C, { player: party, foe, wild: false, trainerName: path[round].name, rng: r, bag: {}, ai: 'smart', foeHeals: leagueHeals(season, round), foeEdge: leagueEdge(season), bagShut: 'shut' }), party)) break;
      if (TEND >= 2) party.forEach(c => { c.hp = maxHp(C, c); c.status = null; }); else if (TEND) { const down = party.find(c => c.hp <= 0); if (down) down.hp = Math.ceil(maxHp(C, down) / 2); [...party].filter(c => c.hp > 0).sort((a, b) => a.hp / maxHp(C, a) - b.hp / maxHp(C, b)).slice(0, 3).forEach(c => { c.hp = Math.min(maxHp(C, c), c.hp + 120); c.status = null; }); } }
    reach[round]++; }
  console.log(`season ${season}: out in QF ${reach[0]}  SF ${reach[1]}  F ${reach[2]}  title match ${reach[3]}  CHAMPION ${reach[4]}  (${Math.round(reach[4] / RUNS * 100)}% titles)`);
}
console.log(`Stampede, team level ${LV}, ${SEALS} Seals`);
{ const open = reserveOpen(TRIALS, SEALS), waves: number[] = [];
  for (let n = 0; n < RUNS; n++) { const r = makeRng(n * 53 + 11), party = team(r), edge = newEdge(); let wave = 0, last: string | undefined;
    for (;;) { const w = wave + 1, sp = waveSpecies(C.creatureList, open, w, r, last); last = sp; const foe = createCreature(C, sp, waveLevel(Math.max(...party.map(c => c.level)), w), r); const kind = waveKind(w); if (kind === 'colossal') { foe.giant = 2; foe.hp = maxHp(C, foe); }
      const lead = party.findIndex(c => c.hp > 0); if (lead > 0) [party[0], party[lead]] = [party[lead], party[0]];
      if (!fight(new Battle(C, { player: party, foe: [foe], wild: true, rng: r, bag: {}, ai: kind === 'herd' ? 'random' : 'keen', giant: kind === 'colossal', edge: edgeStats(edge), foeEdge: waveEdge(w), bagShut: 'shut' }), party)) break;
      wave = w; if (wave >= 200) break;
      const offer = offerBoosts(C, party, edge, r), want: BoostId[] = party.some(c => c.hp <= 0) ? ['rouse', 'mend', 'rest'] : party.some(c => c.hp > 0 && c.hp < maxHp(C, c) * 0.5) ? ['mend', 'rest', 'fang', 'hide'] : ['fang', 'hide', 'wind', 'focus', 'rest', 'mend'];
      applyBoost(C, want.find(b => offer.includes(b)) ?? offer[0], party, edge, c => c.species); }
    waves.push(wave); }
  waves.sort((a, b) => a - b); const q = (p: number) => waves[Math.floor((waves.length - 1) * p)];
  console.log(`waves cleared: worst ${q(0)}  quarter ${q(0.25)}  median ${q(0.5)}  three quarters ${q(0.75)}  best ${q(1)}   reach 5: ${Math.round(waves.filter(w => w >= 5).length / RUNS * 100)}%  10: ${Math.round(waves.filter(w => w >= 10).length / RUNS * 100)}%  20: ${Math.round(waves.filter(w => w >= 20).length / RUNS * 100)}%  30: ${Math.round(waves.filter(w => w >= 30).length / RUNS * 100)}%`); }
