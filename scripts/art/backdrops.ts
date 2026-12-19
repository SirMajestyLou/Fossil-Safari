// Title screen, battle backdrops and the Amber Capsule, painted at 4x (a 240x160 layout screen is 960x640 pixels).
// Plants on every backdrop match the era: no land plants in the Cambrian, no flowers before the Cretaceous, no grass before the Cenozoic.
import { S, canvas, unitCanvas, rng, mix, dk, lt, rgba, TAU, ellipse, polygon, rect, rrect, line, curve, lin, rad, shadow, blob, form, blade, frond, stone, Path2D, type Ctx, type Canvas } from './smooth';
import { STAMP_ART } from './stamps';
import { PLANT_KIT } from './tiles';

const W = 240, H = 160, HOR = 58;
type Tree = 'araucaria' | 'treefern' | 'scaletree' | 'palm' | 'broadleaf' | 'spruce' | 'archaeo';
const TREE_SIZE: Record<Tree, [number, number]> = { araucaria: [32, 48], treefern: [16, 32], scaletree: [32, 48], palm: [32, 48], broadleaf: [32, 48], spruce: [32, 48], archaeo: [32, 48] };
/** A row of the same trees that stand on the islands, pushed back with haze. */
function treeLine(g: Ctx, kinds: Tree[], y: number, scale: number, haze: string, hazeA: number, seed: number, gap: number, x0 = -10, x1 = W + 10, skip = 0, hole?: [number, number]) {
  if (!kinds.length) return; const { c, g: t } = unitCanvas(W, H), r = rng(seed);
  for (let x = x0; x < x1; x += gap * (0.7 + r() * 0.6)) { if (r() < skip || (hole && x > hole[0] && x < hole[1])) continue; const k = kinds[Math.floor(r() * kinds.length)], [tw, th] = TREE_SIZE[k], s = scale * (0.8 + r() * 0.4); t.save(); t.translate(x - tw * s / 2, y - (th - 2.4) * s + r() * 1.2); t.scale(s, s); STAMP_ART[k](t); t.restore(); }
  t.globalCompositeOperation = 'source-atop'; t.fillStyle = rgba(haze, hazeA); t.fillRect(0, 0, W, H);
  g.drawImage(c as never, 0, 0, W, H);
}
function sky(g: Ctx, cols: string[], h = HOR + 4) { const n = cols.length - 1, st: (string | number)[] = []; cols.forEach((c, i) => st.push(i / n, c)); rect(g, 0, 0, W, h, lin(g, 0, 0, 0, h, ...st)); }
function sun(g: Ctx, x: number, y: number, r: number, col = '#fff6d0') { ellipse(g, x, y, r * 5, r * 5, rad(g, x, y, r * 5, 0, rgba(col, 0.55), 0.3, rgba(col, 0.2), 1, rgba(col, 0))); ellipse(g, x, y, r, r, rad(g, x, y, r, 0, '#ffffff', 0.7, col, 1, rgba(col, 0.85))); }
function cloud(g: Ctx, x: number, y: number, s: number, col = '#ffffff', shade = '#bcd3e6') {
  const parts = [[0, 0, 9, 3.4], [-7, 1, 6, 2.6], [8, 1.2, 7, 2.8], [-2, -2.6, 5.4, 3.2], [4, -1.8, 4.6, 2.6]];
  for (const [dx, dy, rx, ry] of parts) ellipse(g, x + dx * s, y + (dy + 1) * s, rx * s, ry * s, rgba(shade, 0.7));
  for (const [dx, dy, rx, ry] of parts) ellipse(g, x + dx * s, y + dy * s, rx * s, ry * s * 0.9, lin(g, 0, y - 5 * s, 0, y + 4 * s, 0, col, 1, mix(col, shade, 0.5)));
}
function ridge(g: Ctx, y: number, amp: number, col: string | CanvasGradient, seed: number, step = 14, sharp = 0, base = HOR + 6, x1 = W) {
  const W = x1, r = rng(seed), p = new Path2D(); p.moveTo(-5, base); let px = -5, py = y - r() * amp; p.lineTo(px, py);
  for (let x = -5 + step; x <= W + step; x += step) { const ny = y - r() * amp; if (sharp) p.lineTo(x, ny); else p.quadraticCurveTo((px + x) / 2, Math.min(py, ny) - amp * 0.25, x, ny); px = x; py = ny; }
  p.lineTo(W + 5, base); p.closePath(); g.fillStyle = col as string; g.fill(p); return p;
}
/** Ground plane with soft patches and streaks that shrink toward the horizon. */
function ground(g: Ctx, far: string, near: string, darkC: string, lightC: string, seed: number, y0 = HOR) {
  rect(g, 0, y0, W, H - y0, lin(g, 0, y0, 0, H, 0, far, 0.5, mix(far, near, 0.6), 1, near)); const r = rng(seed);
  for (let i = 0; i < 26; i++) { const t = r() ** 1.3, y = y0 + 2 + t * (H - y0 - 2), w = 14 + t * 46 * (0.5 + r()), x = r() * W; ellipse(g, x, y, w, 0.8 + t * 5, rad(g, x, y, w, 0, rgba(i % 2 ? darkC : lightC, 0.2), 1, rgba(i % 2 ? darkC : lightC, 0))); }
  for (let i = 0; i < 170; i++) { const t = r() ** 1.6, y = y0 + 1 + t * (H - y0 - 2), w = 3 + t * 22 * (0.5 + r()), x = r() * W; ellipse(g, x, y, w, 0.3 + t * 1.5, rgba(i % 2 ? darkC : lightC, 0.1 + r() * 0.14)); }
  for (let i = 0; i < 220; i++) { const t = r() ** 1.3, y = y0 + 1 + t * (H - y0 - 2), x = r() * W; ellipse(g, x, y, 0.3 + t * 0.9, 0.15 + t * 0.4, rgba(i % 2 ? darkC : lightC, 0.35)); }
  rect(g, 0, y0, W, 5, lin(g, 0, y0, 0, y0 + 5, 0, rgba(far, 0.9), 1, rgba(far, 0))); // haze at the horizon
}
/** 0.10.0: hot-spring pools in the style of the player's reference: turquoise water stepped down over cream mineral terraces. */
function pool(g: Ctx, x: number, y: number, rx: number, ry: number, _col = '#5fa3b8') {
  ellipse(g, x, y + ry * 0.3, rx * 1.16, ry * 1.5, 'rgba(60,30,14,0.28)');
  for (const [k, c] of [[1.14, '#e9d7a2'], [1.06, '#f6ecc4'], [1, '#1fb0aa']] as const) ellipse(g, x, y + (k - 1) * ry * 1.6, rx * k, ry * k, c);
  ellipse(g, x, y, rx * 0.96, ry * 0.9, lin(g, 0, y - ry, 0, y + ry, 0, '#7fe6d2', 0.5, '#2bbcb4', 1, '#0f8a98'));
  g.save(); g.beginPath(); g.ellipse(x, y, rx * 0.96, ry * 0.9, 0, 0, TAU); g.clip(); const r = rng(Math.round(x * 7 + y));
  for (let i = 0; i < 7; i++) { const px = x + (r() - 0.5) * rx * 1.6, py = y + (r() - 0.5) * ry * 1.3, w = rx * (0.1 + r() * 0.12); ellipse(g, px, py, w, w * 0.32, 'rgba(190,246,226,0.42)'); g.strokeStyle = 'rgba(250,244,200,0.6)'; g.lineWidth = 0.16; g.beginPath(); g.ellipse(px, py, w, w * 0.32, 0, 0, TAU); g.stroke(); }
  g.restore(); curve(g, 'rgba(255,255,255,0.7)', 0.3, x - rx * 0.6, y - ry * 0.2, x - rx * 0.1, y - ry * 0.55, x + rx * 0.4, y - ry * 0.3);
  for (const dx of [-0.5, 0.35]) ellipse(g, x + dx * rx, y - ry * 1.5, rx * 0.16, ry * 1.2, rad(g, x + dx * rx, y - ry * 1.5, rx * 0.16, 0, 'rgba(255,255,255,0.3)', 1, 'rgba(255,255,255,0)')); // steam
}
/** Flat-topped buttes of banded rock on the horizon. */
function mesas(g: Ctx, cols: [string, string, string], seed: number, base = HOR + 3) {
  const r = rng(seed);
  for (let x = -10 + r() * 20; x < W + 20; ) { const w = 22 + r() * 38, h = 12 + r() * 20, p = new Path2D(); p.moveTo(x - 3, base); p.lineTo(x + 2, base - h * 0.55); p.lineTo(x + 4, base - h); p.lineTo(x + w - 5, base - h - r() * 2); p.lineTo(x + w - 2, base - h * 0.5); p.lineTo(x + w + 4, base); p.closePath();
    g.fillStyle = lin(g, x, 0, x + w, 0, 0, lt(cols[1], 0.2), 0.6, cols[1], 1, dk(cols[0], 0.2)); g.fill(p); g.save(); g.clip(p);
    for (let y = base - h, k = 0; y < base; y += 2.2 + r() * 1.6, k++) rect(g, x - 4, y, w + 10, 0.9 + r() * 0.9, rgba(k % 3 === 0 ? cols[2] : k % 3 === 1 ? cols[0] : lt(cols[2], 0.4), 0.55));
    for (let i = 0; i < 5; i++) { const cx = x + 4 + r() * (w - 8); line(g, rgba(dk(cols[0], 0.5), 0.5), 0.3, cx, base - h + r() * 4, cx + (r() - 0.5) * 2, base); } rect(g, x - 4, base - 5, w + 10, 5, lin(g, 0, base - 5, 0, base, 0, 'rgba(255,255,255,0)', 1, 'rgba(255,240,220,0.35)')); g.restore();
    x += w + 8 + r() * 46; }
}
function ribs(g: Ctx, x: number, y: number, s: number) { g.save(); g.translate(x, y); g.scale(s, s); shadow(g, 6, 0.6, 16, 1.6, 0.3); const B = '#efe6cc', D = '#8a7a5c';
  for (let i = 0; i < 7; i++) { const rx = i * 3 - 6, h = 9 - Math.abs(i - 3) * 1.3; curve(g, D, 1.1, rx, 0, rx - 2.4, -h, rx + 1.6, -h * 0.94); curve(g, B, 0.7, rx, 0, rx - 2.4, -h, rx + 1.6, -h * 0.94); }
  curve(g, D, 1.4, -10, 0.4, 4, -1.4, 20, 0.6); curve(g, B, 0.95, -10, 0.4, 4, -1.4, 20, 0.6);
  const p = new Path2D(); p.moveTo(-22, 0.6); p.bezierCurveTo(-22, -4, -16, -5.4, -11, -3.6); p.lineTo(-10, -0.4); p.bezierCurveTo(-14, 1.4, -20, 2, -22, 0.6); p.closePath(); form(g, p, B, [-22, -5.4, 12, 7], { lw: 0.3 }); ellipse(g, -13.6, -2.6, 1, 0.8, '#3a2a1c'); for (let i = 0; i < 4; i++) polygon(g, '#fbf6e4', -20.6 + i * 2, 0.6, -19.8 + i * 2, 0.6, -20.2 + i * 2, 2); g.restore(); }
