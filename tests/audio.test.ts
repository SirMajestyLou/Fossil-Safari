// Music engine checks that need no ears: the scheduler runs against a mock AudioContext for 20 simulated minutes per song.
import { describe, it, expect } from 'vitest';
import fs from 'fs'; import path from 'path';
import { Engine, type TraceStep } from '../src/audio/engine';
import { SONGS, songFor } from '../src/audio/songs';
import { compose, signature, parseBars, pitch } from '../src/audio/compose';

// ---------------------------------------------------------------- a strict mock of the WebAudio API (only what the engine uses)
class Param {
  constructor(public value: number, private ctx: Ctx) {}
  private chk(v: number, t: number) { if (!Number.isFinite(v) || !Number.isFinite(t)) throw new Error(`non-finite automation value ${v} at ${t}`); if (t < 0) throw new RangeError('negative time'); this.ctx.autos++; return this; }
  setValueAtTime(v: number, t: number) { return this.chk(v, t); }
  linearRampToValueAtTime(v: number, t: number) { return this.chk(v, t); }
  exponentialRampToValueAtTime(v: number, t: number) { if (v === 0) throw new RangeError('exponential ramp to 0'); return this.chk(v, t); }
  setTargetAtTime(v: number, t: number, tau: number) { if (!(tau >= 0)) throw new RangeError('bad time constant'); return this.chk(v, t); }
  cancelScheduledValues(t: number) { return this.chk(0, t); }
}
class Node {
  outs: unknown[] = []; type = ''; curve: unknown = null; buffer: unknown = null; loop = false; onended: (() => void) | null = null;
  frequency: Param; detune: Param; gain: Param; Q: Param; pan: Param; delayTime: Param; threshold: Param; knee: Param; ratio: Param; attack: Param; release: Param;
  startT = -1; stopT = Infinity; ended = false;
  constructor(public ctx: Ctx, public kind: string) { const p = (v: number) => new Param(v, ctx); this.frequency = p(440); this.detune = p(0); this.gain = p(1); this.Q = p(1); this.pan = p(0); this.delayTime = p(0); this.threshold = p(-24); this.knee = p(30); this.ratio = p(12); this.attack = p(0.003); this.release = p(0.25); ctx.made++; }
  connect(dest: unknown) { if (!dest) throw new Error('connect to nothing'); this.outs.push(dest); this.ctx.conns++; return dest; }
  disconnect(dest?: unknown) { if (dest === undefined) { this.ctx.conns -= this.outs.length; this.outs = []; return; } const i = this.outs.indexOf(dest); if (i < 0) throw new Error('InvalidAccessError: not connected'); this.outs.splice(i, 1); this.ctx.conns--; }
  start(t = 0) { if (this.startT >= 0) throw new Error('InvalidStateError: started twice'); if (!Number.isFinite(t) || t < 0) throw new RangeError('bad start'); this.startT = t; if (t < this.ctx.currentTime - 1e-6) this.ctx.late++; this.ctx.srcs.add(this); this.ctx.starts.push(t); }
  stop(t = 0) { if (this.startT < 0) throw new Error('InvalidStateError: stop before start'); if (!Number.isFinite(t) || t < 0) throw new RangeError('bad stop'); this.stopT = t; }
}
class Ctx {
  currentTime = 0; sampleRate = 8000; made = 0; conns = 0; late = 0; autos = 0; srcs = new Set<Node>(); starts: number[] = []; destination = new Node(this, 'dest'); state = 'running';
  private mk(k: string) { return new Node(this, k); }
  createGain() { return this.mk('gain'); } createOscillator() { return this.mk('osc'); } createBufferSource() { return this.mk('buf'); } createBiquadFilter() { return this.mk('biquad'); }
  createDynamicsCompressor() { return this.mk('comp'); } createWaveShaper() { return this.mk('shaper'); } createConvolver() { return this.mk('conv'); } createDelay() { return this.mk('delay'); } createStereoPanner() { return this.mk('pan'); }
  createBuffer(ch: number, len: number) { const d = Array.from({ length: ch }, () => new Float32Array(len)); return { getChannelData: (c: number) => d[c], length: len }; }
  /** Move the clock: sources whose stop time has passed end (and fire onended), like the real thing. */
  advance(t: number) { this.currentTime = t; for (const s of this.srcs) if (s.stopT <= t) { s.ended = true; this.srcs.delete(s); s.onended?.(); } }
  /** Sources that will never stop on their own. */
  endless() { let n = 0; for (const s of this.srcs) if (s.stopT === Infinity) n++; return n; }
}
const boot = (salt = 7) => { const ctx = new Ctx(), e = new Engine(); e.salt = salt; e.attach(ctx as unknown as BaseAudioContext); return { ctx, e, base: { endless: ctx.endless(), conns: ctx.conns, srcs: ctx.srcs.size } }; };
const run = (ctx: Ctx, e: Engine, from: number, to: number, each?: (t: number) => void) => { for (let t = from; t < to; t += 0.025) { ctx.advance(t); e.tick(); each?.(t); } ctx.advance(to); };

