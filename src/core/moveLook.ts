// What each move looks like in battle. Pure data, no drawing: the move's action (bite, slash, stomp, spray ...) is read
// from its name, and its own colours, count, angle, size, variant and finish are fixed from its id, so every move has
// one look that never changes and no two moves share a look.
import type { MoveDef } from './types';

export type Motif =
  | 'bite' | 'slash' | 'stab' | 'sweep' | 'kick' | 'stomp' | 'ram' | 'squeeze' | 'dive' | 'pinch' | 'flurry' | 'smash' | 'roll' | 'lash' | 'pounce' | 'quake'
  | 'spray' | 'cloud' | 'wave' | 'gust' | 'sound' | 'rain' | 'bolt' | 'heat' | 'frost' | 'gulp'
  | 'mend' | 'guard' | 'flare' | 'howl' | 'glare' | 'hide' | 'speed' | 'power';

export interface MoveLook {
  motif: Motif; /** 0..2: a different drawing of the same action */ v: number; /** count of teeth, claws, rings ... 0..4 */ n: number;
  /** tilt, -1..1 */ ang: number; size: number; /** time scale, lower is quicker */ pace: number; /** finishing touch, 0..5 */ fin: number;
  col: number; light: number; dark: number; /** the organism's own special move: gets the long showpiece */ sig: boolean; /** Display move aimed at the foe */ onFoe: boolean;
  cat: string; type: string; /** how hard the move hits, 0..1 */ pow: number;
}

const PHYS: [Motif, RegExp][] = [
  ['roll', /roll|wriggle/], ['pinch', /pinch|pincer|chelicera|cracker|talon|raptorial|grasp/],
  ['squeeze', /squeeze|wrap|constrict|coil|hold|grip|grab|grapple|embrace|strangle|tangle|hammer-pin/],
  ['smash', /fall|drop|topple|crash|slam|smash|club|toss|throw|flip/], ['dive', /dive|stoop|sky|snatch|breach|air-pass|catch/],
  ['kick', /kick/], ['sweep', /sweep|tail|whip|swing|slap/], ['ram', /charge|(^|-)rush|ram|bash|shove|dash|sprint|tackle|chase|slide|crossing|flight/],
  ['stomp', /stomp|step|pound|shaker|stampede|herd|press/], ['quake', /dig|tunnel|burst|spread/],
  ['bite', /bite|snap|jaw|chew|crunch|nip|clamp|crush|bone|takedown|trap|gape|snip|nibble/], ['slash', /slash|claw|swipe|swat|scythe|sickle|maul|sword|strip/],
  ['lash', /lash|reach|pull|haul|tongue|crane|touch|tentacle/], ['stab', /stab|jab|horn|tusk|sting|thorn|spike|beak|peck|strike|plunge|needle|gore|fang/],
  ['pounce', /pounce|ambush|lunge|hunt|raid/],
];
const NAT: [Motif, RegExp][] = [
  ['bolt', /shock|volt/], ['sound', /call|trumpet|sonar|pulse/], ['gulp', /gulp|draw|suction/], ['lash', /tentacle|sting/],
  ['cloud', /spore|pollen|cloud|stench|toxin|toxic|mind/], ['spray', /sand|(^|-)ash|dust|mud|spray|jet|acid|blood/], ['rain', /rain|seed|fall|acorn/],
  ['heat', /thermal|foxfire|fire/], ['frost', /cold|frost|snow/], ['quake', /root/], ['gust', /gust|buffet|glide|storm|shadow|flap|feather/],
  ['wave', /wave|wash|surge|net|sweep|drift|roll/],
];
const SHOW: [Motif, RegExp][] = [
  ['guard', /guard|hunker|brace|tuck|enroll|molt|shrug|coat|flush/], ['flare', /display|flare|colours|warning/], ['howl', /howl|call|trumpet|chest|bared/],
  ['glare', /gaze|stalk|scent|lacrimal/], ['hide', /burrow|lurk|dive|ink|root/], ['speed', /zigzag|updraft|prop/],
];
const BY_TYPE: Record<string, [Motif, Motif]> = { // [Physical, Natural] when the name gives no hint
  Fang: ['bite', 'sound'], Armor: ['ram', 'sound'], Titan: ['stomp', 'quake'], Swift: ['kick', 'gust'], Water: ['ram', 'wave'], Wind: ['dive', 'gust'], Fire: ['ram', 'heat'], Ice: ['ram', 'frost'],
  Ground: ['quake', 'spray'], Poison: ['stab', 'cloud'], Fungus: ['lash', 'cloud'], Plant: ['lash', 'rain'], Bug: ['pinch', 'cloud'], Primordial: ['ram', 'sound'],
};
/** A few names read wrong by keyword alone. */
const FIXED: Record<string, Motif> = { 'throat-hold': 'bite', 'hatchet-strike': 'smash', 'clawed-grab': 'slash', 'skyfall-branch': 'smash', 'barrel-roll': 'wave', 'tail-thrust': 'stab', 'canopy-crane': 'lash', 'neck-swing': 'sweep', 'horn-display': 'flare', 'mountain-shadow': 'gust', thagomizer: 'sweep', 'flipper-glide': 'wave', 'sandstorm-trek': 'gust', 'dragon-blood': 'heat', 'scorching-sand': 'heat', 'blizzard-charge': 'ram', 'ice-ambush': 'pounce' };

