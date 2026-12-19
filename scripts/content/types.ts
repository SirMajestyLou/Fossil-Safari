import type { TraitHook } from '../../src/core/types';
/** Compact species row used by the content generator.
 *  cn = everyday name shown in the game; g/sp = scientific genus and species; tg = body-part tags (see TAGS and MOVE_NEEDS in kit.ts);
 *  tier = 1 (early / first trial of its island) or 2 (late / second trial); hab = where it is met; ep = wording for when it lived, when the
 *  automatic label from `ma` would mislead (for example a species whose line began before its island's time span). */
export interface Sp {
  id: string; cn: string; g: string; sp?: string; mean: string; clade: string; isl: string; tier?: 1 | 2; hab: 'land' | 'water' | 'air' | 'shore'; ma: [number, number]; ep?: string; fm: string; len: string; mass: string; diet: string;
  ty: string[]; bs: [number, number, number, number, number, number]; gr: 'quick' | 'steady' | 'slow'; cr: number; kit: string[]; stg: string; tg: string;
  tr: [name: string, flavour: string, hook: TraitHook];
  sig: [name: string, type: string, cat: 'Physical' | 'Natural' | 'Display', power: number, acc: number, sp: number, contact: boolean, effects: any[] | null, ev: 'F' | 'S' | 'C', note: string, src: string[]];
  fact: string; src: string[]; cont?: string;
  /** 0.5.0: alive today (or lost in historical times). `ma` is then [age of its group in million years, 0] and is not checked against the island's time span. */
  live?: string;
}
