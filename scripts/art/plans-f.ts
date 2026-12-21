// Parametric body plans, part F: pterosaurs on the wing, sea reptiles and early whales, and big ground birds. Face right.
import type { Ctx } from './lib';
import { rng, shade, mix } from './lib';
import { tube, poly, ell, tubeLoop, part, clipTo, stroke, horn, eye, line, dot, tri, teeth, ramp, HORN, CLAW, type TubePt, type Pt } from './geom';
import { kit, headAt, pattern, type Spec, type Kit } from './plans-a';
import { hair } from './plans-d';
import { dinoHead, markings, scaly, BEAK } from './plans-e';

// ---------------------------------------------------------------- pterosaurs (banking in flight: far wing up, near wing down)
export function ptero(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), ad = [0.5, 0.78, 1][st], sp = (s.span ?? 1) * [0.82, 0.92, 1][st];
  const memb = ramp(s.memb ?? mix(s.c[0], '#b89478', 0.45)), far = memb.map(c => shade(c, 0.76));
  const wing = (S: Pt, E: Pt, W: Pt, T: Pt, C: Pt, H: Pt, R: string[], bone: string[]) => {
    const path = `M${S[0]} ${S[1]} L${E[0]} ${E[1]} L${W[0]} ${W[1]} Q${(W[0] + T[0]) / 2 + 3} ${(W[1] + T[1]) / 2 - (T[1] < W[1] ? 3 : -3)} ${T[0]} ${T[1]} Q${C[0]} ${C[1]} ${H[0]} ${H[1]} Z`;
    part(x, path, R, { soft: 1.6, lw: 0.5, fn: x => { for (let i = 1; i < 9; i++) { const t = i / 9, a: Pt = [W[0] + (T[0] - W[0]) * t, W[1] + (T[1] - W[1]) * t]; stroke(x, R[1], 0.3, [a, [(a[0] + C[0]) / 2 + (H[0] - a[0]) * 0.1, (a[1] + C[1]) / 2], [H[0] + (C[0] - H[0]) * (1 - t) * 0.9, H[1] + (C[1] - H[1]) * (1 - t) * 0.9]], 0.4); } x.globalAlpha = 0.3; stroke(x, R[5], 1.6, [E, [(E[0] + C[0]) / 2, (E[1] + C[1]) / 2]]); x.globalAlpha = 1; } });
    part(x, tube([[S[0], S[1], 1.9], [E[0], E[1], 1.5]], 0.6), bone, { lw: 0.45, fn: x => hair(x, K, S[0] - 9, Math.min(S[1], E[1]) - 3, S[0] + 3, Math.max(S[1], E[1]) + 3, 1.4, 1.3, 3) });
    part(x, tube([[E[0], E[1], 1.4], [W[0], W[1], 1.05]], 0.6), bone, { lw: 0.45 });
    part(x, tube([[W[0], W[1], 0.95], [(W[0] + T[0]) / 2 + 1.5, (W[1] + T[1]) / 2 - (T[1] < W[1] ? 1.5 : -1.5), 0.7], [T[0], T[1], 0.25]], 0.6), bone, { lw: 0.4 });
    for (let i = 0; i < 3; i++) horn(x, CLAW, W[0] + 0.3, W[1], W[0] + 1.6, W[1] - 0.6 + i * 0.6, W[0] + 2.8, W[1] + i * 1.1 - 0.3, 0.9, { lw: 0.25 });
  };
  const bx = 52, by = 33, k = sp;
  wing([bx - 1, by - 3], [bx - 8, by - 9], [bx - 2, by - 17 * k], [bx - 2 - 38 * k, by - 30 * k], [bx - 20, by - 9], [bx - 12, by + 2], far, K.D);
  // tail
  if (s.tail === 'vane') { stroke(x, K.B[1], 1.2, [[bx - 11, by + 3], [bx - 26, by + 5], [bx - 42, by + 2]]); part(x, poly([[bx - 41, by + 2.2], [bx - 46, by - 1.6], [bx - 51 * (0.9 + 0.1 * ad), by + 2.4], [bx - 45, by + 5.4]]), K.A, { lw: 0.45 }); }
  // legs trailing
  stroke(x, K.D[2], 1.5, [[bx - 9, by + 3], [bx - 16, by + 7], [bx - 22, by + 6]]); stroke(x, K.B[1], 1.6, [[bx - 9, by + 4], [bx - 15, by + 9.6], [bx - 21.6, by + 9.6]]); for (let i = 0; i < 3; i++) stroke(x, K.B[0], 0.5, [[bx - 21.6, by + 9.6], [bx - 24, by + 8.6 + i]]);
  // body and neck as one shape
  const nl = (s.neck ?? 0.4) * 28, na = s.neckA ?? 0.5, nx = bx + 4 + Math.cos(na) * nl, ny = by - 4 - Math.sin(na) * nl, nw = s.neckW ?? 1;
  const spine: TubePt[] = [[bx - 12, by + 3.4, 1.8], [bx - 5, by + 1.4, 4.6], [bx + 1, by - 1.4, 5], [bx + 4.6, by - 4.4, 3.4 * nw], [(bx + 4 + nx) / 2, (by - 4 + ny) / 2 + 0.6, 2.5 * nw], [nx, ny, 2.2 * nw]];
  part(x, tube(spine, 0.6, 0.8), K.B, { fn: x => { x.globalAlpha = 0.8; part(x, tube(spine.map(p => [p[0], p[1] + p[2] * 0.8, p[2] * 0.4] as TubePt)), K.BL, { line: false, flat: true }); x.globalAlpha = 1; hair(x, K, bx - 14, ny - 4, nx + 4, by + 9, 1.7, 1.5, 6, -0.5); } });
  wing([bx, by], [bx - 7, by + 5], [bx - 1, by + 12 * k], [bx - 6 - 30 * k, by + 25 * k], [bx - 19, by + 8], [bx - 11, by + 4], memb, K.B);
  headAt(x, nx, ny, K.hk, () => { const hs = (s.hs ?? 1), hl = (s.beakL ?? 22) * hs * (0.72 + 0.28 * ad), hh = (s.deep ?? 1) * 5.6 * hs, X = nx - 2, Y = ny - 0.4, at = (a: number, b: number): Pt => [X + a * hl, Y + b * hh], BK = s.beakC ? ramp(s.beakC) : K.B;
    if (s.crest === 'back') part(x, tubeLoop([at(0.02, -0.3), [X - (4 + 17 * ad) * hs, Y - (2 + 11 * ad) * hs], [X - (3 + 13 * ad) * hs, Y - (1 + 6.6 * ad) * hs], at(0.02, 0.36)]), K.A, { lw: 0.5, fn: x => stroke(x, K.AD[1], 0.4, [at(0.04, 0), [X - (3 + 14 * ad) * hs, Y - (1 + 9 * ad) * hs]], 0.5) });
    if (s.crest === 'tall') part(x, tubeLoop([at(0.02, -0.4), [X + 1 * hs, Y - (3 + 6 * ad) * hs], [X + 6 * hs, Y - (2.6 + 4.4 * ad) * hs], at(0.34, -0.4)]), K.A, { lw: 0.5 });
    if (s.crest === 'snout') part(x, tubeLoop([at(0.1, -0.44), [X + hl * 0.26, Y - hh * (0.5 + 0.5 * ad)], at(0.5, -0.3)]), K.A, { lw: 0.45 });
    const gape = s.gape ?? 0.5;
    part(x, tubeLoop([at(0.0, 0.2), at(0.3, 0.26), at(1.0, 0.16 + gape * 0.5), at(0.3, 0.6 + gape * 0.1), at(0.02, 0.56)]), BK, { lw: 0.5 });
    if (s.teeth) teeth(x, '#fbf5e2', X + hl * 0.34, Y + hh * (0.26 + gape * 0.1), X + hl * 0.98, Y + hh * (0.16 + gape * 0.48), s.teeth, 1.1 * hs * (s.toothL ?? 1), -1);
    part(x, tubeLoop([at(0.0, 0.3), at(-0.04, -0.4), at(0.12, -0.54), at(0.34, -0.4), at(1.02, -0.0), at(0.34, 0.22)]), BK, { lw: 0.5, fn: x => { clipTo(x, tubeLoop([at(-0.1, -0.7), at(0.3, -0.7), at(0.22, 0.6), at(-0.1, 0.6)]), () => { x.globalAlpha = 0.95; part(x, tubeLoop([at(-0.1, -0.7), at(0.3, -0.7), at(0.22, 0.6), at(-0.1, 0.6)]), K.B, { line: false, flat: true }); hair(x, K, X - 3, Y - hh, X + hl * 0.3, Y + hh, 1.3, 1.4, 4); }); } });
    if (s.teeth) teeth(x, '#fbf5e2', X + hl * 0.36, Y + hh * 0.2, X + hl * 0.99, Y + hh * 0.02, s.teeth, 1.25 * hs * (s.toothL ?? 1), 1);
    dot(x, K.B[0], at(0.42, -0.14)[0], at(0.42, -0.14)[1], 0.8 * hs, 0.36 * hs, 0.2);
    eye(x, at(0.12, -0.12)[0], at(0.12, -0.12)[1], 1.05 * K.er * hs, K.B[0], s.iris ?? '#e0b040'); });
}

