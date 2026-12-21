// Body plans, part H (0.5.0): plants, fungi and the small or soft-bodied animals that the older plans cannot draw.
// Every painter draws three true life stages (st 0, 1, 2), for example caterpillar, chrysalis, butterfly. All face right; the ground is y = 60.
import { type Ctx } from './lib';
import { tube, poly, ell, tubeLoop, ramp, dark, part, eye, line, curve, dot, tri, stroke, type Pt } from './geom';
import { rng, shade, mix } from './lib';
import { kit, type Spec } from './plans-a';
import { PLANS as DP } from './plans-d';
import { Path2D } from '@napi-rs/canvas';

const SOIL = ['#2a1c10', '#4a3620', '#6a5030', '#86683e', '#a08250', '#b89c68'];
const BARK = ramp('#7a5a3a'), GREEN = ramp('#4c8a3a'), WHITE = ramp('#eee8d8');
const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 14): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as Pt; });
const mound = (x: Ctx, w = 20) => part(x, poly([...arc(50, 60, w, 3.2, Math.PI, Math.PI * 2), [50 + w, 61], [50 - w, 61]]), SOIL, { lw: 0.5 });
const leaf = (x: Ctx, R: string[], bx: number, by: number, a: number, L: number, w: number) => { const tx = bx + Math.cos(a) * L, ty = by + Math.sin(a) * L, nx = -Math.sin(a) * w, ny = Math.cos(a) * w, mx = (bx + tx) / 2, my = (by + ty) / 2;
  part(x, tubeLoop([[bx, by], [mx + nx, my + ny], [tx, ty], [mx - nx, my - ny]]), R, { lw: 0.45, fn: x => line(x, R[1], 0.35, bx, by, tx, ty) }); };
const sprout = (x: Ctx, R: string[], h = 9) => { mound(x, 12); line(x, R[2], 1.3, 50, 59, 50, 59 - h); leaf(x, R, 50, 59 - h, -2.5, 7, 2.2); leaf(x, R, 50, 59 - h, -0.6, 7, 2.2); };

// ---------------- fungi ----------------
function mushroom(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), cap = s.cap ?? 'dome', stem = K.BL, R = K.B; mound(x, st === 2 ? 22 : 14);
  if (st === 0) { // mycelium: white threads in the soil and the first pinhead
    const r = rng(5); for (let i = 0; i < 16; i++) { const px = 36 + r() * 28; curve(x, '#f2eee2', 0.5, px, 59.5, px + (r() - 0.5) * 8, 57 + r() * 2, px + (r() - 0.5) * 14, 59.8); }
    if (s.baby === 'cluster') { for (const [cx, hh, rr] of [[44, 5, 3.2], [51, 8, 4.2], [57, 4, 2.8]] as const) { part(x, tube([[cx, 59, 1.3], [cx + 0.4, 59 - hh, 1.1]], 0.8), stem); part(x, poly([...arc(cx + 0.4, 59 - hh, rr, rr * 0.8, Math.PI, Math.PI * 2), [cx + 0.4 + rr, 59 - hh + 0.8], [cx + 0.4 - rr, 59 - hh + 0.8]]), R, { lw: 0.4 }); } return; }
    part(x, tube([[50, 59, 1.6], [50, 55, 1.3]], 0.8), stem); part(x, ell(50, 54, 2.6, 2.2), R); return; }
  if (cap === 'bracket') { // shelves on a log
    part(x, tube([[26, 54, 6], [74, 54, 6]], 1), BARK, { fn: x => { for (let i = 0; i < 9; i++) line(x, BARK[1], 0.5, 28 + i * 5, 50, 30 + i * 5, 58); } });
    const n = st === 1 ? 2 : 5; for (let i = 0; i < n; i++) { const cx = 36 + i * 8, cy = 49 - (i % 2) * 5, rx = st === 1 ? 5 : 8, ry = st === 1 ? 2.4 : 3.6;
      part(x, poly([...arc(cx, cy, rx, ry, Math.PI, Math.PI * 2), [cx + rx, cy + 1], [cx - rx, cy + 1]]), R, { fn: x => { for (let k = 1; k < 4; k++) { x.strokeStyle = k % 2 ? K.A[2] : K.BL[4]; x.lineWidth = 0.7; x.beginPath(); x.ellipse(cx, cy, rx * k / 4, ry * k / 4, 0, Math.PI, Math.PI * 2); x.stroke(); } } }); }
    return; }
  if (cap === 'ball') { const r0 = st === 1 ? 9 : 17; part(x, ell(50, 59 - r0 * 0.86, r0, r0 * 0.9), R, { fn: x => { const r = rng(3); for (let i = 0; i < 14; i++) dot(x, K.B[2], 50 + (r() - 0.5) * r0 * 1.6, 59 - r0 + (r() - 0.5) * r0 * 1.4, 0.7); } });
    if (st === 2 && s.puff) { x.globalAlpha = 0.5; for (let i = 0; i < 9; i++) dot(x, K.A[3], 44 + i * 1.6, 59 - r0 * 1.9 - (i % 3) * 2.4, 1.4); x.globalAlpha = 1; } return; }
  const h = st === 1 ? 12 : (s.tall ?? 26), sw = (s.stemW ?? 3.4) * (st === 1 ? 1.15 : 1), top = 59 - h, rx = st === 1 ? sw * 1.9 : (s.capW ?? 17), ry = st === 1 ? sw * 1.7 : (s.capH ?? 10);
  part(x, tube([[50, 59, sw * 1.25], [50, 59 - h * 0.5, sw], [50, top + 1, sw * 0.85]], 0.4), stem, { fn: x => { if (s.ring && st === 2) part(x, ell(50, top + h * 0.34, sw * 1.5, 1.2), stem, { lw: 0.4 }); } });
  if (cap === 'honey') { part(x, ell(50, top - ry * 0.5, rx * 0.62, ry * 1.25), R, { fn: x => { const r = rng(9); for (let i = 0; i < 26; i++) part(x, ell(50 + (r() - 0.5) * rx, top - ry * 0.5 + (r() - 0.5) * ry * 2.2, 1.5, 2), [K.B[0], K.B[0], K.B[1], K.B[1], K.B[2], K.B[2]], { lw: 0.3, flat: true }); } }); return; }
  if (cap === 'funnel') { part(x, poly([[50 - sw, top + 4], [50 - rx, top - ry * 0.7], [50 - rx * 0.5, top - ry], [50, top - ry * 0.7], [50 + rx * 0.5, top - ry], [50 + rx, top - ry * 0.7], [50 + sw, top + 4]]), R, { fn: x => { for (let i = -5; i <= 5; i++) line(x, K.B[1], 0.45, 50 + i * sw * 0.2, top + 4, 50 + i * rx * 0.19, top - ry * 0.7); } }); return; }
  if (cap === 'cone') { part(x, poly([[50 - rx * 0.5, top + 3], [50 - rx * 0.2, top - ry * 1.6], [50 + rx * 0.2, top - ry * 1.6], [50 + rx * 0.5, top + 3]]), R); return; }
  // dome or flat cap, with gills showing underneath
  const flat = cap === 'flat' ? 0.55 : 1; if (st === 2) part(x, ell(50, top + 0.6, rx * 0.92, 2), K.BL, { lw: 0.4, fn: x => { for (let i = -8; i <= 8; i++) line(x, K.BL[1], 0.35, 50 + i * rx * 0.03, top, 50 + i * rx * 0.11, top + 2.4); } });
  part(x, poly([...arc(50, top + 0.4, rx, ry * flat, Math.PI, Math.PI * 2, 18), [50 + rx * 0.9, top + 1.6], [50 - rx * 0.9, top + 1.6]]), R, { fn: x => { if (s.spots) { const r = rng(4); for (let i = 0; i < (st === 1 ? 6 : 15); i++) dot(x, '#fbf6ea', 50 + (r() - 0.5) * rx * 1.7, top - r() * ry * flat * 0.9, 1 + r() * 0.8, 0.8 + r() * 0.5); } } });
}
/** Stalk growing from the head of an ant that grips a leaf. */
function antFungus(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), A = ramp('#5a2e1c'); leaf(x, GREEN, 18, 54, -0.12, 66, 9);
  part(x, ell(40, 46, 7, 4.4), A); part(x, ell(50, 46, 3.4, 3), A); part(x, ell(57, 45, 4.4, 3.8), A); for (let i = 0; i < 3; i++) { line(x, A[1], 0.9, 47 + i * 3, 47, 44 + i * 4, 53); }
  line(x, A[1], 0.6, 59, 43, 64, 39); dot(x, '#150c08', 58.5, 44.4, 0.7);
  if (st === 0) { const r = rng(2); x.globalAlpha = 0.8; for (let i = 0; i < 10; i++) dot(x, K.B[4], 36 + r() * 24, 43 + r() * 6, 0.6); x.globalAlpha = 1; return; }
  const h = st === 1 ? 10 : 24; part(x, tube([[56, 42, 1.3], [55, 42 - h * 0.5, 1], [57, 42 - h, 0.8]], 0.8), K.B);
  if (st === 2) part(x, ell(56.6, 42 - h * 0.66, 2.6, 3.6), K.A);
}

