// scratch: every organism's adult drawing converted to chunky 8-bit, in labelled sheets.
// usage: npx tsx scripts/_retro-all.ts outPrefix [perSheet] [px] [colours]
import { createCanvas } from '@napi-rs/canvas';
import fs from 'fs';
import { speciesSprite } from './art/render';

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
  // one-pixel black outline
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (on[i]) continue;
    if ((x > 0 && on[i - 1]) || (x < N - 1 && on[i + 1]) || (y > 0 && on[i - N]) || (y < N - 1 && on[i + N])) { out[i * 4] = 16; out[i * 4 + 1] = 10; out[i * 4 + 2] = 20; out[i * 4 + 3] = 255; } }
  return { data: out, n: N };
}

if (process.argv[1]?.endsWith('_retro-all.ts')) {
  const [prefix, perA, pxA, kA] = process.argv.slice(2), PER = +(perA ?? 54), N = +(pxA ?? 64), K = +(kA ?? 14);
  const all = JSON.parse(fs.readFileSync('content/creatures.json', 'utf8')); let list: any[] = all.creatures ?? all;
  if (process.env.IDS) { const want = process.env.IDS.split(','); list = list.filter(c => want.includes(c.id)); }
  const Z = +(process.env.ZOOM ?? 3), CELL = N * Z + 8, LAB = 20, COLS = +(process.env.COLS ?? 6);
  for (let s = 0; s * PER < list.length; s++) { const part = list.slice(s * PER, (s + 1) * PER), rows = Math.ceil(part.length / COLS);
    const c = createCanvas(CELL * COLS + 8, (CELL + LAB) * rows + 8), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#1c1710'; x.fillRect(0, 0, c.width, c.height);
    part.forEach((cr, i) => { const cx = 8 + (i % COLS) * CELL, cy = 8 + Math.floor(i / COLS) * (CELL + LAB); x.fillStyle = '#5a9a54'; x.fillRect(cx, cy, CELL - 8, CELL - 8 + LAB);
      const r = chunky(cr.id, 2, N, K), t = createCanvas(N, N), tx = t.getContext('2d'), im = tx.createImageData(N, N); im.data.set(r.data); tx.putImageData(im, 0, 0);
      x.drawImage(t as any, cx, cy, N * Z, N * Z); x.fillStyle = '#10200e'; x.font = 'bold 13px sans-serif'; x.textAlign = 'center';
      x.fillText(`${s * PER + i + 1}. ${cr.commonName ?? cr.name ?? cr.id}`.slice(0, 26), cx + (CELL - 8) / 2, cy + N * Z + 14); });
    fs.writeFileSync(`${prefix}-${s + 1}.png`, c.toBuffer('image/png')); console.log(`${prefix}-${s + 1}.png`, part.length); }
}
