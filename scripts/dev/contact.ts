// Contact sheets straight from SPEC (no content files needed):
//   npx tsx scripts/dev/contact.ts <out.png> [--stages] [--size 256] [--cols 6] [--small] <ids | island names | all>
import { createCanvas } from '@napi-rs/canvas';
import { writeFileSync } from 'fs';
import { speciesSprite, hasSpec, shrink } from '../art/render';
import { ROSTER, ALL } from './roster';
const args = process.argv.slice(2), out = args.shift()!; let stages = false, size = 256, cols = 0, small = false; const ids: string[] = [];
for (let i = 0; i < args.length; i++) { const a = args[i]; if (a === '--stages') stages = true; else if (a === '--small') small = true; else if (a === '--size') size = +args[++i]; else if (a === '--cols') cols = +args[++i]; else if (a === 'all') ids.push(...ALL); else if (ROSTER[a]) ids.push(...ROSTER[a]); else ids.push(a); }
const per = stages ? 3 : 1, cw = size * per + (small ? 80 : 0) + 8, ch = size + 22; cols ||= stages ? 2 : 6;
const rows = Math.ceil(ids.length / cols), c = createCanvas(cols * cw, rows * ch), x = c.getContext('2d');
x.fillStyle = '#b9c9a6'; x.fillRect(0, 0, c.width, c.height); const t0 = Date.now(), miss: string[] = [];
ids.forEach((id, i) => { const cx = (i % cols) * cw, cy = Math.floor(i / cols) * ch;
  x.fillStyle = i % 2 ? '#c9d6b8' : '#d6dfc8'; x.fillRect(cx + 2, cy + 2, cw - 4, ch - 4);
  x.fillStyle = '#1a1a1a'; x.font = 'bold 15px sans-serif'; x.fillText(id, cx + 8, cy + 18);
  if (!hasSpec(id)) { miss.push(id); x.fillStyle = '#c02020'; x.fillText('NO ART', cx + 40, cy + 80); return; }
  for (let k = 0; k < per; k++) { const st = stages ? k : 2, spr = speciesSprite(id, st, size); x.drawImage(spr as never, cx + 4 + k * size, cy + 20);
    if (small && st === 2) { x.drawImage(shrink(spr, 64) as never, cx + per * size + 8, cy + 30); x.drawImage(shrink(spr, 32) as never, cx + per * size + 8, cy + 110); } } });
writeFileSync(out, c.toBuffer('image/png')); console.log(`wrote ${out}: ${ids.length} species, ${Date.now() - t0} ms`, miss.length ? 'MISSING ' + miss.join(' ') : '');
