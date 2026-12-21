// Plain words for what a move does, shown on the battle move panel and the summary page.
import type { MoveDef } from './types';

const STAT: Record<string, string> = { atk: 'Attack', def: 'Defense', ins: 'Instinct', res: 'Resilience', spd: 'Speed', acc: 'accuracy', eva: 'evasion' };
const STATUS: Record<string, string> = { envenomed: 'envenom', 'spore-sick': 'spore-sicken', chilled: 'chill', drowsy: 'make drowsy', asleep: 'put to sleep', mired: 'mire', stunned: 'stun' };
/** The word players see for a move's category. */
export const catWord = (cat: string) => (cat === 'Display' ? 'Status' : cat === 'Natural' ? 'Special' : 'Physical');
/** One short line on a move's extra effect, or '' for a plain attack. */
export function moveBlurb(m: MoveDef): string {
  const out: string[] = [];
  for (const e of m.effects ?? []) {
    const ch = 'chance' in e && e.chance && e.chance < 1 ? ` (${Math.round(e.chance * 100)}%)` : '';
    if (e.kind === 'statStage') for (const [k, d] of Object.entries(e.stats)) out.push(`${(d ?? 0) > 0 ? 'Raises' : 'Lowers'} ${e.target === 'self' ? 'own' : "foe's"} ${STAT[k] ?? k}${Math.abs(d ?? 0) > 1 ? ' sharply' : ''}${ch}`);
    else if (e.kind === 'status') out.push(`May ${STATUS[e.status] ?? e.status}${ch}`.replace(/^May (.*)$/, ch ? 'May $1' : 'Will $1').replace('Will ', m.category === 'Display' ? 'Will ' : 'May '));
    else if (e.kind === 'heal') out.push(`Restores ${Math.round(e.fraction * 100)}% Vitality`);
    else if (e.kind === 'rest') out.push('Sleeps to heal fully');
    else if (e.kind === 'rooted') out.push('Roots in: heals each turn');
    else if (e.kind === 'multiHit') out.push(`Hits ${e.min} to ${e.max} times`);
    else if (e.kind === 'highCrit') out.push('Often a critical hit');
    else if (e.kind === 'neverMiss') out.push('Never misses');
  }
  if ((m.effects ?? []).some(e => e.kind === 'spread')) out.unshift('Hits both foes');
  if ((m.priority ?? 0) > 0) out.push('Strikes first');
  return out.join('. ');
}
