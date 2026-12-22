// scratch: every organism's adult drawing converted to chunky 8-bit, in labelled sheets.
// usage: npx tsx scripts/_retro-all.ts outPrefix [perSheet] [px] [colours]
import { createCanvas } from '@napi-rs/canvas';
import fs from 'fs';
import { chunky } from './art/chunky';

/** the game's rare-colour rule (src/world/sprites.ts rareTex), for review sheets */
function rare(p: Uint8ClampedArray, species: string) { let hh = 7; for (const ch of species) hh = (hh * 31 + ch.charCodeAt(0)) >>> 0; const turn = 0.3 + (hh % 41) / 100;
  const h2 = (a: number, b: number, t: number) => { t = (t % 1 + 1) % 1; return t < 1 / 6 ? a + (b - a) * 6 * t : t < 0.5 ? b : t < 2 / 3 ? a + (b - a) * (2 / 3 - t) * 6 : a; };
  for (let i = 0; i < p.length; i += 4) { if (p[i + 3] < 8 || (p[i + 3] > 249 && p[i + 3] < 255)) continue;
    const r = p[i] / 255, g = p[i + 1] / 255, b = p[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, dl = mx - mn; let h = 0, s = 0;
    if (dl > 0.001) { s = l > 0.5 ? dl / (2 - mx - mn) : dl / (mx + mn); h = mx === r ? ((g - b) / dl + (g < b ? 6 : 0)) / 6 : mx === g ? ((b - r) / dl + 2) / 6 : ((r - g) / dl + 4) / 6; }
    if (s < 0.16) { if (l < 0.16 || l > 0.93) continue; h = 0.115; s = 0.62 * Math.min(1, (0.16 - s) / 0.08 + 0.5); } else { h = (h + turn) % 1; s = Math.min(1, s * 1.12); }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, pp = 2 * l - q; p[i] = Math.round(h2(pp, q, h + 1 / 3) * 255); p[i + 1] = Math.round(h2(pp, q, h) * 255); p[i + 2] = Math.round(h2(pp, q, h - 1 / 3) * 255); } }
if (process.argv[1]?.endsWith('_retro-all.ts')) {
  const [prefix, perA, pxA, kA] = process.argv.slice(2), PER = +(perA ?? 54), N = +(pxA ?? 64), K = +(kA ?? 14);
  const all = JSON.parse(fs.readFileSync('content/creatures.json', 'utf8')); let list: any[] = all.creatures ?? all;
  if (process.env.IDS) { const want = process.env.IDS.split(','); list = list.filter(c => want.includes(c.id)); }
  const Z = +(process.env.ZOOM ?? 3), CELL = N * Z + 8, LAB = 20, COLS = +(process.env.COLS ?? 6);
  for (let s = 0; s * PER < list.length; s++) { const part = list.slice(s * PER, (s + 1) * PER), rows = Math.ceil(part.length / COLS);
    const c = createCanvas(CELL * COLS + 8, (CELL + LAB) * rows + 8), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#1c1710'; x.fillRect(0, 0, c.width, c.height);
    part.forEach((cr, i) => { const cx = 8 + (i % COLS) * CELL, cy = 8 + Math.floor(i / COLS) * (CELL + LAB); x.fillStyle = '#5a9a54'; x.fillRect(cx, cy, CELL - 8, CELL - 8 + LAB);
      const r = chunky(cr.id, +(process.env.ST ?? 2), N, K); if (process.env.MASK) { const p = r.data; for (let i = 0; i < p.length; i += 4) if (p[i + 3] === 254) { p[i] = 255; p[i + 1] = (p[i + 1] / 3) | 0; p[i + 2] = 255; } } if (process.env.RARE) rare(r.data, cr.id); const t = createCanvas(N, N), tx = t.getContext('2d'), im = tx.createImageData(N, N); im.data.set(r.data); tx.putImageData(im, 0, 0);
      x.drawImage(t as any, cx, cy, N * Z, N * Z); x.fillStyle = '#10200e'; x.font = 'bold 13px sans-serif'; x.textAlign = 'center';
      x.fillText(`${s * PER + i + 1}. ${cr.commonName ?? cr.name ?? cr.id}`.slice(0, 26), cx + (CELL - 8) / 2, cy + N * Z + 14); });
    fs.writeFileSync(`${prefix}-${s + 1}.png`, c.toBuffer('image/png')); console.log(`${prefix}-${s + 1}.png`, part.length); }
}
