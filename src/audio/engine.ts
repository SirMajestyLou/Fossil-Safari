// The sound engine: plays composed bars (compose.ts) and the sound effects, all synthesised live with WebAudio (no audio files).
// It only needs an AudioContext-like object, so the same code runs in the game, in an OfflineAudioContext (loudness checks)
// and against a mock context in the unit tests (20 simulated minutes per song).
//
// Signal path:  song bus (one per song: drive, side-chain "pump", low-pass "tone", echo, fade) -> glue compressor -> duck -> music volume
//               sound effects -> sfx volume ;  both -> limiter -> soft clip -> speakers.  A shared reverb feeds the music.
import { cryPitch, type CryKind } from '../core/cry';
import { songFor, type SongSpec, type Timbre, type KeysTimbre } from './songs';
import { compose, rngFrom, type Bar, type Ev } from './compose';

const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12);
type Src = AudioScheduledSourceNode;
interface Bus { in: GainNode; pump: GainNode; drive: GainNode; tone: BiquadFilterNode; out: GainNode; rev: GainNode; dly: GainNode; own: AudioNode[]; voices: Set<V>; wob: boolean; sx: number; dead?: number }
interface Playing { id: string; spec: SongSpec; bus: Bus; bars: Bar[]; bar: number; step: number; next: number; pass: number; sx: number; tone: number; done: boolean; endAt: number; resume?: string }
export interface TraceStep { id: string; pass: number; bar: number; step: number; t: number; sec: string; events: number }

/** One note or hit: the nodes it made, released together when its last source ends. */
class V {
  nodes: AudioNode[] = []; srcs: [Src, number][] = []; wobbled: OscillatorNode[] = []; private freed = false;
  constructor(private e: Engine, public bus: Bus) {}
  gain(val = 0) { const g = this.e.ctx!.createGain(); g.gain.value = val; this.nodes.push(g); return g; }
  filt(type: BiquadFilterType, f: number, q = 0.7) { const n = this.e.ctx!.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; this.nodes.push(n); return n; }
  pan(x: number, dest: AudioNode): AudioNode { const ctx = this.e.ctx!; if (!ctx.createStereoPanner || !x) return dest; const p = ctx.createStereoPanner(); p.pan.value = x; p.connect(dest); this.nodes.push(p); return p; }
  osc(type: OscillatorType, f: number, t0: number, t1: number, dest: AudioNode | AudioParam, det = 0, wob = true) {
    const o = this.e.ctx!.createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; o.connect(dest as AudioNode);
    if (wob && this.bus.wob) { for (const w of this.e.wob) w.connect(o.detune); this.wobbled.push(o); }
    o.start(t0); o.stop(t1); this.nodes.push(o); this.srcs.push([o, t1]); return o;
  }
  noise(t0: number, t1: number, dest: AudioNode) { const s = this.e.ctx!.createBufferSource(); s.buffer = this.e.noiseBuf; s.loop = true; s.connect(dest); s.start(t0, this.e.hr() * 1.5); s.stop(t1); this.nodes.push(s); this.srcs.push([s, t1]); return s; }
  /** Call once every source is made: frees the voice when the longest one ends. */
  go() { let last: [Src, number] | null = null; for (const s of this.srcs) if (!last || s[1] > last[1]) last = s; if (!last) return; this.bus.voices.add(this); this.e.live += this.nodes.length; last[0].onended = () => this.free(); }
  free() {
    if (this.freed) return; this.freed = true;
    for (const o of this.wobbled) for (const w of this.e.wob) { try { w.disconnect(o.detune); } catch { /* already gone */ } }
    for (const n of this.nodes) { try { n.disconnect(); } catch { /* already gone */ } }
    for (const s of this.srcs) s[0].onended = null;
    this.bus.voices.delete(this); this.e.live -= this.nodes.length;
  }
}
/** Percussive envelope: quick rise, exponential fall. Returns when it is silent. */
const hit = (p: AudioParam, t: number, a: number, peak: number, tau: number) => { p.setValueAtTime(0, t); p.linearRampToValueAtTime(peak, t + a); p.setTargetAtTime(0, t + a, tau); return t + a + tau * 7; };
/** Held envelope: rise, settle to a sustain level, release at tOff. Returns when it is silent. */
const held = (p: AudioParam, t: number, a: number, peak: number, tau: number, sus: number, tOff: number, rel: number) => { const off = Math.max(tOff, t + a + 0.01); p.setValueAtTime(0, t); p.linearRampToValueAtTime(peak, t + a); p.setTargetAtTime(peak * sus, t + a, tau); p.setTargetAtTime(0, off, rel); return off + rel * 7; };

type Part = [ratio: number, amp: number, tau: number];
const STRUCK: Partial<Record<Timbre, { parts: Part[]; a: number; oct: number; lvl: number; rev: number; dly: number; trem?: number }>> = {
  kalimba: { parts: [[1, 1, 0.3], [5.4, 0.22, 0.04], [2, 0.12, 0.12]], a: 0.003, oct: 0, lvl: 0.34, rev: 0.25, dly: 0.2 },
  marimba: { parts: [[1, 1, 0.2], [4, 0.3, 0.05], [10, 0.07, 0.02]], a: 0.003, oct: 0, lvl: 0.36, rev: 0.2, dly: 0.15 },
  vibes: { parts: [[1, 1, 0.8], [4, 0.2, 0.22]], a: 0.004, oct: 0, lvl: 0.23, rev: 0.4, dly: 0.2, trem: 4.6 },
  icebell: { parts: [[1, 1, 1.1], [2.76, 0.42, 0.7], [5.4, 0.2, 0.4], [8.93, 0.09, 0.2]], a: 0.002, oct: 12, lvl: 0.15, rev: 0.7, dly: 0.35 },
  musicbox: { parts: [[1, 1, 0.42], [3, 0.22, 0.14], [5.9, 0.1, 0.07]], a: 0.002, oct: 12, lvl: 0.2, rev: 0.4, dly: 0.25 },
};

/** Loudness trim per sound effect, set from measurements (scratch loudness check): each effect peaks at or just under the
 *  level of the music, so nothing jumps out. The player asked not to be "bombarded by random loud sounds". */