// ---------------- plants ----------------
function flower(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), G = GREEN, kind = s.kind as string;
  if (st === 0 && kind !== 'flytrap') { sprout(x, G, 8); return; }
  mound(x, 18); const h = (s.tall ?? 30) * (st === 1 ? 0.6 : 1), top = 59 - h, pr = (s.head ?? 8) * (st === 1 ? 0.55 : 1);
  if (kind === 'rose') { // a thorny bush with blooms
    const r = rng(8); for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.36, L = h * (0.7 + r() * 0.3), ex = 50 + Math.cos(a) * L, ey = 59 + Math.sin(a) * L; curve(x, G[1], 1.2, 50, 59, 50 + Math.cos(a) * L * 0.3, 59 + Math.sin(a) * L * 0.8, ex, ey);
      for (let k = 1; k < 4; k++) { const px = 50 + (ex - 50) * k / 4, py = 59 + (ey - 59) * k / 4; tri(x, '#6a3a2a', px, py, px + 1.6, py - 0.6, px + 0.4, py + 1); leaf(x, G, px, py, a + (k % 2 ? 1.2 : -1.2), 5, 1.8); }
      if (st === 2 || i % 2 === 0) { const q = st === 1 ? 1.6 : 3; part(x, ell(ex, ey, q, q), st === 1 ? G : K.B, { lw: 0.4 }); if (st === 2) { for (let k = 0; k < 5; k++) part(x, ell(ex + Math.cos(k * 1.26) * q, ey + Math.sin(k * 1.26) * q, q * 0.9, q * 0.7, k * 1.26), K.B, { lw: 0.35 }); dot(x, '#f0c838', ex, ey, 1.1); } } }
    return; }
  if (kind === 'lily') { // giant water lily: huge round pads with upturned rims, seen at an angle, and a big many-petalled flower
    const W = ramp('#3a7ea8'); part(x, ell(50, 50, 46, 10.5), W, { lw: 0.4, fn: x => { for (let i = 0; i < 6; i++) curve(x, W[4], 0.4, 10 + i * 13, 44 + (i % 3) * 5, 18 + i * 13, 43 + (i % 3) * 5, 26 + i * 13, 44 + (i % 3) * 5); } });
    const pad = (cx: number, cy: number, rx: number) => { const ry = rx * 0.3; part(x, ell(cx, cy, rx, ry), dark(G, 0.8), { lw: 0.45 }); part(x, ell(cx, cy - 1.6, rx, ry), G, { lw: 0.45, fn: x => { part(x, ell(cx, cy - 1.2, rx - 1.5, ry - 0.9), G.map(c => mix(c, '#ffffff', 0.12)), { line: false, flat: true }); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; line(x, G[1], 0.35, cx, cy - 1.6, cx + Math.cos(a) * rx, cy - 1.6 + Math.sin(a) * ry); } } }); };
    if (st === 1) { pad(34, 50, 13); pad(64, 52, 11); part(x, tube([[52, 47, 1], [52, 41, 1.4]], 1), G, { lw: 0.4 }); part(x, ell(52, 38.6, 2.6, 3.6), K.BL, { lw: 0.4 }); return; }
    pad(26, 47, 17); pad(74, 47, 18); pad(50, 54, 21);
    for (let ring = 0; ring < 3; ring++) { const n = 9 - ring * 2, L = 15 - ring * 3; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * (1.5 / n) * 2; leaf(x, ring === 2 ? K.BL : K.B, 50, 49, a, L, 2.9 - ring * 0.4); } } dot(x, '#f0c838', 50, 44.6, 2.4, 1.8); return; }
  if (kind === 'corpse') { // a tall spike rising from a frilled, dark red collar
    part(x, tube([[50, 59, 4], [50, 54, 3.4]], 0.4), G);
    part(x, poly([[50 - pr * 1.5, 54 - h * 0.34], [50 - pr * 1.1, 54], [50 + pr * 1.1, 54], [50 + pr * 1.5, 54 - h * 0.34], [50 + pr * 0.9, 54 - h * 0.26], [50 + pr * 0.4, 54 - h * 0.36], [50, 54 - h * 0.27], [50 - pr * 0.4, 54 - h * 0.36], [50 - pr * 0.9, 54 - h * 0.26]]), K.B, { fn: x => { for (let i = -6; i <= 6; i++) line(x, K.B[1], 0.4, 50 + i * pr * 0.17, 54, 50 + i * pr * 0.24, 54 - h * 0.34); } });
    if (st === 2) part(x, tube([[50, 54 - h * 0.2, pr * 0.42], [50, 54 - h * 0.6, pr * 0.36], [50, 54 - h, pr * 0.16]], 1), K.A); else part(x, tube([[50, 52, pr * 0.5], [50, 54 - h * 0.6, pr * 0.2]], 1), K.A); return; }
  if (kind === 'flytrap') { const n = st === 0 ? 2 : st === 1 ? 3 : 6; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.5, L = h * (0.75 + (i % 2) * 0.25), ex = 50 + Math.cos(a) * L, ey = 59 + Math.sin(a) * L; part(x, tube([[50, 59, 1.6], [(50 + ex) / 2, (59 + ey) / 2, 1.9], [ex, ey, 0.9]], 0.5), G);
      const q = pr * 0.62; for (const sgn of [-1, 1]) { const b = a + sgn * 0.42; part(x, poly(arc(ex + Math.cos(b) * q * 0.5, ey + Math.sin(b) * q * 0.5, q, q * 0.6, b - 1.5, b + 1.5).map(p => p)), sgn < 0 ? G : K.B, { lw: 0.4 }); for (let k = -3; k <= 3; k++) { const c = b + k * 0.42; line(x, G[4], 0.4, ex + Math.cos(b) * q * 0.5 + Math.cos(c) * q, ey + Math.sin(b) * q * 0.5 + Math.sin(c) * q * 0.6, ex + Math.cos(b) * q * 0.5 + Math.cos(c) * q * 1.4, ey + Math.sin(b) * q * 0.5 + Math.sin(c) * q * 0.9); } } }
    return; }
  // daisy type: dandelion (st 2 shows a seed clock beside the flower) and sunflower
  for (let i = 0; i < (kind === 'dandelion' ? 8 : 4); i++) kind === 'dandelion' ? leaf(x, G, 50, 58.6, Math.PI + 0.25 - i * (Math.PI + 0.5) / 7, 12 + (i % 2) * 3, 2) : leaf(x, G, 50, 59 - h * (0.25 + i * 0.16), i % 2 ? -0.5 : Math.PI + 0.5, 11, 4.2);
  curve(x, G[1], kind === 'sunflower' ? 2 : 1.1, 50, 59, 49, 59 - h * 0.5, 50, top + 2);
  if (st === 1) { part(x, ell(50, top, pr * 0.8, pr), G); tri(x, K.B[3], 50 - pr * 0.4, top - pr * 0.7, 50, top - pr * 1.5, 50 + pr * 0.4, top - pr * 0.7); return; }
  const n = kind === 'sunflower' ? 22 : 26; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; part(x, ell(50 + Math.cos(a) * pr * 0.9, top + Math.sin(a) * pr * 0.9, pr * 0.55, pr * 0.17, a), K.B, { lw: 0.3 }); }
  part(x, ell(50, top, pr * 0.56, pr * 0.56), kind === 'sunflower' ? ramp('#5a3a1c') : K.A, { fn: x => { const r = rng(6); for (let i = 0; i < 30; i++) dot(x, kind === 'sunflower' ? '#2e1c0c' : K.A[1], 50 + (r() - 0.5) * pr, top + (r() - 0.5) * pr, 0.4); } });
  if (kind === 'dandelion') { curve(x, G[1], 0.9, 53, 59, 62, 48, 66, 59 - h * 0.86); x.globalAlpha = 0.85; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, cx = 66, cy = 59 - h * 0.86; line(x, '#f4f2ea', 0.3, cx, cy, cx + Math.cos(a) * 5.5, cy + Math.sin(a) * 5.5); dot(x, '#ffffff', cx + Math.cos(a) * 5.5, cy + Math.sin(a) * 5.5, 0.7); } x.globalAlpha = 1; }
}
function tree(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), kind = s.kind as string, Bk = s.bark ? ramp(s.bark) : BARK, r = rng(11);
  if (st === 0) { sprout(x, K.B, kind === 'cactus' ? 4 : 9); if (kind === 'cactus') part(x, ell(50, 55, 3, 4.5), K.B); return; }
  mound(x, 22); const g = st === 1 ? 0.6 : 1, h = (s.tall ?? 46) * g, w = (s.trunkW ?? 4) * (st === 1 ? 0.7 : 1), top = 59 - h;
  const blob = (cx: number, cy: number, rx: number, ry: number) => part(x, ell(cx, cy, rx, ry), K.B, { fn: x => { for (let k = 0; k < rx * ry / 3; k++) dot(x, K.B[k % 2 ? 2 : 4], cx - rx + r() * rx * 2, cy - ry + r() * ry * 2, 1.1, 0.8); } });
  const trunk = (flare = 1.3, tip = 0.6) => part(x, tube([[50, 59, w * flare], [50, 59 - h * 0.45, w], [50, top + 2, w * tip]], 0.4), Bk, { fn: x => { for (let i = 0; i < 10; i++) line(x, Bk[1], 0.5, 50 - w + (i * 1.9) % (w * 2), 58 - i * h / 10, 50 - w + (i * 1.9) % (w * 2), 55 - i * h / 10); } });
  switch (kind) {
    case 'cactus': { const col = (cx: number, y0: number, y1: number, cw: number) => part(x, tube([[cx, y0, cw], [cx, (y0 + y1) / 2, cw], [cx, y1, cw * 0.9]], 1, 0.3), K.B, { fn: x => { for (let i = -2; i <= 2; i++) line(x, K.B[1], 0.45, cx + i * cw * 0.4, y0, cx + i * cw * 0.4, y1); for (let yy = y1 + 2; yy < y0; yy += 3) { line(x, '#f4f0dc', 0.3, cx - cw, yy, cx - cw - 1.3, yy - 0.8); line(x, '#f4f0dc', 0.3, cx + cw, yy, cx + cw + 1.3, yy - 0.8); } } });
      col(50, 59, top, w); if (st === 2) { part(x, tube([[50, 59 - h * 0.4, w * 0.6], [38, 59 - h * 0.4, w * 0.6], [37, 59 - h * 0.75, w * 0.6]], 1), K.B); part(x, tube([[50, 59 - h * 0.55, w * 0.6], [62, 59 - h * 0.55, w * 0.6], [63, 59 - h * 0.88, w * 0.6]], 1), K.B); dot(x, '#f6f0e0', 50, top - 0.6, 1.6, 1.1); } return; }
    case 'bamboo': { const n = st === 1 ? 3 : 6; for (let i = 0; i < n; i++) { const cx = 50 + (i - (n - 1) / 2) * 6.2, hh = h * (0.75 + ((i * 7) % 5) / 16); part(x, tube([[cx, 59, 1.5], [cx + 0.6, 59 - hh, 1.2]], 0.5), K.B, { fn: x => { for (let yy = 56; yy > 59 - hh; yy -= 5.5) line(x, K.B[0], 0.5, cx - 2, yy, cx + 2, yy); } }); for (let k = 0; k < 5; k++) leaf(x, K.A, cx + 0.5, 59 - hh * (0.5 + k * 0.11), k % 2 ? -0.5 : Math.PI + 0.5, 7, 1.1); } return; }
    case 'kelp': { const n = st === 1 ? 2 : 4; for (let i = 0; i < n; i++) { const cx = 50 + (i - (n - 1) / 2) * 9; const P: Pt[] = []; for (let k = 0; k <= 8; k++) P.push([cx + Math.sin(k * 0.9 + i) * 3.2, 59 - h * k / 8]); for (let k = 1; k < 9; k++) { const [px, py] = P[k]; dot(x, K.A[4], px + (k % 2 ? 1.8 : -1.8), py, 1.1); leaf(x, K.B, px, py, k % 2 ? -0.35 : Math.PI + 0.35, 9, 1.8); } for (let k = 0; k < 8; k++) line(x, K.B[1], 1.1, P[k][0], P[k][1], P[k + 1][0], P[k + 1][1]); } return; }
    case 'moss': { for (let i = 0; i < (st === 1 ? 9 : 20); i++) { const cx = 30 + r() * 40, hh = (4 + r() * 7) * g; line(x, K.B[2], 1, cx, 59, cx, 59 - hh); for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.6; line(x, K.B[k % 2 ? 4 : 3], 0.8, cx, 59 - hh, cx + Math.cos(a) * 2.4, 59 - hh + Math.sin(a) * 2.4); } } if (st === 2) for (let i = 0; i < 5; i++) { const cx = 34 + i * 8; line(x, K.A[2], 0.4, cx, 52, cx, 45); dot(x, K.A[2], cx, 44.4, 0.9); } return; }
    case 'palm': case 'cycad': { trunk(kind === 'cycad' ? 1.5 : 1.25, 0.8); const n = st === 1 ? 6 : 10, L = (s.frond ?? 22) * g; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * (2.6 / n), ex = 50 + Math.cos(a) * L, ey = top + Math.sin(a) * L * 0.6 + Math.abs(i - (n - 1) / 2) * 1.6 * g; curve(x, K.B[1], 1, 50, top + 1, (50 + ex) / 2, top - L * 0.4, ex, ey); for (let k = 2; k <= 9; k++) { const t = k / 9, px = 50 + (ex - 50) * t, py = top + 1 + (ey - top - 1) * t - Math.sin(t * Math.PI) * L * 0.2; line(x, K.B[k % 2 ? 3 : 4], 0.7, px, py, px - 1.4, py + 3.4 * g); line(x, K.B[2], 0.7, px, py, px + 1.6, py + 3 * g); } }
      if (kind === 'palm' && st === 2) for (const [dx, dy] of [[-2.4, 3], [2, 3.6], [0, 5]]) part(x, ell(50 + dx, top + dy, 2.2, 2.4), ramp('#6a4a2a'), { lw: 0.4 }); if (kind === 'cycad' && st === 2) part(x, ell(50, top - 1, 3, 4), ramp('#c89a4a'), { lw: 0.4 }); return; }
    case 'conifer': { trunk(1.5, 0.5); const tiers = st === 1 ? 3 : 6; for (let t = 0; t < tiers; t++) { const cy = top + 3 + t * (h * 0.5) / tiers, half = (5 + t * (s.spread ?? 3.2)) * g; part(x, poly([[50 - half, cy + 4 * g], [50 - half * 0.6, cy], [50, cy - 5 * g], [50 + half * 0.6, cy], [50 + half, cy + 4 * g], [50, cy + 2.4 * g]]), K.B, { fn: x => { for (let k = 0; k < half * 1.6; k++) dot(x, K.B[k % 2 ? 2 : 4], 50 - half + r() * half * 2, cy - 3 + r() * 6, 0.9, 0.6); } }); } return; }
    case 'umbrella': { trunk(1.3, 0.7); for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.36; line(x, Bk[2], 1.4, 50, top + 12 * g, 50 + Math.cos(a) * 13 * g, top + 12 * g + Math.sin(a) * 12 * g); } blob(50, top + 2, 20 * g, 6 * g); blob(40, top + 5, 9 * g, 4 * g); blob(61, top + 5, 9 * g, 4 * g); return; }
    case 'bottle': { part(x, tube([[50, 59, w * 1.2], [50, 59 - h * 0.5, w * 1.05], [50, top + 6, w * 0.6]], 0.4), Bk, { fn: x => { for (let i = -3; i <= 3; i++) line(x, Bk[1], 0.5, 50 + i * w * 0.3, 59, 50 + i * w * 0.16, top + 6); } });
      for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i - 3.5) * 0.36, L = 15 * g, ex = 50 + Math.cos(a) * L, ey = top + 6 + Math.sin(a) * L; part(x, tube([[50 + Math.cos(a) * w * 0.4, top + 7, 1.6], [ex, ey, 0.8]], 0.6), Bk); if (st === 2) for (let k = 0; k < 3; k++) blob(ex + (k - 1) * 2.6, ey - 1.4, 2.8, 2); } return; }
    case 'fan': { trunk(1.3, 0.6); for (let i = 0; i < (st === 1 ? 4 : 8); i++) { const a = -Math.PI / 2 + (i - 3.5) * 0.4, L = h * 0.36, bx = 50, by = top + h * 0.3 - i * 0.6, ex = bx + Math.cos(a) * L, ey = by + Math.sin(a) * L; line(x, Bk[2], 1.1, bx, by, ex, ey); for (let k = 1; k <= 4; k++) { const px = bx + (ex - bx) * k / 4, py = by + (ey - by) * k / 4; part(x, poly([[px, py + 2], [px - 2.6, py - 1.6], [px - 0.4, py - 0.6], [px, py - 2], [px + 0.4, py - 0.6], [px + 2.6, py - 1.6]]), K.B, { lw: 0.3 }); } } return; }
    default: { // broad crown: oak
      trunk(1.5, 0.75); for (const [dx, dy, tw] of [[-11, -h * 0.5, 1.8], [12, -h * 0.56, 1.7], [-5, -h * 0.72, 1.4]] as const) part(x, tube([[50, 59 + dy * 0.8, tw], [50 + dx, 59 + dy, tw * 0.6]], 0.6), Bk);
      const cw = (s.crown ?? 22) * g; blob(50 - cw * 0.5, top + h * 0.34, cw * 0.62, h * 0.2); blob(50 + cw * 0.5, top + h * 0.32, cw * 0.62, h * 0.2); blob(50, top + h * 0.16, cw * 0.86, h * 0.24); if (st === 2 && s.acorns) for (let i = 0; i < 5; i++) dot(x, '#a8783a', 36 + i * 7, top + h * 0.42 + (i % 2) * 2, 1, 1.3); } }
}