const LOOPS = Object.keys(SONGS).filter(id => !SONGS[id].once), STINGS = Object.keys(SONGS).filter(id => SONGS[id].once);
const ISLES = ['town', 'cambria', 'devonia', 'coalmire', 'redbed', 'dunewater', 'lancebank', 'oilshale', 'mammoth'];

describe('song specs', () => {
  it('has every song the game asks for', () => {
    for (const id of ['title', 'station', 'camp', 'town', 'route', 'coast', ...ISLES, 'battle', 'trainer', 'trial', 'final', 'victory', 'defeat', 'seal']) expect(SONGS[id], id).toBeTruthy();
    expect(songFor('marrow')).toBe(SONGS.town); expect(songFor('nope')).toBeNull();
  });
  it('is well formed: 16-step patterns, valid notation, tempo in the right range for its style', () => {
    for (const [id, s] of Object.entries(SONGS)) {
      for (const b of [...s.hook, ...s.answer]) expect(b, `${id} melody "${b}"`).toMatch(/^[xyz1-7a-g.\-]{16}$/);
      for (const p of [...s.kicks, ...s.snares, ...s.hats]) expect(p, `${id} drums "${p}"`).toMatch(/^[xor.]{16}$/);
      for (const p of s.bass) expect(p, `${id} bass "${p}"`).toMatch(/^[xholuaXHOLU._]{16}$/);
      expect(s.hook.length).toBeGreaterThanOrEqual(2); expect(parseBars(s.hook).length).toBeGreaterThan(3);
      if (s.style === 'lofi') { expect(s.bpm, id).toBeGreaterThanOrEqual(70); expect(s.bpm, id).toBeLessThanOrEqual(['battle', 'trainer', 'trial', 'final'].includes(id) ? 110 : 90); expect(s.answer).toHaveLength(2); }
      if (s.style === 'phonk') { expect(s.bpm, id).toBeGreaterThanOrEqual(105); expect(s.bpm, id).toBeLessThanOrEqual(130); expect(s.lead).toBe('cowbell'); expect(s.scale[2] - s.scale[0], `${id} is minor`).toBe(3); }
      for (const c of s.comp) for (const [st, l] of c) { expect(st).toBeLessThan(16); expect(l).toBeGreaterThan(0); }
    }
  });
  it('gives each of the nine islands its own key, tempo and lead instrument', () => {
    const uniq = (f: (id: string) => unknown) => new Set(ISLES.map(f)).size;
    expect(uniq(id => SONGS[id].bpm)).toBe(9); expect(uniq(id => SONGS[id].lead)).toBe(9); expect(uniq(id => SONGS[id].root + ':' + SONGS[id].scale.join())).toBe(9);
    for (const id of ISLES) expect(SONGS[id].style).toBe('lofi');
  });
});

