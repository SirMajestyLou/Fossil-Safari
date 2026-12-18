// Rasterise the OFL font "Jersey 10" into a hard-edged bitmap font (PNG + BMFont XML).
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import path from 'path';

export function buildFont(dir: string, px = 15) {
  GlobalFonts.registerFromPath(path.join(dir, 'Jersey10-Regular.ttf'), 'Jersey10');
  const chars: number[] = []; for (let c = 32; c < 127; c++) chars.push(c); for (let c = 160; c < 256; c++) chars.push(c); chars.push(0x2026, 0x2019, 0x201c, 0x201d, 0x2013, 0x2014);
  const cell = 16, cols = 16, rows = Math.ceil(chars.length / cols);
  const c = createCanvas(cols * cell, rows * cell), x = c.getContext('2d');
  x.font = `${px}px Jersey10`; x.textBaseline = 'alphabetic'; x.fillStyle = '#ffffff';
  const base = 11; const info: string[] = []; const advs: number[] = [];
  chars.forEach((code, i) => {
    const ch = String.fromCharCode(code), cx = (i % cols) * cell, cy = Math.floor(i / cols) * cell;
    x.fillText(ch, cx, cy + base);
    advs.push(Math.max(2, Math.round(x.measureText(ch).width)));
  });
  const d = x.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) { const on = d.data[i + 3] > 120; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = on ? 255 : 0; }
  x.putImageData(d, 0, 0);
  // crop each glyph to its lit pixels so side bearings never clip letters like I or l
  chars.forEach((code, i) => {
    const cx = (i % cols) * cell, cy = Math.floor(i / cols) * cell; let mn = cell, mx = -1;
    for (let yy = 0; yy < cell; yy++) for (let xx = 0; xx < cell; xx++) if (d.data[((cy + yy) * c.width + cx + xx) * 4 + 3]) { mn = Math.min(mn, xx); mx = Math.max(mx, xx); }
    if (mx < 0) { mn = 0; mx = 0; }
    const adv = code === 32 ? 3 : Math.max(advs[i], mx + 2);
    info.push(`  <char id="${code}" x="${cx + mn}" y="${cy}" width="${mx - mn + 1}" height="${cell}" xoffset="${mn}" yoffset="0" xadvance="${adv}" page="0" chnl="15" />`);
  });
  const xml = `<?xml version="1.0"?>\n<font>\n <info face="Jersey10" size="${px}" bold="0" italic="0" charset="" unicode="1" stretchH="100" smooth="0" aa="0" padding="0,0,0,0" spacing="0,0"/>\n <common lineHeight="13" base="${base}" scaleW="${c.width}" scaleH="${c.height}" pages="1" packed="0"/>\n <pages><page id="0" file="font.png"/></pages>\n <chars count="${chars.length}">\n${info.join('\n')}\n </chars>\n</font>\n`;
  return { png: c, xml };
}
