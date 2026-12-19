// The composer: turns a song spec into one "pass" of bars. Pure logic (no WebAudio), so it can be tested in Node.
// A pass is a full trip through the song's sections. The hook (the tune you recognise) is stated exactly once near
// the start of every pass; everything around it (which sections come in which order, the answers, the variations,
// the drum grooves, the chord rhythm, the bass line, the fills, who plays the tune) is re-written from a fresh seed.
import { CHORDS, type Ch, type SongSpec, type Timbre } from './songs';

export type Ev =
  | { k: 'kick' | 'snare' | 'rim' | 'clap' | 'shaker'; v: number }
  | { k: 'hat'; v: number; open?: boolean; n?: number; span?: number }
  | { k: 'keys' | 'pad' | 'stab' | 'choir'; notes: number[]; l: number; v: number }
  | { k: 'bass'; n: number; l: number; v: number; to?: number }
  | { k: 'lead'; tim: Timbre; n: number; l: number; v: number }
  | { k: 'fx'; type: 'crash' | 'riser' | 'boom' | 'swell'; l: number }
  | { k: 'filt'; f: number; l: number };
export interface Bar { sec: string; steps: Ev[][] }
/** A melody note: step from the start of the phrase, length in steps, scale degree (0 = tonic). */
export interface Note { s: number; l: number; d: number }
type Rng = () => number;

