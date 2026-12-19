// Parametric body plans, part B: mammals, birds, flying reptiles, bats, sea reptiles and fish. Face right, feet on y=60.
import type { Ctx } from './lib';
import { Path2D } from '@napi-rs/canvas';
import { tube, poly, ell, tubeLoop, part, F, eye, line, curve, dot, tri, teeth, type TubePt, type Pt } from './geom';
import { ramp, young, dark } from './geom';
import { mix } from './lib';
import { kit, headAt, pattern, type Spec, type Kit } from './plans-a';

const clipTo = (x: Ctx, s: string, fn: () => void) => { x.save(); x.clip(new Path2D(s)); fn(); x.restore(); };
function furEdge(x: Ctx, K: Kit, x0: number, y0: number, x1: number, y1: number, n: number, len: number) { for (let i = 0; i <= n; i++) { const t = i / n, px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t; tri(x, K.B[2], px - 1.4, py - 0.5, px + 1.4, py - 0.5, px + (i % 2 ? 0.8 : -0.6), py + len); } }

// ---------------------------------------------------------------- mammals
export function mammal(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s); const legH = s.legH ?? 1, bulk = s.bulk ?? 1, len = s.len ?? 1, ad = [0.45, 0.75, 1][st], wool = s.fur === 'woolly';
  const top = 60 - 22 * legH - 9 * bulk; // body centre y
  const hipX = 44 - 15 * len, shX = 44 + 13 * len;
  const leg = (px: number, R: string[], front: boolean) => {
    const w = (front ? 3.6 : 4.4) * bulk * (s.legW ?? 1);
    if (s.plantigrade || s.legW) { part(x, tube([[px, top + 3, w * 1.3], [px + (front ? 1 : -1), top + 14 * legH, w], [px, 57.8, w * 0.95]], 0.3), R); part(x, ell(px + 1.5, 58.4, w * 1.25, 1.6), R); }
    else {
      const kx = px + (front ? 0.5 : -2.5), ky = top + 12 * legH, ax = px + (front ? 1 : 1.5), ay = top + 20 * legH;
      part(x, tube([[px, top + 2, w * 1.25], [kx, ky, w * 0.75]]), R); part(x, tube([[kx, ky, w * 0.62], [ax, Math.min(57, ay), w * 0.5], [ax + 0.5, 58, w * 0.48]], 0.3), R);
      if (s.hoof) tri(x, '#3a3228', ax - w * 0.5, 57.6, ax + w * 0.9, 57.6, ax + w * 0.4, 60); else part(x, ell(ax + 1.4, 58.8, w * 0.75, 1.2), R);
    }
    if (wool) furEdge(x, K, px - w, top + 14 * legH, px + w, top + 14 * legH, 4, 3);
    if (s.bigClaws && front) for (let i = 0; i < 3; i++) tri(x, '#efe6d0', px + 1 + i * 1.6, 58.4, px + 2 + i * 1.6, 58.4, px + 3.6 + i * 1.6, 60.2);
  };
  leg(hipX - 3, K.D, false); leg(shX - 3, K.D, true);
  // tail
  const tk = s.tail ?? 'long';
  if (tk === 'long' || tk === 'thin') part(x, tube([[hipX - 4, top - 2, 3 * bulk], [hipX - 14 * len, top + 4, 2], [hipX - 22 * len, top + 12, tk === 'thin' ? 0.8 : 1.4]], 0.8), K.B, { fn: x => pattern(x, K, s.fur ? 'fur' : 'none', hipX - 30, top - 6, hipX, top + 16) });
  if (tk === 'bushy') part(x, tube([[hipX - 4, top - 2, 3.4], [hipX - 14, top - 8, 5.6], [hipX - 18, top - 18, 4.4], [hipX - 14, top - 24, 2.2]], 0.8), K.B, { fn: x => pattern(x, K, 'fur', hipX - 24, top - 30, hipX, top + 4) });
  if (tk === 'flat') part(x, tubeLoop([[hipX - 2, top + 2], [hipX - 10, top + 6], [hipX - 22, top + 8], [hipX - 24, top + 12], [hipX - 10, top + 11], [hipX, top + 6]]), K.AD, { fn: x => pattern(x, K, 'scales', hipX - 26, top, hipX, top + 14) });
  if (tk === 'short') part(x, tube([[hipX - 4, top - 2, 2.4], [hipX - 8, top + 3, 1.4]], 0.8), K.B);
  if (tk === 'stub' && s.shell) part(x, tube([[hipX - 6, top + 2, 4], [hipX - 16, top + 10, 2.6]], 0.6), K.A, { fn: x => { for (let i = 0; i < 4; i++) line(x, K.AD[1], 0.6, hipX - 7 - i * 2.6, top + 0, hipX - 9 - i * 2.6, top + 12); } });
  // body
  const bpts: TubePt[] = [[hipX - 3, top, 8.6 * bulk], [(hipX + shX) / 2, top - (s.hump ? 2 : 0), 10 * bulk], [shX + 3, top - (s.hump ? 3 : 0), 9 * bulk]];
  const bodyPath = tube(bpts);
  part(x, bodyPath, K.B, { fn: x => { dot(x, K.BL[3], (hipX + shX) / 2, top + 8 * bulk, (shX - hipX) / 2 + 3, 3.4 * bulk); pattern(x, K, s.fur === 'none' ? 'none' : 'fur', hipX - 12, top - 14, shX + 14, top + 12, 41); if (s.pat) pattern(x, K, s.pat, hipX - 12, top - 14, shX + 14, top + 12, 41); } });
  if (s.hump) part(x, ell(shX - 2, top - 8 * bulk, 8 * bulk, 5 * bulk), K.B, { fn: x => pattern(x, K, 'fur', shX - 10, top - 14, shX + 6, top) });
  if (wool) furEdge(x, K, hipX - 6, top + 8 * bulk, shX + 8, top + 8 * bulk, 14, 4.5);
  if (s.shell) part(x, tubeLoop([[hipX - 8, top + 6], [hipX - 6, top - 8 * bulk], [(hipX + shX) / 2, top - 13 * bulk], [shX + 4, top - 8 * bulk], [shX + 6, top + 6]]), K.A, { fn: x => { for (let yy = top - 14; yy < top + 8; yy += 3.2) for (let xx = hipX - 10 + ((yy / 3.2) % 2) * 1.6; xx < shX + 8; xx += 3.2) { x.strokeStyle = K.AD[1]; x.lineWidth = 0.6; x.beginPath(); x.ellipse(xx, yy, 1.4, 1.4, 0, 0, 7); x.stroke(); } } });
  // head and neck
  const hk = s.headKind ?? 'dog', nl = (s.neck ?? 0.3) * 18;
  const nx = shX + 7 + nl * 0.6, ny = top - 5 - nl - (s.headUp ?? 0);
  part(x, tube([[shX + 2, top - 1, 7.4 * bulk], [nx, ny, Math.max(3.6, 5.6 * bulk - nl * 0.1)]]), K.B, { fn: x => pattern(x, K, s.fur === 'none' ? 'none' : 'fur', shX - 4, ny - 8, nx + 6, top + 8, 42) });
  if (s.mane) part(x, tubeLoop([[shX - 4, top - 8], [nx - 2, ny - 7], [nx + 3, ny + 4], [shX + 6, top + 8], [shX - 6, top + 4]]), K.A, { fn: x => pattern(x, K, 'fur', shX - 8, ny - 8, nx + 6, top + 8) });
  leg(hipX + 2, K.B, false); leg(shX + 3, K.B, true);
  headAt(x, nx, ny, K.hk, () => mamHead(x, K, s, hk, nx - 2, ny, ad));
}
function mamHead(x: Ctx, K: Kit, s: Spec, hk: string, X: number, Y: number, ad: number) {
  const hd = s.head ?? 1; let hl = 12 * hd, hh = 8 * hd;
  const shapes: Record<string, [number, number]> = { cat: [10, 8.4], dog: [14, 7.6], bear: [13, 9], horse: [17, 7], rodent: [10, 7.4], primate: [8.6, 8.4], anteater: [18, 5], elephant: [12, 12], rhino: [17, 9], sloth: [11, 8], deer: [15, 7], wombat: [12, 10], hippo: [15, 10], opossum: [13, 6.6], uinta: [16, 9], whale: [20, 7], bat: [7, 6], beaver: [11, 9] };
  [hl, hh] = (shapes[hk] ?? [12, 8]).map(v => v * hd) as [number, number];
  if (s.ears !== 'none') { const eh = s.ears === 'big' ? 6 : s.ears === 'round' ? 3 : 4.6; if (s.ears === 'round' || hk === 'bear' || hk === 'wombat' || hk === 'beaver') part(x, ell(X + hl * 0.15, Y - hh * 0.55, 2.2, 2), K.B); else part(x, poly([[X + hl * 0.05, Y - hh * 0.35], [X + hl * 0.12, Y - hh * 0.5 - eh], [X + hl * 0.32, Y - hh * 0.4]]), K.B, { fn: x => dot(x, K.A[4], X + hl * 0.16, Y - hh * 0.5 - eh * 0.4, 0.8, eh * 0.3) }); }
  if (s.antlers) { const sp = 16 * ad; part(x, tube([[X + hl * 0.2, Y - hh * 0.5, 1.4], [X - 2, Y - hh * 0.5 - sp * 0.5, 1.3], [X - sp * 0.8, Y - hh * 0.5 - sp * 0.7, 1.5], [X - sp * 1.2, Y - hh * 0.5 - sp * 0.4, 1.2]], 1, 0.6), ['#4a3a24', '#7a6040', '#a8885a', '#c8a878', '#dcc29a', '#ecd8b6']);
    part(x, tubeLoop([[X - sp * 0.2, Y - hh * 0.5 - sp * 0.6], [X - sp * 0.8, Y - hh * 0.5 - sp * 1.05], [X - sp * 1.25, Y - hh * 0.5 - sp * 0.85], [X - sp * 0.9, Y - hh * 0.5 - sp * 0.55]]), ['#4a3a24', '#7a6040', '#a8885a', '#c8a878', '#dcc29a', '#ecd8b6']);
    for (let i = 0; i < 4; i++) tri(x, '#c8a878', X - sp * (0.4 + i * 0.22), Y - hh * 0.5 - sp * (0.9 + (i % 2) * 0.1), X - sp * (0.3 + i * 0.22), Y - hh * 0.5 - sp * 0.9, X - sp * (0.35 + i * 0.22), Y - hh * 0.5 - sp * 1.25); }
  let P: Pt[] = [[X, Y + hh * 0.35], [X - 1, Y - hh * 0.4], [X + hl * 0.35, Y - hh * 0.6], [X + hl * 0.8, Y - hh * 0.25], [X + hl, Y + hh * 0.05], [X + hl * 0.95, Y + hh * 0.35], [X + hl * 0.5, Y + hh * 0.5], [X + 1, Y + hh * 0.5]];
  if (hk === 'cat' || hk === 'primate' || hk === 'bat') P = [[X, Y + hh * 0.4], [X - 1, Y - hh * 0.3], [X + hl * 0.3, Y - hh * 0.6], [X + hl * 0.75, Y - hh * 0.4], [X + hl, Y], [X + hl * 0.9, Y + hh * 0.42], [X + hl * 0.4, Y + hh * 0.55]];
  if (hk === 'elephant') P = [[X - 1, Y + hh * 0.3], [X - 2, Y - hh * 0.5], [X + hl * 0.3, Y - hh * 0.9], [X + hl * 0.8, Y - hh * 0.5], [X + hl, Y + hh * 0.2], [X + hl * 0.6, Y + hh * 0.55], [X + 1, Y + hh * 0.5]];
  if (hk === 'anteater') P = [[X, Y + hh * 0.4], [X, Y - hh * 0.5], [X + hl * 0.4, Y - hh * 0.3], [X + hl, Y + hh * 0.05], [X + hl, Y + hh * 0.35], [X + hl * 0.4, Y + hh * 0.4]];
  part(x, tubeLoop(P), K.B, { fn: x => { dot(x, K.BL[3], X + hl * 0.55, Y + hh * 0.4, hl * 0.4, hh * 0.15); pattern(x, K, s.fur === 'none' ? 'none' : 'fur', X - 2, Y - hh, X + hl, Y + hh, 7); if (s.facePat) dot(x, K.A[3], X + hl * 0.35, Y - hh * 0.05, hl * 0.18, hh * 0.3); } });
  if (s.ears === 'big' && hk === 'elephant') part(x, ell(X + hl * 0.15, Y - hh * 0.05, 4, 5.2), K.D);
  if (s.trunk) { const tl = s.trunk * 14 * (0.6 + 0.4 * ad); part(x, tube([[X + hl * 0.85, Y + hh * 0.05, 3], [X + hl * 1.05, Y + hh * 0.5 + tl * 0.4, 2.4], [X + hl * 0.95, Y + hh * 0.5 + tl * 0.8, 1.8], [X + hl * 1.12, Y + hh * 0.55 + tl, 1.6]], 0.8), K.B, { fn: x => { for (let i = 0; i < 8; i++) line(x, K.B[2], 0.5, X + hl * 0.8, Y + hh * 0.3 + i * tl / 7, X + hl * 1.2, Y + hh * 0.3 + i * tl / 7); } }); }
  if (s.tusks) { const tl2 = s.tusks * 16 * ad; part(x, tube([[X + hl * 0.75, Y + hh * 0.35, 1.6], [X + hl * 0.95 + tl2 * 0.3, Y + hh * 0.4 + tl2 * 0.55, 1.4], [X + hl * 1.05 + tl2 * 0.75, Y + hh * 0.2 + tl2 * 0.35, 0.8]], 0.6), ['#5a4e3a', '#9a8c70', '#c8bc9e', '#e4dac0', '#f2ead6', '#fffaf0']); }
  if (s.horns === 'nose') { tri(x, '#d8ccae', X + hl * 0.62, Y - hh * 0.45, X + hl * 0.88, Y - hh * 0.25, X + hl * (0.72 + 0.25 * (s.hornLean ?? 1)), Y - hh * 0.45 - 12 * ad); tri(x, '#c8bc9e', X + hl * 0.35, Y - hh * 0.58, X + hl * 0.5, Y - hh * 0.55, X + hl * 0.42, Y - hh * 0.58 - 5 * ad); }
  if (s.horns === 'knobs') for (const [a, b] of [[0.2, 0.6], [0.45, 0.55], [0.8, 0.32]]) part(x, tube([[X + hl * a, Y - hh * b, 1.6], [X + hl * a, Y - hh * b - 4 * ad, 1.8]], 1, 0.3), K.B);
  const lipY = Y + hh * 0.22;
  if (hk !== 'elephant' && hk !== 'anteater') curve(x, K.B[0], 0.8, X + hl * 0.35, lipY, X + hl * 0.65, lipY + 0.5, X + hl * 0.98, lipY - 0.2);
  if (s.sabre) part(x, poly([[X + hl * 0.62, lipY - 0.4], [X + hl * 0.8, lipY - 0.4], [X + hl * 0.7, lipY + 11 * ad], [X + hl * 0.6, lipY + 9 * ad]]), ['#6a5e48', '#b8ac90', '#ddd2b6', '#efe6d0', '#fbf6ea', '#ffffff']);
  else if (s.fangs) { tri(x, '#f4ecd8', X + hl * 0.72, lipY, X + hl * 0.82, lipY, X + hl * 0.76, lipY + 2.6); }
  if (hk === 'rodent' || hk === 'beaver') { F(x, '#e8a040'); x.fillRect(X + hl * 0.86, lipY - 0.2, 1.6, hk === 'beaver' ? 3.6 : 2.4); }
  if (hk !== 'elephant') dot(x, '#2a1e18', X + hl * 0.98, Y - hh * 0.02, 1, 0.8);
  eye(x, X + hl * (hk === 'horse' || hk === 'deer' ? 0.32 : 0.42), Y - hh * 0.2, (hk === 'primate' || hk === 'bat' ? 1.5 : 1.15) * K.er, K.B[0], s.iris ?? '#c89040');
}

