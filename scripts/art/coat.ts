// Coat markings painted over a finished drawing, inside its silhouette only (source-atop). This is how every organism and
// every life stage gets its own look without a new body plan: rosettes, spots, stripes, bands, down, patches and soft tints.
// A mark's region is given as fractions of the drawing's own bounding box: [u0, v0, u1, v1], u to the right, v downward.
import { type Ctx, rng } from './lib';

export type Region = [number, number, number, number];
/** [kind, colour, alpha, region, count?, size?, extra?] */
export type Mark =
  | ['tint', string, number, Region]            // soft oval of colour
  | ['wash', string, number, Region]            // flat rectangle of colour with a soft edge
  | ['spots', string, number, Region, number, number]          // solid spots: count, radius
  | ['ros', string, number, Region, number, number, boolean?]  // rosettes: count, radius, centre dot
  | ['vs', string, number, Region, number, number]             // tapering vertical stripes: count, width
  | ['hs', string, number, Region, number, number]             // lengthwise stripes: count, width
  | ['bands', string, number, Region, number, number]          // cross bands: count, width
  | ['down', string, number, Region, number, number]           // fluffy strokes: count, length
  | ['patch', string, number, Region, number, number]          // giraffe-like blocks: columns, gap
  | ['net', string, number, Region, number, number]            // diamond net: cell, line width
  | ['line', string, number, Region, number];                  // one line from (u0,v0) to (u1,v1): width

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) % 100000; };

