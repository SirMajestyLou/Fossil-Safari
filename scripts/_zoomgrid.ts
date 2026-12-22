// scratch: a region of an organism's 64px sprite, blown up with a labelled pixel grid
import { createCanvas } from '@napi-rs/canvas'; import fs from 'fs'; import { chunky } from './art/chunky';
const [out, id, x0s, y0s, x1s, y1s] = process.argv.slice(2), x0 = +x0s, y0 = +y0s, x1 = +x1s, y1 = +y1s, Z = 28, r = chunky(id, 2), d = r.data;
const c = createCanvas((x1 - x0 + 1) * Z + 30, (y1 - y0 + 1) * Z + 30), g = c.getContext('2d'); g.fillStyle = '#5a9a54'; g.fillRect(0, 0, c.width, c.height); g.font = '11px sans-serif'; g.textAlign = 'center';
for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = (y * 64 + x) * 4; if (d[i + 3] > 8) { g.fillStyle = `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`; g.fillRect(30 + (x - x0) * Z, 30 + (y - y0) * Z, Z, Z); } g.strokeStyle = 'rgba(0,0,0,0.25)'; g.strokeRect(30 + (x - x0) * Z + 0.5, 30 + (y - y0) * Z + 0.5, Z, Z); }
g.fillStyle = '#000'; for (let x = x0; x <= x1; x++) g.fillText(String(x), 30 + (x - x0) * Z + Z / 2, 20); for (let y = y0; y <= y1; y++) g.fillText(String(y), 14, 30 + (y - y0) * Z + Z / 2 + 4);
fs.writeFileSync(out, c.toBuffer('image/png'));
