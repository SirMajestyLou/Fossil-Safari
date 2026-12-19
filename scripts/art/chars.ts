// Overworld people: 4 directions (down, up, left, right) x 3 frames (stand, step A, step B), 64px frames (16 units at 4x).
// Smooth illustrated characters with readable faces and an outfit per role. The game shows them at 1/4 scale.
import { pixelate } from './pixel';
import { S, canvas, dk, lt, rgba, ellipse, polygon, rect, rrect, rrectPath, line, curve, lin, shadow, Path2D, type Ctx } from './smooth';

type Hair = 'short' | 'long' | 'bun' | 'spiky' | 'thin' | 'bob';
type Hat = 'brim' | 'cap' | 'captain' | 'band';
export interface Look {
  skin: string; hair: string; top: string; legs: string; boots: string; style?: Hair; hat?: Hat; hatCol?: string;
  /** long open coat (lab coat, captain's coat) */ coat?: string; /** floor-length robe */ robe?: string; sash?: string; apron?: string; vest?: string; scarf?: string; pack?: string;
  glasses?: boolean; beard?: string; size?: number; cane?: boolean; trim?: string;
  // kept so older code that reads these still type-checks
  skinD?: string; hairD?: string; topD?: string; long?: boolean;
}
const INK = '#2a1c14';
/** A rounded limb: dark edge, colour, soft highlight. */
function limb(g: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, col: string) { line(g, dk(col, 0.6), w + 0.5, x0, y0, x1, y1); line(g, col, w, x0, y0, x1, y1); line(g, rgba(lt(col, 0.5), 0.5), w * 0.3, x0 - w * 0.18, y0, x1 - w * 0.18, y1); }
function boot(g: Ctx, x: number, y: number, w: number, col: string, toe = 0) { const p = rrectPath(x - w / 2 + Math.min(0, toe), y - 1.1, w + Math.abs(toe), 1.5, 0.7); g.fillStyle = col; g.fill(p); g.strokeStyle = dk(col, 0.6); g.lineWidth = 0.22; g.stroke(p); rect(g, x - w / 2 + Math.min(0, toe) + 0.3, y - 0.95, w + Math.abs(toe) - 0.6, 0.25, 'rgba(255,255,255,0.22)'); }
function shaded(g: Ctx, p: Path2D, col: string, x0: number, x1: number, lw = 0.28) { g.fillStyle = lin(g, x0, 0, x1, 0, 0, lt(col, 0.2), 0.5, col, 1, dk(col, 0.3)); g.fill(p); g.strokeStyle = dk(col, 0.62); g.lineWidth = lw; g.stroke(p); }

