// Music and sound for Fossil Safari: the game-facing wrapper around the sound engine (engine.ts).
// Everything is synthesised live with WebAudio (no audio files). Exploring plays generative lo-fi hip-hop, battles play phonk.
//
// Songs (Audio.play(id)):  title, station, camp, town, route, coast, cambria, devonia, coalmire, redbed, dunewater, lancebank,
//   oilshale, mammoth (exploring);  battle (wild), trainer, trial (Trial Warden), final (last Strata Trial).
// Stings (Audio.play(id) to play once and stop, or Audio.jingle(id) to play once and then return to the previous song):
//   victory, defeat, seal.
// Sound effects (Audio.sfxPlay(name)): select confirm back bump hit super weak faint throw wobble caught levelup heal door
//   encounter status statup statdown rustle splash save seal gate ferry.
import { Engine, renderOffline } from './engine';
import { SONGS } from './songs';
import { G } from '../state';

class Tracker {
  readonly engine = new Engine(); ctx: AudioContext | null = null; private timer: number | null = null;
  /** Create (or wake) the audio context. Browsers only allow this after a click or key press, so every input path calls it. */
  unlock() {
    if (this.ctx) { if (this.ctx.state !== 'running' && !document.hidden) void this.ctx.resume(); return; }
    const AC = window.AudioContext || (window as any).webkitAudioContext; if (!AC) return;
    const ctx = this.ctx = new AC() as AudioContext;
    this.engine.setVolume(G.options.music, G.options.sfx); this.engine.attach(ctx);
    this.timer = window.setInterval(() => this.engine.tick(), 25);
    window.addEventListener('fs-options', () => this.applyVolume());
    // Hidden tab: browsers slow timers to about one per second. Schedule further ahead, then pause the clock so the song
    // simply waits; on return it carries on from where it was.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.engine.look = 2; this.engine.tick(); void ctx.suspend(); }
      else { this.engine.look = 0.5; void ctx.resume().then(() => { this.engine.resync(); this.engine.tick(); }); }
    });
    const wake = () => { if (ctx.state !== 'running' && !document.hidden) void ctx.resume(); };
    window.addEventListener('pointerdown', wake); window.addEventListener('keydown', wake);
  }
  applyVolume() { this.engine.setVolume(G.options.music, G.options.sfx); }
  /** Briefly lower the music (ms). Important sound effects already do this themselves. */
  duck(ms: number, depth = 0.3) { this.engine.duck(ms, depth); }
  /** Switch to a song (cross-fades). Asking for the song already playing does nothing. */
  play(id: string) { this.engine.play(id); }
  /** Play a sting once, then return to the song that was playing. Returns the sting's length in ms. */
  jingle(id: string): number { return this.engine.jingle(id); }
  stop() { this.engine.stop(); }
  sfxPlay(name: string) { this.engine.sfx(name); }
  /** An organism's call; `drop` for the low version played when it faints. */
  cry(c: { seed: number; kg: number; kind: 'roar' | 'chirp' | 'song' | 'buzz' | 'rustle' }, drop = false) { this.engine.cry(c.seed, c.kg, c.kind, drop); }
  get songId() { return this.engine.id; }
  stats() { return this.engine.stats(); }
}
export const Audio = new Tracker();
// test and debugging hook (used by the audio checks in the browser harness)
if (typeof window !== 'undefined') (window as any).__fossilAudio = { Audio, renderOffline, SONGS };
