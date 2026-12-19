// Multi-tile illustrations for the tileset: trees and buildings, drawn whole in 16-unit tile coordinates with volume and cast shadows.
import { rng, mix, dk, lt, rgba, TAU, ellipse, polygon, rect, rrect, rrectPath, line, curve, lin, rad, shadow, blob, form, blade, frond, Path2D, type Ctx } from './smooth';

const STONE = '#cbc2ad', STONE_D = '#6a6355', WOODD = '#5f3f22';
// ---------------- trees ----------------
function trunk(g: Ctx, x: number, y0: number, y1: number, w0: number, w1: number, col: string, seed = 1) {
  const p = new Path2D(); p.moveTo(x - w0 / 2 - 1.2, y0); p.quadraticCurveTo(x - w0 / 2, y0 - 1.6, x - w0 / 2, y0 - 3); p.lineTo(x - w1 / 2, y1); p.lineTo(x + w1 / 2, y1); p.lineTo(x + w0 / 2, y0 - 3); p.quadraticCurveTo(x + w0 / 2, y0 - 1.6, x + w0 / 2 + 1.2, y0); p.closePath();
  g.fillStyle = lin(g, x - w0 / 2, 0, x + w0 / 2, 0, 0, lt(col, 0.3), 0.4, col, 1, dk(col, 0.45)); g.fill(p); g.save(); g.clip(p); const r = rng(seed);
  for (let y = y1 + 1; y < y0; y += 2.2) curve(g, rgba(dk(col, 0.6), 0.4), 0.22, x - w0 / 2 + r() * w0 * 0.6, y, x + (r() - 0.5), y + 1, x - w0 / 2 + r() * w0 * 0.7, y + 2.2);
  g.restore(); g.strokeStyle = dk(col, 0.6); g.lineWidth = 0.3; g.stroke(p);
}
function treeShadow(g: Ctx, x: number, y: number, rx: number) { shadow(g, x + 1, y, rx, rx * 0.22, 0.36); }
/** One drooping conifer bough tier with needle clumps. */
function bough(g: Ctx, cx: number, y: number, hw: number, C: [string, string, string], seed: number) {
  const r = rng(seed), th = 2.6 + hw * 0.2, p = new Path2D();
  p.moveTo(cx - hw, y + hw * 0.22); p.bezierCurveTo(cx - hw * 0.7, y - th * 0.9, cx - hw * 0.25, y - th * 1.5, cx, y - th * 1.5); p.bezierCurveTo(cx + hw * 0.25, y - th * 1.5, cx + hw * 0.7, y - th * 0.9, cx + hw, y + hw * 0.22);
  const n = Math.max(4, Math.round(hw / 1.6)); for (let i = 0; i < n; i++) { const x1 = cx + hw - ((i + 1) / n) * 2 * hw, xm = cx + hw - ((i + 0.5) / n) * 2 * hw, yb = y + Math.abs(x1 - cx) / hw * hw * 0.22, d = 1.3 + r() * 0.9; p.quadraticCurveTo(xm, yb + d + 0.6, x1, i === n - 1 ? y + hw * 0.22 : yb); }
  p.closePath(); g.fillStyle = rgba('#0a2010', 0.25); g.save(); g.translate(0.4, 1.1); g.fill(p); g.restore();
  g.fillStyle = lin(g, cx - hw, y - th * 1.5, cx + hw * 0.4, y + hw * 0.3 + 2, 0, C[2], 0.45, C[1], 1, C[0]); g.fill(p);
  g.save(); g.clip(p); for (let i = 0; i < n + 2; i++) { const x = cx - hw * 0.8 + r() * hw * 1.3, yy = y - th * (0.5 + r() * 0.8); ellipse(g, x, yy, 1.5 + r() * 1.2, 0.7 + r() * 0.4, rgba(lt(C[2], 0.3), 0.55), -0.2); }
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
function palm(g: Ctx) {
  treeShadow(g, 17, 45.6, 9); const p = new Path2D(); p.moveTo(14.4, 46.2); p.bezierCurveTo(15.4, 36, 13.4, 26, 15.2, 14); p.lineTo(17.6, 14); p.bezierCurveTo(16.6, 26, 18.6, 36, 19.4, 46.2); p.closePath();
  g.fillStyle = lin(g, 13.5, 0, 19.5, 0, 0, '#b08a5a', 0.5, '#8a6638', 1, '#57391c'); g.fill(p); g.save(); g.clip(p); for (let y = 16; y < 46; y += 2) curve(g, 'rgba(50,30,12,0.5)', 0.26, 12, y, 16.5, y + 1.3, 21, y); g.restore(); g.strokeStyle = '#3f2812'; g.lineWidth = 0.3; g.stroke(p);
  for (const [a, c, L] of [[-1.75, '#256a34', 13], [1.75, '#256a34', 13], [-1.25, '#2f7d3c', 14], [1.25, '#2f7d3c', 14], [-0.75, '#3f9447', 13.4], [0.75, '#3f9447', 13.4], [-0.3, '#55ab54', 12], [0.3, '#62b85c', 12]] as const) frond(g, 16.4, 14, 16.4 + Math.sin(a) * L, 14 - Math.cos(a) * L * 0.85 + Math.abs(a) * 3.6, a * 0.5, 3, dk(c, 0.4), c, 12, 0.34);
  ellipse(g, 16.4, 14.4, 2, 1.6, lin(g, 14.4, 12.8, 18.4, 16, 0, '#9a7a44', 1, '#5a3e1e'));
}
function canopy(g: Ctx, parts: readonly (readonly [number, number, number, number])[], C: [string, string, string], seed: number) {
  const r = rng(seed);
  parts.forEach(([x, y, rx, ry], i) => { const p = blob(x, y, rx, ry, seed + i * 5, 0.1, 11); g.fillStyle = rgba('#081c10', 0.25); g.save(); g.translate(0.5, 1.2); g.fill(p); g.restore(); form(g, p, C[1], [x - rx, y - ry, rx * 2, ry * 2], { hi: 0.34, sh: 0.5, line: 0.6, lw: 0.32 });
    g.save(); g.clip(p); for (let k = 0; k < 9; k++) { const a = r() * TAU, d = r() * 0.8, lx = x + Math.cos(a) * rx * d - rx * 0.12, ly = y + Math.sin(a) * ry * d - ry * 0.15; const lit = ly < y && lx < x + rx * 0.3; curve(g, lit ? rgba(C[2], 0.9) : rgba(C[0], 0.55), 0.45, lx - 1.3, ly + 0.3, lx, ly - 0.9, lx + 1.3, ly + 0.3); } g.restore(); });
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
function windowB(g: Ctx, x: number, y: number, w: number, h: number, warm = false) {
  rrect(g, x - 0.8, y - 0.8, w + 1.6, h + 1.6, 0.6, WOODD); rect(g, x, y, w, h, warm ? lin(g, 0, y, 0, y + h, 0, '#fff0b0', 1, '#f0a23c') : lin(g, 0, y, 0, y + h, 0, '#b4e2f4', 1, '#4f93c2'));
  polygon(g, 'rgba(255,255,255,0.4)', x + w * 0.08, y + h, x + w * 0.42, y, x + w * 0.66, y, x + w * 0.32, y + h); rect(g, x + w / 2 - 0.3, y, 0.6, h, WOODD); rect(g, x, y + h * 0.45, w, 0.6, WOODD);
  rrect(g, x - 1.4, y + h + 0.6, w + 2.8, 1.3, 0.4, '#efe6cf', '#8a7e64', 0.2);
}
function roofRows(g: Ctx, p: Path2D, y0: number, y1: number, x0: number, x1: number, col: string) {
  g.fillStyle = lin(g, 0, y0, 0, y1, 0, lt(col, 0.22), 1, dk(col, 0.25)); g.fill(p); g.save(); g.clip(p);
  for (let y = y0 + 3, k = 0; y < y1 + 2; y += 3, k++) { rect(g, x0, y - 0.5, x1 - x0, 0.55, rgba(dk(col, 0.6), 0.55)); rect(g, x0, y + 0.05, x1 - x0, 0.3, rgba(lt(col, 0.5), 0.35)); for (let x = x0 + (k % 2) * 2.5; x < x1; x += 5) rect(g, x, y - 3, 0.3, 2.6, rgba(dk(col, 0.6), 0.35)); }
  g.fillStyle = lin(g, x0, 0, x1, 0, 0, 'rgba(255,250,230,0.14)', 0.5, 'rgba(0,0,0,0)', 1, 'rgba(10,10,30,0.25)'); g.fillRect(x0, y0, x1 - x0, y1 - y0); g.restore(); g.strokeStyle = dk(col, 0.6); g.lineWidth = 0.35; g.stroke(p);
}
function door(g: Ctx, x: number, y: number, w: number, h: number, col: string, arch = false) {
  const p = new Path2D(); if (arch) { p.moveTo(x, y + h); p.lineTo(x, y + w / 2); p.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); p.lineTo(x + w, y + h); p.closePath(); } else p.rect(x, y, w, h);
  g.fillStyle = '#2e1e10'; g.save(); g.translate(0, 0); g.lineWidth = 1.4; g.strokeStyle = '#2e1e10'; g.stroke(p); g.restore();
  g.fillStyle = lin(g, x, 0, x + w, 0, 0, lt(col, 0.2), 1, dk(col, 0.3)); g.fill(p); g.save(); g.clip(p); for (let k = 1; k < 4; k++) rect(g, x + (w / 4) * k - 0.12, y, 0.24, h, rgba(dk(col, 0.7), 0.5)); rect(g, x, y + h * 0.55, w, 0.7, rgba(dk(col, 0.7), 0.5)); g.restore();
  ellipse(g, x + w * 0.78, y + h * 0.6, 0.6, 0.6, '#f6c66a'); ellipse(g, x + w * 0.76, y + h * 0.58, 0.22, 0.22, '#fff6d0');
}
function groundShade(g: Ctx, x: number, y: number, w: number) { g.fillStyle = lin(g, 0, y - 1.4, 0, y + 2.4, 0, 'rgba(20,14,8,0.42)', 1, 'rgba(20,14,8,0)'); g.fillRect(x, y - 1.4, w, 3.8); }
function stoneBlocks(g: Ctx, x: number, y: number, w: number, h: number, col: string, bh = 4, seed = 1) {
  const r = rng(seed); rect(g, x, y, w, h, lin(g, 0, y, 0, y + h, 0, lt(col, 0.12), 1, dk(col, 0.18))); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let yy = y, k = 0; yy < y + h; yy += bh, k++) { rect(g, x, yy, w, 0.3, rgba(dk(col, 0.6), 0.5)); rect(g, x, yy + 0.3, w, 0.25, 'rgba(255,250,235,0.3)'); for (let xx = x + (k % 2 ? 3 : 7); xx < x + w; xx += 8) rect(g, xx, yy, 0.3, bh, rgba(dk(col, 0.6), 0.45)); if (r() < 0.6) rrect(g, x + r() * (w - 5), yy + 0.9, 3 + r() * 2, bh - 1.6, 0.3, 'rgba(255,250,235,0.12)'); }
  g.restore();
}
function lab(g: Ctx) { // 96x64 field station: plaster and timber on a stone footing, slate roof, a glass observatory dome
  groundShade(g, 2, 62.6, 92); stoneBlocks(g, 2, 55, 92, 8, '#9d9686', 4, 3); rect(g, 2, 55, 92, 0.5, 'rgba(255,250,235,0.5)');
  rect(g, 4, 29, 88, 26.4, lin(g, 0, 29, 0, 55, 0, '#f7efd9', 1, '#e3d6b6')); rect(g, 4, 31, 88, 3.4, lin(g, 0, 31, 0, 34.4, 0, 'rgba(60,40,20,0.35)', 1, 'rgba(60,40,20,0)'));
  for (const a of [4, 39, 71, 89.4]) rect(g, a, 30, 2.6, 25.4, lin(g, a, 0, a + 2.6, 0, 0, '#a5713f', 1, '#5f3f22')); rect(g, 4, 52.6, 88, 2.6, lin(g, 0, 52.6, 0, 55.2, 0, '#a5713f', 1, '#6b4526'));
  windowB(g, 12, 37, 12, 10); windowB(g, 26, 37, 9, 10); windowB(g, 75, 37, 11, 10);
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
  const aw = new Path2D(); aw.moveTo(29, 36); aw.lineTo(51, 36); aw.lineTo(53.4, 42); aw.lineTo(26.6, 42); aw.closePath(); g.fillStyle = '#f7ecd0'; g.fill(aw); g.save(); g.clip(aw); for (let i = 0; i < 7; i++) polygon(g, '#e08a2a', 29 + i * 3.4, 36, 30.7 + i * 3.4, 36, 28.7 + i * 4.1, 42, 26.6 + i * 4.1, 42); rect(g, 26, 40.6, 28, 1.4, 'rgba(60,30,10,0.25)'); g.restore(); g.strokeStyle = '#6a3c14'; g.lineWidth = 0.3; g.stroke(aw);
  const roof = new Path2D(); roof.moveTo(-2.4, 29.4); roof.lineTo(12, 6); roof.lineTo(68, 6); roof.lineTo(82.4, 29.4); roof.closePath(); roofRows(g, roof, 6, 29.4, -3, 83, '#d5842e');
  rect(g, 11, 4.6, 58, 2.2, lin(g, 0, 4.6, 0, 6.8, 0, '#f6b45e', 1, '#8f4f14')); rect(g, -2.6, 28, 85.2, 2.2, lin(g, 0, 28, 0, 30.2, 0, '#8a5a30', 1, '#4a2c12'));
  ellipse(g, 40, 17, 7.2, 7.2, '#3c2a1a'); ellipse(g, 40, 17, 6.2, 6.2, lin(g, 34, 11, 46, 23, 0, '#fff6dc', 1, '#e6d2a4')); polygon(g, lin(g, 36, 12, 44, 22, 0, '#ffd27a', 1, '#c8741a'), 40, 11.8, 44.2, 17, 40, 22.2, 35.8, 17); ellipse(g, 38.8, 15.2, 1.1, 0.7, 'rgba(255,255,240,0.8)', -0.6);
}
function house(g: Ctx) { // 64x48 researcher cottage
  groundShade(g, 4, 46.8, 56); stoneBlocks(g, 4, 43, 56, 4, '#9d9686', 4, 8);
  rect(g, 4, 18, 56, 25.2, lin(g, 0, 18, 0, 43, 0, '#f4ead2', 1, '#decfae')); rect(g, 4, 19.6, 56, 3.4, lin(g, 0, 19.6, 0, 23, 0, 'rgba(60,40,20,0.35)', 1, 'rgba(60,40,20,0)'));
  for (const a of [4, 57.4]) rect(g, a, 19, 2.6, 24.4, lin(g, a, 0, a + 2.6, 0, 0, '#a5713f', 1, '#5f3f22'));
  windowB(g, 11, 27, 12, 9.6); for (let i = 0; i < 4; i++) { ellipse(g, 11.6 + i * 3.6, 38.4, 1.5, 1.2, '#3f8a38'); ellipse(g, 11.4 + i * 3.6, 37.6, 0.6, 0.5, ['#f4b8c8', '#fbf6e6'][i % 2]); } rrect(g, 9.4, 38.6, 15.2, 2, 0.4, '#8a5a30', '#4a2c12', 0.25);
  rrect(g, 35, 44.6, 18, 2.4, 0.5, '#bdb5a2', STONE_D, 0.25); door(g, 38, 27.4, 12, 17.4, '#6f9060'); ellipse(g, 44, 24, 2, 2, rad(g, 44, 24, 2, 0, '#fff2b0', 1, '#e9a53c'));
  rrect(g, 46, 1.4, 6.4, 9, 0.5, lin(g, 46, 0, 52.4, 0, 0, '#c2b9a5', 1, '#857d6d'), STONE_D, 0.3); rrect(g, 45.2, 0.6, 8, 2, 0.5, '#d8d0bc', STONE_D, 0.3);
  const roof = new Path2D(); roof.moveTo(-0.4, 20); roof.lineTo(10, 2.4); roof.lineTo(54, 2.4); roof.lineTo(64.4, 20); roof.closePath(); roofRows(g, roof, 2.4, 20, -1, 65, '#a55c44');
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
export const STAMP_ART: Record<string, (g: Ctx) => void> = {
  lab, camp, house, araucaria: g => araucaria(g), treefern, scaletree, palm, broadleaf, spruce, archaeo, trialhall, arch,
};
void mix; void rrectPath;
