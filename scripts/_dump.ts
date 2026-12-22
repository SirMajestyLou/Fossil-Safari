// scratch: print a region of an organism's 64px sprite as hex colours, for pixel touch-ups
import { chunky } from './art/chunky';
const [id, x0, y0, x1, y1] = process.argv.slice(2); const r = chunky(id, 2), d = r.data, pal = new Map<string, string>(); let out = '';
for (let y = +y0; y <= +y1; y++) { let row = String(y).padStart(2) + ' '; for (let x = +x0; x <= +x1; x++) { const i = (y * 64 + x) * 4; if (d[i + 3] < 8) { row += '. '; continue; } const h = '#' + [d[i], d[i + 1], d[i + 2]].map(v => v.toString(16).padStart(2, '0')).join(''); if (!pal.has(h)) pal.set(h, String.fromCharCode(65 + pal.size)); row += pal.get(h) + ' '; } out += row + '\n'; }
console.log('   ' + Array.from({ length: +x1 - +x0 + 1 }, (_, i) => String((+x0 + i) % 10)).join(' ')); console.log(out); console.log([...pal].map(([h, c]) => c + '=' + h).join(' '));