const SFX_TRIM: Record<string, number> = { hit: 0.42, super: 0.4, bump: 0.4, faint: 0.5, door: 0.5, gate: 0.36, ferry: 0.6, seal: 0.65, levelup: 0.8, save: 0.75, wobble: 0.8, encounter: 0.8, caught: 0.85, splash: 0.9, confirm: 0.9 };
export class Engine {
  ctx: BaseAudioContext | null = null; noiseBuf!: AudioBuffer; wob: GainNode[] = []; live = 0; resyncs = 0;
  /** How far ahead (seconds) notes are scheduled. Raised while the page is hidden, where timers fire about once a second. */
  look = 0.5;
  /** Called for every scheduled 16th step (tests). */
  trace: ((s: TraceStep) => void) | null = null;
  /** Session salt: makes every play session arrange the songs differently. */
  salt = (Math.random() * 1e9) | 0;
  hr = rngFrom(12345);
  /** Mixing aids for the offline checks: play only some layers (event kinds, or 'crackle'), and bypass the compressor and limiter. */
  solo: string[] | null = null; raw = false;
  private musicIn!: GainNode; private duckG!: GainNode; private musicVol!: GainNode; private sfxVol!: GainNode; private master!: GainNode; private revIn!: GainNode; private crackleG!: GainNode; private wowG!: GainNode; private flutG!: GainNode; private shape!: Float32Array;
  private sfxBus!: Bus; private buses: Bus[] = []; private cur: Playing | null = null; private mem = new Map<string, { pass: number; bar: number }>(); private vol = { music: 0.6, sfx: 0.8 };
  /** The song the game asked for (kept while audio is still locked, and started on unlock). */
  id = '';