// ---------------------------------------------------------------- birds (and Archaeopteryx)
export function bird(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s); const legH = s.legH ?? 1, bulk = s.bulk ?? 1, ad = [0.45, 0.75, 1][st];
  const hy = 60 - 24 * legH, hx = 42;
  const leg = (dx: number, R: string[]) => { const kx = hx + dx + 3, ky = hy + 10 * legH, ax = hx + dx - 1, ay = hy + 19 * legH; part(x, tube([[hx + dx, hy - 2, 6 * bulk], [kx, ky, 3 * bulk]]), R); line(x, '#7a6a48', 2 * bulk, kx, ky, ax, ay, ax + 1, 58.5); line(x, '#7a6a48', 1.2, ax, 59, ax + 7, 59.5); line(x, '#7a6a48', 1.2, ax, 59, ax - 3, 59.5); };
  leg(-5, K.D);
  if (s.boneTail) part(x, tube([[hx - 8, hy - 4, 3.4], [hx - 24, hy - 2, 2], [hx - 40, hy + 1, 1]], 0.8), K.B, { fn: x => { for (let i = 0; i < 12; i++) part(x, poly([[hx - 10 - i * 2.6, hy - 2], [hx - 14 - i * 2.6, hy - 6 - (i % 2)], [hx - 13 - i * 2.6, hy + 3 + (i % 2)]]), K.A, { line: false }); } });
  else part(x, poly([[hx - 6, hy - 6], [hx - 20 * (s.tailL ?? 1), hy - 10], [hx - 22 * (s.tailL ?? 1), hy - 2], [hx - 6, hy + 2]]), K.A, { fn: x => pattern(x, K, 'feathers', hx - 24, hy - 12, hx, hy + 4) });
  const cx = hx + 10;
  const bodyP = tube([[hx - 8, hy - 3, 8 * bulk], [hx + 4, hy - 4, 11 * bulk], [cx + 4, hy - 8, 8 * bulk]]);
  part(x, bodyP, K.B, { fn: x => { dot(x, K.BL[3], hx + 4, hy + 4 * bulk, 13 * bulk, 5 * bulk); pattern(x, K, 'feathers', hx - 20, hy - 20, cx + 14, hy + 10); } });
  if (s.fly) part(x, tubeLoop([[hx - 2, hy - 10], [hx - 10, hy - 26], [hx - 28, hy - 36], [hx - 12, hy - 30], [hx + 2, hy - 22], [hx + 10, hy - 12]]), K.A, { fn: x => { for (let i = 0; i < 7; i++) line(x, K.AD[1], 0.6, hx + 2 - i * 3, hy - 12, hx - 6 - i * 3.4, hy - 28 - i * 1.2); } });
  else part(x, tubeLoop([[hx - 6, hy - 8], [hx + 8, hy - 10], [hx + 12, hy - 4], [hx, hy + 2], [hx - 12, hy]]), K.A, { fn: x => pattern(x, K, 'feathers', hx - 14, hy - 12, hx + 14, hy + 4) });
  if (s.handClaws) claws(x, hx + 11, hy - 4);
  const nl = (s.neck ?? 0.6) * 22, nx = cx + 6 + nl * 0.3, ny = hy - 10 - nl;
  part(x, tube([[cx + 3, hy - 8, 6 * bulk], [cx + 5 + nl * 0.2, hy - 10 - nl * 0.5, 4], [nx, ny, 3.6]]), K.B, { fn: x => pattern(x, K, 'feathers', cx - 4, ny - 4, nx + 6, hy) });
  leg(1, K.B);
  headAt(x, nx, ny, K.hk, () => {
    const X = nx - 2, Y = ny, hh = 7.6 * (s.head ?? 1);
    part(x, ell(X + 3, Y - 1, 5.2 * (s.head ?? 1), hh * 0.55), K.B, { fn: x => pattern(x, K, 'feathers', X - 4, Y - 8, X + 10, Y + 6) });
    const bk = s.beak ?? 'straight', bl = (bk === 'massive' ? 11 : bk === 'hook' ? 8 : 7) * (s.head ?? 1), bh = bk === 'massive' ? hh * 0.9 : hh * 0.45;
    if (s.teethJaw) { part(x, tubeLoop([[X + 6, Y - 2.6], [X + 6 + bl, Y + 0.2], [X + 6 + bl * 0.9, Y + 1.6], [X + 6, Y + 2]]), K.B); teeth(x, '#f4ecd8', X + 7, Y + 0.6, X + 5 + bl, Y + 0.8, 4, 0.9); }
    else { part(x, tubeLoop(bk === 'hook' ? [[X + 6, Y - bh * 0.6], [X + 6 + bl * 0.8, Y - bh * 0.5], [X + 6 + bl, Y + bh * 0.4], [X + 6 + bl * 0.7, Y + bh * 0.2], [X + 6, Y + bh * 0.6]] : [[X + 5, Y - bh * 0.7], [X + 6 + bl * 0.6, Y - bh * 0.55], [X + 6 + bl, Y + bh * 0.1], [X + 6 + bl * 0.5, Y + bh * 0.6], [X + 5, Y + bh * 0.7]]), ['#4a3a1c', '#8a6a30', '#c09a48', '#dcb860', '#ecd088', '#f6e4b0']); curve(x, '#4a3a1c', 0.6, X + 6, Y + 0.2, X + 6 + bl * 0.5, Y + 0.6, X + 6 + bl * 0.95, Y + 0.3); }
    if (s.bareHead) dot(x, '#c86a50', X + 3, Y - 1, 4, 3);
    eye(x, X + 4, Y - 2, 1.15 * K.er, '#1a1410', s.iris ?? '#e0a030');
  });
}
function claws(x: Ctx, px: number, py: number) { for (let i = 0; i < 3; i++) tri(x, '#efe6d0', px + i * 1.4, py + i * 1.2, px + i * 1.4 + 0.8, py + i * 1.2, px + i * 1.4 + 2.4, py + i * 1.2 + 1.2); }

