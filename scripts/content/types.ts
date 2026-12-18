import type { TraitHook } from '../../src/core/types';
/** Compact species row used by the content generator. */
export interface Sp {
  id: string; g: string; sp?: string; mean: string; clade: string; isl: string; ma: [number, number]; fm: string; len: string; mass: string; diet: string;
  ty: string[]; bs: [number, number, number, number, number, number]; gr: 'quick' | 'steady' | 'slow'; cr: number; kit: string[]; stg: string;
  tr: [name: string, flavour: string, hook: TraitHook];
  sig: [name: string, type: string, cat: 'Physical' | 'Natural' | 'Display', power: number, acc: number, sp: number, contact: boolean, effects: any[] | null, ev: 'F' | 'S' | 'C', note: string, src: string[]];
  fact: string; src: string[]; cont?: string;
}
