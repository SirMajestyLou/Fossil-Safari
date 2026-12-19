// Song specs for the generative music engine (compose.ts writes the bars, engine.ts plays them). All original.
// A song gives the key, tempo, harmony, grooves, timbres and a hand-written hook; the composer arranges it into sections
// (intro, A, B, break, drop, outro) and re-writes the variations, fills and arrangement on every pass.
//
// Melody notation (hook / answer, 16 steps per bar): 1-7 = scale degree, a-g = the same degrees one octave up,
// x y z = degrees 5 6 7 below the tonic, - = hold the note, . = rest.
// Drum patterns (16 steps): x = hit, o = open hat, r = rim click, . = rest.
// Bass patterns (16 steps): x = chord root, h = root an octave up, o = fifth, l = whole step below, u = scale step above,
// a = approach note into the next bar, capital = slide to the next note, . = keep ringing, _ = stop.
export type Quality = 'm' | 'maj' | 'm7' | 'm9' | 'maj7' | 'maj9' | 'dom7' | 'dom9' | 'm11' | 'sus' | 'add9' | 'madd9' | 'm6';
export const CHORDS: Record<Quality, number[]> = {
  m: [0, 3, 7], maj: [0, 4, 7], m7: [0, 3, 7, 10], m9: [0, 3, 7, 10, 14], maj7: [0, 4, 7, 11], maj9: [0, 4, 7, 11, 14], dom7: [0, 4, 7, 10], dom9: [0, 4, 7, 10, 14],
  m11: [0, 3, 7, 10, 17], sus: [0, 5, 7, 10], add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14], m6: [0, 3, 7, 9],
};
/** A chord: semitones above the song's tonic, and its quality. One chord per bar. */
export type Ch = [number, Quality];
export type Timbre = 'pluck' | 'guitar' | 'oud' | 'kalimba' | 'marimba' | 'vibes' | 'icebell' | 'musicbox' | 'flute' | 'whistle' | 'drip' | 'cowbell' | 'bellp';
export type KeysTimbre = 'rhodes' | 'wurli' | 'glass';
export interface SongSpec {
  style: 'lofi' | 'phonk' | 'sting'; bpm: number; swing?: number; root: number; scale: number[]; seed: number;
  /** Final level trim so every song sits at the same loudness (set from offline measurements, see tests/audio). */
  gain?: number;
  /** Play through once and stop (stings). */
  once?: boolean;
  prog: { A: Ch[]; B: Ch[]; C: Ch[] };
  hook: string[]; answer: string[];
  keys: KeysTimbre; lead: Timbre; lead2: Timbre; arp: Timbre;
  kicks: string[]; snares: string[]; hats: string[]; bass: string[];
  /** Chord comping rhythms: each variant is a list of [step, length in steps]. */
  comp: [number, number][][];
  /** Low-pass cutoff of the whole song when fully open (Hz). */
  tone: number;
  /** 0..2: how much extra energy the battle arrangement gets (choir, double-time claps, longer builds). */
  hype?: number;
}
const MINOR = [0, 2, 3, 5, 7, 8, 10], DORIAN = [0, 2, 3, 5, 7, 9, 10], MAJOR = [0, 2, 4, 5, 7, 9, 11], PHRYG = [0, 1, 3, 5, 7, 8, 10], LYDIAN = [0, 2, 4, 6, 7, 9, 11], HARM_MIN = [0, 2, 3, 5, 7, 8, 11], MIXO_B6 = [0, 2, 4, 5, 7, 8, 10];
// lo-fi grooves
const LK1 = 'x.....x...x.....', LK2 = 'x......x..x.....', LK3 = 'x..x......x.....', LK4 = 'x.........x..x..', LK5 = 'x.....x.......x.';
const LS1 = '....x.......x...', LSR = '....r.......r...', LS2 = '....x..r....x...';
const LH1 = 'x.x.x.x.x.x.x.x.', LH2 = 'x.x.x.xxx.x.x.xo', LH3 = 'x.xxx.x.x.xxx.x.', LH4 = '..x...x...x...x.', LH5 = 'x.x.x.x.x.x.xxx.';
const C_SLOW: [number, number][][] = [[[0, 12]], [[0, 7], [8, 6]], [[0, 10], [11, 4]]];
const C_MID: [number, number][][] = [[[0, 6], [7, 6]], [[0, 5], [6, 3], [10, 5]], [[0, 10]], [[3, 4], [10, 5]]];
const C_BUSY: [number, number][][] = [[[0, 3], [3, 4], [10, 4]], [[0, 6], [10, 5]], [[0, 4], [6, 3], [10, 3], [13, 2]], [[0, 12]]];
// phonk grooves
const PK1 = 'x.....x...x..x..', PK2 = 'x..x..x...x.....', PK3 = 'x..x......x..x.x', PK4 = 'x...x...x...x...', PK5 = 'x.x...x..x.x..x.';
const PS1 = '........x.......', PS2 = '....x.......x...', PS3 = '........x.....x.';
const PH1 = 'x.x.x.x.x.x.x.x.', PH2 = 'x.xxx.x.x.xxx.xo', PH3 = 'xxxxxxxxxxxxxxxx', PH4 = 'x.x.x.xox.x.x.xo';
const lofi = (o: Omit<SongSpec, 'style' | 'snares' | 'tone'> & Partial<Pick<SongSpec, 'snares' | 'tone'>>): SongSpec => ({ style: 'lofi', snares: [LS1, LSR, LS2], tone: 4600, ...o });
const phonk = (o: Omit<SongSpec, 'style' | 'keys' | 'lead' | 'lead2' | 'arp' | 'comp' | 'tone'> & Partial<Pick<SongSpec, 'tone'>>): SongSpec => ({ style: 'phonk', keys: 'wurli', lead: 'cowbell', lead2: 'bellp', arp: 'bellp', comp: [[[0, 6]]], tone: 5200, ...o });
const sting = (o: Omit<SongSpec, 'style' | 'once' | 'answer' | 'lead2' | 'arp' | 'comp' | 'tone' | 'prog'> & { chords: Ch[] }): SongSpec => ({ style: 'sting', once: true, answer: [], lead2: o.lead, arp: o.lead, comp: [[[0, 14]]], tone: 6500, prog: { A: o.chords, B: o.chords, C: o.chords }, ...o });

