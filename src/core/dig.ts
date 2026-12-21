// The fossil dig: a small hidden-shape puzzle. Pure logic, so tests can play it.
import type { Rng } from './rng';

export const DIG = { cols: 6, rows: 4, bones: 6, picks: 13 };
export interface Dig { cols: number; rows: number; /** true where the fossil lies */ bone: boolean[]; /** cells already opened */ open: boolean[]; picks: number }

const nb8 = (d: { cols: number; rows: number }, i: number) => { const x = i % d.cols, y = Math.floor(i / d.cols), out: number[] = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const u = x + dx, v = y + dy; if ((dx || dy) && u >= 0 && v >= 0 && u < d.cols && v < d.rows) out.push(v * d.cols + u); } return out; };
const nb4 = (d: { cols: number; rows: number }, i: number) => nb8(d, i).filter(j => (j % d.cols === i % d.cols) !== (Math.floor(j / d.cols) === Math.floor(i / d.cols)));

/** A new dig: the fossil is one connected run of cells grown from a random start. */
export function makeDig(rng: Rng, o = DIG): Dig {
  const n = o.cols * o.rows, bone = new Array<boolean>(n).fill(false); let cells = [Math.floor(rng() * n)]; bone[cells[0]] = true;
  while (cells.length < o.bones) { const edge = [...new Set(cells.flatMap(c => nb4(o, c)).filter(j => !bone[j]))]; const j = edge[Math.floor(rng() * edge.length)]; bone[j] = true; cells.push(j); }
  return { cols: o.cols, rows: o.rows, bone, open: new Array<boolean>(n).fill(false), picks: o.picks };
}
/** How many of the (up to eight) cells around this one hold fossil. Shown on an opened empty cell. */
export const clue = (d: Dig, i: number) => nb8(d, i).filter(j => d.bone[j]).length;
export const bonesLeft = (d: Dig) => d.bone.filter((b, i) => b && !d.open[i]).length;
export const digState = (d: Dig): 'won' | 'lost' | 'play' => (bonesLeft(d) === 0 ? 'won' : d.picks <= 0 ? 'lost' : 'play');
/** Strike a cell. Returns what was found, or null when the strike is not allowed. */
export function strike(d: Dig, i: number): 'bone' | 'rock' | null {
  if (digState(d) !== 'play' || i < 0 || i >= d.open.length || d.open[i]) return null;
  d.open[i] = true; d.picks--; return d.bone[i] ? 'bone' : 'rock';
}
/** A careful player for tests and tuning: opens the cell most likely to hold fossil, going by the clues showing. */
export function solveStep(d: Dig): number {
  let best = -1, bs = -1;
  for (let i = 0; i < d.open.length; i++) { if (d.open[i]) continue; let s = 0.25;
    for (const j of nb8(d, i)) { if (!d.open[j]) continue; if (d.bone[j]) { s += 0.5; continue; } const c = clue(d, j), around = nb8(d, j), found = around.filter(k => d.open[k] && d.bone[k]).length, shut = around.filter(k => !d.open[k]).length; if (c - found <= 0) { s = -1; break; } s += (c - found) / shut; }
    if (s > bs) { bs = s; best = i; } }
  return best;
}
