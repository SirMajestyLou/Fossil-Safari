// The story spine of Fossil Safari: 12 Strata Trials on 9 islands, in the order the player walks through time.
// Shared by the game (ferry locks, objectives, seals display) and the build scripts (maps, trainers, encounter zones).
import { ISLANDS } from './islands';

export interface Trial {
  /** Trial number, 1 to 12, in story order. */
  n: number; island: string;
  /** 1 or 2: which part of the island (creatures with this `tier` live on its trail). */
  tier: 1 | 2;
  /** The trail map that leads to the hall, and the hall's interior map. */
  trail: string; hall: string;
  seal: string; warden: string; wardenTitle: string;
  /** Level of the Warden's strongest creature. */
  level: number;
  /** How many creatures the Warden brings. */
  team: number;
  /** Short name of the trail for signs and objectives. */
  place: string;
}
export const TRIALS: Trial[] = [
  { n: 1, island: 'marrow', tier: 1, trail: 'morrison-trail', hall: 'trial-1', seal: 'Fern Seal', warden: 'Bram', wardenTitle: 'Trial Warden', level: 9, team: 3, place: 'Morrison Trail' },
  { n: 2, island: 'cambria', tier: 1, trail: 'isle-cambria', hall: 'trial-2', seal: 'Shoal Seal', warden: 'Pearl', wardenTitle: 'Trial Warden', level: 13, team: 3, place: 'Cambria Shoals' },
  { n: 3, island: 'devonia', tier: 1, trail: 'isle-devonia', hall: 'trial-3', seal: 'Reef Seal', warden: 'Finn', wardenTitle: 'Trial Warden', level: 17, team: 3, place: 'Devonia Reef' },
  { n: 4, island: 'coalmire', tier: 1, trail: 'isle-coalmire', hall: 'trial-4', seal: 'Coal Seal', warden: 'Ember', wardenTitle: 'Trial Warden', level: 21, team: 4, place: 'Coalmire' },
  { n: 5, island: 'redbed', tier: 1, trail: 'isle-redbed', hall: 'trial-5', seal: 'Redbed Seal', warden: 'Sol', wardenTitle: 'Trial Warden', level: 25, team: 4, place: 'Redbed Steppe' },
  { n: 6, island: 'dunewater', tier: 1, trail: 'isle-dunewater', hall: 'trial-6', seal: 'Dune Seal', warden: 'Dawn', wardenTitle: 'Trial Warden', level: 29, team: 4, place: 'Dunewater' },
  { n: 7, island: 'marrow', tier: 2, trail: 'marrow-coast', hall: 'trial-7', seal: 'Tide Seal', warden: 'Isla', wardenTitle: 'Grand Warden', level: 33, team: 5, place: 'Sundance Coast' },
  { n: 8, island: 'lancebank', tier: 1, trail: 'isle-lancebank', hall: 'trial-8', seal: 'Bloom Seal', warden: 'Flora', wardenTitle: 'Trial Warden', level: 37, team: 5, place: 'Lancebank' },
  { n: 9, island: 'lancebank', tier: 2, trail: 'isle-lancebank-2', hall: 'trial-9', seal: 'Crown Seal', warden: 'Regina', wardenTitle: 'Trial Warden', level: 41, team: 5, place: 'Lancebank Badlands' },
  { n: 10, island: 'oilshale', tier: 1, trail: 'isle-oilshale', hall: 'trial-10', seal: 'Shale Seal', warden: 'Moss', wardenTitle: 'Trial Warden', level: 45, team: 5, place: 'Oilshale Hollow' },
  { n: 11, island: 'mammoth', tier: 1, trail: 'isle-mammoth', hall: 'trial-11', seal: 'Frost Seal', warden: 'Sigrid', wardenTitle: 'Trial Warden', level: 49, team: 5, place: 'Mammoth Steppe' },
  { n: 12, island: 'mammoth', tier: 2, trail: 'isle-mammoth-2', hall: 'trial-12', seal: 'Mammoth Seal', warden: 'Calder', wardenTitle: 'Rift Keeper', level: 53, team: 6, place: 'Glacier Pass' },
];
export const TRIAL_COUNT = TRIALS.length;
export const trialOf = (n: number) => TRIALS[n - 1];
export const wardenId = (n: number) => 'warden-' + n;
/** Trail maps in story order, and every map the game loads. */
export const TRAIL_MAPS = TRIALS.map(t => t.trail);
export const HOME_MAPS = ['marrow-creek', 'field-station', 'ranger-camp', 'wild-reserve'];
export const ALL_MAPS = [...HOME_MAPS, ...TRAIL_MAPS, ...TRIALS.map(t => t.hall)];
/** Which trial a map belongs to (trail or hall), if any. */
export const trialOfMap = (map: string) => TRIALS.find(t => t.trail === map || t.hall === map);
/** Which island a map is on. */
export function islandIdOf(map: string): string { return trialOfMap(map)?.island ?? 'marrow'; }

/** Seals needed before the ferry sails to an island: the Seal of the trial just before that island's first trial. */
export const FERRY_NEEDS: Record<string, number> = Object.fromEntries(ISLANDS.map(i => [i.id, i.id === 'marrow' ? 0 : TRIALS.find(t => t.island === i.id)!.n - 1]));
type Progress = { seals?: number[]; flags: Record<string, boolean>; map?: string };
export const sealCount = (s: Progress) => (s.seals ?? []).length;
export const hasSeal = (s: Progress, n: number) => (s.seals ?? []).includes(n);
/** The next trial to beat: the lowest-numbered Seal the player does not hold. Undefined once all 12 are held. */
export const nextTrial = (s: Progress) => TRIALS.find(t => !hasSeal(s, t.n));
export const ferryOpen = (s: Progress, island: string) => { const need = FERRY_NEEDS[island] ?? 0; return need === 0 || hasSeal(s, need); };
/** Why the ferry will not sail there yet. */
export const ferryLockText = (island: string) => `Earn the ${trialOf(FERRY_NEEDS[island]).seal} first`;
/** Where the ferry newly sails after earning Seal n, if anywhere. */
export const openedBy = (n: number) => ISLANDS.find(i => FERRY_NEEDS[i.id] === n);
const isleName = (id: string) => ISLANDS.find(i => i.id === id)!.name;

/** One line telling the player what to do next. Shown in the pause menu. */
export function objective(s: Progress): string {
  if (!s.flags.gotStarter) return 'Meet Prof. Calder in the Field Station.';
  const t = nextTrial(s);
  if (!t) return s.flags['rift-mended'] ? 'The Rift is mended! Explore freely and fill your Field Journal.' : 'Speak with Prof. Calder in the Glacier Pass Trial Hall.';
  const here = s.map ? trialOfMap(s.map) : undefined;
  if (here?.n === t.n) return s.map === t.hall ? `Challenge ${t.wardenTitle} ${t.warden} for the ${t.seal}.` : `Follow the trail to the ${t.place} Trial Hall. Beat the trail trainers to open its gate.`;
  if (t.n === 2 && !s.flags.bike && here?.n !== 2) return 'Buy a trail bike from Shipwright Sal in Marrow Creek, then take the rift ferry to Cambria Shoals.';
  if (t.n === 1) return 'Walk the Morrison Trail north of Marrow Creek to the first Trial Hall.';
  if (t.n === 7) return 'Sail home to Marrow Creek. The Sundance Coast gate by the ferry dock is open.';
  if (t.tier === 2) return `Go through the gate past the ${trialOf(t.n - 1).place} Trial Hall to ${t.place}.`;
  return `Take the rift ferry to ${isleName(t.island)} for the ${t.seal}.`;
}