function pool_old(g: Ctx, x: number, y: number, rx: number, ry: number, col = '#5fa3b8') { ellipse(g, x, y + ry * 0.12, rx * 1.05, ry * 1.1, 'rgba(40,30,20,0.25)'); ellipse(g, x, y, rx, ry, lin(g, 0, y - ry, 0, y + ry, 0, lt(col, 0.45), 1, dk(col, 0.2))); curve(g, 'rgba(255,255,255,0.6)', 0.3, x - rx * 0.6, y - ry * 0.2, x - rx * 0.1, y - ry * 0.55, x + rx * 0.4, y - ry * 0.3); }
/** The two platforms the creatures stand on: foe upper right, yours lower left. */
function platforms(g: Ctx, rim: string, top: string, light: string, deco?: (x: number, y: number, s: number, r: () => number) => void, seed = 5) {
  const r = rng(seed);
  for (const [x, y, rx, ry] of [[176, 64.5, 45, 9], [62, 107.5, 63, 12.5]]) {
    shadow(g, x + 2, y + ry * 0.55, rx * 1.08, ry * 0.95, 0.3);
    ellipse(g, x, y + ry * 0.26, rx, ry, lin(g, 0, y, 0, y + ry * 1.3, 0, rim, 1, dk(rim, 0.4)));
    ellipse(g, x, y, rx, ry * 0.86, lin(g, x - rx, y - ry, x + rx * 0.5, y + ry, 0, light, 0.5, top, 1, mix(top, rim, 0.45)));
    g.save(); g.beginPath(); g.ellipse(x, y, rx, ry * 0.86, 0, 0, TAU); g.clip();
    for (let i = 0; i < 26; i++) { const a = r() * TAU, d = Math.sqrt(r()); ellipse(g, x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * 0.8 * d, 1.5 + r() * 4, 0.4 + r() * 0.8, rgba(i % 2 ? dk(top, 0.3) : lt(light, 0.3), 0.22)); }
    for (let i = 0; i < 9; i++) { const a = r() * TAU, d = 0.25 + r() * 0.7; let cx = x + Math.cos(a) * rx * d, cy = y + Math.sin(a) * ry * 0.8 * d; g.strokeStyle = rgba(dk(rim, 0.35), 0.5); g.lineWidth = 0.28; g.beginPath(); g.moveTo(cx, cy); for (let k = 0; k < 3; k++) { cx += (r() - 0.5) * rx * 0.3; cy += (r() - 0.3) * ry * 0.3; g.lineTo(cx, cy); } g.stroke(); }
    g.restore(); g.strokeStyle = rgba(lt(light, 0.5), 0.6); g.lineWidth = 0.4; g.beginPath(); g.ellipse(x, y, rx - 0.6, ry * 0.86 - 0.4, 0, Math.PI * 1.02, Math.PI * 1.75); g.stroke();
    if (deco) for (const [dx, k] of [[-0.93, 1], [0.95, 0.9], [-0.7, 0.6], [0.72, 0.55]]) deco(x + dx * rx, y + ry * (0.3 + (1 - Math.abs(dx)) * 1.2), (ry / 10) * k, r);
  }
}
type Fg = 'fern' | 'horsetail' | 'rhynia' | 'scrub' | 'flower' | 'reed' | 'tussock' | 'sponge' | 'shell' | 'cycad' | 'none';
function plant(g: Ctx, kind: Fg, x: number, y: number, s: number, r: () => number) {
  g.save(); g.translate(x, y); g.scale(s, s);
  switch (kind) {
    case 'fern': PLANT_KIT.fernClump(g, 0, 0, 6, r); break;
    case 'horsetail': for (const dx of [-2.4, 0, 2.2]) PLANT_KIT.horsetail(g, dx, 0, 6 + r() * 3, '#5f9a43', dx ? null : '#b88a42'); break;
    case 'reed': for (const dx of [-2.6, -1, 0.6, 2.2]) { const h = 6 + r() * 3; blade(g, dx, 0, h, (r() - 0.5) * 2, 0.7, '#4f8f3e'); ellipse(g, dx + 0.2, -h + 0.6, 0.5, 1.3, '#7a5630'); } break;
    case 'rhynia': shadow(g, 0, 0, 2.6, 0.5, 0.25); for (const dx of [-1.8, -0.6, 0.7, 1.9]) { const h = 4 + r() * 2.4; curve(g, '#3f7a34', 0.4, dx * 0.5, 0, dx * 0.8, -h * 0.5, dx, -h * 0.72); for (const s2 of [-1, 1]) { curve(g, '#57953f', 0.32, dx, -h * 0.72, dx + s2 * 0.3, -h * 0.9, dx + s2 * 0.8, -h); ellipse(g, dx + s2 * 0.8, -h - 0.3, 0.42, 0.36, '#d9a53c'); } } break;
    case 'scrub': { shadow(g, 0, 0, 4.4, 0.9, 0.3); const p = blob(0, -2.6, 4, 2.6, 7, 0.2, 9); form(g, p, '#7d8a3c', [-4, -5.2, 8, 5.2], { lw: 0.25 }); for (let i = 0; i < 8; i++) ellipse(g, (r() - 0.5) * 6, -2.6 + (r() - 0.5) * 3, 0.5, 0.3, i % 2 ? 'rgba(190,200,110,0.8)' : 'rgba(70,84,34,0.6)', r() * 3); PLANT_KIT.tussock(g, 4.4, 0, 3, r, '#9a8a48', '#c8b86a', 6); break; }
    case 'flower': shadow(g, 0, 0, 3, 0.6, 0.25); for (const [dx, h, c] of [[-2, 5.4, '#fbf6e6'], [0.2, 7, '#f4b8c8'], [2.2, 5, '#f6e28a']] as const) { for (const a of [-0.8, 0.8]) blade(g, dx, 0, h * 0.7, a * 2.2, 1, a < 0 ? '#3f8a38' : '#5aa648'); line(g, '#3f8a38', 0.3, dx, 0, dx, -h); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ellipse(g, dx + Math.cos(a) * 0.85, -h + Math.sin(a) * 0.7, 0.72, 0.46, c, a); } ellipse(g, dx, -h, 0.45, 0.4, '#d99a2a'); } break;
    case 'tussock': PLANT_KIT.tussock(g, 0, 0, 6, r, '#a08c4c', '#d8c684', 13); break;
    case 'sponge': for (const [dx, h, w, c] of [[-2.4, 5, 1.5, '#c98e4a'], [0.6, 7, 1.9, '#b9744e'], [3, 4, 1.3, '#d6a95e']] as const) { shadow(g, dx, 0, w * 1.3, 0.4, 0.25); const p = new Path2D(); p.moveTo(dx - w * 0.45, 0); p.quadraticCurveTo(dx - w * 0.6, -h * 0.6, dx - w, -h); p.lineTo(dx + w, -h); p.quadraticCurveTo(dx + w * 0.6, -h * 0.6, dx + w * 0.45, 0); p.closePath(); form(g, p, c, [dx - w, -h, w * 2, h], { lw: 0.25 }); ellipse(g, dx, -h, w, w * 0.34, dk(c, 0.6)); curve(g, lt(c, 0.5), 0.2, dx - w, -h, dx, -h - w * 0.36, dx + w, -h); } break;
    case 'shell': stone(g, -1.6, -0.8, 1.8, 1.1, '#b8a888', 3); { const p = new Path2D(); p.moveTo(1, 0); p.quadraticCurveTo(0.6, -3, 3, -3.4); p.quadraticCurveTo(5.4, -3, 5, 0); p.closePath(); form(g, p, '#f1dcc0', [1, -3.4, 4, 3.4], { lw: 0.22 }); for (const k of [-0.6, 0, 0.6]) line(g, 'rgba(150,110,80,0.6)', 0.18, 3, -0.2, 3 + k * 1.6, -3); } break;
    case 'cycad': shadow(g, 0, 0, 4.6, 0.9, 0.3); rrect(g, -1.4, -3.2, 2.8, 3.4, 0.8, lin(g, -1.4, 0, 1.4, 0, 0, '#a8854e', 1, '#5f4426'), '#3c2814', 0.22); for (const a of [-1.5, 1.5, -1, 1, -0.5, 0.5, 0]) frond(g, 0, -3, Math.sin(a) * 7, -3 - Math.cos(a) * 6.6 + Math.abs(a) * 1.6, a * 0.3, 1.6, '#235a26', Math.abs(a) > 1.2 ? '#3a8236' : '#5aa648', 8, 0.26); break;
  }
  g.restore();
}
/** Dark, slightly out-of-focus plants at the screen edges give depth. */
function foreground(g: Ctx, kinds: Fg[], seed: number, tint: string) {
  if (!kinds.length || kinds[0] === 'none') return; const { c, g: t } = unitCanvas(W, H), r = rng(seed);
  for (const [x, y, s] of [[10, 106, 2.3], [232, 104, 2.5], [222, 86, 1.7], [128, 104, 1.5], [146, 109, 1.9], [4, 84, 1.5]] as const) plant(t, kinds[Math.floor(r() * kinds.length)], x, y, s, r);
  t.globalCompositeOperation = 'source-atop'; t.fillStyle = rgba(tint, 0.3); t.fillRect(0, 0, W, H); g.drawImage(c as never, 0, 0, W, H);
}
function scatter(g: Ctx, kinds: Fg[], seed: number, n = 20) { if (!kinds.length || kinds[0] === 'none') return; const r = rng(seed), L: [number, number][] = [];
  for (let i = 0; i < 90 && L.length < n; i++) { const x = r() * W, y = HOR + 2.5 + r() ** 1.7 * 44; if (Math.hypot((x - 176) / 50, (y - 66) / 12) < 1 || Math.hypot((x - 62) / 70, (y - 108) / 17) < 1) continue; L.push([x, y]); }
  L.sort((a, b) => a[1] - b[1]); for (const [x, y] of L) plant(g, kinds[Math.floor(r() * kinds.length)], x, y, 0.32 + (y - HOR) / 40, r); }

