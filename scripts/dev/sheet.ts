import { createCanvas } from '@napi-rs/canvas';
import { writeFileSync } from 'fs';
import { SPEC } from '../art/species';
import { speciesSprite } from '../art/render';
const ids = Object.keys(SPEC), from = +(process.argv[2] || 0), n = +(process.argv[3] || 40), sz = 128, cols = 5;
const list = ids.slice(from, from + n), rows = Math.ceil(list.length / cols);
const c = createCanvas(cols * (sz * 3 + 8), rows * (sz + 14)), x = c.getContext('2d'); x.fillStyle = '#e8e4d8'; x.fillRect(0, 0, c.width, c.height);
list.forEach((id, i) => { const cx = (i % cols) * (sz * 3 + 8), cy = Math.floor(i / cols) * (sz + 14);
  for (let st = 0; st < 3; st++) { try { x.drawImage(speciesSprite(id, st, sz) as any, cx + st * sz, cy + 12); } catch (e: any) { console.log(id, st, e.message.split('\n')[0]); } }
  x.fillStyle = '#000'; x.font = '11px sans-serif'; x.fillText(id, cx + 4, cy + 10); });
writeFileSync(`/home/user/scratch/sheet-${from}.png`, c.toBuffer('image/png')); console.log('ok', list.length);
