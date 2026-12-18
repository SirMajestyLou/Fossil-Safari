// 16x16 overworld characters: 4 directions (down, up, left, right) x 3 frames (stand, step A, step B).
import { mk, rr, type Ctx } from './lib';
import type { Canvas } from '@napi-rs/canvas';

export interface Look { skin: string; skinD: string; hair: string; hairD: string; top: string; topD: string; legs: string; boots: string; long?: boolean; hat?: string; coat?: boolean }
const OUT = '#22160d';

function drawFrame(g: Ctx, dir: number, frame: number, L: Look) {
  const step = frame === 0 ? 0 : frame === 1 ? 1 : -1;
  const bob = frame === 0 ? 0 : 1; // body bobs down 1px mid-step
  const y0 = 0 + bob;
  // legs (fixed to the ground; head and torso bob)
  if (dir === 0 || dir === 1) {
    const upA = step === 1 ? 1 : 0, upB = step === -1 ? 1 : 0;
    rr(g, 5, 12, 2, 3 - upA, L.legs); rr(g, 5, 15 - upA, 2, 1, L.boots);
    rr(g, 9, 12, 2, 3 - upB, L.legs); rr(g, 9, 15 - upB, 2, 1, L.boots);
  } else {
    const f = dir === 2 ? -1 : 1;
    if (step === 0) { rr(g, 6, 12, 4, 3, L.legs); rr(g, f < 0 ? 5 : 7, 15, 4, 1, L.boots); }
    else { rr(g, 4, 12, 2, 3, L.legs); rr(g, 10, 12, 2, 3, L.legs); rr(g, f < 0 ? 3 : 4, 15, 3, 1, L.boots); rr(g, f < 0 ? 9 : 10, 15, 3, 1, L.boots); rr(g, 6, 12, 4, 1, L.legs); }
  }
  // torso
  if (dir === 0 || dir === 1) {
    rr(g, 4, 9 + y0, 8, 3, L.top); rr(g, 4, 11 + y0, 8, 1, L.topD);
    if (L.coat) { rr(g, 4, 9 + y0, 8, 4, L.top); }
    const aA = step === 1 ? 1 : 0, aB = step === -1 ? 1 : 0;
    rr(g, 3, 9 + y0 - aA, 1, 2, L.topD); rr(g, 12, 9 + y0 - aB, 1, 2, L.topD);
    rr(g, 3, 11 + y0 - aA, 1, 1, L.skin); rr(g, 12, 11 + y0 - aB, 1, 1, L.skin);
    if (dir === 0) { rr(g, 7, 9 + y0, 2, 1, L.skinD); rr(g, 7, 10 + y0, 2, 2, L.coat ? '#c8c0b0' : L.topD); }
  } else {
    rr(g, 5, 9 + y0, 6, 3, L.top); rr(g, 5, 11 + y0, 6, 1, L.topD); if (L.coat) rr(g, 5, 12 + y0, 6, 1, L.top);
    const ax = 7 + (step === 1 ? 1 : step === -1 ? -1 : 0);
    rr(g, ax, 9 + y0, 2, 2, L.topD); rr(g, ax, 11 + y0, 2, 1, L.skin);
  }
  // head
  const hy = y0;
  rr(g, 4, 2 + hy, 8, 7, L.skin);
  rr(g, 3, 1 + hy, 10, 3, L.hair); rr(g, 4, 0 + hy, 8, 1, L.hair);
  if (dir === 0) {
    rr(g, 4, 4 + hy, 8, 1, L.hair); rr(g, 3, 4 + hy, 1, 3, L.hair); rr(g, 12, 4 + hy, 1, 3, L.hair);
    rr(g, 5, 6 + hy, 1, 2, OUT); rr(g, 10, 6 + hy, 1, 2, OUT); rr(g, 4, 8 + hy, 8, 1, L.skinD);
    if (L.long) { rr(g, 3, 4 + hy, 1, 6, L.hair); rr(g, 12, 4 + hy, 1, 6, L.hair); }
  } else if (dir === 1) {
    rr(g, 3, 1 + hy, 10, 7, L.hair); rr(g, 4, 7 + hy, 8, 1, L.hairD);
    if (L.long) rr(g, 4, 8 + hy, 8, 2, L.hair);
  } else {
    const fwd = dir === 2; // facing left: face on the left
    rr(g, 3, 1 + hy, 10, 4, L.hair);
    if (fwd) { rr(g, 7, 4 + hy, 6, 4, L.hair); rr(g, 4, 6 + hy, 1, 2, OUT); rr(g, 3, 6 + hy, 1, 2, L.skin); }
    else { rr(g, 3, 4 + hy, 6, 4, L.hair); rr(g, 11, 6 + hy, 1, 2, OUT); rr(g, 12, 6 + hy, 1, 2, L.skin); }
    if (L.long) { if (fwd) rr(g, 9, 8 + hy, 4, 2, L.hair); else rr(g, 3, 8 + hy, 4, 2, L.hair); }
    rr(g, fwd ? 8 : 4, 4 + hy, 4, 1, L.hairD);
  }
  if (L.hat) { rr(g, 2, 2 + hy, 12, 1, L.hat); rr(g, 4, hy, 8, 2, L.hat); rr(g, 4, 1 + hy, 8, 1, '#f2a541'); }
}
function outline(c: Canvas) {
  const x = c.getContext('2d'), w = c.width, h = c.height, d = x.getImageData(0, 0, w, h), p = d.data, a = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) a[i] = p[i * 4 + 3] > 0 ? 1 : 0;
  for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) { const i = y * w + X; if (a[i]) continue; const cell = (X % 16), row = y % 16; const n = (cell < 15 && a[i + 1]) || (cell > 0 && a[i - 1]) || (row < 15 && y < h - 1 && a[i + w]) || (row > 0 && a[i - w]); if (n) { p[i * 4] = 0x22; p[i * 4 + 1] = 0x16; p[i * 4 + 2] = 0x0d; p[i * 4 + 3] = 255; } }
  x.putImageData(d, 0, 0);
}
/** 48x64 sheet: columns = frames, rows = down, up, left, right. Drawn inside 16x16 cells with 1px room for the outline. */
export function charSheet(L: Look) {
  const c = mk(48, 64), g = c.getContext('2d');
  for (let dir = 0; dir < 4; dir++) for (let f = 0; f < 3; f++) {
    const cell = mk(14, 16), cg = cell.getContext('2d'); cg.translate(-1, 0); drawFrame(cg, dir, f, L);
    g.drawImage(cell, f * 16 + 1, dir * 16);
  }
  outline(c); return c;
}
export const SKINS = [['#f2c79a', '#d8a070'], ['#c98d5c', '#a86e42'], ['#8d5a38', '#6e4228'], ['#5e3a24', '#462a18']];
export const LOOKS: Record<string, Look> = {
  'player-0': { skin: SKINS[0][0], skinD: SKINS[0][1], hair: '#d9a95a', hairD: '#9a6a30', top: '#4a7a5a', topD: '#2f5440', legs: '#6a5238', boots: '#3a2414', hat: '#c8a060' },
  'player-1': { skin: SKINS[1][0], skinD: SKINS[1][1], hair: '#3a2418', hairD: '#22140c', top: '#c8742a', topD: '#8a4a14', legs: '#4a5a6a', boots: '#3a2414', long: true },
  'player-2': { skin: SKINS[2][0], skinD: SKINS[2][1], hair: '#1e1410', hairD: '#0e0806', top: '#3a6a9a', topD: '#26486a', legs: '#6a5238', boots: '#3a2414', hat: '#5a7a4a' },
  'player-3': { skin: SKINS[3][0], skinD: SKINS[3][1], hair: '#6a2a3a', hairD: '#4a1a28', top: '#8a4a8a', topD: '#5e2e5e', legs: '#3a3a3a', boots: '#22160d', long: true },
  professor: { skin: SKINS[1][0], skinD: SKINS[1][1], hair: '#e8e4dc', hairD: '#b8b4ac', top: '#f2eee4', topD: '#c8c0b0', legs: '#5a4a3a', boots: '#3a2414', coat: true },
  rival: { skin: SKINS[2][0], skinD: SKINS[2][1], hair: '#2a1a12', hairD: '#140c08', top: '#2a5a9a', topD: '#1a3a6a', legs: '#3a3a3a', boots: '#22160d' },
  ranger: { skin: SKINS[0][0], skinD: SKINS[0][1], hair: '#a0522d', hairD: '#6a3418', top: '#4a6a2a', topD: '#2e4a18', legs: '#6a5238', boots: '#3a2414', hat: '#8a6a2a', long: true },
  student: { skin: SKINS[3][0], skinD: SKINS[3][1], hair: '#1a1010', hairD: '#0a0606', top: '#d8a030', topD: '#a07018', legs: '#3a4a6a', boots: '#22160d', long: true },
  kid: { skin: SKINS[1][0], skinD: SKINS[1][1], hair: '#c8742a', hairD: '#8a4a14', top: '#c83a3a', topD: '#8a2222', legs: '#3a4a6a', boots: '#22160d' },
  hiker: { skin: SKINS[2][0], skinD: SKINS[2][1], hair: '#5a5a5a', hairD: '#3a3a3a', top: '#8a5a30', topD: '#5a381c', legs: '#4a5a3a', boots: '#22160d', hat: '#4a3a2a' },
  outfitter: { skin: SKINS[0][0], skinD: SKINS[0][1], hair: '#5a3a24', hairD: '#3a2414', top: '#a03a2a', topD: '#6a2418', legs: '#4a3a2a', boots: '#22160d' },
  assistant: { skin: SKINS[1][0], skinD: SKINS[1][1], hair: '#1a1010', hairD: '#0a0606', top: '#f2eee4', topD: '#c8c0b0', legs: '#3a4a6a', boots: '#22160d', coat: true },
  hunter: { skin: SKINS[0][0], skinD: SKINS[0][1], hair: '#b8b4ac', hairD: '#8a867e', top: '#6a5a3a', topD: '#4a3e26', legs: '#4a3a2a', boots: '#22160d', hat: '#7a5a30' },
};