export function motifOf(m: MoveDef): Motif {
  if (FIXED[m.id]) return FIXED[m.id];
  const effs = m.effects ?? [];
  if (m.category === 'Display') { if (effs.length && effs.every(e => e.kind === 'heal' || (e as any).kind === 'rest')) return 'mend'; for (const [k, re] of SHOW) if (re.test(m.id)) return k; return 'power'; }
  if (m.category === 'Natural') { for (const [k, re] of NAT) if (re.test(m.id)) return k; return (BY_TYPE[m.type] ?? BY_TYPE.Primordial)[1]; }
  if (effs.some(e => e.kind === 'multiHit') && !/roll/.test(m.id)) return 'flurry';
  for (const [k, re] of PHYS) if (re.test(m.id)) return k;
  return (BY_TYPE[m.type] ?? BY_TYPE.Primordial)[0];
}

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
function hsl(rgb: number): [number, number, number] {
  const r = (rgb >> 16 & 255) / 255, g = (rgb >> 8 & 255) / 255, b = (rgb & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1)), h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function rgb(h: number, s: number, l: number) {
  h = ((h % 360) + 360) % 360; s = Math.min(1, Math.max(0, s)); l = Math.min(1, Math.max(0, l));
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return (Math.round((r + m) * 255) << 16) | (Math.round((g + m) * 255) << 8) | Math.round((b + m) * 255);
}
/** The parts of a look a player can tell apart. Two moves never share this key. */
export const lookKey = (L: MoveLook) => [L.motif, L.v, L.n, L.fin, L.col.toString(16), Math.round(L.ang * 4), Math.round(L.size * 10)].join('/');

export function buildLooks(moves: MoveDef[], typeColors: Record<string, string>): Record<string, MoveLook> {
  const out: Record<string, MoveLook> = {}, used = new Set<string>();
  for (const m of moves) {
    const motif = motifOf(m), base = hsl(parseInt((typeColors[m.type] ?? '#fff4d6').slice(1), 16));
    for (let salt = 0; ; salt++) {
      const h = hash(m.id + '#' + salt), pick = (shift: number, mod: number) => (h >>> shift) % mod;
      const hue = base[0] + (pick(0, 7) - 3) * 9, sat = Math.max(0.45, base[1]) + (pick(3, 3) - 1) * 0.08, lit = Math.min(0.66, Math.max(0.46, base[2])) + (pick(5, 3) - 1) * 0.05;
      const L: MoveLook = {
        motif, v: pick(7, 3), n: pick(9, 5), ang: (pick(12, 9) - 4) / 4, size: (m.signature ? 1.12 : 0.9) + pick(16, 4) * 0.07 + Math.min(0.14, (m.power || 50) / 800),
        pace: 0.92 + pick(18, 4) * 0.06, fin: pick(20, 6), col: rgb(hue, sat, lit), light: rgb(hue + 14, sat * 0.7, 0.88), dark: rgb(hue - 16, sat, lit * 0.55),
        sig: !!m.signature, onFoe: m.category === 'Display' && (m.effects ?? []).some(e => (e as any).target === 'foe'), cat: m.category, type: m.type, pow: Math.min(1, (m.power || 0) / 120),
      };
      const key = lookKey(L); if (used.has(key)) continue;
      used.add(key); out[m.id] = L; break;
    }
  }
  return out;
}
