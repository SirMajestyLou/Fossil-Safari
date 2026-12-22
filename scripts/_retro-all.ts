// scratch: every organism's adult drawing converted to chunky 8-bit, in labelled sheets.
// usage: npx tsx scripts/_retro-all.ts outPrefix [perSheet] [px] [colours]
import { createCanvas } from '@napi-rs/canvas';
import fs from 'fs';
import { chunky } from './art/chunky';

if (process.argv[1]?.endsWith('_retro-all.ts')) {
  const [prefix, perA, pxA, kA] = process.argv.slice(2), PER = +(perA ?? 54), N = +(pxA ?? 64), K = +(kA ?? 14);
  const all = JSON.parse(fs.readFileSync('content/creatures.json', 'utf8')); let list: any[] = all.creatures ?? all;
  if (process.env.IDS) { const want = process.env.IDS.split(','); list = list.filter(c => want.includes(c.id)); }
  const Z = +(process.env.ZOOM ?? 3), CELL = N * Z + 8, LAB = 20, COLS = +(process.env.COLS ?? 6);
  for (let s = 0; s * PER < list.length; s++) { const part = list.slice(s * PER, (s + 1) * PER), rows = Math.ceil(part.length / COLS);
    const c = createCanvas(CELL * COLS + 8, (CELL + LAB) * rows + 8), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#1c1710'; x.fillRect(0, 0, c.width, c.height);
    part.forEach((cr, i) => { const cx = 8 + (i % COLS) * CELL, cy = 8 + Math.floor(i / COLS) * (CELL + LAB); x.fillStyle = '#5a9a54'; x.fillRect(cx, cy, CELL - 8, CELL - 8 + LAB);
      const r = chunky(cr.id, +(process.env.ST ?? 2), N, K), t = createCanvas(N, N), tx = t.getContext('2d'), im = tx.createImageData(N, N); im.data.set(r.data); tx.putImageData(im, 0, 0);
      x.drawImage(t as any, cx, cy, N * Z, N * Z); x.fillStyle = '#10200e'; x.font = 'bold 13px sans-serif'; x.textAlign = 'center';
      x.fillText(`${s * PER + i + 1}. ${cr.commonName ?? cr.name ?? cr.id}`.slice(0, 26), cx + (CELL - 8) / 2, cy + N * Z + 14); });
    fs.writeFileSync(`${prefix}-${s + 1}.png`, c.toBuffer('image/png')); console.log(`${prefix}-${s + 1}.png`, part.length); }
}
