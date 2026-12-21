// Roaming giants and legendary hunts (2.4). Pure rules; the map and battle scenes draw them.
import type { CreatureDef, EncounterZone } from './types';
import { massKg } from './cry';

// ---------------------------------------------------------------- roaming giants
/** A giant has this many health bars (its Vitality is multiplied by it). */
export const GIANT_BARS = 3;
/** Every third turn a giant gathers itself instead of attacking; the strike that follows does this much more damage. */
export const GIANT_EVERY = 3, GIANT_SURGE = 1.6;
/** A giant's ordinary attacks do this much more damage than the same organism at normal size. */
export const GIANT_POWER = 1;
/** Levels above the trail's Warden: fewer on the first three trails, where teams are still small. */
export const GIANT_LEVELS = 4;
export const giantLevel = (trialN: number, wardenLevel: number) => Math.min(60, wardenLevel + (trialN === 1 ? 0 : trialN <= 3 ? 2 : GIANT_LEVELS));
/** How much bigger a giant is drawn in battle and on the map. */
export const GIANT_SCALE = 1.28;

/** The giant of each trail: its heaviest organism that no earlier trail has already claimed. Trails are given in story order. */
export function giantSpecies(trails: string[], zones: Record<string, EncounterZone>, creatures: Record<string, CreatureDef>): Record<string, string> {
  const out: Record<string, string> = {}, used = new Set<string>();
  for (const trail of trails) {
    const pool = [...new Set(['a', 'b', 'c', 'w'].flatMap(k => (zones[`${trail}-${k}`]?.entries ?? []).map(e => e.species)))].map(id => creatures[id]).filter(c => c && !c.legendary && !c.starter && !used.has(c.id));
    // plants and fungi stay rooted: a giant has to be able to roam. Land walkers come first, but where the land holds nothing big
    // (the early sea islands) the giant is a sea animal that patrols the shallows.
    const movers = pool.filter(c => c.types[0] !== 'Plant' && c.types[0] !== 'Fungus'), heavy = (list: CreatureDef[]) => [...list].sort((a, b) => massKg(b.mass) - massKg(a.mass) || a.number - b.number)[0];
    const land = heavy(movers.filter(c => c.habitat !== 'water')), top = land && massKg(land.mass) >= 100 ? land : heavy(movers) ?? heavy(pool);
    if (top) { out[trail] = top.id; used.add(top.id); }
  }
  return out;
}
/** Which health bar a giant is on (1 = the last one) and how full that bar is. */
export function giantBar(hp: number, max: number, bars = GIANT_BARS): { left: number; fill: number } {
  if (hp <= 0) return { left: 0, fill: 0 }; const seg = max / bars, left = Math.min(bars, Math.ceil(hp / seg - 1e-9));
  return { left, fill: Math.max(0, Math.min(1, (hp - (left - 1) * seg) / seg)) };
}
/** A giant can only be netted on its last health bar. */
export const giantNettable = (hp: number, max: number, bars = GIANT_BARS) => hp > 0 && hp <= max / bars + 1e-9;
export const giantPrize = (trialN: number) => 400 * trialN;

// ---------------------------------------------------------------- legendary hunts
export type LegendLook = 'bone' | 'gold' | 'sky' | 'frost';
export interface Legend { id: string; species: string; name: string; /** its one-of-a-kind coat */ look: LegendLook; /** Seals needed before the Keeper speaks of it. */ seals: number; level: number; held: string; clue: [string, string]; boast: string }
/** Four one-of-a-kind individuals. Each is the only one of its colour in the world and can be caught once. */
export const LEGENDS: Legend[] = [
  { id: 'ghost-fang', look: 'bone', species: 'smilodon', name: 'Ghost Fang', seals: 3, level: 26, held: 'keen-claw', clue: ['Deep claw marks score the ground, each as long as your arm.', 'A tuft of pale fur hangs on a thorn, still warm.'], boast: 'a sabre cat as pale as bone that no hunter has ever cornered' },
  { id: 'old-tyrant', look: 'gold', species: 'tyrannosaurus', name: 'Old Tyrant', seals: 5, level: 34, held: 'flint-fang', clue: ['Three-toed footprints, each big enough to sit in.', 'A cracked tooth the size of a banana lies in the dirt.'], boast: 'a tyrant lizard older and bigger than any other, with a hide like beaten gold' },
  { id: 'sky-emperor', look: 'sky', species: 'quetzalcoatlus', name: 'Sky Emperor', seals: 7, level: 42, held: 'amber-lens', clue: ['A shadow the size of a ferry crossed here. The grass is pressed flat where it landed.', 'One enormous wing print in the dust, and a snapped branch far overhead.'], boast: 'the greatest flyer that ever lived, blue as the open sky from beak to wingtip' },
  { id: 'frost-monarch', look: 'frost', species: 'mammuthus', name: 'Frost Monarch', seals: 9, level: 50, held: 'shell-plate', clue: ['Round prints as wide as a cartwheel, and tusk furrows on both sides of the path.', 'Strands of long shining wool are caught on the rocks.'], boast: 'a mammoth bull with a coat that shines like frost at sunrise' },
];
/** How many turns a cornered legend stays before it slips away, and when it starts to show it. */
export const LEGEND_TURNS = 9, LEGEND_WARN = 3;
/** How often it bolts when you first get near on the map. */
export const LEGEND_BOLTS = 2;
export interface HuntState { stage: 0 | 1 | 2; tries: number }
/** The three trails of a hunt (first clue, second clue, lair): three different trails the player can already reach, changing with every attempt. */
export function huntTrails(legend: Legend, tries: number, openTrails: number): [number, number, number] {
  const n = Math.max(3, openTrails), seed = LEGENDS.indexOf(legend) * 5 + tries * 7 + 1;
  const a = seed % n, b = (a + 1 + (seed * 3) % (n - 1)) % n; let c = (b + 1 + (seed * 2) % (n - 1)) % n; while (c === a || c === b) c = (c + 1) % n;
  return [a, b, c];
}
export const legendsOpen = (seals: number) => LEGENDS.filter(l => seals >= l.seals);
