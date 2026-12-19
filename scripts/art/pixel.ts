// The pixel pass. Every picture is first drawn smooth at 4x, then reduced to hard square pixels with flat colours: each block
// of `block` x `block` source pixels becomes one colour. Outlines win their block so they stay unbroken, colours snap to a
// coarse grid so gradients turn into bands, and edges are either solid or clear (true see-through areas keep a few levels).
import { createCanvas, type Canvas } from '@napi-rs/canvas';

export interface PixelOpts { /** colour grid step (bigger = fewer colours) */ step?: number; /** luminance under which a pixel counts as outline */ dark?: number; ox?: number; oy?: number; /** reduce the whole picture to this many colours */ colors?: number; /** darken the rim of every solid shape (0..1), like an inked sprite outline */ rim?: number }
export function pixelate(src: Canvas, block: number, o: PixelOpts = {}): Canvas {
  const w = src.width, h = src.height, step = o.step ?? 12, darkL = o.dark ?? 58, ox = o.ox ?? 0, oy = o.oy ?? 0;
  const sd = src.getContext('2d').getImageData(0, 0, w, h), s = sd.data, out = createCanvas(w, h), og = out.getContext('2d'), od = og.createImageData(w, h), d = od.data;
  const q = (v: number) => Math.max(0, Math.min(255, Math.round(v / step) * step));
  for (let by = oy - (oy ? block : 0); by < h; by += block) for (let bx = ox - (ox ? block : 0); bx < w; bx += block) {
    let n = 0, solid = 0, mid = 0, aSum = 0, r = 0, g = 0, b = 0, dn = 0, dr = 0, dg = 0, db = 0, tr = 0, tg = 0, tb = 0, tn = 0;
    for (let y = Math.max(0, by); y < Math.min(h, by + block); y++) for (let x = Math.max(0, bx); x < Math.min(w, bx + block); x++) {
      const i = (y * w + x) * 4, a = s[i + 3]; n++; aSum += a;
      if (a > 10) { tr += s[i] * a; tg += s[i + 1] * a; tb += s[i + 2] * a; tn += a; }
      if (a >= 200) { solid++; const L = 0.3 * s[i] + 0.59 * s[i + 1] + 0.11 * s[i + 2]; if (L < darkL) { dn++; dr += s[i]; dg += s[i + 1]; db += s[i + 2]; } else { r += s[i]; g += s[i + 1]; b += s[i + 2]; } }
      else if (a > 40) mid++;
    }
    if (!n) continue;
    let R = 0, G = 0, B = 0, A = 0; const mean = aSum / n / 255;
    if (solid / n >= 0.5) { A = 255; const ln = solid - dn; if (dn / solid >= 0.42 || !ln) { R = dr / dn; G = dg / dn; B = db / dn; } else { R = r / ln; G = g / ln; B = b / ln; } }
    else if (mid / n >= 0.5 && tn) { A = mean > 0.7 ? 255 : Math.round(mean * 6) / 6 * 255; R = tr / tn; G = tg / tn; B = tb / tn; } // really see-through: shadows, glows, water tints
    if (!A) continue; R = q(R); G = q(G); B = q(B);
    for (let y = Math.max(0, by); y < Math.min(h, by + block); y++) for (let x = Math.max(0, bx); x < Math.min(w, bx + block); x++) { const i = (y * w + x) * 4; d[i] = R; d[i + 1] = G; d[i + 2] = B; d[i + 3] = A; }
  }
  if (o.colors) reduce(d, w, h, block, o.colors);
  if (o.rim) { const k = 1 - o.rim, solidAt = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] === 255, hit: number[] = [];
    for (let y = 0; y < h; y += block) for (let x = 0; x < w; x += block) if (solidAt(x, y) && !(solidAt(x - block, y) && solidAt(x + block, y) && solidAt(x, y - block) && solidAt(x, y + block))) hit.push(x, y);
    for (let n = 0; n < hit.length; n += 2) for (let y = hit[n + 1]; y < Math.min(h, hit[n + 1] + block); y++) for (let x = hit[n]; x < Math.min(w, hit[n] + block); x++) { const i = (y * w + x) * 4; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; } }
  og.putImageData(od, 0, 0); return out;
}

/** Median-cut palette over the block colours, then every block takes its nearest palette colour. */
function reduce(d: Uint8ClampedArray, w: number, h: number, block: number, K: number) {
  const count = new Map<number, number>();
  for (let y = 0; y < h; y += block) for (let x = 0; x < w; x += block) { const i = (y * w + x) * 4; if (d[i + 3]) { const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; count.set(key, (count.get(key) ?? 0) + 1); } }
  type Box = { c: [number, number, number, number][] };
  const boxes: Box[] = [{ c: [...count].map(([k, n]) => [k >> 16, (k >> 8) & 255, k & 255, n]) }];
  const span = (b: Box) => { let best = 0, ax = 0; for (let a = 0; a < 3; a++) { let lo = 255, hi = 0; for (const c of b.c) { lo = Math.min(lo, c[a]); hi = Math.max(hi, c[a]); } const sp = (hi - lo) * (a === 1 ? 1.2 : 1); if (sp > best) { best = sp; ax = a; } } return { best, ax }; };
  while (boxes.length < K) {
    let bi = -1, bs = 0, bax = 0; boxes.forEach((b, i) => { if (b.c.length < 2) return; const { best, ax } = span(b); if (best > bs) { bs = best; bi = i; bax = ax; } });
    if (bi < 0) break; const b = boxes[bi]; b.c.sort((p, q) => p[bax] - q[bax]); const midv = (b.c[0][bax] + b.c[b.c.length - 1][bax]) / 2; let cut = b.c.findIndex(c => c[bax] > midv); if (cut < 1) cut = 1; // split at the middle of the range, so rare colours (an eye, a lamp) keep a palette entry
    boxes.splice(bi, 1, { c: b.c.slice(0, cut) }, { c: b.c.slice(cut) });
  }
  const pal = boxes.map(b => { let r = 0, g = 0, bl = 0, n = 0; for (const c of b.c) { r += c[0] * c[3]; g += c[1] * c[3]; bl += c[2] * c[3]; n += c[3]; } return [Math.round(r / n), Math.round(g / n), Math.round(bl / n)]; });
  const near = new Map<number, number[]>();
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; let p = near.get(key);
    if (!p) { let bd = 1e9; p = pal[0]; for (const q of pal) { const dd = (q[0] - d[i]) ** 2 + 1.4 * (q[1] - d[i + 1]) ** 2 + (q[2] - d[i + 2]) ** 2; if (dd < bd) { bd = dd; p = q; } } near.set(key, p); }
    d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; }
}
