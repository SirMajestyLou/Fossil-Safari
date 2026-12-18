// Geometry for the parametric creature renderer: smooth tubes, polygons and shading helpers.
import { part, F, shade, mix, use, type Ctx, type PartOpts } from './lib';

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

export { part, F, use };
export type { PartOpts };

/** Eye with a pupil and a catch-light; bigger for young animals. */
export function eye(x: Ctx, cx: number, cy: number, r: number, outline: string, iris = '#e8c050', pupil = '#120a06') {
  F(x, outline); x.beginPath(); x.ellipse(cx, cy, r + 0.6, r * 0.9 + 0.5, 0, 0, 7); x.fill();
  F(x, iris); x.beginPath(); x.ellipse(cx, cy, r, r * 0.88, 0, 0, 7); x.fill();
  F(x, pupil); x.beginPath(); x.ellipse(cx + r * 0.15, cy, r * 0.55, r * 0.8, 0, 0, 7); x.fill();
  F(x, '#fffbe8'); x.beginPath(); x.ellipse(cx - r * 0.25, cy - r * 0.35, Math.max(0.45, r * 0.28), Math.max(0.45, r * 0.28), 0, 0, 7); x.fill();
}
export function line(x: Ctx, c: string, w: number, ...p: number[]) { use(c); x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); }
export function curve(x: Ctx, c: string, w: number, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number) { use(c); x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(cx, cy, x1, y1); x.stroke(); }
export function dot(x: Ctx, c: string, cx: number, cy: number, rx: number, ry = rx, rot = 0) { F(x, c); x.beginPath(); x.ellipse(cx, cy, Math.max(0.2, rx), Math.max(0.2, ry), rot, 0, 7); x.fill(); }
export function tri(x: Ctx, c: string, ...p: number[]) { F(x, c); x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.closePath(); x.fill(); }
/** Pointed teeth along a jaw line from (x0,y0) to (x1,y1), pointing down (dir 1) or up (-1). */
export function teeth(x: Ctx, c: string, x0: number, y0: number, x1: number, y1: number, n: number, len: number, dir = 1) {
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t, w = Math.max(0.5, Math.abs(x1 - x0) / n * 0.42); tri(x, c, px - w, py, px + w, py, px, py + len * dir); }
}