// ---------------------------------------------------------------- pterosaurs (wings spread, three-quarter view)
export function pterosaur(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s); const ad = [0.5, 0.78, 1][st], span = s.span ?? 1, cy = 32;
  const memb = young(ramp(mix(s.c[0], '#b08a70', 0.35)), [0.16, 0.07, 0][st]);
  // wings raised in flight: leading edge shoulder -> wrist -> long wing-finger tip, trailing edge sweeps back to the ankle
  const wing = (ox: number, oy: number, k: number, R: string[]) => {
    const S = [46 + ox, cy - 1 + oy], W = [54 + ox, cy - 13 * span * k + oy], T = [12 + ox - 6 * (span - 1), cy - 27 * span * k + oy], A = [31 + ox, cy + 9 + oy];
    part(x, `M${S[0]} ${S[1]} L${W[0]} ${W[1]} L${T[0]} ${T[1]} Q${26 + ox} ${cy - 6 * k + oy} ${A[0]} ${A[1]} Z`, R, { fn: x => {
      for (let i = 1; i < 5; i++) { const t = i / 5; curve(x, R[2], 0.5, W[0] + (T[0] - W[0]) * t, W[1] + (T[1] - W[1]) * t, 36 + ox, cy - 4 + oy, A[0] + 4, A[1] - 2); }
    } });
    line(x, R[0], 1.6, S[0], S[1], W[0], W[1]); line(x, R[1], 1.1, W[0], W[1], T[0], T[1]);
    tri(x, '#efe6d0', W[0], W[1], W[0] + 2.2, W[1] - 1.2, W[0] + 0.6, W[1] + 1.4);
  };
  wing(7, -3, 0.9, dark(memb, 0.72)); wing(0, 0, 1, memb);
  if (s.tail === 'vane') { line(x, K.B[2], 1.2, 34, cy + 4, 20, cy + 10, 8, cy + 12); part(x, poly([[8, cy + 12], [3, cy + 8], [-1, cy + 13], [4, cy + 17]]), K.A); }
  else if (s.tail === 'long') line(x, K.B[2], 1.2, 34, cy + 4, 18, cy + 12);
  part(x, tube([[33, cy + 5, 3], [42, cy + 2, 5.4], [50, cy - 1, 4]]), K.B, { fn: x => pattern(x, K, 'fur', 30, cy - 6, 56, cy + 10) });
  // legs dangling back
  line(x, K.B[1], 1.6, 36, cy + 6, 30, cy + 14, 26, cy + 16); line(x, K.D[2], 1.6, 38, cy + 6, 34, cy + 15, 30, cy + 17);
  const nl = (s.neck ?? 0.4) * 30, nx = 52 + nl * 0.75, ny = cy - 4 - nl * 0.65;
  part(x, tube([[49, cy - 1, 3.6], [nx, ny, 2.6]]), K.B);
  headAt(x, nx, ny, K.hk, () => {
    const hl = 20 * (s.head ?? 1) * (0.7 + 0.3 * ad), X = nx - 2, Y = ny;
    part(x, tubeLoop([[X, Y + 2.4], [X - 1, Y - 2.6], [X + hl * 0.3, Y - 2.4], [X + hl, Y + 0.5], [X + hl * 0.3, Y + 3.2]]), K.B, { fn: x => dot(x, K.BL[3], X + hl * 0.4, Y + 2, hl * 0.4, 1) });
    if (s.crest === 'back') part(x, poly([[X + 2, Y - 2], [X - 20 * ad, Y - 14 * ad], [X - 15 * ad, Y - 8 * ad], [X + 4, Y + 0.5]]), K.A);
    if (s.crest === 'tall') part(x, tubeLoop([[X + 2, Y - 2], [X + 1, Y - 12 * ad], [X + 8, Y - 9 * ad], [X + 12, Y - 2]]), K.A);
    if (s.crest === 'snout') part(x, tubeLoop([[X + hl * 0.2, Y - 2], [X + hl * 0.45, Y - 5 * ad], [X + hl * 0.75, Y - 1]]), K.A);
    curve(x, K.B[0], 0.7, X + 2, Y + 0.8, X + hl * 0.5, Y + 1.2, X + hl * 0.98, Y + 0.6);
    if (s.teeth) teeth(x, '#f4ecd8', X + hl * 0.4, Y + 1, X + hl * 0.95, Y + 0.7, s.teeth, 1.2);
    eye(x, X + 3, Y - 0.6, 1.1 * K.er, K.B[0], '#e0b040');
  });
}

