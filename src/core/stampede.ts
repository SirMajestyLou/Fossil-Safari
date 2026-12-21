// 2.5 The Stampede. An endless run at the Strata Reserve: the herds come one after another and nobody heals you in between.
// After every wave the keeper offers three boosts and you take one. Every fifth wave is led by a Herd Leader, every tenth by a
// colossal one with two health bars. The run ends when your team is down or you walk away; the best wave reached is kept.
// Pure rules here so tests can check them; the screens are in OverworldScene.
import type { Creature, CreatureDef } from './types';
import type { Content } from './content';
import type { Rng } from './rng';
import { maxHp } from './creature';

/** Seals needed before the keeper opens the Stampede. */
export const STAMPEDE_SEALS = 2;
export const STAMPEDE_FEE = 200;
export type WaveKind = 'herd' | 'leader' | 'colossal';
export const waveKind = (wave: number): WaveKind => (wave % 10 === 0 ? 'colossal' : wave % 5 === 0 ? 'leader' : 'herd');
/** The herd starts two levels under your strongest organism and gains a level every third wave. Leaders stand two above the herd. */
export function waveLevel(top: number, wave: number): number {
  const base = Math.max(3, top - 2) + Math.floor((wave - 1) / 3);
  return Math.max(2, Math.min(60, base + (waveKind(wave) === 'herd' ? 0 : 2)));
}
/** Past the tenth wave the herd also hits and holds harder: 1.5% a wave, without end. This is what makes every run finish. */
export const waveEdge = (wave: number) => 1 + Math.max(0, wave - 10) * 0.015;
const total = (c: CreatureDef) => Object.values(c.baseStats).reduce((a, b) => a + b, 0);
/** Which organism leads wave `wave`. Early waves draw from the weaker half of what the player has reached; the window slides up
 *  to the mightiest. Leaders come from the top quarter, colossal ones are the very strongest. Never the same kind twice running. */
export function waveSpecies(list: CreatureDef[], open: Set<string>, wave: number, r: Rng, last?: string): string {
  let ok = list.filter(c => !c.legendary && open.has(`${c.island}:${c.tier}`)).sort((a, b) => total(a) - total(b) || a.id.localeCompare(b.id));
  if (ok.length < 4) ok = list.filter(c => !c.legendary).sort((a, b) => total(a) - total(b) || a.id.localeCompare(b.id));
  const n = ok.length, kind = waveKind(wave);
  let lo: number, hi: number;
  if (kind === 'colossal') { lo = Math.max(0, n - 4); hi = n; }
  else if (kind === 'leader') { lo = Math.floor(n * 0.75); hi = n; }
  else { const mid = Math.min(0.85, 0.25 + wave * 0.03); lo = Math.floor(n * Math.max(0, mid - 0.25)); hi = Math.ceil(n * Math.min(1, mid + 0.2)); }
  const pick = ok.slice(lo, Math.max(lo + 1, hi)).filter(c => c.id !== last);
  const use = pick.length ? pick : ok;
  return use[Math.floor(r() * use.length)].id;
}

export type BoostId = 'rest' | 'mend' | 'rouse' | 'focus' | 'fang' | 'hide' | 'wind';
export interface Edge { atk: number; def: number; spd: number }
export const newEdge = (): Edge => ({ atk: 0, def: 0, spd: 0 });
/** Each step of an edge is worth this much; five steps at most. */
export const EDGE_STEP = 0.12, EDGE_MAX = 5;
export const edgeMul = (steps: number) => 1 + EDGE_STEP * Math.min(EDGE_MAX, Math.max(0, steps));
export const BOOSTS: Record<BoostId, { name: string; /** the menu line */ short: string; text: string }> = {
  rest: { name: 'Rest', short: 'Rest: everyone heals a third', text: 'Everyone standing regains a third of their health.' },
  mend: { name: 'Mend', short: 'Mend: fully heal the most hurt', text: 'Your most hurt organism is fully healed and cured.' },
  rouse: { name: 'Rouse', short: 'Rouse: one fainted gets back up', text: 'One fainted organism gets back up at half health.' },
  focus: { name: 'Focus', short: 'Focus: restore all Stamina', text: 'All Stamina is restored for the whole team.' },
  fang: { name: 'Sharpen', short: 'Sharpen: hit 12% harder', text: 'Your team hits 12% harder for the rest of the run.' },
  hide: { name: 'Toughen', short: 'Toughen: take hits 12% better', text: 'Your team takes hits 12% better for the rest of the run.' },
  wind: { name: 'Quicken', short: 'Quicken: 12% faster', text: 'Your team is 12% faster for the rest of the run.' },
};
const hurt = (C: Content, c: Creature) => 1 - c.hp / maxHp(C, c);
/** Three different boosts to choose from. Only ones that would do something are offered; one mends when anyone is hurt,
 *  and one is a lasting edge while any edge has room to grow. */
