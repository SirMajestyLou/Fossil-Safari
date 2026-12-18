export type Rng = () => number;
/** Small seedable PRNG (mulberry32) so battles can be replayed in tests. */
export function makeRng(seed = Date.now()): Rng {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const randInt = (r: Rng, min: number, max: number) => min + Math.floor(r() * (max - min + 1));
export function weighted<T extends { weight: number }>(r: Rng, list: T[]): T { const total = list.reduce((s, e) => s + e.weight, 0); let x = r() * total; for (const e of list) { if ((x -= e.weight) < 0) return e; } return list[list.length - 1]; }
