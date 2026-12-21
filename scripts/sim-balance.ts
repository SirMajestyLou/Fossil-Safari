// Balance simulator: plays a plain, sensible player through all 12 Strata Trials many times and prints how hard each step is.
// Run: npx tsx scripts/sim-balance.ts [runs]
import { C } from '../src/core/content';
import { Battle, resolveLearn } from '../src/core/battle';
import { createCreature, healFull, maxHp } from '../src/core/creature';
import { effectiveness, typeDamage } from '../src/core/typeChart';
import { makeRng, type Rng } from '../src/core/rng';
import { TRIALS, wardenId } from '../src/world/story';
import type { Creature } from '../src/core/types';

const RUNS = Number(process.argv[2] ?? 60), WILD = Number(process.env.WILD ?? 9), CATCH = Number(process.env.CATCH ?? 2), SKILL = process.env.SKILL ?? 'ok';
const score = (c: Creature, foe: Creature, id: string) => { const m = C.moves[id]; if (m.category === 'Display' || !m.power) return 0; return m.power * (m.accuracy ?? 100) / 100 * (C.creatures[c.species].types.includes(m.type) ? 1.5 : 1) * typeDamage(effectiveness(C.types, m.type, C.creatures[foe.species].types), C.rules.typeScale); };
const bestMove = (c: Creature, foe: Creature, r: Rng) => { let bi = 0, bs = -1; c.moves.forEach((m, i) => { const s = m.sp > 0 ? (SKILL === 'ok' ? score(c, foe, m.id) : C.moves[m.id].power * (0.6 + r())) : -1; if (s > bs) { bs = s; bi = i; } }); return bi; };
const match = (c: Creature, foe: Creature) => Math.max(...c.moves.map(m => score(c, foe, m.id))) * c.level;
const DIFF = process.env.DIFF ?? 'normal';
function fight(party: Creature[], foes: Creature[], wild: boolean, r: Rng, id = '') {
  const tr: any = C.trainers[id], seal = tr?.seal as number | undefined, boss = !!seal || id.startsWith('rival');
  const ai = wild || DIFF === 'story' ? 'random' : boss || DIFF === 'hard' ? 'smart' : 'keen';
  const foeHeals = ai !== 'smart' || !boss ? 0 : (seal ? (seal >= 7 ? 2 : 1) : id === 'rival-1' ? 0 : 1) + (DIFF === 'hard' ? 1 : 0);
  const up = seal ? (DIFF === 'hard' ? 2 : DIFF === 'normal' ? 1 : 0) : 0; if (up) for (const f of foes) { f.level = Math.min(60, f.level + up); healFull(C, f); }
  const b = new Battle(C, { player: party, foe: foes, wild, trainerName: 'T', rng: r, bag: {}, ai, foeHeals }); b.firstMessages(); let turns = 0, faints = 0;
  while (!b.over && turns++ < 400) {
    const ev = b.act({ kind: 'move', index: bestMove(b.p, b.f, r) });
    for (const pl of b.pendingLearn.splice(0)) { const c = pl.creature, np = C.moves[pl.move].power ?? 0; let wi = -1, wp = 1e9; c.moves.forEach((m, i) => { const p = C.moves[m.id].power ?? 0; if (p < wp) { wp = p; wi = i; } }); if (np > wp) resolveLearn(C, c, pl.move, wi); }
    if (ev.some(e => e.t === 'needSwitch')) { faints++; let bi = -1, bs = -1; party.forEach((c, i) => { if (c.hp > 0) { const s = SKILL === 'ok' ? match(c, b.f) : c.level; if (s > bs) { bs = s; bi = i; } } }); b.sendNext(bi); }
  }
  return { win: b.result === 'win', turns, faints: faints + (b.result === 'lose' ? 1 : 0) };
}
const heal = (p: Creature[]) => p.forEach(c => healFull(C, c));
let heals = 0;
const stat: Record<string, { n: number; win: number; turns: number; faints: number; lv: number; foes: number }> = {};
const rec = (k: string, w: boolean, t: number, f: number, lv: number, foes: number) => { const s = (stat[k] ??= { n: 0, win: 0, turns: 0, faints: 0, lv: 0, foes: 0 }); s.n++; s.win += +w; s.turns += t; s.faints += f; s.lv += lv; s.foes += foes; };
const TL = Object.keys(C.trainers); const TRAIL_TRAINERS: Record<string, string[]> = {}; const RIVALS: Record<number, string> = { 3: 'rival-2', 6: 'rival-3', 9: 'rival-4' };
for (const t of TRIALS) { const a = t.n === 1 ? TL.indexOf('rival-1') : TL.indexOf(wardenId(t.n - 1)), b = TL.indexOf(wardenId(t.n)); TRAIL_TRAINERS[t.trail] = TL.slice(a + 1, b).slice(0, Number(process.env.OPT ?? 1) ? 4 : 3); }
const starters = C.creatureList.filter(c => (c as any).starter).map(c => c.id);
for (let run = 0; run < RUNS; run++) {
  const r = makeRng(1000 + run * 7919); const party: Creature[] = [createCreature(C, starters[run % starters.length], 5, r)];
  const top = () => Math.max(...party.map(c => c.level)), avg = () => party.reduce((s, c) => s + c.level, 0) / party.length;
  const rp = ({ dolphin: 'venus-flytrap', 'venus-flytrap': 'ghost-fungus', 'ghost-fungus': 'dolphin' } as Record<string, string>)[party[0].species]; const mk = (id: string) => { const tr: any = C.trainers[id]; return tr.party === 'counterStarter' ? [createCreature(C, rp, tr.level ?? 5, r)] : tr.party.map((p: any) => createCreature(C, p.species === '$rival' ? rp : p.species, p.level, r)); };
  const battle = (key: string, id: string) => { for (let tries = 0; tries < 6; tries++) { heal(party); const foes = mk(id); const res = fight(party, foes, false, r, id); if (tries === 0) rec(key, res.win, res.turns, res.faints, top(), foes.length); if (res.win) return; } };
  battle('rival-1', 'rival-1');
  for (const t of TRIALS) {
    const zones = ['a', 'b', 'c'].map(z => C.zones[`${t.trail}-${z}`]).filter(Boolean);
    const trainers = TRAIL_TRAINERS[t.trail] ?? []; let caught = 0;
    const wildOne = (zi: number) => { const z = zones[Math.min(zones.length - 1, zi)]; const e = z.entries[Math.floor(r() * z.entries.length)]; const lv = e.minLevel + Math.floor(r() * (e.maxLevel - e.minLevel + 1)); const foe = createCreature(C, e.species, lv, r);
      if (party.every(c => c.hp <= 0)) heal(party);
      if (caught < CATCH && !party.some(c => c.species === e.species) && r() < 0.5) { caught++; healFull(C, foe); if (party.length < 6) party.push(foe); else { let li = 1; party.forEach((c, i) => { if (i > 0 && c.level < party[li].level) li = i; }); if (party[li].level < foe.level) party[li] = foe; } return; }
      if (party.some(c => c.hp < maxHp(C, c) * 0.4)) { heal(party); heals++; }
      const lead = Math.floor(r() * party.length); if (lead > 0) [party[0], party[lead]] = [party[lead], party[0]];
      const res = fight(party, [foe], true, r); rec(`T${t.n} wild`, res.win, res.turns, res.faints, top(), 1); if (!res.win) heal(party); };
    const steps = trainers.length + 1; heal(party);
    for (let s = 0; s < steps; s++) {
      for (let w = 0; w < Math.round(WILD / steps); w++) wildOne(Math.floor(s * 3 / steps));
      if (s === Math.floor(steps / 2)) heal(party); // the medic halfway
      // lead with the lowest-level healthy party member half the time so the team levels together
      party.sort((a, b) => b.level - a.level);
      if (s < trainers.length) battle(`T${t.n} trainers`, trainers[s]);
    }
    { const rv = RIVALS[t.n]; if (rv) battle(`rival after T${t.n}`, rv); } battle(`T${t.n} WARDEN`, wardenId(t.n));
    
    rec(`T${t.n} party`, true, party.length, 0, avg(), 0);
  }
}
const order = ['T wild', 'T trainers', 'T WARDEN', 'T party'];
console.log(`runs ${RUNS}, wild battles per trail ${WILD}, catches per trail ${CATCH}, skill ${SKILL}`);
const row = (k: string) => { const s = stat[k]; if (!s) return; console.log(k.padEnd(18), k.endsWith('party') ? `size ${(s.turns / s.n).toFixed(1)} avg lv ${(s.lv / s.n).toFixed(1)}` : `first-try win ${(100 * s.win / s.n).toFixed(0).padStart(3)}%  turns/foe ${(s.turns / s.foes).toFixed(1)}  my faints ${(s.faints / s.n).toFixed(1)}  top lv ${(s.lv / s.n).toFixed(1)}  n ${s.n}`); };
console.log('heals between wild battles per run', (heals / RUNS).toFixed(1)); row('rival-1'); for (const t of TRIALS) { for (const o of order) row(o.replace('T', 'T' + t.n)); row(`rival after T${t.n}`); }
