import Phaser from 'phaser';
import { C } from '../core/content';
import { View } from '../ui/ui';
export const CHAR_KEYS = ['player-0', 'player-1', 'player-2', 'player-3', 'professor', 'rival', 'ranger', 'student', 'kid', 'hiker', 'outfitter', 'assistant', 'hunter'];
export const DIRS = ['down', 'up', 'left', 'right'] as const;
export type Dir = typeof DIRS[number];
export const DIR_ROW: Record<Dir, number> = { down: 0, up: 1, left: 2, right: 3 };
export const DV: Record<Dir, [number, number]> = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
export const OPP: Record<Dir, Dir> = { down: 'up', up: 'down', left: 'right', right: 'left' };
/** Creature art lives in atlases of 15 species x 3 growth stages, 256px frames facing right, drawn smooth (no pixel edges) and
 *  sampled with LINEAR filtering. Every frame keeps a transparent margin so neighbours never bleed in. `crm` is the same art
 *  pre-filtered down to 64px frames, for small icons (a 256px frame squeezed into a list row would shimmer). */
export const CR_FRAME = 256, CR_PER_SHEET = 15, CR_SMALL = 64, CR_SMALL_KEY = 'crm', CR_SMALL_COLS = 30;
/** Display scale that gives the classic on-screen size: foes 64 units, the player's creature 80 units. */
export const CR_BASE = { front: 64 / CR_FRAME, back: 80 / CR_FRAME } as const;
/** Layout-units size the starter-choice pictures are drawn at (selected, not selected). */
export const CR_STARTER = { on: 128 / CR_FRAME, off: 108 / CR_FRAME } as const;
export function creatureFrame(number: number, stage: number) { const i = number - 1; return { key: `crs-${Math.floor(i / CR_PER_SHEET)}`, frame: (i % CR_PER_SHEET) * 3 + Math.min(2, Math.max(0, stage)) }; }
/** Point an image at a creature's art. 'front' faces left (a wild or rival creature), 'back' faces right (yours). Returns the base scale. */
export function setCreature(img: Phaser.GameObjects.Image, number: number, stage: number, view: 'front' | 'back' = 'front') {
  const f = creatureFrame(number, stage); img.setTexture(f.key, f.frame).setFlipX(view === 'front'); return CR_BASE[view];
}
/** [texture, frame] for a creature by species id, for add.image(...) and setTexture(...). Pass `small` for icons about 20 layout units
 *  or less: it picks the pre-filtered 64px atlas whenever that is at least as sharp as the screen can show. */
export function crTex(species: string, stage: number, small = false): [string, number] {
  const n = C.creatures[species].number, st = Math.min(2, Math.max(0, stage));
  if (small && 20 * View.R <= CR_SMALL * 1.25) return [CR_SMALL_KEY, (n - 1) * 3 + st];
  const f = creatureFrame(n, st); return [f.key, f.frame];
}
/** Load every creature atlas (call from a scene's preload). */
export function loadCreatureArt(scene: Phaser.Scene, count: number) {
  for (let sh = 0; sh * CR_PER_SHEET < count; sh++) scene.load.spritesheet(`crs-${sh}`, `assets/creatures/sheet-${sh}.png`, { frameWidth: CR_FRAME, frameHeight: CR_FRAME });
  scene.load.spritesheet(CR_SMALL_KEY, 'assets/creatures/small.png', { frameWidth: CR_SMALL, frameHeight: CR_SMALL });
}
/** Creature art is smooth, so it is the one set of textures sampled with LINEAR filtering (the rest of the game stays crisp). */
export function smoothCreatureArt(scene: Phaser.Scene, count: number) {
  const keys = [CR_SMALL_KEY]; for (let sh = 0; sh * CR_PER_SHEET < count; sh++) keys.push(`crs-${sh}`);
  for (const k of keys) if (scene.textures.exists(k)) scene.textures.get(k).setFilter(Phaser.Textures.FilterMode.LINEAR);
}
