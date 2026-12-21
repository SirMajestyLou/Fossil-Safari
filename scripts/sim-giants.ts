// How hard are the roaming giants? A sensible player (always the best move, no items) brings a team from the trails reached so far.
// Run: npx tsx scripts/sim-giants.ts [runs]   env: GP (ordinary damage x), GS (surge x), TEAM (team size), LV (player level offset from the Warden's)
import { C } from '../src/core/content';
import { Battle } from '../src/core/battle';
import { createCreature, maxHp } from '../src/core/creature';
import { effectiveness, typeDamage } from '../src/core/typeChart';
import { makeRng, type Rng } from '../src/core/rng';
import { TRIALS, TRAIL_MAPS } from '../src/world/story';
import { giantSpecies, GIANT_BARS, giantLevel, GIANT_POWER, GIANT_SURGE } from '../src/core/giants';
import type { Creature } from '../src/core/types';
const RUNS = Number(process.argv[2] ?? 200), GP = Number(process.env.GP ?? GIANT_POWER), GS = Number(process.env.GS ?? GIANT_SURGE), TEAM = Number(process.env.TEAM ?? 6), LV = Number(process.env.LV ?? -1);
const score = (c: Creature, foe: Creature, id: string) => { const m = C.moves[id]; if (m.category === 'Display' || !m.power) return 0; return m.power * (m.accuracy ?? 100) / 100 * (C.creatures[c.species].types.includes(m.type) ? 1.5 : 1) * typeDamage(effectiveness(C.types, m.type, C.creatures[foe.species].types), C.rules.typeScale); };
const best = (c: Creature, foe: Creature) => { let bi = 0, bs = -1; c.moves.forEach((m, i) => { const s = m.sp > 0 ? score(c, foe, m.id) : -1; if (s > bs) { bs = s; bi = i; } }); return bi; };
const G = giantSpecies(TRAIL_MAPS, C.zones, C.creatures);
for (const t of TRIALS) {
  const pool = [...new Set(TRAIL_MAPS.slice(0, t.n).flatMap(tr => ['a', 'b', 'c', 'w'].flatMap(k => (C.zones[`${tr}-${k}`]?.entries ?? []).map(e => e.species))))].filter(s => !C.creatures[s].legendary);
  let win = 0, faints = 0, turns = 0;
  for (let n = 0; n < RUNS; n++) { const r: Rng = makeRng(n * 31 + t.n), party = Array.from({ length: Math.min(TEAM, 2 + t.n) }, () => createCreature(C, pool[Math.floor(r() * pool.length)], Math.max(3, t.level + LV - Math.floor(r() * 3)), r));
    const foe = createCreature(C, G[t.trail], giantLevel(t.n, t.level), r); foe.giant = GIANT_BARS; foe.hp = maxHp(C, foe);
    const b = new Battle(C, { player: party, foe: [foe], wild: true, rng: r, bag: {}, ai: 'keen', giant: true, giantTune: { power: GP, surge: GS } }); b.firstMessages(); let k = 0;
    while (!b.over && k++ < 400) { const ev = b.act({ kind: 'move', index: best(b.p, b.f) }); if (ev.some(e => e.t === 'needSwitch')) { faints++; let bi = -1, bs = -1; party.forEach((c, i) => { if (c.hp > 0) { const s = Math.max(...c.moves.map(m => score(c, b.f, m.id))) * c.level; if (s > bs) { bs = s; bi = i; } } }); b.sendNext(bi); } }
    if (b.result === 'win') win++; else faints++; turns += k; }
  console.log(`T${String(t.n).padStart(2)} ${G[t.trail].padEnd(20)} team ${Math.min(TEAM, 2 + t.n)}  win ${String(Math.round(win / RUNS * 100)).padStart(3)}%  fainted ${(faints / RUNS).toFixed(1)}  turns ${(turns / RUNS).toFixed(0)}`);
}
