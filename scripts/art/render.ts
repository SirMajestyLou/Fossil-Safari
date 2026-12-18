// Draws any round-2 species from its spec, auto-fitted into a square sprite.
import { createCanvas } from '@napi-rs/canvas';
import { sprite, type Ctx } from './lib';
import { SPEC } from './species';
import * as A from './plans-a';
import * as B from './plans-b';
import * as C from './plans-c';
const PLANS: Record<string, (x: Ctx, st: number, s: any) => void> = {
  theropod: A.theropod, sauropod: A.sauropod, ornithopod: A.ornithopod, quadDino: A.quadDino, sprawler: A.sprawler,
  mammal: B.mammal, bird: B.bird, pterosaur: B.pterosaur, bat: B.bat, marine: B.marine, fish: B.fish,
  arthropod: C.arthropod, plant: C.plant,
};
export const hasSpec = (id: string) => !!SPEC[id];
export function drawSpecies(x: Ctx, id: string, st: number) { const s = SPEC[id]; PLANS[s.p](x, st, s); }
const BOX = new Map<string, number[]>();
/** Bounding box of a stage drawing in plan units, measured from a large test render. */
export function measure(id: string, st: number) {
  const key = id + st; if (BOX.has(key)) return BOX.get(key)!;
  const S = 3, W = 900, H = 600, OX = 300, OY = 400, c = createCanvas(W, H), x = c.getContext('2d') as unknown as Ctx;
  x.translate(OX, OY); x.scale(S, S); drawSpecies(x, id, st);
  const d = c.getContext('2d').getImageData(0, 0, W, H).data; let a = W, b = H, e = -1, f = -1;
  for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) if (d[(y * W + X) * 4 + 3] > 40) { if (X < a) a = X; if (X > e) e = X; if (y < b) b = y; if (y > f) f = y; }
  const r = [(a - OX) / S, (b - OY) / S, (e + 1 - OX) / S, (f + 1 - OY) / S]; BOX.set(key, r); return r;
}
const STAGE_SCALE = [0.6, 0.8, 1];
/** Sprite facing right; the adult fills the frame, younger stages are smaller, feet on the bottom edge. */
export function speciesSprite(id: string, st: number, size: number) {
  const [ax0, ay0, ax1, ay1] = measure(id, 2), aw = ax1 - ax0, ah = ay1 - ay0;
  const [x0, y0, x1, y1] = measure(id, st), bw = x1 - x0, bh = y1 - y0;
  const k = Math.min((size - 6) / Math.max(aw, ah) * STAGE_SCALE[st], (size - 6) / Math.max(bw, bh));
  return sprite(size, size, x => { x.translate((size - bw * k) / 2 - x0 * k, size - 3 - bh * k - y0 * k); x.scale(k, k); drawSpecies(x, id, st); }, { dither: 8 });
}
