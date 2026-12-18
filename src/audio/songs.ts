// Song specs for the generative music engine (tracker.ts). All original.
// A song gives the harmony, groove and arrangement; the engine writes fresh melodies and fills on every pass.
// Patterns are 16 steps per bar: x = hit, o = open hat / fifth, h = high octave, r = hat roll (phonk), . = rest.
export type Quality = 'm7' | 'm9' | 'maj7' | 'maj9' | 'dom7' | 'dom9' | 'm11' | 'sus' | 'add9' | 'm6';
export const CHORDS: Record<Quality, number[]> = {
  m7: [0, 3, 7, 10], m9: [0, 3, 7, 10, 14], maj7: [0, 4, 7, 11], maj9: [0, 4, 7, 11, 14], dom7: [0, 4, 7, 10], dom9: [0, 4, 7, 10, 14],
  m11: [0, 3, 7, 10, 17], sus: [0, 5, 7, 10], add9: [0, 4, 7, 14], m6: [0, 3, 7, 9],
};
export interface Section { name: string; repeat?: number; layers: string[] }
export interface SongSpec {
  style: 'lofi' | 'phonk'; bpm: number; swing?: number; root: number; scale: number[]; seed?: number; once?: boolean;
  sections: Record<string, [number, Quality][]>; form: Section[];
  kick: string; snare: string; hat: string; chordHits: number[]; chordLen?: number; bassPattern: string[];
  lead: 'cowbell' | 'bell' | 'pluck'; melodyDensity: number;
}
const MINOR = [0, 2, 3, 5, 7, 8, 10], DORIAN = [0, 2, 3, 5, 7, 9, 10], MAJOR = [0, 2, 4, 5, 7, 9, 11], PENT_MIN = [0, 3, 5, 7, 10], PHRYG = [0, 1, 3, 5, 7, 8, 10], LYDIAN = [0, 2, 4, 6, 7, 9, 11];
const bp = (s: string) => s.split('');
// grooves
const LOFI_KICK = 'x.....x...x.....', LOFI_KICK2 = 'x......xx.x.....', LOFI_SN = '....x.......x...', LOFI_HAT = 'x.x.x.x.x.x.x.xo', LOFI_HAT2 = 'x.xxx.x.x.xxx.x.';
const PH_KICK = 'x.....x...x..x..', PH_KICK2 = 'x..x......x..x.x', PH_SN = '........x.......', PH_HAT = 'x.x.x.x.x.xrx.x.', PH_HAT2 = 'x.xrx.x.x.x.xrxx';
const lofiForm = (extra: Section[] = []): Section[] => [
  { name: 'A', layers: ['keys', 'pad'] }, { name: 'A', layers: ['keys', 'drums', 'bass'] }, { name: 'B', layers: ['keys', 'drums', 'bass', 'mel'] },
  { name: 'A', layers: ['keys', 'drums', 'bass', 'mel', 'bassvar'] }, { name: 'C', layers: ['pad', 'mel', 'arp'] }, { name: 'B', layers: ['keys', 'drums', 'bass', 'mel', 'arp'] }, ...extra,
  { name: 'A', layers: ['keys', 'drums', 'bass'] },
];
const phonkForm = (): Section[] => [
  { name: 'A', layers: ['mel', 'pad'] }, { name: 'A', layers: ['mel', 'drums', 'bass'] }, { name: 'B', layers: ['mel', 'drums', 'bass', 'bassvar'] },
  { name: 'C', layers: ['pad', 'bass', 'arp'] }, { name: 'A', layers: ['mel', 'drums', 'bass', 'keys'] }, { name: 'B', layers: ['mel', 'drums', 'bass', 'bassvar'] },
];
export const SONGS: Record<string, SongSpec> = {
  // Title: warm, slow lo-fi in D minor.
  title: { style: 'lofi', bpm: 76, swing: 0.16, root: 50, scale: DORIAN, seed: 1, lead: 'bell', melodyDensity: 0.28,
    sections: { A: [[0, 'm9'], [5, 'dom9'], [3, 'maj9'], [10, 'add9']], B: [[8, 'maj7'], [7, 'm7'], [5, 'dom9'], [0, 'm9']], C: [[3, 'maj9'], [10, 'maj7'], [8, 'maj9'], [7, 'sus']] },
    form: lofiForm(), kick: LOFI_KICK, snare: LOFI_SN, hat: LOFI_HAT, chordHits: [0, 7], chordLen: 7, bassPattern: bp('x.....x...x.....'.replace(/x/g, 'x')) },
  // Marrow Creek: sunny, easy stroll.
  town: { style: 'lofi', bpm: 86, swing: 0.18, root: 53, scale: MAJOR, seed: 2, lead: 'pluck', melodyDensity: 0.34,
    sections: { A: [[0, 'maj9'], [9, 'm7'], [2, 'm9'], [7, 'dom9']], B: [[5, 'maj7'], [4, 'm7'], [2, 'm7'], [7, 'sus']], C: [[5, 'maj9'], [7, 'add9'], [9, 'm7'], [0, 'maj7']] },
    form: lofiForm(), kick: LOFI_KICK2, snare: LOFI_SN, hat: LOFI_HAT2, chordHits: [0, 6, 10], chordLen: 5, bassPattern: bp('x......x..x...o.') },
  station: { style: 'lofi', bpm: 72, swing: 0.15, root: 55, scale: MAJOR, seed: 3, lead: 'bell', melodyDensity: 0.24,
    sections: { A: [[0, 'maj7'], [4, 'm7'], [9, 'm9'], [5, 'maj9']], B: [[2, 'm9'], [7, 'dom9'], [0, 'add9'], [5, 'maj7']], C: [[9, 'm7'], [5, 'maj9'], [2, 'm7'], [7, 'sus']] },
    form: lofiForm(), kick: LOFI_KICK, snare: LOFI_SN, hat: LOFI_HAT, chordHits: [0, 8], chordLen: 8, bassPattern: bp('x.......x.......') },
  camp: { style: 'lofi', bpm: 68, swing: 0.2, root: 52, scale: MAJOR, seed: 4, lead: 'bell', melodyDensity: 0.22,
    sections: { A: [[0, 'maj9'], [5, 'maj7'], [4, 'm7'], [9, 'm9']], B: [[2, 'm7'], [7, 'dom7'], [0, 'maj9'], [0, 'maj9']], C: [[5, 'maj9'], [4, 'm7'], [2, 'm9'], [7, 'sus']] },
    form: lofiForm(), kick: LOFI_KICK, snare: LOFI_SN, hat: LOFI_HAT2, chordHits: [0, 10], chordLen: 6, bassPattern: bp('x.........x.....') },
  route: { style: 'lofi', bpm: 92, swing: 0.17, root: 57, scale: DORIAN, seed: 5, lead: 'pluck', melodyDensity: 0.38,
    sections: { A: [[0, 'm9'], [5, 'dom9'], [0, 'm9'], [5, 'dom9']], B: [[3, 'maj7'], [5, 'dom9'], [8, 'maj7'], [7, 'm7']], C: [[10, 'maj9'], [8, 'maj7'], [3, 'maj9'], [5, 'sus']] },
    form: lofiForm([{ name: 'A', layers: ['drums', 'bass', 'mel', 'arp'] }]), kick: LOFI_KICK2, snare: LOFI_SN, hat: LOFI_HAT2, chordHits: [0, 3, 10], chordLen: 4, bassPattern: bp('x..x...x..x..o..') },
  // Wild battle: phonk with cowbell riffs and 808 slides.
  battle: { style: 'phonk', bpm: 140, root: 50, scale: PHRYG, seed: 6, lead: 'cowbell', melodyDensity: 0.62,
    sections: { A: [[0, 'm7'], [0, 'm7'], [1, 'maj7'], [0, 'm7']], B: [[8, 'maj7'], [7, 'm7'], [5, 'm7'], [1, 'maj7']], C: [[0, 'm9'], [3, 'maj7'], [1, 'maj7'], [0, 'sus']] },
    form: phonkForm(), kick: PH_KICK, snare: PH_SN, hat: PH_HAT, chordHits: [0], chordLen: 12, bassPattern: bp('x.....x...x..x..') },
  trainer: { style: 'phonk', bpm: 150, root: 52, scale: PHRYG, seed: 7, lead: 'cowbell', melodyDensity: 0.7,
    sections: { A: [[0, 'm7'], [1, 'maj7'], [0, 'm7'], [10, 'm7']], B: [[8, 'maj7'], [10, 'dom7'], [0, 'm7'], [1, 'maj7']], C: [[5, 'm7'], [3, 'maj7'], [1, 'maj7'], [0, 'sus']] },
    form: phonkForm(), kick: PH_KICK2, snare: PH_SN, hat: PH_HAT2, chordHits: [0], chordLen: 12, bassPattern: bp('x..x......x..x.x') },
  victory: { style: 'lofi', bpm: 96, swing: 0.1, root: 55, scale: MAJOR, seed: 8, once: true, lead: 'bell', melodyDensity: 0.6,
    sections: { A: [[0, 'maj9'], [5, 'maj7'], [7, 'dom9'], [0, 'add9']] }, form: [{ name: 'A', layers: ['keys', 'mel', 'bass', 'drums'] }],
    kick: LOFI_KICK, snare: LOFI_SN, hat: LOFI_HAT, chordHits: [0, 8], chordLen: 8, bassPattern: bp('x.......x.......') },
  // Era islands
  cambria: { style: 'lofi', bpm: 70, swing: 0.12, root: 54, scale: LYDIAN, seed: 9, lead: 'bell', melodyDensity: 0.26,
    sections: { A: [[0, 'maj9'], [2, 'dom9'], [0, 'maj9'], [7, 'maj7']], B: [[4, 'm7'], [9, 'm9'], [2, 'add9'], [7, 'sus']], C: [[9, 'm9'], [7, 'maj9'], [4, 'm7'], [2, 'dom9']] },
    form: lofiForm(), kick: LOFI_KICK, snare: LOFI_SN, hat: LOFI_HAT, chordHits: [0], chordLen: 14, bassPattern: bp('x.......x.......') },
  devonia: { style: 'lofi', bpm: 84, swing: 0.14, root: 52, scale: DORIAN, seed: 10, lead: 'pluck', melodyDensity: 0.34,
    sections: { A: [[0, 'm9'], [10, 'maj7'], [5, 'dom9'], [0, 'm9']], B: [[3, 'maj9'], [5, 'm7'], [8, 'maj7'], [10, 'sus']], C: [[8, 'maj9'], [3, 'maj7'], [5, 'dom9'], [7, 'm7']] },
    form: lofiForm(), kick: LOFI_KICK2, snare: LOFI_SN, hat: LOFI_HAT, chordHits: [0, 7], chordLen: 6, bassPattern: bp('x.....x...x.....') },
  coalmire: { style: 'lofi', bpm: 74, swing: 0.2, root: 49, scale: MINOR, seed: 11, lead: 'pluck', melodyDensity: 0.3,
    sections: { A: [[0, 'm9'], [8, 'maj7'], [3, 'maj7'], [10, 'dom7']], B: [[5, 'm7'], [8, 'maj9'], [7, 'm7'], [0, 'm11']], C: [[8, 'maj9'], [10, 'add9'], [5, 'm9'], [7, 'sus']] },
    form: lofiForm(), kick: LOFI_KICK, snare: LOFI_SN, hat: LOFI_HAT2, chordHits: [0, 10], chordLen: 6, bassPattern: bp('x......x..x.....') },
  redbed: { style: 'phonk', bpm: 128, root: 52, scale: MINOR, seed: 12, lead: 'cowbell', melodyDensity: 0.45,
    sections: { A: [[0, 'm7'], [8, 'maj7'], [10, 'dom7'], [0, 'm7']], B: [[5, 'm7'], [3, 'maj7'], [8, 'maj7'], [7, 'm7']], C: [[0, 'm9'], [10, 'add9'], [8, 'maj7'], [7, 'sus']] },
    form: [{ name: 'A', layers: ['pad', 'keys'] }, { name: 'A', layers: ['keys', 'drums', 'bass'] }, { name: 'B', layers: ['keys', 'drums', 'bass', 'mel'] }, { name: 'C', layers: ['pad', 'arp', 'bass'] }, { name: 'B', layers: ['keys', 'drums', 'bass', 'mel', 'bassvar'] }],
    kick: PH_KICK, snare: PH_SN, hat: PH_HAT, chordHits: [0, 8], chordLen: 7, bassPattern: bp('x.....x...x.....') },
  dunewater: { style: 'lofi', bpm: 88, swing: 0.15, root: 50, scale: PHRYG, seed: 13, lead: 'pluck', melodyDensity: 0.36,
    sections: { A: [[0, 'm7'], [1, 'maj7'], [0, 'm7'], [10, 'm7']], B: [[8, 'maj7'], [7, 'm7'], [5, 'm9'], [1, 'maj9']], C: [[3, 'maj9'], [1, 'maj7'], [10, 'm7'], [0, 'sus']] },
    form: lofiForm(), kick: LOFI_KICK2, snare: LOFI_SN, hat: LOFI_HAT2, chordHits: [0, 6, 10], chordLen: 4, bassPattern: bp('x..x......x..o..') },
  lancebank: { style: 'lofi', bpm: 90, swing: 0.16, root: 55, scale: MAJOR, seed: 14, lead: 'pluck', melodyDensity: 0.4,
    sections: { A: [[0, 'maj9'], [7, 'dom9'], [9, 'm9'], [5, 'maj7']], B: [[2, 'm7'], [4, 'm7'], [5, 'maj9'], [7, 'sus']], C: [[9, 'm9'], [5, 'maj7'], [0, 'add9'], [7, 'dom7']] },
    form: lofiForm(), kick: LOFI_KICK2, snare: LOFI_SN, hat: LOFI_HAT, chordHits: [0, 7], chordLen: 6, bassPattern: bp('x......x..x...o.') },
  oilshale: { style: 'lofi', bpm: 80, swing: 0.2, root: 53, scale: DORIAN, seed: 15, lead: 'bell', melodyDensity: 0.3,
    sections: { A: [[0, 'm9'], [5, 'dom9'], [3, 'maj9'], [8, 'maj7']], B: [[10, 'maj9'], [8, 'maj7'], [7, 'm7'], [5, 'dom9']], C: [[3, 'maj9'], [5, 'm7'], [10, 'add9'], [0, 'm11']] },
    form: lofiForm(), kick: LOFI_KICK, snare: LOFI_SN, hat: LOFI_HAT2, chordHits: [0, 7, 11], chordLen: 4, bassPattern: bp('x.....x...x.....') },
  mammoth: { style: 'lofi', bpm: 66, swing: 0.1, root: 51, scale: PENT_MIN, seed: 16, lead: 'bell', melodyDensity: 0.22,
    sections: { A: [[0, 'm9'], [3, 'maj7'], [8, 'maj9'], [10, 'add9']], B: [[5, 'm7'], [3, 'maj9'], [0, 'm9'], [10, 'sus']], C: [[8, 'maj9'], [10, 'add9'], [3, 'maj7'], [5, 'm11']] },
    form: lofiForm(), kick: LOFI_KICK, snare: LOFI_SN, hat: LOFI_HAT, chordHits: [0], chordLen: 15, bassPattern: bp('x.......x.......') },
};