export function offerBoosts(C: Content, party: Creature[], edge: Edge, r: Rng): BoostId[] {
  const alive = party.filter(c => c.hp > 0), down = party.filter(c => c.hp <= 0);
  const heal: BoostId[] = []; if (alive.some(c => hurt(C, c) > 0.05)) heal.push('rest', 'mend'); if (down.length) heal.push('rouse');
  const edges: BoostId[] = []; if (edge.atk < EDGE_MAX) edges.push('fang'); if (edge.def < EDGE_MAX) edges.push('hide'); if (edge.spd < EDGE_MAX) edges.push('wind');
  const other: BoostId[] = []; if (alive.some(c => c.moves.some(m => m.sp < (C.moves[m.id]?.stamina ?? 0)))) other.push('focus');
  const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const out: BoostId[] = []; const H = shuffle(heal), E = shuffle(edges);
  if (H.length) out.push(H.shift()!); if (E.length) out.push(E.shift()!);
  for (const b of shuffle([...H, ...E, ...other])) if (out.length < 3) out.push(b);
  for (const b of ['fang', 'hide', 'wind', 'rest', 'focus'] as BoostId[]) if (out.length < 3 && !out.includes(b)) out.push(b); // only when nearly nothing is useful
  return out;
}
/** Apply a boost. Returns the line to show. */
export function applyBoost(C: Content, id: BoostId, party: Creature[], edge: Edge, nameOf: (c: Creature) => string): string {
  const alive = party.filter(c => c.hp > 0);
  if (id === 'rest') { for (const c of alive) c.hp = Math.min(maxHp(C, c), c.hp + Math.ceil(maxHp(C, c) / 3)); return 'Everyone catches their breath.'; }
  if (id === 'mend') { const c = [...alive].sort((a, b) => hurt(C, b) - hurt(C, a))[0]; if (!c) return 'Nobody needed mending.'; c.hp = maxHp(C, c); c.status = null; c.sleepTurns = 0; return `${nameOf(c)} is back to full health.`; }
  if (id === 'rouse') { const c = party.find(x => x.hp <= 0); if (!c) return 'Nobody needed rousing.'; c.hp = Math.ceil(maxHp(C, c) / 2); c.status = null; c.sleepTurns = 0; return `${nameOf(c)} is back on its feet!`; }
  if (id === 'focus') { for (const c of alive) for (const m of c.moves) m.sp = C.moves[m.id]?.stamina ?? m.sp; return 'Stamina is restored.'; }
  if (id === 'fang') { edge.atk = Math.min(EDGE_MAX, edge.atk + 1); return `Your team hits harder now (${Math.round((edgeMul(edge.atk) - 1) * 100)}%).`; }
  if (id === 'hide') { edge.def = Math.min(EDGE_MAX, edge.def + 1); return `Your team is tougher now (${Math.round((edgeMul(edge.def) - 1) * 100)}%).`; }
  edge.spd = Math.min(EDGE_MAX, edge.spd + 1); return `Your team is faster now (${Math.round((edgeMul(edge.spd) - 1) * 100)}%).`;
}
/** The stat multipliers the battle uses for the player's side. */
export const edgeStats = (e: Edge) => ({ atk: edgeMul(e.atk), ins: edgeMul(e.atk), def: edgeMul(e.def), res: edgeMul(e.def), spd: edgeMul(e.spd) });
/** Research funds for clearing a wave. */
export const wavePrize = (wave: number) => (waveKind(wave) === 'colossal' ? 1500 : waveKind(wave) === 'leader' ? 600 : 0) + 40 + 15 * wave;
/** One-time rewards for a best run. */
export const STAMPEDE_MARKS: { wave: number; money: number; item?: string; count?: number; title: string }[] = [
  { wave: 5, money: 1000, title: 'Herd Runner' }, { wave: 10, money: 3000, item: 'fossil-grade-capsule', count: 1, title: 'Herd Breaker' },
  { wave: 20, money: 8000, item: 'fossil-grade-capsule', count: 2, title: 'Stampede Rider' }, { wave: 30, money: 20000, item: 'fossil-grade-capsule', count: 3, title: 'Stampede Legend' }];
