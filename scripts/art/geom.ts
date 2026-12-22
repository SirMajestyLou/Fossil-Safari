// Geometry for the parametric creature renderer: smooth tubes, polygons and shading helpers.
import { Path2D } from '@napi-rs/canvas';
import { F, shade, mix, use, type Ctx, type PartOpts } from './lib';

export type Pt = [number, number];
export type TubePt = [number, number, number]; // x, y, radius
const f = (n: number) => (Math.round(n * 10) / 10).toString();

/** Smooth closed outline around a centre line with a radius at each point (bodies, necks, tails, limbs, fins). */
export function tube(pts: TubePt[], capEnd = 1, capStart = 1): string {
  const n = pts.length; if (n < 2) return '';
  const L: Pt[] = [], Rr: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const d = Math.hypot(tx, ty) || 1; tx /= d; ty /= d;
    const nx = -ty, ny = tx, r = pts[i][2];
    L.push([pts[i][0] + nx * r, pts[i][1] + ny * r]); Rr.push([pts[i][0] - nx * r, pts[i][1] - ny * r]);
  }
  const seg = (P: Pt[]) => { let s = ''; for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)]; const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]; s += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`; } return s; };
  const e = pts[n - 1], e0 = pts[n - 2], s0 = pts[0], s1 = pts[1];
  let ex = e[0] - e0[0], ey = e[1] - e0[1]; const ed = Math.hypot(ex, ey) || 1; ex /= ed; ey /= ed;
  let sx = s0[0] - s1[0], sy = s0[1] - s1[1]; const sd = Math.hypot(sx, sy) || 1; sx /= sd; sy /= sd;
  const capE: Pt = [e[0] + ex * e[2] * 1.3 * capEnd, e[1] + ey * e[2] * 1.3 * capEnd], capS: Pt = [s0[0] + sx * s0[2] * 1.3 * capStart, s0[1] + sy * s0[2] * 1.3 * capStart];
  const RR = Rr.slice().reverse();
  return `M${f(L[0][0])} ${f(L[0][1])}${seg(L)} Q${f(capE[0])} ${f(capE[1])} ${f(RR[0][0])} ${f(RR[0][1])}${seg(RR)} Q${f(capS[0])} ${f(capS[1])} ${f(L[0][0])} ${f(L[0][1])} Z`;
}
export const poly = (P: Pt[]) => 'M' + P.map(p => `${f(p[0])} ${f(p[1])}`).join(' L') + ' Z';
export function ell(cx: number, cy: number, rx: number, ry: number, rot = 0, n = 20): string {
  const P: Pt[] = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const x = Math.cos(a) * rx, y = Math.sin(a) * ry; P.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]); }
  return tubeLoop(P);
}
/** Smooth closed curve through points. */
export function tubeLoop(P: Pt[]): string {
  const n = P.length; let s = `M${f(P[0][0])} ${f(P[0][1])}`;
  for (let i = 0; i < n; i++) { const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n]; s += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`; }
  return s + ' Z';
}
/** A ramp of 6 tones from one base colour (dark outline to highlight). */
export const ramp = (c: string): string[] => [shade(c, 0.32), shade(c, 0.55), shade(c, 0.78), c, mix(c, '#ffffff', 0.22), mix(c, '#ffffff', 0.42)];
export const dark = (R: string[], k = 0.7) => R.map(c => shade(c, k));
export const young = (R: string[], t: number) => R.map(c => mix(c, '#f4e8c8', t));

export { F, use };
/** Prop bookkeeping (3.0.3). A second, flat "identity" drawing of each organism tells the build which pixels are scenery (ground, logs, rocks,
 *  water, leaves) and which are the organism, so a rare colour or a legend's coat recolours the animal and leaves its log brown.
 *  A ramp registered with props(), or anything drawn inside prop(), counts as scenery. */
export const ID = { on: false, depth: 0, prop: 0, ramps: new Set<string>(), cols: new Set<string>() };
/** scenery ramps are known by their colours, so a ramp written out again inside a painter still counts */
export function props(...R: string[][]) { for (const r of R) { ID.ramps.add(r.join()); for (const c of r) ID.cols.add(c); } }
export function prop(fn: () => void) { ID.prop++; try { fn(); } finally { ID.prop--; } }
const idc = (c: string) => (!ID.on ? c : ID.prop > 0 || (ID.depth === 0 && ID.cols.has(c)) ? '#ff00ff' : '#00ff00');

