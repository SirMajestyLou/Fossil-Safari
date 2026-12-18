// Title screen, battle backdrops, capsule and small icons.
import { mk, rr, shp, rng, vgrad, sprite, flipH, crisp, F, type Ctx } from './lib';
import { ART } from './creatures';

export function titleBg() {
  const c = mk(240, 160), g = c.getContext('2d'), { E, P } = shp(g);
  vgrad(g, 0, 0, 240, 106, ['#1a3446', '#2a5464', '#5e6a70', '#b07250', '#e8964e', '#f6c46a']);
  g.fillStyle = '#ffe2a0'; E(62, 96, 18, 18); g.fillStyle = '#fff4cc'; E(62, 96, 12, 12);
  g.fillStyle = '#8a6066'; P(0, 106, 30, 84, 58, 98, 90, 80, 120, 100, 150, 88, 180, 106);
  g.fillStyle = '#4e3a48'; P(118, 106, 168, 60, 176, 57, 184, 59, 238, 106); g.fillStyle = '#62485a'; P(168, 60, 176, 57, 170, 80, 150, 92);
  g.fillStyle = '#ff7a3a'; P(170, 60, 176, 57, 182, 60, 176, 66); rr(g, 174, 58, 4, 2, '#ffc05a');
  ([[182, 47, 10, 7], [191, 37, 12, 8], [205, 27, 14, 9], [223, 20, 16, 9]] as const).forEach(([a, b, rx, ry]) => { g.fillStyle = '#55424e'; E(a, b, rx, ry); g.fillStyle = '#6e5664'; E(a - 2, b - 2, rx * .6, ry * .5); });
  g.fillStyle = '#3a2c3c'; P(0, 106, 0, 98, 40, 95, 80, 101, 130, 97, 170, 106); rr(g, 0, 106, 240, 54, '#3a2c3c');
  g.fillStyle = '#2a2130'; for (let i = 0; i < 9; i++) { const x = i * 17, h = 12 + (i * 5) % 7; P(x, 124, x + 5, 124 - h, x + 10, 124); } P(0, 160, 0, 120, 30, 117, 70, 124, 110, 118, 150, 130, 150, 160);
  g.fillStyle = '#15111a'; P(146, 160, 150, 124, 160, 112, 240, 110, 240, 160);
  const sil = sprite(84, 54, x => { x.scale(.75, .75); ART.allosaurus.draw(x, 2); }, { mono: '#15111a' });
  g.drawImage(flipH(sil), 154, 59);
  // pterosaur silhouettes (long-tailed, Jurassic)
  g.fillStyle = '#15111a';
  ([[30, 46, 1], [66, 32, 1.5], [100, 54, .8]] as const).forEach(([a, b, s]) => { P(a, b, a - 14 * s, b - 5 * s, a - 16 * s, b - 3 * s, a - 3 * s, b + 1 * s, a + 3 * s, b + 1 * s, a + 16 * s, b - 3 * s, a + 14 * s, b - 5 * s); P(a - 2 * s, b - 1 * s, a + 6 * s, b - 1 * s, a + 4 * s, b + 1 * s); rr(g, a - 9 * s, b, 7 * s, 1, '#15111a'); });
  // ferns in the foreground
  g.strokeStyle = '#15111a'; g.lineWidth = 1;
  for (let i = 0; i < 7; i++) { const x = 2 + i * 13; for (const [dx, dy] of [[-7, -10], [-3, -16], [3, -16], [7, -10], [0, -18]]) { g.beginPath(); g.moveTo(x, 160); g.quadraticCurveTo(x + dx * .3, 150 + dy, x + dx, 148 + dy * .5 - (i % 3) * 3); g.stroke(); } }
  return crisp(c);
}

