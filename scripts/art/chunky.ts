import { existsSync, readFileSync } from 'node:fs';
// The chunky 8-bit finish every organism wears in the game (the player's pick, 2026-12-21): the detailed drawing is cut down to
// 64 big pixels a side in 14 colours of its own, each big pixel taking the colour most of its block wears, inside a one-pixel dark outline.
import { createCanvas, type Canvas } from '@napi-rs/canvas';
import { speciesSprite } from './render';

/** Pixel touch-ups for the full-grown sprite: [row, first column, one character per pixel]. '.' clears a pixel, ' ' leaves it alone.
 *  Great white shark (2026-12-22, after several tries at the jaws): a small mouth, three pixels across, with single white teeth set against the dark. */
/** the shark's mouths tried on 2026-12-22: 'teeth' a slit with single teeth, 'closed' a shut jaw line, 'grin' shut jaws with the tooth row showing, 'live' leaves the painter's own open jaws */
const SHARK_TAIL: [number, number, string][] = [[18, 51, 'DIIIIFE.....'], [19, 55, 'IFE.....'], [20, 56, 'DE......'], [22, 49, 'W']];
const SHARK_MOUTH: Record<string, [number, number, string][]> = {
  teeth: [[10, 56, 'CIF.....'], [11, 55, 'CWMIF....'], [12, 55, 'CMMWIF...'], [13, 54, 'CWMMIF....'], [14, 53, 'CMMWIF.....'], [15, 53, 'CWMMIF.....'], [16, 52, 'CMMWIF......'], [17, 52, 'CWMIIF......'], ...SHARK_TAIL],
  closed: [[10, 56, 'CIF.....'], [11, 55, 'CKIF.....'], [12, 55, 'CKIIF....'], [13, 54, 'CKIIF.....'], [14, 53, 'CKIIF......'], [15, 53, 'CKIIF......'], [16, 52, 'CKIIF.......'], [17, 52, 'CIIIF.......'], ...SHARK_TAIL],
  grin: [[10, 56, 'CIF.....'], [11, 55, 'CWWKIF...'], [12, 55, 'CWKKIF...'], [13, 54, 'CWWKIF....'], [14, 53, 'CWKKIF.....'], [15, 53, 'CWWKIF.....'], [16, 52, 'CWKKIF......'], [17, 52, 'CWKIIF......'], ...SHARK_TAIL],
};
const TOUCH: Record<string, { pal: Record<string, string>; rows: [number, number, string][] }> = {
  'great-white-shark': { pal: { W: '#f8ffff', M: '#390304', I: '#d0e7ef', F: '#a7b8c6', C: '#545e65', D: '#7f8e9b', E: '#1a334b', K: '#1c1016' }, rows: SHARK_MOUTH[process.env.SHARK ?? 'none'] ?? [] /* none since the close-up redesign (gws3): its jaws are big enough to draw */ },
};

export function chunky(id: string, st = 2, N = 64, K = 14): { data: Uint8ClampedArray; n: number } {
  // a drawing set pixel by pixel by hand (scripts/art/pixel/<id>-<stage>.json, made by scripts/_sharkpx9.py) replaces the painted one outright; scenery already carries alpha 254
  if (N === 64) { const f = new URL(`./pixel/${id}-${st}.json`, import.meta.url); if (existsSync(f)) return { data: new Uint8ClampedArray(Buffer.from(JSON.parse(readFileSync(f, 'utf8')).data, 'base64')), n: N }; }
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
  // hand-set pixels: a few features are too small for the drawing to land cleanly on the 64px grid (the shark's teeth), so they are placed pixel by pixel
  if (N === 64 && st === 2 && TOUCH[id]) for (const [y, x0, row] of TOUCH[id].rows) for (let i = 0; i < row.length; i++) { const ch = row[i], x = x0 + i, o = (y * N + x) * 4; if (ch === ' ' || x >= N) continue;
    if (ch === '.') { on[y * N + x] = 0; out[o + 3] = 0; continue; } const c = TOUCH[id].pal[ch]; on[y * N + x] = 1; out[o] = parseInt(c.slice(1, 3), 16); out[o + 1] = parseInt(c.slice(3, 5), 16); out[o + 2] = parseInt(c.slice(5, 7), 16); out[o + 3] = 255; }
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

const LAST: { key: string; r?: { data: Uint8ClampedArray; n: number } } = { key: '' };
/** One game frame: the 64px chunky sprite blown up with hard edges to `size` (256 in the atlases), so every big pixel is a clean square. */
export function chunkyFrame(id: string, st: number, size = 256, N = 64): Canvas {
  // the atlas asks for each sprite twice (big frame and icon): keep the last one, and let Node free the drawing canvases (they live outside its heap, so it does not notice them piling up)
  const key = `${id}/${st}/${N}`; if (LAST.key !== key) { LAST.key = key; LAST.r = chunky(id, st, N); (globalThis as { gc?: () => void }).gc?.(); }
  const r = LAST.r!, t = createCanvas(N, N), tx = t.getContext('2d'), im = tx.createImageData(N, N); im.data.set(r.data); tx.putImageData(im, 0, 0);
  if (size === N) return t; const c = createCanvas(size, size), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(t as never, 0, 0, size, size); return c;
}