// ---------------------------------------------------------------- sea reptiles and early whales (swimming; body centred near y=38)
export function sea(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), ad = [0.5, 0.78, 1][st], kind = s.kind ?? 'plesio';
  const BLn = s.len ?? 30, d = s.depth ?? 1, TL = s.tail ?? 20, nl = s.neck ?? 6, na = s.neckA ?? 0.2, cy = 38, hipX = 46 - BLn / 2, shX = hipX + BLn, nw = s.neckW ?? 1;
  const nx = shX + 3 + Math.cos(na) * nl, ny = cy - 1.6 - Math.sin(na) * nl, wav = s.wave ?? 0;
  const spine: TubePt[] = [[hipX - TL, cy + 2.4 + wav, 0.9], [hipX - TL * 0.62, cy + 1.6 - wav * 0.6, 2.6 * d], [hipX - TL * 0.28, cy + 0.8, 5.2 * d], [hipX, cy, 8.2 * d], [(hipX + shX) / 2, cy - 0.8, 10.2 * d], [shX, cy - 0.8, 8.4 * d],
    ...(nl > 8 ? [[shX + 3 + Math.cos(na * 0.6) * nl * 0.4, cy - 1.6 - Math.sin(na * 0.6) * nl * 0.4, 4.6 * nw * Math.sqrt(d)], [shX + 3 + Math.cos(na * 0.9) * nl * 0.75, cy - 1.6 - Math.sin(na * 0.9) * nl * 0.75, 3.3 * nw]] as TubePt[] : []), [nx, ny, (s.neckEnd ?? (nl > 8 ? 2.6 : 5.6 * d)) * nw]];
  const body = tube(spine, 0.6, 0.6), bb = [hipX - TL - 4, cy - 14 * d, nx + 4, cy + 14 * d];
  const flip = (px: number, py: number, len: number, ang: number, R: string[], w = 1) => { const c = Math.cos(ang), sn = Math.sin(ang), P = (a: number, b: number): Pt => [px + c * a * len - sn * b * len, py + sn * a * len + c * b * len];
    part(x, tubeLoop([P(-0.05, -0.12 * w), P(0.3, -0.2 * w), P(0.7, -0.16 * w), P(1, 0.02), P(0.7, 0.14 * w), P(0.3, 0.16 * w), P(-0.05, 0.12 * w)]), R, { lw: 0.5, fn: x => { for (let i = 0; i < 4; i++) stroke(x, R[1], 0.35, [P(0.1, -0.08 + i * 0.05), P(0.6, -0.12 + i * 0.07), P(0.92, -0.02 + i * 0.02)], 0.45); } }); };
  const fl = (s.flip ?? 16) * (0.8 + 0.2 * ad), fa = s.flipA ?? 2.2;
  if (!s.legs) { if (s.flip !== 0) { flip(shX - 3, cy + 5 * d, fl, fa - 0.25, K.D, s.flipW ?? 1); if (!s.noHind) flip(hipX + 3, cy + 5 * d, fl * (s.hindK ?? 0.9), fa + 0.15, K.D, s.flipW ?? 1); } }
  else for (const px of [hipX + 5, shX - 2]) { part(x, tube([[px, cy + 4, 2.6], [px + 3, cy + 11, 1.7], [px + 1, cy + 16, 1.2]], 0.6), K.D); }
  // tail fins
  const tx = hipX - TL, ty = cy + 2.4 + wav;
  if (s.fluke === 'ichthyo') part(x, tubeLoop([[tx + 6, ty - 1.4], [tx + 1, ty - 6 * d], [tx - 5, ty - 13 * d * (0.7 + 0.3 * ad)], [tx - 2, ty - 3], [tx - 1.6, ty + 3], [tx - 6, ty + 14 * d * (0.7 + 0.3 * ad)], [tx + 1, ty + 7 * d], [tx + 6, ty + 1.6]]), K.B, { lw: 0.5 });
  if (s.fluke === 'mosa') part(x, tubeLoop([[tx + 14, ty - 3], [tx + 5, ty - 7 * d], [tx - 3, ty - 6.4 * d], [tx - 1, ty], [tx - 8, ty + 9 * d], [tx + 2, ty + 5 * d], [tx + 14, ty + 2.6]]), K.B, { lw: 0.5 });
  if (s.fluke === 'whale') part(x, tubeLoop([[tx + 6, ty - 1.2], [tx - 2, ty - 5.4], [tx - 8, ty - 5], [tx - 4, ty], [tx - 8, ty + 4.4], [tx - 2, ty + 4], [tx + 6, ty + 1.4]]), K.B, { lw: 0.5 });
  if (s.fluke === 'fin') part(x, tubeLoop([[tx + 18, ty - 3.4], [tx + 6, ty - 6 * d], [tx - 3, ty - 3], [tx - 4, ty + 2], [tx + 6, ty + 6 * d], [tx + 18, ty + 3.4]]), K.A, { lw: 0.5, fn: x => { for (let i = 0; i < 8; i++) stroke(x, K.AD[1], 0.35, [[tx + 16 - i * 2.4, ty - 7], [tx + 15 - i * 2.4, ty + 7]], 0.5); } });
  if (s.dorsal) part(x, tubeLoop([[46 - 4, cy - 9.4 * d], [46 + 1, cy - (10 + 8 * s.dorsal) * d * (0.7 + 0.3 * ad)], [46 + 3.4, cy - (10 + 8.6 * s.dorsal) * d * (0.7 + 0.3 * ad)], [46 + 5, cy - 12 * d], [46 + 8, cy - 9.4 * d]]), K.B, { lw: 0.5 });
  part(x, body, K.B, { soft: 1.2, fn: x => {
    x.globalAlpha = 0.9; part(x, tube(spine.slice(1).map(p => [p[0], p[1] + p[2] * 0.62, p[2] * 0.5] as TubePt), 0.6, 0.6), K.BL, { line: false, flat: true }); x.globalAlpha = 1;
    markings(x, K, s.pat ?? 'countershade', spine, 7); pattern(x, K, 'none', bb[0], bb[1], bb[2], bb[3], 4);
    if (s.scales) { x.globalAlpha = 0.5; pattern(x, K, 'scales', bb[0], bb[1], bb[2], bb[3], 4); x.globalAlpha = 1; }
    x.globalAlpha = 0.25; for (let i = 0; i < 3; i++) stroke(x, K.B[5], 0.7, [[hipX + 2 + i * BLn * 0.3, cy - 8.4 * d], [hipX + 8 + i * BLn * 0.3, cy - 9.4 * d], [hipX + 14 + i * BLn * 0.3, cy - 8.6 * d]]); x.globalAlpha = 1; } });
  if (s.crestRow) { for (let i = 0; i < 16; i++) { const px = hipX - TL * 0.8 + i * (BLn + TL * 0.8) / 15; tri(x, K.AD[2], px - 1, cy - 9 * d * Math.min(1, 0.3 + i * 0.1), px + 1, cy - 9 * d * Math.min(1, 0.3 + i * 0.1), px - 0.6, cy - 9 * d * Math.min(1, 0.3 + i * 0.1) - 1.6); } }
  if (!s.legs) { if (s.flip !== 0) { flip(shX - 1, cy + 6.4 * d, fl * 1.08, fa - 0.1, K.B, s.flipW ?? 1); if (!s.noHind) flip(hipX + 6, cy + 6.4 * d, fl * (s.hindK ?? 0.9), fa + 0.3, K.B, s.flipW ?? 1); else if (s.hindLegs) flip(hipX + 4, cy + 6.6 * d, 4.4, 2.0, K.B, 1.6); } }
  else for (const px of [hipX + 9, shX + 2]) { part(x, tube([[px, cy + 5, 2.8], [px + 3.6, cy + 12, 1.8], [px + 1.4, cy + 17.4, 1.2]], 0.6), K.B); for (let i = 0; i < 3; i++) stroke(x, K.B[0], 0.5, [[px + 1.4, cy + 17.6], [px + 3.4 + i, cy + 19.4 - i * 0.6]]); }
  if (s.ceta) { // dolphins and orcas: a rounded melon, a beak, a smiling mouth line and no teeth on show
    headAt(x, nx, ny, K.hk, () => { const k = (s.hs ?? 1) * d, bk = s.ceta as number, X = nx - 3, Y = ny;
      part(x, tubeLoop([[X - 2, Y - 5.4 * k], [X + 4.6 * k, Y - 5.3 * k], [X + 8.8 * k, Y - 3.6 * k], [X + 10.2 * k, Y - 1.2 * k], [X + (10.2 + 5.6 * bk) * k, Y - 0.5 * k], [X + (10.2 + 7 * bk) * k, Y + 0.7 * k], [X + (10.2 + 5 * bk) * k, Y + 1.9 * k], [X + 9 * k, Y + 2.8 * k], [X + 4 * k, Y + 4.8 * k], [X - 2, Y + 5.4 * k]]), K.B, { soft: 1.1, fn: x => { x.globalAlpha = 0.9; part(x, tubeLoop([[X - 2, Y + 2.2 * k], [X + 6 * k, Y + 1.6 * k], [X + (10.2 + 6.6 * bk) * k, Y + 1 * k], [X + (10.2 + 5 * bk) * k, Y + 2.2 * k], [X + 9 * k, Y + 3.2 * k], [X + 4 * k, Y + 5.2 * k], [X - 2, Y + 5.8 * k]]), K.BL, { line: false, flat: true }); x.globalAlpha = 1;
        if (s.eyePatch) part(x, ell(X + 4.4 * k, Y - 1.9 * k, 2.6 * k, 1.2 * k, -0.2), K.BL, { line: false, flat: true }); } });
      stroke(x, K.B[0], 0.5, [[X + (10.2 + 6.8 * bk) * k, Y + 0.8 * k], [X + 11 * k, Y + 1.5 * k], [X + 7.6 * k, Y + 1.1 * k], [X + 6 * k, Y + 0.2 * k]], 0.5);
      dot(x, K.B[0], X + 1.6 * k, Y - 5.3 * k, 0.8 * k, 0.4 * k);
      eye(x, X + 6.2 * k, Y - 0.9 * k, 0.95 * K.er * k, K.B[0], s.iris ?? '#3a2a1c'); });
    return; }
  headAt(x, nx, ny, K.hk, () => dinoHead(x, K, { noTeeth: false, ...s, head: s.head ?? 'slim', pat: undefined, brow: undefined, crest: undefined }, nx - 2 * (s.hs ?? 1), ny - 0.4, ad));
}

