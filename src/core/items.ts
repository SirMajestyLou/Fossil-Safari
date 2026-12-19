// Using healing items on a creature. Shared by battles and the Bag so both follow the same rules.
import type { Content } from './content';
import type { Creature, ItemDef } from './types';
import { maxHp, nameOf } from './creature';

/** Apply a heal or revive item. Returns the message to show, or null when it would have no effect (nothing is changed). */
export function useItemOn(C: Content, it: ItemDef, c: Creature): string | null {
  const max = maxHp(C, c), n = nameOf(C, c);
  if (it.kind === 'revive') { if (c.hp > 0) return null; c.hp = Math.max(1, Math.ceil(max * (it.revive ?? 0.5))); c.status = null; c.sleepTurns = 0; return `${n} woke up and is ready again!`; }
  if (it.kind === 'heal') {
    if (c.hp <= 0) return null;
    const tired = !!it.restoreSp && c.moves.some(m => m.sp < C.moves[m.id].stamina), sick = !!c.status && !!it.cures?.includes(c.status);
    if (c.hp >= max && !tired && !sick) return null;
    c.hp = Math.min(max, c.hp + (it.heal ?? 0));
    if (it.restoreSp) c.moves.forEach(m => (m.sp = C.moves[m.id].stamina));
    if (sick) { c.status = null; c.sleepTurns = 0; }
    return it.restoreSp ? `${n} is fully restored.` : `${n} recovered Vitality.`;
  }
  return null;
}