export type { PartOpts };

/** Eye with a pupil and a catch-light; bigger for young animals. */
export function eye(x: Ctx, cx: number, cy: number, r: number, outline: string, iris = '#e8c050', pupil = '#120a06') {
  // A real animal's eye is small and mostly dark: a dark ball with a thin rim of iris colour and one small catch-light.
  r *= 0.62; const rim = mix(iris, '#20140c', 0.45);
  F(x, outline); x.beginPath(); x.ellipse(cx, cy, r + 0.45, r * 0.86 + 0.4, 0, 0, 7); x.fill();
  F(x, rim); x.beginPath(); x.ellipse(cx, cy, r, r * 0.84, 0, 0, 7); x.fill();
  F(x, pupil); x.beginPath(); x.ellipse(cx + r * 0.05, cy, r * 0.78, r * 0.72, 0, 0, 7); x.fill();
  F(x, '#fffbe8'); x.beginPath(); x.ellipse(cx - r * 0.3, cy - r * 0.32, Math.max(0.3, r * 0.22), Math.max(0.3, r * 0.22), 0, 0, 7); x.fill();
}
export function line(x: Ctx, c: string, w: number, ...p: number[]) { c = idc(c); use(c); x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); }
export function curve(x: Ctx, c: string, w: number, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number) { c = idc(c); use(c); x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(cx, cy, x1, y1); x.stroke(); }
export function dot(x: Ctx, c: string, cx: number, cy: number, rx: number, ry = rx, rot = 0) { c = idc(c); F(x, c); x.beginPath(); x.ellipse(cx, cy, Math.max(0.2, rx), Math.max(0.2, ry), rot, 0, 7); x.fill(); }
export function tri(x: Ctx, c: string, ...p: number[]) { c = idc(c); F(x, c); x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.closePath(); x.fill(); }
/** Pointed teeth along a jaw line from (x0,y0) to (x1,y1), pointing down (dir 1) or up (-1). */
export function teeth(x: Ctx, c: string, x0: number, y0: number, x1: number, y1: number, n: number, len: number, dir = 1) {
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t, w = Math.max(0.5, Math.abs(x1 - x0) / n * 0.42); tri(x, c, px - w, py, px + w, py, px, py + len * dir); }
}

// ---------------------------------------------------------------- smooth shading (creature art only)
const HUGE = 'M-4000 -4000 H4000 V4000 H-4000 Z ';
function bbox(s: string) {
  const n = (s.match(/-?\d+(\.\d+)?/g) || []).map(Number); let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  for (let i = 0; i + 1 < n.length; i += 2) { a = Math.min(a, n[i]); c = Math.max(c, n[i]); b = Math.min(b, n[i + 1]); d = Math.max(d, n[i + 1]); }
  return [a, b, c, d];
}
/** Fill the band just inside a shape's edge on one side: everything outside the shape moved by (dx,dy), clipped to the shape. */
function crescent(x: Ctx, inv: Path2D, dx: number, dy: number, col: string, alpha: number) { x.save(); x.translate(dx, dy); x.globalAlpha = alpha; x.fillStyle = col; x.fill(inv, 'evenodd'); x.restore(); }
/** Smooth shaded part: a ramp R (dark..light) lit from the upper left, with a core shadow down the lower right, a soft bounce light on the
 *  shadow edge, a highlight, and a thin dark contour. `fn` draws surface detail under the shading so markings follow the form. */