describe('composer', () => {
  it('writes a different pass every time, for 40 passes, and from session to session', () => {
    for (const id of LOOPS) {
      const sigs = Array.from({ length: 40 }, (_, p) => signature(compose(SONGS[id], p, 7)));
      expect(new Set(sigs).size, id).toBe(40);
      expect(signature(compose(SONGS[id], 3, 7)), id).toBe(sigs[3]); // same seed, same music (deterministic)
      expect(signature(compose(SONGS[id], 3, 8)), id).not.toBe(sigs[3]); // another session
      expect(signature(compose(SONGS[id], 3, 7, true)), id + ' fresh').toBeTruthy();
    }
  });
  it('states the hook in every pass, so the tune stays recognisable', () => {
    for (const id of LOOPS) {
      const s = SONGS[id], hook = parseBars(s.hook), want = hook.filter(n => n.s < 16).map(n => [n.s, pitch(s, n.d)] as const);
      for (let p = 0; p < 25; p++) for (const fresh of [false, true]) {
        const bars = compose(s, p, 11, fresh);
        const found = bars.some(b => want.every(([st, m]) => b.steps[st].some(e => e.k === 'lead' && Math.abs(e.n - m) <= 1)));
        expect(found, `${id} pass ${p} fresh ${fresh}`).toBe(true);
      }
    }
  });
  it('has clear sections and no empty bars', () => {
    for (const id of LOOPS) {
      const first = compose(SONGS[id], 0, 7); const secs = [...new Set(first.map(b => b.sec))];
      expect(secs[0], id).toMatch(/^intro/); expect(secs.length, id).toBeGreaterThanOrEqual(5); expect(secs).toContain('break'); expect(secs.some(x => x.startsWith('drop')), id).toBe(true);
      for (let p = 0; p < 12; p++) { const bars = compose(SONGS[id], p, 7); expect(bars.length).toBeGreaterThanOrEqual(24); for (const b of bars) { expect(b.steps).toHaveLength(16); expect(b.steps.reduce((a, st) => a + st.length, 0), `${id} pass ${p} ${b.sec}`).toBeGreaterThan(0); } }
      expect(compose(SONGS[id], 4, 7, true)[0].sec, id).not.toBe('intro'); // coming back to a song does not replay the long intro
    }
  });
  it('keeps every note in a sane range and length', () => {
    for (const id of Object.keys(SONGS)) for (let p = 0; p < 12; p++) for (const b of compose(SONGS[id], p, 3)) for (const st of b.steps) for (const e of st) {
      if (e.k === 'lead') { expect(e.n, `${id} lead`).toBeGreaterThanOrEqual(45); expect(e.n, `${id} lead`).toBeLessThanOrEqual(96); expect(e.l).toBeGreaterThan(0); expect(e.l).toBeLessThanOrEqual(32); }
      if (e.k === 'bass') { expect(e.n, `${id} bass`).toBeGreaterThanOrEqual(23); expect(e.n, `${id} bass`).toBeLessThanOrEqual(58); }
      if (e.k === 'keys' || e.k === 'pad' || e.k === 'stab' || e.k === 'choir') { expect(e.notes.length).toBeGreaterThanOrEqual(2); for (const n of e.notes) { expect(n).toBeGreaterThanOrEqual(40); expect(n).toBeLessThanOrEqual(84); } }
      if ('v' in e) { expect(e.v).toBeGreaterThan(0); expect(e.v).toBeLessThanOrEqual(1.2); }
    }
  });
});

describe('scheduler: 20 simulated minutes per song', () => {
  for (const id of LOOPS) it(`${id} never stalls, never goes backwards, keeps changing, and does not leak`, () => {
    const { ctx, e, base } = boot(); const s = SONGS[id], bar = 16 * 60 / s.bpm / 4, steps: TraceStep[] = []; e.trace = x => steps.push(x);
    const live: number[] = [], conns: number[] = []; let next = 60;
    e.play(id);
    run(ctx, e, 0, 1200, t => { if (t >= next) { next += 60; live.push(ctx.srcs.size); conns.push(ctx.conns); } });
    // time only moves forward, one sixteenth at a time, and nothing was ever scheduled in the past
    for (let i = 1; i < steps.length; i++) { const d = steps[i].t - steps[i - 1].t; if (Math.abs(d - bar / 16) > 1e-6) throw new Error(`${id}: step gap ${d} at ${steps[i].t}`); }
    expect(ctx.late).toBe(0); expect(e.stats().resyncs).toBe(0);
    expect(steps[steps.length - 1].t).toBeGreaterThan(1199);
    // sound keeps coming: no stretch longer than one bar without a new note starting
    const st = ctx.starts.filter(t => t > 0).sort((a, b) => a - b); let gap = 0; for (let i = 1; i < st.length; i++) gap = Math.max(gap, st[i] - st[i - 1]);
    expect(gap, 'longest silence between note starts').toBeLessThan(bar);
    let quiet = 0, maxQuiet = 0; for (const x of steps) { quiet = x.events ? 0 : quiet + 1; maxQuiet = Math.max(maxQuiet, quiet); } expect(maxQuiet).toBeLessThan(16);
    // sections change and passes go by
    const passes = steps[steps.length - 1].pass; expect(passes).toBeGreaterThanOrEqual(8);
    const secs = new Set(steps.map(x => x.sec)); expect(secs.size).toBeGreaterThanOrEqual(6);
    let changes = 0; for (let i = 1; i < steps.length; i++) if (steps[i].sec !== steps[i - 1].sec) changes++; expect(changes).toBeGreaterThan(passes * 3);
    // every note has an end: nothing can hang
    expect(ctx.endless()).toBe(base.endless);
    // node count is bounded and not creeping up
    const maxLive = Math.max(...live), maxConns = Math.max(...conns);
    expect(maxLive).toBeLessThan(900); expect(maxConns).toBeLessThan(base.conns + 4000);
    expect(Math.max(...live.slice(-5))).toBeLessThanOrEqual(Math.max(...live.slice(0, 10)) * 1.25 + 40);
    expect(Math.max(...conns.slice(-5))).toBeLessThanOrEqual(Math.max(...conns.slice(0, 10)) * 1.25 + 200);
    expect(e.stats().nodes).toBeLessThan(6000);
    // and when it stops, everything is released
    e.stop(); run(ctx, e, 1200, 1215);
    expect(ctx.srcs.size).toBe(base.srcs); expect(ctx.conns).toBe(base.conns); expect(e.stats()).toMatchObject({ voices: 0, nodes: 0, buses: 0 });
  }, 120000);
});

