import type { Content } from './content';
import type { Creature, CreatureDef, StatKey } from './types';
import { randInt, type Rng } from './rng';

export const XP_CURVES: Record<CreatureDef['growthRate'], number> = { quick: 0.8, steady: 1, slow: 1.25 };
export const xpForLevel = (rate: CreatureDef['growthRate'], level: number) => (level <= 1 ? 0 : Math.floor(XP_CURVES[rate] * level ** 3));
export function stageIndex(def: CreatureDef, level: number) { let s = 0; def.stages.forEach((st, i) => { if (level >= st.minLevel) s = i; }); return s; }
export const stageOf = (def: CreatureDef, level: number) => def.stages[stageIndex(def, level)];

export function calcStat(C: Content, def: CreatureDef, level: number, k: StatKey) {
  const b = def.baseStats[k], m = C.rules.stageStatMultiplier[stageOf(def, level).name] ?? C.rules.stageStatMultiplier[['Hatchling', 'Juvenile', 'Adult'][stageIndex(def, level)]] ?? 1;
  const raw = k === 'hp' ? Math.floor((2 * b * level) / 100) + level + 10 : Math.floor((2 * b * level) / 100) + 5;
  return Math.max(1, Math.floor(raw * m));
}
export const maxHp = (C: Content, c: Creature) => calcStat(C, C.creatures[c.species], c.level, 'hp');
/** Name shown for a creature: its nickname, or its everyday species name ("Woolly Mammoth"). */
export const nameOf = (C: Content, c: Creature) => c.nickname || C.creatures[c.species].commonName;
/** Scientific name: genus, plus species when known ("Mammuthus primigenius"). */
export const sciName = (d: CreatureDef) => (d.species ? `${d.genus} ${d.species}` : d.genus);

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

export interface LevelUpResult { level: number; learned: string[]; pending: string[]; grewTo?: string }
/** Add XP and process level-ups. Moves learned automatically while there is room; the rest come back as `pending`. */
export function gainXp(C: Content, c: Creature, amount: number): LevelUpResult[] {
  const def = C.creatures[c.species]; const out: LevelUpResult[] = [];
  c.xp += amount;
  while (c.level < 100 && c.xp >= xpForLevel(def.growthRate, c.level + 1)) {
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