export function part(x: Ctx, s: string, R: string[], o: PartOpts & { flat?: boolean; soft?: number } = {}) {
  if (ID.on) { const q = new Path2D(s), isProp = ID.prop > 0 || ID.ramps.has(R.join()), col = isProp ? '#ff00ff' : '#00ff00'; x.globalAlpha = 1; x.fillStyle = col; x.fill(q);
    if (o.fn) { x.save(); x.clip(q); if (isProp) ID.prop++; else ID.depth++; try { o.fn(x); } finally { if (isProp) ID.prop--; else ID.depth--; } x.restore(); x.globalAlpha = 1; }
    if (o.line !== false) { x.strokeStyle = col; x.lineJoin = 'round'; x.lineWidth = o.lw || 0.62; x.stroke(q); } return q; }
  const p = new Path2D(s), [a, b, c, d] = bbox(s), n = R.length, w = Math.max(0.1, c - a), h = Math.max(0.1, d - b), m = Math.min(w, h);
  const g = x.createLinearGradient(a + w * 0.3, b, a + w * 0.55, d);
  g.addColorStop(0, R[n - 2]); g.addColorStop(0.38, R[Math.max(0, n - 3)]); g.addColorStop(0.8, R[Math.max(0, n - 4)]); g.addColorStop(1, R[Math.min(1, n - 1)]);
  x.fillStyle = g; x.fill(p);
  x.save(); x.clip(p);
  if (o.fn) { x.globalAlpha = 1; o.fn(x); x.globalAlpha = 1; }
  if (!o.flat) {
    const inv = new Path2D(HUGE + s), k = Math.max(0.35, Math.min(2.6, m * 0.085)) * (o.soft ?? 1), sx = o.flip ? -1 : 1;
    for (const [t, al] of [[3.2, 0.1], [2.2, 0.12], [1.4, 0.14], [0.7, 0.16]]) crescent(x, inv, -k * t * 0.75 * sx, -k * t, R[0], al);       // core shadow, lower right
    crescent(x, inv, -k * 0.28 * sx, -k * 0.34, mix(R[n - 1], '#bcd0e0', 0.45), 0.2);                                                    // bounce light on the shadow edge
    for (const [t, al] of [[1.6, 0.1], [0.8, 0.13]]) crescent(x, inv, k * t * 0.7 * sx, k * t, R[n - 1], al);                              // lit rim, upper left
    const hx = a + w * (o.lx ?? 0.36), hy = b + h * 0.2, rg = x.createRadialGradient(hx, hy, 0, hx, hy, Math.max(w, h) * 0.5);
    rg.addColorStop(0, R[n - 1] + '88'); rg.addColorStop(1, R[n - 1] + '00'); x.globalAlpha = 1; x.fillStyle = rg; x.fillRect(a, b, w, h);
  }
  x.restore(); x.globalAlpha = 1;
  if (o.line !== false) { x.strokeStyle = R[0]; x.globalAlpha = 0.82; x.lineJoin = 'round'; x.lineWidth = o.lw || 0.62; x.stroke(p); x.globalAlpha = 1; }
  return p;
}
/** Run drawing code clipped to a shape. */
export function clipTo(x: Ctx, s: string, fn: () => void) { x.save(); x.clip(new Path2D(s)); fn(); x.restore(); x.globalAlpha = 1; }
/** A smooth open stroke through points (Catmull-Rom), for whiskers, wrinkles, feather shafts. */
export function stroke(x: Ctx, c: string, w: number, P: Pt[], alpha = 1) {
  c = idc(c); x.save(); x.globalAlpha *= alpha; x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(P[0][0], P[0][1]);
  for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)]; x.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]); }
  x.stroke(); x.restore();
}
/** A curved tapering horn, tusk, claw or spike from a base through a bend to a tip. w = base width. */
export function horn(x: Ctx, R: string[], bx: number, by: number, mx: number, my: number, tx: number, ty: number, w: number, o: PartOpts = {}) {
  return part(x, tube([[bx, by, w / 2], [mx, my, w * 0.36], [tx, ty, w * 0.06]], 0.5, 0.2), R, { lw: 0.5, ...o });
}
export const IVORY = ['#5a4a34', '#9a8a6c', '#cdbf9e', '#e6dcc2', '#f4eedc', '#fffcf2'];
export const HORN = ['#2e261e', '#5c4e3e', '#8a7a64', '#b0a088', '#cfc2aa', '#e8dfcc'];
export const CLAW = ['#1e1a16', '#3c342c', '#5e5448', '#857a6a', '#aa9f8e', '#cfc6b6'];