// ---------------------------------------------------------------- big ground birds (terror birds, Gastornis, moa, teratorns)
export function fowl(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), ad = [0.5, 0.78, 1][st], leg = (s.leg ?? 26) * [0.86, 0.94, 1][st], b = s.bulk ?? 1, hx = 40, hy = 60 - leg, LEG = ramp(s.legC ?? '#8a7a56');
  const nl = s.neck ?? 16, na = s.neckA ?? 1.25, sx = hx + 11 * b, sy = hy - 7 * b, nx = sx + 3 + Math.cos(na) * nl, ny = sy - 3 - Math.sin(na) * nl, shaggy = !!s.shaggy;
  const legDraw = (dx: number, R: string[], LR: string[], dy = 0) => { const kx = hx + dx + 4.6, ky = hy + leg * 0.34, ax = hx + dx - 1.6, ay = hy + leg * 0.62;
    part(x, tube([[hx + dx, hy - 2, 6.4 * b], [hx + dx + 2.6, hy + leg * 0.16, 5 * b], [kx, ky, 2.8 * b]]), R, { fn: x => hair(x, K, hx + dx - 8, hy - 8, kx + 6, ky + 4, shaggy ? 3.4 : 2, 1.5, 3 + dx) });
    part(x, tube([[kx, ky, 2.5 * b], [ax, ay, 1.5 * Math.sqrt(b)]], 0.5), R, { fn: x => hair(x, K, ax - 4, ky - 3, kx + 4, ay + 2, 2, 1.4, 4) });
    part(x, tube([[ax, ay, 1.35 * Math.sqrt(b)], [ax + 1.4, (ay + 57) / 2, 1.2 * Math.sqrt(b)], [ax + 2.4, 57.2 + dy, 1.35 * Math.sqrt(b)]], 0.5), LR, { fn: x => { for (let i = 0; i < 7; i++) stroke(x, LR[1], 0.3, [[ax - 1.5, ay + 2 + i * 2], [ax + 4, ay + 2.4 + i * 2]], 0.6); } });
    part(x, tube([[ax + 1.8, 57.8 + dy, 1.2], [ax + 6.6, 57.9 + dy, 0.9]], 0.5), LR.map(c => shade(c, 0.85))); horn(x, CLAW, ax + 6.8, 57.6 + dy, ax + 8.4, 57.8 + dy, ax + 9.2, 59 + dy, 1.2);
    part(x, tube([[ax + 1.6, 58.6 + dy, 1.3], [ax + 6.6, 58.9 + dy, 1.05], [ax + 10, 59.2 + dy, 0.8]], 0.5), LR); horn(x, CLAW, ax + 9.8, 58.7 + dy, ax + 11.8, 58.8 + dy, ax + 13 * (s.claw ?? 1), 59.9 + dy, 1.5 * (s.claw ?? 1));
    horn(x, CLAW, ax + 0.8, 58.4 + dy, ax - 1.4, 58.6 + dy, ax - 2.6, 59.7 + dy, 1); };
  x.save(); x.translate(-5.5, -0.8); legDraw(0.01, K.D, LEG.map(c => shade(c, 0.72))); x.restore();
  // tail: a short fan of feathers
  const tf = (s.tailL ?? 1) * (0.7 + 0.3 * ad); for (let i = 0; i < 5; i++) { const a = Math.PI + 0.5 - i * 0.26; part(x, tube([[hx - 8 * b, hy - 3 + i * 0.8, 1.6], [hx - 8 * b + Math.cos(a) * 6 * tf, hy - 3 + i * 0.8 - Math.sin(a) * 6 * tf, 1.9], [hx - 8 * b + Math.cos(a) * 11 * tf, hy - 3 + i * 0.8 - Math.sin(a) * 11 * tf, 0.5]], 0.9, 0.3), i % 2 ? K.A : K.AD, { lw: 0.35, soft: 0.5 }); }
  const spine: TubePt[] = [[hx - 9 * b, hy - 1, 5.4 * b], [hx, hy - 3, 9.6 * b], [hx + 7 * b, hy - 5, 9.6 * b], [sx, sy, 6.8 * b], [sx + 3 + Math.cos(na + 0.35) * nl * 0.4, sy - 3 - Math.sin(na + 0.35) * nl * 0.4, 3.9 * (s.neckW ?? 1)], [sx + 3 + Math.cos(na + 0.1) * nl * 0.75, sy - 3 - Math.sin(na + 0.1) * nl * 0.75, 3.1 * (s.neckW ?? 1)], [nx, ny, 3 * (s.neckW ?? 1)]];
  const body = tube(spine, 0.6, 0.9), bb = [hx - 18, ny - 6, nx + 6, 60];
  part(x, body, K.B, { fn: x => { x.globalAlpha = 0.8; part(x, tube(spine.slice(0, 4).map(p => [p[0] + 1, p[1] + p[2] * 0.7, p[2] * 0.42] as TubePt)), K.BL, { line: false, flat: true }); x.globalAlpha = 1;
    if (shaggy) hair(x, K, bb[0], bb[1], bb[2], bb[3], 4.4, 2.2, 5, -0.5); else { x.globalAlpha = 0.6; pattern(x, K, 'feathers', bb[0], bb[1], bb[2], bb[3], 5); x.globalAlpha = 1; hair(x, K, bb[0], bb[1], bb[2], bb[3], 2, 1.1, 5, -0.5); }
    if (s.bareNeck) { x.globalAlpha = 0.95; part(x, tube(spine.slice(4).map(p => [p[0], p[1], p[2] + 1] as TubePt)), ramp(s.bareNeck), { line: false, flat: true }); x.globalAlpha = 1; } } });
  if (s.ruff) for (let i = 0; i < 7; i++) part(x, ell(sx + 0.5 + i * 0.9, sy - 5.6 + Math.abs(i - 3) * 0.7 + i * 0.5, 1.7, 2.3, 0.4), ramp(s.ruff), { lw: 0.3, soft: 0.5 });
  // wing: folded (small and useless in terror birds and moa-less; large in teratorns)
  const wg = s.wing ?? 1; if (wg > 0) { const wl = 15 * wg * b, wy = hy - 6 * b; part(x, tubeLoop([[sx - 1, wy - 2.6 * b], [sx + 2, wy + 2 * b], [sx - wl * 0.4, wy + 5.6 * b * Math.min(1.4, wg)], [sx - wl, wy + 4.4 * b * Math.min(1.5, wg)], [sx - wl * 1.2, wy + 2.4 * b + (wg > 1.2 ? 5 : 0)], [sx - wl * 0.6, wy - 1.4 * b]]), K.A, { lw: 0.5, soft: 0.8, fn: x => { for (let i = 0; i < 8; i++) { const t = i / 7; stroke(x, K.A[0], 0.3, [[sx - 1 - wl * 0.5 * t, wy - 2 * b + t], [sx - wl * (0.3 + 0.9 * t), wy + 5 * b * Math.min(1.4, wg) - t * 2 + (wg > 1.2 ? t * 4 : 0)]], 0.5); } x.globalAlpha = 0.45; part(x, tubeLoop([[sx - wl * 0.3, wy + 2 * b], [sx - wl * 0.4, wy + 7 * b * wg], [sx - wl * 1.3, wy + 9 * b], [sx - wl * 1.2, wy + 1 * b]]), K.AD, { line: false, flat: true }); x.globalAlpha = 1; } }); }
  legDraw(0, K.B, LEG);
  headAt(x, nx, ny, K.hk, () => { const hs = s.hs ?? 1, X = nx - 2, Y = ny - 1, bk = s.beak ?? 'hook', BK = ramp(s.beakC ?? '#d8b25a'), bl = (bk === 'massive' ? 11.5 : bk === 'hook' ? 13 : bk === 'vulture' ? 8.4 : 7.4) * hs * (s.beakK ?? 1), bh = (bk === 'massive' ? 10.6 : bk === 'hook' ? 9.4 : bk === 'vulture' ? 5 : 3.6) * hs * (s.beakH ?? s.beakK ?? 1), r0 = (bk === 'moa' ? 3.6 : 5.2) * hs;
    const skull = s.bareHead ? ramp(s.bareHead) : K.B;
    if (bk === 'hook' || bk === 'vulture') { part(x, tubeLoop([[X + r0 * 0.9, Y + bh * 0.1], [X + r0 + bl * 0.55, Y + bh * 0.22], [X + r0 + bl * 0.8, Y + bh * 0.5], [X + r0 + bl * 0.4, Y + bh * 0.56], [X + r0 * 0.7, Y + bh * 0.46]]), BK.map(c => shade(c, 0.8)), { lw: 0.5 });
      part(x, tubeLoop([[X + r0 * 0.6, Y - bh * 0.5], [X + r0 + bl * 0.45, Y - bh * 0.56], [X + r0 + bl * 0.86, Y - bh * 0.3], [X + r0 + bl * 1.0, Y + bh * 0.14], [X + r0 + bl * 0.93, Y + bh * 0.52], [X + r0 + bl * 0.8, Y + bh * 0.2], [X + r0 + bl * 0.4, Y + bh * 0.16], [X + r0 * 0.6, Y + bh * 0.16]]), BK, { lw: 0.55, fn: x => { x.globalAlpha = 0.4; dot(x, BK[0], X + r0 + bl * 0.94, Y + bh * 0.3, bl * 0.12, bh * 0.3); x.globalAlpha = 1; } }); dot(x, BK[0], X + r0 + bl * 0.34, Y - bh * 0.22, 0.9 * hs, 0.5 * hs, 0.2); }
    else if (bk === 'massive') { part(x, tubeLoop([[X + r0 * 0.7, Y + bh * 0.08], [X + r0 + bl * 0.6, Y + bh * 0.14], [X + r0 + bl * 0.9, Y + bh * 0.2], [X + r0 + bl * 0.6, Y + bh * 0.5], [X + r0 * 0.7, Y + bh * 0.52]]), BK.map(c => shade(c, 0.8)), { lw: 0.5 });
      part(x, tubeLoop([[X + r0 * 0.5, Y - bh * 0.5], [X + r0 + bl * 0.4, Y - bh * 0.62], [X + r0 + bl * 0.84, Y - bh * 0.34], [X + r0 + bl * 1.0, Y + bh * 0.06], [X + r0 + bl * 0.9, Y + bh * 0.22], [X + r0 + bl * 0.4, Y + bh * 0.12], [X + r0 * 0.5, Y + bh * 0.12]]), BK, { lw: 0.55 }); dot(x, BK[0], X + r0 + bl * 0.3, Y - bh * 0.26, 0.9 * hs, 0.5 * hs, 0.2); }
    else { part(x, tubeLoop([[X + r0 * 0.7, Y - bh * 0.5], [X + r0 + bl * 0.6, Y - bh * 0.3], [X + r0 + bl, Y + bh * 0.2], [X + r0 + bl * 0.6, Y + bh * 0.5], [X + r0 * 0.7, Y + bh * 0.6]]), BK, { lw: 0.5 }); stroke(x, BK[0], 0.45, [[X + r0 * 0.8, Y + bh * 0.16], [X + r0 + bl * 0.6, Y + bh * 0.2], [X + r0 + bl * 0.98, Y + bh * 0.22]]); }
    part(x, ell(X + r0 * 0.36, Y - 0.2, r0, r0 * 0.9), skull, { fn: x => { if (!s.bareHead) hair(x, K, X - r0, Y - r0, X + r0 * 1.6, Y + r0, shaggy ? 2.4 : 1.6, 1.6, 9, 0.5); else for (let i = 0; i < 4; i++) stroke(x, skull[1], 0.35, [[X - r0 * 0.4 + i * 1.6, Y - r0 * 0.6], [X - r0 * 0.2 + i * 1.6, Y + r0 * 0.6]], 0.5); } });
    if (s.crestF) for (let i = 0; i < 5; i++) part(x, tube([[X - r0 * 0.1 + i * 0.9, Y - r0 * 0.7, 0.8], [X - r0 * 0.6 + i * 0.5, Y - r0 * 1.2, 0.9], [X - r0 * 1.2 + i * 0.3, Y - r0 * 1.3 + i * 0.5, 0.3]], 1, 0.3), K.AD, { lw: 0.3, soft: 0.4 });
    const er = (bk === 'moa' ? 0.95 : 1.2) * K.er * hs; eye(x, X + r0 * 0.7, Y - r0 * 0.26, er, '#1a1410', s.iris ?? '#e0a030'); if (bk === 'hook' || bk === 'vulture') stroke(x, K.B[0], 0.6, [[X + r0 * 0.7 - er * 1.7, Y - r0 * 0.26 - er * 1.3], [X + r0 * 0.7, Y - r0 * 0.26 - er * 1.6], [X + r0 * 0.7 + er * 1.8, Y - r0 * 0.26 - er * 0.7]], 0.85); });
}

