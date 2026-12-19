// Battle effects: every move type has its own particles, colours and motion. All shapes are drawn here at start-up as tiny
// pixel textures; nothing is loaded from a file. Effects sit above the creatures and below the panels.
import Phaser from 'phaser';
import { C } from '../core/content';
import { G } from '../state';
import { label } from '../ui/ui';

type Shape = 'dot' | 'shard' | 'leaf' | 'drop' | 'spark' | 'ring' | 'rock' | 'puff';
interface Style { shape: Shape; alt: Shape; /** how particles fall or rise after the burst (units/s^2) */ grav: number; spin: number; light: number }
const STYLE: Record<string, Style> = {
  Primordial: { shape: 'spark', alt: 'ring', grav: 0, spin: 2, light: 0xfff2c0 }, Arthropod: { shape: 'shard', alt: 'dot', grav: 60, spin: 8, light: 0xe8ffb0 },
  Aquatic: { shape: 'drop', alt: 'ring', grav: 220, spin: 0, light: 0xd8f4ff }, Flora: { shape: 'leaf', alt: 'dot', grav: 50, spin: 6, light: 0xe4ffc0 },
  Fungal: { shape: 'puff', alt: 'dot', grav: -30, spin: 1, light: 0xf6e0ff }, Mire: { shape: 'drop', alt: 'puff', grav: 260, spin: 0, light: 0xd8c8a0 },
  Volcanic: { shape: 'spark', alt: 'puff', grav: -120, spin: 3, light: 0xfff0a0 }, Frost: { shape: 'shard', alt: 'spark', grav: 90, spin: 5, light: 0xffffff },
  Fang: { shape: 'shard', alt: 'spark', grav: 40, spin: 9, light: 0xffffff }, Armor: { shape: 'rock', alt: 'spark', grav: 300, spin: 4, light: 0xf0f0f0 },
  Titan: { shape: 'rock', alt: 'puff', grav: 340, spin: 3, light: 0xffe8c0 }, Swift: { shape: 'spark', alt: 'dot', grav: 0, spin: 0, light: 0xffffd0 },
  Sky: { shape: 'puff', alt: 'spark', grav: -40, spin: 2, light: 0xffffff }, Venom: { shape: 'drop', alt: 'puff', grav: 160, spin: 0, light: 0xf0c8ff },
};
const hexN = (h: string) => parseInt(h.slice(1), 16);
const colOf = (type?: string) => (type && C.types.colors[type] ? hexN(C.types.colors[type]) : 0xfff4d6);
const styleOf = (type?: string) => STYLE[type ?? ''] ?? STYLE.Primordial;
export const FX_DEPTH = 40;