// ---------------------------------------------------------------- bats
export function bat(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s); const cy = 32, span = [0.75, 0.9, 1][st];
  const memb = ['#2a1c18', '#4a3428', '#6a4c3a', '#86644c', '#a07e62', '#bc9a7c'];
  for (const dir of [-1, 1]) {
    const tip: Pt = [44 + 34 * span * dir, cy - 10];
    part(x, tubeLoop([[44, cy - 2], [44 + 12 * span * dir, cy - 16], tip, [44 + 28 * span * dir, cy + 4], [44 + 18 * span * dir, cy + 2], [44 + 10 * span * dir, cy + 8], [44, cy + 6]]), dir < 0 ? memb.map(c => c) : memb, { fn: x => { for (const f of [0.35, 0.65, 1]) line(x, '#2a1c18', 0.8, 44 + 12 * span * dir, cy - 16, 44 + 34 * span * dir * f + (1 - f) * 12 * span * dir, cy - 10 + (1 - f) * 14); } });
    if (s.thumbs || s.allClaws) tri(x, '#efe6d0', 44 + 12 * span * dir, cy - 16, 44 + 13.5 * span * dir, cy - 17, 44 + 13 * span * dir, cy - 19);
  }
  part(x, ell(44, cy + 2, 5, 8), K.B, { fn: x => pattern(x, K, 'fur', 38, cy - 8, 50, cy + 12) });
  part(x, tube([[44, cy + 8, 1.6], [44, cy + 16, 0.8]], 0.6), K.B);
  headAt(x, 44, cy - 7, K.hk, () => {
    part(x, poly([[40, cy - 8], [38, cy - 18], [43, cy - 10]]), K.B); part(x, poly([[48, cy - 8], [50, cy - 18], [45, cy - 10]]), K.B);
    part(x, ell(44, cy - 7, 4.6, 4.2), K.B, { fn: x => pattern(x, K, 'fur', 39, cy - 12, 49, cy - 2) });
    eye(x, 42.2, cy - 8, 1.05 * K.er, K.B[0], '#30241c'); eye(x, 45.8, cy - 8, 1.05 * K.er, K.B[0], '#30241c');
    dot(x, '#3a241c', 44, cy - 5, 1.2, 0.8); teeth(x, '#f4ecd8', 42.6, cy - 4, 45.4, cy - 4, 2, 1);
  });
}