// ---------------- soft-bodied sea animals ----------------
function jelly(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s);
  if (st === 0) { part(x, ell(50, 58, 12, 3), ramp('#7a7468')); part(x, tube([[50, 57, 2.4], [50, 49, 1.8], [50, 45, 2.6]], 0.5), K.B); for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i - 3.5) * 0.3; curve(x, K.B[4], 0.6, 50, 45, 50 + Math.cos(a) * 4, 42, 50 + Math.cos(a) * 7, 45 + Math.sin(a) * 9); } return; }
  if (st === 1) { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; part(x, tubeLoop([[40, 40], [40 + Math.cos(a - 0.2) * 9, 40 + Math.sin(a - 0.2) * 9], [40 + Math.cos(a) * 12, 40 + Math.sin(a) * 12], [40 + Math.cos(a + 0.2) * 9, 40 + Math.sin(a + 0.2) * 9]]), K.B, { lw: 0.4 }); } part(x, ell(40, 40, 4.4, 4.4), K.BL); return; }
  if (s.box) { // box jellyfish: a tall, square, see-through bell with a clump of long tentacles at each corner
    for (const cx of [33, 44, 56, 67]) for (let i = 0; i < 5; i++) { const px = cx + (i - 2) * 0.9; curve(x, K.A[3], 0.4, px, 34, px + Math.sin(i + cx) * 3, 44, px + Math.cos(i * 1.7 + cx) * 4, 57 + (i % 3)); }
    for (const cx of [33, 44, 56, 67]) part(x, tube([[cx, 31, 1.6], [cx, 35.5, 1.3]], 0.6), K.B, { lw: 0.35 });
    x.globalAlpha = 0.86; part(x, tubeLoop([[30, 32.6], [29.4, 16], [34, 9.6], [50, 8], [66, 9.6], [70.6, 16], [70, 32.6], [60, 33.4], [50, 32.4], [40, 33.4]]), K.B, { fn: x => { x.globalAlpha = 0.5; for (const px of [40, 50, 60]) stroke(x, K.BL[4], 0.5, [[px, 9], [px + (px - 50) * 0.06, 20], [px, 32]], 0.3); x.strokeStyle = K.A[3]; x.lineWidth = 0.9; x.globalAlpha = 0.7; x.beginPath(); x.moveTo(40, 22); x.lineTo(44, 16); x.lineTo(56, 16); x.lineTo(60, 22); x.lineTo(56, 27); x.lineTo(44, 27); x.closePath(); x.stroke(); dot(x, K.A[2], 50, 21.6, 3, 2.2); } }); x.globalAlpha = 1; return; }
  for (let i = 0; i < 22; i++) { const px = 29 + i * 2; curve(x, K.B[4], 0.35, px, 36, px + Math.sin(i) * 2.4, 46, px + Math.cos(i * 1.7) * 3, 56 + (i % 3)); }
  for (let i = 0; i < 4; i++) part(x, tube([[44 + i * 4, 35, 1.8], [43 + i * 4.6, 43, 1.5], [45 + i * 3.6, 50, 0.7]], 0.8), K.BL, { lw: 0.35 });
  x.globalAlpha = 0.9; part(x, poly([...arc(50, 36, 22, 17, Math.PI, Math.PI * 2, 18), [70, 37.5], [64, 36.4], [57, 37.6], [50, 36.4], [43, 37.6], [36, 36.4], [30, 37.5]]), K.B, { fn: x => { for (const dx of [-5, 5]) for (const dy of [-9, -3]) { x.strokeStyle = K.A[3]; x.lineWidth = 1.2; x.beginPath(); x.ellipse(50 + dx, 36 + dy, 3.6, 2.4, 0, 0, 7); x.stroke(); } } }); x.globalAlpha = 1;
}
function squid(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), oct = s.kind === 'octopus', g = [0.6, 0.8, 1][st];
  if (oct) { for (let i = 0; i < 8; i++) { const bx = 40 + i * 2.6, L = (20 + (i % 3) * 5) * g, dir = i < 4 ? -1 : 1, ex = bx + dir * L * (0.4 + (i % 4) * 0.22); part(x, tube([[bx, 46, 3.2 * g], [(bx + ex) / 2, 57, 2.4 * g], [ex, 58 - (i % 2) * 3, 1.5 * g], [ex + dir * 3, 53 - (i % 2) * 2, 0.7 * g]], 1), i % 2 ? K.B : K.D, { fn: x => { for (let k = 0; k < 6; k++) dot(x, K.BL[4], bx + (ex - bx) * k / 6, 49 + k * 1.6, 0.6); } }); }
    part(x, ell(48, 34 + (1 - g) * 10, 15 * g, 13 * g, -0.3), K.B, { fn: x => { const r = rng(4); for (let i = 0; i < 20; i++) dot(x, K.A[2], 36 + r() * 24, 24 + r() * 22, 0.8); } }); part(x, ell(56, 45, 6 * g, 4.4 * g), K.B); eye(x, 58, 43.6, 2 * K.er, K.B[0], '#e8c050'); return; }
  // squid, swimming to the right with its arms trailing
  if (s.stout) { // colossal squid: a heavy barrel body, huge rounded fins, short thick arms with hooks and a great eye
    const L = 40 * g, cy = 38; for (let i = 0; i < 8; i++) part(x, tube([[60, cy + (i - 3.5) * 1.3, 1.9], [69 + (i % 3), cy + (i - 3.5) * 2.5, 1.4], [75 + (i % 2) * 2.4, cy + (i - 3.5) * 3.3, 0.6]].map(p => [50 + (p[0] - 50) * g + (1 - g) * 6, p[1], p[2] * g] as [number, number, number]), 1), i % 2 ? K.B : K.D, { lw: 0.35, fn: x => { for (let k = 0; k < 4; k++) dot(x, '#f4ecd8', 63 + k * 3, cy + (i - 3.5) * (1.6 + k * 0.4), 0.4 * g); } });
    for (const sg of [-1, 1]) part(x, tube([[60, cy + sg * 2.4, 1.1 * g], [74 * g + (1 - g) * 56, cy + sg * 9, 0.8 * g], [84 * g + (1 - g) * 60, cy + sg * 7.4, 2.6 * g]], 1), K.B, { lw: 0.35 });
    part(x, tubeLoop([[62 - L, cy], [62 - L * 0.96, cy - 11 * g], [62 - L * 0.7, cy - 15 * g], [62 - L * 0.44, cy - 8 * g], [62 - L * 0.44, cy + 8 * g], [62 - L * 0.7, cy + 15 * g], [62 - L * 0.96, cy + 11 * g]]), K.A, { lw: 0.4 });
    part(x, tube([[62 - L, cy, 1.6], [62 - L * 0.72, cy, 7.4 * g], [62 - L * 0.3, cy, 9.6 * g], [60, cy, 6.6 * g]], 0.5), K.B, { fn: x => { const r = rng(4); for (let i = 0; i < 30; i++) dot(x, K.A[2], 62 - r() * L, cy - 8 + r() * 16, 0.8); x.globalAlpha = 0.5; dot(x, K.BL[3], 62 - L * 0.4, cy + 6 * g, L * 0.36, 2.4 * g); x.globalAlpha = 1; } });
    part(x, ell(61, cy, 4.6 * g, 5 * g), K.B); eye(x, 61.5, cy - 0.6, 3.6 * K.er * g, K.B[0], '#e8d880'); return; }
  const L = 44 * g, cy = 38; for (let i = 0; i < 8; i++) part(x, tube([[62, cy + (i - 3.5) * 0.9, 1.3], [72 + (i % 3), cy + (i - 3.5) * 2, 1], [80 + (i % 2) * 3, cy + (i - 3.5) * 2.6, 0.5]].map(p => [50 + (p[0] - 50) * g + (1 - g) * 6, p[1], p[2] * g] as [number, number, number]), 1), i % 2 ? K.B : K.D, { lw: 0.35 });
  for (const sg of [-1, 1]) part(x, tube([[60, cy + sg * 2, 0.9 * g], [78 * g + (1 - g) * 56, cy + sg * 7, 0.6 * g], [92 * g + (1 - g) * 60, cy + sg * 5, 1.9 * g]], 1), K.B, { lw: 0.35 });
  part(x, poly([[62 - L, cy], [62 - L * 0.8, cy - 9 * g], [62 - L * 0.55, cy - 4 * g], [62 - L * 0.8, cy + 9 * g]]), K.A, { lw: 0.4 });
  part(x, tube([[62 - L, cy, 0.8], [62 - L * 0.7, cy, 5 * g], [62 - L * 0.25, cy, 6.4 * g], [60, cy, 5 * g]], 0.5), K.B, { fn: x => { const r = rng(4); for (let i = 0; i < 26; i++) dot(x, K.A[2], 62 - r() * L, cy - 5 + r() * 10, 0.6); } });
  eye(x, 60, cy - 1, 2.6 * g * K.er, K.B[0], '#e8e0c0');
}
function ray(x: Ctx, st: number, s: Spec) { // manta seen from above and a little in front, gliding to the right
  const K = kit(st, s); curve(x, K.B[1], 0.9, 30, 37, 16, 40, 4, 46);
  part(x, tubeLoop([[84, 36], [74, 28], [60, 16], [50, 5], [44, 6], [42, 18], [32, 33], [30, 37], [34, 42], [44, 50], [48, 59], [54, 59], [62, 50], [76, 43]]), K.B, { fn: x => {
    part(x, tubeLoop([[46, 46], [62, 44], [78, 40], [76, 43], [62, 50], [54, 59], [48, 59]]), K.BL, { line: false, flat: true });
    x.globalAlpha = 0.8; part(x, tubeLoop([[66, 26], [72, 30], [66, 33], [58, 28]]), K.BL, { line: false, flat: true }); part(x, tubeLoop([[40, 20], [46, 14], [50, 22], [44, 30]]), K.A, { line: false, flat: true }); x.globalAlpha = 1;
    for (let i = 0; i < 5; i++) line(x, K.BL[1], 0.4, 58 + i * 2, 45.4 - i * 0.3, 57 + i * 2, 48.6 - i * 0.5); curve(x, K.B[1], 0.5, 36, 37, 56, 34, 78, 36); } });
  part(x, tubeLoop([[80, 31], [88, 27], [91, 29], [88, 33], [83, 35]]), K.B, { lw: 0.45 }); part(x, tubeLoop([[80, 41], [88, 42], [91, 40], [88, 37.6], [83, 37.6]]), K.D, { lw: 0.45 });
  dot(x, '#14100c', 85.6, 35.6, 2.2, 1.3); eye(x, 79, 31.6, 1.4 * K.er, K.B[0], '#2a2018');
}
function seahorse(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s); const P: [number, number, number][] = [[58, 20, 4.2], [54, 27, 5], [52, 35, 6.2], [54, 43, 5], [56, 49, 3.4], [54, 55, 2.3], [49, 57, 1.7], [46, 53, 1.3], [49, 50, 0.9]];
  part(x, poly([[49, 32], [43, 30], [41, 36], [44, 41], [49, 40]]), K.A, { lw: 0.4, fn: x => { for (let i = 0; i < 5; i++) line(x, K.A[1], 0.35, 49, 33 + i * 1.6, 42, 31 + i * 2.2); } });
  part(x, tube(P, 1), K.B, { fn: x => { for (let i = 0; i < 14; i++) line(x, K.B[1], 0.5, 44, 24 + i * 2.5, 64, 23 + i * 2.5); } });
  part(x, tubeLoop([[56, 16], [60, 13], [65, 15], [67, 19], [64, 23], [58, 23]]), K.B); part(x, tube([[65, 19, 1.7], [73, 21, 1.2], [76, 21.4, 1.3]], 0.6), K.B);
  for (const [dx, dy] of [[57, 13], [60, 11.4], [63, 12.4]]) tri(x, K.B[2], dx - 1, dy + 1.6, dx, dy - 1.6, dx + 1, dy + 1.6); eye(x, 62.4, 17.6, 1.6 * K.er, K.B[0], '#e8c050');
}
function reefFish(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), d = s.deep ?? 11, L = s.len ?? 24, cx = 50, cy = 40;
  part(x, poly([[cx - L, cy], [cx - L - 9, cy - d * 0.8], [cx - L - 6, cy], [cx - L - 9, cy + d * 0.8]]), K.A, { lw: 0.4 });
  part(x, poly([[cx - L * 0.4, cy - d * 0.9], [cx - L * 0.2, cy - d * 1.5], [cx + L * 0.4, cy - d * 1.3], [cx + L * 0.5, cy - d * 0.7]]), K.A, { lw: 0.4 }); part(x, poly([[cx - L * 0.3, cy + d * 0.9], [cx - L * 0.1, cy + d * 1.4], [cx + L * 0.2, cy + d * 0.9]]), K.A, { lw: 0.4 });
  part(x, ell(cx, cy, L, d), K.B, { fn: x => { if (s.bands) for (const bx of [-0.62, -0.05, 0.5]) { part(x, tube([[cx + bx * L, cy - d, 2.6], [cx + bx * L + 1.5, cy, 3.2], [cx + bx * L, cy + d, 2.6]]), WHITE, { line: false, flat: true }); } if (s.belly) part(x, ell(cx + 2, cy + d * 0.7, L * 0.8, d * 0.5), ramp(s.belly), { line: false, flat: true }); if (s.speck) { const r = rng(5); for (let i = 0; i < 40; i++) dot(x, K.B[5], cx - L + r() * L * 2, cy - d + r() * d * 1.2, 0.45); } } });
  part(x, poly([[cx + L * 0.2, cy + 1], [cx + L * 0.02, cy + d * 0.55], [cx + L * 0.34, cy + d * 0.3]]), K.A, { lw: 0.35 });
  if (s.teeth) { line(x, K.B[0], 0.7, cx + L * 0.72, cy + d * 0.34, cx + L * 0.98, cy + d * 0.16); for (let i = 0; i < 5; i++) tri(x, '#fbf8ee', cx + L * (0.74 + i * 0.05), cy + d * 0.33 - i * 0.4, cx + L * (0.765 + i * 0.05), cy + d * 0.33 - i * 0.4 - 1.9, cx + L * (0.79 + i * 0.05), cy + d * 0.31 - i * 0.4); }
  eye(x, cx + L * 0.66, cy - d * 0.24, 2.1 * K.er, K.B[0], s.iris ?? '#e8c050');
}
function horseshoe(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s); line(x, K.B[1], 1.5, 34, 55, 8, 57); for (let i = 0; i < 4; i++) line(x, K.D[2], 1, 50 + i * 5, 55, 48 + i * 6, 60);
  part(x, poly([[30, 57], [34, 50], [44, 48], [48, 57]]), K.D, { fn: x => { for (let i = 0; i < 6; i++) tri(x, K.D[1], 32 + i * 2.4, 57, 31.4 + i * 2.4, 59.6, 33.4 + i * 2.4, 57); } });
  part(x, poly([...arc(62, 57, 21, 17, Math.PI, Math.PI * 2, 16), [83, 58.4], [41, 58.4]]), K.B, { fn: x => { curve(x, K.B[1], 0.6, 46, 56, 60, 38, 80, 54); curve(x, K.B[4], 0.5, 50, 57, 62, 46, 76, 57); } }); eye(x, 70, 48, 1.3, K.B[0], '#1a1410');
}