function drawFrame(g: Ctx, dir: number, frame: number, L: Look) {
  const st = frame === 0 ? 0 : frame === 1 ? 1 : -1, bob = st ? 0.32 : 0, side = dir >= 2, back = dir === 1, k = L.size ?? 1;
  shadow(g, 8, 15.05, 4.4 * k, 1.15, 0.34);
  g.save(); g.translate(8, 15.2); g.scale(k, k); g.translate(-8, -15.2);
  const hairD = dk(L.hair, 0.4), body = L.robe ?? L.top, long = !!L.robe;
  const cx = 8, headY = 5.1 + bob, sh = 8.9 + bob; // shoulder line
  // ---- back hair and pack (behind the body when seen from the front or side) ----
  if (!back && (L.style === 'long')) { const p = rrectPath(cx - 3.9, headY - 1, side ? 6.6 : 7.8, 6.6, 2.4); if (side) g.translate(1.3, 0); shaded(g, p, hairD, cx - 4, cx + 4); if (side) g.translate(-1.3, 0); }
  if (L.pack && !back) { if (side) shaded(g, rrectPath(cx + 1.6, sh - 0.2, 2.8, 4.4, 1), L.pack, cx + 1.6, cx + 4.4); }
  // ---- legs ----
  if (!long) {
    if (!side) { const lA = st === 1 ? 0.35 : st === -1 ? -0.9 : 0, lB = st === -1 ? 0.35 : st === 1 ? -0.9 : 0;
      limb(g, 6.7, 11.4, 6.7, 14.2 + lA, 1.9, L.legs); boot(g, 6.7, 15.2 + lA, 2.3, L.boots); limb(g, 9.3, 11.4, 9.3, 14.2 + lB, 1.9, L.legs); boot(g, 9.3, 15.2 + lB, 2.3, L.boots); }
    else { const a = st * 2.1; limb(g, 8.2, 11.4, 8.2 + a, 14.2 - Math.abs(a) * 0.12, 1.9, dk(L.legs, 0.25)); boot(g, 8.2 + a, 15.2 - (a > 0 ? 0.5 : 0), 2.2, dk(L.boots, 0.2), -0.7); limb(g, 7.8, 11.4, 7.8 - a, 14.2 - Math.abs(a) * 0.12, 1.9, L.legs); boot(g, 7.8 - a, 15.2 - (a < 0 ? 0.5 : 0), 2.2, L.boots, -0.7); }
  } else { const sw = st * 0.35; for (const s of [-1, 1]) boot(g, cx + s * 1.5 + (side ? sw * 3 * s : 0), 15.2 - (st === s ? 0.3 : 0), 2.1, L.boots, side ? -0.6 : 0); }
  // ---- far arm (side view) ----
  const armCol = L.coat ?? body, hand = L.skin;
  if (side) { const a = st * 1.7; limb(g, 8.3, sh + 0.5, 8.3 + a, sh + 3.3, 1.5, dk(armCol, 0.25)); }
  // ---- torso ----
  const w = side ? 4.6 : 6.4, bx = cx - w / 2, bot = long ? 14.6 : 12.3;
  { const p = new Path2D(); p.moveTo(bx + 0.9, sh - 0.6); p.quadraticCurveTo(cx, sh - 1.2, bx + w - 0.9, sh - 0.6); p.quadraticCurveTo(bx + w + 0.1, sh, bx + w + (long ? 0.7 : 0.1), bot - 0.6); p.quadraticCurveTo(cx, bot + (long ? 0.5 : 0.7), bx - (long ? 0.7 : 0.1), bot - 0.6); p.quadraticCurveTo(bx - 0.1, sh, bx + 0.9, sh - 0.6); p.closePath(); shaded(g, p, body, bx, bx + w);
    g.save(); g.clip(p);
    if (!long && !back) rect(g, bx, bot - 1.1, w, 0.5, rgba(dk(body, 0.7), 0.5)); // belt line
    if (L.vest) { rect(g, bx - 1, sh - 1, side ? w + 2 : 2.3, 6, L.vest); if (!side) rect(g, bx + w - 1.3, sh - 1, 2.3, 6, L.vest); if (back) rect(g, bx - 1, sh - 1, w + 2, 6, L.vest); }
    if (L.apron && !back) { rect(g, side ? bx - 0.5 : cx - 2.1, sh + 0.9, side ? 2.4 : 4.2, 6, L.apron); if (!side) { rect(g, cx - 2.1, sh + 0.9, 4.2, 0.3, rgba(INK, 0.3)); rrect(g, cx - 1, sh + 1.9, 2, 1.2, 0.3, rgba(INK, 0.18)); } }
    if (L.coat) { if (back) rect(g, bx - 1, sh - 1.5, w + 2, 8, L.coat); else if (side) { rect(g, bx + 1.2, sh - 1.5, w, 8, L.coat); } else { polygon(g, L.coat, bx - 1, sh - 1.5, cx - 0.9, sh - 1.5, cx - 1.6, bot + 1, bx - 1, bot + 1); polygon(g, L.coat, bx + w + 1, sh - 1.5, cx + 0.9, sh - 1.5, cx + 1.6, bot + 1, bx + w + 1, bot + 1); line(g, rgba(INK, 0.3), 0.18, cx - 0.9, sh - 0.8, cx - 1.6, bot); line(g, rgba(INK, 0.3), 0.18, cx + 0.9, sh - 0.8, cx + 1.6, bot); if (L.trim) for (const y of [sh + 1, sh + 2.3]) ellipse(g, cx + 1.9, y, 0.28, 0.28, L.trim); } }
    if (L.sash) { if (back) polygon(g, L.sash, bx - 1, sh + 2.6, bx + w + 1, sh - 1.4, bx + w + 1, sh + 0.2, bx - 1, sh + 4.2); else polygon(g, L.sash, bx - 1, sh - 1.4, bx + w + 1, sh + 2.6, bx + w + 1, sh + 4.2, bx - 1, sh + 0.2); }
    if (long && L.trim) rect(g, bx - 2, bot - 0.9, w + 4, 0.55, L.trim);
    if (L.scarf && !back) rect(g, bx - 1, sh - 1.4, w + 2, 1.5, L.scarf);
    if (L.pack && !back && !side) for (const s of [-1, 1]) line(g, dk(L.pack, 0.2), 0.7, cx + s * 2.1, sh - 1, cx + s * 2.3, bot - 1);
    if (!back && !side && !L.coat && !L.apron && !L.scarf && !long) polygon(g, L.skin, cx - 1, sh - 1.4, cx + 1, sh - 1.4, cx, sh + 0.2); // open collar
    g.restore(); g.strokeStyle = dk(body, 0.62); g.lineWidth = 0.28; g.stroke(p);
    if (L.sash && !back && !side) { ellipse(g, cx + 1.7, sh + 2.1, 0.75, 0.75, '#6a3c14'); ellipse(g, cx + 1.7, sh + 2.1, 0.55, 0.55, lin(g, cx + 1.1, sh + 1.5, cx + 2.3, sh + 2.7, 0, '#ffe08a', 1, '#c47a1c')); }
  }
  if (L.pack && back) { const p = rrectPath(cx - 2.3, sh - 0.3, 4.6, 4.6, 1.1); shaded(g, p, L.pack, cx - 2.3, cx + 2.3); rect(g, cx - 1.5, sh + 1.6, 3, 0.3, rgba(INK, 0.35)); rrect(g, cx - 1.9, sh - 0.9, 3.8, 1.3, 0.6, lt(L.pack, 0.2), dk(L.pack, 0.6), 0.2); }
  // ---- arms ----
  if (!side) { const aA = st === 1 ? -0.55 : st === -1 ? 0.45 : 0, aB = -aA; for (const [s, a] of [[-1, aA], [1, aB]] as const) { const x = cx + s * (w / 2 + 0.35); limb(g, x, sh + 0.2, x + s * 0.25, sh + 2.7 + a, 1.45, armCol); ellipse(g, x + s * 0.25, sh + 3.4 + a, 0.72, 0.72, dk(hand, 0.55)); ellipse(g, x + s * 0.25, sh + 3.4 + a, 0.55, 0.55, hand); } }
  else { const a = -st * 1.7; limb(g, 7.7, sh + 0.5, 7.7 + a, sh + 3.1, 1.5, armCol); ellipse(g, 7.7 + a * 1.1, sh + 3.8, 0.72, 0.72, dk(hand, 0.55)); ellipse(g, 7.7 + a * 1.1, sh + 3.8, 0.55, 0.55, hand); }
  if (L.cane && !back) { const x = side ? 5.2 : 12.4; line(g, '#3c2814', 0.6, x, sh + 2.2, x, 15); line(g, '#8a6238', 0.34, x, sh + 2.2, x, 15); curve(g, '#3c2814', 0.6, x, sh + 2.2, x, sh + 1.2, x + 0.9, sh + 1.4); }
  // ---- head ----
  const hx = cx + (side ? -0.3 : 0), rx = 3.75, ry = 3.55;
  if (!back && !side) for (const s of [-1, 1]) { ellipse(g, hx + s * 3.7, headY + 0.5, 0.75, 0.95, dk(L.skin, 0.5)); ellipse(g, hx + s * 3.7, headY + 0.5, 0.55, 0.75, L.skin); }
  { const p = new Path2D(); p.ellipse(hx, headY, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = lin(g, hx - rx, headY - ry, hx + rx * 0.6, headY + ry, 0, lt(L.skin, 0.22), 0.55, L.skin, 1, dk(L.skin, 0.22)); g.fill(p); g.strokeStyle = dk(L.skin, 0.55); g.lineWidth = 0.28; g.stroke(p); }
  if (side) { ellipse(g, hx - rx + 0.1, headY + 0.7, 0.55, 0.5, L.skin); ellipse(g, hx + 0.9, headY + 0.6, 0.6, 0.8, dk(L.skin, 0.25)); }
  // face
  if (!back) {
    const ey = headY + 0.75, eyes = side ? [hx - 1.9] : [hx - 1.55, hx + 1.55];
    for (const ex of eyes) { ellipse(g, ex, ey, 0.58, 0.82, INK); ellipse(g, ex - 0.14, ey - 0.3, 0.22, 0.26, '#ffffff'); if (L.glasses) { g.strokeStyle = '#3a3a44'; g.lineWidth = 0.22; g.beginPath(); g.ellipse(ex, ey, 1.05, 1.05, 0, 0, 7); g.stroke(); ellipse(g, ex, ey, 0.95, 0.95, 'rgba(200,230,255,0.22)'); } }
    if (L.glasses && !side) line(g, '#3a3a44', 0.22, hx - 0.5, ey, hx + 0.5, ey);
    if (!side) { for (const s of [-1, 1]) ellipse(g, hx + s * 2.5, ey + 1.15, 0.7, 0.42, 'rgba(235,110,100,0.32)'); curve(g, rgba(INK, 0.75), 0.24, hx - 0.6, headY + 2.35, hx, headY + 2.75, hx + 0.6, headY + 2.35); }
    else { ellipse(g, hx - 2.6, ey + 1.15, 0.6, 0.4, 'rgba(235,110,100,0.32)'); line(g, rgba(INK, 0.7), 0.22, hx - 3, headY + 2.4, hx - 2.3, headY + 2.5); }
    if (L.beard) { const p = new Path2D(); if (side) { p.moveTo(hx - 3.6, headY + 1.6); p.quadraticCurveTo(hx - 3.4, headY + 5, hx - 1, headY + 4.6); p.quadraticCurveTo(hx + 0.6, headY + 3.6, hx + 0.4, headY + 1.9); p.quadraticCurveTo(hx - 1.6, headY + 2.9, hx - 3.6, headY + 1.6); } else { p.moveTo(hx - 3.2, headY + 1.5); p.quadraticCurveTo(hx - 2.6, headY + 5.6, hx, headY + 5.6); p.quadraticCurveTo(hx + 2.6, headY + 5.6, hx + 3.2, headY + 1.5); p.quadraticCurveTo(hx, headY + 3.3, hx - 3.2, headY + 1.5); } shaded(g, p, L.beard, hx - 3, hx + 3, 0.22); if (!side) curve(g, rgba(INK, 0.55), 0.22, hx - 0.6, headY + 2.9, hx, headY + 3.1, hx + 0.6, headY + 2.9); }
  }
  // hair
  { const style = L.style ?? 'short', p = new Path2D(), top = headY - ry - 0.45;
    if (back) { p.ellipse(hx, headY - 0.1, rx + 0.35, ry + 0.4, 0, 0, Math.PI * 2); if (style === 'long' || style === 'bob') p.addPath(rrectPath(hx - rx - 0.3, headY - 0.5, rx * 2 + 0.6, style === 'long' ? 6 : 4, 2)); }
    else if (side) { p.moveTo(hx - rx + 0.2, headY - 0.9); p.quadraticCurveTo(hx - rx + 0.4, top, hx + 0.4, top); p.quadraticCurveTo(hx + rx + 0.9, top + 0.3, hx + rx + 0.6, headY + (style === 'bob' ? 2.8 : 1.8)); p.quadraticCurveTo(hx + rx - 0.6, headY + 2.9, hx + 1.2, headY + 2.2); p.quadraticCurveTo(hx + 0.2, headY - 0.3, hx - 1, headY - 1.2); p.quadraticCurveTo(hx - 2.2, headY - 0.6, hx - rx + 0.2, headY - 0.9); }
    else { p.moveTo(hx - rx - 0.3, headY + (style === 'bob' ? 2.4 : 0.6)); p.quadraticCurveTo(hx - rx - 0.5, top, hx, top); p.quadraticCurveTo(hx + rx + 0.5, top, hx + rx + 0.3, headY + (style === 'bob' ? 2.4 : 0.6)); p.quadraticCurveTo(hx + rx - 0.3, headY - 0.9, hx + 1.8, headY - 1.5); p.quadraticCurveTo(hx + 0.4, headY - 0.5, hx - 0.9, headY - 1.7); p.quadraticCurveTo(hx - 2.4, headY - 0.7, hx - rx - 0.3, headY + (style === 'bob' ? 2.4 : 0.6)); }
    if (style === 'thin' && back) { g.save(); const q = new Path2D(); q.ellipse(hx, headY, rx + 0.2, ry + 0.2, 0, 0, Math.PI * 2); g.clip(q); rect(g, hx - 5, headY + 0.2, 10, 5, lin(g, hx - 4, 0, hx + 4, 0, 0, lt(L.hair, 0.2), 1, dk(L.hair, 0.3))); g.restore(); }
    else if (style === 'thin') { /* bald crown: only side tufts */ for (const s of side ? [1] : [-1, 1]) { const q = rrectPath(hx + s * (rx - 0.5) - 0.8, headY - 1.4, 1.6, 3, 0.8); shaded(g, q, L.hair, hx - 4, hx + 4, 0.22); } }
    else { shaded(g, p, L.hair, hx - rx, hx + rx); g.save(); g.clip(p); curve(g, rgba(lt(L.hair, 0.55), 0.55), 0.5, hx - 2.4, top + 1.6, hx - 0.6, top + 0.7, hx + 1.4, top + 1.2); if (back) for (const dx of [-1.6, 0, 1.6]) curve(g, rgba(hairD, 0.5), 0.22, hx + dx, top + 1.5, hx + dx * 1.2, headY + 1, hx + dx * 1.1, headY + 4); g.restore(); }
    if (style === 'bun') { const bx2 = back ? hx : side ? hx + 2.6 : hx, by = back ? top + 0.6 : top + (side ? 1 : 0.3); ellipse(g, bx2, by, 1.75, 1.6, dk(L.hair, 0.55)); ellipse(g, bx2, by, 1.5, 1.35, lin(g, bx2 - 1.5, by - 1.4, bx2 + 1.5, by + 1.4, 0, lt(L.hair, 0.25), 1, dk(L.hair, 0.2))); }
    if (style === 'spiky') for (const [dx, h] of [[-2.4, 1.3], [-0.9, 1.9], [0.7, 1.7], [2.2, 1.2]]) { polygon(g, dk(L.hair, 0.5), hx + dx - 1, top + 1.1, hx + dx + 0.25, top - h - 0.2, hx + dx + 1.1, top + 1.1); polygon(g, L.hair, hx + dx - 0.75, top + 1.1, hx + dx + 0.25, top - h + 0.25, hx + dx + 0.85, top + 1.1); }
  }
  // hat
  if (L.hat) { const c = L.hatCol ?? '#b98f52', top = headY - ry, face = side ? -1 : 0;
    if (L.hat === 'brim') { ellipse(g, hx, top + 1.55, 5.5, 1.5, dk(c, 0.6)); ellipse(g, hx, top + 1.4, 5.3, 1.35, lin(g, hx - 5, 0, hx + 5, 0, 0, lt(c, 0.2), 1, dk(c, 0.25))); const p = new Path2D(); p.moveTo(hx - 3, top + 1.4); p.quadraticCurveTo(hx - 3, top - 1.9, hx, top - 1.9); p.quadraticCurveTo(hx + 3, top - 1.9, hx + 3, top + 1.4); p.quadraticCurveTo(hx, top + 2.1, hx - 3, top + 1.4); shaded(g, p, c, hx - 3, hx + 3); curve(g, '#e9a53c', 0.55, hx - 3, top + 0.95, hx, top + 1.65, hx + 3, top + 0.95); }
    if (L.hat === 'cap' || L.hat === 'captain') { const cap = L.hat === 'captain', crown = cap ? '#f6f2e6' : c; const p = new Path2D(); p.moveTo(hx - 3.7, top + 1.7); p.quadraticCurveTo(hx - 4, top - (cap ? 2 : 1.3), hx, top - (cap ? 1.9 : 1.4)); p.quadraticCurveTo(hx + 4, top - (cap ? 2 : 1.3), hx + 3.7, top + 1.7); p.quadraticCurveTo(hx, top + 2.3, hx - 3.7, top + 1.7); shaded(g, p, crown, hx - 4, hx + 4);
      if (cap) { g.save(); g.clip(p); rect(g, hx - 5, top + 0.5, 10, 2, c); g.restore(); g.strokeStyle = dk(crown, 0.6); g.lineWidth = 0.28; g.stroke(p); }
      if (!back) { const vx = hx + face * 2.6; ellipse(g, vx, top + 2.1, side ? 2.4 : 3.2, 0.8, dk(c, 0.45)); ellipse(g, vx, top + 1.95, side ? 2.2 : 3, 0.62, cap ? '#20242e' : lt(c, 0.12)); if (cap && !side) { ellipse(g, hx, top + 0.7, 0.85, 0.85, '#8a5a10'); ellipse(g, hx, top + 0.7, 0.62, 0.62, '#ffd66a'); } } }
    if (L.hat === 'band') { g.save(); const p = new Path2D(); p.ellipse(hx, headY - 0.1, rx + 0.4, ry + 0.45, 0, 0, Math.PI * 2); g.clip(p); rect(g, hx - 5, headY - 2.5, 10, 1.1, c); rect(g, hx - 5, headY - 2.5, 10, 0.3, 'rgba(255,255,255,0.3)'); g.restore(); if (back || side) { const x = back ? hx + 2.6 : hx + 3.6; polygon(g, c, x, headY - 2, x + 1.8, headY - 0.6, x + 0.6, headY - 1.1, x + 1.2, headY + 0.6, x - 0.2, headY - 1.2); } }
  }
  g.restore();
}
/** 192x256 sheet: columns = frames, rows = down, up, left, right. Right is the mirror of left. */
export function charSheet(L: Look) {
  const F = 16 * S, c = canvas(3 * F, 4 * F), g = c.getContext('2d'); g.lineJoin = 'round'; g.lineCap = 'round';
  for (let dir = 0; dir < 4; dir++) for (let f = 0; f < 3; f++) {
    g.save(); g.beginPath(); g.rect(f * F, dir * F, F, F); g.clip(); g.translate(f * F, dir * F); g.scale(S, S); if (dir === 3) { g.translate(16, 0); g.scale(-1, 1); }
    drawFrame(g, dir, f, L); g.restore();
  }
  return pixelate(c, Number(process.env.CPIX ?? 2), { step: 6, colors: 20, rim: 0.45 });
}
export const SKINS = [['#f4cda2', '#d8a070'], ['#cf9566', '#a86e42'], ['#96623f', '#6e4228'], ['#68422b', '#462a18']];
const sk = (i: number) => SKINS[i][0];
export const LOOKS: Record<string, Look> = {
  'player-0': { skin: sk(0), hair: '#d9a95a', top: '#4f8a66', legs: '#7a6040', boots: '#4a2e1a', hat: 'brim', hatCol: '#c9a465', pack: '#a8683a' },
  'player-1': { skin: sk(1), hair: '#3f271a', top: '#d37f32', legs: '#4c6078', boots: '#4a2e1a', style: 'long', scarf: '#f1e2b6', pack: '#6c8a4c' },
  'player-2': { skin: sk(2), hair: '#221712', top: '#3f73a8', legs: '#7a6040', boots: '#4a2e1a', hat: 'cap', hatCol: '#5f8a4e', pack: '#b9863e' },
  'player-3': { skin: sk(3), hair: '#7a2f44', top: '#8f4f96', legs: '#3f3f4a', boots: '#2a1c14', style: 'bob', vest: '#e9b548', pack: '#3f8f86' },
  professor: { skin: sk(1), hair: '#e9e5dc', top: '#3f8f86', legs: '#5f4e3e', boots: '#3a2414', style: 'bun', coat: '#f6f2e8', glasses: true },
  rival: { skin: sk(2), hair: '#2f1e15', top: '#2f62a8', legs: '#3f3f4a', boots: '#2a1c14', style: 'spiky', hat: 'band', hatCol: '#d8453a', vest: '#24477c' },
  ranger: { skin: sk(0), hair: '#a8552e', top: '#5f7f38', legs: '#7a6040', boots: '#4a2e1a', style: 'long', hat: 'brim', hatCol: '#8f7038', scarf: '#d8453a' },
  student: { skin: sk(3), hair: '#1f1414', top: '#e0aa3a', legs: '#3f4f72', boots: '#2a1c14', style: 'bob', glasses: true, pack: '#8a4a3a' },
  kid: { skin: sk(1), hair: '#c9742a', top: '#d2433f', legs: '#3f4f72', boots: '#2a1c14', size: 0.84, hat: 'cap', hatCol: '#f1e2b6' },
  hiker: { skin: sk(2), hair: '#5f5f5f', top: '#96643a', legs: '#52643f', boots: '#2a1c14', hat: 'brim', hatCol: '#5a4632', pack: '#3f6f8f', beard: '#6f6f6f' },
  outfitter: { skin: sk(0), hair: '#5f3d26', top: '#a8402e', legs: '#4f3f2e', boots: '#2a1c14', apron: '#f1e2b6' },
  assistant: { skin: sk(1), hair: '#1f1414', top: '#5f8fb8', legs: '#3f4f72', boots: '#2a1c14', style: 'bob', coat: '#f6f2e8' },
  hunter: { skin: sk(0), hair: '#b9b5ac', top: '#7a6a44', legs: '#4f3f2e', boots: '#2a1c14', hat: 'brim', hatCol: '#8a6636', vest: '#5a4c30', beard: '#c9c5bc' },
  warden: { skin: sk(2), hair: '#2a2430', top: '#3a5f8a', robe: '#35527c', legs: '#35527c', boots: '#2a1c14', style: 'bun', sash: '#e9a53c', trim: '#f6c66a' },
  captain: { skin: sk(0), hair: '#8a8a8a', top: '#f1e2b6', legs: '#2c3550', boots: '#1c1a1a', hat: 'captain', hatCol: '#26304a', coat: '#2f3c5e', trim: '#ffd66a', beard: '#d8d4cc' },
  elder: { skin: sk(3), hair: '#e9e5dc', top: '#7a5a8a', robe: '#74508a', legs: '#74508a', boots: '#3a2414', style: 'thin', beard: '#f1ede4', cane: true, trim: '#d9c08a', size: 0.94 },
};