// ---------------------------------------------------------------- sea reptiles and early whales (side view swimming, belly at y~46)
export function marine(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s); const kind = s.kind ?? 'plesio', ad = [0.5, 0.78, 1][st], cy = 36;
  const flip = (px: number, py: number, len: number, ang: number, R: string[]) => part(x, tube([[px, py, 3], [px + Math.cos(ang) * len * 0.5, py + Math.sin(ang) * len * 0.5, 2.6], [px + Math.cos(ang) * len, py + Math.sin(ang) * len, 0.8]], 0.6), R);
  if (kind === 'turtle' || kind === 'placo') {
    const wide = kind === 'placo';
    flip(30, cy + 4, 14, 2.4, K.D); flip(56, cy + 3, wide ? 12 : 22, 2.1, K.D);
    part(x, tube([[22, cy + 2, 3], [14, cy + 6, 1]], 0.7), K.B);
    part(x, tubeLoop([[16, cy + 4], [22, cy - 8], [40, cy - 14 * (wide ? 0.7 : 1)], [58, cy - 8], [64, cy + 4], [40, cy + 8]]), K.A, { fn: x => { for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) part(x, ell(24 + i * 8, cy - 6 + j * 6, 3.6, 2.6), K.A.map((c, k) => K.AD[k]), { lw: 0.5 }); if (s.ridges) for (let i = 0; i < 4; i++) line(x, K.AD[0], 0.8, 22, cy - 6 + i * 3, 60, cy - 6 + i * 3); } });
    part(x, tubeLoop([[16, cy + 4], [40, cy + 9], [64, cy + 4], [40, cy + 5]]), K.BL);
    part(x, tube([[62, cy, 4], [70, cy - 2, 4.6]]), K.B); flip(36, cy + 6, 14, 2.6, K.B); flip(54, cy + 6, wide ? 12 : 24, 2.3, K.B);
    headAt(x, 72, cy - 2, K.hk, () => { part(x, tubeLoop([[68, cy - 6], [76, cy - 7], [81, cy - 2], [79, cy + 2], [70, cy + 2]]), K.B); if (s.hookBeak) tri(x, K.A[1], 79, cy - 4, 84, cy - 1, 80, cy + 2); curve(x, K.B[0], 0.7, 71, cy, 76, cy + 0.6, 80, cy - 0.5); eye(x, 75, cy - 4, 1.1 * K.er, K.B[0], '#c8a040'); });
    return;
  }
  const len = s.len ?? 1, nl = (s.neck ?? 0.2) * 44, tl = s.tail ?? 1, depth = s.depth ?? 1;
  const tailEnd = 30 - 36 * tl * len;
  // far flippers
  if (kind !== 'whale' && kind !== 'tany') { flip(28, cy + 5, kind === 'ichthyo' ? 8 : 15, 2.5, K.D); flip(50, cy + 5, kind === 'ichthyo' ? 10 : 18, 2.2, K.D); }
  // tail
  const tailPath = tube([[34, cy, 8 * depth], [30 - 14 * tl * len, cy + 1, 5 * depth], [tailEnd + 6, cy + 1, 2.4], [tailEnd, cy + (kind === 'ichthyo' ? 1 : 2), 1.2]], 0.8);
  if (kind === 'ichthyo' || kind === 'whale' || s.fluke) part(x, tubeLoop(kind === 'whale' && !s.fluke ? [[tailEnd + 6, cy], [tailEnd - 2, cy - 3], [tailEnd - 4, cy + 3], [tailEnd + 4, cy + 6]] : [[tailEnd + 6, cy], [tailEnd - 2, cy - 14], [tailEnd - 4, cy - 12], [tailEnd + 1, cy + 1], [tailEnd - 4, cy + 12], [tailEnd + 4, cy + 10]]), K.B);
  part(x, tailPath, K.B, { fn: x => { pattern(x, K, s.pat, tailEnd, cy - 10, 40, cy + 12, 3); dot(x, K.BL[3], 20, cy + 6, 20, 2); } });
  if (kind === 'mosa') part(x, tubeLoop([[tailEnd + 12, cy - 1], [tailEnd + 4, cy - 2], [tailEnd - 2, cy + 8], [tailEnd + 6, cy + 4]]), K.A);
  // body
  const bodyP = tube([[30, cy, 9 * depth], [46, cy - 1, 11 * depth], [60 + (kind === 'whale' ? 8 : 0), cy - 1, 8.4 * depth]]);
  part(x, bodyP, K.B, { fn: x => { dot(x, K.BL[3], 46, cy + 9 * depth, 22, 4 * depth); pattern(x, K, s.pat ?? 'none', 22, cy - 14, 72, cy + 12, 5); } });
  if (kind === 'ichthyo') part(x, poly([[40, cy - 10 * depth], [48, cy - 20 * depth], [54, cy - 10 * depth]]), K.B);
  // neck and head
  const nx = 64 + nl * 0.95 + (kind === 'whale' ? 8 : 0), ny = cy - 3 - nl * 0.3;
  if (nl > 1) part(x, tube([[60, cy - 1, 7 * depth], [60 + nl * 0.5, cy - 2 - nl * 0.18, 4], [nx, ny, 3]]), K.B, { fn: x => dot(x, K.BL[3], 60 + nl * 0.5, cy + 2, nl * 0.5, 2) });
  if (kind !== 'whale' && kind !== 'tany') { flip(36, cy + 7, kind === 'ichthyo' ? 9 : 16, 2.6, K.B); flip(56, cy + 7, kind === 'ichthyo' ? 12 : 20, 2.25, K.B); }
  if (kind === 'whale') { flip(62, cy + 7, 10, 2.1, K.B); if (s.hindLegs) flip(26, cy + 6, 4, 1.8, K.B); }
  if (kind === 'tany') { for (const [px, R] of [[34, K.D], [56, K.D], [38, K.B], [60, K.B]] as const) part(x, tube([[px, cy + 6, 2.6], [px + 3, cy + 13, 1.6], [px + 6, cy + 16, 1]], 0.6), R); }
  headAt(x, nx, ny, K.hk, () => {
    const hl = (kind === 'ichthyo' ? 22 : kind === 'meso' ? 18 : kind === 'mosa' ? 22 : kind === 'whale' ? 22 : nl > 20 ? 10 : 15) * (s.head ?? 1), hh = (kind === 'mosa' || kind === 'whale' ? 8.4 : nl > 20 ? 5 : 6) * (s.head ?? 1), X = nx - 2, Y = ny;
    part(x, tubeLoop([[X, Y + hh * 0.4], [X, Y - hh * 0.5], [X + hl * 0.3, Y - hh * 0.55], [X + hl, Y], [X + hl * 0.95, Y + hh * 0.3], [X + hl * 0.3, Y + hh * 0.5]]), K.B, { fn: x => dot(x, K.BL[3], X + hl * 0.5, Y + hh * 0.42, hl * 0.45, hh * 0.15) });
    curve(x, K.B[0], 0.8, X + hl * 0.15, Y + hh * 0.12, X + hl * 0.6, Y + hh * 0.2, X + hl * 0.98, Y + hh * 0.08);
    teeth(x, '#f4ecd8', X + hl * 0.3, Y + hh * 0.14, X + hl * 0.95, Y + hh * 0.1, Math.round(hl / (kind === 'meso' ? 1.6 : 2.6)), kind === 'notho' || nl > 20 ? 1.6 : 1.1);
    if (kind !== 'ichthyo') teeth(x, '#f4ecd8', X + hl * 0.4, Y + hh * 0.06, X + hl * 0.9, Y + hh * 0.02, Math.round(hl / 3), 1, -1);
    eye(x, X + hl * (kind === 'ichthyo' ? 0.22 : 0.28), Y - hh * 0.18, (kind === 'ichthyo' ? 2 : 1.15) * K.er, K.B[0], kind === 'ichthyo' ? '#e0d060' : '#c8a040');
  });
}

