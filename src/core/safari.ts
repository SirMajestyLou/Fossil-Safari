// 2.0 Safari Hunt. In the Strata Reserve nobody battles: you watch a wild organism, win its trust with bait, creep closer and
// throw a Reserve Net. Bait calms it, creeping makes the throw easier but may spook it, and every moment it may wander off.
// Pure rules here so tests can check them; the screens are in BattleScene and OverworldScene.
import type { CreatureDef } from './types';
import type { Rng } from './rng';

export const SAFARI_FEE = 300, SAFARI_STEPS = 220, SAFARI_NETS = 15, SAFARI_RATE = 0.15;
/** A rare colour variant is five times more likely in the Reserve. */
export const SAFARI_RARE_ODDS = 1 / 40;
export interface Hunt { /** 0 to 3: how calm the organism is around you */ trust: number; /** 0 (far) to 3 (arm's reach) */ close: number; turns: number }
export const newHunt = (): Hunt => ({ trust: 0, close: 0, turns: 0 });
export const RANGE_WORDS = ['Far', 'Near', 'Close', "Arm's reach"] as const;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Chance a thrown Reserve Net holds. */
export const huntCatch = (catchRate: number, h: Hunt) => clamp((catchRate / 255) * (0.6 + 0.32 * h.close + 0.1 * h.trust) + 0.05 * h.close + 0.02 * h.trust, 0.04, 0.95);
/** Chance the organism wanders off after a turn in which it was not caught. */
export const huntFlee = (h: Hunt) => clamp(0.07 + 0.03 * h.turns + 0.045 * h.close - 0.055 * h.trust, 0.02, 0.5);
/** Chance that creeping closer spooks it at once. */
export const creepSpook = (h: Hunt) => clamp(0.28 - 0.085 * h.trust + 0.04 * h.close, 0.03, 0.4);
export type HuntAct = 'bait' | 'creep' | 'net';
export interface HuntTurn { text: string[]; fled?: boolean; throwNet?: boolean }
/** One turn of everything except the net roll itself (the scene rolls and animates the throw, then calls `afterMiss`). */
export function huntTurn(h: Hunt, act: 'bait' | 'creep', name: string, r: Rng): HuntTurn {
  h.turns++;
  if (act === 'bait') {
    const text = [`You toss some bait. The ${name} sniffs it and eats.`];
    if (h.trust < 3) { h.trust++; text.push(h.trust === 3 ? 'It is completely at ease now.' : 'It seems calmer.'); } else text.push('It could not be calmer.');
    if (h.close > 0 && r() < 0.22) { h.close--; text.push('It drifts a little further away as it chews.'); }
    return endTurn(h, name, r, text);
  }
  if (h.close >= 3) return endTurn(h, name, r, ['You cannot get any closer than this.']);
  if (r() < creepSpook(h)) return { text: [`You creep forward. A twig snaps! The ${name} bolts.`], fled: true };
  h.close++; return endTurn(h, name, r, [`You creep forward. You are ${h.close === 3 ? "within arm's reach" : 'closer now'}.`]);
}
/** After a net that did not hold: it is startled, then may leave. */
export function afterMiss(h: Hunt, name: string, r: Rng): HuntTurn { h.turns++; h.trust = Math.max(0, h.trust - 1); return endTurn(h, name, r, [`The ${name} shakes the net off. It is on edge.`]); }
function endTurn(h: Hunt, name: string, r: Rng, text: string[]): HuntTurn { if (r() < huntFlee(h)) return { text: [...text, `The ${name} wanders off into the brush.`], fled: true }; return { text }; }

/** Which organisms roam a part of the Reserve: 'a' open grass, 'b' the marsh, 'c' the deep thicket (rarer and stronger kinds).
 *  Only kinds from trails the player has reached appear (`open` holds "island:tier" keys), so the Reserve grows with the story. */
export const reserveOpen = (trials: { n: number; island: string; tier: number }[], seals: number) => new Set(trials.filter(t => t.n <= seals + 1).map(t => `${t.island}:${t.tier}`));
export function reservePool(list: CreatureDef[], part: 'a' | 'b' | 'c', open: Set<string>): { species: string; weight: number }[] {
  const ok = list.filter(c => !c.legendary && open.has(`${c.island}:${c.tier}`));
  const wet = (c: CreatureDef) => c.habitat === 'water' || c.habitat === 'shore';
  const dry = ok.filter(c => c.habitat !== 'water');
  const pick = part === 'b' ? ok.filter(wet) : part === 'a' ? dry.filter(c => !c.starter && c.catchRate > 30) : dry.filter(c => c.starter || c.catchRate <= 30);
  const use = pick.length >= 3 ? pick : part === 'b' ? ok : dry.length >= 3 ? dry : ok;
  return use.map(c => ({ species: c.id, weight: Math.max(1, Math.round(c.catchRate / 15)) * (c.starter ? 0.5 : 1) }));
}
/** Level of Reserve organisms: it follows the player's Seals, a little under the next Warden. */
export const reserveLevel = (seals: number, r: Rng) => clamp(4 + seals * 4 + Math.floor(r() * 3), 3, 55);
