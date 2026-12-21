// Multi-tile illustrations for the tileset: trees and buildings, drawn whole in 16-unit tile coordinates with volume and cast shadows.
import { rng, mix, dk, lt, rgba, TAU, ellipse, polygon, rect, rrect, rrectPath, line, curve, lin, rad, shadow, blob, form, blade, frond, Path2D, type Ctx } from './smooth';

const STONE = '#cbc2ad', STONE_D = '#6a6355', WOODD = '#5f3f22';
// ---------------- trees ----------------
function trunk(g: Ctx, x: number, y0: number, y1: number, w0: number, w1: number, col: string, seed = 1) {
  const p = new Path2D(); p.moveTo(x - w0 / 2 - 1.2, y0); p.quadraticCurveTo(x - w0 / 2, y0 - 1.6, x - w0 / 2, y0 - 3); p.lineTo(x - w1 / 2, y1); p.lineTo(x + w1 / 2, y1); p.lineTo(x + w0 / 2, y0 - 3); p.quadraticCurveTo(x + w0 / 2, y0 - 1.6, x + w0 / 2 + 1.2, y0); p.closePath();
  g.fillStyle = lin(g, x - w0 / 2, 0, x + w0 / 2, 0, 0, lt(col, 0.3), 0.4, col, 1, dk(col, 0.45)); g.fill(p); g.save(); g.clip(p); const r = rng(seed);
  for (let y = y1 + 1; y < y0; y += 2.2) curve(g, rgba(dk(col, 0.6), 0.4), 0.22, x - w0 / 2 + r() * w0 * 0.6, y, x + (r() - 0.5), y + 1, x - w0 / 2 + r() * w0 * 0.7, y + 2.2);
  for (let y = y1 + 0.6; y < y0; y += 1.1) { const xx = x - w0 / 2 + r() * w0; line(g, rgba(dk(col, 0.75), 0.55), 0.2, xx, y, xx + (r() - 0.5) * 0.5, y + 1.2 + r()); if (r() > 0.6) line(g, rgba(lt(col, 0.55), 0.5), 0.16, xx - 0.5, y, xx - 0.4, y + 1); }
  g.restore(); g.strokeStyle = dk(col, 0.6); g.lineWidth = 0.3; g.stroke(p);
}
function treeShadow(g: Ctx, x: number, y: number, rx: number) { shadow(g, x + 4.5, y + 0.3, rx * 1.05, rx * 0.3, 0.3); shadow(g, x + 1, y, rx, rx * 0.22, 0.4); } // 0.9.0: a broad shadow thrown to the right by the afternoon sun
/** One drooping conifer bough tier with needle clumps. */
function bough(g: Ctx, cx: number, y: number, hw: number, C: [string, string, string], seed: number) {
  const r = rng(seed), th = 2.6 + hw * 0.2, p = new Path2D();
  p.moveTo(cx - hw, y + hw * 0.22); p.bezierCurveTo(cx - hw * 0.7, y - th * 0.9, cx - hw * 0.25, y - th * 1.5, cx, y - th * 1.5); p.bezierCurveTo(cx + hw * 0.25, y - th * 1.5, cx + hw * 0.7, y - th * 0.9, cx + hw, y + hw * 0.22);
  const n = Math.max(4, Math.round(hw / 1.6)); for (let i = 0; i < n; i++) { const x1 = cx + hw - ((i + 1) / n) * 2 * hw, xm = cx + hw - ((i + 0.5) / n) * 2 * hw, yb = y + Math.abs(x1 - cx) / hw * hw * 0.22, d = 1.3 + r() * 0.9; p.quadraticCurveTo(xm, yb + d + 0.6, x1, i === n - 1 ? y + hw * 0.22 : yb); }
  p.closePath(); g.fillStyle = rgba('#0a2010', 0.25); g.save(); g.translate(0.4, 1.1); g.fill(p); g.restore();
  g.fillStyle = lin(g, cx - hw, y - th * 1.5, cx + hw * 0.4, y + hw * 0.3 + 2, 0, C[2], 0.45, C[1], 1, C[0]); g.fill(p);
  g.save(); g.clip(p); for (let i = 0; i < n + 2; i++) { const x = cx - hw * 0.8 + r() * hw * 1.3, yy = y - th * (0.5 + r() * 0.8); ellipse(g, x, yy, 1.5 + r() * 1.2, 0.7 + r() * 0.4, rgba(lt(C[2], 0.3), 0.55), -0.2); }
  for (let i = 0; i < hw * 9; i++) { const x = cx - hw + r() * hw * 2, yy = y - th * 1.4 + r() * (th * 1.5 + hw * 0.3), lit = x < cx + hw * 0.2 && yy < y - th * 0.3; line(g, lit ? rgba(lt(C[2], 0.35), 0.75) : rgba(dk(C[0], 0.45), 0.6), 0.22, x, yy, x + (x - cx) / hw * 0.9, yy + 1.1 + r() * 0.6); }
  g.fillStyle = lin(g, cx, 0, cx + hw, 0, 0, 'rgba(8,24,16,0)', 1, 'rgba(8,24,16,0.35)'); g.fillRect(cx, y - th * 2, hw + 1, th * 4 + hw); g.restore();
  g.strokeStyle = dk(C[0], 0.45); g.lineWidth = 0.3; g.stroke(p);
}
function araucaria(g: Ctx, C: [string, string, string] = ['#1f4a2c', '#2f6a3a', '#4d9150'], bark = '#6a4428') {
  treeShadow(g, 16, 45.6, 11); trunk(g, 16, 46.2, 8, 3.6, 1.6, bark, 3);
  ([[35, 14], [29.5, 13.2], [24, 11.8], [18.8, 10], [14, 7.8], [9.8, 5.4], [6.4, 3]] as const).forEach(([y, hw], i) => bough(g, 16, y, hw, C, 31 + i * 7));
}
function archaeo(g: Ctx) { // Archaeopteris: conifer-like wood with flat, fern-like sprays of leaves
  treeShadow(g, 16, 45.6, 10); trunk(g, 16, 46.2, 9, 3.4, 1.6, '#5c4630', 5);
  const tiers = [[36, 13], [30, 12.6], [24, 11.4], [18.5, 9.6], [13.5, 7.4], [9, 5]] as const;
  tiers.forEach(([y, hw], i) => { for (const s of [-1, 1]) { line(g, '#4a3826', 0.6, 16, y - 2, 16 + s * hw * 0.5, y - 1.5); frond(g, 16, y - 2, 16 + s * hw, y + 1.2, 0.35, 3.4 - i * 0.25, '#234f2b', s < 0 ? '#5a9a4c' : '#417f3d', 9, 0.3); frond(g, 16, y - 2.6, 16 + s * hw * 0.62, y - 4.6, 0.25, 2.6 - i * 0.2, '#234f2b', s < 0 ? '#6aab58' : '#4a8a44', 7, 0.26); } });
  frond(g, 16, 9, 16, 1.6, 0.05, 2.2, '#234f2b', '#6aab58', 6, 0.26);
}
function treefern(g: Ctx) { // 16x32
  shadow(g, 8.6, 30.6, 5.4, 1.2, 0.34); trunk(g, 8, 31, 9, 2.8, 2, '#5a3a22', 9);
  for (let y = 12; y < 30; y += 1.5) for (const s of [-1, 1]) line(g, 'rgba(40,24,12,0.5)', 0.24, 8 + s * 0.2, y, 8 + s * 1.2, y - 0.9);
  for (const [a, c] of [[-1.5, '#27632c'], [1.5, '#27632c'], [-1.08, '#34793a'], [1.08, '#34793a'], [-0.62, '#479444'], [0.62, '#479444'], [-0.2, '#5cab52'], [0.24, '#68b85a']] as const) { const L = 8.2 - Math.abs(a) * 0.5; frond(g, 8, 9.6, 8 + Math.sin(a) * L, 9.6 - Math.cos(a) * L * 0.95 + Math.abs(a) * 2.6, a * 0.5, 1.9, dk(c, 0.35), c, 9, 0.26); }
  ellipse(g, 8, 9.4, 1.3, 1.1, '#3d2a14'); for (const s of [-1, 1]) curve(g, '#7a9a3c', 0.4, 8 + s * 0.4, 9.4, 8 + s * 1.4, 7.2, 8 + s * 0.7, 6.6);
}
function scaletree(g: Ctx) { // Lepidodendron: diamond-scarred trunk, forked crown of grassy leaf tufts
  treeShadow(g, 16, 45.6, 9); const col = '#5f6f3c';
  for (const [x1, y1, x2, y2] of [[16, 17, 8, 9], [16, 17, 24, 9], [8, 9, 4.6, 5.4], [8, 9, 11, 4.4], [24, 9, 27.4, 5.4], [24, 9, 21, 4.4]] as const) { line(g, dk(col, 0.55), 2.3, x1, y1, x2, y2); line(g, col, 1.7, x1, y1, x2, y2); line(g, lt(col, 0.25), 0.5, x1 - 0.4, y1, x2 - 0.4, y2); }
  trunk(g, 16, 46.2, 15, 4.4, 3, col, 2); g.save(); g.beginPath(); g.rect(13, 15, 6, 31); g.clip();
  for (let y = 16; y < 46; y += 1.7) for (let x = 13.2 + ((Math.round(y / 1.7)) % 2) * 0.9; x < 19; x += 1.8) { polygon(g, 'rgba(40,50,24,0.5)', x, y - 0.6, x + 0.55, y, x, y + 0.6, x - 0.55, y); ellipse(g, x - 0.1, y - 0.1, 0.16, 0.16, 'rgba(200,215,150,0.5)'); } g.restore();
  const r = rng(4); for (const [x, y] of [[4.6, 5.4], [11, 4.4], [27.4, 5.4], [21, 4.4], [8, 8.4], [24, 8.4], [16, 14]] as const) { ellipse(g, x, y, 5.6, 4.6, rad(g, x, y, 5.6, 0, 'rgba(30,70,36,0.75)', 0.6, 'rgba(30,70,36,0.5)', 1, 'rgba(30,70,36,0)'));
    for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU + r() * 0.3, L = 4.4 + r() * 2; blade(g, x, y, Math.cos(a) * L * 0.9 + 1.4, Math.sin(a) * L, 1.1, i % 3 === 0 ? '#84c26a' : i % 3 === 1 ? '#4f9146' : '#2f6a34'); } }
}
function palm(g: Ctx) { // coconut palm: ringed, leaning trunk and a full crown of feathered fronds (0.7.0 redraw)
  treeShadow(g, 17, 45.6, 9.5); const p = new Path2D(); p.moveTo(13.6, 46.2); p.bezierCurveTo(15.6, 36, 12.6, 26, 14.9, 13.4); p.lineTo(17.9, 13.4); p.bezierCurveTo(16.4, 26, 19.2, 36, 20.2, 46.2); p.closePath();
  g.fillStyle = lin(g, 13, 0, 20, 0, 0, '#c9a06a', 0.35, '#a37a48', 0.7, '#7a5630', 1, '#4a2f16'); g.fill(p); g.save(); g.clip(p);
  for (let y = 14.6, k = 0; y < 47; y += 1.55, k++) { curve(g, 'rgba(48,28,10,0.75)', 0.34, 11.5, y, 16.5, y + 1.5, 21.5, y); curve(g, 'rgba(236,204,150,0.55)', 0.22, 11.5, y + 0.45, 16.5, y + 1.95, 21.5, y + 0.45); for (let x = 13 + (k % 2) * 0.9; x < 21; x += 1.8) line(g, 'rgba(60,36,14,0.45)', 0.16, x, y + 0.5, x + 0.15, y + 1.5); }
  rect(g, 12, 13, 2.6, 34, lin(g, 12, 0, 14.6, 0, 0, 'rgba(255,236,190,0.35)', 1, 'rgba(255,236,190,0)')); g.restore(); g.strokeStyle = '#33200e'; g.lineWidth = 0.34; g.stroke(p);
  const cx = 16.4, cy = 13.2;
  const fr = (a: number, L: number, dark: string, mid: string, hiC: string) => { const tx = cx + Math.sin(a) * L, ty = cy - Math.cos(a) * L * 0.8 + Math.abs(a) * Math.abs(a) * 2.6; frond(g, cx, cy, tx, ty, a * 0.55, 3.3, dark, mid, 16, 0.36);
    const mx = (cx + tx) / 2 + Math.sin(a) * 0.6, my = (cy + ty) / 2 - 1.6 - Math.abs(a) * 0.3; curve(g, hiC, 0.26, cx, cy, mx, my, tx, ty); };
  for (const a of [-2.05, 2.05, -1.62, 1.62]) fr(a, 12.6, '#123f22', '#1f5f30', 'rgba(120,190,110,0.5)');
  for (const a of [-1.22, 1.22, -0.84, 0.84]) fr(a, 14.2, '#18502a', '#2c7a3a', 'rgba(170,226,130,0.7)');
  for (const a of [-0.46, 0.46, -0.1, 0.16]) fr(a, 12.8, '#236a34', '#46a04c', 'rgba(214,246,160,0.85)');
  ellipse(g, cx, cy + 0.6, 2.3, 1.8, lin(g, cx - 2, cy - 1, cx + 2, cy + 2.4, 0, '#b08c50', 1, '#4f3418'));
  for (const [x, y] of [[14.3, 15.6], [17.1, 16.4], [18.8, 15], [15.7, 17]]) { ellipse(g, x, y, 1.3, 1.25, lin(g, x - 1, y - 1, x + 1, y + 1, 0, '#9a6c3e', 1, '#35200e')); ellipse(g, x - 0.4, y - 0.42, 0.36, 0.28, 'rgba(255,232,190,0.6)'); }
}
function canopy(g: Ctx, parts: readonly (readonly [number, number, number, number])[], C: [string, string, string], seed: number) {
  const r = rng(seed);
  parts.forEach(([x, y, rx, ry], i) => { const p = blob(x, y, rx, ry, seed + i * 5, 0.1, 11); g.fillStyle = rgba('#081c10', 0.25); g.save(); g.translate(0.5, 1.2); g.fill(p); g.restore(); form(g, p, C[1], [x - rx, y - ry, rx * 2, ry * 2], { hi: 0.34, sh: 0.5, line: 0.6, lw: 0.32 });
    g.save(); g.clip(p); for (let k = 0; k < 26; k++) { const a = r() * TAU, d = r() * 0.9, lx = x + Math.cos(a) * rx * d - rx * 0.12, ly = y + Math.sin(a) * ry * d - ry * 0.15; const lit = ly < y && lx < x + rx * 0.3; curve(g, lit ? rgba(C[2], 0.9) : rgba(C[0], 0.55), 0.45, lx - 1.3, ly + 0.3, lx, ly - 0.9, lx + 1.3, ly + 0.3); } g.restore(); });
}
function broadleaf(g: Ctx) { // an early flowering tree, magnolia-like
  treeShadow(g, 16, 45.6, 11); trunk(g, 16, 46.2, 22, 4, 2.6, '#6b4a2c', 7); for (const s of [-1, 1]) line(g, '#4a3018', 1.1, 16, 28, 16 + s * 6, 21);
  canopy(g, [[8.4, 22, 7.4, 6.6], [23.6, 22, 7.4, 6.6], [16, 25, 8, 6], [10.6, 12.6, 7.6, 6.6], [21.6, 12.6, 7.6, 6.6], [16, 17.6, 10, 8], [16, 8.6, 7.4, 6]], ['#1f5a2a', '#3a8338', '#7cc25e'], 12);
  for (const [x, y] of [[9, 11], [21, 8], [13.6, 19], [24, 19.4], [7, 22.4], [17, 5.6]]) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ellipse(g, x + Math.cos(a) * 0.75, y + Math.sin(a) * 0.62, 0.62, 0.4, '#fdf8ea', a); } ellipse(g, x, y, 0.38, 0.34, '#e0a83a'); }
}
function spruce(g: Ctx) {
  treeShadow(g, 16, 45.6, 10.5); trunk(g, 16, 46.2, 30, 3.2, 2.2, '#5a3f28', 6);
  ([[40, 13.6], [33, 12.2], [26.4, 10.4], [20, 8.4], [14, 6.2], [8.6, 4]] as const).forEach(([y, hw], i) => { const p = new Path2D(); p.moveTo(16, y - hw * 1.05 - 3); p.quadraticCurveTo(16 - hw * 0.5, y - 2.4, 16 - hw, y + 1); const n = 5; for (let k = 0; k < n; k++) { const x1 = 16 - hw + ((k + 1) / n) * 2 * hw; p.quadraticCurveTo(x1 - hw / n, y + 3.4, x1, y + (k === n - 1 ? 1 : 0.4)); } p.quadraticCurveTo(16 + hw * 0.5, y - 2.4, 16, y - hw * 1.05 - 3); p.closePath();
    g.fillStyle = rgba('#061812', 0.28); g.save(); g.translate(0.4, 1.2); g.fill(p); g.restore(); g.fillStyle = lin(g, 16 - hw, y - hw, 16 + hw, y + 3, 0, '#3f7a62', 0.5, '#28574a', 1, '#173a32'); g.fill(p); g.strokeStyle = '#102a24'; g.lineWidth = 0.3; g.stroke(p);
    const s = new Path2D(); s.moveTo(16, y - hw * 1.05 - 3); s.quadraticCurveTo(16 - hw * 0.45, y - 3, 16 - hw * 0.8, y - 0.4); s.quadraticCurveTo(16 - hw * 0.5, y - 1.6, 16 - hw * 0.3, y - 0.6); s.quadraticCurveTo(16 - hw * 0.05, y - 2.2, 16 + hw * 0.2, y - 1.2); s.quadraticCurveTo(16 + hw * 0.36, y - 2.6, 16 + hw * 0.5, y - 2); s.quadraticCurveTo(16 + hw * 0.3, y - 3.6, 16, y - hw * 1.05 - 3); s.closePath();
    g.fillStyle = lin(g, 0, y - hw - 3, 0, y, 0, '#ffffff', 1, '#cfdcec'); g.fill(s); void i; });
}