export function rngFrom(seed: number): Rng { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const hash = (...xs: number[]) => { let h = 2166136261; for (const x of xs) { h ^= x | 0; h = Math.imul(h, 16777619); h ^= h >>> 13; } return h >>> 0; };
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const pc = (x: number) => ((x % 12) + 12) % 12;

const DEG = 'xyz1234567abcdefg';
/** Parse hook notation into notes (see songs.ts for the notation). */
export function parseBars(bars: string[]): Note[] {
  const out: Note[] = [];
  bars.forEach((b, bi) => { for (let i = 0; i < 16; i++) { const c = b[i], at = bi * 16 + i; if (c === '-') { const p = out[out.length - 1]; if (p && p.s + p.l === at) p.l++; } else if (c !== '.') { const d = DEG.indexOf(c); if (d >= 0) out.push({ s: at, l: 1, d: d - 3 }); } } });
  return out;
}
export const pitch = (s: SongSpec, d: number, oct = 12) => s.root + oct + 12 * Math.floor(d / 7) + s.scale[((d % 7) + 7) % 7];
const tones = (s: SongSpec, c: Ch) => CHORDS[c[1]].map(x => s.root + c[0] + x);
/** Close-position voicing in the octave above `lo`: neighbouring chords then move by small steps. The bass has the root. */
export function voicing(t: number[], lo: number): number[] {
  const src = t.length >= 4 ? t.slice(1, 5) : t; let v = [...new Set(src.map(n => lo + pc(n - lo)))].sort((a, b) => a - b);
  // two notes a semitone apart (the 9th under a minor 3rd) are muddy side by side: lift the lower one an octave
  for (let i = 0; i < v.length - 1; i++) if (v[i + 1] - v[i] === 1) { v[i] += 12; v = v.sort((a, b) => a - b); break; }
  return v;
}
/** Long or on-the-beat melody notes that sit a semitone above a chord tone (the grinding "avoid" notes) are pulled down onto it. */
function snap(n: number, t: number[]): number { if (t.some(c => pc(c) === pc(n))) return n; for (const c of t) if (pc(n - c) === 1) return n - 1; return n; }
const bassRoot = (s: SongSpec, c: Ch, lo: number) => lo + pc(s.root + c[0] - lo);

// ---------------------------------------------------------------------------------------------- melody tools
type Cell = [number, number][];
const LOFI_CELLS: Cell[] = [[[0, 3], [3, 3], [6, 2]], [[0, 2], [2, 2], [4, 4]], [[0, 6]], [[2, 2], [4, 2], [6, 2]], [[0, 4], [6, 2]], [[0, 3], [4, 3]], [[0, 2], [3, 2], [6, 2]], [[0, 4], [4, 4]]];
const LONG_CELLS: Cell[] = [[[0, 7]], [[2, 6]], [[0, 4], [4, 4]], [[0, 6], [6, 2]], [[4, 4]]];
const BELL_CELLS: Cell[] = [[[0, 2], [3, 2], [6, 2]], [[0, 2], [2, 2], [4, 2], [6, 2]], [[0, 1], [1, 1], [3, 2], [6, 2]], [[0, 3], [3, 3], [6, 2]], [[0, 2], [4, 2], [6, 1], [7, 1]], [[0, 2], [3, 1], [4, 2], [6, 2]]];
/** Write a new phrase: rhythm from short cells, pitch by a stepwise walk with the odd leap, ending on a resting tone. */
export function genPhrase(r: Rng, bars: number, dens: number, cells: Cell[], lo = -2, hi = 9): Note[] {
  const out: Note[] = []; let d = [0, 2, 4, 7][Math.floor(r() * 4)], leap = 0;
  for (let h = 0; h < bars * 2; h++) {
    if (h % 2 === 1 && r() > dens) continue;
    for (const [s, l] of cells[Math.floor(r() * cells.length)]) {
      const x = r(); let mv = leap ? -Math.sign(leap) : x < 0.38 ? 1 : x < 0.76 ? -1 : x < 0.86 ? 2 : x < 0.94 ? -2 : 0;
      if (!leap && r() < 0.12) mv = r() < 0.5 ? 3 : -3;
      leap = Math.abs(mv) >= 3 ? mv : 0; d = clamp(d + mv, lo, hi); out.push({ s: h * 8 + s, l, d });
    }
  }
  if (!out.length) out.push({ s: 0, l: 6, d: 4 });
  land(out);
  return out;
}
/** Move the last note to the nearest resting degree (1, 3 or 5) and let it ring a little. */
function land(p: Note[]) { const last = p[p.length - 1]; if (!last) return; const rest = [-3, 0, 2, 4, 7, 9, 11]; last.d = rest.reduce((a, b) => (Math.abs(b - last.d) < Math.abs(a - last.d) ? b : a)); last.l = Math.max(last.l, 3); }
const free = (p: Note[], s: number) => s >= 0 && !p.some(n => n.s <= s && s < n.s + n.l);
/** One variation of a phrase. The rhythm or the contour stays close enough to hear where it came from. */
export function vary(p: Note[], r: Rng, len: number, short = false): Note[] {
  let q = p.map(n => ({ ...n })); const half = len / 2;
  switch (Math.floor(r() * 7)) {
    case 0: { let d = q.filter(n => n.s < half).pop()?.d ?? 0; for (const n of q) if (n.s >= half) { d = clamp(d + [-2, -1, -1, 1, 1, 2][Math.floor(r() * 6)], -3, 11); n.d = d; } land(q); break; } // new ending
    case 1: for (const n of q) if (n.s >= half) n.d += 2; break; // second half a third higher
    case 2: { const add: Note[] = []; for (const n of q) if (n.s % 4 === 0 && r() < 0.6 && free(q, n.s - 1) && free(add, n.s - 1)) add.push({ s: n.s - 1, l: 1, d: n.d + (r() < 0.5 ? 1 : -1) }); q = q.concat(add).sort((a, b) => a.s - b.s); break; } // grace notes
    case 3: { const keep = q.filter((n, i) => i === 0 || n.s % 4 === 0 || r() < 0.45); for (let i = 0; i < keep.length - 1; i++) if (!short) keep[i].l = Math.min(keep[i + 1].s - keep[i].s, Math.max(keep[i].l, 3)); q = keep; break; } // thinned out
    case 4: if (Math.max(...q.map(n => n.d)) <= 5) for (const n of q) n.d += 7; else for (const n of q) if (n.s < half) n.d -= 2; break; // up an octave (or first half lower)
    case 5: { const out: Note[] = []; for (const n of q) { if (n.s >= half && n.s % 4 === 0 && n.l >= 2 && r() < 0.6) { const l1 = Math.ceil(n.l / 2); out.push({ ...n, l: l1 }, { s: n.s + l1, l: n.l - l1, d: n.d }); } else out.push(n); } q = out; break; } // repeated notes
    default: { const d0 = q[0]?.d ?? 0; for (const n of q) if (n.s >= half) n.d = clamp(2 * d0 - n.d, -3, 11); land(q); } // second half mirrored
  }
  return q.filter(n => n.s < len).map(n => ({ ...n, d: clamp(n.d, -3, 13) }));
}

// ---------------------------------------------------------------------------------------------- bar tools
const mk = (sec: string): Bar => ({ sec, steps: Array.from({ length: 16 }, () => [] as Ev[]) });
const drop = (b: Bar, kinds: string[], from = 0, to = 16) => { for (let i = from; i < to; i++) b.steps[i] = b.steps[i].filter(e => !kinds.includes(e.k)); };
/** Put a phrase on the bars starting at bar `at`. Strong notes are fitted to the chord under them. */
function put(s: SongSpec, bars: Bar[], prog: Ch[], at: number, p: Note[], tim: Timbre, v: number, o: { oct?: number; harm?: number; short?: boolean } = {}) {
  for (const n of p) {
    const bi = at + Math.floor(n.s / 16); if (bi >= bars.length || n.s < 0) continue;
    const strong = n.s % 4 === 0 || n.l >= 3; let m = pitch(s, n.d + (o.harm ?? 0), o.oct ?? 12); if (strong && !o.short) m = snap(m, tones(s, prog[bi % prog.length])); // short cowbell hits keep their bite (the flat 2nd is the phonk colour)
    bars[bi].steps[n.s % 16].push({ k: 'lead', tim, n: m, l: o.short ? 1 : n.l, v: v * (strong ? 1 : 0.82) });
  }
}
function bassLine(s: SongSpec, b: Bar, pat: string, c: Ch, next: Ch, lo: number, cap: number, v: number) {
  const root = bassRoot(s, c, lo), nroot = bassRoot(s, next, lo);
  const note = (ch: string) => { switch (ch.toLowerCase()) { case 'h': return root + 12; case 'o': return root + 7 > lo + 14 ? root - 5 : root + 7; case 'l': return root - 2; case 'u': return root + (s.scale.includes(pc(root + 1 - s.root)) ? 1 : 2); case 'a': return nroot + (nroot > root ? -1 : 1); default: return root; } };
  for (let i = 0; i < 16; i++) {
    const ch = pat[i]; if (!ch || ch === '.' || ch === '_') continue;
    let j = i + 1; while (j < 16 && pat[j] === '.') j++;
    const slide = ch !== ch.toLowerCase(); const nx = j < 16 && pat[j] !== '_' ? note(pat[j]) : nroot;
    b.steps[i].push({ k: 'bass', n: note(ch), l: Math.min(j - i, cap), v, ...(slide && nx !== note(ch) ? { to: nx } : {}) });
  }
}
const ARPS = [[0, 1, 2, 3, 2, 1, 2, 3], [3, 2, 1, 0, 1, 2, 3, 2], [0, 2, 1, 3, 0, 2, 1, 3], [0, 1, 2, 1, 3, 2, 1, 2]], ARP_RH = ['x.x.x.x.x.x.x.x.', 'x..x..x.x..x..x.', '..x.x...x.x.x...', 'x.x...x.x.x...x.'];

// ---------------------------------------------------------------------------------------------- lo-fi
const LOFI_FORMS = [['A', 'B', 'break', 'drop', 'outro'], ['A', 'break', 'B', 'drop'], ['B', 'A', 'solo', 'drop', 'outro'], ['A', 'bridge', 'break', 'drop'], ['drop', 'B', 'break', 'A', 'outro'], ['A', 'solo', 'B', 'drop']];
function lofi(s: SongSpec, pass: number, salt: number, fresh: boolean): Bar[] {
  const r = rngFrom(hash(s.seed, pass, salt)), id = rngFrom(hash(s.seed, 4242)), pick = <T>(a: T[]) => a[Math.floor(r() * a.length)];
  const hook = parseBars(s.hook), answer = parseBars(s.answer), bmot = genPhrase(id, 2, 0.7, LOFI_CELLS);
  const form = pass === 0 && !fresh ? ['intro', 'A', 'B', 'break', 'drop', 'outro'] : LOFI_FORMS[(pass + hash(s.seed, salt)) % LOFI_FORMS.length];
  const nk = s.kicks.length, nh = s.hats.length, nb = s.bass.length, nc = s.comp.length;
  const swap = pass % 2 === 1; const tim1 = swap ? s.lead2 : s.lead, tim2 = swap ? s.lead : s.lead2;
  const vlo = pass === 0 ? 55 : pick([52, 55, 57, 59]); const out: Bar[] = [];
  interface Opt { prog: Ch[]; kick?: string; snare?: string; hat?: string; comp?: [number, number][]; bass?: string; pad?: boolean; arp?: boolean; ghost?: number; kv?: number; shaker?: boolean }
  const section = (name: string, n: number, o: Opt): Bar[] => {
    const bars: Bar[] = []; const arp = ARPS[Math.floor(r() * ARPS.length)], arh = ARP_RH[Math.floor(r() * ARP_RH.length)];
    for (let bi = 0; bi < n; bi++) {
      const b = mk(name), c = o.prog[bi % o.prog.length], nx = o.prog[(bi + 1) % o.prog.length], t = tones(s, c), vo = voicing(t, vlo);
      for (let i = 0; i < 16; i++) {
        if (o.kick?.[i] === 'x') b.steps[i].push({ k: 'kick', v: (o.kv ?? 1) * (i === 0 ? 1 : 0.85) });
        const sn = o.snare?.[i]; if (sn === 'x') b.steps[i].push({ k: 'snare', v: 0.9 + r() * 0.1 }); else if (sn === 'r') b.steps[i].push({ k: 'rim', v: 0.9 });
        else if (o.snare && o.ghost && (i === 7 || i === 9 || i === 15) && r() < o.ghost) b.steps[i].push({ k: 'snare', v: 0.16 + r() * 0.1 });
        const h = o.hat?.[i]; if (h === 'x') b.steps[i].push({ k: 'hat', v: (i % 4 === 0 ? 0.9 : i % 4 === 2 ? 0.7 : 0.45) * (0.85 + r() * 0.3) }); else if (h === 'o') b.steps[i].push({ k: 'hat', v: 0.6, open: true });
        if (o.shaker && i % 2 === 0) b.steps[i].push({ k: 'shaker', v: i % 4 === 2 ? 0.8 : 0.5 });
        if (o.arp && arh[i] === 'x') b.steps[i].push({ k: 'lead', tim: s.arp, n: vo[arp[(i >> 1) % 8] % vo.length] + 12, l: 2, v: 0.4 });
      }
      (o.comp ?? []).forEach(([st, l], k) => b.steps[st].push({ k: 'keys', notes: vo, l, v: k === 0 ? 1 : 0.8 }));
      if (o.pad) b.steps[0].push({ k: 'pad', notes: voicing(t, vlo - 5).slice(0, 3), l: 16, v: 1 });
      if (o.bass) bassLine(s, b, o.bass, c, nx, 33, 6, 1);
      bars.push(b);
    }
    return bars;
  };
  const fill = (b: Bar) => {
    switch (Math.floor(r() * 5)) {
      case 0: for (let i = 12; i < 16; i++) b.steps[i].push({ k: 'snare', v: 0.18 + (i - 12) * 0.09 }); break;
      case 1: drop(b, ['kick', 'hat', 'shaker'], 8); b.steps[14].push({ k: 'hat', v: 0.6, open: true }); break;
      case 2: drop(b, ['hat'], 8); for (let i = 8; i < 16; i++) b.steps[i].push({ k: 'hat', v: 0.35 + (i - 8) * 0.06 }); b.steps[14].push({ k: 'kick', v: 0.8 }); break;
      case 3: drop(b, ['kick', 'snare', 'rim', 'hat', 'shaker', 'bass'], 12); b.steps[12].push({ k: 'rim', v: 0.8 }); b.steps[15].push({ k: 'rim', v: 0.6 }); break;
      default: b.steps[10].push({ k: 'snare', v: 0.22 }); b.steps[13].push({ k: 'kick', v: 0.7 }); b.steps[15].push({ k: 'snare', v: 0.3 });
    }
  };
  form.forEach((name, fi) => {
    const k = (pass + fi) % nk, h = (pass + fi) % nh, bs = (pass + fi) % nb, cp = (pass * 2 + fi) % nc; let bars: Bar[];
    const sn = s.snares[(pass + (name === 'B' || name === 'bridge' ? 1 : 0)) % s.snares.length];
    switch (name) {
      case 'intro': {
        bars = section(name, 4, { prog: s.prog.A, comp: [[0, 12]], pad: true });
        bars[0].steps[0].push({ k: 'filt', f: 900, l: 0 }, { k: 'filt', f: s.tone, l: 60 });
        for (const b of bars.slice(2)) for (let i = 2; i < 16; i += 4) b.steps[i].push({ k: 'hat', v: 0.5 });
        put(s, bars, s.prog.A, 2, hook, tim2, 0.6); fill(bars[3]); break;
      }
      case 'A': {
        bars = section(name, 8, { prog: s.prog.A, kick: s.kicks[k], snare: sn, hat: s.hats[h], comp: s.comp[cp], bass: s.bass[bs], ghost: 0.25 });
        put(s, bars, s.prog.A, 0, hook, tim1, 1);
        put(s, bars, s.prog.A, 2, pass === 0 || r() < 0.5 ? answer : vary(answer, r, 32), tim1, 0.95);
        put(s, bars, s.prog.A, 4, pass === 0 ? hook : vary(hook, r, 32), tim1, 1);
        if (pass === 0 || r() < 0.7) put(s, bars, s.prog.A, 6, pass === 0 ? vary(answer, r, 32) : r() < 0.5 ? vary(answer, r, 32) : genPhrase(r, 2, 0.5, LOFI_CELLS), tim1, 0.95);
        break;
      }
      case 'B': case 'bridge': {
        const prog = name === 'B' ? s.prog.B : s.prog.C;
        bars = section(name, 8, { prog, kick: s.kicks[(k + 1) % nk], snare: sn, hat: s.hats[(h + 1) % nh], comp: s.comp[(cp + 1) % nc], bass: s.bass[(bs + 1) % nb], ghost: 0.35, shaker: r() < 0.5 });
        for (const b of bars.slice(4)) for (let i = 0; i < 16; i += 2) b.steps[i].push({ k: 'lead', tim: s.arp, n: voicing(tones(s, prog[bars.indexOf(b) % prog.length]), vlo)[(i >> 1) % 3] + 12, l: 2, v: 0.34 });
        const m = name === 'B' ? bmot : genPhrase(r, 2, 0.6, LOFI_CELLS);
        put(s, bars, prog, 0, m, tim2, 0.95);
        if (r() < 0.6) put(s, bars, prog, 2, m.filter(n => n.s < 16).map(n => ({ ...n, d: n.d - 2 })), tim2, 0.8);
        put(s, bars, prog, 4, vary(m, r, 32), tim2, 0.95);
        put(s, bars, prog, 6, genPhrase(r, 2, 0.3, LONG_CELLS), tim2, 0.9);
        break;
      }
      case 'solo': {
        bars = section(name, 8, { prog: s.prog.B, kick: s.kicks[(k + 2) % nk], snare: sn, hat: s.hats[(h + 2) % nh], comp: s.comp[(cp + 2) % nc], bass: s.bass[(bs + 2) % nb], ghost: 0.4 });
        const a = genPhrase(r, 2, 0.75, LOFI_CELLS, -1, 10), c = genPhrase(r, 2, 0.6, LOFI_CELLS, 0, 11);
        put(s, bars, s.prog.B, 0, a, tim2, 1); put(s, bars, s.prog.B, 2, vary(a, r, 32), tim2, 1); put(s, bars, s.prog.B, 4, c, tim2, 1); put(s, bars, s.prog.B, 6, genPhrase(r, 2, 0.3, LONG_CELLS), tim2, 0.95);
        break;
      }
      case 'break': {
        bars = section(name, 4, { prog: s.prog.C, comp: [[0, 14]], pad: true, arp: true, shaker: r() < 0.6, hat: r() < 0.5 ? '..x...x...x...x.' : undefined });
        bars[0].steps[0].push({ k: 'filt', f: s.tone * 0.4, l: 24 }); bars[2].steps[8].push({ k: 'filt', f: s.tone, l: 24 });
        bars[0].steps[0].push({ k: 'bass', n: bassRoot(s, s.prog.C[0], 33), l: 10, v: 0.8 }); bars[2].steps[0].push({ k: 'bass', n: bassRoot(s, s.prog.C[2], 33), l: 10, v: 0.8 });
        put(s, bars, s.prog.C, 0, genPhrase(r, 4, 0.35, LONG_CELLS, 0, 9), tim2, 0.85);
        bars[3].steps[8].push({ k: 'fx', type: 'swell', l: 8 }); fill(bars[3]); break;
      }
      case 'drop': {
        bars = section(name, 8, { prog: s.prog.A, kick: s.kicks[(k + 1) % nk], snare: sn, hat: s.hats[(h + 1) % nh], comp: s.comp[(cp + 1) % nc], bass: s.bass[(bs + 1) % nb], ghost: 0.4, arp: true, pad: true });
        const hv = fi === 0 || pass === 0 ? hook : vary(hook, r, 32), harm = r() < 0.5 ? -5 : 2;
        put(s, bars, s.prog.A, 0, hook, tim1, 1); put(s, bars, s.prog.A, 2, vary(answer, r, 32), tim1, 0.95);
        put(s, bars, s.prog.A, 4, hv, tim1, 1); put(s, bars, s.prog.A, 4, hv, tim2, 0.5, { harm });
        put(s, bars, s.prog.A, 6, answer, tim1, 1); put(s, bars, s.prog.A, 6, answer, tim2, 0.5, { harm });
        break;
      }
      default: { // outro: thin out and hand back to the top
        bars = section('outro', 4, { prog: s.prog.A, kick: s.kicks[k], hat: s.hats[h], comp: [[0, 12]], bass: s.bass[0], snare: sn, kv: 0.85 });
        drop(bars[2], ['snare', 'rim']); drop(bars[3], ['kick', 'bass'], 4);
        put(s, bars, s.prog.A, 0, hook, tim2, 0.75); bars[2].steps[8].push({ k: 'filt', f: s.tone * 0.6, l: 20 }); bars[3].steps[12].push({ k: 'filt', f: s.tone, l: 4 });
      }
    }
    if (name !== 'intro' && name !== 'break' && r() < 0.85) fill(bars[bars.length - 1]);
    if (fi === 0 && name !== 'intro') bars[0].steps[0].push({ k: 'filt', f: s.tone, l: 0 });
    out.push(...bars);
  });
  return out;
}

// ---------------------------------------------------------------------------------------------- phonk
const PHONK_FORMS = [['drop', 'B', 'break', 'build', 'drop2', 'outro'], ['B', 'drop', 'break', 'build', 'drop2'], ['drop', 'break', 'B', 'build', 'drop2', 'outro'], ['drop2', 'B', 'break', 'build', 'drop'], ['drop', 'B', 'build', 'drop2', 'break', 'build']];
function phonk(s: SongSpec, pass: number, salt: number, fresh: boolean): Bar[] {
  const r = rngFrom(hash(s.seed, pass, salt)), id = rngFrom(hash(s.seed, 4242));
  const hook = parseBars(s.hook), answer = parseBars(s.answer), bmot = genPhrase(id, 2, 0.9, BELL_CELLS, -1, 8), hype = s.hype ?? 0;
  const body = PHONK_FORMS[(pass + hash(s.seed, salt)) % PHONK_FORMS.length];
  // a battle should hit quickly: two bars of cowbell and riser, then the drop (Trial Wardens get a longer, tenser four-bar lead-in the first time)
  const form = pass === 0 && !fresh ? [hype >= 2 ? 'intro' : 'intro2', 'drop', 'B', 'break', 'build', 'drop2', 'outro'] : fresh ? ['intro2', ...body] : body;
  const nk = s.kicks.length, nh = s.hats.length, nb = s.bass.length, out: Bar[] = [];
  interface Opt { prog: Ch[]; kick?: string; snare?: string; hat?: string; bass?: string; rolls?: number; pad?: boolean; choir?: boolean; stab?: number[]; hv?: number; cv?: number }
  const section = (name: string, n: number, o: Opt): Bar[] => {
    const bars: Bar[] = [];
    for (let bi = 0; bi < n; bi++) {
      const b = mk(name), c = o.prog[bi % o.prog.length], nx = o.prog[(bi + 1) % o.prog.length], t = tones(s, c);
      const roll = o.rolls && r() < o.rolls ? [6, 10, 12, 14][Math.floor(r() * 4)] : -1;
      for (let i = 0; i < 16; i++) {
        if (o.kick?.[i] === 'x') b.steps[i].push({ k: 'kick', v: 1 });
        if (o.snare?.[i] === 'x') b.steps[i].push({ k: 'clap', v: o.cv ?? 1 });
        if (i === roll && o.hat) b.steps[i].push({ k: 'hat', v: 0.7, n: [3, 4, 6][Math.floor(r() * 3)], span: 2 });
        else if (i !== roll + 1 || roll < 0) { const h = o.hat?.[i]; if (h === 'x') b.steps[i].push({ k: 'hat', v: (o.hv ?? 1) * (i % 4 === 0 ? 0.9 : i % 2 === 0 ? 0.7 : 0.5) }); else if (h === 'o') b.steps[i].push({ k: 'hat', v: 0.7, open: true }); }
      }
      if (o.pad) b.steps[0].push({ k: 'pad', notes: voicing(t, 48).slice(0, 3), l: 16, v: 1 });
      if (o.choir && bi % 2 === 0) b.steps[0].push({ k: 'choir', notes: voicing(t, 55).slice(0, 3), l: 30, v: 1 });
      for (const st of o.stab ?? []) if (bi % 2 === 0 || st === 0) b.steps[st].push({ k: 'stab', notes: voicing(t, 55), l: 3, v: st === 0 ? 1 : 0.7 });
      if (o.bass) bassLine(s, b, o.bass, c, nx, 31, 8, 1);
      bars.push(b);
    }
    return bars;
  };
  const snareRoll = (b: Bar, from: number, gap: number) => { for (let i = from; i < 16 - gap; i++) { const p = (i - from) / Math.max(1, 15 - gap - from); if (p > 0.55) b.steps[i].push({ k: 'hat', v: 0.5, n: 2, span: 1 }); b.steps[i].push({ k: 'snare', v: 0.35 + 0.6 * p }); } };
  const bell = (bars: Bar[], prog: Ch[], at: number, p: Note[], v: number, harm?: number) => { put(s, bars, prog, at, p, 'cowbell', v, { short: true }); if (harm != null) put(s, bars, prog, at, p, 'cowbell', v * 0.5, { short: true, harm }); };
  form.forEach((name, fi) => {
    const k = (pass + fi) % nk, h = (pass + fi) % nh, bs = (pass + fi) % nb; let bars: Bar[];
    switch (name) {
      case 'intro': case 'intro2': { // the cowbell alone behind a closed filter, then a riser into the drop
        const n = name === 'intro' ? 4 : 2; bars = section(name, n, { prog: s.prog.A, pad: true });
        bars[0].steps[0].push({ k: 'filt', f: 650, l: 0 }, { k: 'filt', f: 4200, l: n * 16 - 2 });
        bell(bars, s.prog.A, 0, hook, 0.9); if (n === 4) bell(bars, s.prog.A, 2, answer, 0.9);
        for (const b of bars.slice(n === 4 ? 2 : 0)) for (let i = 0; i < 16; i += 2) b.steps[i].push({ k: 'hat', v: 0.5 });
        const last = bars[n - 1]; last.steps[0].push({ k: 'fx', type: 'riser', l: 14 }); drop(last, ['hat', 'lead'], 8); snareRoll(last, 8, 2); break;
      }
      case 'drop': case 'drop2': {
        const two = name === 'drop2';
        bars = section(name, 8, { prog: s.prog.A, kick: s.kicks[two ? (k + 1) % nk : k], snare: s.snares[two && hype >= 2 ? 1 % s.snares.length : 0], hat: s.hats[two ? (h + 1) % nh : h], bass: s.bass[two ? (bs + 1) % nb : bs],
          rolls: two ? 0.8 : 0.5, stab: two ? [0, 10] : [0], choir: hype >= 2 || (two && hype >= 1), pad: hype >= 1 });
        bars[0].steps[0].push({ k: 'filt', f: s.tone, l: 0 }, { k: 'fx', type: 'crash', l: 12 }, { k: 'fx', type: 'boom', l: 12 });
        const harm = two ? (r() < 0.5 ? 7 : 4) : undefined, hv = pass === 0 && !two ? hook : vary(hook, r, 32, true);
        bell(bars, s.prog.A, 0, hook, 1, harm); bell(bars, s.prog.A, 2, pass === 0 ? answer : r() < 0.5 ? answer : vary(answer, r, 32, true), 1, harm);
        bell(bars, s.prog.A, 4, hv, 1, harm); bell(bars, s.prog.A, 6, two ? answer : vary(answer, r, 32, true), 1, harm);
        if (two && hype >= 2) { put(s, bars, s.prog.A, 0, hook.filter(n => n.s % 4 === 0), s.lead2, 0.7, { oct: 0 }); put(s, bars, s.prog.A, 4, hook.filter(n => n.s % 4 === 0), s.lead2, 0.7, { oct: 0 }); }
        break;
      }
      case 'B': {
        bars = section(name, 8, { prog: s.prog.B, kick: s.kicks[(k + 1) % nk], snare: s.snares[0], hat: s.hats[(h + 1) % nh], bass: s.bass[(bs + 1) % nb], rolls: 0.6, stab: [0, 6], pad: true, choir: hype >= 2 });
        bell(bars, s.prog.B, 0, bmot, 1); bell(bars, s.prog.B, 2, r() < 0.5 ? bmot.map(n => ({ ...n, d: n.d - 2 })) : vary(bmot, r, 32, true), 0.95);
        bell(bars, s.prog.B, 4, bmot, 1); bell(bars, s.prog.B, 6, genPhrase(r, 2, 0.8, BELL_CELLS, -1, 9), 0.95);
        for (let bi = 0; bi < 8; bi += 2) bars[bi].steps[0].push({ k: 'lead', tim: s.lead2, n: snap(pitch(s, [4, 2, 4, 0][bi / 2], 12), tones(s, s.prog.B[bi % 4])), l: 12, v: 0.7 });
        break;
      }
      case 'break': { // filter closes, drums fall away, the hook echoes
        bars = section(name, 4, { prog: s.prog.C, snare: s.snares[0], hat: 'x.x.x.x.x.x.x.x.', pad: true, choir: hype >= 1, hv: 0.6, cv: 0.6 });
        bars[0].steps[0].push({ k: 'filt', f: 700, l: 28 });
        for (let bi = 0; bi < 4; bi++) bars[bi].steps[0].push({ k: 'bass', n: bassRoot(s, s.prog.C[bi], 31), l: 12, v: 0.9 });
        bell(bars, s.prog.C, 0, hook, 0.7); bell(bars, s.prog.C, 2, vary(answer, r, 32, true), 0.7);
        break;
      }
      case 'build': { // snare roll speeds up under a riser, then a breath of silence
        const n = hype >= 2 ? 4 : 2, prog = s.prog.A; bars = section(name, n, { prog, kick: 'x...x...x...x...', pad: true });
        bars[0].steps[0].push({ k: 'filt', f: 900, l: 0 }, { k: 'filt', f: s.tone, l: n * 16 - 2 }, { k: 'fx', type: 'riser', l: n * 16 - 2 });
        const cell = hook.filter(x => x.s < 8);
        for (let bi = 0; bi < n; bi++) { for (const off of [0, 8]) put(s, [bars[bi]], [prog[bi % prog.length]], 0, cell.map(x => ({ ...x, s: x.s + off, d: x.d + (bi >= n - 1 ? 2 : 0) })), 'cowbell', 0.75 + 0.1 * bi, { short: true });
          if (bi < n - 1) for (let i = 0; i < 16; i += bi === n - 2 ? 2 : 4) bars[bi].steps[i].push({ k: 'snare', v: 0.4 + 0.02 * i }); }
        const last = bars[n - 1]; snareRoll(last, 0, 2); drop(last, ['kick', 'lead', 'pad'], 12); break;
      }
      default: { // outro: strip back to kick, clap and bass, then bring the hats back for the turnaround
        bars = section('outro', 4, { prog: s.prog.A, kick: s.kicks[k], snare: s.snares[0], hat: s.hats[h], bass: s.bass[bs], rolls: 0.5, pad: true });
        drop(bars[0], ['hat']); drop(bars[1], ['hat']); bell(bars, s.prog.A, 0, answer, 0.85); bell(bars, s.prog.A, 2, hook.filter(n => n.s < 16), 0.8);
        snareRoll(bars[3], 10, 0);
      }
    }
    out.push(...bars);
  });
  return out;
}

// ---------------------------------------------------------------------------------------------- stings
function sting(s: SongSpec): Bar[] {
  const n = s.hook.length, bars: Bar[] = [], prog = s.prog.A;
  for (let bi = 0; bi < n; bi++) {
    const b = mk('sting'), c = prog[bi % prog.length], t = tones(s, c), last = bi === n - 1, vo = voicing(t, 55);
    for (let i = 0; i < 16; i++) { if (s.kicks[bi]?.[i] === 'x') b.steps[i].push({ k: 'kick', v: 0.9 }); if (s.snares[bi]?.[i] === 'x') b.steps[i].push({ k: 'snare', v: 0.6 + i * 0.02 }); const h = s.hats[bi]?.[i]; if (h === 'x') b.steps[i].push({ k: 'hat', v: i % 4 === 0 ? 0.8 : 0.55 }); else if (h === 'o') b.steps[i].push({ k: 'hat', v: 0.7, open: true }); }
    b.steps[0].push({ k: 'keys', notes: vo, l: last ? 28 : 14, v: 1 }, { k: 'pad', notes: vo.slice(0, 3), l: last ? 26 : 16, v: 1 });
    if (last) vo.forEach((m, k) => b.steps[Math.min(15, k * 2)].push({ k: 'lead', tim: s.arp, n: m + 12, l: 12, v: 0.5 }));
    if (s.bass[bi]) bassLine(s, b, s.bass[bi], c, c, 33, last ? 14 : 6, 1);
    bars.push(b);
  }
  bars[0].steps[0].push({ k: 'filt', f: s.tone, l: 0 });
  put(s, bars, prog, 0, parseBars(s.hook), s.lead, 1);
  return bars;
}

/** One pass of a song. `fresh` = the song has just been switched to after having been heard before (skip the long intro). */
export function compose(s: SongSpec, pass: number, salt: number, fresh = false): Bar[] {
  return s.style === 'sting' ? sting(s) : s.style === 'phonk' ? phonk(s, pass, salt, fresh) : lofi(s, pass, salt, fresh);
}
/** A compact fingerprint of a pass, used by the tests to prove that passes differ. */
export const signature = (bars: Bar[]) => bars.map(b => b.sec + ':' + b.steps.map(st => st.map(e => e.k[0] + ('n' in e && typeof e.n === 'number' ? e.n : '')).join('')).join(',')).join('|');
