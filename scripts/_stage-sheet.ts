// scratch: the three growth stages of every organism in the chunky finish, side by side.
// usage: npx tsx scripts/_stage-sheet.ts outPrefix   (env IDS, ZOOM, COLS, PER)
import { createCanvas } from '@napi-rs/canvas';
import fs from 'fs';
import { chunkyFrame } from './art/chunky';
const prefix = process.argv[2], all = JSON.parse(fs.readFileSync('content/creatures.json', 'utf8')); let list: any[] = all.creatures ?? all;
if (process.env.IDS) { const want = process.env.IDS.split(','); list = list.filter(c => want.includes(c.id)); }
const Z = +(process.env.ZOOM ?? 2), N = 64, COLS = +(process.env.COLS ?? 5), PER = +(process.env.PER ?? 40), CW = N * Z * 3 + 8, CH = N * Z + 22;
for (let s = 0; s * PER < list.length; s++) { const part = list.slice(s * PER, (s + 1) * PER), rows = Math.ceil(part.length / COLS);
  const c = createCanvas(CW * COLS + 8, CH * rows + 8), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#1c1710'; x.fillRect(0, 0, c.width, c.height);
  part.forEach((cr, i) => { const cx = 8 + (i % COLS) * CW, cy = 8 + Math.floor(i / COLS) * CH; x.fillStyle = '#5a9a54'; x.fillRect(cx, cy, CW - 8, CH - 6);
    for (let st = 0; st < 3; st++) x.drawImage(chunkyFrame(cr.id, st, N) as never, cx + st * N * Z, cy, N * Z, N * Z);
    x.fillStyle = '#10200e'; x.font = 'bold 12px sans-serif'; x.textAlign = 'center'; x.fillText(`${cr.number}. ${cr.commonName ?? cr.name ?? cr.id}`.slice(0, 30), cx + (CW - 8) / 2, cy + N * Z + 12); });
  fs.writeFileSync(`${prefix}-${s + 1}.png`, c.toBuffer('image/png')); console.log(`${prefix}-${s + 1}.png`, part.length); }
