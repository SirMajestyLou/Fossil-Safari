import Phaser from 'phaser';
import { C } from '../core/content';
import { CHAR_KEYS, CR_FRAME, CR_PER_SHEET } from '../world/sprites';
import { applyCamera } from '../ui/ui';

import { ISLANDS } from '../world/islands';
export const MAPS = ['marrow-creek', 'field-station', 'ranger-camp', 'morrison-trail', ...ISLANDS.filter(i => i.id !== 'marrow').map(i => i.map)];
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
    this.load.image('tiles', 'assets/tiles.png'); this.load.spritesheet('tilef', 'assets/tiles.png', { frameWidth: 16, frameHeight: 16 }); // same sheet, cut into frames for grass effects
    this.load.image('title', 'assets/title.png');
    this.load.image('battle-ferns', 'assets/battle-ferns.png'); for (const i of ISLANDS) if (i.id !== 'marrow') this.load.image('battle-' + i.id, `assets/battle-${i.id}.png`); this.load.image('battle-marsh', 'assets/battle-marsh.png');
    this.load.image('capsule', 'assets/capsule.png');
    for (const k of CHAR_KEYS) this.load.spritesheet('char-' + k, `assets/chars/${k}.png`, { frameWidth: 16, frameHeight: 16 });
    for (let sh = 0; sh * CR_PER_SHEET < C.creatureList.length; sh++) this.load.spritesheet(`crs-${sh}`, `assets/creatures/sheet-${sh}.png`, { frameWidth: CR_FRAME, frameHeight: CR_FRAME });
    for (const m of MAPS) this.load.tilemapTiledJSON('map-' + m, `maps/${m}.tmj`);
  }
  async create() {
    // wait for the UI font so the first menus measure and draw with it
    try { await Promise.race([Promise.all([document.fonts.load('700 18px Nunito'), document.fonts.load('900 18px Nunito')]), new Promise(r => setTimeout(r, 4000))]); } catch { /* fall back to system font */ }
    for (const k of CHAR_KEYS) ['down', 'up', 'left', 'right'].forEach((d, row) => {
      this.anims.create({ key: `${k}-walk-${d}`, frames: this.anims.generateFrameNumbers('char-' + k, { frames: [row * 3 + 1, row * 3, row * 3 + 2, row * 3] }), frameRate: 8, repeat: -1 });
    });
    this.scene.start('Title');
  }
}