export const SONGS: Record<string, SongSpec> = {
  // ---------------------------------------------------------------- exploring: lo-fi hip-hop
  // Title screen: wistful D dorian with a bell and a soft pluck.
  title: lofi({ bpm: 76, swing: 0.16, root: 50, scale: DORIAN, seed: 1, keys: 'rhodes', lead: 'vibes', lead2: 'pluck', arp: 'musicbox',
    prog: { A: [[0, 'm9'], [5, 'dom9'], [3, 'maj9'], [10, 'add9']], B: [[8, 'maj7'], [7, 'm7'], [5, 'dom9'], [0, 'm9']], C: [[3, 'maj9'], [10, 'maj7'], [8, 'maj9'], [7, 'sus']] },
    hook: ['5--.3--.2-1---..', '..y-1-3-2---....'], answer: ['5--.3--.5-6---..', '..5-3-2-1-------'],
    kicks: [LK1, LK2, LK4], hats: [LH1, LH2, LH4], bass: ['x.....x...x.....', 'x.......o.....a.', 'x.....x..h..o...'], comp: C_MID }),
  // Marrow Creek (home town, Jurassic): sunny F major stroll, nylon-like pluck.
  town: lofi({ bpm: 84, swing: 0.18, root: 53, scale: MAJOR, seed: 2, keys: 'rhodes', lead: 'pluck', lead2: 'vibes', arp: 'kalimba',
    prog: { A: [[0, 'maj9'], [9, 'm7'], [2, 'm9'], [7, 'dom9']], B: [[5, 'maj7'], [4, 'm7'], [2, 'm7'], [7, 'sus']], C: [[5, 'maj9'], [7, 'add9'], [9, 'm7'], [0, 'maj7']] },
    hook: ['3-5-6-5-..3-2-1-', '2-----..x-1-2-3-'], answer: ['3-5-6-a-..6-5-3-', '5-----..3-2-1---'],
    kicks: [LK2, LK1, LK3], hats: [LH3, LH1, LH2], bass: ['x......x..x...o.', 'x.....x...h...a.', 'x..x......o..x..'], comp: C_BUSY }),
  // Field Station (indoors): unhurried G major, glassy keys.
  station: lofi({ gain: 1.1, bpm: 72, swing: 0.15, root: 55, scale: MAJOR, seed: 3, keys: 'glass', lead: 'musicbox', lead2: 'vibes', arp: 'pluck', tone: 4000,
    prog: { A: [[0, 'maj7'], [4, 'm7'], [9, 'm9'], [5, 'maj9']], B: [[2, 'm9'], [7, 'dom9'], [0, 'add9'], [5, 'maj7']], C: [[9, 'm7'], [5, 'maj9'], [2, 'm7'], [7, 'sus']] },
    hook: ['5-..5-6-5-3-....', '2-..2-3-2-1-....'], answer: ['5-..5-6-5-a-....', '7-5-3-..1-------'],
    kicks: [LK1, LK4, LK5], hats: [LH1, LH4, LH2], bass: ['x.......x.......', 'x.........o...a.', 'x.....x...x.....'], comp: C_SLOW }),
  // Ranger Camp (indoors, healing): E major lullaby on a music box.
  camp: lofi({ gain: 1.12, bpm: 70, swing: 0.2, root: 52, scale: MAJOR, seed: 4, keys: 'rhodes', lead: 'musicbox', lead2: 'whistle', arp: 'vibes', tone: 4000,
    prog: { A: [[0, 'maj9'], [5, 'maj7'], [4, 'm7'], [9, 'm9']], B: [[2, 'm7'], [7, 'dom7'], [0, 'maj9'], [5, 'maj9']], C: [[5, 'maj9'], [4, 'm7'], [2, 'm9'], [7, 'sus']] },
    hook: ['3-5-a---7-5-3---', '2-4-6---5-------'], answer: ['3-5-a---b-a-7---', 'a-5-3---1-------'],
    kicks: [LK1, LK4, LK2], hats: [LH4, LH1, LH3], bass: ['x.........x.....', 'x.......o.......', 'x.....x.......a.'], comp: C_SLOW }),
  // Morrison Basin Trail (Jurassic route): walking A dorian with a kalimba.
  route: lofi({ bpm: 88, swing: 0.17, root: 57, scale: DORIAN, seed: 5, keys: 'wurli', lead: 'kalimba', lead2: 'pluck', arp: 'marimba',
    prog: { A: [[0, 'm9'], [5, 'dom9'], [0, 'm9'], [5, 'dom9']], B: [[3, 'maj7'], [5, 'dom9'], [8, 'maj7'], [7, 'm7']], C: [[10, 'maj9'], [8, 'maj7'], [3, 'maj9'], [5, 'sus']] },
    hook: ['1-.3-.5-4-3-1-..', 'z-.1-.3---......'], answer: ['1-.3-.5-7-6-5-..', '4-.3-.1---......'],
    kicks: [LK3, LK2, LK5], hats: [LH3, LH5, LH1], bass: ['x..x...x..x..o..', 'x.....x...h..l..', 'x..x......x...a.'], comp: C_BUSY }),
  // Jurassic sea coast (Grand Trial approach on the home island): open C lydian, flute over water drips.
  coast: lofi({ bpm: 80, swing: 0.14, root: 48, scale: LYDIAN, seed: 17, keys: 'glass', lead: 'flute', lead2: 'drip', arp: 'vibes',
    prog: { A: [[0, 'maj9'], [2, 'dom9'], [9, 'm9'], [7, 'maj7']], B: [[4, 'm7'], [9, 'm7'], [2, 'add9'], [7, 'sus']], C: [[9, 'm9'], [7, 'maj9'], [4, 'm7'], [2, 'dom9']] },
    hook: ['5---4-3-5---....', 'a---7-5-3---....'], answer: ['5---4-3-2---....', '1-3-5-7-5-------'],
    kicks: [LK2, LK5, LK1], hats: [LH1, LH5, LH4], bass: ['x.....x...x.....', 'x......x..o...a.', 'x..x......h.....'], comp: C_MID }),
  // Cambria Shoals (Cambrian sea): slow F# lydian, watery drip plucks over glass keys.
  cambria: lofi({ gain: 1.12, bpm: 70, swing: 0.12, root: 54, scale: LYDIAN, seed: 9, keys: 'glass', lead: 'drip', lead2: 'vibes', arp: 'kalimba', tone: 4200,
    prog: { A: [[0, 'maj9'], [2, 'dom9'], [0, 'maj9'], [7, 'maj7']], B: [[4, 'm7'], [9, 'm9'], [2, 'add9'], [7, 'sus']], C: [[9, 'm9'], [7, 'maj9'], [4, 'm7'], [2, 'dom9']] },
    hook: ['a-....5-..3-....', '..4-..5---......'], answer: ['a-....5-..7-....', '..6-..5---......'],
    kicks: [LK1, LK4, LK5], hats: [LH4, LH1, LH2], bass: ['x.......x.......', 'x.........o.....', 'x.....x.......a.'], comp: C_SLOW }),
  // Devonia Reef (Devonian sea): bubbling E dorian marimba.
  devonia: lofi({ bpm: 78, swing: 0.14, root: 52, scale: DORIAN, seed: 10, keys: 'rhodes', lead: 'marimba', lead2: 'drip', arp: 'pluck',
    prog: { A: [[0, 'm9'], [10, 'maj7'], [5, 'dom9'], [0, 'm9']], B: [[3, 'maj9'], [5, 'm7'], [8, 'maj7'], [10, 'sus']], C: [[8, 'maj9'], [3, 'maj7'], [5, 'dom9'], [7, 'm7']] },
    hook: ['1-3-5-.6-.5-3-..', '1-3-5-.7-.5-----'], answer: ['a-7-5-.6-.5-3-..', '2-3-1-----......'],
    kicks: [LK2, LK1, LK3], hats: [LH1, LH3, LH5], bass: ['x.....x...x.....', 'x..x......o...a.', 'x.....x..h..o...'], comp: C_MID }),
  // Coalmire (Carboniferous swamp forest): hazy C# minor, breathy flute.
  coalmire: lofi({ gain: 1.06, bpm: 74, swing: 0.2, root: 49, scale: MINOR, seed: 11, keys: 'wurli', lead: 'flute', lead2: 'kalimba', arp: 'pluck', tone: 3900,
    prog: { A: [[0, 'm9'], [8, 'maj7'], [3, 'maj7'], [10, 'dom7']], B: [[5, 'm7'], [8, 'maj9'], [7, 'm7'], [0, 'm11']], C: [[8, 'maj9'], [10, 'add9'], [5, 'm9'], [7, 'sus']] },
    hook: ['1-----3-5-------', '4---3---2-------'], answer: ['1-----3-5---7---', '6---5-----......'],
    kicks: [LK1, LK2, LK4], hats: [LH3, LH4, LH1], bass: ['x......x..x.....', 'x.........o..l..', 'x.....x.......a.'], comp: C_MID }),
  // Redbed Steppe (Permian dry plains): dusty E minor, muted guitar riff.
  redbed: lofi({ bpm: 82, swing: 0.13, root: 52, scale: MINOR, seed: 12, keys: 'wurli', lead: 'guitar', lead2: 'whistle', arp: 'kalimba',
    prog: { A: [[0, 'm7'], [8, 'maj7'], [10, 'dom7'], [0, 'm9']], B: [[5, 'm7'], [3, 'maj7'], [8, 'maj7'], [7, 'm7']], C: [[0, 'm9'], [10, 'add9'], [8, 'maj7'], [7, 'sus']] },
    hook: ['1.1.3.1.5.4.3.1.', 'z.z.1.z.3---....'], answer: ['1.1.3.1.5.4.7.5.', '4.3.1.z.1---....'],
    kicks: [LK3, LK5, LK2], hats: [LH5, LH3, LH1], bass: ['x..x......x..l..', 'x.....x...h.....', 'x..x...x..o...a.'], comp: C_BUSY }),
  // Dunewater (Triassic desert oasis): D phrygian, twangy oud-like pluck.
  dunewater: lofi({ bpm: 86, swing: 0.15, root: 50, scale: PHRYG, seed: 13, keys: 'rhodes', lead: 'oud', lead2: 'flute', arp: 'pluck',
    prog: { A: [[0, 'm7'], [1, 'maj7'], [0, 'm7'], [10, 'm7']], B: [[8, 'maj7'], [7, 'm7'], [5, 'm9'], [1, 'maj9']], C: [[3, 'maj9'], [1, 'maj7'], [10, 'm7'], [0, 'sus']] },
    hook: ['1-2-1-z-1---....', '3-2-1-2-3-4-3---'], answer: ['5-4-3-2-1---....', 'z-1-2-1---......'],
    kicks: [LK3, LK2, LK4], hats: [LH3, LH2, LH5], bass: ['x..x......x..o..', 'x.....x...u...x.', 'x......x..h.....'], comp: C_BUSY }),
  // Lancebank (Cretaceous floodplain): bright G major with vibraphone.
  lancebank: lofi({ bpm: 90, swing: 0.16, root: 55, scale: MAJOR, seed: 14, keys: 'rhodes', lead: 'vibes', lead2: 'guitar', arp: 'pluck',
    prog: { A: [[0, 'maj9'], [7, 'dom9'], [9, 'm9'], [5, 'maj7']], B: [[2, 'm7'], [4, 'm7'], [5, 'maj9'], [7, 'sus']], C: [[9, 'm9'], [5, 'maj7'], [0, 'add9'], [7, 'dom7']] },
    hook: ['5-.a-.7-5---3-..', '4-.6-.5-3---....'], answer: ['5-.a-.7-b---a-..', '7-.5-.3-1---....'],
    kicks: [LK2, LK3, LK5], hats: [LH1, LH3, LH2], bass: ['x......x..x...o.', 'x..x......h...a.', 'x.....x..x..o...'], comp: C_BUSY }),
  // Oilshale Hollow (Paleogene lake forest): mellow F dorian, whistled tune over reedy keys.
  oilshale: lofi({ bpm: 80, swing: 0.2, root: 53, scale: DORIAN, seed: 15, keys: 'wurli', lead: 'whistle', lead2: 'marimba', arp: 'kalimba',
    prog: { A: [[0, 'm9'], [5, 'dom9'], [3, 'maj9'], [8, 'maj7']], B: [[10, 'maj9'], [8, 'maj7'], [7, 'm7'], [5, 'dom9']], C: [[3, 'maj9'], [5, 'm7'], [10, 'add9'], [0, 'm11']] },
    hook: ['1---3-4-5-----..', '7---6-5-4-----..'], answer: ['1---3-4-5---7---', '5---3---1-------'],
    kicks: [LK1, LK3, LK2], hats: [LH3, LH1, LH5], bass: ['x.....x...x.....', 'x..x......o..l..', 'x.....x..h....a.'], comp: C_MID }),
  // Mammoth Steppe (Ice Age): slow Eb minor with icy bells.
  mammoth: lofi({ gain: 1.12, bpm: 72, swing: 0.1, root: 51, scale: MINOR, seed: 16, keys: 'glass', lead: 'icebell', lead2: 'flute', arp: 'vibes', tone: 5200,
    prog: { A: [[0, 'm9'], [3, 'maj7'], [8, 'maj9'], [10, 'add9']], B: [[5, 'm7'], [3, 'maj9'], [0, 'm9'], [10, 'sus']], C: [[8, 'maj9'], [10, 'add9'], [3, 'maj7'], [5, 'm11']] },
    hook: ['5-----4-3-----..', '1---3---4-------'], answer: ['5-----7-a-----..', '7---5---3---1---'],
    kicks: [LK1, LK4, LK5], hats: [LH4, LH1, LH2], bass: ['x.......x.......', 'x.........o.....', 'x.....x.......a.'], comp: C_SLOW }),

  // ---------------------------------------------------------------- battles (0.5.3): the same soft lo-fi band as exploring, a little quicker
  // The player loved the exploring music and found the phonk battle songs "too wild" with "really annoying sounds" (cowbell, choir, claps), so they are gone.
  battle: lofi({ bpm: 98, swing: 0.14, root: 50, scale: DORIAN, seed: 6, keys: 'wurli', lead: 'marimba', lead2: 'pluck', arp: 'kalimba',
    prog: { A: [[0, 'm9'], [5, 'dom9'], [0, 'm9'], [5, 'dom9']], B: [[3, 'maj7'], [5, 'dom9'], [8, 'maj7'], [7, 'm7']], C: [[10, 'maj9'], [8, 'maj7'], [3, 'maj9'], [5, 'sus']] },
    hook: ['1-.3-.5-4-3-1-..', '5-.4-.3---......'], answer: ['1-.3-.5-7-6-5-..', '4-.3-.1---......'],
    kicks: [LK3, LK2, LK5], hats: [LH3, LH5, LH1], bass: ['x..x...x..x..o..', 'x.....x...h..l..', 'x..x......x...a.'], comp: C_BUSY }),
  trainer: lofi({ bpm: 102, swing: 0.14, root: 52, scale: DORIAN, seed: 7, keys: 'rhodes', lead: 'vibes', lead2: 'guitar', arp: 'pluck',
    prog: { A: [[0, 'm9'], [3, 'maj7'], [5, 'dom9'], [0, 'm9']], B: [[8, 'maj7'], [10, 'maj9'], [0, 'm9'], [5, 'dom9']], C: [[3, 'maj9'], [5, 'dom9'], [8, 'maj7'], [7, 'm7']] },
    hook: ['5-.4-.3-1-3-5-..', '4-.3-.1---......'], answer: ['1-.3-.5-7-6-5-..', '5-.4-.3---......'],
    kicks: [LK2, LK3, LK5], hats: [LH5, LH3, LH1], bass: ['x..x...x..x..o..', 'x.....x...h..l..', 'x..x......x...a.'], comp: C_BUSY }),
  trial: lofi({ bpm: 106, swing: 0.12, root: 54, scale: MINOR, seed: 18, keys: 'rhodes', lead: 'guitar', lead2: 'vibes', arp: 'marimba',
    prog: { A: [[0, 'm9'], [8, 'maj7'], [3, 'maj7'], [7, 'm7']], B: [[5, 'm7'], [3, 'maj7'], [8, 'maj7'], [7, 'm7']], C: [[8, 'maj7'], [10, 'maj9'], [0, 'm9'], [7, 'sus']] },
    hook: ['1-.3-.5-7-5-3-..', '4-.3-.1---......'], answer: ['5-.7-.5-4-3-1-..', '3-.4-.5---......'],
    kicks: [LK3, LK5, LK2], hats: [LH3, LH5, LH2], bass: ['x..x...x..x..o..', 'x.....x...h..l..', 'x..x......x...a.'], comp: C_BUSY }),
  final: lofi({ bpm: 108, swing: 0.12, root: 48, scale: MINOR, seed: 19, keys: 'glass', lead: 'vibes', lead2: 'flute', arp: 'pluck',
    prog: { A: [[0, 'm9'], [8, 'maj7'], [10, 'maj9'], [7, 'm7']], B: [[5, 'm7'], [8, 'maj7'], [3, 'maj7'], [7, 'sus']], C: [[8, 'maj7'], [10, 'maj9'], [0, 'm9'], [7, 'sus']] },
    hook: ['1-.3-.5-7-6-5-..', '4-.3-.1---......'], answer: ['5-.4-.3-1-3-5-..', '7-.5-.3---......'],
    kicks: [LK3, LK2, LK5], hats: [LH3, LH5, LH1], bass: ['x..x...x..x..o..', 'x.....x...h..l..', 'x..x......x...a.'], comp: C_BUSY }),

  // ---------------------------------------------------------------- stings (play once, then stop)
  // Battle won: quick G major flourish.
  victory: sting({ gain: 1.2, bpm: 116, swing: 0.08, root: 55, scale: MAJOR, seed: 8, keys: 'rhodes', lead: 'vibes',
    chords: [[5, 'maj9'], [0, 'add9']], hook: ['6-a-c-a-d-c-b-a-', 'b-c-e-----------'],
    kicks: ['x.....x...x.....', 'x...............'], snares: ['....x.......x.x.', '................'], hats: ['x.x.x.x.x.x.x.x.', 'o...............'], bass: ['x.....x...x.....', 'x...............'] }),
  // Battle lost: slow A minor fall.
  defeat: sting({ bpm: 72, root: 57, scale: MINOR, seed: 20, keys: 'glass', lead: 'flute',
    chords: [[8, 'maj7'], [0, 'm9']], hook: ['5---4---3---2---', '1---------------'],
    kicks: ['................', 'x...............'], snares: ['................', '................'], hats: ['................', '................'], bass: ['x...............', 'x...............'] }),
  // Strata Seal earned: bVI, bVII, I fanfare in D with bells.
  seal: sting({ gain: 1.1, bpm: 132, root: 50, scale: MIXO_B6, seed: 21, keys: 'rhodes', lead: 'icebell',
    chords: [[8, 'maj7'], [10, 'add9'], [0, 'add9']], hook: ['1---1-1-6---5---', '7---7-7-2---4---', 'a---------------'],
    kicks: ['x.......x.......', 'x.......x.....x.', 'x...............'], snares: ['....x.......x...', '....x.......xxxx', '................'], hats: ['x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x.x.', 'o...............'], bass: ['x.......x.......', 'x.......x.......', 'x...............'] }),
};
/** Other names the game may ask for. */
export const ALIASES: Record<string, string> = { marrow: 'town', home: 'town', wild: 'battle', warden: 'trial', finale: 'final', win: 'victory', lose: 'defeat' };
export const songFor = (id: string): SongSpec | null => SONGS[id] ?? SONGS[ALIASES[id]] ?? null;
