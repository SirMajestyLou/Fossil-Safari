import Phaser from 'phaser';
import { C } from '../core/content';
import { CHAR_KEYS, CR_FRAME, CR_PER_SHEET } from '../world/sprites';
import { applyCamera } from '../ui/ui';

import { ISLANDS } from '../world/islands';
export const MAPS = ['marrow-creek', 'field-station', 'ranger-camp', 'morrison-trail', ...ISLANDS.filter(i => i.id !== 'marrow').map(i => i.map)];
/** People sheets: the shared list plus the roles added with the 4x art. 64px frames, shown at 1/4 scale. */
export const PEOPLE = [...new Set([...CHAR_KEYS, 'warden', 'captain', 'elder'])];
export const BATTLE_BGS = ['battle-ferns', 'battle-marsh', 'battle-coast', 'battle-trial', ...ISLANDS.filter(i => i.id !== 'marrow').map(i => 'battle-' + i.id)];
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
    this.load.image('title', 'assets/title.png');
    for (const k of BATTLE_BGS) this.load.image(k, `assets/${k}.png`);
    this.load.image('capsule', 'assets/capsule.png');
    for (const k of PEOPLE) this.load.spritesheet('char-' + k, `assets/chars/${k}.png`, { frameWidth: 64, frameHeight: 64 });
    for (let sh = 0; sh * CR_PER_SHEET < C.creatureList.length; sh++) this.load.spritesheet(`crs-${sh}`, `assets/creatures/sheet-${sh}.png`, { frameWidth: CR_FRAME, frameHeight: CR_FRAME });
    for (const m of MAPS) this.load.tilemapTiledJSON('map-' + m, `maps/${m}.tmj`);
  }
  async create() {
    // wait for the UI font so the first menus measure and draw with it
    try { await Promise.race([Promise.all([document.fonts.load('700 18px Nunito'), document.fonts.load('900 18px Nunito')]), new Promise(r => setTimeout(r, 4000))]); } catch { /* fall back to system font */ }
    // smooth art is sampled with linear filtering; text and panels keep the crisp default
    for (const k of ['tiles', 'tilef', 'mottle', 'title', 'capsule', ...BATTLE_BGS, ...PEOPLE.map(p => 'char-' + p)]) if (this.textures.exists(k)) this.textures.get(k).setFilter(Phaser.Textures.FilterMode.LINEAR);
    for (const k of PEOPLE) ['down', 'up', 'left', 'right'].forEach((d, row) => {
      this.anims.create({ key: `${k}-walk-${d}`, frames: this.anims.generateFrameNumbers('char-' + k, { frames: [row * 3 + 1, row * 3, row * 3 + 2, row * 3] }), frameRate: 8, repeat: -1 });
    });
    this.scene.start('Title');
  }
}
