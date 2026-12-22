// The chunky 8-bit finish every organism wears in the game (the player's pick, 2026-12-21): the detailed drawing is cut down to
// 64 big pixels a side in 14 colours of its own, each big pixel taking the colour most of its block wears, inside a one-pixel dark outline.
import { createCanvas, type Canvas } from '@napi-rs/canvas';
import { speciesSprite } from './render';

export function chunky(id: string, st = 2, N = 64, K = 14): { data: Uint8ClampedArray; n: number } {
  const B = Math.ceil(256 / N), SRC = N * B, src = (speciesSprite(id, st, SRC) as any).getContext('2d').getImageData(0, 0, SRC, SRC).data;
  const grade = (r: number, g: number, b: number) => { const l = 0.3 * r + 0.59 * g + 0.11 * b, s = 1.3; return [l + (r - l) * s, l + (g - l) * s, l + (b - l) * s].map(v => Math.max(0, Math.min(255, (v - 128) * 1.12 + 128))); };
  const dist = (c: number[], p: number[]) => (c[0] - p[0]) ** 2 * 0.3 + (c[1] - p[1]) ** 2 * 0.59 + (c[2] - p[2]) ** 2 * 0.11;
  // the palette comes from the full drawing, not from blurred blocks, and is seeded with the colours furthest apart, so small accents (teeth, eyes, tongue) keep a colour of their own
  const pts: number[][] = []; for (let k = 0; k < SRC * SRC; k += 3) if (src[k * 4 + 3] >= 128) pts.push(grade(src[k * 4], src[k * 4 + 1], src[k * 4 + 2]));
  if (!pts.length) return { data: new Uint8ClampedArray(N * N * 4), n: N };
  const mean = [0, 1, 2].map(i => pts.reduce((a, p) => a + p[i], 0) / pts.length); let cen: number[][] = [mean];
  const dmin = pts.map(p => dist(mean, p));
  while (cen.length < K) { let bi = 0; for (let i = 1; i < pts.length; i++) if (dmin[i] > dmin[bi]) bi = i; const c = [...pts[bi]]; cen.push(c); for (let i = 0; i < pts.length; i++) { const d = dist(c, pts[i]); if (d < dmin[i]) dmin[i] = d; } }
  const near = (p: number[]) => { let bi = 0, bd = 1e12; for (let i = 0; i < cen.length; i++) { const d = dist(cen[i], p); if (d < bd) { bd = d; bi = i; } } return bi; };
  for (let it = 0; it < 6; it++) { const sum = cen.map(() => [0, 0, 0, 0]); for (const p of pts) { const s = sum[near(p)]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; } cen = cen.map((c, i) => (sum[i][3] ? [sum[i][0] / sum[i][3], sum[i][1] / sum[i][3], sum[i][2] / sum[i][3]] : c)); }
  // each big pixel takes the palette colour most of its block wears, so edges stay crisp instead of smeared
  const out = new Uint8ClampedArray(N * N * 4), on = new Uint8Array(N * N), votes = new Float32Array(K);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { votes.fill(0); let a = 0;
    for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const k = ((y * B + j) * SRC + x * B + i) * 4; if (src[k + 3] < 128) continue; a++; votes[near(grade(src[k], src[k + 1], src[k + 2]))]++; }
    if (a < B * B * 0.45) continue; let bi = 0; for (let i = 1; i < K; i++) if (votes[i] > votes[bi]) bi = i;
    const c = cen[bi], o = (y * N + x) * 4; on[y * N + x] = 1; out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 255; }
  // scenery pixels (ground, logs, water) carry alpha 254 instead of 255: invisible, and it tells the game's rare-colour painter to leave them alone
  { const idd = (speciesSprite(id, st, SRC, true) as any).getContext('2d').getImageData(0, 0, SRC, SRC).data;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (!on[y * N + x]) continue; let pr = 0, bo = 0;
      for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const k = ((y * B + j) * SRC + x * B + i) * 4; if (idd[k + 3] < 128) continue; if ((idd[k] + idd[k + 2]) / 2 - idd[k + 1] > 60) pr++; else bo++; }
      if (pr > bo) out[(y * N + x) * 4 + 3] = 254; } }
  // one-pixel black outline
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (on[i]) continue;
    if ((x > 0 && on[i - 1]) || (x < N - 1 && on[i + 1]) || (y > 0 && on[i - N]) || (y < N - 1 && on[i + N])) { out[i * 4] = 16; out[i * 4 + 1] = 10; out[i * 4 + 2] = 20; out[i * 4 + 3] = 255; } }
  return { data: out, n: N };
}

/** One game frame: the 64px chunky sprite blown up with hard edges to `size` (256 in the atlases), so every big pixel is a clean square. */
export function chunkyFrame(id: string, st: number, size = 256, N = 64): Canvas {
  const r = chunky(id, st, N), t = createCanvas(N, N), tx = t.getContext('2d'), im = tx.createImageData(N, N); im.data.set(r.data); tx.putImageData(im, 0, 0);
  if (size === N) return t; const c = createCanvas(size, size), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(t as never, 0, 0, size, size); return c;
}