function fernClump(g: Ctx, x: number, y: number, s: number, dark: string, light: string) {
  g.strokeStyle = dark; g.lineWidth = 1;
  for (const [dx, dy] of [[-8, -6], [-5, -11], [0, -13], [5, -11], [8, -6]]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + dx * .3 * s, y + dy * s, x + dx * s, y + dy * .55 * s); g.stroke(); }
  g.fillStyle = light; g.fillRect(x - 1, y - 12 * s, 1, 1);
}
/** 240x112 Late Jurassic floodplain: conifers and ferns on the horizon, a fern-and-moss meadow (no grass in the Jurassic). */
export function battleBg(kind: 'ferns' | 'marsh') {
  const c = mk(240, 112), g = c.getContext('2d'), { E, P } = shp(g);
  vgrad(g, 0, 0, 240, 56, ['#6cb8e0', '#98d0ec', '#c8e8f0', '#e6f4ec']);
  ([[42, 14, 1], [180, 10, .8], [118, 22, .6]] as const).forEach(([a, b, s]) => { g.fillStyle = '#c4dcea'; E(a + 2, b + 3, 18 * s, 4 * s); g.fillStyle = '#ffffff'; E(a, b, 14 * s, 4.5 * s); E(a + 10 * s, b - 2, 9 * s, 4 * s); });
  g.fillStyle = '#a9c2cc'; P(0, 52, 22, 36, 40, 44, 62, 30, 90, 46, 120, 34, 150, 48, 176, 32, 204, 42, 240, 30, 240, 58, 0, 58);
  for (let i = 0; i < 30; i++) { const x = i * 8.5 - 4 + (i % 3), h = 10 + ((i * 7) % 3) * 3, b = 58; g.fillStyle = '#3e6a52'; P(x, b, x + 4, b - h, x + 8, b); g.fillStyle = '#5c8a6a'; P(x + 1, b - 2, x + 4, b - h + 1, x + 4, b - 2); }
  const marsh = kind === 'marsh';
  vgrad(g, 0, 58, 240, 54, marsh ? ['#8a9a62', '#7a8c56', '#6a7e4c', '#5e7244'] : ['#b4cc78', '#a2be68', '#90ae5a', '#84a252']);
  const r = rng(3); for (let i = 0; i < 70; i++) { const x = r() * 240 | 0, y = 60 + r() * 50 | 0; rr(g, x, y, 2 + (r() * 3 | 0), 1, r() < .5 ? (marsh ? '#4a7a8a' : '#7a9a4a') : (marsh ? '#a8b880' : '#c4da8a')); }
  // foe platform (right, upper) and player platform (left, lower)
  g.fillStyle = '#6a5a3a'; E(176, 66, 44, 9.5); g.fillStyle = marsh ? '#6a8a5a' : '#8a9c50'; E(176, 63.5, 43, 7.5); g.fillStyle = marsh ? '#7a9a6a' : '#a2ba64'; E(176, 62.5, 40, 6.5);
  g.fillStyle = '#6a5a3a'; E(62, 110, 62, 12); g.fillStyle = marsh ? '#6a8a5a' : '#8a9c50'; E(62, 107, 61, 10); g.fillStyle = marsh ? '#7a9a6a' : '#a2ba64'; E(62, 106, 58, 8.5);
  for (let i = 0; i < 6; i++) fernClump(g, 8 + i * 44 + (i % 2) * 9, 60 + (i % 3), 1, '#3a6a32', '#9ad070');
  if (marsh) for (let i = 0; i < 12; i++) { const x = 4 + i * 21; rr(g, x, 46, 1, 12, '#4f8a3a'); rr(g, x, 46, 1, 1, '#c8a450'); rr(g, x + 3, 49, 1, 9, '#447a34'); }
  return crisp(c);
}
export function capsule() { // 12x12 amber capsule with a seam
  return sprite(12, 12, x => { const { E } = shp(x); F(x, '#c8741a'); E(6, 6, 5.2, 5.2); F(x, '#f2a541'); E(5.4, 5.4, 4.2, 4.2); F(x, '#ffd27a'); E(4.5, 4.2, 1.8, 1.4); F(x, '#6a3a10'); x.fillRect(1, 6, 10, 1); F(x, '#fff2c0'); x.fillRect(5, 5, 2, 2); }, { dither: 0 });
}

