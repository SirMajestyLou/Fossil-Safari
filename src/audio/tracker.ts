// Music and sound for Fossil Safari, all synthesized live with WebAudio (no audio files).
// Music is generative lo-fi hip-hop and phonk: each song has chord progressions and a form, and every pass
// re-writes its melodies, drum fills and arrangement from a fresh seed, so it never repeats note for note.
import { SONGS, type SongSpec, CHORDS } from './songs';
import { G } from '../state';

const NOTE: Record<string, number> = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
export const freq = (n: string) => { const m = /^([A-G]#?)(\d)$/.exec(n); if (!m) return 0; return 440 * 2 ** ((NOTE[m[1]] + (+m[2] + 1) * 12 - 69) / 12); };
const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12);
function rngFrom(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

interface Bar { chord: number[]; root: number; section: string; layers: Set<string>; fill: boolean; mel: (number | null)[]; bass: (number | null)[]; lead?: (number | null)[] }

class Tracker {
  ctx: AudioContext | null = null; music!: GainNode; sfx!: GainNode; bus!: GainNode; duckG!: GainNode; lp!: BiquadFilterNode; noise!: AudioBuffer; crackle?: AudioBufferSourceNode; crackleG!: GainNode;
  waves: Record<string, PeriodicWave> = {}; shaper!: WaveShaperNode;
  song: SongSpec | null = null; songId = ''; private bars: Bar[] = []; private barIdx = 0; private step = 0; private nextTime = 0; private timer: number | null = null; private pass = 0; private nodes: AudioScheduledSourceNode[] = [];
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || (window as any).webkitAudioContext; if (!AC) return;
    const ctx = this.ctx = new AC();
    this.music = ctx.createGain(); this.sfx = ctx.createGain(); this.duckG = ctx.createGain(); this.bus = ctx.createGain();
    this.lp = ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 5200; this.lp.Q.value = 0.4;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.2;
    this.bus.connect(this.lp); this.lp.connect(comp); comp.connect(this.duckG); this.duckG.connect(this.music); this.music.connect(ctx.destination); this.sfx.connect(ctx.destination);
    const n = ctx.sampleRate * 2; this.noise = ctx.createBuffer(1, n, ctx.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // soft clipper for 808s
    this.shaper = ctx.createWaveShaper(); const curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; curve[i] = Math.tanh(x * 2.2) / Math.tanh(2.2); } this.shaper.curve = curve; this.shaper.connect(this.bus);
    // vinyl crackle bed (lo-fi songs only)
    const cb = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate); const cd = cb.getChannelData(0); for (let i = 0; i < cd.length; i++) cd[i] = Math.random() < 0.0009 ? (Math.random() * 2 - 1) * 0.9 : (Math.random() * 2 - 1) * 0.012;
    this.crackleG = ctx.createGain(); this.crackleG.gain.value = 0; this.crackleG.connect(this.bus);
    const src = ctx.createBufferSource(); src.buffer = cb; src.loop = true; const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900; src.connect(hp); hp.connect(this.crackleG); src.start(); this.crackle = src;
    for (const [name, duty] of [['square50', 0.5], ['square25', 0.25], ['square12', 0.125]] as const) { const N = 32, re = new Float32Array(N), im = new Float32Array(N); for (let k = 1; k < N; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty) * 2; this.waves[name] = ctx.createPeriodicWave(re, im); }
    this.applyVolume();
    window.addEventListener('fs-options', () => this.applyVolume());
    document.addEventListener('visibilitychange', () => { if (!this.ctx) return; if (document.hidden) this.ctx.suspend(); else { this.ctx.resume(); this.resync(); } });
    if (this.songId) { const id = this.songId; this.songId = ''; this.play(id); }
  }
  applyVolume() { if (!this.ctx) return; this.music.gain.setTargetAtTime(G.options.music * 0.55, this.ctx.currentTime, 0.05); this.sfx.gain.setTargetAtTime(G.options.sfx * 0.42, this.ctx.currentTime, 0.02); }
  /** Briefly lower the music (for jingles like healing). */
  duck(ms: number) { if (!this.ctx) return; const t = this.ctx.currentTime, g = this.duckG.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0.08, t, 0.05); g.setTargetAtTime(1, t + ms / 1000, 0.3); }
  play(id: string) {
    if (this.songId === id) return; this.fadeOutCurrent(); this.songId = id; this.song = SONGS[id] ?? null; if (!this.ctx || !this.song) return;
    this.pass = 0; this.compose(); this.barIdx = 0; this.step = 0; this.nextTime = this.ctx.currentTime + 0.08;
    this.crackleG.gain.setTargetAtTime(this.song.style === 'lofi' ? 0.9 : 0.15, this.ctx.currentTime, 0.4);
    this.lp.frequency.setTargetAtTime(this.song.style === 'lofi' ? 4200 : 9000, this.ctx.currentTime, 0.3);
    if (this.timer) clearInterval(this.timer); this.timer = window.setInterval(() => this.schedule(), 25);
  }
  stop() { this.fadeOutCurrent(); this.songId = ''; this.song = null; }
  private fadeOutCurrent() {
    if (this.timer) clearInterval(this.timer); this.timer = null;
    if (!this.ctx) return; const t = this.ctx.currentTime;
    // let ringing notes die quickly instead of cutting them, so song changes don't click
    for (const n of this.nodes) { try { n.stop(t + 0.12); } catch { /* already stopped */ } } this.nodes = [];
  }
  /** After the tab was hidden, timers were throttled: skip ahead instead of firing a burst of late notes. */
  private resync() { if (this.ctx && this.song && this.nextTime < this.ctx.currentTime) { this.nextTime = this.ctx.currentTime + 0.06; } }

  // ------------------------------------------------------------ composition
  /** Lay out one full pass of the song: sections in order, with fresh melodies and variations. */
  private compose() {
    const s = this.song!; const r = rngFrom((s.seed ?? 7) * 9973 + this.pass * 7919 + Date.now() % 1000);
    const scale = s.scale; const root = s.root;
    const motifs: Record<string, (number | null)[]> = {};
    const makeMotif = (len: number, dens: number) => { const out: (number | null)[] = []; let deg = Math.floor(r() * 5); for (let i = 0; i < len; i++) { if (r() < dens * (i % 4 === 0 ? 1.4 : i % 2 ? 0.7 : 1)) { deg = Math.max(0, Math.min(scale.length * 2 - 1, deg + Math.floor(r() * 5) - 2)); out.push(deg); } else out.push(null); } return out; };
    this.bars = [];
    for (const sec of s.form) {
      const prog = s.sections[sec.name] ?? s.sections.A;
      if (!motifs[sec.name]) motifs[sec.name] = makeMotif(32, s.melodyDensity);
      const mot = motifs[sec.name];
      for (let rep = 0; rep < (sec.repeat ?? 1); rep++) prog.forEach(([deg, q], bi) => {
        const chord = CHORDS[q].map(x => x + deg);
        // variation: mutate some motif notes on repeats
        const half = mot.slice((bi % 2) * 16, (bi % 2) * 16 + 16).map(n => (n != null && r() < 0.18 * (rep + this.pass) ? Math.max(0, n + (r() < 0.5 ? 1 : -1)) : n));
        const mel = half.map(n => (n == null ? null : root + 12 + scale[n % scale.length] + 12 * Math.floor(n / scale.length)));
        const bass = s.bassPattern.map((on, i) => (on === 'x' ? root - 12 + deg : on === 'o' ? root - 12 + deg + 7 : on === 'h' ? root + deg : null)).map((n, i) => (n != null && sec.layers.includes('bassvar') && i > 10 && r() < 0.3 ? n + (r() < 0.5 ? 12 : -2) : n));
        this.bars.push({ chord, root: root + deg, section: sec.name, layers: new Set(sec.layers), fill: bi === prog.length - 1 && rep === (sec.repeat ?? 1) - 1 && r() < 0.8, mel, bass });
      });
    }
  }
  private schedule() {
    const ctx = this.ctx!, s = this.song!; if (!s) return;
    if (this.nextTime < ctx.currentTime - 0.25) this.resync();
    const sixteenth = 60 / s.bpm / 4;
    while (this.nextTime < ctx.currentTime + 0.15) {
      const bar = this.bars[this.barIdx]; const i = this.step;
      const swing = i % 2 === 1 ? sixteenth * (s.swing ?? 0) : 0; const t = this.nextTime + swing;
      this.playStep(bar, i, t, sixteenth);
      this.step++; this.nextTime += sixteenth;
      if (this.step >= 16) {
        this.step = 0; this.barIdx++;
        if (this.barIdx >= this.bars.length) {
          if (s.once) { const tm = this.timer; if (tm) clearInterval(tm); this.timer = null; return; }
          this.pass++; this.compose(); this.barIdx = 0;
        }
      }
    }
  }
  private playStep(b: Bar, i: number, t: number, sx: number) {
    const s = this.song!, L = b.layers;
    // drums
    if (L.has('drums')) {
      const k = s.kick[i] === 'x' || (b.fill && i >= 14 && s.style === 'phonk' && i % 1 === 0 && i === 15);
      if (k) this.kick(t, s.style === 'phonk' ? 1 : 0.8);
      if (s.snare[i] === 'x') s.style === 'phonk' ? this.clap(t) : this.snare(t, 0.55);
      if (b.fill && i >= 12 && s.style === 'lofi' && i % 2 === 0) this.snare(t, 0.22 + (i - 12) * 0.05);
      const hat = s.hat[i];
      if (hat === 'x') this.hat(t, 0.32 + (i % 4 === 0 ? 0.1 : 0), false);
      if (hat === 'o') this.hat(t, 0.3, true);
      if (s.style === 'phonk' && (hat === 'r' || (b.fill && i >= 12))) { for (let k2 = 0; k2 < 3; k2++) this.hat(t + (sx * 2 / 3) * k2 * 0.5, 0.2, false); }
    }
    // chords (Rhodes-style keys or pad)
    if (L.has('keys') && (s.chordHits.includes(i))) this.keys(b.chord.map(n => s.root + n), t, sx * (s.chordLen ?? 8), s.style === 'phonk' ? 0.05 : 0.085);
    if (L.has('pad') && i === 0) this.pad(b.chord.map(n => s.root + n), t, sx * 16, 0.035);
    // bass
    if (L.has('bass')) { const n = b.bass[i]; if (n != null) s.style === 'phonk' ? this.b808(n, t, sx * 3.5, 0.5, b.bass[i + 2] != null && r01(i) ? b.bass[i + 2]! : undefined) : this.bassNote(n, t, sx * 2.6, 0.3); }
    // melody: cowbell for phonk, mellow keys/pluck for lofi
    if (L.has('mel')) { const n = b.mel[i]; if (n != null) { if (s.lead === 'cowbell') this.cowbell(n, t, 0.22); else if (s.lead === 'bell') this.bell(n, t, 0.11); else this.pluck(n, t, sx * 2, 0.12); } }
    if (L.has('arp') && i % 2 === 0) { const ch = b.chord; const n = s.root + 12 + ch[(i / 2) % ch.length]; this.bell(n, t, 0.05); }
  }
  // ------------------------------------------------------------ instruments
  private track(n: AudioScheduledSourceNode) { this.nodes.push(n); n.onended = () => { const k = this.nodes.indexOf(n); if (k >= 0) this.nodes.splice(k, 1); }; }
  private env(g: GainNode, t: number, a: number, peak: number, d: number, sus = 0.0001) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(Math.max(0.0001, sus), t + a + d); }
  private osc(type: OscillatorType | string, f: number, t: number, dur: number, out: AudioNode) { const ctx = this.ctx!; const o = ctx.createOscillator(); if (this.waves[type]) o.setPeriodicWave(this.waves[type]); else o.type = type as OscillatorType; o.frequency.setValueAtTime(f, t); o.connect(out); o.start(t); o.stop(t + dur + 0.05); this.track(o); return o; }
  private noiseSrc(t: number, dur: number, out: AudioNode) { const ctx = this.ctx!; const s = ctx.createBufferSource(); s.buffer = this.noise; s.connect(out); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05); this.track(s); return s; }
  private kick(t: number, v: number) { const ctx = this.ctx!; const g = ctx.createGain(); g.connect(this.bus); const o = this.osc('sine', 150, t, 0.4, g); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); this.env(g, t, 0.003, v, 0.38); }
  private snare(t: number, v: number) { const ctx = this.ctx!; const g = ctx.createGain(); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 0.8; f.connect(g); g.connect(this.bus); this.noiseSrc(t, 0.2, f); this.env(g, t, 0.002, v, 0.16); const g2 = ctx.createGain(); g2.connect(this.bus); this.osc('triangle', 190, t, 0.1, g2); this.env(g2, t, 0.002, v * 0.5, 0.08); }
  private clap(t: number) { const ctx = this.ctx!; for (let k = 0; k < 3; k++) { const g = ctx.createGain(); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 1.2; f.connect(g); g.connect(this.bus); const tt = t + k * 0.011; this.noiseSrc(tt, 0.2, f); this.env(g, tt, 0.001, k === 2 ? 0.6 : 0.35, k === 2 ? 0.18 : 0.02); } }
  private hat(t: number, v: number, open: boolean) { const ctx = this.ctx!; const g = ctx.createGain(); const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7500; f.connect(g); g.connect(this.bus); this.noiseSrc(t, open ? 0.3 : 0.06, f); this.env(g, t, 0.001, v * 0.5, open ? 0.25 : 0.045); }
  private keys(notes: number[], t: number, dur: number, v: number) {
    const ctx = this.ctx!;
    notes.forEach((n, k) => { const g = ctx.createGain(); g.connect(this.bus); const tt = t + k * 0.012; // slight strum
      this.osc('sine', mtof(n), tt, dur, g); const g2 = ctx.createGain(); g2.gain.value = 0.25; g2.connect(g); this.osc('sine', mtof(n) * 2.001, tt, dur, g2);
      g.gain.setValueAtTime(0.0001, tt); g.gain.linearRampToValueAtTime(v, tt + 0.012); g.gain.exponentialRampToValueAtTime(v * 0.35, tt + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, tt + dur); });
  }
  private pad(notes: number[], t: number, dur: number, v: number) { const ctx = this.ctx!; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.connect(this.bus);
    notes.slice(0, 4).forEach(n => { for (const det of [-6, 6]) { const g = ctx.createGain(); g.connect(f); const o = this.osc('sawtooth', mtof(n), t, dur, g); o.detune.value = det; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + dur * 0.3); g.gain.linearRampToValueAtTime(0.0001, t + dur); } }); }
  private bassNote(n: number, t: number, dur: number, v: number) { const ctx = this.ctx!; const g = ctx.createGain(); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; f.connect(g); g.connect(this.bus); this.osc('triangle', mtof(n), t, dur, f); this.env(g, t, 0.01, v, dur); }
  private b808(n: number, t: number, dur: number, v: number, slideTo?: number) { const ctx = this.ctx!; const g = ctx.createGain(); g.connect(this.shaper); const o = this.osc('sine', mtof(n), t, dur, g); if (slideTo != null) o.frequency.exponentialRampToValueAtTime(mtof(slideTo), t + dur * 0.9); this.env(g, t, 0.005, v, dur); }
  private cowbell(n: number, t: number, v: number) { const ctx = this.ctx!; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = Math.min(4000, mtof(n) * 2.2); f.Q.value = 1.4; const g = ctx.createGain(); f.connect(g); g.connect(this.bus);
    const fr = mtof(n); this.osc('square50', fr, t, 0.35, f); this.osc('square50', fr * 1.48, t, 0.35, f); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.002); g.gain.exponentialRampToValueAtTime(v * 0.3, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32); }
  private bell(n: number, t: number, v: number) { const ctx = this.ctx!; const g = ctx.createGain(); g.connect(this.bus); this.osc('sine', mtof(n), t, 1.2, g); const g2 = ctx.createGain(); g2.gain.value = 0.3; g2.connect(g); this.osc('sine', mtof(n) * 3.01, t, 0.5, g2); this.env(g, t, 0.003, v, 1.1); }
  private pluck(n: number, t: number, dur: number, v: number) { const ctx = this.ctx!; const g = ctx.createGain(); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(700, t + 0.3); f.connect(g); g.connect(this.bus);
    const o = this.osc('triangle', mtof(n), t, dur + 0.3, f); const lfo = ctx.createOscillator(); const lg = ctx.createGain(); lfo.frequency.value = 5; lg.gain.value = 4; lfo.connect(lg); lg.connect(o.detune); lfo.start(t); lfo.stop(t + dur + 0.4); this.track(lfo);
    this.env(g, t, 0.006, v, dur + 0.25); }

  // ------------------------------------------------------------ sound effects
  voice(wave: string, tok: string, t: number, dur: number, vol: number, out: AudioNode) {
    const ctx = this.ctx!; const g = ctx.createGain(); g.connect(out);
    if (wave === 'noise') {
      const src = ctx.createBufferSource(); src.buffer = this.noise; const f = ctx.createBiquadFilter();
      const kind = tok[0]; f.type = kind === 'h' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'k' ? 180 : kind === 's' ? 1800 : 7000;
      const d = kind === 'k' ? 0.12 : kind === 's' ? 0.1 : 0.04; src.connect(f); f.connect(g);
      g.gain.setValueAtTime(vol * (kind === 'h' ? 0.5 : 1), t); g.gain.exponentialRampToValueAtTime(0.001, t + d); src.start(t); src.stop(t + d + 0.02); return;
    }
    const o = ctx.createOscillator(); if (this.waves[wave]) o.setPeriodicWave(this.waves[wave]); else o.type = wave as OscillatorType;
    o.frequency.value = freq(tok); o.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.setValueAtTime(vol * 0.8, t + Math.max(0.01, dur - 0.03)); g.gain.linearRampToValueAtTime(0, t + dur);
    o.start(t); o.stop(t + dur + 0.02);
  }
  sfxPlay(name: string) {
    if (!this.ctx) return; const t = this.ctx.currentTime + 0.01, out = this.sfx;
    const seq = (wave: string, notes: string[], step: number, vol = 0.5) => notes.forEach((n, i) => n !== '.' && this.voice(wave, n, t + i * step, step * 0.9, vol, out));
    switch (name) {
      case 'select': seq('triangle', ['A5'], 0.035, 0.35); break;
      case 'confirm': seq('square25', ['E5', 'A5'], 0.045, 0.28); break;
      case 'back': seq('triangle', ['A5', 'E5'], 0.045, 0.35); break;
      case 'bump': seq('triangle', ['C3'], 0.08, 0.5); break;
      case 'hit': this.voice('noise', 's', t, 0.1, 0.9, out); seq('square50', ['C3', 'G2'], 0.04, 0.35); break;
      case 'super': this.voice('noise', 's', t, 0.1, 1, out); seq('square50', ['C4', 'G3', 'C3'], 0.04, 0.4); break;
      case 'weak': this.voice('noise', 'h', t, 0.1, 0.8, out); break;
      case 'faint': seq('square50', ['G4', 'E4', 'C4', 'G3', 'C3'], 0.08, 0.35); break;
      case 'throw': seq('square12', ['C5', 'E5', 'G5', 'C6'], 0.03, 0.28); break;
      case 'wobble': seq('triangle', ['G3', '.', 'D3'], 0.06, 0.6); break;
      case 'caught': seq('square25', ['C5', 'E5', 'G5', 'C6', '.', 'G5', 'C6'], 0.07, 0.35); break;
      case 'levelup': seq('square25', ['C5', 'E5', 'G5', 'E5', 'G5', 'C6'], 0.06, 0.3); break;
      case 'heal': seq('triangle', ['C5', 'G5', 'E5', 'C6', '.', 'G5', 'C6', 'E6'], 0.11, 0.45); break;
      case 'encounter': seq('square50', ['A4', 'A#4', 'A4', 'A#4', 'B4', 'C5'], 0.04, 0.3); break;
      case 'door': this.voice('noise', 'k', t, 0.1, 0.6, out); seq('triangle', ['E3', 'A3'], 0.05, 0.5); break;
      case 'status': seq('square12', ['E4', 'D#4', 'E4', 'D#4'], 0.05, 0.28); break;
      case 'statup': seq('square25', ['C5', 'D5', 'E5', 'G5'], 0.04, 0.28); break;
      case 'statdown': seq('square25', ['G5', 'E5', 'D5', 'C5'], 0.04, 0.28); break;
      case 'rustle': this.voice('noise', 'h', t, 0.05, 0.22, out); this.voice('noise', 'h', t + 0.07, 0.05, 0.14, out); break;
      case 'splash': this.voice('noise', 's', t, 0.08, 0.16, out); seq('triangle', ['E5', 'B4'], 0.04, 0.12); break;
      case 'save': seq('triangle', ['G5', 'C6', 'E6'], 0.08, 0.4); break;
    }
  }
}
const r01 = (i: number) => i % 8 === 6;
export const Audio = new Tracker();