describe('stings', () => {
  for (const id of STINGS) it(`${id} plays once, ends cleanly, and can be played again`, () => {
    const { ctx, e, base } = boot(); const steps: TraceStep[] = []; e.trace = x => steps.push(x); const s = SONGS[id], len = s.hook.length * 16 * 60 / s.bpm / 4;
    e.play(id); run(ctx, e, 0, 20);
    expect(steps.length).toBe(s.hook.length * 16); expect(e.stats().song?.done).toBe(true); expect(len).toBeLessThan(8);
    expect(ctx.srcs.size).toBe(base.srcs); // every note has ended: it does not hang
    expect(Math.max(...ctx.starts)).toBeLessThan(len + 0.2);
    e.play(id); run(ctx, e, 20, 21); expect(steps.length).toBeGreaterThan(s.hook.length * 16);
  });
  it('jingle() plays the sting and then returns to the song at the bar where it left off', () => {
    const { ctx, e } = boot(); const steps: TraceStep[] = []; e.trace = x => steps.push(x);
    e.play('town'); run(ctx, e, 0, 40); const left = steps[steps.length - 1]; const ms = e.jingle('seal'); expect(ms).toBeGreaterThan(2000); expect(ms).toBeLessThan(8000);
    run(ctx, e, 40, 40 + ms / 1000 - 0.3); expect(e.stats().song?.id).toBe('seal');
    run(ctx, e, 40 + ms / 1000 - 0.3, 60); expect(e.stats().song?.id).toBe('town'); expect(e.id).toBe('town');
    const back = steps.filter(x => x.t > 41 && x.id === 'town'); expect(back[0].pass).toBe(left.pass); expect([left.bar + 1, left.bar + 2]).toContain(back[0].bar); expect(back[0].sec).not.toBe('intro');
  });
  it('a battle song is soft lo-fi (no cowbell) and comes back after another song', () => {
    const { ctx, e } = boot(); const steps: TraceStep[] = []; e.trace = x => steps.push(x);
    e.play('battle'); run(ctx, e, 0, 20); expect(SONGS.battle.style).toBe('lofi'); for (const id of ['battle', 'trainer', 'trial', 'final']) expect([SONGS[id].lead, SONGS[id].lead2, SONGS[id].arp]).not.toContain('cowbell'); e.play('town'); run(ctx, e, 20, 30); e.play('battle'); run(ctx, e, 30, 50);
    const again = steps.filter(x => x.t > 30 && x.id === 'battle'); expect(again.length).toBeGreaterThan(0);
  });
});