// ---------------- insects and spiders ----------------
function insect(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), kind = s.kind as string, meta = s.meta !== false;
  if (meta && st === 0) { // grub or caterpillar on a leaf
    leaf(x, GREEN, 18, 55, -0.06, 64, 8); const n = 9; for (let i = 0; i < n; i++) part(x, ell(32 + i * 4.4, 47 - Math.sin(i * 0.7) * 1.6, 3.2, kind === 'butterfly' ? 4.4 : 3.8), i === n - 1 ? K.D : (s.grub ? ramp(s.grub) : K.B), { lw: 0.4, fn: x => { if (kind === 'butterfly') { line(x, '#1c1610', 0.7, 31 + i * 4.4, 43, 31 + i * 4.4, 51); line(x, '#f0d040', 0.7, 33 + i * 4.4, 43, 33 + i * 4.4, 51); } } });
    for (let i = 0; i < n - 1; i++) line(x, '#2a2018', 0.5, 32 + i * 4.4, 50.6, 32 + i * 4.4, 52.6); dot(x, '#120c08', 68.6, 46, 0.7); if (kind === 'butterfly') { line(x, '#1c1610', 0.5, 68, 43, 71, 39); line(x, '#1c1610', 0.5, 33, 43, 30, 39); } return; }
  if (meta && st === 1) { // pupa or chrysalis
    if (kind === 'butterfly') { part(x, tube([[20, 18, 1.6], [80, 16, 1.4]], 1), BARK); line(x, '#2a2018', 0.6, 50, 18, 50, 22); part(x, tube([[50, 22, 2.2], [50, 28, 6], [50, 38, 5], [50, 46, 1.4]], 0.9), ramp(s.pupa ?? '#7ab86a'), { fn: x => { for (let i = 0; i < 7; i++) dot(x, '#f0d040', 46 + i * 1.3, 26.4, 0.5); } }); return; }
    leaf(x, GREEN, 22, 56, -0.06, 56, 7); part(x, ell(50, 47, 13, 6.4), ramp(s.pupa ?? '#d8c08a'), { fn: x => { for (let i = 0; i < 6; i++) curve(x, '#8a6a3a', 0.5, 40 + i * 4, 41, 42 + i * 4, 47, 40 + i * 4, 53); } }); return; }
  const g = meta ? 1 : [0.7, 0.85, 1][st];
  if (kind === 'butterfly') { for (const [sg, R] of [[-1, K.D], [1, K.B]] as const) { const wing = (pts: Pt[]) => part(x, tubeLoop(pts.map(p => [50 + p[0] * sg * (sg < 0 ? 0.55 : 1) + (sg < 0 ? -2 : 0), p[1]] as Pt)), R, { fn: x => { for (let i = 0; i < pts.length; i++) line(x, '#1c1610', 0.6, 50, 40, 50 + pts[i][0] * sg * (sg < 0 ? 0.55 : 1), pts[i][1]); } });
      wing([[2, 38], [10, 12], [30, 8], [38, 18], [30, 34], [8, 40]]); wing([[2, 41], [24, 38], [30, 48], [22, 58], [8, 54]]); }
    x.strokeStyle = '#1c1610'; x.lineWidth = 2; for (const P of [[52, 38, 60, 12, 80, 8, 88, 18, 80, 34, 58, 40], [52, 41, 74, 38, 80, 48, 72, 58, 58, 54]]) { x.globalAlpha = 0.85; x.beginPath(); x.moveTo(P[0], P[1]); for (let i = 2; i < P.length; i += 2) x.lineTo(P[i], P[i + 1]); x.closePath(); x.stroke(); } x.globalAlpha = 1;
    { const r = rng(3); for (let i = 0; i < 22; i++) dot(x, '#fbf8ee', 70 + r() * 18, 10 + r() * 46, 0.6); }
    part(x, tube([[50, 30, 1.7], [50, 40, 2.1], [50, 54, 1.1]], 1), ramp('#2a2018')); curve(x, '#1c1610', 0.5, 50, 30, 47, 24, 44, 21); curve(x, '#1c1610', 0.5, 50, 30, 53, 24, 56, 21); return; }
  if (kind === 'mantis') { for (let i = 0; i < 2; i++) { line(x, K.D[2], 1.1 * g, 40 + i * 6, 46, 34 + i * 10, 59); line(x, K.D[2], 1.1 * g, 44 + i * 6, 46, 46 + i * 9, 59); }
    part(x, tube([[22, 50, 1.5], [36, 47, 4 * g], [48, 45, 3 * g]], 1), K.B, { fn: x => line(x, K.B[1], 0.5, 22, 49, 48, 44) }); part(x, tube([[47, 45, 2.2 * g], [58, 32, 1.7 * g], [62, 24, 1.5 * g]], 0.8), K.B);
    part(x, tube([[58, 32, 1.5 * g], [68, 36, 1.6 * g], [70, 30, 1.2 * g], [64, 27, 0.8 * g]], 1), K.B, { fn: x => { for (let i = 0; i < 5; i++) line(x, K.B[0], 0.4, 66 + i, 34 - i, 67.4 + i, 35.4 - i); } });
    part(x, poly([[59, 23], [62, 19], [67, 20], [66, 25], [62, 26.4]]), K.B); eye(x, 65, 21.6, 1.6 * K.er, K.B[0], '#d8e070'); curve(x, K.B[1], 0.4, 62, 19, 60, 13, 56, 10); return; }
  // six-legged insect, side view: ladybird, stag beetle, firefly, bee
  const cy = 46, long = kind === 'bee' || kind === 'firefly'; for (let i = 0; i < 3; i++) { const bx = 44 + i * 6; line(x, '#1c1610', 1.1, bx, cy + 3, bx - 3 + i * 3, cy + 9); line(x, '#1c1610', 1.1, bx - 3 + i * 3, cy + 9, bx - 5 + i * 4.4, 59.6); }
  if (kind === 'bee') { x.globalAlpha = 0.6; part(x, ell(46, cy - 11, 11, 4.4, -0.5), ramp('#dce8f0'), { lw: 0.4 }); part(x, ell(52, cy - 12, 9, 3.6, -0.9), ramp('#dce8f0'), { lw: 0.4 }); x.globalAlpha = 1; }
  if (long) { part(x, ell(40, cy, 13, 6.4), K.B, { fn: x => { if (kind === 'bee') for (let i = 0; i < 4; i++) part(x, tube([[30 + i * 6, cy - 8, 1.5], [30 + i * 6, cy + 8, 1.5]]), ramp('#1c1610'), { line: false, flat: true }); if (kind === 'firefly') { part(x, ell(31, cy + 1, 5, 6), ramp('#e8f060'), { line: false, flat: true }); } } }); if (kind === 'firefly') { x.globalAlpha = 0.35; dot(x, '#f4ff80', 30, cy + 2, 9); x.globalAlpha = 1; part(x, ell(43, cy - 2.4, 12, 4.6), K.D, { lw: 0.4 }); }
    part(x, ell(56, cy - 0.6, 6, 5.6), kind === 'bee' ? ramp('#c89a2a') : K.A); part(x, ell(64, cy, 4.2, 4.4), ramp('#1c1610')); if (kind === 'bee') tri(x, '#1c1610', 27, cy, 23.4, cy + 1, 27, cy + 2); }
  else { const dome = kind === 'ladybird' ? 12 : 9; part(x, poly([...arc(46, cy + 4, 15, dome, Math.PI, Math.PI * 2, 16), [61, cy + 5.6], [31, cy + 5.6]]), K.B, { fn: x => { if (s.spots) for (const [dx, dy, q] of [[-8, -3, 2.2], [-1, -8, 2.4], [7, -4, 2.2], [-4, 2, 1.6], [4, 2, 1.6]]) dot(x, '#15100c', 46 + dx, cy + dy, q, q * 0.9); else for (let i = 0; i < 5; i++) line(x, K.B[1], 0.45, 34 + i * 6, cy - 4, 33 + i * 6, cy + 5); } });
    part(x, ell(63, cy + 1, 4.6, 4.8), kind === 'ladybird' ? ramp('#1c1610') : K.D); part(x, ell(69, cy + 1.6, 3.4, 3.4), ramp('#1c1610')); if (kind === 'ladybird') { dot(x, '#f6f2e6', 62, cy - 1, 1.2); }
    if (kind === 'stag') for (const sg of [-1, 1]) part(x, tube([[71, cy + 1 + sg, 1.3], [79, cy - 2 + sg * 3, 1.5], [86, cy - 1 + sg, 0.9], [84, cy + 1, 0.6]], 1), K.A, { lw: 0.4 }); }
  const hx = long ? 66 : 71; curve(x, '#1c1610', 0.5, hx, cy - 2, hx + 4, cy - 8, hx + 8, cy - 9); dot(x, '#f4f0e0', hx, cy - 0.4, 0.8);
}
function spider(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), hairy = !!s.hairy, lw = hairy ? 2.4 : 1.2, cx = 50, cy = 44;
  for (let i = 0; i < 4; i++) for (const sg of [-1, 1]) { const a = (0.35 + i * 0.36) * sg, kx = cx + sg * (9 + i * 3) + (sg > 0 ? 6 : -4), ky = cy - 9 + i * 1.4, fx = cx + sg * (20 + i * 5) + (sg > 0 ? 4 : -2), fy = 59.6 - (i === 3 ? 0 : 0); void a;
    part(x, tube([[cx + sg * 4 + 3, cy, lw], [kx, ky, lw * 0.9], [fx, fy, lw * 0.5]], 1), (i + (sg > 0 ? 1 : 0)) % 2 ? K.B : K.D, { lw: 0.35, fn: x => { if (s.bands) for (let k = 1; k < 4; k++) dot(x, K.A[3], kx + (fx - kx) * k / 4, ky + (fy - ky) * k / 4, lw); } }); }
  part(x, ell(cx - 7, cy - 1, hairy ? 11 : 10, hairy ? 9 : 9.6), K.B, { fn: x => { if (s.cross) { for (let i = 0; i < 5; i++) { dot(x, '#f4f0e0', cx - 13 + i * 3, cy - 1, 0.9); dot(x, '#f4f0e0', cx - 7, cy - 7 + i * 3, 0.9); } } if (hairy) { const r = rng(7); for (let i = 0; i < 40; i++) { const px = cx - 17 + r() * 20, py = cy - 9 + r() * 16; line(x, K.B[1], 0.4, px, py, px - 1.4, py - 1.4); } } } });
  part(x, ell(cx + 7, cy, 7, 6), hairy ? K.A : K.D); for (let i = 0; i < 4; i++) dot(x, '#0c0806', cx + 10 + (i % 2) * 2.2, cy - 2.6 + (i > 1 ? 1.8 : 0), 0.7); for (const sg of [-1, 1]) part(x, tube([[cx + 12, cy + sg * 1.6, 1.3], [cx + 17, cy + 3 + sg, 0.9]], 1), K.D, { lw: 0.3 });
}