// ---------------- buildings ----------------
function windowB(g: Ctx, x: number, y: number, w: number, h: number, warm = false, shutters = false) {
  rrect(g, x - 0.8, y - 0.8, w + 1.6, h + 1.6, 0.6, WOODD); rect(g, x, y, w, h, warm ? lin(g, 0, y, 0, y + h, 0, '#fff0b0', 1, '#f0a23c') : lin(g, 0, y, 0, y + h, 0, '#b4e2f4', 1, '#4f93c2'));
  polygon(g, 'rgba(255,255,255,0.4)', x + w * 0.08, y + h, x + w * 0.42, y, x + w * 0.66, y, x + w * 0.32, y + h); rect(g, x + w / 2 - 0.3, y, 0.6, h, WOODD); rect(g, x, y + h * 0.45, w, 0.6, WOODD);
  rrect(g, x - 1.4, y + h + 0.6, w + 2.8, 1.3, 0.4, '#efe6cf', '#8a7e64', 0.2);
  // 0.9.0: curtains, a lintel, glass glints and (on cottages) slatted shutters
  if (!warm) { polygon(g, 'rgba(250,240,214,0.85)', x, y, x + w * 0.34, y, x, y + h * 0.5); polygon(g, 'rgba(250,240,214,0.85)', x + w, y, x + w * 0.66, y, x + w, y + h * 0.5); }
  rrect(g, x - 1.6, y - 2.2, w + 3.2, 1.5, 0.4, lin(g, 0, y - 2.2, 0, y - 0.7, 0, '#c9a06a', 1, '#7a5330'), '#3a2412', 0.2);
  rect(g, x + w * 0.62, y + h * 0.14, 1.4, 0.5, 'rgba(255,255,255,0.85)'); rect(g, x + w * 0.62, y + h * 0.14, 0.5, 1.4, 'rgba(255,255,255,0.85)'); rect(g, x + w * 0.12, y + h * 0.62, 1, 0.4, 'rgba(255,255,255,0.6)');
  if (shutters) for (const sx of [x - 3.6, x + w + 1]) { rrect(g, sx, y - 0.6, 2.6, h + 1.2, 0.3, lin(g, sx, 0, sx + 2.6, 0, 0, '#3aa096', 1, '#1c5f58'), '#0f3a36', 0.22); for (let k = 0; k < 5; k++) rect(g, sx + 0.4, y + 0.4 + k * (h / 5), 1.8, 0.35, 'rgba(8,40,36,0.6)'); }
}
function roofRows(g: Ctx, p: Path2D, y0: number, y1: number, x0: number, x1: number, col: string) {
  g.fillStyle = lin(g, 0, y0, 0, y1, 0, lt(col, 0.22), 1, dk(col, 0.25)); g.fill(p); g.save(); g.clip(p);
  for (let y = y0 + 3, k = 0; y < y1 + 2; y += 3, k++) { rect(g, x0, y - 0.5, x1 - x0, 0.55, rgba(dk(col, 0.6), 0.55)); rect(g, x0, y + 0.05, x1 - x0, 0.3, rgba(lt(col, 0.5), 0.35)); for (let x = x0 + (k % 2) * 2.5; x < x1; x += 5) rect(g, x, y - 3, 0.3, 2.6, rgba(dk(col, 0.6), 0.35)); }
  for (let y = y0, k = 0; y < y1 + 2; y += 3, k++) for (let x = x0 + (k % 2) * 2.5, j = 0; x < x1; x += 5, j++) { const hsh = ((k * 73 + j * 151 + Math.round(x1)) * 2654435761) >>> 0, t = (hsh % 100) / 100;
    rect(g, x + 0.3, y, 4.7, 2.5, t < 0.3 ? rgba(lt(col, 0.6), 0.16) : t > 0.72 ? rgba(dk(col, 0.7), 0.2) : 'rgba(0,0,0,0)'); curve(g, rgba(dk(col, 0.7), 0.55), 0.3, x + 0.2, y + 2.3, x + 2.65, y + 3.3, x + 5.1, y + 2.3); if (hsh % 17 === 0) line(g, rgba(dk(col, 0.8), 0.6), 0.2, x + 2, y + 0.4, x + 2.8, y + 2); }
  for (const [mx, my, mr] of [[x0 + (x1 - x0) * 0.24, y1 - 2.5, 3.2], [x0 + (x1 - x0) * 0.7, y1 - 1.8, 2.6], [x0 + (x1 - x0) * 0.52, y0 + (y1 - y0) * 0.45, 1.8]]) { ellipse(g, mx, my, mr, mr * 0.5, 'rgba(70,120,50,0.55)'); ellipse(g, mx - mr * 0.3, my - 0.3, mr * 0.45, mr * 0.25, 'rgba(140,190,90,0.6)'); }
  g.fillStyle = lin(g, x0, 0, x1, 0, 0, 'rgba(255,250,230,0.14)', 0.5, 'rgba(0,0,0,0)', 1, 'rgba(10,10,30,0.25)'); g.fillRect(x0, y0, x1 - x0, y1 - y0); g.restore(); g.strokeStyle = dk(col, 0.6); g.lineWidth = 0.35; g.stroke(p);
}
function door(g: Ctx, x: number, y: number, w: number, h: number, col: string, arch = false) {
  const p = new Path2D(); if (arch) { p.moveTo(x, y + h); p.lineTo(x, y + w / 2); p.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); p.lineTo(x + w, y + h); p.closePath(); } else p.rect(x, y, w, h);
  g.fillStyle = '#2e1e10'; g.save(); g.translate(0, 0); g.lineWidth = 1.4; g.strokeStyle = '#2e1e10'; g.stroke(p); g.restore();
  g.fillStyle = lin(g, x, 0, x + w, 0, 0, lt(col, 0.2), 1, dk(col, 0.3)); g.fill(p); g.save(); g.clip(p); for (let k = 1; k < 4; k++) rect(g, x + (w / 4) * k - 0.12, y, 0.24, h, rgba(dk(col, 0.7), 0.5)); rect(g, x, y + h * 0.55, w, 0.7, rgba(dk(col, 0.7), 0.5)); g.restore();
  if (!arch) for (const k of [0.14, 0.56]) { rrect(g, x + w * k, y + h * 0.1, w * 0.3, h * 0.2, 0.3, lin(g, 0, y, 0, y + h * 0.3, 0, '#cfeefa', 1, '#5f9ec4'), '#2e1e10', 0.2); rect(g, x + w * k + 0.4, y + h * 0.13, 0.9, 0.35, 'rgba(255,255,255,0.8)'); }
  for (const k of [0.2, 0.82]) rect(g, x, y + h * k, w * 0.22, 0.6, '#2a2620');
  ellipse(g, x + w * 0.78, y + h * 0.6, 0.6, 0.6, '#f6c66a'); ellipse(g, x + w * 0.76, y + h * 0.58, 0.22, 0.22, '#fff6d0');
}
function groundShade(g: Ctx, x: number, y: number, w: number) { g.fillStyle = lin(g, 0, y - 1.4, 0, y + 2.4, 0, 'rgba(20,14,8,0.42)', 1, 'rgba(20,14,8,0)'); g.fillRect(x, y - 1.4, w, 3.8); }
function stoneBlocks(g: Ctx, x: number, y: number, w: number, h: number, col: string, bh = 4, seed = 1) {
  const r = rng(seed); rect(g, x, y, w, h, lin(g, 0, y, 0, y + h, 0, lt(col, 0.12), 1, dk(col, 0.18))); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let yy = y, k = 0; yy < y + h; yy += bh, k++) { rect(g, x, yy, w, 0.3, rgba(dk(col, 0.6), 0.5)); rect(g, x, yy + 0.3, w, 0.25, 'rgba(255,250,235,0.3)'); for (let xx = x + (k % 2 ? 3 : 7); xx < x + w; xx += 8) rect(g, xx, yy, 0.3, bh, rgba(dk(col, 0.6), 0.45)); if (r() < 0.6) rrect(g, x + r() * (w - 5), yy + 0.9, 3 + r() * 2, bh - 1.6, 0.3, 'rgba(255,250,235,0.12)'); }
  g.restore();
}
/** 0.9.0: lived-in plaster: hairline cracks, patches of bare brick, damp at the foot and ivy climbing one corner. */
function plaster(g: Ctx, x: number, y: number, w: number, h: number, seed: number, ivySide = 1) {
  const r = rng(seed), R = (a: number, b: number) => a + r() * (b - a);
  rect(g, x, y + h - 4, w, 4, lin(g, 0, y + h - 4, 0, y + h, 0, 'rgba(110,96,60,0)', 1, 'rgba(110,96,60,0.3)'));
  for (let i = 0; i < 4; i++) { let cx = R(x + 3, x + w - 6), cy = R(y + 4, y + h - 8); g.strokeStyle = 'rgba(110,90,60,0.55)'; g.lineWidth = 0.22; g.beginPath(); g.moveTo(cx, cy); for (let k = 0; k < 3; k++) { cx += R(-1.4, 1.6); cy += R(1, 2.2); g.lineTo(cx, cy); } g.stroke(); }
  for (let i = 0; i < 2; i++) { const bx = i ? x + w * 0.62 + R(-2, 2) : x + R(1, 4), by = i ? y + R(3, 6) : y + h - R(9, 12); for (let k = 0; k < 4; k++) rrect(g, bx + (k % 2) * 2.7 + (k > 1 ? 1.2 : 0), by + Math.floor(k / 2) * 1.5, 2.4, 1.2, 0.2, k % 3 ? '#b8664a' : '#9c4f38', 'rgba(70,30,20,0.6)', 0.15); }
  const ix = ivySide > 0 ? x + w - 2 : x + 2; let px = ix, py = y + h; g.strokeStyle = '#2c5a26'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(px, py); const pts: number[][] = [];
  for (let k = 0; k < 9; k++) { px = ix + Math.sin(k * 1.3 + seed) * 2.2 - ivySide * k * 0.35; py -= h / 9.5; g.lineTo(px, py); pts.push([px, py]); } g.stroke();
  pts.forEach(([a, b], k) => { for (const s of [-1, 1]) { ellipse(g, a + s * 1.3, b + 0.3, 1.25, 0.8, k % 2 ? '#3f8a38' : '#2f6f2e', s * 0.6); ellipse(g, a + s * 1.1, b, 0.5, 0.3, 'rgba(160,220,120,0.8)', s * 0.6); } if (k % 3 === 1) ellipse(g, a - ivySide * 1.8, b - 0.6, 0.55, 0.55, '#f2584a'); });
}
function lab(g: Ctx) { // 96x64 field station: plaster and timber on a stone footing, slate roof, a glass observatory dome
  groundShade(g, 2, 62.6, 92); stoneBlocks(g, 2, 55, 92, 8, '#9d9686', 4, 3); rect(g, 2, 55, 92, 0.5, 'rgba(255,250,235,0.5)');
  rect(g, 4, 29, 88, 26.4, lin(g, 0, 29, 0, 55, 0, '#f7efd9', 1, '#e3d6b6')); rect(g, 4, 31, 88, 3.4, lin(g, 0, 31, 0, 34.4, 0, 'rgba(60,40,20,0.35)', 1, 'rgba(60,40,20,0)'));
  for (const a of [4, 39, 71, 89.4]) rect(g, a, 30, 2.6, 25.4, lin(g, a, 0, a + 2.6, 0, 0, '#a5713f', 1, '#5f3f22')); rect(g, 4, 52.6, 88, 2.6, lin(g, 0, 52.6, 0, 55.2, 0, '#a5713f', 1, '#6b4526'));
  plaster(g, 6.6, 31, 32, 21.6, 43, -1); plaster(g, 73.6, 31, 15.8, 21.6, 59, 1); windowB(g, 12, 37, 12, 10); windowB(g, 26, 37, 9, 10); windowB(g, 75, 37, 11, 10);
  rrect(g, 44.6, 58.4, 23, 3, 0.5, '#bdb5a2', STONE_D, 0.25); rrect(g, 46.6, 56.4, 19, 2.4, 0.5, '#d0c8b4', STONE_D, 0.25); door(g, 49.6, 39.6, 12.8, 17, '#8a5a32', true);
  ellipse(g, 56, 36.4, 2.4, 2.4, '#3c2a1a'); ellipse(g, 56, 36.4, 1.9, 1.9, lin(g, 54, 34.4, 58, 38.4, 0, '#ffe08a', 1, '#c47a1c'));
  const roof = new Path2D(); roof.moveTo(-0.5, 31); roof.lineTo(11, 8); roof.lineTo(85, 8); roof.lineTo(96.5, 31); roof.closePath(); roofRows(g, roof, 8, 31, -1, 97, '#4e7191');
  rect(g, 10, 6.6, 76, 2.2, lin(g, 0, 6.6, 0, 8.8, 0, '#8fb0cc', 1, '#35536e')); rect(g, -1, 29.6, 98, 2.2, lin(g, 0, 29.6, 0, 31.8, 0, '#f4ecd6', 1, '#a89a7a')); rect(g, -1, 31.6, 98, 0.4, 'rgba(60,40,20,0.5)');
  // dome
  rrect(g, 58.6, 15.6, 27, 4, 0.8, lin(g, 0, 15.6, 0, 19.6, 0, '#e9e1cc', 1, '#9a917c'), STONE_D, 0.3);
  const dome = new Path2D(); dome.moveTo(60.4, 16); dome.arc(72, 16, 11.6, Math.PI, 0); dome.closePath(); g.fillStyle = lin(g, 60, 4, 84, 18, 0, '#9ee0d0', 0.5, '#4fa795', 1, '#256a5e'); g.fill(dome);
  g.save(); g.clip(dome); for (const a of [-0.9, -0.3, 0.3, 0.9]) curve(g, 'rgba(20,60,52,0.55)', 0.35, 72 + a * 12, 16, 72 + a * 9, 6, 72, 4.2); curve(g, 'rgba(20,60,52,0.5)', 0.35, 60, 10.6, 72, 8.6, 84, 10.6); ellipse(g, 66.4, 9, 4, 2.2, 'rgba(255,255,255,0.45)', -0.6); polygon(g, '#12332c', 70.6, 16, 70.6, 5, 73.4, 5, 73.4, 16); g.restore(); g.strokeStyle = '#17443b'; g.lineWidth = 0.4; g.stroke(dome);
  // name board
  rrect(g, 21, 16.4, 31, 9.6, 1, '#3c2a1a'); rrect(g, 22, 17.4, 29, 7.6, 0.7, lin(g, 0, 17.4, 0, 25, 0, '#e0b872', 1, '#bb8e4c')); for (const [x, w] of [[25, 5], [31, 7], [39.4, 3.6], [44, 4.4]]) line(g, 'rgba(84,52,24,0.8)', 0.9, x, 21.2, x + w, 21.2);
}
function camp(g: Ctx) { // 80x64 log-built Ranger Camp with an amber shingle roof and a striped awning
  groundShade(g, 2, 62.6, 76); stoneBlocks(g, 2, 57.4, 76, 5.6, '#9d9686', 2.8, 5);
  for (let y = 28; y < 57.4; y += 3.3) { rect(g, 3, y, 74, 3.3, lin(g, 0, y, 0, y + 3.3, 0, '#c08a52', 0.45, '#96643a', 1, '#5e3c1e')); rect(g, 3, y + 0.4, 74, 0.3, 'rgba(255,230,180,0.35)'); }
  for (const x of [3, 73.6]) for (let y = 28; y < 57; y += 3.3) { ellipse(g, x + 1.7, y + 1.65, 1.9, 1.75, '#5e3c1e'); ellipse(g, x + 1.7, y + 1.65, 1.45, 1.3, '#d6ac74'); ellipse(g, x + 1.7, y + 1.65, 0.6, 0.55, '#a87a48'); }
  rect(g, 3, 28, 74, 3.6, lin(g, 0, 28, 0, 31.6, 0, 'rgba(40,22,8,0.45)', 1, 'rgba(40,22,8,0)'));
  windowB(g, 9, 37, 11, 10, true); windowB(g, 60, 37, 11, 10, true);
  rrect(g, 31, 59.4, 18, 2.6, 0.5, '#bdb5a2', STONE_D, 0.25); door(g, 34, 42.4, 12, 17, '#7a4a26');
  const aw = new Path2D(); aw.moveTo(29, 36); aw.lineTo(51, 36); aw.lineTo(53.4, 42); aw.lineTo(26.6, 42); aw.closePath(); g.fillStyle = '#f7ecd0'; g.fill(aw); g.save(); g.clip(aw); for (let i = 0; i < 7; i++) polygon(g, '#1f8f86', 29 + i * 3.4, 36, 30.7 + i * 3.4, 36, 28.7 + i * 4.1, 42, 26.6 + i * 4.1, 42); rect(g, 26, 40.6, 28, 1.4, 'rgba(60,30,10,0.25)'); g.restore(); g.strokeStyle = '#6a3c14'; g.lineWidth = 0.3; g.stroke(aw);
  const roof = new Path2D(); roof.moveTo(-2.4, 29.4); roof.lineTo(12, 6); roof.lineTo(68, 6); roof.lineTo(82.4, 29.4); roof.closePath(); roofRows(g, roof, 6, 29.4, -3, 83, '#1f8f86');
  { const x = 40, y = 17; ellipse(g, x, y, 8.2, 8.2, '#1a0f06'); ellipse(g, x, y, 7.4, 7.4, lin(g, x - 7, y - 7, x + 7, y + 7, 0, '#ffe9a0', 0.5, '#e0aa3a', 1, '#8f5f18')); ellipse(g, x, y, 6, 6, '#f4efe2'); const h = new Path2D(); h.moveTo(x, y + 4.4); h.bezierCurveTo(x - 7, y - 0.8, x - 3, y - 5.4, x, y - 1.9); h.bezierCurveTo(x + 3, y - 5.4, x + 7, y - 0.8, x, y + 4.4); h.closePath(); g.fillStyle = lin(g, x - 4, y - 4, x + 4, y + 4, 0, '#ff8a7a', 1, '#c8352b'); g.fill(h); const l = new Path2D(); l.moveTo(x - 0.2, y + 2.2); l.quadraticCurveTo(x - 2.2, y - 0.6, x + 0.3, y - 1.6); l.quadraticCurveTo(x + 2.2, y + 0.3, x - 0.2, y + 2.2); g.fillStyle = '#8fe07a'; g.fill(l); }
  rect(g, 11, 4.6, 58, 2.2, lin(g, 0, 4.6, 0, 6.8, 0, '#f6b45e', 1, '#8f4f14')); rect(g, -2.6, 28, 85.2, 2.2, lin(g, 0, 28, 0, 30.2, 0, '#8a5a30', 1, '#4a2c12'));
  ellipse(g, 40, 17, 7.2, 7.2, '#3c2a1a'); ellipse(g, 40, 17, 6.2, 6.2, lin(g, 34, 11, 46, 23, 0, '#fff6dc', 1, '#e6d2a4')); polygon(g, lin(g, 36, 12, 44, 22, 0, '#ffd27a', 1, '#c8741a'), 40, 11.8, 44.2, 17, 40, 22.2, 35.8, 17); ellipse(g, 38.8, 15.2, 1.1, 0.7, 'rgba(255,255,240,0.8)', -0.6);
}
function house(g: Ctx, heal = false) { // 64x48 researcher cottage
  groundShade(g, 4, 46.8, 56); stoneBlocks(g, 4, 43, 56, 4, '#9d9686', 4, 8);
  rect(g, 4, 18, 56, 25.2, lin(g, 0, 18, 0, 43, 0, '#f4ead2', 1, '#decfae')); rect(g, 4, 19.6, 56, 3.4, lin(g, 0, 19.6, 0, 23, 0, 'rgba(60,40,20,0.35)', 1, 'rgba(60,40,20,0)'));
  for (const a of [4, 57.4]) rect(g, a, 19, 2.6, 24.4, lin(g, a, 0, a + 2.6, 0, 0, '#a5713f', 1, '#5f3f22'));
  plaster(g, 6.6, 20, 50.8, 23, heal ? 31 : 17, -1); windowB(g, 11, 27, 12, 9.6, false, true); for (let i = 0; i < 4; i++) { ellipse(g, 11.6 + i * 3.6, 38.4, 1.5, 1.2, '#3f8a38'); ellipse(g, 11.4 + i * 3.6, 37.6, 0.6, 0.5, ['#f4b8c8', '#fbf6e6'][i % 2]); } rrect(g, 9.4, 38.6, 15.2, 2, 0.4, '#8a5a30', '#4a2c12', 0.25);
  rrect(g, 35, 44.6, 18, 2.4, 0.5, '#bdb5a2', STONE_D, 0.25); door(g, 38, 27.4, 12, 17.4, '#6f9060'); ellipse(g, 44, 24, 2, 2, rad(g, 44, 24, 2, 0, '#fff2b0', 1, '#e9a53c'));
  // lantern bracket, a water barrel and a clay pot of herbs by the step
  line(g, '#2a2620', 0.4, 31.6, 26, 34, 26); rrect(g, 30.6, 26, 2, 3, 0.4, lin(g, 0, 26, 0, 29, 0, '#fff2b0', 1, '#f0a23c'), '#2a2620', 0.25); ellipse(g, 31.6, 27.5, 3.2, 3.2, 'rgba(255,220,130,0.22)');
  rrect(g, 27.4, 37.6, 5.6, 6.8, 1, lin(g, 27.4, 0, 33, 0, 0, '#a8743e', 1, '#5c3a1c'), '#2e1e10', 0.25); rect(g, 27.4, 39.2, 5.6, 0.6, '#3a3630'); rect(g, 27.4, 42.4, 5.6, 0.6, '#3a3630'); ellipse(g, 30.2, 37.8, 2.5, 0.8, '#3f93b8');
  rrect(g, 53.4, 40.6, 3.6, 3.8, 0.6, '#b8664a', '#5a2c1c', 0.22); for (const a of [-0.6, 0, 0.6]) line(g, '#3f8a38', 0.5, 55.2, 40.8, 55.2 + a * 2.6, 37.6); ellipse(g, 54.4, 37.6, 0.5, 0.5, '#f4b8c8'); ellipse(g, 56.2, 38, 0.5, 0.5, '#ffd24a');
  rrect(g, 46, 1.4, 6.4, 9, 0.5, lin(g, 46, 0, 52.4, 0, 0, '#c2b9a5', 1, '#857d6d'), STONE_D, 0.3); rrect(g, 45.2, 0.6, 8, 2, 0.5, '#d8d0bc', STONE_D, 0.3);
  const roof = new Path2D(); roof.moveTo(-0.4, 20); roof.lineTo(10, 2.4); roof.lineTo(54, 2.4); roof.lineTo(64.4, 20); roof.closePath(); roofRows(g, roof, 2.4, 20, -1, 65, heal ? '#1f8f86' : '#a55c44');
  rect(g, 9, 1.2, 46, 2, lin(g, 0, 1.2, 0, 3.2, 0, '#d08a70', 1, '#6e3626')); rect(g, -0.6, 18.4, 65.2, 2.2, lin(g, 0, 18.4, 0, 20.6, 0, '#7a4a36', 1, '#42241a'));
}
function column(g: Ctx, x: number, y0: number, y1: number, w: number) {
  rect(g, x - w / 2, y0, w, y1 - y0, lin(g, x - w / 2, 0, x + w / 2, 0, 0, '#f1ead8', 0.35, '#d8cfba', 1, '#8a8170')); for (const k of [-0.25, 0.05, 0.3]) rect(g, x + k * w, y0, 0.3, y1 - y0, 'rgba(80,72,58,0.3)');
  rrect(g, x - w / 2 - 1.4, y0 - 2.2, w + 2.8, 2.6, 0.5, lin(g, 0, y0 - 2.2, 0, y0 + 0.4, 0, '#f4eedd', 1, '#b3aa96'), STONE_D, 0.25); rrect(g, x - w / 2 - 1.4, y1 - 0.4, w + 2.8, 2.6, 0.5, lin(g, 0, y1 - 0.4, 0, y1 + 2.2, 0, '#e6dfcc', 1, '#9a917e'), STONE_D, 0.25);
}
function sealEmblem(g: Ctx, x: number, y: number, r: number) { ellipse(g, x, y, r * 1.18, r * 1.18, '#4f483c'); ellipse(g, x, y, r, r, lin(g, x - r, y - r, x + r, y + r, 0, '#ffe08a', 0.5, '#f2a53c', 1, '#a85f12')); polygon(g, 'rgba(120,64,10,0.75)', x, y - r * 0.62, x + r * 0.5, y, x, y + r * 0.62, x - r * 0.5, y); ellipse(g, x - r * 0.35, y - r * 0.42, r * 0.36, r * 0.2, 'rgba(255,255,235,0.75)', -0.6); }
function trialhall(g: Ctx) { // 96x80 Strata Trial hall: banded stone, four columns, a wide doorway two tiles across
  groundShade(g, 0, 78.6, 32); groundShade(g, 64, 78.6, 32);
  stoneBlocks(g, 2, 28, 92, 51, STONE, 4.25, 11);
  // strata bands: the hall is built of layered rock, oldest at the bottom
  for (const [y, c] of [[70.5, '#8f6a4a'], [62, '#b07a52'], [36.5, '#9a9a8a']] as const) { rect(g, 2, y, 92, 2, rgba(c, 0.55)); rect(g, 2, y, 92, 0.3, 'rgba(255,250,235,0.35)'); }
  rect(g, 2, 28, 92, 5, lin(g, 0, 28, 0, 33, 0, 'rgba(40,30,20,0.5)', 1, 'rgba(40,30,20,0)'));
  // doorway (the two walkable cells) with steps
  const dw = new Path2D(); dw.moveTo(33, 80); dw.lineTo(33, 52); dw.quadraticCurveTo(33, 40, 48, 40); dw.quadraticCurveTo(63, 40, 63, 52); dw.lineTo(63, 80); dw.closePath(); g.fillStyle = '#efe8d6'; g.strokeStyle = STONE_D; g.lineWidth = 0.4;
  const fr = new Path2D(); fr.moveTo(30.4, 80); fr.lineTo(30.4, 52); fr.quadraticCurveTo(30.4, 37.4, 48, 37.4); fr.quadraticCurveTo(65.6, 37.4, 65.6, 52); fr.lineTo(65.6, 80); fr.closePath(); g.fillStyle = lin(g, 30, 0, 66, 0, 0, '#f4eedd', 1, '#a79e8a'); g.fill(fr); g.stroke(fr);
  g.fillStyle = lin(g, 0, 40, 0, 80, 0, '#16100c', 0.6, '#2a1e16', 1, '#4a3a2c'); g.fill(dw); g.save(); g.clip(dw); ellipse(g, 48, 62, 12, 16, rad(g, 48, 62, 16, 0, 'rgba(255,190,90,0.4)', 1, 'rgba(255,190,90,0)'));
  for (let i = 0; i < 3; i++) { const y = 70 + i * 3.4; rect(g, 33, y, 30, 3.4, lin(g, 0, y, 0, y + 3.4, 0, '#d8d0bc', 0.6, '#b3aa96', 1, '#7d7564')); rect(g, 33, y, 30, 0.3, 'rgba(255,250,235,0.7)'); } g.restore(); g.stroke(dw);
  sealEmblem(g, 48, 37.6, 2.6);
  // banners either side of the door
  for (const x of [22, 74]) { line(g, '#5f4426', 0.7, x - 4.4, 36, x + 4.4, 36); const p = new Path2D(); p.moveTo(x - 3.6, 36.4); p.lineTo(x + 3.6, 36.4); p.lineTo(x + 3.6, 56); p.lineTo(x, 53); p.lineTo(x - 3.6, 56); p.closePath(); form(g, p, '#c2392b', [x - 3.6, 36.4, 7.2, 20], { lw: 0.28 }); g.save(); g.clip(p); rect(g, x - 3.6, 36.4, 7.2, 1.4, '#e9b548'); g.restore(); polygon(g, '#f6c66a', x, 41, x + 2, 44, x, 47, x - 2, 44); polygon(g, '#b9741c', x, 42.6, x + 1, 44, x, 45.4, x - 1, 44); }
  for (const x of [9, 30 - 2.6, 68.6, 87]) column(g, x, 31, 76.4, 5.2);
  rrect(g, 0.6, 76.4, 31, 3.2, 0.5, lin(g, 0, 76.4, 0, 79.6, 0, '#d8d0bc', 1, '#8a8170'), STONE_D, 0.25); rrect(g, 64.4, 76.4, 31, 3.2, 0.5, lin(g, 0, 76.4, 0, 79.6, 0, '#d8d0bc', 1, '#8a8170'), STONE_D, 0.25);
  // entablature and pediment
  rrect(g, 0, 22.6, 96, 6.4, 0.6, lin(g, 0, 22.6, 0, 29, 0, '#f1ead8', 1, '#a79e8a'), STONE_D, 0.35); for (let x = 4; x < 94; x += 5.5) rect(g, x, 24.2, 2.6, 3.2, 'rgba(90,82,66,0.35)');
  const ped = new Path2D(); ped.moveTo(-0.4, 22.8); ped.lineTo(48, 2); ped.lineTo(96.4, 22.8); ped.closePath(); g.fillStyle = lin(g, 0, 2, 0, 23, 0, '#f4eedd', 1, '#b9b09c'); g.fill(ped); g.strokeStyle = STONE_D; g.lineWidth = 0.4; g.stroke(ped);
  const tym = new Path2D(); tym.moveTo(11, 20.6); tym.lineTo(48, 5.6); tym.lineTo(85, 20.6); tym.closePath(); g.fillStyle = lin(g, 0, 5, 0, 21, 0, '#8f8776', 1, '#b3aa96'); g.fill(tym); g.stroke(tym);
  sealEmblem(g, 48, 14.6, 4); for (const s of [-1, 1]) { curve(g, 'rgba(250,244,226,0.8)', 0.6, 48 + s * 7, 16.6, 48 + s * 14, 13, 48 + s * 22, 18.4); curve(g, 'rgba(250,244,226,0.8)', 0.5, 48 + s * 9, 19, 48 + s * 16, 16.4, 48 + s * 26, 19.6); }
}
function arch(g: Ctx) { // 48x32 stone arch: pillars in the outer cells, the span overhead
  for (const x of [1, 35]) { shadow(g, x + 6.4, 31, 7, 1.3, 0.35); stoneBlocks(g, x, 9, 12, 22, STONE, 3.7, x + 2); rect(g, x, 9, 12, 22, lin(g, x, 0, x + 12, 0, 0, 'rgba(255,250,235,0.18)', 0.4, 'rgba(0,0,0,0)', 1, 'rgba(30,22,40,0.3)')); g.strokeStyle = STONE_D; g.lineWidth = 0.35; g.strokeRect(x, 9, 12, 22); rrect(g, x - 0.8, 29, 13.6, 2.6, 0.5, lin(g, 0, 29, 0, 31.6, 0, '#d8d0bc', 1, '#8a8170'), STONE_D, 0.25); }
  const p = new Path2D(); p.moveTo(0, 14); p.lineTo(0, 9); p.quadraticCurveTo(24, -6, 48, 9); p.lineTo(48, 14); p.lineTo(35, 14); p.quadraticCurveTo(24, 3.4, 13, 14); p.closePath();
  g.fillStyle = lin(g, 0, 0, 0, 14, 0, '#f1ead8', 1, '#a79e8a'); g.fill(p); g.save(); g.clip(p); for (let i = 1; i < 10; i++) { const a = Math.PI + (i / 10) * Math.PI; line(g, 'rgba(90,82,66,0.5)', 0.3, 24 + Math.cos(a) * 9, 15 + Math.sin(a) * 9, 24 + Math.cos(a) * 30, 15 + Math.sin(a) * 30); } g.restore(); g.strokeStyle = STONE_D; g.lineWidth = 0.4; g.stroke(p);
  polygon(g, lin(g, 0, 1, 0, 9, 0, '#f4eedd', 1, '#b3aa96'), 20.6, 1.2, 27.4, 1.2, 26.4, 9.4, 21.6, 9.4); g.strokeStyle = STONE_D; g.lineWidth = 0.3; g.strokeRect(21, 1.4, 6, 0.01); sealEmblem(g, 24, 5.2, 2.1);
}
// ---------------- ships (0.7.0, the pirate islands) ----------------
function hullPlanks(g: Ctx, p: Path2D, x0: number, x1: number, y0: number, y1: number, col: string) {
  g.fillStyle = lin(g, 0, y0, 0, y1, 0, lt(col, 0.18), 0.5, col, 1, dk(col, 0.5)); g.fill(p); g.save(); g.clip(p);
  for (let y = y0 + 2.4, k = 0; y < y1; y += 2.4, k++) { rect(g, x0, y, x1 - x0, 0.3, rgba(dk(col, 0.7), 0.6)); rect(g, x0, y + 0.3, x1 - x0, 0.2, rgba(lt(col, 0.5), 0.22)); for (let x = x0 + (k % 2) * 4 + 2; x < x1; x += 8) rect(g, x, y - 2.4, 0.25, 2.4, rgba(dk(col, 0.7), 0.4)); }
  g.restore(); g.strokeStyle = dk(col, 0.7); g.lineWidth = 0.4; g.stroke(p);
}
function sail(g: Ctx, x0: number, y0: number, x1: number, y1: number, belly: number) {
  const p = new Path2D(); p.moveTo(x0, y0); p.lineTo(x1, y0); p.quadraticCurveTo(x1 + belly, (y0 + y1) / 2, x1 + 1, y1); p.quadraticCurveTo((x0 + x1) / 2, y1 - 1.6, x0 - 1, y1); p.quadraticCurveTo(x0 + belly * 0.6, (y0 + y1) / 2, x0, y0); p.closePath();
  g.fillStyle = rgba('#0a1420', 0.25); g.save(); g.translate(0.6, 1); g.fill(p); g.restore();
  g.fillStyle = lin(g, x0, 0, x1 + belly, 0, 0, '#fff8e4', 0.55, '#efe2c2', 1, '#b9a67e'); g.fill(p); g.save(); g.clip(p);
  for (let x = x0 + 3; x < x1 + belly; x += 3.4) curve(g, 'rgba(120,100,70,0.3)', 0.2, x, y0, x + belly * 0.5, (y0 + y1) / 2, x + 0.6, y1);
  rect(g, x0 - 2, y1 - 3, x1 - x0 + 8, 3, lin(g, 0, y1 - 3, 0, y1, 0, 'rgba(90,70,40,0)', 1, 'rgba(90,70,40,0.3)')); g.restore(); g.strokeStyle = '#6a5a3c'; g.lineWidth = 0.3; g.stroke(p);
  rect(g, x0 - 1.4, y0 - 0.7, x1 - x0 + 2.8, 1.1, lin(g, 0, y0 - 0.7, 0, y0 + 0.4, 0, '#9a6e40', 1, '#4f3218'));
}
function ship(g: Ctx) { // 64 x 64: a two-masted brig moored side-on, bow to the right
  ellipse(g, 32, 58.6, 29, 3.6, 'rgba(8,40,60,0.38)');
  for (const x of [22, 43]) { rect(g, x - 0.9, 5, 1.8, 36, lin(g, x - 0.9, 0, x + 0.9, 0, 0, '#b08456', 0.5, '#7a5230', 1, '#3f2812')); }
  line(g, '#3f2812', 0.9, 54, 40, 63.4, 31); line(g, 'rgba(40,30,20,0.6)', 0.22, 43, 6, 63, 31.4); line(g, 'rgba(40,30,20,0.6)', 0.22, 22, 6, 4, 34); line(g, 'rgba(40,30,20,0.6)', 0.22, 22, 6, 43, 8); line(g, 'rgba(40,30,20,0.5)', 0.2, 43, 14, 58, 36);
  sail(g, 12, 21, 31, 36, 2.6); sail(g, 14, 8.5, 29.4, 19.6, 2.2); sail(g, 33.6, 19, 52, 35.6, 2.8); sail(g, 35.4, 7, 50.4, 17.6, 2.4);
  const jib = new Path2D(); jib.moveTo(45, 10); jib.lineTo(62, 31.6); jib.quadraticCurveTo(53, 31, 46.4, 34); jib.closePath(); g.fillStyle = lin(g, 45, 0, 62, 0, 0, '#f6ecd2', 1, '#c2b08a'); g.fill(jib); g.strokeStyle = '#6a5a3c'; g.lineWidth = 0.3; g.stroke(jib);
  for (const x of [22, 43]) { const f = new Path2D(); f.moveTo(x, 1.4); f.quadraticCurveTo(x + 3.4, 0.6, x + 7, 2.4); f.quadraticCurveTo(x + 3.6, 3.4, x, 5); f.closePath(); g.fillStyle = x === 43 ? '#18181e' : '#b02a24'; g.fill(f); if (x === 43) ellipse(g, x + 2.8, 2.9, 0.75, 0.7, '#f1ece0'); }
  const st = new Path2D(); st.moveTo(3, 31); st.lineTo(17, 31); st.lineTo(17, 40); st.lineTo(4.4, 40); st.closePath(); hullPlanks(g, st, 3, 17, 31, 40, '#7a4c26'); rect(g, 2.4, 30.2, 15.2, 1.3, lin(g, 0, 30.2, 0, 31.5, 0, '#ffe48a', 1, '#a8731f'));
  for (const x of [5.6, 9.4, 13.2]) { rrect(g, x, 33.4, 2.2, 2.8, 0.3, lin(g, 0, 33.4, 0, 36.2, 0, '#fff0b0', 1, '#f0a23c'), '#3f2610', 0.25); rect(g, x + 1, 33.4, 0.2, 2.8, 'rgba(60,35,10,0.6)'); }
  const h = new Path2D(); h.moveTo(3.4, 39); h.lineTo(58, 38); h.quadraticCurveTo(60.6, 38.4, 61.6, 37.2); h.quadraticCurveTo(59.6, 47, 53, 56.4); h.lineTo(11, 57); h.quadraticCurveTo(5, 50, 3.4, 39); h.closePath(); hullPlanks(g, h, 3, 62, 38, 57, '#6a3f1e');
  g.save(); g.clip(h); rect(g, 0, 39.2, 64, 1.5, lin(g, 0, 39.2, 0, 40.7, 0, '#ffe48a', 1, '#a8731f')); rect(g, 0, 43.4, 64, 2.6, 'rgba(240,226,190,0.9)'); rect(g, 0, 45.6, 64, 0.4, 'rgba(60,35,10,0.5)'); rect(g, 0, 52.6, 64, 5, 'rgba(30,70,74,0.55)'); g.restore();
  for (const x of [15, 23, 31, 39, 47]) { rrect(g, x, 47.2, 2.6, 2.4, 0.3, '#1a0f08', '#c2872a', 0.25); ellipse(g, x + 1.3, 48.4, 0.7, 0.7, '#3a3f46'); }
  for (let x = 20; x < 54; x += 3) rect(g, x, 36.4, 0.5, 2, '#4f3218'); rect(g, 18, 36, 37, 0.6, '#8a5e34');
  for (const [x, w] of [[6, 10], [20, 12], [36, 11], [50, 8]] as const) { curve(g, 'rgba(255,255,255,0.85)', 0.6, x, 57.4, x + w / 2, 55.8, x + w, 57.4); curve(g, 'rgba(190,240,245,0.6)', 0.4, x + 1, 59, x + w / 2, 58, x + w + 1, 59.2); }
}
function wreck(g: Ctx) { // 48 x 32: the ribs of a beached hull, half sunk in the sand
  shadow(g, 24, 28.6, 22, 3, 0.34); const col = '#5c3a1e';
  const k = new Path2D(); k.moveTo(2, 27); k.quadraticCurveTo(4, 16, 16, 15); k.lineTo(40, 17.6); k.quadraticCurveTo(46, 20, 46.4, 27.4); k.quadraticCurveTo(30, 30.6, 2, 27); k.closePath(); hullPlanks(g, k, 2, 47, 15, 30, col);
  g.save(); g.clip(k); for (const [x, y, w] of [[18, 20, 5], [31, 22, 4]] as const) { ellipse(g, x, y, w, 2.2, '#0e0906'); } g.restore();
  for (let i = 0; i < 6; i++) { const x = 9 + i * 6.2, top = 5 + Math.abs(i - 2.2) * 2.2 + (i % 2) * 1.4; for (const [c, w] of [[dk(col, 0.6), 2.1], [lt(col, 0.12), 1.3]] as const) curve(g, c, w, x, 19 + i * 0.3, x - 2.4, 12, x - 0.6, top); line(g, 'rgba(255,230,190,0.3)', 0.25, x - 1.6, 13, x - 0.9, top + 1); }
  line(g, dk(col, 0.6), 2.2, 30, 20, 44, 3.4); line(g, '#7a5230', 1.4, 30, 20, 44, 3.4); line(g, '#3f2812', 1, 38.4, 8, 45.6, 11);
  const rag = new Path2D(); rag.moveTo(40, 8.6); rag.quadraticCurveTo(36, 12, 37.4, 17); rag.lineTo(39.4, 14.4); rag.lineTo(40.4, 17.4); rag.lineTo(41.8, 13.4); rag.lineTo(43.8, 12.4); rag.closePath(); g.fillStyle = 'rgba(226,214,184,0.9)'; g.fill(rag);
  for (const [x, y] of [[5, 28.6], [44, 28.8], [26, 29.6]]) ellipse(g, x, y, 4, 1.2, 'rgba(240,226,180,0.8)'); ellipse(g, 12.4, 26.4, 1.3, 0.9, '#e8743a');
}
// 1.6.3: the player could not tell what the old round emblems meant. Buildings now carry a plain white board with a picture and a word.
const GLYPH: Record<string, string[]> = { H: ['101', '101', '111', '101', '101'], E: ['111', '100', '110', '100', '111'], A: ['010', '101', '111', '101', '101'], L: ['100', '100', '100', '100', '111'], S: ['111', '100', '111', '001', '111'], O: ['111', '101', '101', '101', '111'], P: ['111', '101', '111', '100', '100'] };
function word(g: Ctx, text: string, x: number, y: number, u: number, col: string) { [...text].forEach((ch, k) => GLYPH[ch].forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') rect(g, x + k * 4 * u + i * u, y + j * u, u + 0.03, u + 0.03, col); }))); }
/** A sign board centred on (cx, cy): a red cross and HEAL, or a gold $ coin and SHOP. u is the size of one letter block. */
function board(g: Ctx, cx: number, cy: number, u: number, kind: 'heal' | 'shop') {
  const tw = 15 * u, ic = 5.6 * u, w = ic + tw + 4 * u, h = 8 * u, x = cx - w / 2, y = cy - h / 2;
  rrect(g, x - 0.5, y - 0.5, w + 1, h + 1, 1, '#1a0f06'); rrect(g, x, y, w, h, 0.8, kind === 'heal' ? '#fbf7ee' : '#fff4cf', kind === 'heal' ? '#c8352b' : '#8f5f18', 0.5);
  const ix = x + 1.4 * u + ic / 2, iy = cy;
  if (kind === 'heal') { rect(g, ix - 0.9 * u, iy - 2.5 * u, 1.8 * u, 5 * u, '#d2281e'); rect(g, ix - 2.5 * u, iy - 0.9 * u, 5 * u, 1.8 * u, '#d2281e'); }
  else { ellipse(g, ix, iy, 2.8 * u, 2.8 * u, '#8f5f18'); ellipse(g, ix, iy, 2.4 * u, 2.4 * u, '#f2c23c'); const d = 0.62 * u, ox = ix - 1.5 * d, oy = iy - 2.5 * d; ['111', '100', '111', '001', '111'].forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') rect(g, ox + i * d, oy + j * d, d + 0.03, d + 0.03, '#5a3408'); })); rect(g, ix - d / 2, iy - 3.3 * d, d, 6.6 * d, '#5a3408'); }
  word(g, kind === 'heal' ? 'HEAL' : 'SHOP', x + ic + 2.4 * u, cy - 2.5 * u, u, kind === 'heal' ? '#c8352b' : '#7a2a12');
}
function heartSign(g: Ctx, x: number, y: number, R: number) { ellipse(g, x, y, R, R, '#1a0f06'); ellipse(g, x, y, R * 0.9, R * 0.9, lin(g, x - R, y - R, x + R, y + R, 0, '#ffe9a0', 0.5, '#e0aa3a', 1, '#8f5f18')); ellipse(g, x, y, R * 0.73, R * 0.73, '#f4efe2'); const k = R / 8.2;
  const h = new Path2D(); h.moveTo(x, y + 4.4 * k); h.bezierCurveTo(x - 7 * k, y - 0.8 * k, x - 3 * k, y - 5.4 * k, x, y - 1.9 * k); h.bezierCurveTo(x + 3 * k, y - 5.4 * k, x + 7 * k, y - 0.8 * k, x, y + 4.4 * k); h.closePath(); g.fillStyle = lin(g, x - 4 * k, y - 4 * k, x + 4 * k, y + 4 * k, 0, '#ff8a7a', 1, '#c8352b'); g.fill(h);
  const l = new Path2D(); l.moveTo(x - 0.2 * k, y + 2.2 * k); l.quadraticCurveTo(x - 2.2 * k, y - 0.6 * k, x + 0.3 * k, y - 1.6 * k); l.quadraticCurveTo(x + 2.2 * k, y + 0.3 * k, x - 0.2 * k, y + 2.2 * k); g.fillStyle = '#8fe07a'; g.fill(l); }
function healhouse(g: Ctx) { house(g, true); board(g, 32, 11.4, 1.2, 'heal'); }
/** A market stall, 48 x 32: striped awning with a round sign, two posts, goods on either side; the keeper stands in the gap. */
function stall(g: Ctx, a: string, b: string, sign: (g: Ctx, x: number, y: number) => void, goods: (g: Ctx) => void) {
  shadow(g, 24, 30.6, 22, 2, 0.3);
  for (const x of [2.6, 43.4]) { rect(g, x, 12, 2, 19.4, lin(g, x, 0, x + 2, 0, 0, '#c9a06a', 0.5, '#8a5e34', 1, '#4a2f16')); for (let y = 14; y < 31; y += 2.4) rect(g, x, y, 2, 0.25, 'rgba(50,28,10,0.5)'); }
  goods(g);
  const aw = new Path2D(); aw.moveTo(3, 3); aw.lineTo(45, 3); aw.lineTo(47.4, 13); aw.lineTo(0.6, 13); aw.closePath(); g.fillStyle = rgba('#000000', 0.25); g.save(); g.translate(0, 1.2); g.fill(aw); g.restore();
  g.save(); g.clip(aw); for (let i = 0; i < 8; i++) { const x0 = 0.6 + i * 5.85; polygon(g, lin(g, 0, 3, 0, 13, 0, lt(i % 2 ? a : b, 0.2), 1, dk(i % 2 ? a : b, 0.18)), 3 + i * 5.25, 3, 3 + (i + 1) * 5.25, 3, x0 + 5.85, 13, x0, 13); line(g, 'rgba(0,0,0,0.25)', 0.2, 3 + i * 5.25, 3, x0, 13); }
  for (let y = 4.4; y < 13; y += 1.7) rect(g, 0, y, 48, 0.18, 'rgba(255,255,255,0.14)'); g.restore(); g.strokeStyle = dk(a, 0.6); g.lineWidth = 0.35; g.stroke(aw);
  for (let i = 0; i < 8; i++) { const x0 = 0.6 + i * 5.85; const sc = new Path2D(); sc.moveTo(x0, 13); sc.quadraticCurveTo(x0 + 2.9, 17.2, x0 + 5.85, 13); sc.closePath(); g.fillStyle = dk(i % 2 ? a : b, 0.12); g.fill(sc); g.strokeStyle = dk(a, 0.6); g.lineWidth = 0.25; g.stroke(sc); }
  rect(g, 2.4, 2.2, 43.2, 1.3, lin(g, 0, 2.2, 0, 3.5, 0, '#ffe48a', 1, '#a8731f'));
  board(g, 24, 7.6, 1.18, a === '#1f8f86' ? 'heal' : 'shop'); void sign;
}
function healpost(g: Ctx) { stall(g, '#1f8f86', '#f4efe2', (g, x, y) => { // a gold heart with a green leaf: the healing symbol
    const h = new Path2D(); h.moveTo(x, y + 3.2); h.bezierCurveTo(x - 5.2, y - 0.6, x - 2.2, y - 4, x, y - 1.4); h.bezierCurveTo(x + 2.2, y - 4, x + 5.2, y - 0.6, x, y + 3.2); h.closePath(); g.fillStyle = lin(g, x - 3, y - 3, x + 3, y + 3, 0, '#ff8a7a', 1, '#c8352b'); g.fill(h); g.strokeStyle = '#ffe48a'; g.lineWidth = 0.4; g.stroke(h);
    const l = new Path2D(); l.moveTo(x - 0.2, y + 1.6); l.quadraticCurveTo(x - 1.6, y - 0.4, x + 0.2, y - 1.2); l.quadraticCurveTo(x + 1.6, y + 0.2, x - 0.2, y + 1.6); g.fillStyle = '#8fe07a'; g.fill(l); },
  g => { rrect(g, 5, 20, 9.6, 11, 0.6, lin(g, 0, 20, 0, 31, 0, '#f4efe2', 1, '#b9b2a2'), '#5a5348', 0.3); { const x = 9.8, y = 25.6; const h = new Path2D(); h.moveTo(x, y + 2.6); h.bezierCurveTo(x - 4.2, y - 0.5, x - 1.8, y - 3.2, x, y - 1.1); h.bezierCurveTo(x + 1.8, y - 3.2, x + 4.2, y - 0.5, x, y + 2.6); h.closePath(); g.fillStyle = '#c8352b'; g.fill(h); }
    rrect(g, 33.4, 22, 9.6, 9, 0.6, lin(g, 0, 22, 0, 31, 0, '#9a6836', 1, '#5a3a1c'), '#3f2610', 0.3); for (const [x, c] of [[35, '#5fd0c0'], [37.6, '#f08a7a'], [40.2, '#8fe07a']] as const) { rrect(g, x, 17.8, 1.8, 4.2, 0.5, c, '#1d1610', 0.2); rect(g, x + 0.4, 17, 1, 1, '#c9a06a'); } }); }
function shoppost(g: Ctx) { stall(g, '#b02a24', '#f1e2b6', (g, x, y) => { // a gold coin under a casting net: the Outfitter symbol
    ellipse(g, x, y + 0.4, 2.9, 2.9, lin(g, x - 3, y - 3, x + 3, y + 3, 0, '#fff2b0', 0.5, '#f2c23c', 1, '#a8731f')); ellipse(g, x, y + 0.4, 1.9, 1.9, '#d9a23c'); rect(g, x - 0.3, y - 1, 0.6, 2.8, '#fff2b0');
    for (const d of [-2.4, -1.2, 0, 1.2, 2.4]) line(g, 'rgba(244,239,226,0.8)', 0.2, x, y - 4.2, x + d * 1.6, y + 3.8); for (const k of [0.35, 0.6, 0.85]) curve(g, 'rgba(244,239,226,0.8)', 0.2, x - 3.9 * k, y - 4.2 + 8 * k, x, y - 4.2 + 8 * k + 0.9, x + 3.9 * k, y - 4.2 + 8 * k); },
  g => { rrect(g, 5, 21, 9.6, 10, 0.5, '#b98a56', '#5a3c20', 0.35); for (let i = 1; i < 3; i++) rect(g, 5, 21 + i * 3.3, 9.6, 0.22, 'rgba(70,42,18,0.5)'); line(g, '#c9a06a', 0.6, 7, 21, 15.4, 12.6); line(g, 'rgba(244,239,226,0.9)', 0.2, 15.4, 12.6, 14.6, 19); ellipse(g, 14.6, 19.4, 0.6, 0.6, '#d8453a');
    const p = new Path2D(); p.moveTo(34.4, 20.4); p.bezierCurveTo(32.6, 23, 32.6, 28.6, 34.4, 31); p.lineTo(42, 31); p.bezierCurveTo(43.8, 28.6, 43.8, 23, 42, 20.4); p.closePath(); form(g, p, '#9d6638', [33, 20.4, 10.4, 10.6]); for (const y of [22.4, 28.4]) rect(g, 33, y, 10.6, 0.9, '#5a5148'); for (const [x, y] of [[36, 19.6], [38.4, 18.8], [40.4, 19.8]]) ellipse(g, x, y, 1.3, 1.1, lin(g, x - 1, y - 1, x + 1, y + 1, 0, '#fff2b0', 1, '#c2872a')); }); }
export const STAMP_ART: Record<string, (g: Ctx) => void> = {
  ship, wreck, healpost, shoppost, healhouse,
  lab, camp, house, araucaria: g => araucaria(g), treefern, scaletree, palm, broadleaf, spruce, archaeo, trialhall, arch,
};
void mix; void rrectPath;
