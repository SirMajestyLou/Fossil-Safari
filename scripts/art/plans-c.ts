// Parametric body plans, part C: arthropods and other invertebrates, odd Cambrian animals, plants and fungi.
import type { Ctx } from './lib';
import { tube, poly, ell, tubeLoop, part, F, eye, line, curve, dot, tri, type Pt } from './geom';
import { kit, headAt, pattern, type Spec, type Kit } from './plans-a';
import { rng } from './lib';

const leg = (x: Ctx, R: string[], x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, w = 1) => { part(x, tube([[x0, y0, w * 1.1], [x1, y1, w * 0.9]]), R, { lw: 0.6 }); part(x, tube([[x1, y1, w * 0.85], [x2, y2, w * 0.5]], 0.5), R, { lw: 0.6 }); };

// ---------------------------------------------------------------- arthropods and friends
export function arthropod(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s); const kind = s.kind, ad = [0.55, 0.8, 1][st];
  switch (kind) {
    case 'trilobite': { // seen from above, head to the right: cephalon, segmented thorax with three lobes, tail shield
      const cy = 34, H = 15;
      for (let i = 0; i < 8; i++) { const px = 34 + i * 3.6; line(x, K.D[1], 1, px, cy - H + 1, px - 2, cy - H - 3); line(x, K.D[1], 1, px, cy + H - 1, px - 2, cy + H + 3); }
      if (s.genalSpines) { part(x, poly([[64, cy - H + 2], [58, cy - H], [30, cy - H - 4], [56, cy - H + 4]]), K.B); part(x, poly([[64, cy + H - 2], [58, cy + H], [30, cy + H + 4], [56, cy + H - 4]]), K.B); }
      if (s.tailSpines) for (const d of [-1, 1]) for (let i = 0; i < 3; i++) tri(x, K.B[2], 24 + i * 2, cy + d * (5 - i), 26 + i * 2, cy + d * (7 - i), 14 + i * 3, cy + d * (11 - i * 2));
      // pygidium
      part(x, tubeLoop([[34, cy - 9], [26, cy - 7], [22, cy], [26, cy + 7], [34, cy + 9]]), K.B, { fn: x => { for (let i = 0; i < 3; i++) curve(x, K.B[1], 0.6, 32 - i * 3, cy - 8 + i, 29 - i * 3, cy, 32 - i * 3, cy + 8 - i); } });
      // thorax segments
      for (let i = 0; i < 8; i++) { const px = 34 + i * 3.6, w = H - 2 + Math.min(i, 3) * 0.6;
        part(x, tubeLoop([[px - 0.4, cy - w], [px + 3.6, cy - w - 0.4], [px + 3.8, cy + w + 0.4], [px - 0.4, cy + w]]), K.B, { lw: 0.6, fn: x => { dot(x, K.B[4], px + 1.6, cy - w * 0.6, 1.4, 2.2); } }); }
      // axial lobe
      part(x, tubeLoop([[26, cy], [34, cy - 4.6], [62, cy - 5], [64, cy], [62, cy + 5], [34, cy + 4.6]]), K.A, { fn: x => { for (let i = 0; i < 9; i++) line(x, K.A[1], 0.6, 33 + i * 3.6, cy - 4.4, 33 + i * 3.6, cy + 4.4); dot(x, K.A[5], 46, cy - 2, 10, 1.2); } });
      // cephalon
      part(x, `M62 ${cy - H - 1} Q86 ${cy - H} 86 ${cy} Q86 ${cy + H} 62 ${cy + H + 1} Z`, K.B, { fn: x => { pattern(x, K, 'none', 62, cy - H, 86, cy + H, 2); } });
      part(x, tubeLoop([[63, cy - 4.4], [76, cy - 5.6], [82, cy], [76, cy + 5.6], [63, cy + 4.4]]), K.A, { fn: x => { dot(x, K.A[5], 72, cy - 2.4, 6, 1.6); line(x, K.A[1], 0.6, 67, cy - 4, 67, cy + 4); } });
      for (const d of [-1, 1]) { part(x, ell(68, cy + d * 9, 3.2, 2.4), ['#2a2418', '#4a4030', '#6a5a40', '#8a7a58', '#b0a070', '#d8c890']); dot(x, '#f4ecd0', 67, cy + d * 9 - 1, 0.9, 0.6); }
      if (s.antennae) for (const d of [-1, 1]) curve(x, K.AD[1], 0.8, 84, cy + d * 3, 94, cy + d * 6, 98, cy + d * 14);
      return;
    }
    case 'radiodont': { // top-down swimming predator with lateral flaps and frontal claws
      const dome = s.dome;
      for (let i = 0; i < 11; i++) { const px = 64 - i * 4.6, w = 13 - Math.abs(i - 3) * 0.9; part(x, tubeLoop([[px, 36], [px - 2, 36 - w], [px - 5, 36 - w + 1], [px - 4, 36]]), K.A, { lw: 0.5 }); part(x, tubeLoop([[px, 36], [px - 2, 36 + w], [px - 5, 36 + w - 1], [px - 4, 36]]), K.AD, { lw: 0.5 }); }
      part(x, tubeLoop([[18, 36], [30, 30], [56, 28], [68, 32], [70, 40], [56, 44], [30, 42]]), K.B, { fn: x => { for (let i = 0; i < 10; i++) line(x, K.B[2], 0.6, 24 + i * 4.4, 30, 24 + i * 4.4, 43); } });
      for (const [a, b] of [[16, 33], [16, 39]] as const) part(x, poly([[18, 36], [a - 12 * ad, b - 6], [a - 9 * ad, b], [a - 12 * ad, b + 6]]), K.A);
      if (dome) part(x, tubeLoop([[56, 22], [76, 18], [90, 28], [92, 40], [80, 50], [58, 48], [54, 36]]), K.A, { fn: x => { dot(x, K.A[4], 76, 30, 8, 6); pattern(x, K, 'mottle', 54, 18, 92, 50); } });
      else part(x, ell(72, 36, 8, 7), K.B);
      for (const dy of [-1, 1]) { const y0 = 36 + dy * 4; const P: Pt[] = [[78, y0], [86, y0 + dy * 2], [92, y0 + dy * 8], [90, y0 + dy * 14]]; part(x, tube(P.map(p => [p[0], p[1], 1.8]) as any, 0.6), K.A); for (let i = 0; i < 4; i++) tri(x, '#efe6d0', P[i][0] - 1, P[i][1], P[i][0] + 1, P[i][1], P[i][0] - 1.5, P[i][1] - dy * 3.5 * (s.rake ? 1.6 : 1)); }
      if (!dome) for (const dy of [-1, 1]) { line(x, K.B[1], 1.2, 70, 36 + dy * 4, 66, 36 + dy * 11); eye(x, 66, 36 + dy * 12, 2.6 * K.er, K.AD[0], '#3a5a40'); }
      else for (const dy of [-1, 1]) eye(x, 60, 36 + dy * 10, 2 * K.er, K.AD[0], '#3a5a40');
      return;
    }
    case 'opabinia': {
      for (let i = 0; i < 12; i++) { const px = 60 - i * 3.8; part(x, poly([[px, 40], [px - 2, 50 - Math.abs(i - 6) * 0.5], [px - 4.4, 49], [px - 3.4, 40]]), K.A, { lw: 0.5 }); }
      part(x, tube([[20, 38, 4], [40, 37, 7], [60, 36, 7], [68, 34, 6]]), K.B, { fn: x => { for (let i = 0; i < 12; i++) line(x, K.B[2], 0.6, 24 + i * 3.8, 31, 24 + i * 3.8, 44); } });
      for (let i = 0; i < 3; i++) part(x, poly([[20, 38], [8, 30 + i * 5], [10, 34 + i * 5]]), K.A);
      part(x, tube([[70, 36, 2.2], [80, 40, 1.8], [88, 46, 1.6], [92, 50, 1.4]], 0.4), K.B);
      for (const a of [-0.5, 0.5]) tri(x, '#efe6d0', 92, 50, 95 + a * 2, 52, 92 + a * 3, 55);
      for (const [ex, ey] of [[64, 24], [68, 22], [72, 25], [62, 28], [70, 29]] as const) { line(x, K.B[1], 1, 66, 31, ex, ey); eye(x, ex, ey, 1.7 * K.er, K.AD[0], '#c86050'); }
      return;
    }
    case 'shrimp': { // side view: Marrella, Waptia, Canadaspis, Sidneyia, Leanchoilia
      const L = s.len ?? 1;
      for (let i = 0; i < 9; i++) { const px = 62 - i * 4.2 * L; leg(x, K.D, px, 42, px - 2, 50, px - 1, 57, 0.8); }
      if (s.fan) part(x, poly([[18, 38], [4, 30], [2, 36], [4, 44], [18, 42]]), K.A, { fn: x => { for (let i = 0; i < 4; i++) line(x, K.AD[1], 0.5, 18, 40, 3, 31 + i * 4); } });
      if (s.fork) { part(x, tube([[20, 40, 1.4], [6, 34, 0.8]], 0.6), K.A); part(x, tube([[20, 40, 1.4], [6, 44, 0.8]], 0.6), K.A); }
      part(x, tube([[20, 40, 4], [36, 38, 6.4], [56, 37, 7], [66, 37, 6]]), K.B, { fn: x => { for (let i = 0; i < 9; i++) line(x, K.B[2], 0.6, 24 + i * 4.4, 31, 24 + i * 4.4, 44); pattern(x, K, s.pat, 18, 28, 70, 46, 3); } });
      if (s.carapace) part(x, tubeLoop([[40, 30], [64, 28], [74, 34], [70, 44], [44, 44]]), K.A, { fn: x => pattern(x, K, 'none', 40, 26, 76, 46) });
      if (s.headSpines) { part(x, tube([[64, 34, 1.4], [52, 22, 1], [36, 22, 0.5]], 0.6), K.A); part(x, tube([[64, 36, 1.4], [44, 30, 1], [24, 34, 0.5]], 0.6), K.A); }
      for (let i = 0; i < 3; i++) leg(x, K.B, 66, 40, 72 + i * 2, 47, 74 + i * 3, 56, 0.9);
      if (s.greatClaws) { part(x, tube([[70, 38, 1.8], [80, 34, 1.6], [86, 38, 1.2]], 0.5), K.A); for (let i = 0; i < 3; i++) curve(x, K.A[1], 0.6, 86, 38, 96, 30 + i * 6, 104, 34 + i * 7); }
      if (s.antennae) { curve(x, K.AD[1], 0.7, 70, 34, 84, 24, 96, 22); curve(x, K.AD[1], 0.7, 70, 35, 86, 30, 98, 32); }
      part(x, ell(70, 36, 4.6, 4.2), K.B); eye(x, 72, 34, 1.4 * K.er, K.AD[0], '#c8b060');
      return;
    }
    case 'eurypterid': { // top view: swimming paddles, telson
      for (let i = 0; i < 4; i++) { const px = 70 - i * 4; for (const d of [-1, 1]) leg(x, d < 0 ? K.A : K.AD, px, 36 + d * 4, px - 2 + i, 36 + d * (12 + i * 2), px + 4 - i * 2, 36 + d * (18 + i * 2), 0.9); }
      for (const d of [-1, 1]) { part(x, tube([[60, 36 + d * 5, 2], [54, 36 + d * 16, 2.4], [48, 36 + d * 22, 1.2]], 0.6), K.A); part(x, ell(46, 36 + d * 23, 5, 3, -0.6 * d), K.A); }
      part(x, tube([[10, 36, 0.8], [22, 36, 2.2], [32, 36, 4.4], [48, 36, 8], [62, 36, 9]], 0.5), K.B, { fn: x => { for (let i = 0; i < 9; i++) line(x, K.B[2], 0.7, 24 + i * 4.2, 26, 24 + i * 4.2, 46); pattern(x, K, 'mottle', 10, 24, 66, 48, 4); } });
      part(x, tubeLoop([[60, 26], [76, 28], [82, 36], [76, 44], [60, 46], [62, 36]]), K.A, { fn: x => dot(x, K.A[4], 72, 33, 5, 3) });
      if (s.claws) for (const d of [-1, 1]) { part(x, tube([[80, 36 + d * 3, 1.6], [92, 36 + d * 6, 2.2], [100, 36 + d * 7, 1.4]], 0.6), K.A); line(x, '#efe6d0', 0.8, 94, 36 + d * 5, 102, 36 + d * 4); }
      for (const d of [-1, 1]) eye(x, 74, 36 + d * 5, 1.6 * K.er, K.AD[0], '#c8b060');
      return;
    }
    case 'scorpion': {
      for (let i = 0; i < 4; i++) for (const d of [K.D, K.B]) leg(x, d, 56 - i * 5 + (d === K.B ? 2 : 0), 42, 52 - i * 6, 50, 50 - i * 7, 58, 0.9);
      part(x, tube([[36, 40, 6], [50, 40, 7], [62, 40, 6]]), K.B, { fn: x => { for (let i = 0; i < 6; i++) line(x, K.B[2], 0.7, 38 + i * 4, 34, 38 + i * 4, 46); } });
      const seg: Pt[] = [[34, 38], [26, 34], [20, 26], [20, 18], [26, 12], [34, 12]]; for (let i = 0; i < seg.length - 1; i++) part(x, tube([[seg[i][0], seg[i][1], 3.2 - i * 0.2], [seg[i + 1][0], seg[i + 1][1], 3 - i * 0.2]]), K.B);
      part(x, ell(37, 13, 3.6, 2.6), K.A); tri(x, '#3a2a1a', 40, 12, 44, 15, 39, 15);
      part(x, tube([[62, 38, 2.2], [70, 32, 2], [78, 30, 1.8]]), K.B); part(x, tubeLoop([[76, 26], [88, 24], [92, 28], [84, 30], [88, 33], [78, 34]]), K.A);
      eye(x, 64, 35, 1.2 * K.er, K.AD[0], '#202020');
      return;
    }
    case 'millipede': {
      const n = 16, L = 88;
      for (let i = 0; i < n; i++) { const px = 8 + i * L / n; leg(x, K.D, px + 1, 44, px - 1, 52, px, 58, 0.8); leg(x, K.B, px + 3, 44, px + 4, 52, px + 3, 58, 0.8); }
      for (let i = 0; i < n; i++) { const px = 8 + i * L / n; part(x, tubeLoop([[px - 1, 46], [px - 1, 36], [px + 2, 31], [px + L / n + 1, 31], [px + L / n + 2, 36], [px + L / n + 2, 46]]), i % 2 ? K.B : K.B.map((c, k) => K.D[k]), { fn: x => { dot(x, K.A[3], px + 3, 35, 1.6, 1.2); line(x, K.A[1], 0.7, px + 3, 33, px + 3, 44); } }); }
      part(x, ell(100, 40, 6, 6), K.A); curve(x, K.AD[1], 0.8, 104, 36, 110, 30, 112, 26); eye(x, 102, 38, 1.2 * K.er, K.AD[0], '#202020');
      return;
    }
    case 'dragonfly': {
      for (const [y, d, R] of [[30, -1, K.A], [34, -1, K.A], [30, 1, K.AD], [34, 1, K.AD]] as const) part(x, tubeLoop([[52 - (y - 30), y], [44, y - 24 * (d < 0 ? 1 : 0.7)], [38, y - 26 * (d < 0 ? 1 : 0.7)], [36, y - 20], [48 - (y - 30), y + 2]]), ['#2a3a40', '#5a7a86', '#8ab4c0', '#b4dce4', '#d8f0f4', '#f2fcfc'], { fn: x => { for (let i = 0; i < 6; i++) line(x, '#4a6a76', 0.4, 50, y, 36 + i * 1.5, y - 22); } });
      part(x, tube([[8, 36, 1.4], [30, 36, 2.2], [48, 35, 3.4]], 0.5), K.B, { fn: x => { for (let i = 0; i < 10; i++) line(x, K.A[2], 0.8, 10 + i * 4, 33, 10 + i * 4, 39); } });
      part(x, ell(54, 35, 6, 4.6), K.B);
      leg(x, K.D, 54, 39, 58, 46, 62, 48, 0.6); leg(x, K.D, 52, 39, 54, 47, 56, 50, 0.6);
      part(x, ell(62, 34, 4.4, 4.6), K.B); eye(x, 63, 32, 3 * K.er, K.AD[0], '#3a7a50');
      return;
    }
    case 'ant': {
      if (st === 2) for (const d of [0, 3]) part(x, tubeLoop([[46, 30 - d], [30, 12 - d], [22, 14 - d], [40, 30 - d]]), ['#2a3036', '#5a6670', '#8a98a2', '#b8c6ce', '#d8e4ea', '#f2f8fa'], { lw: 0.5 });
      for (let i = 0; i < 3; i++) for (const R of [K.D, K.B]) leg(x, R, 50 + i * 3, 40, 44 + i * 8 + (R === K.B ? 2 : 0), 50, 40 + i * 10 + (R === K.B ? 2 : 0), 58, 0.8);
      part(x, ell(30, 38, 12, 8), K.B, { fn: x => { for (let i = 0; i < 4; i++) curve(x, K.B[2], 0.6, 24 + i * 4, 31, 22 + i * 4, 38, 24 + i * 4, 45); } });
      part(x, tube([[42, 38, 2], [52, 36, 4.4], [58, 35, 3]]), K.B);
      part(x, ell(66, 32, 6, 5.4), K.B); eye(x, 67, 30, 1.6 * K.er, K.AD[0], '#202020');
      curve(x, K.B[1], 0.8, 70, 28, 76, 18, 82, 20); tri(x, '#3a2a1a', 71, 36, 76, 37, 71, 38);
      return;
    }
    case 'lobopod': { // Hallucigenia / Aysheaia: tube body, soft legs, optional back spines
      const spines = s.spines;
      for (let i = 0; i < 7; i++) { const px = 22 + i * 7.6; part(x, tube([[px, 42, 2], [px + 1, 50, 1.6], [px + 2, 56, 1.2]], 0.5), K.D); }
      if (spines) for (let i = 0; i < 7; i++) { const px = 22 + i * 7.6; part(x, tube([[px, 34, 1.4], [px - 1, 26 - 6 * ad, 1], [px - 2, 20 - 10 * ad, 0.3]], 0.5), K.A); }
      part(x, tube([[10, 40, 2.4], [30, 38, 5], [60, 38, 5], [72, 37, 4]]), K.B, { fn: x => { for (let i = 0; i < 18; i++) line(x, K.B[2], 0.5, 12 + i * 3.4, 33, 12 + i * 3.4, 43); } });
      for (let i = 0; i < 7; i++) { const px = 24 + i * 7.6; part(x, tube([[px, 42, 2.2], [px + 1, 50, 1.8], [px + 2, 57, 1.3]], 0.5), K.B); tri(x, '#efe6d0', px + 1, 57.6, px + 3.4, 57.6, px + 3, 59.4); }
      if (s.grasp) for (const a of [-1, 1]) curve(x, K.A[1], 1.2, 72, 37, 80, 34 + a * 3, 84, 34 + a * 6);
      part(x, ell(75, 36, 4.4, 4), K.B); eye(x, 76, 34.5, 1 * K.er, K.AD[0], '#202020');
      return;
    }
    case 'wiwaxia': {
      part(x, tubeLoop([[14, 48], [20, 36], [46, 30], [72, 36], [80, 48], [46, 52]]), K.B, { fn: x => { for (let r0 = 0; r0 < 4; r0++) for (let i = 0; i < 12; i++) part(x, ell(20 + i * 5 + (r0 % 2) * 2.4, 36 + r0 * 4, 2.6, 1.6, 0.5), K.A, { lw: 0.4 }); } });
      for (let i = 0; i < 7; i++) { const px = 22 + i * 8.4; part(x, poly([[px, 34], [px + 1.6, 34], [px - 4 + i * 0.6, 34 - (10 + Math.sin(i / 6 * Math.PI) * 10) * ad]]), K.A); }
      dot(x, K.AD[1], 78, 48, 2, 1);
      return;
    }
    case 'worm': { // Ottoia, curled in a U with a spiny proboscis
      part(x, tube([[78, 22, 4.6], [70, 36, 6], [56, 48, 6.6], [38, 50, 6.4], [22, 44, 5.6], [14, 32, 4.4], [18, 24, 3.6]], 0.7), K.B, { fn: x => { for (let i = 0; i < 26; i++) { const t = i / 25; const px = 78 - 64 * t + Math.sin(t * Math.PI) * -8, py = 22 + Math.sin(t * Math.PI) * 28; line(x, K.B[2], 0.6, px - 3, py - 2, px + 3, py + 2); } } });
      part(x, ell(80, 18, 5.4, 6), K.A, { fn: x => { for (let i = 0; i < 10; i++) tri(x, '#efe6d0', 76 + (i % 4) * 2.4, 14 + Math.floor(i / 4) * 3, 77 + (i % 4) * 2.4, 14 + Math.floor(i / 4) * 3, 78 + (i % 4) * 2.4, 11.6 + Math.floor(i / 4) * 3); } });
      return;
    }
    case 'ammonoid': { // coiled shell with the animal reaching out of the opening: eye, hood and arms
      const cx = 40, cy = 34, R0 = 23 * (0.8 + 0.2 * ad), sp = (t: number): Pt => { const r = R0 * Math.exp(-0.2 * t); return [cx + Math.cos(0.55 - t) * r, cy + Math.sin(0.55 - t) * r]; };
      for (let i = 0; i < 8; i++) { const a = -0.5 + i * 0.16, l = (17 - Math.abs(i - 3.5) * 1.6) * (0.7 + 0.3 * ad); part(x, tube([[cx + R0 * 0.82, cy + R0 * 0.58, 1.5], [cx + R0 * 0.82 + Math.cos(a) * l * 0.5, cy + R0 * 0.62 + Math.sin(a) * l * 0.5 + 1.4, 1.1], [cx + R0 * 0.82 + Math.cos(a + 0.25) * l, cy + R0 * 0.62 + Math.sin(a + 0.25) * l, 0.35]], 0.8, 0.3), i % 2 ? K.A : K.AD, { lw: 0.4 }); }
      part(x, tubeLoop([[cx + R0 * 0.5, cy + R0 * 0.3], [cx + R0 * 0.98, cy + R0 * 0.26], [cx + R0 * 1.14, cy + R0 * 0.52], [cx + R0 * 0.94, cy + R0 * 0.84], [cx + R0 * 0.52, cy + R0 * 0.8]]), K.A, { lw: 0.5 });
      part(x, ell(cx, cy, R0, R0), K.B, { soft: 1.3, fn: x => {
        for (let i = 0; i < 64; i++) { const t = i * 0.19, r = R0 * Math.exp(-0.2 * t), r2 = R0 * Math.exp(-0.2 * (t + 6.283)), a = 0.55 - t; if (r < 2.4) break; x.globalAlpha = i % 2 ? 0.5 : 0.28; const q = (rr: number, da: number): Pt => [cx + Math.cos(a + da) * rr, cy + Math.sin(a + da) * rr]; part(x, tubeLoop([q(r, 0), q(r, -0.1), q((r + r2) / 2, -0.2), q(r2, -0.12), q(r2, -0.02), q((r + r2) / 2, -0.08)]), K.AD, { line: false, flat: true }); }
        x.globalAlpha = 1; const P: Pt[] = []; for (let t = 0; t < 15; t += 0.25) P.push(sp(t)); x.strokeStyle = K.B[0]; x.lineWidth = 0.7; x.globalAlpha = 0.8; x.beginPath(); x.moveTo(P[0][0], P[0][1]); for (const p of P) x.lineTo(p[0], p[1]); x.stroke(); x.globalAlpha = 1;
        pattern(x, K, 'none', cx - R0, cy - R0, cx + R0, cy + R0, 3); } });
      eye(x, cx + R0 * 0.9, cy + R0 * 0.46, 2 * K.er, K.AD[0], '#d8c060');
      return;
    }
    case 'tully': {
      part(x, tube([[10, 36, 1], [20, 36, 4], [40, 34, 7], [58, 34, 6], [66, 33, 4]], 0.5), K.B, { fn: x => { for (let i = 0; i < 14; i++) line(x, K.B[2], 0.6, 20 + i * 3.4, 28, 20 + i * 3.4, 42); pattern(x, K, s.pat, 10, 26, 68, 44, 2); } });
      part(x, poly([[18, 36], [4, 28], [2, 36], [4, 44]]), K.A); part(x, poly([[30, 30], [22, 22], [36, 28]]), K.A);
      part(x, tube([[66, 33, 2], [80, 32, 1.4], [92, 34, 1.2]], 0.5), K.B); for (const d of [-1, 1]) tri(x, '#efe6d0', 92, 34, 98, 34 + d * 2.6, 94, 34 + d * 0.6);
      line(x, K.B[1], 1.4, 52, 26, 52, 18); line(x, K.B[1], 1.2, 46, 18, 58, 18); eye(x, 46, 18, 2 * K.er, K.AD[0], '#3a2a1a'); eye(x, 58, 18, 2 * K.er, K.AD[0], '#3a2a1a');
      return;
    }
  }
}