// ---------------- odd vertebrates ----------------
function frog(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s);
  if (st === 0) { part(x, tube([[26, 44, 0.8], [36, 46, 2.6], [46, 44, 4.4]], 0.4), K.D, { lw: 0.4 }); part(x, ell(56, 44, 10, 7.4), K.B); eye(x, 61, 42, 1.6, K.B[0], '#e8c050'); return; }
  if (st === 1) part(x, tube([[22, 56, 0.8], [30, 55, 2.4], [38, 52, 3.4]], 0.4), K.D, { lw: 0.4 });
  part(x, tube([[38, 50, 4.6], [30, 57, 3.6], [40, 58.6, 2.6], [50, 59, 1.6]], 1), K.D, { lw: 0.4 });
  part(x, tubeLoop([[34, 52], [40, 40], [54, 33], [68, 32], [76, 38], [74, 46], [62, 54], [44, 58]]), K.B, { fn: x => { part(x, tubeLoop([[44, 56], [56, 50], [72, 44], [74, 47], [62, 55], [46, 59]]), K.BL, { line: false, flat: true }); const r = rng(5); for (let i = 0; i < 12; i++) dot(x, K.A[2], 38 + r() * 30, 36 + r() * 12, 1.2, 0.9); } });
  part(x, tube([[60, 50, 2.6], [64, 57, 1.9], [70, 59, 1.4]], 1), K.B, { lw: 0.4 }); part(x, ell(67, 31.4, 3.6, 3.4), K.B); eye(x, 67.6, 31, 2.3 * K.er, K.B[0], '#d8b040'); dot(x, K.A[2], 59, 39, 2.4, 2.2); line(x, K.B[0], 0.5, 66, 42, 76, 40);
}
function penguin(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), chick = st === 0, Bk = chick ? ramp('#9a9a98') : K.B;
  part(x, tube([[50, 57, 2], [58, 59, 1.8]], 1), ramp('#3a3430'), { lw: 0.4 }); part(x, tube([[44, 57, 2], [52, 59.4, 1.8]], 1), ramp('#2a2420'), { lw: 0.4 });
  part(x, tubeLoop([[38, 54], [36, 36], [42, 22], [50, 17], [57, 22], [60, 38], [58, 54], [48, 59]]), Bk, { fn: x => { part(x, tubeLoop([[47, 57], [47, 34], [52, 26], [57, 30], [59, 40], [57, 54]]), chick ? ramp('#c8c8c4') : K.BL, { line: false, flat: true }); if (!chick) { x.globalAlpha = 0.8; part(x, ell(53, 27, 3.4, 4.4), K.A, { line: false, flat: true }); x.globalAlpha = 1; } } });
  part(x, tube([[44, 28, 2.4], [40, 40, 2.6], [41, 50, 1.4]], 1), chick ? ramp('#8a8a88') : K.D, { lw: 0.4 });
  part(x, ell(52, 16, 6.4, 6), chick ? ramp('#2a2624') : K.B, { fn: x => { if (chick) part(x, ell(54, 16.6, 3.6, 3.4), WHITE, { line: false, flat: true }); else part(x, ell(50, 18, 2.6, 3.4), K.A, { line: false, flat: true }); } });
  part(x, tube([[57, 15.6, 1.5], [65, 16.6, 0.6]], 0.6), ramp(chick ? '#2a2624' : '#3a3028'), { lw: 0.35 }); eye(x, 54.6, 14.6, 1.3 * K.er, '#0c0806', '#3a2a1c');
}
function platypus(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s); part(x, tube([[14, 52, 3.4], [24, 52, 5.4], [32, 51, 4]], 0.9), K.D, { fn: x => { for (let i = 0; i < 6; i++) line(x, K.D[1], 0.4, 14 + i * 3, 48, 14 + i * 3, 56); } });
  for (const [bx, R] of [[40, K.D], [62, K.D], [36, K.B], [58, K.B]] as const) { part(x, tube([[bx, 52, 2.6], [bx + 1, 57.6, 2]], 0.8), R, { lw: 0.4 }); part(x, ell(bx + 3, 59, 3.6, 1.2), ramp('#4a3a30'), { lw: 0.35 }); }
  part(x, tube([[30, 50, 5], [44, 48, 8.4], [60, 48.6, 7.4], [70, 49, 5.4]], 0.8), K.B, { fn: x => { part(x, tube([[32, 55, 3], [50, 56.4, 3.4], [68, 54, 2.6]]), K.BL, { line: false, flat: true }); } });
  part(x, ell(73, 48, 6, 5.2), K.B); part(x, tube([[76, 49.6, 2.6], [84, 50.6, 2.4], [89, 51, 2]], 1), ramp('#4a4844'), { lw: 0.4 }); eye(x, 75, 46, 1.2 * K.er, K.B[0], '#2a1c14');
}