describe('robustness', () => {
  it('survives rapid song switching (battle start and end) without piling up nodes', () => {
    const { ctx, e, base } = boot(); const ids = ['town', 'battle', 'victory', 'town', 'trainer', 'defeat', 'route', 'trial', 'seal', 'final', 'mammoth']; let k = 0, nextSwitch = 0, maxB = 0, maxS = 0;
    run(ctx, e, 0, 300, t => { if (t >= nextSwitch) { const id = ids[k++ % ids.length]; if (k % 7 === 0) e.stop(); else if (k % 5 === 0) e.jingle(id); else e.play(id); nextSwitch = t + [0.05, 0.3, 1.1, 0.02, 2.5, 0.6][k % 6]; } maxB = Math.max(maxB, e.stats().buses); maxS = Math.max(maxS, ctx.srcs.size); });
    expect(ctx.late).toBe(0); expect(maxB).toBeLessThanOrEqual(12); expect(maxS).toBeLessThan(1500);
    e.stop(); run(ctx, e, 300, 315); expect(ctx.srcs.size).toBe(base.srcs); expect(ctx.conns).toBe(base.conns); expect(e.stats().buses).toBe(0);
  });
  it('asking for the song that is already playing changes nothing', () => {
    const { ctx, e } = boot(); const steps: TraceStep[] = []; e.trace = x => steps.push(x);
    e.play('route'); run(ctx, e, 0, 30, () => e.play('route')); expect(e.stats().buses).toBe(1); expect(steps[steps.length - 1].bar).toBeGreaterThan(8);
  });
  it('picks up cleanly after the tab was hidden for minutes (clock paused, or timers starved)', () => {
    const { ctx, e } = boot(); const steps: TraceStep[] = []; e.trace = x => steps.push(x); e.play('cambria'); run(ctx, e, 0, 30);
    // 1) clock paused (context suspended): thousands of timer ticks must not schedule anything more
    const n = steps.length; for (let i = 0; i < 5000; i++) e.tick(); expect(steps.length).toBe(n);
    // 2) timers starved for five minutes while the clock ran: continue from now, not with a burst of late notes
    ctx.advance(330); e.tick(); expect(ctx.late).toBe(0); expect(e.stats().resyncs).toBe(1);
    const after = steps.slice(n); expect(after[0].t).toBeGreaterThanOrEqual(330); expect(after.length).toBeLessThan(40);
    run(ctx, e, 330, 400); expect(ctx.late).toBe(0); expect(steps[steps.length - 1].t).toBeGreaterThan(399);
    // 3) hidden with the long look-ahead: one tick per second is still gapless
    e.look = 1.6; const before = e.stats().resyncs; for (let t = 400; t < 460; t += 1) { ctx.advance(t); e.tick(); } expect(e.stats().resyncs).toBe(before); expect(ctx.late).toBe(0);
  });
  it('keeps running with the volume at zero and back', () => {
    const { ctx, e } = boot(); const steps: TraceStep[] = []; e.trace = x => steps.push(x); e.play('battle'); run(ctx, e, 0, 5); e.setVolume(0, 0); run(ctx, e, 5, 15); e.setVolume(0.6, 0.8); run(ctx, e, 15, 20);
    expect(steps[steps.length - 1].t).toBeGreaterThan(19); expect(ctx.late).toBe(0);
  });
  it('remembers a song requested before audio is unlocked', () => { const ctx = new Ctx(), e = new Engine(); e.play('title'); e.sfx('confirm'); e.duck(100); e.stop(); e.play('town'); e.attach(ctx as unknown as BaseAudioContext); expect(e.stats().song?.id).toBe('town'); });
  it('falls back to a real song for an unknown id instead of silence', () => { const { ctx, e } = boot(); const w = console.warn; console.warn = () => {}; e.play('no-such-song'); console.warn = w; run(ctx, e, 0, 3); expect(ctx.starts.length).toBeGreaterThan(10); });
});

describe('sound effects', () => {
  const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap(f => (f.isDirectory() ? walk(path.join(d, f.name)) : f.name.endsWith('.ts') ? [path.join(d, f.name)] : []));
  const used = new Set<string>(); for (const f of walk(path.join(__dirname, '../src'))) for (const m of fs.readFileSync(f, 'utf8').matchAll(/sfxPlay\(([^)]*)\)/g)) for (const q of m[1].matchAll(/'([a-z]+)'/g)) used.add(q[1]);
  const ALL = ['select', 'confirm', 'back', 'bump', 'hit', 'super', 'weak', 'faint', 'throw', 'wobble', 'caught', 'levelup', 'heal', 'door', 'encounter', 'status', 'statup', 'statdown', 'rustle', 'splash', 'save', 'seal', 'gate', 'ferry'];
  it('finds the names the game uses', () => { expect(used.size).toBeGreaterThan(15); });
  it('every name the game uses (and the new seal, gate, ferry) makes a short sound that ends', () => {
    for (const name of new Set([...used, ...ALL])) {
      const { ctx, e, base } = boot(); e.sfx(name); expect(ctx.srcs.size, name).toBeGreaterThan(base.srcs);
      const last = Math.max(...[...ctx.srcs].filter(s => s.stopT !== Infinity).map(s => s.stopT)); expect(last, `${name} length`).toBeLessThan(4.5);
      run(ctx, e, 0, 5); expect(ctx.srcs.size, name).toBe(base.srcs); expect(ctx.conns, name).toBe(base.conns); expect(ctx.late).toBe(0);
    }
  });
  it('ignores unknown names', () => { const { ctx, e, base } = boot(); e.sfx('nothing'); expect(ctx.srcs.size).toBe(base.srcs); });
});