// ---------------------------------------------------------------- plants, fungi and sponges
const BARK = ['#24160c', '#46301c', '#684a2c', '#8a6640', '#a8845a', '#c6a47a'];
const LEAF = (c: string, K: Kit) => K.A;
export function plant(x: Ctx, st: number, s: Spec) {
  const K = kit(st, s); const kind = s.kind, g = [0.55, 0.8, 1][st], r = rng(7);
  const ground = () => part(x, tubeLoop([[10, 60], [20, 54], [80, 54], [90, 60]]), ['#2a1c10', '#4a3620', '#6a5030', '#86683e', '#a08250', '#b89c68'], { lw: 0.6 });
  const trunk = (x0: number, h: number, w: number, R: string[], fn?: (x: Ctx) => void) => part(x, tube([[x0, 58, w * 1.25], [x0, 58 - h * 0.5, w], [x0 + 1, 58 - h, w * 0.7]], 0.6), R, { fn });
  ground();
  switch (kind) {
    case 'scaletree': { const h = 52 * g; trunk(50, h, 5, K.B, x => { for (let yy = 58 - h; yy < 58; yy += 3) for (let xx = 44 + ((yy / 3) % 2) * 1.6; xx < 57; xx += 3.2) { x.strokeStyle = K.B[1]; x.lineWidth = 0.6; x.beginPath(); x.moveTo(xx, yy - 1.4); x.lineTo(xx + 1.4, yy); x.lineTo(xx, yy + 1.4); x.lineTo(xx - 1.4, yy); x.closePath(); x.stroke(); } });
      if (st > 0) { const ty = 58 - h; for (const [dx, dy] of [[-14, -8], [14, -8], [-22, -2], [22, -2], [-6, -14], [6, -14]]) { part(x, tube([[51, ty + 2, 2.2], [51 + dx * 0.5, ty + dy * 0.6, 1.8], [51 + dx, ty + dy, 1.4]], 0.6), K.B); for (let i = 0; i < 9; i++) line(x, K.A[2 + (i % 3)], 0.7, 51 + dx, ty + dy, 51 + dx + Math.cos(i * 0.7) * 5, ty + dy + Math.sin(i * 0.7) * 5); } }
      else for (let i = 0; i < 16; i++) line(x, K.A[3], 0.8, 50, 58 - h, 50 + Math.cos(i * 0.4) * 6, 58 - h + Math.sin(i * 0.4) * 6);
      return; }
    case 'tree': case 'tongue': case 'forktree': { const h = 46 * g; trunk(50, h, 3.6, BARK, x => { for (let i = 0; i < 8; i++) line(x, BARK[2], 0.6, 47 + i % 3, 58 - i * h / 8, 47 + i % 3, 54 - i * h / 8); });
      for (const [dx, dy, w] of [[-10, -h * 0.65, 1.6], [12, -h * 0.75, 1.5], [-6, -h * 0.9, 1.3], [6, -h, 1.2]] as const) part(x, tube([[50, 58 + dy * 0.85, w], [50 + dx, 58 + dy, w * 0.7]], 0.6), BARK);
      const crown = (cx: number, cy: number, rx: number, ry: number, i: number) => part(x, ell(cx, cy, rx, ry), K.A, { fn: x => { for (let k = 0; k < rx * ry / 4; k++) { const px = cx - rx + r() * rx * 2, py = cy - ry + r() * ry * 2; if (kind === 'tongue') part(x, ell(px, py, 1.1, 2.6, r() * 3), K.A.map((c, j) => K.A[Math.min(5, j + (k % 2))]), { lw: 0.4 }); else if (kind === 'forktree') { line(x, K.A[1], 0.6, px, py, px - 2, py - 3); line(x, K.A[1], 0.6, px, py, px + 2, py - 3); } else dot(x, K.A[k % 2 ? 2 : 4], px, py, 1.2, 0.9); } } });
      const top = 58 - h;
      if (kind === 'tongue') { // tiers of big drooping tongue-shaped leaves on a tall conical tree
        for (let t = 0; t < 4; t++) { const ty = top + 4 + t * 7 * g, half = (8 + t * 5) * g;
          for (let i = 0; i < 9; i++) { const u = i / 8 - 0.5, lx = 50 + u * half * 2, ly = ty + Math.abs(u) * 5 * g;
            part(x, ell(lx, ly + 3.4 * g, 1.7 * g + 0.6, 4.8 * g + 1, u * 1.2), K.A.map((c, j) => K.A[Math.min(5, j + ((i + t) % 2))]), { lw: 0.5, fn: x => line(x, K.A[1], 0.4, lx, ly, lx + u * 2, ly + 7 * g) }); } }
        return; }
      if (kind === 'forktree') { // seed fern with big Y-forked fronds
        for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.5, L = 15 * g, bx = 50 + Math.cos(a) * L * 0.55, by = top + 4 + Math.sin(a) * L * 0.55;
          line(x, K.A[1], 1, 50, top + 4, bx, by);
          for (const d of [-0.42, 0.42]) { const ex = bx + Math.cos(a + d) * L * 0.75, ey = by + Math.sin(a + d) * L * 0.75 + 3;
            curve(x, K.A[1], 0.9, bx, by, (bx + ex) / 2, (by + ey) / 2 - 2, ex, ey);
            for (let k = 1; k < 7; k++) { const t = k / 7, px = bx + (ex - bx) * t, py = by + (ey - by) * t - Math.sin(t * Math.PI) * 2; dot(x, K.A[3 + (k % 2)], px + 1.2, py + 1.2, 1.6 * g + 0.3, 0.8, a + d + 0.9); dot(x, K.A[2], px - 1.2, py + 1.2, 1.6 * g + 0.3, 0.8, a + d - 0.9); } } }
        return; }
      crown(50, top + 2, 16 * g, 10 * g, 0); crown(38, top + 10, 10 * g, 7 * g, 1); crown(62, top + 8, 11 * g, 7 * g, 2);
      return; }
    case 'treefern': { const h = 44 * g; trunk(50, h, 3.4, BARK, x => { for (let yy = 58 - h; yy < 58; yy += 2.4) line(x, BARK[1], 0.7, 46, yy, 54, yy + 1); });
      for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i - 3.5) * 0.36, L = 26 * g, ex = 50 + Math.cos(a) * L, ey = 58 - h + Math.sin(a) * L * 0.6 + 10 * Math.abs(i - 3.5) / 3.5; curve(x, K.A[1], 1.2, 50, 58 - h, 50 + Math.cos(a) * L * 0.5, 58 - h - 8, ex, ey); for (let k = 1; k < 9; k++) { const t = k / 9, px = 50 + (ex - 50) * t, py = 58 - h + (ey - 58 + h) * t - Math.sin(t * Math.PI) * 6; line(x, K.A[3 + (k % 2)], 0.8, px, py, px + 2.4, py + 2.4); line(x, K.A[2], 0.8, px, py, px - 2.4, py + 2.4); } }
      return; }
    case 'horsetail': { const n = [4, 6, 8][st]; for (let i = 0; i < n; i++) { const sx = 26 + i * 48 / n + r() * 3, top = 58 - (30 + r() * 24) * g, w = 2.2 + r() * 1.4; part(x, tube([[sx, 58, w], [sx + (r() - 0.5) * 4, top, w * 0.8]], 0.4), K.B, { fn: x => { for (let yy = top + 4; yy < 58; yy += 5.4) { line(x, K.AD[1], 1.2, sx - w - 1, yy, sx + w + 1, yy); } } });
      if (st > 0) for (let yy = top + 8; yy < 50; yy += 5.4) for (const d of [-1, 1]) line(x, K.A[3], 0.7, sx, yy, sx + d * 6, yy - 3); part(x, ell(sx, top - 2, w * 0.9, 3), ['#3a2a10', '#6a5020', '#9a7a34', '#c8a450', '#dcbc6c', '#ecd494']); }
      return; }
    case 'stalks': { const n = [3, 5, 7][st]; for (let i = 0; i < n; i++) { const sx = 34 + i * 30 / n, h = (26 + r() * 14) * g; const fx = sx + (r() - 0.5) * 8; curve(x, K.A[2], 2, sx, 58, sx + (fx - sx) * 0.2, 58 - h * 0.6, fx, 58 - h); for (const d of [-1, 1]) { const ex = fx + d * 5, ey = 58 - h - 7; curve(x, K.A[3], 1.6, fx, 58 - h, fx + d * 2, ey + 3, ex, ey); part(x, ell(ex, ey - 1.4, s.sporangia === 'kidney' ? 2.4 : 1.8, 1.8), ['#3a2a10', '#6a4a20', '#9a6a30', '#c08a40', '#d8a85a', '#ecc47a']); } }
      return; }
    case 'flower': { const h = 36 * g; trunk(50, h, 2.4, BARK);
      for (const [dx, dy] of [[-14, -h * 0.6], [14, -h * 0.7], [-8, -h * 0.9], [10, -h * 0.95]] as const) { line(x, BARK[2], 1.2, 50, 58 + dy * 0.8, 50 + dx, 58 + dy); part(x, ell(50 + dx - 3, 58 + dy + 2, 5, 2.2, 0.4), K.A); part(x, ell(50 + dx + 3, 58 + dy + 1, 5, 2, -0.4), K.A); }
      if (st > 0) { const fx = 50, fy = 58 - h - 6; for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.32; part(x, tubeLoop([[fx, fy + 3], [fx + Math.cos(a) * 6 - 3, fy + Math.sin(a) * 10], [fx + Math.cos(a) * 12, fy + Math.sin(a) * 14], [fx + Math.cos(a) * 6 + 3, fy + Math.sin(a) * 10]]), ['#6a4a3a', '#b08a74', '#e0c4b0', '#f6e6d6', '#fff6ec', '#ffffff'], { lw: 0.6 }); } part(x, ell(fx, fy, 3.4, 4.6), ['#3a3010', '#6a6020', '#9a8a34', '#c8b448', '#dcc860', '#ecdc84']); }
      else part(x, ell(50, 58 - h - 4, 3, 4.6), K.A);
      return; }
    case 'palm': { const n = [4, 6, 8][st]; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.32, L = 44 * g, ex = 50 + Math.cos(a) * L * 0.9, ey = 56 + Math.sin(a) * L; curve(x, K.A[1], 1.6, 50, 56, 50 + Math.cos(a) * L * 0.4, 56 + Math.sin(a) * L * 0.6, ex, ey); for (let k = 2; k < 12; k++) { const t = k / 12, px = 50 + (ex - 50) * t, py = 56 + (ey - 56) * t; line(x, K.A[2 + (k % 3)], 0.9, px, py, px + 4 * Math.sign(Math.cos(a) || 1), py + 3); line(x, K.A[3], 0.9, px, py, px - 4 * Math.sign(Math.cos(a) || 1), py + 3); } }
      if (st === 2) { part(x, ell(50, 52, 8, 6), ['#2a1a0c', '#4a3018', '#6a4824', '#8a6234', '#a67c48', '#c09a66'], { fn: x => { for (let i = 0; i < 10; i++) dot(x, '#3a2414', 44 + (i % 5) * 3, 49 + Math.floor(i / 5) * 4, 1.4, 1.4); } }); }
      return; }
    case 'column': { const h = 54 * g; part(x, tube([[50, 58, 7], [50, 58 - h * 0.5, 6.4], [50, 58 - h, 6]], 0.9), K.B, { fn: x => { for (let i = 0; i < 6; i++) line(x, K.B[2], 0.7, 45 + i * 2, 58, 45 + i * 2, 58 - h); for (let i = 0; i < 20; i++) dot(x, K.A[3], 44 + r() * 12, 58 - r() * h, 1, 1.4); pattern(x, K, 'mottle', 42, 58 - h - 6, 58, 58); } });
      return; }
    case 'sponge': { const n = [2, 3, 5][st]; for (let i = 0; i < n; i++) { const sx = 32 + i * 36 / n + r() * 4, h = (22 + r() * 18) * g; const P: [number, number, number][] = [[sx, 58, 3], [sx + (r() - 0.5) * 6, 58 - h * 0.5, 3.4], [sx + (r() - 0.5) * 8, 58 - h, 3.8]]; part(x, tube(P, 0.3), K.B, { fn: x => { for (let k = 0; k < 30; k++) dot(x, K.B[1], sx - 4 + r() * 8, 58 - r() * h, 0.5, 0.5); } }); part(x, ell(P[2][0], P[2][1], 3, 1.4), K.AD); }
      return; }
  }
}
