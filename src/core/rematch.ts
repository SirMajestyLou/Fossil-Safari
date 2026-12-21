// 2.0 Warden rematches. Once the Rift is mended every Trial Warden will fight again with a full team of six near the level cap:
// their own organisms first, then the strongest others of their island, with their ace last.
import type { Content } from './content';
export const REMATCH_LEVELS = [55, 56, 56, 57, 57, 58];
export const REMATCH_REWARD = 4000;
export const REMATCH_HELD = ['flint-fang', 'amber-lens', 'shell-plate', 'moss-wrap', 'keen-claw'];
export function rematchTeam(C: Content, party: { species: string; level: number }[], island: string): { species: string; level: number }[] {
  const own = [...party].sort((a, b) => a.level - b.level).map(p => p.species).filter((s, i, a) => a.indexOf(s) === i && C.creatures[s]);
  const total = (id: string) => Object.values(C.creatures[id].baseStats).reduce((a, b) => a + b, 0);
  const rest = C.creatureList.filter(c => !c.legendary && !own.includes(c.id)).sort((a, b) => total(b.id) - total(a.id));
  const extra = [...rest.filter(c => c.island === island), ...rest.filter(c => c.island !== island)].slice(0, Math.max(0, 6 - own.length)).map(c => c.id);
  const team = [...extra.reverse(), ...own].slice(-6); // the Warden's own ace stays last
  return team.map((species, i) => ({ species, level: REMATCH_LEVELS[i + (6 - team.length)] }));
}
