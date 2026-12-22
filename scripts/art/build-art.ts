// npm run art: regenerates every PNG in public/assets from code. All art is original to this project.
import fs from 'fs';
import path from 'path';
import { creatureSprite, ART } from './creatures';
import { buildTileset, buildTileFx, buildMottle } from './tiles';
import { charSheet, LOOKS } from './chars';
import { titleBg, battleBackdrop, BATTLE_KEYS, capsule } from './backdrops';
import { buildFont } from './font';
import { flipH, mk } from './lib';
import { hasSpec } from './render';
import { chunkyFrame } from './chunky';
import { pixelate } from './pixel';

const root = path.resolve(import.meta.dirname, '../..');
const out = path.join(root, 'public/assets');
fs.mkdirSync(path.join(out, 'creatures'), { recursive: true }); fs.mkdirSync(path.join(out, 'chars'), { recursive: true });
const save = (rel: string, c: { toBuffer: (t: 'image/png') => Buffer }) => fs.writeFileSync(path.join(out, rel), c.toBuffer('image/png'));

// Creature atlases: 15 species per sheet, 3 growth stages each, 256px smooth frames facing right (the game flips foes), plus one
// pre-filtered atlas of 64px frames for small icons. Every creature in content/creatures.json must have art: a missing one stops the build.
const dex = (JSON.parse(fs.readFileSync(path.join(root, 'content/creatures.json'), 'utf8')).creatures as { id: string; number: number }[]).sort((a, b) => a.number - b.number);
fs.rmSync(path.join(out, 'creatures'), { recursive: true, force: true }); fs.mkdirSync(path.join(out, 'creatures'), { recursive: true });
const missing = dex.filter(c => !hasSpec(c.id)).map(c => c.id);
if (missing.length && !process.env.ART_ALLOW_MISSING) { console.error(`\nNO CREATURE ART for: ${missing.join(', ')}\nAdd a SPEC row for each id in scripts/art/species.ts (npm run art stops until every creature has art).\n`); process.exit(1); }
if (missing.length) console.warn(`WARNING (ART_ALLOW_MISSING): empty frames written for ${missing.join(', ')}`);
if (dex.some((c, i) => c.number !== i + 1)) { console.error('creature numbers must run 1..N with no gaps (atlas frames are found by number)'); process.exit(1); }
const FR = 256, PER = 15, SM = 64, SMC = 30;
const small = mk(SM * SMC, SM * Math.ceil(dex.length * 3 / SMC)), smx = small.getContext('2d');
for (let sh = 0; sh * PER < dex.length; sh++) {
  const atlas = mk(FR * 15, FR * Math.ceil(PER * 3 / 15)), ax = atlas.getContext('2d');
  dex.slice(sh * PER, sh * PER + PER).forEach((c, i) => { if (!hasSpec(c.id)) return; for (let st = 0; st < 3; st++) { const f = i * 3 + st, g = (c.number - 1) * 3 + st;
    // 3.0: the chunky 8-bit finish. The big frame is the 64px sprite at 4x with hard edges; the icon atlas holds the same 64px sprite as it is.
    ax.drawImage(chunkyFrame(c.id, st, FR) as never, (f % 15) * FR, Math.floor(f / 15) * FR); smx.drawImage(chunkyFrame(c.id, st, SM) as never, (g % SMC) * SM, Math.floor(g / SMC) * SM); } });
  save(`creatures/sheet-${sh}.png`, atlas);
}
save('creatures/small.png', small);
// World art at 4x: tiles (64px, each padded by its own edge pixels), effect frames, people, backdrops.
save('tiles.png', buildTileset()); save('mottle.png', buildMottle());
{ const fx = buildTileFx(); save('tilefx.png', fx.canvas); fs.writeFileSync(path.join(out, 'tiles.json'), JSON.stringify(fx.info)); }
for (const [k, look] of Object.entries(LOOKS)) save(`chars/${k}.png`, charSheet(look));
save('title.png', pixelate(titleBg(), 2, { step: 6, colors: 96 })); save('capsule.png', capsule());
for (const k of BATTLE_KEYS) save(`battle-${k}.png`, pixelate(battleBackdrop(k), 2, { step: 6, colors: 72 }));
const f = buildFont(import.meta.dirname); fs.writeFileSync(path.join(out, 'font.xml'), f.xml);
// two ink colours so text stays readable even in the Canvas renderer, where tinting is unavailable
for (const [name, rgb] of [['font-light', [255, 250, 236]], ['font-dark', [43, 29, 18]]] as const) {
  const x = f.png.getContext('2d'), d = x.getImageData(0, 0, f.png.width, f.png.height);
  for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3]) { d.data[i] = rgb[0]; d.data[i + 1] = rgb[1]; d.data[i + 2] = rgb[2]; }
  const c = (await import('@napi-rs/canvas')).createCanvas(f.png.width, f.png.height); c.getContext('2d').putImageData(d, 0, 0); save(name + '.png', c);
}
console.log('art built');

// app icons: an adult Allosaurus on banded strata, upscaled with hard pixels
{
  const { createCanvas } = await import('@napi-rs/canvas');
  fs.mkdirSync(path.join(root, 'public/icons'), { recursive: true });
  const base = createCanvas(48, 48), x = base.getContext('2d');
  x.fillStyle = '#2f6f73'; x.fillRect(0, 0, 48, 48); x.fillStyle = '#3f8a7c'; x.fillRect(0, 26, 48, 10);
  ['#c27c46', '#8f5634', '#5c3a26'].forEach((c, i) => { x.fillStyle = c; x.fillRect(0, 38 + i * 4, 48, 4); });
  x.drawImage(flipH(creatureSprite('allosaurus', 2, 44)) as never, 2, 2);
  for (const size of [192, 512]) {
    const c = createCanvas(size, size), y = c.getContext('2d'); y.imageSmoothingEnabled = false;
    y.drawImage(base as never, 0, 0, size, size);
    fs.writeFileSync(path.join(root, `public/icons/icon-${size}.png`), c.toBuffer('image/png'));
  }
}
console.log('icons built');
