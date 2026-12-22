import Phaser from 'phaser';
import { C } from '../core/content';
import { CHAR_KEYS, loadCreatureArt, smoothCreatureArt } from '../world/sprites';
import { applyCamera } from '../ui/ui';

import { ISLANDS } from '../world/islands';
import { ALL_MAPS } from '../world/story';
export const MAPS = ALL_MAPS;
/** People sheets: the shared list plus the roles added with the 4x art. 64px frames, shown at 1/4 scale. */
export const PEOPLE = [...new Set([...CHAR_KEYS, 'warden', 'captain', 'elder', 'shipwright'])];
/** Six looks of every battle place (0.10.0), so fights do not repeat. */
export const BG_VARIANTS = ['', '-dusk', '-night', '-canyon', '-storm', '-dawn'];
export const BATTLE_BGS = ['battle-ferns', 'battle-marsh', 'battle-coast', 'battle-trial', ...ISLANDS.filter(i => i.id !== 'marrow').map(i => 'battle-' + i.id)].flatMap(k => BG_VARIANTS.map(v => k + v));
/** Makes sure one battle backdrop is in memory, loading it now if this is its first use. Never rejects: a failed download falls back to the fern clearing. */
export function ensureBattleBg(scene: Phaser.Scene, key: string): Promise<string> {
  if (scene.textures.exists(key)) return Promise.resolve(key);
  if (!BATTLE_BGS.includes(key)) return Promise.resolve('battle-ferns');
  return new Promise(res => {
    const done = () => { scene.load.off(`filecomplete-image-${key}`, ok); scene.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, bad); };
    const ok = () => { done(); scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR); res(key); };
    const bad = (f: Phaser.Loader.File) => { if (f.key === key) { done(); res('battle-ferns'); } };
    scene.load.once(`filecomplete-image-${key}`, ok); scene.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, bad);
    scene.load.image(key, `${import.meta.env.BASE_URL}assets/${key}.png?v=${__APP_VERSION__}`); scene.load.start();
  });
}
/** Quietly fetches the backdrops not seen yet, one at a time, so the offline copy of the game ends up complete. Fills the browser cache only; nothing is decoded or kept in memory. */
function warmBackdrops() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator) || typeof fetch !== 'function') return;
  const rest = BATTLE_BGS.filter(k => k !== 'battle-ferns'); let i = 0;
  const next = () => { if (i >= rest.length) return; fetch(`${import.meta.env.BASE_URL}assets/${rest[i++]}.png?v=${__APP_VERSION__}`).then(r => r.blob()).catch(() => undefined).then(() => setTimeout(next, 400)); };
  setTimeout(next, 12000);
}
export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    applyCamera(this);
    const base = import.meta.env.BASE_URL;
    this.load.setPath(base);
    // version stamp so an older offline cache can never serve last release's art or maps
    this.load.on(Phaser.Loader.Events.ADD, (_k: string, _t: string, _l: unknown, file: Phaser.Loader.File) => { if (typeof file.url === 'string' && !file.url.includes('?')) file.url += '?v=' + __APP_VERSION__; });
    const bar = this.add.graphics();
    this.load.on(Phaser.Loader.Events.PROGRESS, (p: number) => { bar.clear().fillStyle(0x2b1d12).fillRect(40, 76, 160, 8).fillStyle(0xd98e2b).fillRect(41, 77, 158 * p, 6); });
    // World art is drawn at 4x: 64px tiles padded by 2px of their own edge (margin 2, spacing 4). tiles.json names every tile and the effect frames.
    this.load.image('tiles', 'assets/tiles.png'); this.load.image('mottle', 'assets/mottle.png'); this.load.json('tileinfo', 'assets/tiles.json'); this.load.spritesheet('tilef', 'assets/tilefx.png', { frameWidth: 64, frameHeight: 64, margin: 2, spacing: 4 }); // soft ground edges, foot covers and sway overlays
    this.load.image('title', 'assets/title.png'); this.load.image('cover', 'assets/cover.png');
    this.load.image('battle-ferns', 'assets/battle-ferns.png'); // the other 71 backdrops load when a battle first needs them (3.0.4): half the start-up download, and far less picture memory on phones
    this.load.image('capsule', 'assets/capsule.png');
    for (const k of PEOPLE) this.load.spritesheet('char-' + k, `assets/chars/${k}.png`, { frameWidth: 64, frameHeight: 96 });
    loadCreatureArt(this, C.creatureList.length);
    for (const m of MAPS) this.load.tilemapTiledJSON('map-' + m, `maps/${m}.tmj`);
  }
  async create() {
    // wait for the UI font so the first menus measure and draw with it
    try { await Promise.race([Promise.all([document.fonts.load('700 18px Nunito'), document.fonts.load('700 18px Cinzel'), document.fonts.load('900 18px Cinzel'), document.fonts.load('900 18px Nunito')]), new Promise(r => setTimeout(r, 4000))]); } catch { /* fall back to system font */ }
    // smooth art is sampled with linear filtering; text and panels keep the crisp default
    for (const k of ['tiles', 'tilef', 'mottle', 'title', 'cover', 'capsule', ...BATTLE_BGS, ...PEOPLE.map(p => 'char-' + p)]) if (this.textures.exists(k)) this.textures.get(k).setFilter(Phaser.Textures.FilterMode.LINEAR);
    for (const k of PEOPLE) ['down', 'up', 'left', 'right'].forEach((d, row) => {
      this.anims.create({ key: `${k}-walk-${d}`, frames: this.anims.generateFrameNumbers('char-' + k, { frames: [row * 3 + 1, row * 3, row * 3 + 2, row * 3] }), frameRate: 8, repeat: -1 });
    });
    smoothCreatureArt(this, C.creatureList.length);
    warmBackdrops();
    this.scene.start('Title');
  }
}
