// The one tunable damage module. Numbers come from content/rules.json.
import type { Rules } from './types';
export interface DamageInput { level: number; power: number; atk: number; def: number; stab: boolean; typeMul: number; random: number; crit: boolean; otherMul?: number }
/** Damage = floor(((2*Lv/5+2) * Power * Atk/Def) / 50 + 2) * STAB * Type * random(0.85-1.0) * crit, floored, minimum 1 unless immune. */
export function computeDamage(r: Rules['damage'], d: DamageInput): number {
  if (d.typeMul === 0 || d.power <= 0) return 0;
  const base = Math.floor(((r.levelMul * d.level / r.levelDiv + r.levelAdd) * d.power * d.atk / d.def) / r.div + r.add);
  const mul = (d.stab ? r.stab : 1) * d.typeMul * d.random * (d.crit ? r.critMul : 1) * (d.otherMul ?? 1);
  return Math.max(1, Math.floor(base * mul));
}
export const rollRandom = (r: Rules['damage'], u: number) => r.randomMin + (r.randomMax - r.randomMin) * u;