/** Giant panda: the bear plan drawn black, then drawn white inside the rump, back and face. Ears, eye patches, shoulders and legs stay black. */
function panda(x: Ctx, st: number, s: Spec) {
  const o = { ...s, p: 'beast' }; DP.beast(x, st, { ...o, c: ['#1e1c1c', '#2c2a2a', '#141212'], iris: '#1e1c1c' });
  const clip = new Path2D(); clip.rect(10, 20, 39.5, 30.5); clip.ellipse(71.4, 42.4, 10.6, 9, 0, 0, 7);
  x.save(); x.clip(clip); DP.beast(x, st, { ...o, c: ['#f2f0e8', '#fbfaf4', '#d8d4c8'] }); x.restore();
  part(x, ell(73.2, 39.6, 2.5, 2, 0.5), ramp('#1e1c1c'), { lw: 0.3, flat: true }); dot(x, '#f4f0e6', 73.8, 39.2, 0.5);
}
function rabbit(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), ek = [0.8, 0.92, 1][st];
  part(x, ell(27, 50, 3.4, 3.2), K.BL); part(x, tube([[38, 55, 4.4], [46, 58.4, 2.6], [54, 59, 2]], 1), K.D, { lw: 0.4 });
  part(x, tubeLoop([[28, 52], [32, 41], [44, 36], [58, 39], [64, 47], [60, 56], [44, 59], [32, 58]]), K.B, { fn: x => part(x, tubeLoop([[40, 58], [56, 52], [63, 48], [60, 57], [46, 59.6]]), K.BL, { line: false, flat: true }) });
  part(x, tube([[58, 52, 2.2], [61, 57.6, 1.7], [66, 59, 1.5]], 1), K.B, { lw: 0.4 });
  for (const [dx, R] of [[-2.4, K.D], [1, K.B]] as const) part(x, tube([[64 + dx, 34, 1.9], [62 + dx, 24 - 6 * ek, 2.7], [61 + dx, 16 - 9 * ek, 1.1]], 1), R, { lw: 0.4, fn: x => line(x, K.A[4], 1, 63.4 + dx, 32, 61.6 + dx, 20 - 8 * ek) });
  part(x, tubeLoop([[58, 40], [61, 33], [68, 31], [75, 35], [77, 40], [73, 45], [64, 46]]), K.B); eye(x, 69.4, 37, 1.9 * K.er, K.B[0], '#3a2414'); dot(x, '#d88a8a', 77, 39.6, 0.9, 0.7);
  for (let i = 0; i < 3; i++) line(x, '#f4f0e6', 0.3, 75, 41 + i * 0.6, 81, 39.6 + i * 1.6);
}
function whale(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s);
  part(x, tubeLoop([[10, 36], [2, 28], [6, 37], [2, 46], [10, 40]]), K.D, { lw: 0.4 });
  part(x, tube([[8, 38, 1.4], [22, 38, 4.4], [44, 39, 8.6], [66, 40, 9.6], [84, 41, 7.4], [94, 42, 3]], 1), K.B, { fn: x => { part(x, tube([[50, 47, 3], [70, 48, 4.4], [92, 45, 2.6]]), K.BL, { line: false, flat: true }); for (let i = 0; i < 9; i++) curve(x, K.BL[1], 0.4, 54, 43.6 + i * 0.9, 74, 45 + i * 0.8, 93, 42 + i * 0.5); const r = rng(8); for (let i = 0; i < 40; i++) dot(x, K.B[5], 12 + r() * 76, 32 + r() * 9, 0.5); } });
  part(x, poly([[30, 33.6], [27, 30.4], [34, 33]]), K.D, { lw: 0.35 }); part(x, tube([[66, 46, 2.4], [58, 53, 2.2], [52, 56, 0.9]], 1), K.D, { lw: 0.4 });
  curve(x, K.B[0], 0.6, 80, 44.4, 88, 44.6, 95, 42.6); eye(x, 80, 42.4, 1 * K.er, K.B[0], '#1a1410'); if (st === 2) { x.globalAlpha = 0.7; for (let i = 0; i < 5; i++) line(x, '#eaf4fb', 0.6, 84, 31, 82 + i * 1.2, 23 - (i % 2) * 2); x.globalAlpha = 1; }
}
// ---------------- 0.5.1: animals the shared plans drew poorly ----------------
/** Koala: sitting upright and hugging a gum-tree trunk. Stage 0 is the joey riding on a small adult's back colour, drawn alone on the trunk. */
function koala(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s);
  part(x, tube([[66, 4, 5.4], [65, 30, 5.8], [66, 60, 6.6]], 0, 0), BARK, { fn: x => { for (let i = 0; i < 7; i++) curve(x, BARK[1], 0.5, 61 + i * 1.6, 6, 62 + i * 1.5, 30, 61 + i * 1.7, 60); } });
  part(x, tube([[70, 16, 1.6], [80, 10, 1.2], [88, 9, 0.8]], 1), BARK, { lw: 0.4 }); for (const [lx, ly, a] of [[80, 10, -0.9], [86, 9, -0.2], [84, 10, 0.7], [76, 12, -1.6]]) leaf(x, GREEN, lx, ly, a, 8, 1.6);
  part(x, tube([[44, 54, 5.6], [54, 56, 4.2], [62, 52, 3.2]], 1), K.D, { lw: 0.45 });
  part(x, tubeLoop([[34, 50], [34, 38], [40, 29], [50, 28], [57, 35], [58, 46], [54, 57], [42, 59], [36, 56]]), K.B, { fn: x => { part(x, tubeLoop([[50, 34], [57, 37], [58, 47], [53, 56], [48, 50]]), K.BL, { line: false, flat: true }); const r = rng(4); for (let i = 0; i < 26; i++) { const fx = 36 + r() * 18, fy = 32 + r() * 24; line(x, K.B[2], 0.35, fx, fy, fx - 0.8, fy + 2); } } });
  part(x, tube([[46, 56, 4.4], [56, 57, 3.4], [64, 55, 2.8]], 1), K.B, { lw: 0.45 }); for (let i = 0; i < 3; i++) line(x, CLAWC, 0.5, 65 + i * 0.3, 53.6 + i * 1.3, 68, 53 + i * 1.4);
  part(x, tube([[48, 38, 4], [57, 37, 3.2], [64, 35, 2.6]], 1), K.B, { lw: 0.45 }); for (let i = 0; i < 3; i++) line(x, CLAWC, 0.5, 65, 33.6 + i * 1.3, 68, 33 + i * 1.4);
  for (const [ex, ey, R] of [[38, 15, K.D], [54, 13, K.B]] as const) part(x, ell(ex, ey, 5.2, 5), R, { fn: x => { dot(x, K.BL[4], ex + 0.6, ey + 0.8, 2.8, 2.6); const r = rng(ex); for (let i = 0; i < 10; i++) { const a = r() * 6.3; line(x, K.BL[5], 0.35, ex + Math.cos(a) * 3, ey + Math.sin(a) * 3, ex + Math.cos(a) * 5, ey + Math.sin(a) * 4.8); } } });
  part(x, tubeLoop([[38, 23], [41, 15], [50, 13], [58, 17], [60, 24], [56, 30], [46, 32], [40, 29]]), K.B, { fn: x => part(x, ell(54, 29, 5, 2.6), K.BL, { line: false, flat: true }) });
  dot(x, '#1e1a1a', 57.4, 23.4, 2.3, 3.3); dot(x, '#5a5250', 57, 22, 0.7, 1); eye(x, 51.4, 20.6, 1.5 * K.er, K.B[0], '#3a2414'); curve(x, K.B[0], 0.4, 54, 28.4, 56.4, 29.4, 58.4, 27.6);
}
const CLAWC = '#2a2420';
/** Three-toed sloth: hanging under a branch by its long hooked claws, the head turned to look out. */
function sloth(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), F2 = K.BL;
  part(x, tube([[18, 13, 2.6], [50, 11, 3], [90, 13, 2.4]], 1), BARK, { fn: x => { for (let i = 0; i < 10; i++) line(x, BARK[1], 0.4, 20 + i * 7, 10, 24 + i * 7, 13.6); } });
  for (const [lx, a] of [[22, 2.2], [88, -0.4], [84, 0.9]]) leaf(x, GREEN, lx, 13, a, 7, 2.2);
  for (const [ax, R] of [[30, K.D], [60, K.D]] as const) { part(x, tube([[ax + 4, 34, 3.2], [ax + 1, 24, 2.6], [ax + 2, 15, 2.1]], 1), R, { lw: 0.45 }); for (let i = 0; i < 3; i++) curve(x, CLAWC, 0.7, ax + 1 + i * 1.1, 14, ax + 0.6 + i * 1.1, 8.6, ax + 3.4 + i * 1.1, 9.4); }
  part(x, tubeLoop([[30, 30], [40, 27], [56, 27], [68, 30], [71, 38], [64, 46], [50, 49], [36, 46], [29, 38]]), K.B, { fn: x => { const r = rng(9); for (let i = 0; i < 70; i++) { const fx = 30 + r() * 40, fy = 28 + r() * 18; line(x, r() > 0.5 ? K.B[2] : K.B[4], 0.4, fx, fy, fx + (r() - 0.5), fy + 3.4); } x.globalAlpha = 0.35; dot(x, '#7a9a5a', 46, 33, 9, 3); x.globalAlpha = 1; } });
  for (const ax of [38, 66]) { part(x, tube([[ax, 34, 3.4], [ax - 1, 24, 2.8], [ax, 15, 2.2]], 1), K.B, { lw: 0.45, fn: x => { for (let i = 0; i < 6; i++) line(x, K.B[2], 0.4, ax - 2 + (i % 3) * 1.6, 17 + i * 2.6, ax - 2.4 + (i % 3) * 1.6, 20 + i * 2.6); } }); for (let i = 0; i < 3; i++) curve(x, CLAWC, 0.75, ax - 1 + i * 1.1, 14, ax - 1.6 + i * 1.1, 8.4, ax + 1.6 + i * 1.1, 9.2); }
  part(x, ell(76, 36, 6.4, 5.8), K.B, { fn: x => { dot(x, F2[4], 77, 37, 4.8, 4.4); for (const dy of [-1, 1]) void dy; line(x, K.A[1], 1.5, 75, 35.4, 71.6, 38.2); line(x, K.A[1], 1.5, 80.4, 35.4, 82.6, 38); } });
  dot(x, '#14100c', 75.4, 35.4, 0.9); dot(x, '#14100c', 80, 35.4, 0.9); dot(x, '#2a2018', 77.8, 38, 1.2, 0.9); curve(x, '#2a2018', 0.4, 75.4, 39.6, 77.8, 41, 80.2, 39.6);
}
/** Chameleon: gripping a twig, with the tall casque, a turret eye, a body flattened side to side and a coiled tail. */
function chameleon(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s);
  part(x, tube([[4, 56, 1.6], [50, 54, 1.9], [96, 56, 1.4]], 1), BARK, { lw: 0.4 }); leaf(x, GREEN, 90, 55, -0.8, 8, 2.4); leaf(x, GREEN, 10, 55, -2.2, 7, 2.2);
  const sp: [number, number, number][] = []; for (let i = 0; i <= 22; i++) { const a = 0.2 + i * 0.36, rr = 9.5 - i * 0.37; sp.push([22 + Math.cos(a) * rr, 44 + Math.sin(a) * rr, 2.5 - i * 0.085]); }
  part(x, tube([[36, 43, 4.2], [32, 45.5, 3], ...sp], 1), K.B, { lw: 0.45 });
  for (const lx of [42, 62]) part(x, tube([[lx, 47, 2.1], [lx - 2, 52, 1.6], [lx + 1.6, 54.6, 1.4]], 1), K.D, { lw: 0.4 });
  part(x, tubeLoop([[33, 44], [38, 33], [50, 27], [62, 29], [69, 37], [66, 47], [52, 50], [38, 49]]), K.B, { fn: x => { part(x, tubeLoop([[38, 48], [52, 47], [66, 44], [64, 49], [50, 51]]), K.BL, { line: false, flat: true });
    for (let i = 0; i < 5; i++) { x.globalAlpha = 0.55; part(x, tube([[40 + i * 6, 28, 1.3], [41.6 + i * 6, 40, 1.9], [40.6 + i * 6, 50, 1.2]]), K.A, { line: false, flat: true }); x.globalAlpha = 1; }
    const r = rng(2); for (let i = 0; i < 50; i++) dot(x, r() > 0.5 ? K.B[4] : K.B[2], 35 + r() * 33, 29 + r() * 20, 0.45); } });
  for (let i = 0; i < 9; i++) tri(x, K.B[1], 40 + i * 3, 31.6 - Math.sin(i / 8 * Math.PI) * 4.2, 41.4 + i * 3, 29 - Math.sin((i + 0.5) / 8 * Math.PI) * 4.2, 42.8 + i * 3, 31.4 - Math.sin((i + 1) / 8 * Math.PI) * 4.2);
  for (const lx of [46, 66]) { part(x, tube([[lx, 46, 2.3], [lx + 2, 51.6, 1.7], [lx - 0.6, 54.4, 1.5]], 1), K.B, { lw: 0.4 }); dot(x, K.B[1], lx - 1.6, 55, 1.1, 0.8); dot(x, K.B[1], lx + 1, 55.2, 1.1, 0.8); }
  part(x, poly([[65, 34], [68, 22], [74, 26], [80, 32], [87, 37], [87.6, 40], [80, 43.6], [68, 44.6], [64, 41]]), K.B, { fn: x => { part(x, poly([[70, 41.6], [87, 39.4], [80, 43.6], [68, 44.6]]), K.BL, { line: false, flat: true }); line(x, K.B[1], 0.5, 68, 22.6, 76, 33); } });
  line(x, K.B[0], 0.5, 72, 41, 87, 39); part(x, ell(77, 35, 3.5, 3.5), K.A, { lw: 0.45, fn: x => { for (let i = 0; i < 6; i++) { const a = i * 1.05; line(x, K.A[1], 0.3, 77, 35, 77 + Math.cos(a) * 3.4, 35 + Math.sin(a) * 3.4); } } }); dot(x, '#f4ecd0', 77.8, 35, 1.5); dot(x, '#120a06', 78.2, 35, 0.85);
}
/** Great horned owl: perched upright on a branch, face to the viewer, with ear tufts, a facial disc and barred chest. */
function owl(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s);
  part(x, tube([[10, 58, 2.4], [50, 56.6, 2.8], [90, 58, 2.2]], 1), BARK, { lw: 0.45 });
  part(x, poly([[40, 50], [37, 60], [50, 58], [52, 50]]), K.D, { lw: 0.45, fn: x => { for (let i = 0; i < 3; i++) line(x, K.B[0], 0.7, 38, 53 + i * 2.4, 51, 52 + i * 2.2); } });
  if (st === 0) { // owlet: a ball of pale down
    part(x, tubeLoop([[38, 44], [40, 30], [50, 24], [60, 30], [62, 44], [58, 55], [42, 55]]), K.BL, { fn: x => { const r = rng(3); for (let i = 0; i < 60; i++) { const fx = 38 + r() * 24, fy = 26 + r() * 28; line(x, r() > 0.5 ? K.BL[5] : K.BL[2], 0.4, fx, fy, fx + (r() - 0.5) * 1.6, fy + 2.2); } } });
  } else {
    part(x, tubeLoop([[35, 42], [37, 26], [50, 20], [63, 26], [65, 42], [60, 54], [50, 57], [40, 54]]), K.B, { fn: x => { part(x, tubeLoop([[43, 30], [57, 30], [60, 44], [55, 55], [45, 55], [40, 44]]), K.BL, { line: false, flat: true }); for (let r0 = 0; r0 < 8; r0++) for (let i = 0; i < 6; i++) line(x, K.A[2], 0.6, 42.4 + i * 3 + (r0 % 2) * 1.4, 33 + r0 * 3, 44.4 + i * 3 + (r0 % 2) * 1.4, 33 + r0 * 3); } });
    for (const sx of [-1, 1]) part(x, tubeLoop([[50 + sx * 9.6, 29], [50 + sx * 15.6, 36], [50 + sx * 15, 48], [50 + sx * 10.4, 56], [50 + sx * 8.6, 44]]), K.D, { lw: 0.45, fn: x => { for (let i = 0; i < 6; i++) line(x, K.A[2], 0.5, 50 + sx * 9, 33 + i * 3.6, 50 + sx * 16, 34.4 + i * 3.6); } });
    for (const sx of [-1, 1]) part(x, poly([[50 + sx * 6, 14], [50 + sx * 11.4, 3.4], [50 + sx * 12.4, 15]]), K.D, { lw: 0.45 });
  }
  part(x, tubeLoop([[38, 22], [40, 12], [50, 9], [60, 12], [62, 22], [58, 30], [50, 32], [42, 30]]), st === 0 ? K.BL : K.B, { fn: x => { for (const sx of [-1, 1]) { dot(x, K.BL[4], 50 + sx * 5.2, 20.6, 5.4, 5.8); x.strokeStyle = K.A[2]; x.lineWidth = 0.6; x.beginPath(); x.ellipse(50 + sx * 5.2, 20.6, 5.4, 5.8, 0, 0, 7); x.stroke(); } tri(x, K.B[1], 44, 13, 50, 18, 56, 13); } });
  for (const sx of [-1, 1]) { dot(x, '#14100c', 50 + sx * 5, 20, 3.1); dot(x, s.iris ?? '#f0c020', 50 + sx * 5, 20, 2.6); dot(x, '#120a06', 50 + sx * 5, 20, 1.3); dot(x, '#ffffff', 50 + sx * 5 - 0.7, 19.2, 0.45); }
  part(x, poly([[48.4, 22.4], [51.6, 22.4], [50, 27.4]]), ramp('#5a5244'), { lw: 0.4 });
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) curve(x, CLAWC, 0.8, 50 + sx * 4 + (i - 1) * 1.7, 54.6, 50 + sx * 4 + (i - 1) * 2.2, 57, 50 + sx * 4 + (i - 1) * 2, 59);
}
/** Grey squirrel: sitting up on its haunches with a nut in its paws and the bushy tail curled up over its back. */
function squirrel(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), tl = [0.7, 0.9, 1][st];
  part(x, tube([[40, 57, 3.4], [30, 53, 5.4 * tl], [25, 40, 7 * tl], [28, 26, 7.2 * tl], [38, 18, 5.6 * tl], [45, 21, 3]], 1), K.B, { fn: x => { const r = rng(6); for (let i = 0; i < 80; i++) { const fx = 18 + r() * 30, fy = 14 + r() * 44; line(x, r() > 0.45 ? K.BL[4] : K.B[1], 0.4, fx, fy, fx - 1.6, fy - 2.4); } } });
  part(x, tubeLoop([[38, 52], [42, 42], [50, 34], [58, 36], [60, 46], [58, 56], [46, 59], [39, 57]]), K.B, { fn: x => part(x, tubeLoop([[54, 38], [60, 44], [58, 56], [52, 58], [53, 48]]), K.BL, { line: false, flat: true }) });
  part(x, tube([[46, 54, 4.6], [56, 58, 2.6], [64, 59, 1.7]], 1), K.B, { lw: 0.45 });
  part(x, tube([[54, 40, 2.3], [60, 43, 1.7], [64, 42, 1.4]], 1), K.B, { lw: 0.4 });
  part(x, ell(66, 41.4, 2.3, 2.6), ramp('#b07a3a'), { lw: 0.4 }); part(x, poly([[63.6, 40.4], [66, 37.6], [68.4, 40.4]]), ramp('#6a4a2a'), { lw: 0.35 });
  part(x, poly([[55, 26], [56.4, 19.6], [59.6, 25]]), K.D, { lw: 0.4 }); part(x, poly([[58, 26], [60.4, 20], [63, 26]]), K.B, { lw: 0.4, fn: x => tri(x, '#d8a8a0', 59.4, 25.4, 60.4, 22, 61.6, 25.4) });
  part(x, tubeLoop([[52, 32], [55, 26], [62, 24.6], [69, 28], [72.6, 32.6], [69, 36.4], [60, 38], [54, 36.6]]), K.B, { fn: x => part(x, tubeLoop([[62, 35], [72, 32.4], [69, 36.6], [60, 38.4]]), K.BL, { line: false, flat: true }) });
  eye(x, 64.6, 30, 1.7 * K.er, K.B[0], '#2a1a10'); dot(x, '#2a1c18', 72.6, 32, 0.9, 0.7); for (let i = 0; i < 3; i++) line(x, '#f4f0e6', 0.28, 70, 33.4 + i * 0.5, 76, 32.4 + i * 1.5);
}
// ---------------- 0.6.0: the great whales, walrus and the big fish ----------------
function greatWhale(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), kind = s.kind as string;
  if (kind === 'sperm') { // huge square head a third of the body, small low jaw, wrinkled skin, low hump
    part(x, tubeLoop([[12, 36], [3, 27], [8, 37], [3, 47], [12, 40]]), K.D, { lw: 0.4 });
    part(x, tubeLoop([[10, 38], [24, 33], [46, 29], [70, 27], [90, 27], [96, 31], [96, 45], [90, 49], [66, 50], [44, 48], [24, 43]]), K.B, { fn: x => { for (let i = 0; i < 16; i++) curve(x, K.B[2], 0.4, 22 + i * 3, 33 - (i > 8 ? 4 : i * 0.4), 24 + i * 3, 40, 22 + i * 3, 47); part(x, tubeLoop([[60, 48], [80, 47.4], [94, 46], [92, 50], [66, 51]]), K.BL, { line: false, flat: true }); } });
    part(x, tube([[66, 50, 1.2], [80, 52.6, 1.3], [92, 51.6, 0.9]], 1), K.BL, { lw: 0.4, fn: x => { for (let i = 0; i < 9; i++) tri(x, '#f4f0e0', 70 + i * 2.4, 51.4, 70.6 + i * 2.4, 49.6, 71.2 + i * 2.4, 51.4); } });
    part(x, poly([[40, 30], [36, 26.6], [45, 29]]), K.D, { lw: 0.35 }); part(x, tube([[60, 47, 2.2], [54, 53, 2], [50, 55, 0.9]], 1), K.D, { lw: 0.4 }); eye(x, 68, 44, 1 * K.er, K.B[0], '#1a1410'); return; }
  if (kind === 'narwhal') { // small mottled Arctic whale with one long spiral tusk
    part(x, tubeLoop([[16, 40], [8, 32], [12, 41], [8, 50], [16, 44]]), K.D, { lw: 0.4 });
    part(x, tube([[14, 42, 1.4], [28, 42, 4.6], [46, 42, 7.6], [62, 42, 7.8], [72, 42, 6], [78, 43, 3.6]], 1), K.BL, { fn: x => { const r = rng(4); for (let i = 0; i < 90; i++) dot(x, r() > 0.4 ? K.B[2] : K.B[1], 16 + r() * 62, 34 + r() * 9, 0.5 + r() * 0.6); } });
    part(x, tube([[60, 47, 2], [54, 52, 1.8], [50, 53, 0.8]], 1), K.D, { lw: 0.4 }); eye(x, 70.6, 42.4, 0.9 * K.er, K.B[0], '#1a1410'); curve(x, K.B[0], 0.5, 73, 45, 76, 45.4, 78.6, 44.4);
    if (st > 0) { const L = st === 1 ? 10 : 20; part(x, poly([[78, 41.4], [78 + L, 39.2], [78, 42.8]]), IVORYR, { lw: 0.35, fn: x => { for (let i = 0; i < L / 1.6; i++) line(x, '#b0a080', 0.3, 79 + i * 1.6, 40.6, 79.8 + i * 1.6, 42.6); } }); } return; }
  // humpback: knobbly head, pleated throat, very long white-edged flippers
  part(x, tubeLoop([[10, 36], [2, 27], [6, 37], [2, 47], [10, 40]]), K.D, { lw: 0.4, fn: x => line(x, K.BL[4], 0.8, 3, 28, 6, 36) });
  part(x, tube([[8, 38, 1.4], [22, 38, 4.6], [44, 39, 9.4], [64, 40, 10], [82, 41, 7.4], [93, 42, 3.2]], 1), K.B, { fn: x => { part(x, tube([[48, 47.6, 3.4], [70, 48.6, 4.8], [91, 45, 2.8]]), K.BL, { line: false, flat: true }); for (let i = 0; i < 10; i++) curve(x, K.BL[1], 0.4, 52, 44.4 + i * 0.9, 74, 46 + i * 0.8, 92, 42.6 + i * 0.5); } });
  for (let i = 0; i < 7; i++) dot(x, K.B[1], 80 + i * 2, 36.6 + i * 0.7, 0.8); part(x, poly([[32, 31.6], [30, 28.4], [37, 30.6]]), K.D, { lw: 0.35 });
  part(x, tubeLoop([[68, 46], [62, 54], [50, 59], [40, 60], [44, 56], [56, 50]]), K.BL, { lw: 0.45, fn: x => { for (let i = 0; i < 6; i++) dot(x, K.B[2], 44 + i * 4, 58 - i * 1.8, 0.9); } });
  eye(x, 80, 43, 1 * K.er, K.B[0], '#1a1410'); curve(x, K.B[0], 0.6, 80, 45.4, 88, 45.4, 94.6, 43);
  if (st === 2) { x.globalAlpha = 0.7; for (let i = 0; i < 5; i++) line(x, '#eaf4fb', 0.6, 74, 30, 72 + i * 1.2, 22 - (i % 2) * 2); x.globalAlpha = 1; }
}
const IVORYR = ['#5a4a34', '#9a8a6c', '#cdbf9e', '#e6dcc2', '#f4eedc', '#fffcf2'];
function walrus(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s);
  part(x, tubeLoop([[14, 58], [8, 55], [12, 51], [22, 53]]), K.D, { lw: 0.4 });
  part(x, tubeLoop([[14, 56], [22, 44], [40, 37], [58, 33], [70, 26], [80, 27], [84, 36], [80, 48], [70, 57], [40, 60], [20, 60]]), K.B, { fn: x => { for (let i = 0; i < 9; i++) curve(x, K.B[2], 0.5, 40 + i * 4, 36 - i * 0.6, 43 + i * 4, 46, 40 + i * 4, 58); part(x, tubeLoop([[58, 58], [72, 54], [80, 46], [78, 58]]), K.BL, { line: false, flat: true }); } });
  part(x, tubeLoop([[58, 52], [66, 56], [78, 60], [62, 61], [54, 58]]), K.D, { lw: 0.45 });
  part(x, ell(81, 36, 5.4, 4.6), K.BL, { lw: 0.4, fn: x => { const r = rng(2); for (let i = 0; i < 14; i++) line(x, '#f4f0e0', 0.3, 80 + r() * 5, 34 + r() * 5, 85 + r() * 3, 37 + r() * 5); } }); dot(x, '#2a1c18', 84.6, 33.4, 1, 0.7); eye(x, 76, 30.4, 1 * K.er, K.B[0], '#1a1410');
  if (st > 0) { const L = st === 1 ? 6 : 14; for (const dx of [0, 3]) part(x, poly([[79 + dx, 39], [81 + dx, 39], [81.6 + dx - 1, 39 + L], [80 + dx - 1, 39 + L]]), IVORYR, { lw: 0.35 }); }
}
function bigFish(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), kind = s.kind as string;
  if (kind === 'hammer') {
    part(x, tubeLoop([[14, 38], [4, 24], [10, 38], [6, 48], [14, 42]]), K.D, { lw: 0.4 });
    part(x, tube([[12, 40, 1.6], [28, 40, 4.4], [48, 40, 7], [66, 40, 6.6], [80, 40, 4.4], [86, 40, 2.6]], 1), K.B, { fn: x => part(x, tube([[30, 45, 2.6], [56, 46.4, 3.4], [84, 43, 2]]), K.BL, { line: false, flat: true }) });
    part(x, poly([[50, 34], [44, 20], [58, 33]]), K.D, { lw: 0.4 }); part(x, tube([[60, 45, 2], [52, 54, 1.8], [48, 55, 0.8]], 1), K.D, { lw: 0.4 }); part(x, poly([[30, 37], [27, 32], [34, 36.6]]), K.D, { lw: 0.35 });
    part(x, tubeLoop([[84, 28], [90, 27], [92, 40], [90, 53], [84, 52], [86, 40]]), K.B, { lw: 0.45 }); dot(x, '#f4f0e0', 88.6, 29.6, 1.3); dot(x, '#120a06', 88.9, 29.6, 0.7); dot(x, '#f4f0e0', 88.6, 50.6, 1.3); dot(x, '#120a06', 88.9, 50.6, 0.7);
    for (let i = 0; i < 4; i++) line(x, K.B[1], 0.4, 70 + i * 1.8, 37, 70 + i * 1.8, 43); return; }
  // swordfish: long flat bill, tall sickle fins, crescent tail, deep blue back and silver belly
  part(x, tubeLoop([[16, 40], [4, 24], [11, 40], [4, 56], [16, 42]]), K.D, { lw: 0.4 });
  part(x, tube([[14, 41, 1.2], [26, 41, 3.6], [44, 41, 6.8], [58, 41, 7], [68, 41, 5.4], [74, 41.4, 3.4]], 1), K.B, { fn: x => part(x, tube([[26, 45, 2.4], [48, 47, 3.6], [72, 44, 2.2]]), K.BL, { line: false, flat: true }) });
  part(x, poly([[62, 35], [50, 19], [54, 33], [44, 34]]), K.D, { lw: 0.4 }); part(x, tube([[60, 46, 1.8], [52, 55, 1.4], [48, 57, 0.6]], 1), K.D, { lw: 0.4 });
  if (st > 0) part(x, poly([[73, 39.8], [st === 1 ? 86 : 98, 40.6], [73, 42.4]]), K.D, { lw: 0.35 }); else part(x, poly([[73, 40], [79, 41], [73, 42.4]]), K.D, { lw: 0.35 });
  dot(x, '#f4f0e0', 69.4, 39.6, 1.7); dot(x, '#120a06', 69.8, 39.6, 1); curve(x, K.B[0], 0.4, 70, 43, 73, 43.6, 76, 42.6);
}
export function extra(x: Ctx, st: number, s: Spec) {
  switch (s.form) {
    case 'mushroom': return mushroom(x, st, s); case 'antfungus': return antFungus(x, st, s); case 'flower': return flower(x, st, s); case 'tree': return tree(x, st, s);
    case 'jelly': return jelly(x, st, s); case 'squid': return squid(x, st, s); case 'ray': return ray(x, st, s); case 'seahorse': return seahorse(x, st, s); case 'reeffish': return reefFish(x, st, s);
    case 'horseshoe': return horseshoe(x, st, s); case 'insect': return insect(x, st, s); case 'spider': return spider(x, st, s); case 'frog': return frog(x, st, s); case 'penguin': return penguin(x, st, s); case 'platypus': return platypus(x, st, s); case 'panda': return panda(x, st, s); case 'rabbit': return rabbit(x, st, s); case 'whale': return whale(x, st, s);
    case 'greatwhale': return greatWhale(x, st, s); case 'walrus': return walrus(x, st, s); case 'bigfish': return bigFish(x, st, s);
    case 'koala': return koala(x, st, s); case 'sloth': return sloth(x, st, s); case 'chameleon': return chameleon(x, st, s); case 'owl': return owl(x, st, s); case 'squirrel': return squirrel(x, st, s);
    default: throw new Error(`plans-h: unknown form ${s.form}`);
  }
}
export const PLANS: Record<string, (x: Ctx, st: number, s: Spec) => void> = { extra };
void shade; void mix;