/** 240x112 battle backdrop for each era island. Plants on the horizon match the era. */
type BgTheme = { sky: string[]; hills: string; hor: 'sea' | 'archaeo' | 'scale' | 'conifer' | 'palms' | 'broad' | 'spruce'; horC: [string, string]; ground: string[]; specks: [string, string]; plat: [string, string, string]; fg: 'sponge' | 'rhynia' | 'fern' | 'scrub' | 'horsetail' | 'flower' | 'reed' | 'tussock'; fgC: [string, string]; under?: boolean };
export const ISLE_BG: Record<string, BgTheme> = {
  cambria: { sky: ['#0e4a5e', '#1a6a7a', '#2e8a8e', '#4aa6a0'], hills: '#2a7478', hor: 'sea', horC: ['#1e5a62', '#3a8a88'], ground: ['#d8c898', '#ccbc88', '#c0b07c', '#b4a470'], specks: ['#a89868', '#ece0b4'], plat: ['#8a7a58', '#c8b888', '#dccca0'], fg: 'sponge', fgC: ['#c89048', '#e8b868'], under: true },
  devonia: { sky: ['#5ab0d8', '#88c8e4', '#bce0ec', '#e0f0ea'], hills: '#8ab0b8', hor: 'archaeo', horC: ['#2e5a3e', '#4a7a52'], ground: ['#d4c494', '#c8b884', '#bcac78', '#b0a06c'], specks: ['#9a8a5a', '#e8dcb0'], plat: ['#7a6a48', '#a8a070', '#c0b888'], fg: 'rhynia', fgC: ['#3a6a2a', '#9ac060'] },
  coalmire: { sky: ['#7a9a7a', '#98b48c', '#bccca0', '#d8dcb4'], hills: '#6a8468', hor: 'scale', horC: ['#2a4a2a', '#4a6a3a'], ground: ['#5a5a34', '#4e5030', '#44462a', '#3a3e26'], specks: ['#2a3a2a', '#7a8a4a'], plat: ['#3a3220', '#5a6a34', '#6a7a40'], fg: 'horsetail', fgC: ['#3a6a2a', '#8ab050'] },
  redbed: { sky: ['#e0a070', '#ecc08a', '#f4dcaa', '#f8ecc8'], hills: '#c08060', hor: 'conifer', horC: ['#5a4a30', '#7a6a40'], ground: ['#c47a4a', '#b46e40', '#a46238', '#985832'], specks: ['#8a4a28', '#e0a070'], plat: ['#6a3a20', '#a86a40', '#c48050'], fg: 'scrub', fgC: ['#6a6a30', '#a8a050'] },
  dunewater: { sky: ['#78b8e0', '#a0cce8', '#cce0e8', '#f0e8d0'], hills: '#e0b880', hor: 'conifer', horC: ['#4a5a30', '#6a7a40'], ground: ['#e8c890', '#dcbc80', '#d0b074', '#c4a468'], specks: ['#b89058', '#f4e0b0'], plat: ['#a07a48', '#d4b078', '#e8c890'], fg: 'horsetail', fgC: ['#4a7a3a', '#a0c060'] },
  lancebank: { sky: ['#64b0e0', '#90c8e8', '#c0e0ec', '#e4f2e8'], hills: '#9ab8a8', hor: 'broad', horC: ['#2e5a32', '#4e8a46'], ground: ['#a8c470', '#98b462', '#88a456', '#7c984c'], specks: ['#6a8a3a', '#e8d880'], plat: ['#6a5a3a', '#8aa050', '#a2b864'], fg: 'flower', fgC: ['#3a6a32', '#f0e090'] },
  oilshale: { sky: ['#5aa8d0', '#84c0dc', '#b4d8e4', '#dcecdc'], hills: '#7aa090', hor: 'palms', horC: ['#22502e', '#3e7a40'], ground: ['#7aa05a', '#6c924e', '#608644', '#567a3c'], specks: ['#4a6a34', '#a8c870'], plat: ['#4a3e2a', '#6a8a48', '#82a05a'], fg: 'reed', fgC: ['#2e5a2a', '#8ab860'] },
  mammoth: { sky: ['#9ab4c8', '#b4c8d8', '#d0dce4', '#ecf0f0'], hills: '#c8d4dc', hor: 'spruce', horC: ['#2a3e3a', '#4a5e52'], ground: ['#e4e8e4', '#d8dcd4', '#cccfc4', '#c0c4b4'], specks: ['#a8a888', '#ffffff'], plat: ['#8a8a78', '#c8ccbc', '#eef0ea'], fg: 'tussock', fgC: ['#8a8050', '#c8b878'] },
};
export function islandBattleBg(id: string) {
  const T = ISLE_BG[id], c = mk(240, 112), g = c.getContext('2d'), { E, P } = shp(g), r = rng(id.length * 31 + 7);
  vgrad(g, 0, 0, 240, 58, T.sky);
  if (T.under) { g.globalAlpha = 0.18; g.fillStyle = '#e0fff4'; for (let i = 0; i < 6; i++) { const x = 20 + i * 42; P(x, 0, x + 14, 0, x + 34, 58, x + 22, 58); } g.globalAlpha = 1;
    for (let i = 0; i < 18; i++) { g.fillStyle = '#bff0e8'; E(r() * 240, r() * 50, 1, 1); } }
  else ([[42, 14, 1], [180, 10, .8], [118, 22, .6]] as const).forEach(([a, b, s]) => { g.fillStyle = T.sky[2]; E(a + 2, b + 3, 18 * s, 4 * s); g.fillStyle = '#ffffff'; E(a, b, 14 * s, 4.5 * s); E(a + 10 * s, b - 2, 9 * s, 4 * s); });
  g.fillStyle = T.hills; P(0, 52, 22, 38, 40, 44, 62, 32, 90, 46, 120, 36, 150, 48, 176, 34, 204, 42, 240, 32, 240, 58, 0, 58);
  const [d, l] = T.horC;
  for (let i = 0; i < 30; i++) { const x = i * 8.5 - 4 + (i % 3), h = 10 + ((i * 7) % 3) * 3, b = 58;
    switch (T.hor) {
      case 'sea': g.fillStyle = d; P(x, b, x + 3, b - h * 0.5, x + 6, b - h * 0.3, x + 9, b); if (i % 4 === 0) { g.fillStyle = l; E(x + 4, b - h * 0.6, 2, 3); } break;
      case 'conifer': case 'archaeo': g.fillStyle = d; P(x, b, x + 4, b - h, x + 8, b); g.fillStyle = l; P(x + 1, b - 2, x + 4, b - h + 1, x + 4, b - 2); if (T.hor === 'archaeo') rr(g, x + 3, b - h * 0.4, 3, 1, l); break;
      case 'spruce': g.fillStyle = d; P(x, b, x + 3, b - h - 3, x + 6, b); g.fillStyle = '#f4f8f8'; P(x + 2, b - h + 2, x + 3, b - h - 3, x + 4, b - h + 2); break;
      case 'scale': if (i % 2 === 0) { rr(g, x + 3, b - h - 8, 2, h + 8, d); g.fillStyle = l; E(x + 4, b - h - 9, 5, 3); E(x + 1, b - h - 7, 3, 2); E(x + 7, b - h - 7, 3, 2); } break;
      case 'palms': if (i % 2 === 0) { rr(g, x + 3, b - h - 4, 1, h + 4, '#5a4a30'); g.strokeStyle = l; g.lineWidth = 1; for (const a of [-1, -0.4, 0.4, 1]) { g.beginPath(); g.moveTo(x + 3.5, b - h - 4); g.quadraticCurveTo(x + 3.5 + a * 4, b - h - 8, x + 3.5 + a * 7, b - h - 2); g.stroke(); } } else { g.fillStyle = d; E(x + 4, b - 4, 6, 5); } break;
      case 'broad': g.fillStyle = d; E(x + 4, b - h * 0.6, 6, h * 0.55); g.fillStyle = l; E(x + 3, b - h * 0.75, 3.5, h * 0.3); break;
    } }
  vgrad(g, 0, 58, 240, 54, T.ground);
  for (let i = 0; i < 70; i++) { const x = r() * 240 | 0, y = 60 + r() * 50 | 0; rr(g, x, y, 2 + (r() * 3 | 0), 1, r() < .5 ? T.specks[0] : T.specks[1]); }
  const [p0, p1, p2] = T.plat;
  g.fillStyle = p0; E(176, 66, 44, 9.5); g.fillStyle = p1; E(176, 63.5, 43, 7.5); g.fillStyle = p2; E(176, 62.5, 40, 6.5);
  g.fillStyle = p0; E(62, 110, 62, 12); g.fillStyle = p1; E(62, 107, 61, 10); g.fillStyle = p2; E(62, 106, 58, 8.5);
  const [fd, fl] = T.fgC;
  for (let i = 0; i < 6; i++) { const x = 8 + i * 44 + (i % 2) * 9, y = 60 + (i % 3);
    switch (T.fg) {
      case 'sponge': for (let k = 0; k < 3; k++) { rr(g, x - 3 + k * 3, y - 6 - k * 2, 2, 6 + k * 2, fd); rr(g, x - 3 + k * 3, y - 6 - k * 2, 2, 1, fl); } break;
      case 'rhynia': for (let k = 0; k < 4; k++) { rr(g, x - 4 + k * 3, y - 8 + (k % 2) * 2, 1, 8 - (k % 2) * 2, fd); rr(g, x - 4 + k * 3, y - 9 + (k % 2) * 2, 1, 1, '#c89040'); } break;
      case 'horsetail': for (let k = 0; k < 4; k++) { rr(g, x - 4 + k * 3, y - 11 + k % 2 * 3, 1, 11 - k % 2 * 3, fd); for (let j = 0; j < 3; j++) rr(g, x - 5 + k * 3, y - 9 + j * 3 + k % 2 * 3, 3, 1, fl); } break;
      case 'fern': fernClump(g, x, y, 1, fd, fl); break;
      case 'scrub': fernClump(g, x, y, 0.7, fd, fl); rr(g, x + 5, y - 2, 3, 2, '#8a5a3a'); break;
      case 'flower': fernClump(g, x, y, 0.8, fd, '#9ad070'); rr(g, x - 1, y - 9, 2, 2, fl); rr(g, x + 4, y - 7, 2, 2, '#e8a0b0'); break;
      case 'reed': for (let k = 0; k < 5; k++) { rr(g, x - 4 + k * 2, y - 10 + (k % 3) * 2, 1, 10 - (k % 3) * 2, fd); rr(g, x - 4 + k * 2, y - 10 + (k % 3) * 2, 1, 1, fl); } break;
      case 'tussock': g.strokeStyle = fd; g.lineWidth = 1; for (const dx of [-5, -3, -1, 1, 3, 5]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y - 7 + Math.abs(dx) * 0.5); g.stroke(); } rr(g, x - 1, y - 7, 1, 1, fl); break;
    } }
  return crisp(c);
}
