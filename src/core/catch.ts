import type { Rules, ItemDef } from './types';
import type { Rng } from './rng';
/** Probability the capsule holds. Uses catch rate, remaining HP fraction, status and capsule type. */
export function catchChance(rules: Rules, catchRate: number, hp: number, maxHp: number, status: string | null, capsule: ItemDef): number {
  if (capsule.neverFails) return 1;
  const hpFactor = 1 - rules.catch.hpWeight * (hp / maxHp);
  const st = rules.catch.statusBonus[status ?? 'none'] ?? 1;
  return Math.max(0, Math.min(1, (catchRate / 255) * hpFactor * (capsule.catchMul ?? 1) * st));
}
/** Each of three wobbles passes with p^(1/3), so all three pass with probability p. Returns wobbles shown (0-3) and the result. */
export function rollCatch(r: Rng, p: number): { wobbles: number; caught: boolean } {
  if (p >= 1) return { wobbles: 3, caught: true };
  const per = Math.cbrt(p); let w = 0;
  while (w < 3 && r() < per) w++;
  return { wobbles: w, caught: w === 3 };
}
