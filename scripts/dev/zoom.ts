import { createCanvas } from '@napi-rs/canvas';
import { writeFileSync } from 'fs';
import { speciesSprite } from '../art/render';
const ids = process.argv.slice(2), sz = 128, Z = 2;
const c = createCanvas(ids.length * sz * Z, sz * Z * 2), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#e8e4d8'; x.fillRect(0, 0, c.width, c.height);
ids.forEach((id, i) => { x.drawImage(speciesSprite(id, 2, sz) as any, i * sz * Z, 0, sz * Z, sz * Z); x.drawImage(speciesSprite(id, 0, sz) as any, i * sz * Z, sz * Z, sz * Z, sz * Z); });
writeFileSync('/home/user/scratch/zoom.png', c.toBuffer('image/png'));