// ---------------------------------------------------------------- fish and fish-like vertebrates
export function fish(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s); const len = s.len ?? 1, dp = s.depth ?? 0.35, ad = [0.5, 0.78, 1][st], cy = 36;
  const L = 72 * len, x0 = 46 - L / 2, x1 = 46 + L / 2, h = L * dp;
  const fin = (P: Pt[], R = K.A) => part(x, tubeLoop(P), R, { fn: x => { for (let i = 1; i < P.length - 1; i++) line(x, K.AD[1], 0.5, P[0][0], P[0][1], P[i][0], P[i][1]); } });
  // tail
  const tk = s.tailKind ?? 'fork', tx = x0 + 2;
  if (tk === 'fork') fin([[tx + 4, cy], [tx - 8, cy - h * 0.55], [tx - 4, cy], [tx - 8, cy + h * 0.55]]);
  if (tk === 'hetero') fin([[tx + 4, cy - 1], [tx - 12, cy - h * 0.8], [tx - 6, cy - h * 0.2], [tx - 2, cy + h * 0.35]]);
  if (tk === 'lunate') fin([[tx + 4, cy], [tx - 10, cy - h * 0.7], [tx - 4, cy], [tx - 10, cy + h * 0.7]]);
  if (tk === 'diphy') fin([[tx + 10, cy - h * 0.2], [tx - 10, cy], [tx + 10, cy + h * 0.2]]);
  if (tk === 'round') part(x, ell(tx - 2, cy, 6, h * 0.35), K.A);
  if (tk === 'eel') fin([[tx + 14, cy - h * 0.25], [tx - 6, cy], [tx + 14, cy + h * 0.25]]);
  // dorsal and other fins
  const dk = s.dorsal ?? 'normal';
  if (dk === 'normal') fin([[46 - L * 0.05, cy - h * 0.42], [46 + L * 0.02, cy - h * 0.85], [46 + L * 0.18, cy - h * 0.45]]);
  if (dk === 'shark') fin([[46 - L * 0.06, cy - h * 0.4], [46 + L * 0.02, cy - h * 1.05], [46 + L * 0.14, cy - h * 0.42]]);
  if (dk === 'long') fin([[x0 + L * 0.2, cy - h * 0.38], [x0 + L * 0.3, cy - h * 0.7], [x0 + L * 0.7, cy - h * 0.6], [x0 + L * 0.75, cy - h * 0.42]]);
  if (dk === 'anvil') { part(x, tube([[46, cy - h * 0.4, 2], [46, cy - h * 0.4 - 10 * ad, 1.8]], 0.3), K.A); part(x, tubeLoop([[40, cy - h * 0.4 - 10 * ad], [52, cy - h * 0.4 - 11 * ad], [52, cy - h * 0.4 - 15 * ad], [40, cy - h * 0.4 - 14 * ad]]), K.A, { fn: x => { for (let i = 0; i < 12; i++) dot(x, '#efe6d0', 41 + i, cy - h * 0.4 - 15 * ad, 0.5, 0.5); } }); }
  if (s.lobes) { for (const [px, py, a] of [[x0 + L * 0.35, cy + h * 0.38, 2.4], [x0 + L * 0.62, cy + h * 0.4, 2.1], [x0 + L * 0.3, cy - h * 0.38, -2.5]] as const) part(x, tube([[px, py, 2.4], [px + Math.cos(a) * 8, py + Math.sin(a) * 8 * Math.sign(py - cy), 2.6], [px + Math.cos(a) * 14, py + Math.sin(a) * 12 * Math.sign(py - cy), 0.8]], 0.7), K.A); }
  else { fin([[x0 + L * 0.68, cy + h * 0.3], [x0 + L * 0.58, cy + h * 0.75], [x0 + L * 0.74, cy + h * 0.35]]); fin([[x0 + L * 0.3, cy + h * 0.38], [x0 + L * 0.22, cy + h * 0.65], [x0 + L * 0.36, cy + h * 0.4]]); }
  // body
  const bodyP = tubeLoop(s.headKind === 'eel' ? [[x0, cy], [x0 + L * 0.3, cy - h * 0.42], [x1 - L * 0.1, cy - h * 0.38], [x1, cy], [x1 - L * 0.1, cy + h * 0.38], [x0 + L * 0.3, cy + h * 0.42]]
    : [[x0, cy], [x0 + L * 0.25, cy - h * 0.42], [x0 + L * 0.62, cy - h * 0.52], [x1 - L * 0.08, cy - h * 0.3], [x1, cy + h * 0.02], [x1 - L * 0.1, cy + h * 0.32], [x0 + L * 0.55, cy + h * 0.5], [x0 + L * 0.2, cy + h * 0.35]]);
  part(x, bodyP, K.B, { fn: x => { dot(x, K.BL[3], 46 + L * 0.05, cy + h * 0.38, L * 0.4, h * 0.18); pattern(x, K, s.pat ?? 'scales', x0, cy - h, x1, cy + h, 6); if (s.myomeres) for (let i = 0; i < 14; i++) curve(x, K.B[2], 0.6, x0 + 6 + i * L / 15, cy - h * 0.4, x0 + 3 + i * L / 15, cy, x0 + 6 + i * L / 15, cy + h * 0.4); if (s.gillPouches) for (let i = 0; i < 7; i++) dot(x, K.B[1], x1 - L * 0.22 - i * 2.4, cy + h * 0.1, 0.8, 1.2); } });
  // head armour and head shapes
  const hk = s.headKind ?? 'plain';
  if (hk === 'armor') part(x, tubeLoop([[x1 - L * 0.42, cy - h * 0.5], [x1 - L * 0.1, cy - h * 0.52], [x1 + 2, cy - h * 0.1], [x1 + 1, cy + h * 0.25], [x1 - L * 0.42, cy + h * 0.45]]), K.A, { fn: x => { line(x, K.AD[0], 0.7, x1 - L * 0.3, cy - h * 0.5, x1 - L * 0.28, cy + h * 0.4); line(x, K.AD[0], 0.7, x1 - L * 0.42, cy, x1 - L * 0.05, cy - h * 0.1); pattern(x, K, 'mottle', x1 - L * 0.45, cy - h * 0.6, x1 + 2, cy + h * 0.5); } });
  if (hk === 'shield') part(x, tubeLoop([[x1 - L * 0.5, cy - h * 0.4], [x1 - L * 0.05, cy - h * 0.48], [x1 + 3, cy + h * 0.1], [x1 - L * 0.1, cy + h * 0.3], [x1 - L * 0.55, cy + h * 0.5], [x1 - L * 0.62, cy + h * 0.75], [x1 - L * 0.48, cy + h * 0.2]]), K.A, { fn: x => pattern(x, K, 'mottle', x1 - L * 0.6, cy - h * 0.6, x1 + 4, cy + h * 0.8) });
  if (hk === 'box') { part(x, tubeLoop([[x1 - L * 0.55, cy - h * 0.48], [x1 - L * 0.02, cy - h * 0.4], [x1 + 2, cy + h * 0.2], [x1 - L * 0.55, cy + h * 0.45]]), K.A, { fn: x => { for (let i = 1; i < 4; i++) line(x, K.AD[0], 0.6, x1 - L * 0.55 + i * L * 0.14, cy - h * 0.45, x1 - L * 0.55 + i * L * 0.14, cy + h * 0.42); pattern(x, K, 'mottle', x1 - L * 0.6, cy - h, x1 + 2, cy + h); } }); part(x, tube([[x1 - L * 0.1, cy + h * 0.25, 1.6], [x1 - L * 0.05 + 6, cy + h * 0.6, 1.4], [x1 + 2 + 8, cy + h * 0.5, 1]], 0.6), K.A); }
  // jaws, teeth and eye
  if (hk !== 'jawless' && hk !== 'shield' && hk !== 'eel') { curve(x, K.B[0], 0.8, x1 - L * 0.16, cy + h * 0.12, x1 - L * 0.06, cy + h * 0.16, x1 + 0.5, cy + h * 0.06); }
  if (s.blades) { const B2 = ['#5a4a34', '#9a8a6c', '#cdbf9e', '#e6dcc2', '#f4eedc', '#fffcf2'], k = 0.6 + 0.4 * ad; part(x, tubeLoop([[x1 + 1.6, cy + h * 0.0], [x1 - L * 0.17, cy + h * 0.1], [x1 - L * 0.19, cy + h * 0.2], [x1 - L * 0.04, cy + h * 0.34 * k], [x1 + 0.6, cy + h * 0.26 * k]]), ['#2a0e10', '#3e1416', '#5a1e20', '#70282a', '#8a3436', '#a04446'], { lw: 0.5, flat: true });
    part(x, poly([[x1 - L * 0.15, cy + h * 0.1], [x1 - L * 0.1, cy + h * 0.02], [x1 + 1.8, cy - h * 0.03], [x1 + 0.8, cy + h * 0.2 * k], [x1 - L * 0.03, cy + h * 0.08], [x1 - L * 0.06, cy + h * 0.2 * k], [x1 - L * 0.1, cy + h * 0.1]]), B2, { lw: 0.45 });
    part(x, poly([[x1 - L * 0.17, cy + h * 0.24], [x1 - L * 0.05, cy + h * 0.38 * k], [x1 + 0.4, cy + h * 0.3 * k], [x1 - 0.4, cy + h * 0.1 * k + h * 0.04], [x1 - L * 0.05, cy + h * 0.25 * k], [x1 - L * 0.09, cy + h * 0.15], [x1 - L * 0.13, cy + h * 0.24]]), B2.map((c, i) => i ? c : c), { lw: 0.45 }); }
  if (s.fangs) teeth(x, '#f4ecd8', x1 - L * 0.12, cy + h * 0.12, x1, cy + h * 0.06, 4, 1.6);
  if (s.whorl) { const wx = x1 - L * 0.1, wy = cy + h * 0.28; for (let i = 0; i < 14; i++) { const a = i * 0.45, r = 1.2 + i * 0.32 * ad; tri(x, '#efe6d0', wx + Math.cos(a) * r, wy + Math.sin(a) * r * 0.8, wx + Math.cos(a + 0.3) * r, wy + Math.sin(a + 0.3) * r * 0.8, wx + Math.cos(a + 0.15) * (r + 1.6), wy + Math.sin(a + 0.15) * (r + 1.6) * 0.8); } }
  if (s.scissor) { for (let i = 0; i < 6; i++) { tri(x, '#efe6d0', x1 - 2 + i * 1.6, cy + h * 0.02 - i * 0.8, x1 - 0.6 + i * 1.6, cy + h * 0.02 - i * 0.8, x1 - 1.3 + i * 1.6, cy + h * 0.2 - i * 0.8); tri(x, '#efe6d0', x1 - 2 + i * 1.6, cy + h * 0.32 + i * 0.6, x1 - 0.6 + i * 1.6, cy + h * 0.32 + i * 0.6, x1 - 1.3 + i * 1.6, cy + h * 0.14 + i * 0.6); } }
  if (s.cornua) { part(x, poly([[x1 - L * 0.52, cy + h * 0.2], [x1 - L * 0.7, cy + h * 0.85], [x1 - L * 0.46, cy + h * 0.32]]), K.A); }
  const eyeR = (hk === 'jawless' || hk === 'eel' ? 1.2 : 1.6) * K.er * (s.eye ?? 1);
  if (hk === 'shield') { eye(x, x1 - L * 0.16, cy - h * 0.36, eyeR * 0.8, K.AD[0], '#d8c050'); }
  else eye(x, x1 - L * 0.1, cy - h * 0.12, eyeR, K.B[0], s.iris ?? '#e0d060');
  if (s.barbel) line(x, K.B[1], 0.6, x1 - 1, cy + h * 0.2, x1 + 4, cy + h * 0.5);
}