  attach(ctx: BaseAudioContext) {
    this.ctx = ctx; const sr = ctx.sampleRate;
    this.master = ctx.createGain();
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.09;
    // final safety net: linear up to 0.75, then a smooth knee that can never pass 0.97
    const clip = ctx.createWaveShaper(); const cv = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024) - 1, a = Math.abs(x); cv[i] = Math.sign(x) * (a < 0.75 ? a : 0.75 + 0.22 * Math.tanh((a - 0.75) / 0.22)); } clip.curve = cv;
    if (this.raw) this.master.connect(ctx.destination); else { this.master.connect(lim); lim.connect(clip); clip.connect(ctx.destination); }
    this.musicIn = ctx.createGain(); this.duckG = ctx.createGain(); this.musicVol = ctx.createGain(); this.sfxVol = ctx.createGain();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -26; comp.knee.value = 12; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.22; // firm levelling: no part of a song may jump out (0.4.0)
    if (this.raw) this.musicIn.connect(this.duckG); else { this.musicIn.connect(comp); comp.connect(this.duckG); } this.duckG.connect(this.musicVol); this.musicVol.connect(this.master); this.sfxVol.connect(this.master);
    // white noise for drums and effects
    this.noiseBuf = ctx.createBuffer(1, sr * 2, sr); const d = this.noiseBuf.getChannelData(0), nr = rngFrom(99); for (let i = 0; i < d.length; i++) d[i] = nr() * 2 - 1;
    // reverb: a generated warm room tail
    const ir = ctx.createBuffer(2, Math.floor(sr * 1.9), sr); for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); let lp = 0; for (let i = 0; i < x.length; i++) { const tt = i / sr; lp += ((nr() * 2 - 1) - lp) * (0.55 - 0.4 * Math.min(1, tt / 1.2)); x[i] = lp * Math.exp(-tt * 3.4) * (tt < 0.004 ? tt / 0.004 : 1); } }
    const conv = ctx.createConvolver(); conv.buffer = ir; this.revIn = ctx.createGain(); const revOut = ctx.createGain(); revOut.gain.value = 0.5; this.revIn.connect(conv); conv.connect(revOut); revOut.connect(this.musicIn);
    // vinyl crackle: two loops of different, unrelated lengths, so the pattern of pops effectively never lines up again
    this.crackleG = ctx.createGain(); this.crackleG.gain.value = 0; const chp = ctx.createBiquadFilter(); chp.type = 'highpass'; chp.frequency.value = 1100; chp.connect(this.crackleG); this.crackleG.connect(this.musicIn);
    for (const secs of [7.3, 11.9]) { const cb = ctx.createBuffer(1, Math.floor(sr * secs), sr), cd = cb.getChannelData(0); for (let i = 0; i < cd.length; i++) cd[i] = nr() < 0.0005 ? (nr() * 2 - 1) * (0.15 + nr() * 0.45) : (nr() * 2 - 1) * 0.022; const src = ctx.createBufferSource(); src.buffer = cb; src.loop = true; src.connect(chp); src.start(); }
    // tape wobble: slow wow plus a little flutter, added to the pitch of every lo-fi note
    this.wowG = ctx.createGain(); this.flutG = ctx.createGain(); this.wowG.gain.value = 0; this.flutG.gain.value = 0; this.wob = [this.wowG, this.flutG];
    const wow = ctx.createOscillator(); wow.frequency.value = 0.31; wow.connect(this.wowG); wow.start(); const fl = ctx.createOscillator(); fl.frequency.value = 5.7; fl.connect(this.flutG); fl.start();
    // 808 / kick saturation curve
    this.shape = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = (i / 512) - 1; this.shape[i] = Math.tanh(x * 2.6) / Math.tanh(2.6); }
    this.sfxBus = this.makeBus(this.sfxVol, 0.11 / 3, 14000, false, false);
    this.applyVolume();
    if (this.id) { const id = this.id; this.id = ''; this.play(id); }
  }
  setVolume(music: number, sfx: number) { this.vol = { music, sfx }; this.applyVolume(); }
  private applyVolume() { if (!this.ctx) return; const t = this.ctx.currentTime; this.musicVol.gain.setTargetAtTime(this.vol.music * 0.3, t, 0.04); this.sfxVol.gain.setTargetAtTime(this.vol.sfx * 0.5, t, 0.02); }
  /** Lower the music for a moment (important sound effects call this themselves). */
  duck(ms: number, depth = 0.3) { if (!this.ctx) return; depth = 1 - (1 - depth) * 0.35; /* a slight dip only: the music should not lurch when an effect plays */ const t = this.ctx.currentTime, g = this.duckG.gain; g.cancelScheduledValues(t); g.setTargetAtTime(depth, t, 0.04); g.setTargetAtTime(1, t + ms / 1000, 0.22); }
  stats() { let voices = 0; for (const b of this.buses) voices += b.voices.size; return { voices: voices + (this.sfxBus?.voices.size ?? 0), nodes: this.live, buses: this.buses.length, resyncs: this.resyncs, song: this.cur ? { id: this.cur.id, pass: this.cur.pass, bar: this.cur.bar, sec: this.cur.bars[this.cur.bar]?.sec, done: this.cur.done } : null }; }

  // ------------------------------------------------------------------------------------------ buses and song switching
  private makeBus(dest: AudioNode, sx: number, tone: number, wob: boolean, rev = true): Bus {
    const ctx = this.ctx!; const g = (v = 1) => { const n = ctx.createGain(); n.gain.value = v; return n; };
    const inp = g(), pump = g(), drive = g(1.15), out = g(), revS = g(rev ? 1 : 0), dly = g(), fb = g(0.33), post = g(0.28);
    const sh = ctx.createWaveShaper(); sh.curve = this.shape as Float32Array<ArrayBuffer>; const tn = ctx.createBiquadFilter(); tn.type = 'lowpass'; tn.frequency.value = tone; tn.Q.value = 0.5;
    const dl = ctx.createDelay(1); dl.delayTime.value = Math.min(0.9, sx * 3); const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 2400;
    pump.connect(inp); drive.connect(sh); sh.connect(post); post.connect(inp); inp.connect(tn); tn.connect(out); out.connect(dest);
    dly.connect(dl); dl.connect(dlp); dlp.connect(fb); fb.connect(dl); dlp.connect(pump); if (rev) revS.connect(this.revIn);
    return { in: inp, pump, drive, tone: tn, out, rev: revS, dly, own: [inp, pump, drive, sh, post, tn, out, revS, dly, dl, dlp, fb], voices: new Set(), wob, sx };
  }
  /** Fade a song's bus out and schedule its removal. Already-scheduled notes fade with it, so nothing clicks or hangs. */
  private kill(p: Playing, fade: number) {
    const t = this.ctx!.currentTime, b = p.bus, end = t + fade;
    for (const g of [b.out.gain, b.rev.gain]) { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, end); }
    for (const v of b.voices) for (const s of v.srcs) if (s[1] > end + 0.02) { try { s[0].stop(end + 0.02); s[1] = end + 0.02; } catch { /* not started */ } }
    b.dead = end + 0.1;
    if (!p.spec.once) this.mem.set(p.id, { pass: p.pass, bar: p.bar });
  }
  private reap(now: number) { for (let i = this.buses.length - 1; i >= 0; i--) { const b = this.buses[i]; if (b.dead != null && now >= b.dead) { for (const v of [...b.voices]) v.free(); for (const n of b.own) { try { n.disconnect(); } catch { /* gone */ } } this.buses.splice(i, 1); } } }
  /** Start a song. Asking for the song that is already playing does nothing. Returning to an exploring song carries on from the bar
   *  where it was left (so a battle does not send the tune back to its start); a battle song comes back with a new pass and a short lead-in. */
  play(id: string, resume?: string) {
    const c = this.cur; if (c && c.id === id && !c.done && this.id === id) return;
    this.id = id; if (!this.ctx) return;
    let spec = songFor(id); if (!spec) { console.warn(`[audio] unknown song "${id}", playing "route"`); spec = songFor('route')!; }
    if (c) this.kill(c, spec.style === 'phonk' ? 0.25 : 0.45);
    const now = this.ctx.currentTime, m = spec.once ? undefined : this.mem.get(id), back = !!m, ph = spec.style === 'phonk', sx = 60 / spec.bpm / 4;
    let pass = m ? (ph ? m.pass + 1 : m.pass) : 0, bar = m && !ph ? m.bar + 1 : 0, bars = compose(spec, pass, this.salt, back && ph);
    if (bar >= bars.length) { pass++; bar = 0; bars = compose(spec, pass, this.salt, false); }
    const bus = this.makeBus(this.musicIn, sx, spec.tone, spec.style !== 'phonk'); this.buses.push(bus);
    bus.out.gain.setValueAtTime(0, now); bus.out.gain.linearRampToValueAtTime(spec.gain ?? 1, now + (back && spec.style === 'lofi' ? 0.4 : 0.04));
    const lofi = spec.style !== 'phonk';
    this.crackleG.gain.setTargetAtTime(0 /* no vinyl crackle: the player found the static annoying (0.3.1) */, now, 0.3); this.wowG.gain.setTargetAtTime(lofi ? 7 : 0, now, 0.3); this.flutG.gain.setTargetAtTime(lofi ? 1.6 : 0, now, 0.3);
    this.cur = { id, spec, bus, bars, bar, step: 0, next: now + 0.06, pass, sx, tone: spec.tone, done: false, endAt: 0, resume };
    this.tick();
  }
  /** Play a short sting (victory, defeat, seal) and then go back to the song that was playing. Returns its length in ms. */
  jingle(id: string): number {
    const spec = songFor(id); if (!spec?.once) { this.play(id); return 0; }
    const c = this.cur, back = c ? (c.spec.once ? c.resume : c.id) : this.id || undefined; const ms = (spec.hook.length * 16 * (60 / spec.bpm / 4) + 1.2) * 1000;
    if (!this.ctx) { if (back) this.id = back; return ms; }
    if (this.cur && this.cur.id === id) this.cur.done = true; // asked again while it plays: start it over
    this.play(id, back); return ms;
  }
  stop() { if (this.cur && this.ctx) { this.kill(this.cur, 0.3); this.crackleG.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2); } this.cur = null; this.id = ''; }
  /** After a stall (hidden tab, long frame) continue from now instead of firing a burst of late notes. */
  resync() { const c = this.cur; if (this.ctx && c && c.next < this.ctx.currentTime + 0.02) { c.next = this.ctx.currentTime + 0.06; this.resyncs++; } }

  // ------------------------------------------------------------------------------------------ scheduler
  /** Schedule everything due in the next `look` seconds. Called on a timer in the game and directly by tests. */
  tick() {
    const ctx = this.ctx; if (!ctx) return; const now = ctx.currentTime; this.reap(now);
    const p = this.cur; if (!p) return;
    if (p.done) { if (p.resume && now >= p.endAt) { const r = p.resume; p.resume = undefined; this.play(r); } return; }
    if (p.next < now - 0.02) this.resync();
    while (p.next < now + this.look) {
      const bar = p.bars[p.bar], evs = bar.steps[p.step], t = p.next + (p.step % 2 === 1 ? p.sx * (p.spec.swing ?? 0) : 0);
      this.trace?.({ id: p.id, pass: p.pass, bar: p.bar, step: p.step, t: p.next, sec: bar.sec, events: evs.length });
      for (const e of evs) this.playEv(p, e, t);
      p.next += p.sx;
      if (++p.step >= 16) {
        p.step = 0;
        if (++p.bar >= p.bars.length) {
          if (p.spec.once) { p.done = true; p.endAt = p.next + 1.0; return; }
          p.pass++; p.bar = 0; p.bars = compose(p.spec, p.pass, this.salt, false);
        }
      }
    }
  }
  private playEv(p: Playing, e: Ev, t: number) {
    if (this.solo && e.k !== 'filt' && !this.solo.includes(e.k)) return;
    const b = p.bus, sx = p.sx, ph = p.spec.style === 'phonk', j = () => (this.hr() - 0.5) * (ph ? 0.004 : 0.014);
    switch (e.k) {
      case 'kick': this.kick(b, t, e.v, ph); break;
      case 'snare': this.snare(b, t + (ph ? 0 : 0.008), e.v, ph); break;
      case 'rim': this.rim(b, t + 0.006, e.v); break;
      case 'clap': this.clap(b, t, e.v); break;
      case 'shaker': this.shaker(b, t + j(), e.v); break;
      case 'hat': this.hat(b, Math.max(t, t + j()), e.v, !!e.open, ph, e.n ?? 1, (e.span ?? 1) * sx); break;
      case 'keys': this.keys(b, p.spec.keys, e.notes, t + Math.abs(j()), e.l * sx, e.v); break;
      case 'pad': this.pad(b, e.notes, t, e.l * sx, e.v, ph); break;
      case 'stab': this.stab(b, e.notes, t, e.v); break;
      case 'choir': this.choir(b, e.notes, t, e.l * sx, e.v); break;
      case 'bass': ph ? this.b808(b, e.n, t, e.l * sx, e.v, e.to) : this.bass(b, e.n, t, e.l * sx, e.v); break;
      case 'lead': this.lead(b, e.tim, e.n, t + (ph ? 0 : Math.abs(j())), e.l * sx, e.v); break;
      case 'fx': this.fx(b, e.type, t, e.l * sx); break;
      case 'filt': { const f = b.tone.frequency; if (e.l <= 0) f.setValueAtTime(e.f, t); else { f.setValueAtTime(p.tone, t); f.exponentialRampToValueAtTime(e.f, t + e.l * sx); } p.tone = e.f; break; }
    }
  }

  // ------------------------------------------------------------------------------------------ drums
  private pumpAt(b: Bus, t: number, depth: number) { const g = b.pump.gain; g.setTargetAtTime(depth, t, 0.006); g.setTargetAtTime(1, t + 0.05, Math.min(0.2, b.sx * 1.1)); }
  private kick(b: Bus, t: number, vel: number, ph: boolean) {
    const v = new V(this, b), g = v.gain();
    if (ph) { const dr = v.gain(0.55), cl = v.gain(0.5); g.connect(dr); dr.connect(b.drive); g.connect(cl); cl.connect(b.in); const o = v.osc('sine', 175, t, t + 0.5, g, 0, false); o.frequency.setValueAtTime(175, t); o.frequency.exponentialRampToValueAtTime(47, t + 0.07); hit(g.gain, t, 0.004, 0.6 * vel, 0.08);
      const c = v.gain(), hp = v.filt('highpass', 2800); hp.connect(c); c.connect(b.in); v.noise(t, t + 0.05, hp); hit(c.gain, t, 0.001, 0.05 * vel, 0.006); this.pumpAt(b, t, 0.88); }
    else { g.connect(b.in); const o = v.osc('sine', 118, t, t + 0.5, g, 0, false); o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(49, t + 0.09); hit(g.gain, t, 0.006, 0.55 * vel, 0.085); this.pumpAt(b, t, 1 - 0.15 * vel); }
    v.go();
  }
  private snare(b: Bus, t: number, vel: number, ph: boolean) {
    const v = new V(this, b), g = v.gain(), f = v.filt(ph ? 'highpass' : 'bandpass', ph ? 1400 : 1850, 0.8), g2 = v.gain(); f.connect(g); g.connect(b.in); g.connect(b.rev); g2.connect(b.in);
    v.noise(t, t + 0.4, f); hit(g.gain, t, 0.003, (ph ? 0.24 : 0.22) * vel, ph ? 0.045 : 0.065);
    v.osc('triangle', ph ? 225 : 188, t, t + 0.25, g2, 0, false); hit(g2.gain, t, 0.002, 0.11 * vel, 0.03); v.go();
  }
  private rim(b: Bus, t: number, vel: number) {
    const v = new V(this, b), g = v.gain(), g2 = v.gain(), f = v.filt('bandpass', 2900, 1.5); g.connect(b.in); g.connect(b.rev); f.connect(g2); g2.connect(b.in);
    v.osc('sine', 1650, t, t + 0.15, g, 0, false); v.osc('triangle', 470, t, t + 0.15, g, 0, false); hit(g.gain, t, 0.001, 0.13 * vel, 0.012); v.noise(t, t + 0.1, f); hit(g2.gain, t, 0.001, 0.12 * vel, 0.008); v.go();
  }
  private clap(b: Bus, t: number, vel: number) {
    const v = new V(this, b), g = v.gain(), f = v.filt('bandpass', 1250, 1.1), w = v.gain(0.5); f.connect(g); g.connect(b.in); g.connect(w); w.connect(b.rev); v.noise(t, t + 0.9, f);
    const p = g.gain, pk = 0.36 * vel; p.setValueAtTime(0, t); for (let k = 0; k < 3; k++) { p.setValueAtTime(pk * 0.7, t + k * 0.011); p.setTargetAtTime(0, t + k * 0.011 + 0.001, 0.004); } p.setValueAtTime(pk, t + 0.033); p.setTargetAtTime(0, t + 0.034, 0.085); v.go();
  }
  private shaker(b: Bus, t: number, vel: number) { const v = new V(this, b), g = v.gain(), f = v.filt('bandpass', 6200, 1.4); f.connect(g); g.connect(v.pan(-0.25, b.in)); v.noise(t, t + 0.3, f); hit(g.gain, t, 0.014, 0.16 * vel, 0.028); v.go(); }
  private hat(b: Bus, t: number, vel: number, open: boolean, ph: boolean, n: number, span: number) {
    const v = new V(this, b), g = v.gain(), f = v.filt('highpass', ph ? 7600 : 5200); f.connect(g); g.connect(v.pan(ph ? 0.15 : 0.22, b.in));
    const lvl = (ph ? 0.2 : 0.2) * vel, tau = open ? (ph ? 0.09 : 0.11) : ph ? 0.014 : 0.02, p = g.gain; p.setValueAtTime(0, t);
    for (let k = 0; k < n; k++) { const tk = t + (span / n) * k; p.setValueAtTime(lvl * (n > 1 ? 0.55 + 0.45 * (k + 1) / n : 1), tk); p.setTargetAtTime(0, tk + 0.001, n > 1 ? Math.min(tau, span / n / 3) : tau); }
    v.noise(t, t + span + tau * 7 + 0.02, f); v.go();
  }
  private fx(b: Bus, type: 'crash' | 'riser' | 'boom' | 'swell', t: number, dur: number) {
    const v = new V(this, b), g = v.gain();
    if (type === 'crash') { const f = v.filt('highpass', 5200); f.connect(g); g.connect(b.in); g.connect(b.rev); v.noise(t, t + 3.2, f); hit(g.gain, t, 0.02, 0.07, 0.4); }
    else if (type === 'boom') { g.connect(b.drive); const o = v.osc('sine', 92, t, t + 3, g, 0, false); o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(31, t + 0.6); hit(g.gain, t, 0.01, 0.2, 0.3); }
    else if (type === 'riser') { const f = v.filt('bandpass', 400, 2.2); f.connect(g); g.connect(b.in); g.connect(b.rev); f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(7000, t + dur); v.noise(t, t + dur + 0.3, f); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + dur); g.gain.setTargetAtTime(0, t + dur, 0.02); }
    else { const f = v.filt('highpass', 4200); f.connect(g); g.connect(b.in); v.noise(t, t + dur + 0.3, f); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.012, t + dur); g.gain.setTargetAtTime(0, t + dur, 0.03); }
    v.go();
  }

  // ------------------------------------------------------------------------------------------ harmony and bass
  private keys(b: Bus, kind: KeysTimbre, notes: number[], t: number, dur: number, vel: number) {
    const v = new V(this, b), sum = v.gain(1), w = v.gain(kind === 'glass' ? 0.45 : 0.22); sum.connect(b.pump); sum.connect(w); w.connect(b.rev); let end = t;
    notes.forEach((m, k) => {
      const f = mtof(m), tt = t + k * 0.012, g = v.gain(), lvl = 0.1 * vel * (k === notes.length - 1 ? 1.1 : 1), stop = tt + dur + 1.4;
      if (kind === 'rhodes') { // FM electric piano: bell-like attack that mellows, plus a detuned twin for warmth
        g.connect(sum); const c = v.osc('sine', f, tt, stop, g), mg = v.gain(), g2 = v.gain(0.5); v.osc('sine', f, tt, stop, mg, 0, false); mg.connect(c.frequency); mg.gain.setValueAtTime(f * 1.3, tt); mg.gain.setTargetAtTime(f * 0.22, tt, 0.16);
        g2.connect(g); v.osc('sine', f, tt, stop, g2, 9); end = Math.max(end, held(g.gain, tt, 0.006, lvl, 0.5, 0.4, tt + dur, 0.13));
      } else if (kind === 'wurli') { // reedier, shorter
        const lp = v.filt('lowpass', 2100, 0.6); lp.connect(g); g.connect(sum); const c = v.osc('triangle', f, tt, stop, lp), mg = v.gain(); v.osc('sine', f, tt, stop, mg, 0, false); mg.connect(c.frequency); mg.gain.setValueAtTime(f * 0.9, tt); mg.gain.setTargetAtTime(f * 0.1, tt, 0.09);
        v.osc('sine', f, tt, stop, g, -8); end = Math.max(end, held(g.gain, tt, 0.005, lvl * 0.95, 0.3, 0.3, tt + dur, 0.1));
      } else { // glass: soft attack, slow shimmer
        g.connect(sum); v.osc('sine', f, tt, stop, g, -6); v.osc('sine', f, tt, stop, g, 7); const g2 = v.gain(0.16); g2.connect(g); v.osc('sine', f * 2, tt, stop, g2, 4);
        end = Math.max(end, held(g.gain, tt, 0.035, lvl * 0.75, 0.8, 0.35, tt + dur, 0.2));
      }
    });
    for (const s of v.srcs) { s[0].stop(end); s[1] = end; } v.go();
  }
  private pad(b: Bus, notes: number[], t: number, dur: number, vel: number, ph: boolean) {
    const v = new V(this, b), f = v.filt('lowpass', ph ? 620 : 900, 0.5), g = v.gain(); f.connect(g); g.connect(b.pump); g.connect(b.rev); const lvl = (ph ? 0.05 : 0.032) * vel, a = Math.min(0.9, dur * 0.3);
    for (const m of notes) for (const det of [-8, 8]) v.osc('sawtooth', mtof(m), t, t + dur + 0.6, f, det);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lvl, t + a); g.gain.setTargetAtTime(0, t + dur * 0.85, 0.12); v.go();
  }
  private stab(b: Bus, notes: number[], t: number, vel: number) {
    const v = new V(this, b), f = v.filt('bandpass', 1050, 0.9), g = v.gain(), w = v.gain(0.6); f.connect(g); g.connect(v.pan(-0.2, b.pump)); g.connect(w); w.connect(b.rev); w.connect(b.dly);
    for (const m of notes) for (const det of [-10, 10]) v.osc('sawtooth', mtof(m), t, t + 0.9, f, det); hit(g.gain, t, 0.004, 0.075 * vel, 0.085); v.go();
  }
  private choir(b: Bus, notes: number[], t: number, dur: number, vel: number) {
    const v = new V(this, b), g = v.gain(), pre = v.gain(1); for (const [fq, q, a] of [[650, 4, 1], [1100, 5, 0.7], [2600, 6, 0.25]]) { const f = v.filt('bandpass', fq, q), fg = v.gain(a); pre.connect(f); f.connect(fg); fg.connect(g); }
    g.connect(b.pump); g.connect(b.rev); for (const m of notes) for (const det of [-13, 0, 13]) v.osc('sawtooth', mtof(m), t, t + dur + 1.2, pre, det);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.085 * vel, t + 0.22); g.gain.setTargetAtTime(0, t + dur * 0.8, 0.16); v.go();
  }
  private bass(b: Bus, n: number, t: number, dur: number, vel: number) {
    const v = new V(this, b), g = v.gain(), lp = v.filt('lowpass', 420, 0.7), f = mtof(n); lp.connect(g); g.connect(b.pump);
    const end = held(g.gain, t, 0.012, 0.19 * vel, 0.22, 0.65, t + dur * 0.92, 0.045); v.osc('triangle', f, t, end, lp); const sg = v.gain(0.7); sg.connect(g); v.osc('sine', f, t, end, sg); v.go();
  }
  private b808(b: Bus, n: number, t: number, dur: number, vel: number, to?: number) {
    const v = new V(this, b), g = v.gain(), f = mtof(n); g.connect(b.drive);
    const end = held(g.gain, t, 0.004, 0.42 * vel, 0.25, 0.8, t + dur * 0.96, 0.03), o = v.osc('sine', f, t, end, g, 0, false);
    o.frequency.setValueAtTime(f * 1.8, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
    if (to != null) { o.frequency.setValueAtTime(f, t + dur * 0.5); o.frequency.exponentialRampToValueAtTime(mtof(to), t + dur * 0.95); }
    v.go();
  }

  // ------------------------------------------------------------------------------------------ melody instruments
  private lead(b: Bus, tim: Timbre, n: number, t: number, dur: number, vel: number) {
    const v = new V(this, b), g = v.gain(), dry = v.pan(tim === 'cowbell' ? 0.12 : (n % 5 - 2) * 0.08, b.in), rv = v.gain(0.3), dl = v.gain(0.2); g.connect(dry); g.connect(rv); rv.connect(b.rev); g.connect(dl); dl.connect(b.dly);
    const st = STRUCK[tim];
    if (st) { // additive struck tones: every partial has its own decay
      const f = mtof(n + st.oct); rv.gain.value = st.rev; dl.gain.value = st.dly; g.gain.value = 1; let end = t;
      for (const [ratio, amp, tau] of st.parts) { if (f * ratio > 15000) continue; const pg = v.gain(); pg.connect(g); const e = hit(pg.gain, t, st.a, st.lvl * vel * amp, tau * (ratio === 1 ? Math.max(0.6, Math.min(1.5, dur / 0.4)) : 1)); v.osc('sine', f * ratio, t, e, pg, 0, ratio === 1); end = Math.max(end, e); }
      if (st.trem) { const lg = v.gain(0.22); lg.connect(g.gain); v.osc('sine', st.trem, t, end, lg, 0, false); }
      v.go(); return;
    }
    const f = mtof(n);
    switch (tim) {
      case 'cowbell': { // two squares a fifth-ish apart through a band-pass: the 808 cowbell, played as a tune
        const fc = mtof(n + 12), bp = v.filt('bandpass', Math.max(700, Math.min(3600, fc * 2.3)), 1.6); bp.connect(g); rv.gain.value = 0.22; dl.gain.value = 0.16;
        v.osc('square', fc, t, t + 0.8, bp, 0, false); v.osc('square', fc * 1.48, t, t + 0.8, bp, 0, false);
        const p = g.gain, pk = 0.42 * vel; p.setValueAtTime(0, t); p.linearRampToValueAtTime(pk, t + 0.002); p.setTargetAtTime(pk * 0.6, t + 0.002, 0.014); p.setTargetAtTime(0, t + 0.05, 0.12); break;
      }
      case 'bellp': { // dark FM bell for phonk counter-lines
        const mg = v.gain(), end = hit(g.gain, t, 0.003, 0.15 * vel, Math.max(0.25, Math.min(0.7, dur * 0.5))), c = v.osc('sine', f, t, end, g, 0, false); v.osc('sine', f * 3.5, t, end, mg, 0, false); mg.connect(c.frequency); mg.gain.setValueAtTime(f * 2.2, t); mg.gain.setTargetAtTime(f * 0.2, t, 0.12); rv.gain.value = 0.5; break;
      }
      case 'pluck': { const lp = v.filt('lowpass', 3000, 1); lp.connect(g); lp.frequency.setValueAtTime(3200, t); lp.frequency.setTargetAtTime(650, t, 0.11); const end = hit(g.gain, t, 0.005, 0.27 * vel, 0.24 + Math.min(0.2, dur * 0.3)); v.osc('triangle', f, t, end, lp); const sg = v.gain(0.3); sg.connect(lp); v.osc('sawtooth', f, t, end, sg, 5); break; }
      case 'guitar': { const lp = v.filt('lowpass', 2000, 1.2); lp.connect(g); lp.frequency.setValueAtTime(2400, t); lp.frequency.setTargetAtTime(420, t, 0.045); const end = hit(g.gain, t, 0.003, 0.3 * vel, 0.1 + Math.min(0.12, dur * 0.2)); v.osc('sawtooth', f, t, end, lp); v.osc('triangle', f, t, end, lp, -6); dl.gain.value = 0.28; break; }
      case 'oud': { const lp = v.filt('lowpass', 3800, 3); lp.connect(g); lp.frequency.setValueAtTime(4200, t); lp.frequency.setTargetAtTime(850, t, 0.07); const end = hit(g.gain, t, 0.003, 0.26 * vel, 0.26); const o = v.osc('sawtooth', f, t, end, lp); o.detune.setValueAtTime(-35, t); o.detune.setTargetAtTime(0, t, 0.03); const sg = v.gain(0.5); sg.connect(lp); v.osc('square', f, t, end, sg, 4); break; }
      case 'drip': { const end = hit(g.gain, t, 0.003, 0.32 * vel, 0.17), o = v.osc('sine', f, t, end, g); o.frequency.setValueAtTime(f * 1.7, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.035); rv.gain.value = 0.5; dl.gain.value = 0.55; break; }
      case 'flute': { // breathy and sustained, with vibrato that arrives late
        const end = held(g.gain, t, 0.06, 0.2 * vel, 0.2, 0.8, t + Math.max(0.12, dur * 0.95), 0.07), o = v.osc('sine', f, t, end, g), tg = v.gain(0.14); tg.connect(g); v.osc('triangle', f * 2, t, end, tg);
        const lg = v.gain(0); lg.connect(o.detune); lg.gain.setValueAtTime(0, t + 0.12); lg.gain.linearRampToValueAtTime(9, t + 0.3); v.osc('sine', 5.1, t, end, lg, 0, false);
        const bp = v.filt('bandpass', Math.min(6000, f * 2.5), 1.2), ng = v.gain(0.012); bp.connect(ng); ng.connect(g); v.noise(t, end, bp); rv.gain.value = 0.5; break;
      }
      default: { // whistle
        const end = held(g.gain, t, 0.035, 0.17 * vel, 0.2, 0.85, t + Math.max(0.1, dur * 0.9), 0.06), o = v.osc('sine', f, t, end, g); o.detune.setValueAtTime(-45, t); o.detune.setTargetAtTime(0, t, 0.025);
        const lg = v.gain(0); lg.connect(o.detune); lg.gain.setValueAtTime(0, t + 0.1); lg.gain.linearRampToValueAtTime(11, t + 0.28); v.osc('sine', 5.6, t, end, lg, 0, false); rv.gain.value = 0.45;
      }
    }
    v.go();
  }

  // ------------------------------------------------------------------------------------------ sound effects
  /** An organism's call (2.3). `kg` sets the pitch (big is low), `kind` the voice and `seed` the shape; `drop` lowers and slows it for a faint. Soft and short on purpose. */
  cry(seed: number, kg: number, kind: CryKind, drop = false) {
    if (!this.ctx) return; const b = this.sfxBus, t = this.ctx.currentTime + 0.012, vol = 0.2 * (drop ? 0.8 : 1);
    const r = (n: number) => { const x = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
    const base = cryPitch(kg) * (0.9 + r(1) * 0.2) * (drop ? 0.8 : 1), long = kind === 'roar' || kind === 'song' || kind === 'rustle';
    const syl = 1 + Math.floor(r(2) * (long ? 2 : 3)), len = (long ? 0.3 : 0.11) * (0.8 + r(3) * 0.5) * (drop ? 1.3 : 1);
    for (let i = 0; i < syl; i++) {
      const at = t + i * (len + 0.05), up = !drop && r(4 + i) > 0.5, f0 = base * (up ? 0.85 : 1.15), f1 = base * (up ? 1.2 : 0.7), end = at + len + 0.35;
      const v = new V(this, b), g = v.gain(); g.connect(b.in); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.02); g.gain.setTargetAtTime(0, at + len * 0.6, len * 0.2);
      const sweep = (o: OscillatorNode, m = 1) => { o.frequency.setValueAtTime(f0 * m, at); o.frequency.exponentialRampToValueAtTime(f1 * m, at + len); };
      if (kind === 'roar') { const lp = v.filt('lowpass', Math.min(2400, base * 3.2), 0.9), am = v.gain(0.5), lfo = v.gain(0.17); lp.connect(am); am.connect(g); lfo.connect(am.gain); v.osc('sine', 24 + r(9) * 14, at, end, lfo, 0, false); sweep(v.osc('sawtooth', f0, at, end, lp, 0, false)); sweep(v.osc('sawtooth', f0, at, end, lp, 9, false), 0.5); const bp = v.filt('bandpass', Math.min(3000, base * 5), 1), ng = v.gain(0.1); bp.connect(ng); ng.connect(g); v.noise(at, end, bp); }
      else if (kind === 'chirp') { sweep(v.osc('sine', f0, at, end, g, 0, false)); const h = v.gain(0.16); h.connect(g); sweep(v.osc('triangle', f0, at, end, h, 0, false), 2); }
      else if (kind === 'song') { const o = v.osc('sine', f0, at, end, g, 0, false); sweep(o); const lg = v.gain(7); lg.connect(o.detune); v.osc('sine', 5.5, at, end, lg, 0, false); const w = v.gain(0.35); g.connect(w); w.connect(b.dly); }
      else if (kind === 'buzz') { const bp = v.filt('bandpass', base * 2, 2.5), am = v.gain(0.5), lfo = v.gain(0.5); bp.connect(am); am.connect(g); lfo.connect(am.gain); v.osc('sine', 55 + r(9) * 40, at, end, lfo, 0, false); sweep(v.osc('square', f0, at, end, bp, 0, false)); }
      else { const bp = v.filt('bandpass', 700 + r(9) * 900, 1.4), ng = v.gain(0.55); bp.connect(ng); ng.connect(g); bp.frequency.setValueAtTime(bp.frequency.value, at); bp.frequency.exponentialRampToValueAtTime(bp.frequency.value * (up ? 1.8 : 0.55), at + len); v.noise(at, end, bp); const lo = v.gain(0.5); lo.connect(g); sweep(v.osc('sine', f0, at, end, lo, 0, false), 0.5); }
      v.go();
    }
  }
  /** Names used by the game: select confirm back bump hit super weak faint throw wobble caught levelup heal door encounter status statup statdown rustle splash save seal gate ferry. */
  sfx(name: string) {
    if (!this.ctx) return; const b = this.sfxBus, t = this.ctx.currentTime + 0.012;
    const k = SFX_TRIM[name] ?? 1;
    const tone = (type: OscillatorType, f0: number, f1: number, at: number, dur: number, vol: number, a = 0.004) => { vol *= k; a = Math.max(a, 0.006); const v = new V(this, b), g = v.gain(); g.connect(b.in); const o = v.osc(type, f0, at, at + dur + 0.25, g, 0, false); if (f1 !== f0) { o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + dur); } g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + a); g.gain.setTargetAtTime(0, at + Math.max(a, dur * 0.45), dur * 0.22); v.go(); };
    const nz = (type: BiquadFilterType, f0: number, f1: number, q: number, at: number, dur: number, vol: number, a = 0.003) => { vol *= k * 0.7; a = Math.max(a, 0.008); const v = new V(this, b), g = v.gain(), f = v.filt(type, f0, q); f.connect(g); g.connect(b.in); if (f1 !== f0) { f.frequency.setValueAtTime(f0, at); f.frequency.exponentialRampToValueAtTime(f1, at + dur); } v.noise(at, at + dur + 0.25, f); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + a); g.gain.setTargetAtTime(0, at + Math.max(a, dur * 0.4), dur * 0.22); v.go(); };
    const chime = (m: number, at: number, vol: number, tau = 0.14, echo = 0.3) => { vol *= k; const v = new V(this, b), g = v.gain(1), w = v.gain(echo); g.connect(b.in); g.connect(w); w.connect(b.dly); const f = mtof(m); let end = at; for (const [r, a, k] of [[1, 1, 1], [2, 0.28, 0.6], [3.01, 0.12, 0.35]]) { const pg = v.gain(); pg.connect(g); const e = hit(pg.gain, at, 0.004, vol * a, tau * k); v.osc('sine', f * r, at, e, pg, 0, false); end = Math.max(end, e); } v.go(); };
    const run = (ms: number[], step: number, vol: number, tau?: number, at = t) => ms.forEach((m, i) => chime(m, at + i * step, vol, tau));
    switch (name) {
      case 'cast': nz('bandpass', 900, 2600, 1.6, t, 0.22, 0.1, 0.08); chime(79, t + 0.05, 0.08, 0.1); break;
      case 'shimmer': run([84, 88, 91], 0.06, 0.07, 0.16); break;
      case 'select': tone('sine', 1250, 1120, t, 0.04, 0.26); break;
      case 'confirm': chime(76, t, 0.17, 0.07); chime(81, t + 0.065, 0.19, 0.13); break;
      case 'back': chime(76, t, 0.15, 0.07); chime(69, t + 0.065, 0.16, 0.11); break;
      case 'bump': tone('sine', 150, 72, t, 0.11, 0.38); nz('lowpass', 420, 200, 0.7, t, 0.05, 0.14); break;
      case 'hit': nz('bandpass', 1500, 520, 0.8, t, 0.09, 0.4); tone('sine', 190, 56, t, 0.13, 0.5, 0.002); break;
      case 'super': nz('bandpass', 2200, 600, 0.7, t, 0.12, 0.48); tone('sine', 230, 50, t, 0.17, 0.55, 0.002); tone('triangle', 660, 1320, t + 0.03, 0.11, 0.14); this.duck(220, 0.7); break;
      case 'weak': nz('lowpass', 750, 300, 0.7, t, 0.07, 0.42); tone('sine', 230, 190, t, 0.06, 0.28); break;
      case 'faint': tone('triangle', 620, 105, t, 0.5, 0.24, 0.01); tone('sine', 310, 52, t + 0.04, 0.55, 0.26, 0.02); this.duck(600, 0.6); break;
      case 'throw': nz('bandpass', 500, 3400, 2.4, t, 0.22, 0.34, 0.05); tone('sine', 420, 1150, t, 0.2, 0.15, 0.03); break;
      case 'wobble': tone('sine', 305, 250, t, 0.05, 0.34, 0.002); tone('sine', 262, 214, t + 0.1, 0.05, 0.28, 0.002); nz('bandpass', 2400, 2400, 2, t, 0.02, 0.08); break;
      case 'caught': nz('bandpass', 3000, 1200, 1.5, t, 0.03, 0.2); run([72, 76, 79, 84], 0.07, 0.17, 0.12, t + 0.05); chime(88, t + 0.4, 0.15, 0.3, 0.5); chime(91, t + 0.47, 0.12, 0.35, 0.5); this.duck(1000, 0.4); break;
      case 'levelup': run([67, 72, 76, 79], 0.075, 0.17, 0.1); chime(84, t + 0.32, 0.17, 0.32, 0.5); chime(88, t + 0.32, 0.11, 0.32, 0.5); this.duck(900, 0.45); break;
      case 'heal': run([72, 76, 79, 83, 86], 0.11, 0.13, 0.3); chime(84, t + 0.62, 0.11, 0.42, 0.5); chime(91, t + 0.62, 0.08, 0.42, 0.5); this.duck(1300, 0.35); break;
      case 'door': nz('lowpass', 950, 260, 0.8, t, 0.13, 0.28, 0.02); tone('sine', 172, 88, t + 0.09, 0.1, 0.34, 0.003); break;
      case 'encounter': tone('triangle', 660, 990, t, 0.085, 0.2); tone('triangle', 660, 990, t + 0.11, 0.085, 0.2); tone('triangle', 990, 1480, t + 0.22, 0.17, 0.22); nz('bandpass', 700, 4200, 2, t + 0.1, 0.3, 0.12, 0.2); this.duck(550, 0.55); break;
      case 'status': [392, 370, 392, 370].forEach((f, i) => tone('triangle', f, f, t + i * 0.065, 0.055, 0.19)); break;
      case 'statup': tone('triangle', 440, 880, t, 0.2, 0.17, 0.01); chime(81, t + 0.2, 0.14, 0.12); break;
      case 'statdown': tone('triangle', 660, 330, t, 0.24, 0.18, 0.01); break;
      case 'rustle': nz('bandpass', 3400, 6200, 1, t, 0.07, 0.09, 0.015); nz('bandpass', 4600, 2900, 1, t + 0.085, 0.08, 0.06, 0.015); break;
      case 'splash': nz('bandpass', 2600, 620, 0.9, t, 0.16, 0.32, 0.005); tone('sine', 480, 1020, t + 0.04, 0.07, 0.18); break;
      case 'save': run([79, 84, 88], 0.09, 0.16, 0.24); this.duck(500, 0.6); break;
      case 'seal': run([74, 81, 86], 0.08, 0.17, 0.14); for (const m of [86, 90, 93]) chime(m, t + 0.28, 0.12, 0.55, 0.6); nz('highpass', 7000, 9000, 0.7, t + 0.28, 0.5, 0.03, 0.02); this.duck(1500, 0.35); break;
      case 'gate': { // stone grinding on stone, then the thud as it stops
        const v = new V(this, b), g = v.gain(), am = v.gain(1), f = v.filt('lowpass', 230, 1.2), lg = v.gain(0.45); f.connect(am); am.connect(g); g.connect(b.in); lg.connect(am.gain); v.osc('sawtooth', 17, t, t + 1.5, lg, 0, false);
        f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(150, t + 1); v.noise(t, t + 1.5, f); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5 * k, t + 0.12); g.gain.setValueAtTime(0.5 * k, t + 0.9); g.gain.setTargetAtTime(0, t + 0.95, 0.05); v.go();
        [0.15, 0.42, 0.61, 0.8].forEach((d, i) => nz('bandpass', 1500 + i * 260, 900, 2, t + d, 0.03, 0.07)); tone('sine', 78, 44, t + 1, 0.3, 0.45, 0.004); nz('lowpass', 500, 180, 0.7, t + 1, 0.12, 0.25); this.duck(1300, 0.5); break;
      }
      case 'ferry': { // boat horn: two low reeds a fifth apart, swelling in and fading
        const v = new V(this, b), g = v.gain(), lp = v.filt('lowpass', 520, 1.4); lp.connect(g); g.connect(b.in); for (const [f, d] of [[87.3, -5], [87.3, 6], [130.8, 3]]) v.osc('sawtooth', f, t, t + 1.9, lp, d, false);
        lp.frequency.setValueAtTime(320, t); lp.frequency.linearRampToValueAtTime(620, t + 0.25); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2 * k, t + 0.14); g.gain.setValueAtTime(0.2 * k, t + 1.05); g.gain.setTargetAtTime(0, t + 1.05, 0.11); v.go(); this.duck(1500, 0.45); break;
      }
    }
  }
}

/** Render a song (or a sound effect over silence) to a buffer without playing it. Used by the loudness checks. */
export async function renderOffline(id: string, seconds: number, o: { sfx?: string; cry?: [number, number, CryKind, boolean?]; salt?: number; music?: number; sfxVol?: number; solo?: string[]; raw?: boolean } = {}): Promise<AudioBuffer> {
  const sr = 44100, ctx = new OfflineAudioContext(2, Math.floor(sr * seconds), sr), e = new Engine(); e.salt = o.salt ?? 1; e.solo = o.solo ?? null; e.raw = !!o.raw; e.attach(ctx); e.setVolume(o.music ?? 1, o.sfxVol ?? 1); e.look = seconds + 1;
  if (id) e.play(id); if (o.sfx) e.sfx(o.sfx); if (o.cry) e.cry(...o.cry);
  return ctx.startRendering();
}