// ---------------------------------------------------------------- sharks and shark-like fishes
export function shark(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s), ad = [0.5, 0.78, 1][st], d = s.depth ?? 1, cy = 36, L = s.len ?? 1, tipX = 46 + 36 * L, tailX = 46 - 30 * L, sn = s.blunt ? 3.4 : 2.2;
  const spine: TubePt[] = [[tailX, cy + 0.6, 1.7], [tailX + 12 * L, cy + 0.4, 4 * d], [46 - 4 * L, cy - 0.4, 8.2 * d], [46 + 12 * L, cy - 0.6, 8.6 * d], [46 + 25 * L, cy, 6.2 * d], [tipX - 3, cy + 1.2 * d, sn * d]];
  const body = tube(spine, s.blunt ? 0.9 : 1.2, 0.5), fin = (P: Pt[], R: string[]) => part(x, tubeLoop(P), R, { lw: 0.5, soft: 0.8, fn: x => { for (let i = 1; i < P.length - 1; i++) stroke(x, R[1], 0.3, [P[0], [(P[0][0] + P[i][0]) / 2 - 0.6, (P[0][1] + P[i][1]) / 2], P[i]], 0.35); } });
  // tail fin: tall upper lobe, shorter lower lobe (lunate in fast open-water sharks)
  const lo = s.lunate ? 0.86 : 0.55, tk = 0.7 + 0.3 * ad;
  fin([[tailX + 3, cy + 0.6], [tailX - 3, cy - 7 * tk], [tailX - 10 * tk, cy - 17 * tk * d], [tailX - 6, cy - 5], [tailX - 3.6, cy + 0.6], [tailX - 6, cy + 6 * lo], [tailX - 9 * tk * lo, cy + 16 * tk * lo * d], [tailX - 1, cy + 6 * lo]], K.B);
  fin([[46 + 14 * L, cy + 5 * d], [46 + 6 * L, cy + 13 * d], [46 + 2 * L, cy + 19 * d * tk], [46 + 4 * L, cy + 10 * d], [46 + 8 * L, cy + 6 * d]], K.D); // far pectoral
  // dorsal fins
  if (s.anvil) { const k = 0.4 + 0.6 * ad, ax = 46 + 4 * L, ay = cy - 8 * d; part(x, tubeLoop([[ax - 3.4, ay + 1], [ax - 2, ay - 6 * k], [ax - 6 * k, ay - 10 * k], [ax - 6.4 * k, ay - 12.6 * k], [ax + 8 * k, ay - 12.4 * k], [ax + 8.6 * k, ay - 10 * k], [ax + 3.4, ay - 6 * k], [ax + 4.4, ay + 1]]), K.A, { lw: 0.5 }); for (let i = 0; i < 13; i++) tri(x, '#efe6d0', ax - 6 * k + i * 1.1 * k, ay - 12.3 * k, ax - 5.2 * k + i * 1.1 * k, ay - 12.3 * k, ax - 5.6 * k + i * 1.1 * k, ay - 14 * k); for (let i = 0; i < 9; i++) tri(x, '#efe6d0', 46 + 20 * L + i * 1.05, cy - 6.6 * d - (i < 5 ? i * 0.12 : (8 - i) * 0.12), 46 + 20.8 * L + i * 1.05, cy - 6.6 * d, 46 + 20.4 * L + i * 1.05, cy - 8.2 * d); }
  else fin([[46 - 1 * L, cy - 7.6 * d], [46 + 2 * L, cy - 13 * d], [46 + 4 * L, cy - (9 + 9.5 * tk) * d], [46 + 7 * L, cy - 12 * d], [46 + 12 * L, cy - 7.6 * d]], K.B);
  if (s.finSpines) { horn(x, HORN, 46 + 11 * L, cy - 8 * d, 46 + 8 * L, cy - 12 * d, 46 + 5.6 * L, cy - 16 * d * tk, 1.6); horn(x, HORN, 46 - 13 * L, cy - 6 * d, 46 - 15 * L, cy - 8.6 * d, 46 - 16.6 * L, cy - 11 * d * tk, 1.2); }
  fin([[46 - 20 * L, cy - 4.4 * d], [46 - 18.6 * L, cy - 8.4 * d * tk], [46 - 15 * L, cy - 5.4 * d]], K.B);
  if (!s.noAnal) fin([[46 - 19 * L, cy + 4 * d], [46 - 18 * L, cy + 7.6 * d * tk], [46 - 14.6 * L, cy + 4.6 * d]], K.D);
  fin([[46 - 6 * L, cy + 6.4 * d], [46 - 7.6 * L, cy + 11 * d * tk], [46 - 1 * L, cy + 7 * d]], K.D);
  part(x, body, K.B, { soft: 1.3, fn: x => {
    const bl = tube(spine.map(p => [p[0], p[1] + p[2] * 0.62, p[2] * 0.52] as TubePt), s.blunt ? 0.9 : 1.2, 0.5); x.globalAlpha = 0.97; part(x, bl, s.bellyC ? ramp(s.bellyC) : K.BL, { line: false, flat: true }); x.globalAlpha = 1;
    markings(x, K, s.pat ?? 'countershade', spine, 3); pattern(x, K, 'none', tailX - 2, cy - 12 * d, tipX + 2, cy + 12 * d, 5);
    for (let i = 0; i < 5; i++) stroke(x, K.B[0], 0.55, [[46 + (19.5 - i * 1.9) * L, cy - 3.4 * d], [46 + (18.9 - i * 1.9) * L, cy + 0.4 * d], [46 + (19.6 - i * 1.9) * L, cy + 3.6 * d]], 0.7);
    x.globalAlpha = 0.22; stroke(x, K.B[5], 0.9, [[46 - 16 * L, cy - 4.6 * d], [46, cy - 7 * d], [46 + 20 * L, cy - 5.4 * d]]); x.globalAlpha = 1; } });
  fin([[46 + 15 * L, cy + 5.4 * d], [46 + 8 * L, cy + 12 * d], [46 + 1 * L, cy + 21 * d * tk], [46 + 4.6 * L, cy + 11 * d], [46 + 8.6 * L, cy + 6.6 * d]], K.B);
  // head details
  const hk = K.hk, ex = tipX - 9.6 * L, ey = cy - 0.8 * d, mx = tipX - 4.6;
  if (s.whorl) { const k = (0.5 + 0.5 * ad) * (s.whorl as number), wx = tipX - 7.6, wy = cy + 5.4 * d; stroke(x, K.B[0], 0.6, [[tipX - 14, cy + 4.4 * d], [tipX - 9, cy + 3.4 * d], [tipX - 2.6, cy + 3.2 * d]]);
    part(x, ell(wx, wy + 0.6, 5.4 * k, 5.2 * k), ramp('#7a3a3a'), { lw: 0.5 }); for (let i = 0; i < 26; i++) { const a = -2.3 + i * 0.36, r = (5.2 - i * 0.14) * k * (1 - Math.max(0, i - 13) * 0.045), l = (2.3 - i * 0.05) * k; if (r < 1) break; const c = Math.cos(a), sn2 = Math.sin(a); part(x, poly([[wx + c * (r - 0.6) - sn2 * 0.75 * k, wy + sn2 * (r - 0.6) + c * 0.75 * k], [wx + c * (r - 0.6) + sn2 * 0.75 * k, wy + sn2 * (r - 0.6) - c * 0.75 * k], [wx + Math.cos(a - 0.22) * (r + l), wy + Math.sin(a - 0.22) * (r + l)]]), ['#6a5e48', '#b8ac90', '#ddd2b6', '#efe6d0', '#fbf6ea', '#ffffff'], { lw: 0.3, flat: true }); } }
  else if (s.scissor) { const k = 0.5 + 0.5 * ad; for (const dir of [-1, 1]) { const R = ramp('#8a4a44'); part(x, tube([[tipX - 9, cy + (2.6 + dir * 0.8) * d, 1.5], [tipX - 2, cy + (2.6 + dir * 2.2) * d, 1.4], [tipX + 5 * k, cy + (2.6 + dir * 4.6 * k) * d, 1.1]], 0.6), R, { lw: 0.45 }); for (let i = 0; i < 7; i++) { const t = i / 6, px = tipX - 7 + t * (12 * k), py = cy + (2.6 + dir * (1.2 + t * 3.2 * k)) * d; tri(x, '#f6efdc', px - 0.9, py - dir * 0.8, px + 0.9, py - dir * 0.9, px + 0.8, py - dir * 3.2 * k); } } }
  else { const gape = (s.gapeK ?? 1) * d; part(x, tubeLoop([[mx + 1.6, cy + 2.6 * d], [mx - 3, cy + 2.8 * d], [mx - 9.6, cy + 3.6 * d + gape * 0.3], [mx - 10.6, cy + 5.2 * d], [mx - 5, cy + 4.6 * d + gape], [mx + 0.4, cy + 3.6 * d + gape * 0.5]]), ramp('#5a2024'), { lw: 0.5, flat: true });
    const tn = s.bigTeeth ? 6 : 8, tl = (s.bigTeeth ? 2.2 : 1.1) * (0.7 + 0.3 * ad); teeth(x, '#fbf7ea', mx - 9.4, cy + 3.5 * d + gape * 0.25, mx + 1.2, cy + 2.7 * d, tn, tl, 1); teeth(x, '#f2ecd8', mx - 9, cy + 5 * d + gape * 0.55, mx + 0.2, cy + 3.7 * d + gape * 0.55, tn - 1, tl * 0.8, -1); }
  dot(x, K.B[0], tipX - 3.4, cy + 0.4 * d, 0.7, 0.4, 0.4);
  const er = (s.eyeK ?? 1) * 1.15 * K.er * hk; dot(x, '#0c0c10', ex, ey, er, er); x.strokeStyle = K.B[1]; x.lineWidth = 0.3; x.beginPath(); x.arc(ex, ey, er + 0.2, 0, 7); x.stroke(); dot(x, '#ffffff', ex - er * 0.3, ey - er * 0.35, er * 0.28);
}

export const PLANS: Record<string, (x: Ctx, st: number, s: Spec) => void> = { ptero, sea, fowl, shark };
void rng; void line; void tri; void poly; void HORN; void BEAK; void scaly;