interface Theme { sky: string[]; sun?: [number, number, number, string?]; clouds?: [string, string] | null; ridges: [number, number, string, number][]; far: Tree[]; near: Tree[]; haze: string; ground: [string, string, string, string]; plat: [string, string, string]; fg: Fg[]; pools?: string; skip?: number; extra?: (g: Ctx) => void; mid?: (g: Ctx) => void }
const T: Record<string, Theme> = {
  ferns: { sky: ['#3f93d4', '#84c3ea', '#d8eef2'], sun: [196, 16, 4.2], clouds: ['#ffffff', '#b9d2e8'], ridges: [[48, 14, '#8fb4cc', 3], [55, 9, '#7ba898', 9]], far: ['araucaria', 'araucaria', 'treefern'], near: ['araucaria', 'treefern'], haze: '#b9d9e6', ground: ['#b3d283', '#6f9c4a', '#3f7a34', '#d9ec9c'], plat: ['#5a6a34', '#8fb058', '#c2dc86'], fg: ['fern', 'fern', 'cycad'] },
  marsh: { sky: ['#5f9ec4', '#9cc6d8', '#dfe9d8'], sun: [50, 18, 4, '#fff1c0'], clouds: ['#f6f6ee', '#b9c9c9'], ridges: [[52, 9, '#9fb8b4', 4]], far: ['araucaria', 'treefern'], near: ['treefern', 'araucaria'], haze: '#c3d6c8', ground: ['#a3b578', '#5f7446', '#3f5a38', '#c9d88f'], plat: ['#4a5630', '#7d9450', '#a9c07a'], fg: ['horsetail', 'fern', 'horsetail'], pools: '#5fa3b8' },
  coast: { sky: ['#3a8fd6', '#86c6ec', '#e6f3ee'], sun: [44, 14, 4.4], clouds: ['#ffffff', '#b9d2e8'], ridges: [], far: [], near: [], haze: '#cfe6ee', ground: ['#f2e4b6', '#cdb681', '#a8905e', '#fff6d6'], plat: ['#a08a5c', '#d9c690', '#f4e8be'], fg: ['shell', 'cycad', 'shell'],
    mid: g => { // open sea with stacks and a wooded headland
      rect(g, 0, 40, W, 24, lin(g, 0, 40, 0, 64, 0, '#2f7fbe', 0.6, '#4fa3cf', 1, '#8fd3d6')); const r = rng(8); for (let i = 0; i < 40; i++) { const y = 41 + r() ** 1.5 * 20, w = 3 + (y - 40) * 0.5; const x = r() * W; curve(g, 'rgba(255,255,255,0.5)', 0.3, x, y, x + w / 2, y - 0.5, x + w, y); }
      for (const [x, w, h] of [[150, 9, 15], [166, 5, 9], [208, 12, 20]]) { const p = new Path2D(); p.moveTo(x - w, 48); p.quadraticCurveTo(x - w * 0.7, 48 - h, x - w * 0.1, 48 - h); p.quadraticCurveTo(x + w * 0.8, 48 - h * 0.9, x + w, 48); p.closePath(); form(g, p, '#a8a08c', [x - w, 48 - h, w * 2, h], { lw: 0.25 }); ellipse(g, x, 48.4, w * 1.2, 0.9, 'rgba(255,255,255,0.6)'); }
      const hl = new Path2D(); hl.moveTo(-2, 60); hl.lineTo(-2, 30); hl.quadraticCurveTo(30, 24, 52, 34); hl.quadraticCurveTo(66, 42, 70, 60); hl.closePath(); form(g, hl, '#b3a383', [-2, 26, 72, 34], { lw: 0.3 });
      treeLine(g, ['araucaria'], 34, 0.42, '#cfe6ee', 0.2, 3, 9, 2, 54); rect(g, 0, 60, W, 5, lin(g, 0, 60, 0, 65, 0, 'rgba(255,255,255,0.85)', 1, 'rgba(255,255,255,0)')); } },
  cambria: { sky: ['#0b3f5e', '#176a83', '#3f9fa0'], clouds: null, ridges: [[52, 10, '#1f6f7c', 5], [57, 6, '#2c8088', 11]], far: [], near: [], haze: '#2c8088', ground: ['#9fbfa8', '#d6c694', '#a89a6a', '#f1e6c0'], plat: ['#8a7c58', '#cdbd8c', '#ecdfb4'], fg: ['sponge', 'sponge'],
    extra: g => { g.save(); g.globalAlpha = 0.16; for (let i = 0; i < 7; i++) { const x = 10 + i * 38; polygon(g, '#e6fff6', x, 0, x + 12, 0, x + 34 + i * 2, 120, x + 16 + i * 2, 120); } g.restore(); const r = rng(9); for (let i = 0; i < 30; i++) { const x = r() * W, y = r() * 100, s = 0.3 + r() * 0.6; g.strokeStyle = 'rgba(220,255,250,0.55)'; g.lineWidth = 0.18; g.beginPath(); g.arc(x, y, s, 0, TAU); g.stroke(); } },
    mid: g => { const r = rng(4); for (let i = 0; i < 9; i++) { const x = 8 + i * 28 + r() * 10, y = HOR + 1 + r() * 2; stone(g, x, y - 1.6, 4 + r() * 4, 2.2 + r() * 1.6, '#4f8a88', i + 3, false); } } },
  devonia: { sky: ['#4a9fd4', '#8fc9e6', '#e4f2ea'], sun: [200, 18, 4], clouds: ['#ffffff', '#b9d2e8'], ridges: [[53, 8, '#9fc0c8', 6]], far: ['archaeo'], near: ['archaeo'], haze: '#c5e0e6', ground: ['#dccf9f', '#b5a273', '#8f7f54', '#f4eac4'], plat: ['#857650', '#c4b384', '#e8dcb0'], fg: ['rhynia', 'rhynia'], skip: 0.25, pools: '#63b3c4' },
  coalmire: { sky: ['#5f8468', '#94b28a', '#d3dcb4'], sun: [70, 20, 4.4, '#f4f4c8'], clouds: null, ridges: [[54, 6, '#7f9a78', 2]], far: ['scaletree', 'scaletree', 'treefern'], near: ['scaletree', 'treefern'], haze: '#b4c8a0', ground: ['#7a7c48', '#454a2c', '#2c331f', '#9aa55c'], plat: ['#33301f', '#5f6c38', '#8a9a52'], fg: ['horsetail', 'fern'], pools: '#4f7f78' },
  redbed: { sky: ['#d58a58', '#ecba84', '#f9e8c4'], sun: [188, 22, 5, '#fff0c0'], clouds: null, ridges: [[48, 14, '#d39a74', 8], [55, 8, '#c27c56', 5]], far: ['araucaria'], near: ['araucaria'], haze: '#eac39a', ground: ['#d99668', '#a4603a', '#7a4226', '#f0b88c'], plat: ['#6f3c22', '#b9744c', '#e0a078'], fg: ['scrub', 'scrub'], skip: 0.6 },
  dunewater: { sky: ['#5fa9dc', '#a2cde8', '#f4ead0'], sun: [40, 16, 4.4], clouds: ['#ffffff', '#c9d9e6'], ridges: [[50, 9, '#ecd3a0', 12], [56, 6, '#e0bf86', 7]], far: ['araucaria'], near: ['araucaria'], haze: '#eedcb4', ground: ['#f0d8a4', '#c9a66c', '#a07c48', '#fff0c8'], plat: ['#9a7646', '#d9b87e', '#f4dcaa'], fg: ['horsetail', 'cycad'], skip: 0.55, pools: '#5fb0c4' },
  lancebank: { sky: ['#3f96d8', '#86c4ea', '#e2f2ea'], sun: [198, 16, 4.2], clouds: ['#ffffff', '#b9d2e8'], ridges: [[51, 10, '#a3c3c8', 13]], far: ['broadleaf', 'araucaria', 'palm'], near: ['broadleaf', 'palm', 'broadleaf'], haze: '#bfdde2', ground: ['#b5d680', '#7da252', '#4f8a3c', '#dcee9c'], plat: ['#5a6a34', '#8fb058', '#c2dc86'], fg: ['flower', 'fern', 'flower'] },
  oilshale: { sky: ['#3f8fc4', '#80bcd8', '#dcefdc'], sun: [48, 18, 4.2], clouds: ['#ffffff', '#b9d2d8'], ridges: [[53, 8, '#8fb4a8', 14]], far: ['palm', 'broadleaf'], near: ['palm', 'broadleaf', 'palm'], haze: '#b4d6cc', ground: ['#93b86a', '#587c3e', '#3a6030', '#c2dc8c'], plat: ['#3f4a28', '#74984e', '#a5c676'], fg: ['reed', 'fern'], pools: '#4f93a8' },
  mammoth: { sky: ['#7f9fc0', '#b6cbdc', '#f0f4f4'], sun: [190, 20, 4, '#ffffff'], clouds: ['#ffffff', '#c4d2de'], ridges: [], far: ['spruce'], near: ['spruce'], haze: '#dde8f0', ground: ['#f6f8f8', '#cdd8e0', '#a9b9c8', '#ffffff'], plat: ['#8f9aa6', '#dfe7ec', '#ffffff'], fg: ['tussock', 'tussock'], skip: 0.5,
    mid: g => { for (const [seed, y, amp, c] of [[3, 46, 22, '#b9c9da'], [7, 52, 14, '#cfdbe6']] as const) { const p = ridge(g, y, amp, c, seed, 22, 1); g.save(); g.clip(p); const r = rng(seed); for (let x = -5; x < W + 22; x += 22) { const py = y - r() * amp; polygon(g, '#ffffff', x - 7, py + 7, x, py - 0.5, x + 7, py + 7, x + 3, py + 5, x, py + 8, x - 3, py + 5); } rect(g, 0, 20, W, 44, lin(g, 0, 20, W, 44, 0, 'rgba(255,255,255,0.25)', 1, 'rgba(60,80,120,0.12)')); g.restore(); } } },
};
/** 0.10.0: six looks for every place, so the same fight never has the same view twice in a row. */
export const BG_VARIANTS = ['', '-dusk', '-night', '-canyon', '-storm', '-dawn'] as const;
const MESA: Record<string, [string, string, string]> = { mammoth: ['#7f93aa', '#aabccd', '#e4eef4'], cambria: ['#1a5560', '#2c8088', '#6fc0b4'], coalmire: ['#4a3a26', '#7a5a34', '#a8884e'], default: ['#8a3422', '#bd5530', '#e89a5e'] };
function scene(key: string, vi = 0): Canvas {
  const t = T[key], { c, g } = unitCanvas(W, H), v = BG_VARIANTS[vi], sea = key === 'cambria', so = vi * 101, flip = vi % 2 === 1;
  const skyC = sea ? t.sky : v === '-dusk' ? ['#34285e', '#b9587c', '#f7a85e', '#fde2a0'] : v === '-night' ? ['#070d26', '#142450', '#33527c'] : v === '-storm' ? ['#3c4452', '#6a7482', '#a9b0b4'] : v === '-dawn' ? ['#5f7fb4', '#e8a6b4', '#fde6c4'] : t.sky;
  sky(g, skyC);
  if (v === '-night' && !sea) { const r = rng(5 + so); for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * 50; ellipse(g, x, y, 0.2 + r() * 0.3, 0.2 + r() * 0.3, `rgba(255,250,230,${0.3 + r() * 0.6})`); } ellipse(g, flip ? 44 : 196, 18, 20, 20, rad(g, flip ? 44 : 196, 18, 20, 0, 'rgba(220,232,255,0.4)', 1, 'rgba(220,232,255,0)')); ellipse(g, flip ? 44 : 196, 18, 5.4, 5.4, '#f4f6ff'); ellipse(g, (flip ? 44 : 196) + 1.8, 16.6, 4.6, 4.6, skyC[1]); }
  else if (t.sun && v !== '-storm') { const sx = flip ? W - t.sun[0] : t.sun[0]; sun(g, sx, v === '-dusk' || v === '-dawn' ? 44 : t.sun[1], v === '-dusk' ? 6.4 : t.sun[2], v === '-dusk' ? '#ffd27a' : v === '-dawn' ? '#fff0d0' : t.sun[3]); }
  const cl: [string, string] | null | undefined = v === '-dusk' ? ['#f9b98a', '#8a5f80'] : v === '-night' ? ['#40587c', '#22324e'] : v === '-storm' ? ['#8a929c', '#4c5460'] : v === '-dawn' ? ['#fff0e6', '#d9a4b4'] : t.clouds;
  if ((cl && !sea && t.clouds !== null) || (v === '-storm' && !sea)) { const r = rng(40 + so); for (let i = 0; i < (v === '-storm' ? 9 : 4); i++) cloud(g, 16 + r() * 210, 8 + r() * 24, (v === '-storm' ? 1.1 : 0.6) + r() * 0.6, (cl ?? ['#8a929c', '#4c5460'])[0], (cl ?? ['#8a929c', '#4c5460'])[1]); }
  t.extra?.(g);
  for (const [y, amp, col, seed] of t.ridges) ridge(g, y, amp, lin(g, 0, y - amp, 0, HOR + 4, 0, lt(col, 0.18), 1, col), seed + so);
  if (v === '-canyon') mesas(g, MESA[key] ?? MESA.default, 31 + key.length);
  t.mid?.(g);
  treeLine(g, t.far, HOR - 0.5, 0.26, t.haze, 0.62, 77 + so, 5, -10, W + 10, t.skip ?? 0); treeLine(g, t.far, HOR + 0.8, 0.36, t.haze, 0.45, 21 + so, 7.5, -10, W + 10, t.skip ?? 0);
  ground(g, t.ground[0], t.ground[1], t.ground[2], t.ground[3], key.length * 7 + 3 + so);
  if (t.pools || v === '-canyon' || v === '-dawn') for (const [x, y, rx] of (vi % 3 === 0 ? [[112, 78, 17], [18, 70, 13], [226, 74, 11]] : vi % 3 === 1 ? [[126, 82, 20], [232, 70, 10]] : [[14, 76, 15], [120, 72, 12], [216, 82, 15]])) pool(g, x, y, rx, rx * 0.2, t.pools);
  if (v === '-canyon' || v === '-dusk') ribs(g, v === '-canyon' ? 128 : 26, v === '-canyon' ? 94 : 74, v === '-canyon' ? 0.62 : 0.4);
  treeLine(g, t.near, HOR + 4, 0.62, t.haze, 0.28, 33 + so, 26, -4, W + 10, 0.25 + (t.skip ?? 0) * 0.6, [118, 226]); treeLine(g, t.near, HOR + 9, 0.95, t.haze, 0.12, 51 + so, 60, flip ? 6 : 2, 110, 0.3 + (t.skip ?? 0) * 0.6);
  scatter(g, t.fg, key.length * 13 + 1 + so);
  // light of the hour over the land, before the platforms so the fighters stay clear
  if (!sea) { if (v === '-dusk') rect(g, 0, HOR - 16, W, H, lin(g, 0, HOR - 16, 0, H, 0, 'rgba(255,150,70,0.3)', 1, 'rgba(120,50,90,0.3)')); if (v === '-night') rect(g, 0, HOR - 20, W, H, 'rgba(14,26,80,0.5)'); if (v === '-storm') rect(g, 0, HOR - 20, W, H, 'rgba(40,50,70,0.32)'); if (v === '-dawn') rect(g, 0, HOR - 14, W, 34, lin(g, 0, HOR - 14, 0, HOR + 20, 0, 'rgba(255,240,236,0)', 0.5, 'rgba(255,240,236,0.6)', 1, 'rgba(255,240,236,0)')); }
  else if (vi) rect(g, 0, 0, W, H, ['', 'rgba(255,170,90,0.16)', 'rgba(6,10,50,0.42)', 'rgba(40,200,170,0.12)', 'rgba(10,30,40,0.3)', 'rgba(170,255,200,0.14)'][vi]);
  platforms(g, t.plat[0], t.plat[1], t.plat[2], (x, y, s, r) => plant(g, t.fg[0], x, y, 0.8 * s, r), 5 + vi);
  foreground(g, t.fg, key.length * 5 + 2 + so, '#10201c');
  if (v === '-storm' && !sea) { const r = rng(77); for (let i = 0; i < 150; i++) { const x = r() * (W + 30), y = r() * H, l = 5 + r() * 6; line(g, 'rgba(220,235,255,0.3)', 0.22, x, y, x - l * 0.35, y + l); } }
  if (v === '-night' && !sea) { const r = rng(91); for (let i = 0; i < 16; i++) { const x = r() * W, y = HOR + 6 + r() * 90; ellipse(g, x, y, 1.6, 1.6, rad(g, x, y, 1.6, 0, 'rgba(220,255,150,0.8)', 1, 'rgba(220,255,150,0)')); } }
  rect(g, 0, 0, W, H, rad(g, W / 2, 70, 170, 0.55, 'rgba(0,0,0,0)', 1, 'rgba(10,10,30,0.22)')); // soft vignette
  return c;
}
/** Inside a Strata Trial hall: banded stone wall, columns, banners, torchlight, an arena floor. */
/** Six halls: [wall dark, wall mid, wall light, band 1, band 2, banner, floor far, floor near, window glow 1, window glow 2]. */
const HALLS: string[][] = [
  ['#5a2a1c', '#a8532f', '#d98c56', '#f0c088', '#7a2a1e', '#1f8f86', '#b9744c', '#e8b488', '#bff2e6', '#2bbcb4'], // red sandstone with a turquoise window
  ['#3a342c', '#6f6656', '#8f8572', '#b07a52', '#8f6a4a', '#b9362a', '#8a7f6c', '#cdc3ad', '#f6d48a', '#e9a85a'],
  ['#1c2a3a', '#3f5870', '#6f8aa0', '#9fd0d8', '#2c4660', '#e9b548', '#5f7486', '#aebfcc', '#cfe8ff', '#6fa0d8'],
  ['#2a3a22', '#5a7044', '#8fa66a', '#d8c684', '#3f5a30', '#c8741a', '#6f7a54', '#c2c8a0', '#fff2b0', '#9fd070'],
  ['#3a2440', '#6f4a78', '#9a7aa6', '#e9b548', '#4a2c58', '#2bbcb4', '#7a6a84', '#c9bdd0', '#ffd8f0', '#c070c8'],
  ['#4a3a1c', '#9a7a3c', '#d8b870', '#fff0c0', '#7a5a24', '#8a3422', '#a8905e', '#f0deb0', '#ffffff', '#ffd27a'],
];
function trialScene(vi = 0): Canvas {
  const { c, g } = unitCanvas(W, H), r = rng(6 + vi), HP = HALLS[vi % HALLS.length];
  rect(g, 0, 0, W, 62, lin(g, 0, 0, 0, 62, 0, HP[0], 0.5, HP[1], 1, HP[2]));
  for (let y = 4; y < 60; y += 7) { rect(g, 0, y, W, 0.4, 'rgba(30,24,18,0.45)'); rect(g, 0, y + 0.4, W, 0.3, 'rgba(255,240,210,0.12)'); for (let x = (y % 14 ? 9 : 0) + r() * 2; x < W; x += 18) rect(g, x, y, 0.4, 7, 'rgba(30,24,18,0.35)'); }
  for (const [y, col] of [[20, HP[3]], [41, HP[4]], [12, HP[4]], [33, HP[3]], [52, HP[4]]] as const) rect(g, 0, y, W, y === 20 || y === 41 ? 2.6 : 1.2, rgba(col, 0.5)); // strata bands
  for (const x of [120]) { const p = new Path2D(); p.moveTo(x - 22, 62); p.lineTo(x - 22, 30); p.quadraticCurveTo(x, 8, x + 22, 30); p.lineTo(x + 22, 62); p.closePath(); g.fillStyle = lin(g, 0, 12, 0, 62, 0, HP[8], 0.5, HP[9], 1, dk(HP[9], 0.5)); g.fill(p); g.strokeStyle = '#2e261e'; g.lineWidth = 1.2; g.stroke(p); line(g, '#2e261e', 0.8, x, 16, x, 62); line(g, '#2e261e', 0.8, x - 22, 40, x + 22, 40); ellipse(g, x, 44, 60, 40, rad(g, x, 40, 60, 0, 'rgba(255,220,150,0.3)', 1, 'rgba(255,220,150,0)')); }
  for (const x of [22, 70, 170, 218]) { rect(g, x - 5, 0, 10, 62, lin(g, x - 5, 0, x + 5, 0, 0, '#d9d0bc', 0.4, '#b9b09c', 1, '#5f584a')); for (const k of [-2.4, 0, 2.4]) rect(g, x + k, 0, 0.4, 62, 'rgba(60,54,44,0.3)'); rrect(g, x - 7, 57, 14, 5.5, 1, lin(g, 0, 57, 0, 62.5, 0, '#d9d0bc', 1, '#7d7564'), '#3a342c', 0.3); }
  for (const x of [46, 194]) { line(g, '#4a3420', 0.9, x - 8, 9, x + 8, 9); const p = new Path2D(); p.moveTo(x - 7, 9.4); p.lineTo(x + 7, 9.4); p.lineTo(x + 7, 44); p.lineTo(x, 39); p.lineTo(x - 7, 44); p.closePath(); form(g, p, HP[5], [x - 7, 9.4, 14, 35], { lw: 0.3 }); g.save(); g.clip(p); rect(g, x - 7, 9.4, 14, 2.4, '#e9b548'); g.restore(); polygon(g, '#f6c66a', x, 17, x + 4, 23, x, 29, x - 4, 23); polygon(g, '#a8641a', x, 19.6, x + 2.2, 23, x, 26.4, x - 2.2, 23); }
  for (const x of [96, 144]) { ellipse(g, x, 36, 16, 16, rad(g, x, 36, 16, 0, 'rgba(255,190,90,0.55)', 1, 'rgba(255,190,90,0)')); rrect(g, x - 0.8, 40, 1.6, 12, 0.4, '#4a443c'); polygon(g, '#6f685c', x - 3, 38, x + 3, 38, x + 1.8, 41, x - 1.8, 41); const f = new Path2D(); f.moveTo(x, 30); f.bezierCurveTo(x + 3, 33, x + 3, 36, x + 2, 38); f.lineTo(x - 2, 38); f.bezierCurveTo(x - 3.4, 36, x - 1, 34.6, x, 30); g.fillStyle = lin(g, 0, 30, 0, 38, 0, '#ffd24a', 0.6, '#f58a1e', 1, '#c7421a'); g.fill(f); }
  // floor: stone slabs in perspective
  rect(g, 0, 60, W, 100, lin(g, 0, 60, 0, H, 0, HP[6], 0.4, mix(HP[6], HP[7], 0.6), 1, HP[7]));
  { const rr = rng(40 + vi); for (let i = 0; i < 26; i++) { let x = rr() * W, y = 64 + rr() ** 1.4 * 92; g.strokeStyle = rgba(dk(HP[6], 0.5), 0.4); g.lineWidth = 0.3; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { x += (rr() - 0.5) * 12; y += rr() * 3; g.lineTo(x, y); } g.stroke(); } for (const x of [8, 232]) pool(g, x, 150, 26, 6); }
  for (let i = 0; i < 9; i++) { const y = 60 + (i / 8) ** 1.7 * 100; rect(g, 0, y, W, 0.3 + i * 0.06, 'rgba(60,52,40,0.4)'); rect(g, 0, y + 0.4 + i * 0.06, W, 0.25, 'rgba(255,250,235,0.25)'); }
  for (let i = -8; i <= 8; i++) line(g, 'rgba(60,52,40,0.3)', 0.35, 120 + i * 13, 60, 120 + i * 58, H);
  rect(g, 0, 60, W, 9, lin(g, 0, 60, 0, 69, 0, 'rgba(30,24,18,0.5)', 1, 'rgba(30,24,18,0)'));
  platforms(g, dk(HP[6], 0.35), HP[7], lt(HP[7], 0.4), undefined, 5 + vi);
  for (const [x, y, rx, ry] of [[176, 64.5, 45, 9], [62, 107.5, 63, 12.5]]) { g.strokeStyle = 'rgba(217,142,43,0.8)'; g.lineWidth = 0.9; g.beginPath(); g.ellipse(x, y, rx * 0.82, ry * 0.86 * 0.8, 0, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(120,70,20,0.45)'; g.lineWidth = 0.3; g.beginPath(); g.ellipse(x, y, rx * 0.74, ry * 0.86 * 0.7, 0, 0, TAU); g.stroke(); }
  rect(g, 0, 0, W, H, rad(g, W / 2, 74, 170, 0.5, 'rgba(0,0,0,0)', 1, 'rgba(10,6,20,0.4)'));
  return c;
}
export const BATTLE_BASES = [...Object.keys(T), 'trial'];
export const BATTLE_KEYS = BATTLE_BASES.flatMap(k => BG_VARIANTS.map(v => k + v));
/** 960x640 battle backdrop for a key: 'ferns', 'marsh', 'coast', 'trial' or an island id, plus an optional look ('-dusk', '-night' ...). */
export function battleBackdrop(key: string): Canvas { const m = /^(.*?)(-dusk|-night|-canyon|-storm|-dawn)?$/.exec(key)!, vi = Math.max(0, BG_VARIANTS.indexOf((m[2] ?? '') as never)); return m[1] === 'trial' ? trialScene(vi) : scene(m[1], vi); }

// ---------------- title ----------------
/** A body made of overlapping discs along a curve: gives smooth necks and tails for silhouettes. */
function tubeSil(g: Ctx, pts: [number, number, number][]) { for (let i = 0; i < pts.length - 1; i++) { const [x0, y0, r0] = pts[i], [x1, y1, r1] = pts[i + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 3); for (let k = 0; k <= n; k++) { const t = k / n; g.beginPath(); g.arc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r0 + (r1 - r0) * t, 0, TAU); g.fill(); } } }
function sauropodSil(g: Ctx, x: number, y: number, s: number, col: string, flip = false) {
  g.save(); g.translate(x, y); g.scale(flip ? -s : s, s); g.fillStyle = col;
  g.beginPath(); g.ellipse(0, -11, 11, 6, -0.08, 0, TAU); g.fill();
  tubeSil(g, [[8, -13, 3.6], [13, -19, 2.6], [17, -27, 1.9], [20, -34, 1.5], [22.5, -37, 1.5]]); g.beginPath(); g.ellipse(24.4, -37.2, 2.6, 1.5, 0.15, 0, TAU); g.fill();
  tubeSil(g, [[-8, -11, 4], [-16, -9, 2.6], [-24, -6, 1.5], [-32, -2.6, 0.6]]);
  for (const lx of [-6.4, -2.4, 4.6, 8]) { g.beginPath(); g.moveTo(lx - 1.7, -9); g.lineTo(lx - 1.5, 0); g.lineTo(lx + 1.9, 0); g.lineTo(lx + 1.7, -9); g.fill(); }
  g.restore();
}
function theropodSil(g: Ctx, x: number, y: number, s: number, col: string, flip = false) {
  g.save(); g.translate(x, y); g.scale(flip ? -s : s, s); g.fillStyle = col;
  g.beginPath(); g.ellipse(0, -15, 8.4, 4.8, -0.12, 0, TAU); g.fill();
  tubeSil(g, [[-6, -15, 3.6], [-14, -15.6, 2.3], [-22, -15, 1.2], [-30, -13.4, 0.4]]); tubeSil(g, [[6, -16.4, 3.4], [10, -20, 2.8], [12.4, -22.6, 2.6]]);
  g.beginPath(); g.moveTo(10, -25.6); g.quadraticCurveTo(14, -27.4, 20.6, -24.4); g.lineTo(21.4, -22.6); g.lineTo(15, -21.8); g.lineTo(20.4, -20.4); g.lineTo(19.6, -19.2); g.quadraticCurveTo(13, -18.4, 10.4, -20.4); g.closePath(); g.fill();
  polygon(g, col, 11.6, -26.4, 12.6, -28, 13.6, -26.2); polygon(g, col, 14, -26.4, 15.2, -27.6, 16, -25.8);
  for (const [hx, k] of [[-1.6, 1], [2.6, -1]]) { tubeSil(g, [[hx, -13, 3.2], [hx + 1.6 * k, -7.4, 2], [hx - 1.4 * k, -3, 1.1], [hx - 0.6 * k, -0.4, 0.9]]); g.beginPath(); g.ellipse(hx + 1 - 0.6 * k, -0.5, 2.4, 0.8, 0, 0, TAU); g.fill(); }
  tubeSil(g, [[7, -14, 1], [9.6, -12, 0.7], [11, -12.6, 0.5]]);
  g.restore();
}
function pterosaurSil(g: Ctx, x: number, y: number, s: number, col: string) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col; const p = new Path2D(); p.moveTo(0, 0); p.quadraticCurveTo(-7, -7, -16, -4); p.quadraticCurveTo(-9, -3, -4, 2.4); p.lineTo(-9, 4.6); p.lineTo(0, 2.6); p.lineTo(4, 3); p.quadraticCurveTo(10, -3, 18, -5.4); p.quadraticCurveTo(8, -7.6, 2, 0); p.closePath(); g.fill(p); polygon(g, col, 1, 0.4, 7.6, 1.6, 2, 2.4); g.restore(); }
/** 1040x640 title background: dusk over the Strata Isles. Wider than the screen so it can drift slowly. */
export function titleBg(): Canvas {
  const TW = 260, { c, g } = unitCanvas(TW, H), r = rng(12);
  rect(g, 0, 0, TW, H, lin(g, 0, 0, 0, 112, 0, '#12283e', 0.3, '#24506a', 0.55, '#8a6a72', 0.78, '#e88f4c', 1, '#fbd27c'));
  for (let i = 0; i < 70; i++) { const x = r() * TW, y = r() * 50; ellipse(g, x, y, 0.22 + r() * 0.25, 0.22 + r() * 0.25, `rgba(255,250,230,${0.25 + r() * 0.6 * (1 - y / 50)})`); }
  ellipse(g, 70, 100, 70, 46, rad(g, 70, 100, 70, 0, 'rgba(255,236,170,0.85)', 0.4, 'rgba(255,190,110,0.35)', 1, 'rgba(255,190,110,0)')); ellipse(g, 70, 100, 15, 15, rad(g, 70, 100, 15, 0, '#fffbe6', 0.8, '#ffe9a8', 1, 'rgba(255,233,168,0.9)'));
  for (const [x, y, s] of [[40, 62, 1.6], [130, 50, 1.2], [214, 70, 1.5], [96, 78, 0.9]]) cloud(g, x, y, s, '#f6b382', '#8a5f70');
  // far ranges and a quiet volcano
  const v = new Path2D(); v.moveTo(128, 112); v.quadraticCurveTo(168, 92, 186, 58); v.lineTo(200, 58); v.quadraticCurveTo(216, 90, 262, 108); v.lineTo(262, 112); v.closePath(); g.fillStyle = lin(g, 0, 58, 0, 112, 0, '#5a4660', 1, '#8a6474'); g.fill(v);
  g.save(); g.clip(v); polygon(g, 'rgba(255,170,90,0.35)', 186, 58, 200, 58, 196, 76, 180, 92); g.restore(); ellipse(g, 193, 57, 8, 3, rad(g, 193, 57, 8, 0, 'rgba(255,150,70,0.9)', 1, 'rgba(255,150,70,0)'));
  for (const [x, y, s] of [[196, 48, 1], [204, 38, 1.3], [216, 27, 1.7], [232, 17, 2.1]]) ellipse(g, x, y, 7 * s, 4.6 * s, rad(g, x - 2 * s, y - 1.5 * s, 8 * s, 0, 'rgba(150,120,140,0.75)', 1, 'rgba(90,70,96,0)'));
  ridge(g, 104, 12, lin(g, 0, 90, 0, 116, 0, '#9a6f78', 1, '#b9806e'), 5, 20, 0, 118, TW); rect(g, 0, 106, TW, 12, lin(g, 0, 106, 0, 118, 0, '#f2b07a', 0.4, '#e89a62', 1, '#b56f5a')); // lake catching the light
  for (let i = 0; i < 26; i++) { const x = 30 + r() * 90, y = 107 + r() * 9; line(g, 'rgba(255,240,190,0.55)', 0.35, x, y, x + 3 + r() * 7, y); }
  // middle distance: a sauropod herd on the shore
  g.save(); { const { c: m, g: t } = unitCanvas(TW, H); t.fillStyle = '#4a3550'; const p = new Path2D(); p.moveTo(0, 122); p.quadraticCurveTo(50, 110, 110, 118); p.quadraticCurveTo(170, 126, 262, 114); p.lineTo(262, 160); p.lineTo(0, 160); p.closePath(); t.fill(p);
    sauropodSil(t, 100, 119, 0.62, '#4a3550'); sauropodSil(t, 130, 121, 0.82, '#4a3550'); sauropodSil(t, 58, 118, 0.42, '#4a3550', true); for (const [x, s] of [[20, 0.36], [34, 0.3], [226, 0.34], [240, 0.42]] as const) { t.save(); t.translate(x, 117 - 46 * s); t.scale(s, s); STAMP_ART.araucaria(t); t.restore(); }
    t.globalCompositeOperation = 'source-atop'; t.fillStyle = '#4a3550'; t.fillRect(0, 0, TW, H); t.fillStyle = lin(t, 0, 100, 0, 130, 0, 'rgba(240,150,100,0.35)', 1, 'rgba(240,150,100,0)'); t.fillRect(0, 0, TW, H); g.drawImage(m as never, 0, 0, TW, H); } g.restore();
  for (const [x, y, s] of [[34, 44, 0.9], [64, 30, 1.25], [108, 52, 0.7], [150, 36, 0.55]]) pterosaurSil(g, x, y, s, '#2c2238');
  // foreground ridge with a hunter watching, framed by ferns, cycads and a conifer
  { const { c: f, g: t } = unitCanvas(TW, H); const p = new Path2D(); p.moveTo(0, 138); p.quadraticCurveTo(40, 128, 90, 140); p.quadraticCurveTo(140, 150, 172, 130); p.quadraticCurveTo(210, 118, 262, 124); p.lineTo(262, 160); p.lineTo(0, 160); p.closePath(); t.fillStyle = '#17121e'; t.fill(p);
    theropodSil(t, 210, 124, 1.25, '#17121e', true);
    for (const [x, y, s] of [[-12, 86, 1.9], [226, 70, 1.6]] as const) { t.save(); t.translate(x, y); t.scale(s, s); STAMP_ART.araucaria(t); t.restore(); } t.save(); t.translate(150, 96); t.scale(1.5, 1.5); STAMP_ART.treefern(t); t.restore();
    const rr2 = rng(3); for (const [x, y, s] of [[20, 148, 2.2], [52, 150, 1.6], [96, 156, 2], [128, 158, 1.5], [176, 150, 1.7], [250, 150, 2.2]] as const) plant(t, x % 3 ? 'fern' : 'cycad', x, y, s, rr2);
    t.globalCompositeOperation = 'source-atop'; t.fillStyle = '#17121e'; t.fillRect(0, 0, TW, H); t.fillStyle = lin(t, 0, 100, 0, 160, 0, 'rgba(120,70,90,0.35)', 1, 'rgba(120,70,90,0)'); t.fillRect(0, 0, TW, H); g.drawImage(f as never, 0, 0, TW, H); }
  rect(g, 0, 0, TW, H, rad(g, TW / 2, 80, 190, 0.55, 'rgba(0,0,0,0)', 1, 'rgba(6,4,16,0.45)'));
  return c;
}
/** 48px Amber Capsule: polished amber with a seam and a tiny fern frond caught inside. */
export function capsule(): Canvas {
  // 0.5.0: the thrown catching net (the player asked for nets instead of capsules). A round hoop with a woven mesh.
  const { c, g } = unitCanvas(12, 12);
  ellipse(g, 6, 6, 5.7, 5.7, '#3a2a14'); ellipse(g, 6, 6, 5, 5, 'rgba(240,232,208,0.35)');
  g.save(); g.beginPath(); g.arc(6, 6, 5, 0, TAU); g.clip();
  for (let i = -6; i <= 6; i++) { rect(g, 6 + i * 1.5 - 0.14, 0, 0.28, 12, '#f2ead0'); rect(g, 0, 6 + i * 1.5 - 0.14, 12, 0.28, '#f2ead0'); }
  g.restore();
  g.lineWidth = 0.9; g.strokeStyle = '#b8823a'; g.beginPath(); g.arc(6, 6, 5.2, 0, TAU); g.stroke(); g.lineWidth = 0.3; g.strokeStyle = '#f0d090'; g.beginPath(); g.arc(6, 6, 5.5, 3.4, 5); g.stroke();
  return c;
}
void S; void canvas; void pool_old;