export function applyCoat(x: Ctx, marks: Mark[], box: number[], key: string) {
  const [bx0, by0, bx1, by1] = box, bw = bx1 - bx0, bh = by1 - by0;
  x.save(); x.globalCompositeOperation = 'source-atop';
  marks.forEach((m, mi) => {
    const [kind, col, alpha, reg] = m, n = (m[4] as number) ?? 0, size = (m[5] as number) ?? 1;
    const x0 = bx0 + reg[0] * bw, y0 = by0 + reg[1] * bh, x1 = bx0 + reg[2] * bw, y1 = by0 + reg[3] * bh, w = x1 - x0, h = y1 - y0, r = rng(hash(key) + mi * 31 + 7);
    x.save(); x.globalAlpha = alpha; x.fillStyle = col; x.strokeStyle = col; x.lineCap = 'round';
    if (kind === 'line') { x.lineWidth = n || 0.6; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo((x0 + x1) / 2 + (y1 - y0) * 0.12, (y0 + y1) / 2, x1, y1); x.stroke(); x.restore(); return; }
    if (kind === 'tint') { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; x.translate(cx, cy); x.scale(Math.abs(w) / 2, Math.abs(h) / 2); const g = x.createRadialGradient(0, 0, 0.35, 0, 0, 1); g.addColorStop(0, col); g.addColorStop(1, col + '00'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); return; }
    if (kind === 'wash') { const e = Math.min(w, h) * 0.18; x.fillRect(x0 + e, y0 + e, w - 2 * e, h - 2 * e); x.globalAlpha = alpha * 0.5; x.fillRect(x0, y0, w, h); x.restore(); return; }
    x.beginPath(); x.rect(x0, y0, w, h); x.clip();
    if (kind === 'spots') for (let i = 0; i < n; i++) { const px = x0 + r() * w, py = y0 + r() * h, rad = size * (0.7 + r() * 0.6); x.beginPath(); x.ellipse(px, py, rad, rad * (0.7 + r() * 0.3), r() * 3, 0, 7); x.fill(); }
    if (kind === 'ros') { // jittered grid so rosettes never pile up
      const cols = Math.max(1, Math.round(Math.sqrt(n * w / Math.max(1, h)))), rows = Math.max(1, Math.ceil(n / cols));
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const px = x0 + (i + 0.5 + (j % 2) * 0.5 + (r() - 0.5) * 0.5) * w / cols, py = y0 + (j + 0.5 + (r() - 0.5) * 0.5) * h / rows, rad = size * (0.8 + r() * 0.4), a0 = r() * 6;
        x.globalAlpha = alpha * 0.3; x.beginPath(); x.arc(px, py, rad * 0.8, 0, 7); x.fill(); x.globalAlpha = alpha; x.lineWidth = rad * 0.42;
        for (let k = 0; k < 4; k++) { const a = a0 + k * 1.57; x.beginPath(); x.arc(px, py, rad, a, a + 1.05); x.stroke(); }
        if (m[6]) { x.beginPath(); x.arc(px + (r() - 0.5) * rad * 0.3, py, rad * 0.26, 0, 7); x.fill(); } } }
    if (kind === 'vs') for (let i = 0; i < n; i++) { const px = x0 + (i + 0.5 + (r() - 0.5) * 0.35) * w / n, lean = (r() - 0.5) * 2.4, len = h * (0.6 + r() * 0.4), wd = size * (0.7 + r() * 0.6);
      x.beginPath(); x.moveTo(px - wd, y0); x.lineTo(px + wd, y0); x.quadraticCurveTo(px + lean + wd * 0.5, y0 + len * 0.5, px + lean * 1.6, y0 + len); x.quadraticCurveTo(px + lean - wd * 0.5, y0 + len * 0.5, px - wd, y0); x.fill();
      if (r() < 0.5) { const q = px + w / n * 0.45; x.beginPath(); x.moveTo(q - wd * 0.6, y1); x.lineTo(q + wd * 0.6, y1); x.lineTo(q + lean * 0.5, y1 - h * (0.3 + r() * 0.25)); x.fill(); } }
    if (kind === 'hs') for (let i = 0; i < n; i++) { const py = y0 + (i + 0.5) * h / n; x.lineWidth = size; x.beginPath(); x.moveTo(x0, py + h * 0.1); x.bezierCurveTo(x0 + w * 0.3, py - h * 0.1, x0 + w * 0.7, py - h * 0.1, x1, py + h * 0.06); x.stroke(); }
    if (kind === 'bands') for (let i = 0; i < n; i++) { const px = x0 + (i + 0.5) * w / n + (r() - 0.5) * w / n * 0.2; x.beginPath(); x.moveTo(px - size, y0); x.lineTo(px + size, y0); x.lineTo(px + size * (0.6 + r() * 0.6) + 0.8, y1); x.lineTo(px - size * (0.6 + r() * 0.6) + 0.8, y1); x.fill(); }
    if (kind === 'down') { x.lineWidth = 0.5; for (let i = 0; i < n; i++) { const px = x0 + r() * w, py = y0 + r() * h, a = Math.PI * (0.35 + r() * 0.5); x.globalAlpha = alpha * (0.5 + r() * 0.5); x.beginPath(); x.moveTo(px, py); x.lineTo(px - Math.cos(a) * size, py + Math.sin(a) * size); x.stroke(); } }
    if (kind === 'patch') { const cols = n, cw = w / cols, rows = Math.max(1, Math.round(h / cw));
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const cx = x0 + (i + 0.5 + (j % 2) * 0.4) * cw, cy = y0 + (j + 0.5) * h / rows, rx = cw / 2 - size, ry = h / rows / 2 - size; x.beginPath();
        for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + r() * 0.5, d = 0.8 + r() * 0.3; const px = cx + Math.cos(a) * rx * d, py = cy + Math.sin(a) * ry * d; k ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath(); x.fill(); } }
    if (kind === 'net') { x.lineWidth = size; const c = n; for (let d = -h; d < w + h; d += c) { x.beginPath(); x.moveTo(x0 + d, y0); x.lineTo(x0 + d + h * 0.7, y1); x.stroke(); x.beginPath(); x.moveTo(x0 + d + h * 0.7, y0); x.lineTo(x0 + d, y1); x.stroke(); } }
    x.restore();
  });
  x.restore();
}
