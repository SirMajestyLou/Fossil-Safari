import type { Content } from './content';
import type { Creature, CreatureDef, StatKey } from './types';
import { randInt, type Rng } from './rng';

export const XP_CURVES: Record<CreatureDef['growthRate'], number> = { quick: 0.8, steady: 1, slow: 1.25 };
export const xpForLevel = (rate: CreatureDef['growthRate'], level: number) => (level <= 1 ? 0 : Math.floor(XP_CURVES[rate] * level ** 3));
export function stageIndex(def: CreatureDef, level: number) { let s = 0; def.stages.forEach((st, i) => { if (level >= st.minLevel) s = i; }); return s; }
export const stageOf = (def: CreatureDef, level: number) => def.stages[stageIndex(def, level)];

export function calcStat(C: Content, def: CreatureDef, level: number, k: StatKey) {
  const b = def.baseStats[k], m = C.rules.stageMul?.[stageIndex(def, level)] ?? 1;
  const raw = k === 'hp' ? Math.floor((2 * b * level) / 100) + level + 10 : Math.floor((2 * b * level) / 100) + 5;
  return Math.max(1, Math.floor(raw * m));
}
export const maxHp = (C: Content, c: Creature) => calcStat(C, C.creatures[c.species], c.level, 'hp') * (c.giant && c.giant > 1 ? c.giant : 1);
/** Name shown for a creature: its nickname, or its everyday species name ("Woolly Mammoth"). */
/** Name with a star in front for a rare colour variant, for panels and lists. */
/** A legend carries a star before its name; a rare colour variant carries a sparkle. */
export const starName = (C: Content, c: Creature) => (c.legend ? '★ ' : c.rare ? '✦ ' : '') + nameOf(C, c);
export const nameOf = (C: Content, c: Creature) => c.nickname || C.creatures[c.species].commonName;
/** Scientific name: genus, plus species when known ("Mammuthus primigenius"). */
export const sciName = (d: CreatureDef) => (d.species ? `${d.genus} ${d.species}` : d.genus);
const yearsText = (ma: number) => (ma >= 1 ? `${ma} million` : Math.round(ma * 1e6).toString().replace(/\B(?=(\d{3})+$)/g, ','));
/** When it lived, as its time name, its dates and an optional side note: "Late Cretaceous" / "68-66 million years ago". */
export function livedText(d: CreatureDef): { era: string; span: string; note: string } {
  const [old, young] = d.maRange, note = /\(([^)]*)\)/.exec(d.epoch)?.[1] ?? '';
  const era = d.epoch.replace(/\s*\(.*\)/, '').replace(/ to (a few thousand years ago|today)$/, '');
  const span = young <= 0 ? `${yearsText(old)} years ago to today` : old >= 1 && young >= 1 ? `${old}-${young} million years ago` : `${yearsText(old)} to ${yearsText(young)} years ago`;
  return { era, span, note };
}

let uidCounter = 0;
export const newUid = (r: Rng) => Date.now().toString(36) + '-' + (uidCounter++).toString(36) + '-' + Math.floor(r() * 1e6).toString(36);

/** Moves a creature knows at a level: the last four from its learnset. */
export function movesAtLevel(C: Content, def: CreatureDef, level: number) {
  return def.learnset.filter(l => l.level <= level).slice(-4).map(l => ({ id: l.move, sp: C.moves[l.move].stamina }));
}
export function createCreature(C: Content, species: string, level: number, r: Rng, metMap = 'unknown'): Creature {
  const def = C.creatures[species]; if (!def) throw new Error('Unknown species ' + species);
  const c: Creature = { uid: newUid(r), species, level, xp: xpForLevel(def.growthRate, level), hp: 0, moves: movesAtLevel(C, def, level), status: null, metLevel: level, metMap };
  c.hp = maxHp(C, c); return c;
}
export function healFull(C: Content, c: Creature) { c.hp = maxHp(C, c); c.status = null; c.sleepTurns = 0; c.moves.forEach(m => (m.sp = C.moves[m.id].stamina)); }

/** 0.5.0: the level cap the player asked for. */
export const MAX_LEVEL = 60;
export interface LevelUpResult { level: number; learned: string[]; pending: string[]; grewTo?: string }
/** Add XP and process level-ups. Moves learned automatically while there is room; the rest come back as `pending`. */
export function gainXp(C: Content, c: Creature, amount: number): LevelUpResult[] {
  const def = C.creatures[c.species]; const out: LevelUpResult[] = [];
  c.xp += amount;
  while (c.level < MAX_LEVEL && c.xp >= xpForLevel(def.growthRate, c.level + 1)) {
    const oldMax = maxHp(C, c), oldStage = stageIndex(def, c.level);
    c.level++;
    c.hp = Math.min(maxHp(C, c), c.hp + (maxHp(C, c) - oldMax));
    const res: LevelUpResult = { level: c.level, learned: [], pending: [] };
    const st = stageIndex(def, c.level); if (st !== oldStage) res.grewTo = def.stages[st].name;
    for (const l of def.learnset.filter(l => l.level === c.level)) {
      if (c.moves.some(m => m.id === l.move)) continue;
      if (c.moves.length < 4) { c.moves.push({ id: l.move, sp: C.moves[l.move].stamina }); res.learned.push(l.move); } else res.pending.push(l.move);
    }
    out.push(res);
  }
  return out;
}
export const wildLevel = (r: Rng, min: number, max: number) => randInt(r, min, max);
