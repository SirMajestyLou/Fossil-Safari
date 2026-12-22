import Phaser from 'phaser';
import { C } from '../core/content';
import { View } from '../ui/ui';
import { LEGENDS, type LegendLook } from '../core/giants';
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
export const CR_STARTER = { on: 100 / CR_FRAME, off: 88 / CR_FRAME } as const;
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

/** 2.0 rare colour variants. The art is recoloured on the device the first time a variant is shown: every hue turns by an amount
 *  fixed per species, and grey or white animals turn gold, so no extra pictures need downloading. */
const hueOf = (species: string) => { let h = 7; for (const ch of species) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return 0.3 + (h % 41) / 100; };
export function rareTex(scene: Phaser.Scene, species: string, stage: number, look?: LegendLook): [string, number | undefined] {
  const st = Math.min(2, Math.max(0, stage)), key = look ? `legend-${look}-${species}-${st}` : `rare-${species}-${st}`;
  if (scene.textures.exists(key)) return [key, undefined];
  const f = creatureFrame(C.creatures[species].number, st), fr = scene.textures.getFrame(f.key, f.frame), tex = scene.textures.createCanvas(key, CR_FRAME, CR_FRAME);
  if (!fr || !tex) return [f.key, f.frame];
  const x = tex.getContext(); x.drawImage(fr.source.image as CanvasImageSource, fr.cutX, fr.cutY, CR_FRAME, CR_FRAME, 0, 0, CR_FRAME, CR_FRAME);
  const d = x.getImageData(0, 0, CR_FRAME, CR_FRAME), p = d.data, turn = hueOf(species);
  const h2 = (a: number, b: number, t: number) => { t = (t % 1 + 1) % 1; return t < 1 / 6 ? a + (b - a) * 6 * t : t < 0.5 ? b : t < 2 / 3 ? a + (b - a) * (2 / 3 - t) * 6 : a; };
  for (let i = 0; i < p.length; i += 4) { if (p[i + 3] < 8 || (p[i + 3] > 249 && p[i + 3] < 255)) continue; // alpha 250 to 254 marks scenery (the log, the rock, the water): it keeps its own colours
    const r = p[i] / 255, g = p[i + 1] / 255, b = p[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, dl = mx - mn; let h = 0, s = 0;
    if (dl > 0.001) { s = l > 0.5 ? dl / (2 - mx - mn) : dl / (mx + mn); h = mx === r ? ((g - b) / dl + (g < b ? 6 : 0)) / 6 : mx === g ? ((b - r) / dl + 2) / 6 : ((r - g) / dl + 4) / 6; }
    let l2 = l;
    // 2.4: each legend has a coat of its own: bone white, beaten gold, sky blue or frost
    if (look === 'bone') { h = 0.1; s = Math.min(0.2, s * 0.3); l2 = l * 0.58 + 0.4; }
    else if (look === 'gold') { h = 0.118; s = Math.max(0.6, Math.min(0.85, s + 0.3)); l2 = l * 0.92 + 0.06; }
    else if (look === 'sky') { h = 0.55 + (h - 0.5) * 0.12; s = Math.max(0.55, Math.min(0.8, s + 0.2)); l2 = l * 0.9 + 0.08; }
    else if (look === 'frost') { h = 0.56; s = 0.3; l2 = l * 0.6 + 0.38; }
    else if (s < 0.16) { if (l < 0.16 || l > 0.93) continue; h = 0.115; s = 0.62 * Math.min(1, (0.16 - s) / 0.08 + 0.5); } else { h = (h + turn) % 1; s = Math.min(1, s * 1.12); } // greys and whites turn gold
    if (look && (l < 0.1 || (l > 0.95 && s < 0.1))) continue; // outlines, eyes and teeth keep their own colour
    const q = l2 < 0.5 ? l2 * (1 + s) : l2 + s - l2 * s, pp = 2 * l2 - q;
    p[i] = Math.round(h2(pp, q, h + 1 / 3) * 255); p[i + 1] = Math.round(h2(pp, q, h) * 255); p[i + 2] = Math.round(h2(pp, q, h - 1 / 3) * 255); }
  x.putImageData(d, 0, 0); tex.refresh(); tex.setFilter(Phaser.Textures.FilterMode.LINEAR); return [key, undefined];
}
/** [texture, frame] for one creature of the player's or a foe's, in its rare colours if it has them. */
export function crTexOf(scene: Phaser.Scene, c: { species: string; level: number; rare?: boolean; legend?: string }, small = false): [string, number | undefined] {
  const def = C.creatures[c.species]; let st = 0; def.stages.forEach((s, i) => { if (c.level >= s.minLevel) st = i; });
  const look = c.legend ? LEGENDS.find(l => l.id === c.legend)?.look : undefined;
  return look ? rareTex(scene, c.species, st, look) : c.rare ? rareTex(scene, c.species, st) : crTex(c.species, st, small);
}
/** A short burst of four-point stars over a rare variant. */
export function rareSparkle(scene: Phaser.Scene, x: number, y: number, depth = 20) {
  for (let i = 0; i < 9; i++) { const g = scene.add.graphics().setDepth(depth), a = i / 9 * Math.PI * 2, r = 12 + (i % 3) * 7, s = 2 + (i % 3);
    g.fillStyle(i % 2 ? 0xfff2b0 : 0xffffff, 1).fillPoints([{ x: 0, y: -s }, { x: s * 0.28, y: -s * 0.28 }, { x: s, y: 0 }, { x: s * 0.28, y: s * 0.28 }, { x: 0, y: s }, { x: -s * 0.28, y: s * 0.28 }, { x: -s, y: 0 }, { x: -s * 0.28, y: -s * 0.28 }].map(q => new Phaser.Math.Vector2(q.x, q.y)), true);
    g.setPosition(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7).setScale(0).setAlpha(0);
    scene.tweens.add({ targets: g, scale: 1, alpha: 1, duration: 200, delay: 60 * i, yoyo: true, hold: 160, onComplete: () => g.destroy() }); }
}
