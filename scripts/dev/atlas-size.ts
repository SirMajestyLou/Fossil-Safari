// Size and time of the creature atlases for the agreed 0.3.0 roster (before content/creatures.json lists it): npx tsx scripts/dev/atlas-size.ts
import { createCanvas } from '@napi-rs/canvas';
import { speciesSprite, shrink } from '../art/render';
import { ALL } from './roster';
const t0 = Date.now(), FR = 256; let bytes = 0;
const small = createCanvas(64 * 30, 64 * 15), sx = small.getContext('2d');
for (let sh = 0; sh * 15 < ALL.length; sh++) { const a = createCanvas(FR * 15, FR * 3), x = a.getContext('2d');
  ALL.slice(sh * 15, sh * 15 + 15).forEach((id, i) => { for (let st = 0; st < 3; st++) { const f = i * 3 + st, g = (sh * 15 + i) * 3 + st, spr = speciesSprite(id, st, FR); x.drawImage(spr as never, (f % 15) * FR, Math.floor(f / 15) * FR); sx.drawImage(shrink(spr, 64) as never, (g % 30) * 64, Math.floor(g / 30) * 64); } });
  bytes += a.toBuffer('image/png').length; }
bytes += small.toBuffer('image/png').length;
console.log(`${ALL.length} species: ${(bytes / 1048576).toFixed(2)} MB in 11 files, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
