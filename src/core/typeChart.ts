import type { TypeChart } from './types';
/** Multiplier for a move of type `atk` hitting a creature with `def` types (product over 1-2 types). */
export function effectiveness(chart: TypeChart, atk: string, def: string[]): number {
  const i = chart.types.indexOf(atk); if (i < 0) throw new Error('Unknown type ' + atk);
  return def.reduce((m, d) => { const j = chart.types.indexOf(d); if (j < 0) throw new Error('Unknown type ' + d); return m * chart.matrix[i][j]; }, 1);
}
export function effectivenessText(m: number) { return m === 0 ? 'It had no effect.' : m > 1 ? "It's super effective!" : m < 1 ? "It's not very effective." : ''; }
