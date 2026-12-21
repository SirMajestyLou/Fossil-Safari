// 2.5 The Fossil League. A tournament that opens once the Rift is mended: eight keepers in a bracket, three rounds and then
// the title match against the champion. Nobody heals you between matches and the Bag stays shut during them, so the whole
// run is one long test of a team. Every title won opens a harder season. Pure rules here; the screens are in OverworldScene.
import type { Content } from './content';
import type { Rng } from './rng';
import { rematchTeam, REMATCH_HELD } from './rematch';

export const LEAGUE_ROUNDS = ['Quarter-final', 'Semi-final', 'Final', 'Title match'] as const;
export const LEAGUE_SIZES = [3, 4, 5, 6];
export const CHAMPION = { id: 'champion', name: 'Champion Vesper' };
export interface Entrant { id: string; name: string; /** trainer the team is built from */ trainer?: string; island?: string }
export interface Bracket { season: number; /** eight places; place 0 is the player */ slots: Entrant[]; /** winners of the four quarter-finals, in order */ semis: Entrant[]; /** the two finalists */ finalists: Entrant[]; /** who the player meets in each bracket round, if they keep winning */ path: Entrant[] }
export const PLAYER: Entrant = { id: 'player', name: 'You' };
/** Top level of each round. Season 1 ends just under the last Warden (52); every season adds two levels up to the cap of 60. */
export const leagueLevel = (season: number, round: number) => Math.min(60, 46 + 2 * round + 2 * (Math.max(1, season) - 1));
/** From the sixth season on the levels are at the cap, so opponents get a little stronger across the board instead: 3% a season, at most 30%. */
export const leagueEdge = (season: number) => 1 + Math.min(0.3, Math.max(0, season - 5) * 0.03);
/** Healing salves the opponent may use in a round. */
export const leagueHeals = (season: number, round: number) => (round === 3 ? 2 : round === 2 ? 1 : season >= 3 && round === 1 ? 1 : 0);
/** Prize for winning a round; the title pays more each season. */
export const leaguePrize = (season: number, round: number) => (round === 3 ? Math.min(30000, 10000 + 2000 * season) : [2000, 3000, 5000][round]);

/** The seven other keepers and how their matches fall. Wardens fill the bracket; the rival is always in the far half. */
export function drawBracket(wardens: Entrant[], rival: Entrant, season: number, r: Rng): Bracket {
  const pool = [...wardens]; for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const six = pool.slice(0, 6), far = [six[3], six[4], six[5]]; far.splice(Math.floor(r() * 4), 0, rival);
  const slots = [PLAYER, six[0], six[1], six[2], ...far];
  const win = (a: Entrant, b: Entrant) => (a.id === rival.id ? (r() < 0.7 ? a : b) : b.id === rival.id ? (r() < 0.7 ? b : a) : r() < 0.5 ? a : b);
  const q2 = win(slots[2], slots[3]), q3 = win(slots[4], slots[5]), q4 = win(slots[6], slots[7]), f2 = win(q3, q4);
  return { season, slots, semis: [PLAYER, q2, q3, q4], finalists: [PLAYER, f2], path: [slots[1], q2, f2] };
}
const total = (C: Content, id: string) => Object.values(C.creatures[id].baseStats).reduce((a, b) => a + b, 0);
/** The champion's six: the mightiest organism of six different types, a different mix each season. */
export function championTeam(C: Content, season: number): string[] {
  const types = [...new Set(C.creatureList.flatMap(c => c.types))].sort(), out: string[] = [];
  for (let i = 0; out.length < 6 && i < types.length * 2; i++) { const t = types[(season * 5 + i * 3) % types.length];
    const best = C.creatureList.filter(c => !c.legendary && c.types[0] === t && !out.includes(c.id)).sort((a, b) => total(C, b.id) - total(C, a.id) || a.id.localeCompare(b.id))[0]; if (best) out.push(best.id); }
  return out.sort((a, b) => total(C, a) - total(C, b)); // the ace comes last
}
/** The team an entrant brings to a round: its own organisms (the ace last), topped up from its island, at this round's levels. */
export function leagueTeam(C: Content, e: Entrant, season: number, round: number, rivalPartner?: string): { species: string; level: number; held?: string }[] {
  const size = LEAGUE_SIZES[round], top = leagueLevel(season, round);
  let ids: string[];
  if (e.id === CHAMPION.id) ids = championTeam(C, season);
  else { const tr = e.trainer ? C.trainers[e.trainer] : undefined, own = tr && Array.isArray(tr.party) ? tr.party.map(p => ({ species: p.species === '$rival' ? rivalPartner ?? '' : p.species, level: p.level })).filter(p => C.creatures[p.species]) : [];
    ids = rematchTeam(C, own, e.island ?? C.creatureList[0].island).map(t => t.species); }
  const team = ids.slice(-size);
  return team.map((species, i) => { const ace = i === team.length - 1, level = Math.max(2, top - (ace ? 0 : i >= team.length - 3 ? 1 : 2));
    const held = season >= 2 || ace || round === 3 ? REMATCH_HELD[(i + round + season) % REMATCH_HELD.length] : undefined; return { species, level, held }; });
}
