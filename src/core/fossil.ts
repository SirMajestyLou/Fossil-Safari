// Fossil revival and Field Journal prizes (1.5). Pure, so tests can check every fossil wakes into something.
import type { Content } from './content';
import type { Rng } from './rng';
import { weighted } from './rng';

/** What a fossil wakes into: a prehistoric organism from its trail (never a living-today one), one you have not caught if possible. */
export function fossilSpecies(C: Content, itemId: string, caught: string[], rng: Rng): { species: string; level: number } | null {
  const trail = C.items[itemId]?.trail; if (!trail) return null;
  const pool = (t: string) => { const m = new Map<string, { species: string; weight: number; level: number }>();
    for (const k of ['a', 'b', 'c', 'w']) for (const e of C.zones[`${t}-${k}`]?.entries ?? []) { const cr = C.creatures[e.species]; if (!cr || cr.period === 'Today' || cr.legendary) continue; const o = m.get(e.species); if (!o) m.set(e.species, { species: e.species, weight: 1, level: e.maxLevel }); else o.level = Math.max(o.level, e.maxLevel); }
    return [...m.values()]; };
  // a trail with no prehistoric organisms of its own (Dunewater) wakes the ones from the trail before it, at its own level
  const trails = Object.values(C.items).filter(i => i.kind === 'fossil').map(i => i.trail!), own = Math.max(2, ...['a', 'b', 'c', 'w'].flatMap(k => (C.zones[`${trail}-${k}`]?.entries ?? []).map(e => e.maxLevel)));
  let all = pool(trail); for (let i = trails.indexOf(trail) - 1; !all.length && i >= 0; i--) all = pool(trails[i]).map(e => ({ ...e, level: own }));
  if (!all.length) return null; const fresh = all.filter(e => !caught.includes(e.species));
  const p = weighted(rng, fresh.length ? fresh : all); return { species: p.species, level: Math.min(60, p.level + 1) };
}
export interface JournalPrize { at: number; text: string; items: [string, number][]; money: number }
export const JOURNAL_PRIZES: JournalPrize[] = [
  { at: 10, text: '5 Rare Nets', items: [['resin-capsule', 5]], money: 0 },
  { at: 25, text: '5 Epic Nets and $2000', items: [['copal-capsule', 5]], money: 2000 },
  { at: 50, text: '5 Legendary Nets and 3 Spring Flasks', items: [['deep-amber-capsule', 5], ['spring-flask', 3]], money: 0 },
  { at: 100, text: '3 Master Nets and $10000', items: [['fossil-grade-capsule', 3]], money: 10000 },
  { at: 151, text: 'the Golden Trowel and 5 Master Nets', items: [['golden-trowel', 1], ['fossil-grade-capsule', 5]], money: 0 },
];
