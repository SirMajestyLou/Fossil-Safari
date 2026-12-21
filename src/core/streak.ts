// Catch streaks (2.3): netting the same organism again and again builds a chain. The longer the chain, the more often that
// organism turns up, the likelier a rare colour, and the higher its level. Catching something else starts a new chain; running
// from the chained organism, or blacking out, ends it.
export interface Streak { species: string; n: number }

/** Streak length after which nothing improves further. */
export const STREAK_CAP = 30;
/** The best rare-colour odds a streak can reach. */
export const STREAK_BEST_RARE = 1 / 25;

export function afterCatch(s: Streak | undefined, species: string): Streak { return s && s.species === species ? { species, n: s.n + 1 } : { species, n: 1 }; }
/** Does this battle result end the streak? */
export function breaks(s: Streak | undefined, species: string, result: 'win' | 'lose' | 'run' | 'caught'): boolean { return !!s && s.n > 0 && (result === 'lose' || (result === 'run' && s.species === species)); }
/** Rare-colour odds for the chained organism. */
export function streakRareOdds(base: number, n: number): number { if (n < 2) return base; return Math.max(base, Math.min(STREAK_BEST_RARE, base * (1 + (Math.min(n, STREAK_CAP) - 1) * 0.25))); }
/** Chance that the next wild organism in a place where the chained one lives is the chained one. */
export function streakPull(n: number): number { return n < 2 ? 0 : Math.min(0.5, 0.1 + 0.04 * Math.min(n, STREAK_CAP)); }
/** Extra levels on the chained organism. */
export function streakLevels(n: number): number { return Math.min(3, Math.floor(Math.min(n, STREAK_CAP) / 5)); }
