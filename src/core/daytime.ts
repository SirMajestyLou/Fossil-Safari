// 2.0 day and night. One full day passes every 20 minutes of play, so every sitting sees a sunset. The time comes from the
// play clock, which is saved, and a new game starts in the morning.
export type DayPhase = 'day' | 'dusk' | 'night' | 'dawn';
export const DAY_SECONDS = 20 * 60;
/** Fraction of the day (0 = sunrise is just over) for a play time in seconds. */
export const dayFraction = (playSeconds: number) => { const o = (globalThis as { __fossilClock?: number }).__fossilClock; return o !== undefined ? o : ((playSeconds + 60) % DAY_SECONDS) / DAY_SECONDS; };
/** Day lasts 11 minutes, dusk 2, night 5 and a half, dawn 1 and a half. */
export function dayPhase(f: number): DayPhase { return f < 0.55 ? 'day' : f < 0.65 ? 'dusk' : f < 0.925 ? 'night' : 'dawn'; }
// light colour that multiplies the outdoor picture, as [fraction, red, green, blue]
const KEYS: [number, number, number, number][] = [[0, 255, 255, 255], [0.5, 255, 255, 255], [0.58, 255, 196, 150], [0.64, 196, 140, 170], [0.7, 96, 112, 190], [0.9, 96, 112, 190], [0.95, 235, 176, 170], [1, 255, 255, 255]];
/** Colour of the light at a day fraction, as 0xRRGGBB. White means full daylight. */
export function dayLight(f: number) {
  let i = 0; while (i < KEYS.length - 2 && f >= KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = Math.min(1, Math.max(0, (f - a[0]) / (b[0] - a[0]))), m = (k: 1 | 2 | 3) => Math.round(a[k] + (b[k] - a[k]) * t);
  return (m(1) << 16) | (m(2) << 8) | m(3);
}
/** Battle backdrop looks that fit each part of the day ('' is plain daylight). */
export const PHASE_LOOKS: Record<DayPhase, string[]> = { day: ['', '-canyon', '-storm'], dusk: ['-dusk'], night: ['-night'], dawn: ['-dawn'] };
/** The legendary chameleon is three times easier to meet at night. */
export const NIGHT_LEGEND_BOOST = 3;
/** The chameleon hunt: each game day the legendary chameleon favours one trail the player can reach. There it is four times
 *  easier to meet (twelve times at night). Keeper Odell tells the player which trail it is. */
export const SIGHTING_BOOST = 4;
export function sightingTrail<T extends { n: number; trail: string }>(trials: T[], seals: number, playSeconds: number): T {
  const open = trials.filter(t => t.n <= seals + 1), day = Math.floor((playSeconds + 60) / DAY_SECONDS);
  return open[(day + 3) % open.length];
}