/** Draw the particle shapes once (white, tinted when used). 8-pixel art, shown with hard edges. */
export function ensureFx(scene: Phaser.Scene) {
  if (scene.textures.exists('fx-dot')) return;
  const P: Record<Shape, string[]> = {
    dot: ['..##..', '.####.', '######', '######', '.####.', '..##..'],
    shard: ['....##', '...###', '..###.', '.###..', '###...', '##....'],
    leaf: ['...###', '..####', '.#####', '#####.', '####..', '##....'],
    drop: ['..#...', '..##..', '.####.', '######', '######', '.####.'],
    spark: ['..##..', '..##..', '######', '######', '..##..', '..##..'],
    ring: ['.####.', '#....#', '#....#', '#....#', '#....#', '.####.'],
    rock: ['.###..', '#####.', '######', '######', '.#####', '..###.'],
    puff: ['.##.#.', '######', '######', '.#####', '####.#', '.##...'],
  };
  for (const [k, rows] of Object.entries(P)) { const g = scene.make.graphics({ x: 0, y: 0 }, false); g.fillStyle(0xffffff, 1); rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') g.fillRect(x * 4, y * 4, 4, 4); })); g.generateTexture('fx-' + k, 24, 24); g.destroy(); scene.textures.get('fx-' + k).setFilter(Phaser.Textures.FilterMode.NEAREST); }
  { const g = scene.make.graphics({ x: 0, y: 0 }, false); g.fillStyle(0xffffff, 1); for (let i = 0; i < 12; i++) { const a = -0.9 + i * 0.15, r = 26; g.fillRect(Math.round((32 + Math.cos(a) * r) / 2) * 2, Math.round((32 + Math.sin(a) * r) / 2) * 2, i > 2 && i < 9 ? 6 : 4, 4); } g.generateTexture('fx-slash', 64, 64); g.destroy(); scene.textures.get('fx-slash').setFilter(Phaser.Textures.FilterMode.NEAREST); }
}
const tw = (scene: Phaser.Scene, cfg: Phaser.Types.Tweens.TweenBuilderConfig) => new Promise<void>(r => scene.tweens.add({ ...cfg, onComplete: () => r() }));
const wait = (scene: Phaser.Scene, ms: number) => new Promise<void>(r => scene.time.delayedCall(ms, () => r()));
function bit(scene: Phaser.Scene, shape: Shape, x: number, y: number, tint: number, scale = 0.25) { return scene.add.image(x, y, 'fx-' + shape).setDepth(FX_DEPTH).setTint(tint).setScale(scale); }

/** Particles thrown outward from a point, then falling or rising in the style of the type. */
export function burst(scene: Phaser.Scene, x: number, y: number, type: string | undefined, n: number, power = 1) {
  const st = styleOf(type), col = colOf(type);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, sp = (26 + Math.random() * 34) * power, life = 320 + Math.random() * 260;
    const s = bit(scene, i % 3 === 2 ? st.alt : st.shape, x, y, i % 4 === 0 ? st.light : col, 0.2 + Math.random() * 0.14), vx = Math.cos(a) * sp, vy = Math.sin(a) * sp * 0.75 - 12, o = { t: 0 };
    s.setRotation(a);
    scene.tweens.add({ targets: o, t: 1, duration: life, onUpdate: () => { const t = o.t * life / 1000; s.x = x + vx * t; s.y = y + vy * t + 0.5 * st.grav * t * t; s.rotation += st.spin * 0.016; s.setAlpha(o.t < 0.6 ? 1 : 1 - (o.t - 0.6) / 0.4); }, onComplete: () => s.destroy() });
  }
}
/** The attacker's part of a move: a charge for Special moves, a ripple for Display moves. Physical moves just lunge. */
export async function castFx(scene: Phaser.Scene, from: { x: number; y: number }, to: { x: number; y: number }, type?: string, cat?: string) {
  const st = styleOf(type), col = colOf(type);
  if (cat === 'Special') {
    // gather: bits drawn in toward the attacker, then a volley across the field
    for (let i = 0; i < 7; i++) { const a = Math.random() * Math.PI * 2, r = 20 + Math.random() * 8, s = bit(scene, st.shape, from.x + Math.cos(a) * r, from.y + Math.sin(a) * r * 0.7, i % 2 ? col : st.light, 0.2); scene.tweens.add({ targets: s, x: from.x, y: from.y, alpha: 0.3, duration: 200 + i * 12, ease: 'Quad.easeIn', onComplete: () => s.destroy() }); }
    await wait(scene, 230);
    const shots: Promise<void>[] = [];
    for (let i = 0; i < 5; i++) { const s = bit(scene, st.shape, from.x, from.y, i % 2 ? st.light : col, 0.3).setVisible(false), o = { t: 0 }, arc = -14 - Math.random() * 12, off = (i - 2) * 3;
      s.setRotation(Math.atan2(to.y - from.y, to.x - from.x));
      shots.push(new Promise<void>(r => scene.tweens.add({ targets: o, t: 1, duration: 260, delay: i * 45, ease: 'Sine.easeIn', onStart: () => s.setVisible(true), onUpdate: () => { s.x = from.x + (to.x - from.x) * o.t; s.y = from.y + (to.y - from.y) * o.t + arc * Math.sin(o.t * Math.PI) + off * (1 - o.t); s.rotation += st.spin * 0.016;
        if (Math.random() < 0.5) { const tr = bit(scene, 'dot', s.x, s.y, col, 0.12).setAlpha(0.7); scene.tweens.add({ targets: tr, alpha: 0, scale: 0.04, duration: 180, onComplete: () => tr.destroy() }); } }, onComplete: () => { s.destroy(); r(); } }))); }
    await shots[0];
  } else if (cat === 'Display') {
    for (let i = 0; i < 3; i++) { const r = bit(scene, 'ring', from.x, from.y, i === 1 ? st.light : col, 0.3).setAlpha(0.9); scene.tweens.add({ targets: r, scale: 1.5, alpha: 0, duration: 420, delay: i * 110, ease: 'Quad.easeOut', onComplete: () => r.destroy() }); }
    burst(scene, from.x, from.y, type, 6, 0.5); await wait(scene, 380);
  }
}
/** The moment of impact: slash marks for Physical moves, a burst in the move's style, and the damage number. */
export function impactFx(scene: Phaser.Scene, at: { x: number; y: number }, dir: number, e: { type?: string; cat?: string; dmg?: number; eff?: number; crit?: boolean }) {
  const st = styleOf(e.type), col = colOf(e.type), big = (e.eff ?? 1) > 1 || !!e.crit, small = (e.eff ?? 1) < 1;
  if (e.cat !== 'Special') for (let i = 0; i < (big ? 3 : 2); i++) { const s = scene.add.image(at.x + (i - 1) * 7, at.y + (i - 1) * 3, 'fx-slash').setDepth(FX_DEPTH + 1).setTint(i % 2 ? col : st.light).setScale(0.2, 0.34).setFlipX(dir < 0).setAlpha(0);
    scene.tweens.add({ targets: s, alpha: { from: 1, to: 0 }, scaleX: 0.5, scaleY: 0.42, duration: 200, delay: i * 55, ease: 'Quad.easeOut', onComplete: () => s.destroy() }); }
  burst(scene, at.x, at.y, e.type, small ? 5 : big ? 14 : 9, small ? 0.6 : big ? 1.25 : 1);
  if (big && !G.options.reducedFlashing) { const r = bit(scene, 'ring', at.x, at.y, st.light, 0.3); scene.tweens.add({ targets: r, scale: 1.9, alpha: 0, duration: 300, ease: 'Quad.easeOut', onComplete: () => r.destroy() }); }
  if (e.dmg) { // the number hops up and fades
    const t = label(scene, at.x + dir * 10, at.y - 14, `${e.dmg}`, { light: true, size: big ? 11 : 9, weight: 900, align: 'center', shadow: true, depth: FX_DEPTH + 3 });
    if (e.crit) t.setTint(0xffd35a); else if ((e.eff ?? 1) > 1) t.setTint(0xffb08a); else if (small) t.setTint(0xc8d4e0);
    scene.tweens.add({ targets: t, y: t.y - 12, duration: 260, ease: 'Back.easeOut' }); scene.tweens.add({ targets: t, alpha: 0, y: t.y - 18, duration: 260, delay: 520, onComplete: () => t.destroy() });
  }
}
export { tw as fxTween, wait as fxWait };
