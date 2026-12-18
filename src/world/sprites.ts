import Phaser from 'phaser';
import { C } from '../core/content';
export const CHAR_KEYS = ['player-0', 'player-1', 'player-2', 'player-3', 'professor', 'rival', 'ranger', 'student', 'kid', 'hiker', 'outfitter', 'assistant', 'hunter'];
export const DIRS = ['down', 'up', 'left', 'right'] as const;
export type Dir = typeof DIRS[number];
export const DIR_ROW: Record<Dir, number> = { down: 0, up: 1, left: 2, right: 3 };
export const DV: Record<Dir, [number, number]> = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
export const OPP: Record<Dir, Dir> = { down: 'up', up: 'down', left: 'right', right: 'left' };
/** Creature art lives in atlases of 15 species x 3 growth stages, 128px frames facing right. */
export const CR_FRAME = 128, CR_PER_SHEET = 15;
/** Display scale that gives the classic on-screen size: foes 64px, the player's creature 80px. */
export const CR_BASE = { front: 0.5, back: 0.625 } as const;
export function creatureFrame(number: number, stage: number) { const i = number - 1; return { key: `crs-${Math.floor(i / CR_PER_SHEET)}`, frame: (i % CR_PER_SHEET) * 3 + Math.min(2, Math.max(0, stage)) }; }
/** Point an image at a creature's art. 'front' faces left (a wild or rival creature), 'back' faces right (yours). Returns the base scale. */
export function setCreature(img: Phaser.GameObjects.Image, number: number, stage: number, view: 'front' | 'back' = 'front') {
  const f = creatureFrame(number, stage); img.setTexture(f.key, f.frame).setFlipX(view === 'front'); return CR_BASE[view];
}
/** [texture, frame] for a creature by species id, for add.image(...) and setTexture(...). */
export function crTex(species: string, stage: number): [string, number] { const f = creatureFrame(C.creatures[species].number, stage); return [f.key, f.frame]; }
