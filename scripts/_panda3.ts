// scratch: three panda poses side by side. usage: npx tsx scripts/_panda3.ts out.png (each pose rendered in its own process via PANDA env)
import { createCanvas, loadImage } from '@napi-rs/canvas';
import fs from 'fs';
const [out, ...ins] = process.argv.slice(2), L = (process.env.LABELS ?? 'A|B|C').split('|'), NAMES = (process.env.NAMES ?? '').split('|');
(async () => { const im = await Promise.all(ins.map(f => loadImage(f))), W = im[0].width, H = im[0].height, c = createCanvas(W * im.length, H), x = c.getContext('2d');
  im.forEach((m, i) => { x.drawImage(m, i * W, 0); x.fillStyle = '#5a9a54'; x.fillRect(i * W + 12, H - 30, W - 24, 22); x.fillStyle = '#10200e'; x.font = 'bold 18px sans-serif'; x.textAlign = 'center'; x.fillText(`${L[i]}. ${NAMES[i] ?? ''}`, i * W + W / 2, H - 13); });
  fs.writeFileSync(out, c.toBuffer('image/png')); })();
