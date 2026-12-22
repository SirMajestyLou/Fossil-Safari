// UI kit: panels, auto-fitting text, menus and the dialogue box. All menus work with keys, gamepad, touch pad and direct taps.
// The game is laid out on a 240x160 grid but rendered at View.R device pixels per grid unit, so text and panel edges stay sharp.
import Phaser from 'phaser';
import { Input } from '../input';
import { Audio } from '../audio/tracker';
import { textDelay, G } from '../state';
import { C } from '../core/content';

export const W = 240, H = 160;
export const INK = 0x2b1d12, PARCH = 0xf6ecd4, AMBER = 0xd98e2b, DEEP = 0x22402c;
export const FONT = 'Cinzel, Nunito, Georgia, serif';
/** 0.7.0 look: dark ship-timber panels with carved gold lettering. Light panel colours asked for by older code are mapped to dark stained wood. */
export const GOLD = 0xf1dfb0, PANEL = 0x1d1610;
const mixN = (a: number, b: number, t: number) => { const ch = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t); return (ch(16) << 16) | (ch(8) << 8) | ch(0); };
const lum = (c: number) => ((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11;
const inkFor = (c?: number, light?: boolean) => (c === undefined ? (light ? 0xfff4d8 : GOLD) : lum(c) < 150 ? mixN(c, 0xffe9c0, 0.55) : c);
/** Carved-gold fill for headings: bright at the top edge, deep at the foot. */
function gild(t: Phaser.GameObjects.Text) {
  if (!t.getData('gild') || !t.height) return; const g = t.context.createLinearGradient(0, 0, 0, t.height);
  g.addColorStop(0.1, '#fff6cf'); g.addColorStop(0.42, '#f3cf72'); g.addColorStop(0.62, '#d9a23c'); g.addColorStop(0.95, '#a8731f'); t.setFill(g as any);
}
const hexN = (h: string) => parseInt(h.slice(1), 16);
const css = (n: number) => '#' + n.toString(16).padStart(6, '0');

/** Device pixels per layout unit. Set by main.ts from the window size and screen density. */
export const View = { R: 2, /** logical height of the canvas: 160, or more on an upright phone, where the map view grows taller */ H: 160 };
/** Scenes that use the whole (possibly taller) canvas. Every other scene keeps its 240x160 layout, centred. */
const TALL = new Set(['Overworld']);
/** Height of this scene's own view in layout units. */
export const viewH = (scene: Phaser.Scene) => (TALL.has(scene.sys.settings.key) ? View.H : H);
/** Every scene calls this in create(): its camera maps the 240x160 layout onto the full-resolution canvas. */
export function applyCamera(scene: Phaser.Scene) {
  const cam = scene.cameras.main, h = viewH(scene); cam.setOrigin(0, 0); cam.setViewport(0, Math.round((View.H - h) / 2 * View.R), W * View.R, h * View.R); cam.setZoom(View.R);
}
/** Called when the zoom changes: re-render every text at the new resolution. */
export function refreshResolution(game: Phaser.Game) {
  for (const s of game.scene.scenes) {
    if (!s.sys.settings.active && !s.sys.isPaused()) continue;
    applyCamera(s);
    for (const o of s.children.list) if (o instanceof Phaser.GameObjects.Text) { o.setResolution(View.R); }
  }
}

// ---------------------------------------------------------------- text
const mctx = document.createElement('canvas').getContext('2d')!;
/** The plain reading font: mixed case, used for dialogue and the name keyboard. The carved capitals stay on names, titles and buttons. */
export const PLAIN_FONT = 'Nunito, system-ui, sans-serif';
export const fontStr = (size: number, weight = 700, plain = false) => `${weight} ${size}px ${plain ? PLAIN_FONT : FONT}`;
export function measure(s: string, size = 9, weight = 700, plain = false) { mctx.font = fontStr(size * 4, weight, plain); return mctx.measureText(s).width / 4; }
/** Word-wrap to a width in layout units. Long single words are split so nothing ever runs past the edge. */
export function wrapText(s: string, maxW: number, size = 9, weight = 700, plain = false): string[] {
  const out: string[] = [];
  for (const para of s.split('\n')) {
    let line = '';
    for (let w of para.split(' ')) {
      while (measure(w, size, weight, plain) > maxW && w.length > 1) { // hard-split a word wider than the box
        let k = w.length - 1; while (k > 1 && measure(w.slice(0, k) + '-', size, weight, plain) > maxW) k--;
        if (line) { out.push(line); line = ''; } out.push(w.slice(0, k) + '-'); w = w.slice(k);
      }
      const t = line ? line + ' ' + w : w;
      if (line && measure(t, size, weight, plain) > maxW) { out.push(line); line = w; } else line = t;
    }
    out.push(line);
  }
  return out;
}
export interface TextOpts {
  size?: number; color?: number; light?: boolean; weight?: number; depth?: number; align?: 'left' | 'center' | 'right';
  /** Box the text must fit in. With w set, the font shrinks (down to `min`) until it fits, then the last line is cut with "...". */
  w?: number; h?: number; lines?: number; min?: number; lineGap?: number; shadow?: boolean; originX?: number; originY?: number; /** use the plain reading font */ plain?: boolean;
}
/** Line height as a multiple of font size (Phaser measures Nunito at about this). */
export const LH = 1.32;
interface Fitted { size: number; lines: string[] }
export function fit(s: string, o: TextOpts): Fitted {
  const size = (o.size ?? 9) * (G.options.textScale ?? 1) * 0.9, min = o.min ?? Math.min(size, 6.5), weight = o.weight ?? 700, maxLines = o.lines ?? 1;
  if (!o.w) return { size, lines: s.split('\n') };
  for (let sz = size; sz >= min - 0.001; sz -= 0.25) {
    const lines = maxLines === 1 ? [s.replace(/\n/g, ' ')] : wrapText(s, o.w, sz, weight, o.plain);
    const lh = sz * LH + (o.lineGap ?? 0);
    const okW = lines.every(l => measure(l, sz, weight, o.plain) <= o.w!), okL = lines.length <= maxLines, okH = !o.h || lines.length * lh <= o.h + 0.5;
    if (okW && okL && okH) return { size: sz, lines };
  }
  // still too long at the smallest size: keep what fits and end with an ellipsis
  const sz = min; let lines = maxLines === 1 ? [s.replace(/\n/g, ' ')] : wrapText(s, o.w, sz, weight, o.plain);
  const lh = sz * LH + (o.lineGap ?? 0); const keep = Math.max(1, Math.min(maxLines, o.h ? Math.floor((o.h + 0.5) / lh) : maxLines));
  const cut = lines.length > keep; lines = lines.slice(0, keep);
  let last = lines[lines.length - 1];
  if (cut || measure(last, sz, weight, o.plain) > o.w) { while (last.length > 1 && measure(last + '...', sz, weight, o.plain) > o.w) last = last.slice(0, -1).trimEnd(); lines[lines.length - 1] = last + '...'; }
  return { size: sz, lines };
}
/** Text that always fits its box. Use setLabel() to change it later so it re-fits. */
export function label(scene: Phaser.Scene, x: number, y: number, s: string, o: TextOpts = {}) {
  const t = scene.add.text(x, y, '', {
    fontFamily: o.plain ? PLAIN_FONT : FONT, fontSize: '9px', fontStyle: String(o.weight ?? 700), color: css(inkFor(o.color, o.light)),
    align: o.align ?? 'left', resolution: View.R, padding: { top: 1, bottom: 1 },
  }).setDepth(o.depth ?? 101).setScrollFactor(0);
  if ((o.weight ?? 700) >= 900 && o.color === undefined) { t.setData('gild', true); t.setStroke('#1a0f06', 1.1); t.setShadow(0, 0.6, '#000000aa', 0, true, true); }
  else t.setShadow(0, 0.6, '#000000aa', 0, false, true);
  t.setOrigin(o.originX ?? (o.align === 'right' ? 1 : o.align === 'center' ? 0.5 : 0), o.originY ?? 0);
  t.setData('fit', o); setLabel(t, s);
  return t;
}
export function setLabel(t: Phaser.GameObjects.Text, s: string) {
  const o = (t.getData('fit') ?? {}) as TextOpts; let f = fit(s, o);
  t.setLineSpacing(o.lineGap ?? 0); t.setFontSize(f.size + 'px'); t.setText(f.lines.join('\n'));
  // safety net: if the real rendered height is taller than the box, shrink until it fits
  const min = o.min ?? Math.min(o.size ?? 9, 6.5);
  const scale = G.options.textScale ?? 1;
  while (o.h && o.w && t.height > o.h + 2 && f.size > min) { f = fit(s, { ...o, size: (f.size - 0.25) / scale }); t.setFontSize(f.size + 'px'); t.setText(f.lines.join('\n')); }
  gild(t);
  // Labels with no height box sit in rows laid out for the normal text size. The "large text" option must never
  // push one row into the next, so such a label only grows as far as its own row allows.
  if (!o.h && scale > 1) { const _g = () => gild(t); const base = (o.size ?? 9) * LH; let guard = 0; while (t.height - 2 > f.lines.length * base + 0.6 && f.size > min && guard++ < 40) { f = fit(s, { ...o, size: (f.size - 0.25) / scale }); t.setFontSize(f.size + 'px'); t.setText(f.lines.join('\n')); } _g(); }
  return t;
}
/** Short helper kept for simple one-liners: 9-unit text, dark or light ink. */
export function text(scene: Phaser.Scene, x: number, y: number, s: string, light = false, depth = 101, w?: number) {
  return label(scene, x, y, s, { light, depth, w });
}
/** Wrap at the default size (used for paging dialogue). */
export function wrap(_scene: Phaser.Scene, s: string, maxW: number, size = 9): string[] { return wrapText(s, maxW, size); }

// ---------------------------------------------------------------- panels
const lumOf = (c: number) => ((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11;
/** Carved stone tablet with amber trim: soft drop shadow, a trim that is lit from above, and a face with a gentle top-to-bottom gradient. */
export function tablet(scene: Phaser.Scene, x: number, y: number, w: number, h: number, fill = PARCH, depth = 100) {
  if (lum(fill) >= 120) fill = mixN(PANEL, fill, 0.1);
  const g = scene.add.graphics().setDepth(depth).setScrollFactor(0);
  const r = Math.min(4, h / 3, w / 3), R = (k: number) => Math.max(0, r - k);
  g.fillStyle(0x000000, 0.1).fillRoundedRect(x - 0.25, y + 1.75, w + 0.5, h + 0.25, r + 0.5);
  g.fillStyle(0x000000, 0.13).fillRoundedRect(x + 0.25, y + 1.25, w - 0.25, h, r);
  g.fillStyle(0x000000, 0.15).fillRoundedRect(x + 0.5, y + 0.75, w - 0.75, h, r);
  g.fillStyle(INK, 1).fillRoundedRect(x, y, w, h, r);
  g.fillStyle(0xa9661c, 1).fillRoundedRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, R(0.75));
  g.fillStyle(AMBER, 1).fillRoundedRect(x + 0.75, y + 0.75, w - 1.5, h - 2.1, R(0.75));
  g.fillStyle(0xf9d27c, 1).fillRoundedRect(x + 1.25, y + 0.75, w - 2.5, 0.7, 0.3);
  g.fillStyle(INK, 1).fillRoundedRect(x + 2.25, y + 2.25, w - 4.5, h - 4.5, R(2));
  const ix = x + 2.75, iy = y + 2.75, iw = w - 5.5, ih = h - 5.5, ir = R(2.5), dark = lumOf(fill) < 120;
  g.fillStyle(fill, 1).fillRoundedRect(ix, iy, iw, ih, ir);
  if (ih > 5 && iw > 5) { // light from above, a little shade at the foot; kept faint so text contrast is unchanged
    const top = Math.min(ih * 0.5, 14), foot = Math.min(ih * 0.4, 10), a = dark ? 0.12 : 0.36, e = ir * 0.3;
    g.fillGradientStyle(0xffffff, 0xffffff, 0xffffff, 0xffffff, a, a, 0, 0).fillRect(ix + e, iy + e, iw - e * 2, top);
    g.fillGradientStyle(INK, INK, INK, INK, 0, 0, 0.1, 0.1).fillRect(ix + e, iy + ih - foot - e, iw - e * 2, foot);
  }
  g.fillStyle(0xffffff, dark ? 0.22 : 0.55).fillRect(ix + ir + 0.5, iy + 0.25, Math.max(0, iw - ir * 2 - 1), 0.5);
  return g;
}
/** Soft rounded fill without the frame, for highlights and chips. */
export function chip(scene: Phaser.Scene, x: number, y: number, w: number, h: number, col: number, alpha = 1, depth = 101) {
  const r = Math.min(3, h / 2), g = scene.add.graphics().setDepth(depth).setScrollFactor(0).fillStyle(col, alpha).fillRoundedRect(x, y, w, h, r);
  if (h > 4 && w > 4) g.fillStyle(0xffffff, 0.2 * alpha).fillRoundedRect(x + 0.6, y + 0.5, w - 1.2, Math.min(h * 0.42, 5), Math.max(0, r - 0.6));
  return g;
}
export function typeBadge(scene: Phaser.Scene, x: number, y: number, type: string, depth = 102, w = 30) {
  const g = scene.add.graphics().setDepth(depth).setScrollFactor(0), col = hexN(C.types.colors[type]);
  g.fillStyle(0x000000, 0.2).fillRoundedRect(x + 0.25, y + 0.6, w, 10, 2.5);
  g.fillStyle(INK, 1).fillRoundedRect(x, y, w, 10, 2.5); g.fillStyle(col, 1).fillRoundedRect(x + 0.75, y + 0.75, w - 1.5, 8.5, 2);
  g.fillStyle(0xffffff, 0.3).fillRoundedRect(x + 1.5, y + 1.25, w - 3, 2.6, 1.2); g.fillStyle(0x000000, 0.14).fillRoundedRect(x + 1.25, y + 6.6, w - 2.5, 2.2, 1.1);
  const t = label(scene, x + w / 2, y + 5.1, type, { light: true, depth: depth + 1, w: w - 3, size: 7, min: 4.5, align: 'center', shadow: true, originY: 0.5 });
  const objs: Phaser.GameObjects.GameObject[] = [g, t];
  if (G.options.colorBlindIcons) { // pattern marks so types never rely on colour alone
    const i = C.types.types.indexOf(type); const m = scene.add.graphics().setDepth(depth + 2).setScrollFactor(0); m.fillStyle(0xffffff, 0.9);
    for (let k = 0; k <= i % 4; k++) m.fillRect(x + w - 4, y + 2 + k * 1.6, 2.5, 0.8); if (i >= 7) m.fillRect(x + 2, y + 2, 0.8, 6); objs.push(m);
  }
  return objs;
}
export function hpBar(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, f: number, col?: number) {
  g.fillStyle(INK, 1).fillRoundedRect(x, y, w, 4.5, 2); g.fillStyle(0x5a4a3a, 1).fillRoundedRect(x + 0.75, y + 0.75, w - 1.5, 3, 1.5); g.fillStyle(0x000000, 0.22).fillRoundedRect(x + 0.75, y + 0.75, w - 1.5, 1.1, 0.5);
  const c = col ?? (f > 0.5 ? 0x58c058 : f > 0.2 ? 0xf2b22a : 0xe0483a); const fw = f > 0 ? Math.max(2.6, (w - 1.5) * Math.min(1, f)) : 0; // anything still alive always shows a sliver
  if (fw > 0.3) { g.fillStyle(c, 1).fillRoundedRect(x + 0.75, y + 0.75, fw, 3, Math.min(1.5, fw / 2)); g.fillStyle(0xffffff, 0.45).fillRect(x + 1.5, y + 1.05, Math.max(0, fw - 1.5), 0.75); g.fillStyle(0x000000, 0.16).fillRect(x + 1.5, y + 2.9, Math.max(0, fw - 1.5), 0.6); }
}
/** Fade-and-rise entrance for a group of objects. */
export function popIn(scene: Phaser.Scene, objs: Phaser.GameObjects.GameObject[], dy = 4, ms = 110) {
  const list = objs.filter(o => (o as any).setAlpha) as any[];
  for (const o of list) { o.setAlpha(0); o.y += dy; }
  scene.tweens.add({ targets: list, alpha: 1, y: `-=${dy}`, duration: ms, ease: 'Quad.easeOut' });
}

// ---------------------------------------------------------------- menus
/** True for a left click or a touch; false for the right or middle mouse button (right-click means Back). */
export function primary(p: Phaser.Input.Pointer) { return p.wasTouch || p.button === 0; }
/** A small clickable Back button. It feeds the same Back action as Esc / B. */
export function backButton(scene: Phaser.Scene, x: number, y: number, depth: number, text = 'Back', w = 26, act: 'back' | 'menu' = 'back') {
  const g = scene.add.graphics().setDepth(depth).setScrollFactor(0);
  const draw = (on: boolean) => g.clear().fillStyle(0x000000, 0.22).fillRoundedRect(x + 0.25, y + 0.75, w, 11, 3).fillStyle(INK, 1).fillRoundedRect(x, y, w, 11, 3).fillStyle(0xa9661c, 1).fillRoundedRect(x + 0.75, y + 0.75, w - 1.5, 9.5, 2.4).fillStyle(on ? 0x5a3f1c : 0x2a1d12, 1).fillRoundedRect(x + 1.5, y + 1.5, w - 3, 8, 2).fillStyle(0xffffff, on ? 0.12 : 0.06).fillRoundedRect(x + 1.5, y + 1.25, w - 3, 3, 1.4);
  draw(false);
  const t = label(scene, x + w / 2, y + 5.6, text, { size: 6.8, weight: 900, align: 'center', w: w - 3, depth: depth + 1, originY: 0.5 });
  const z = scene.add.zone(x - 1, y - 1, w + 2, 13).setOrigin(0).setScrollFactor(0).setDepth(depth + 2).setInteractive({ useHandCursor: true });
  z.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => draw(true)); z.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => draw(false));
  z.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, (p: Phaser.Input.Pointer) => { if (primary(p)) Input.tap(act); });
  return [g, t, z] as Phaser.GameObjects.GameObject[];
}
export interface MenuItem<T> { label: string; value: T; disabled?: boolean; right?: string }
export interface MenuOpts { /** plain letters (not the small-caps display font), for the name keyboard */ plain?: boolean; x: number; y: number; w: number; rowH?: number; cols?: number; maxRows?: number; depth?: number; cancel?: boolean; start?: number; onMove?: (i: number) => void; /** Width of each row's click area, when the visible row is wider than the menu itself. */ hitW?: number; frame?: boolean; fill?: number; size?: number; light?: boolean; title?: string; anim?: boolean; grid?: boolean }
/** Menus currently waiting for a choice (used by the automated click tests). */
export const ActiveMenus = new Set<Menu<any>>();
/** A tablet list menu. `await menu.choose()` gives the chosen value, or null if Back was pressed. */
export class Menu<T> {
  objs: Phaser.GameObjects.GameObject[] = []; cursor = 0; top = 0; private resolve?: (v: T | null) => void; private cur!: Phaser.GameObjects.Graphics; private rows: Phaser.GameObjects.Text[] = []; private rights: Phaser.GameObjects.Text[] = [];
  private zones: Phaser.GameObjects.Zone[] = []; active = false; private more!: Phaser.GameObjects.Graphics; private hl = { x: 0, y: 0 }; private hlTween?: Phaser.Tweens.Tween;
  readonly rowH: number; readonly colW: number; private pad: number; private onWheel: (...a: any[]) => void;
  constructor(public scene: Phaser.Scene, public items: MenuItem<T>[], public o: MenuOpts) {
    const cols = o.cols ?? 1, rows = Math.max(1, Math.min(o.maxRows ?? 99, Math.ceil(items.length / cols))), d = o.depth ?? 200;
    this.rowH = o.rowH ?? 12; this.pad = o.frame === false ? 0 : 4;
    const h = rows * this.rowH + this.pad * 2 + 1;
    if (o.frame !== false) this.objs.push(tablet(scene, o.x, o.y, o.w, h, o.fill, d));
    this.colW = (o.w - this.pad * 2) / cols;
    this.cur = scene.add.graphics().setDepth(d + 1).setScrollFactor(0); this.objs.push(this.cur);
    this.more = scene.add.graphics().setDepth(d + 3).setScrollFactor(0); this.objs.push(this.more);
    for (let r = 0; r < rows * cols; r++) {
      const cx = o.x + this.pad + (r % cols) * this.colW, cy = o.y + this.pad + Math.floor(r / cols) * this.rowH;
      const ty = cy + this.rowH / 2 + 0.2;
      const t = o.grid ? label(scene, cx + this.colW / 2, ty, '', { depth: d + 2, light: o.light, size: o.size ?? 9, w: this.colW - 3, align: 'center', originY: 0.5, plain: o.plain, weight: o.plain ? 800 : undefined })
        : label(scene, cx + 9, ty, '', { depth: d + 2, light: o.light, size: o.size ?? 9, w: this.colW - 12, originY: 0.5 }); this.rows.push(t); this.objs.push(t);
      const rt = label(scene, cx + this.colW - 3, ty, '', { depth: d + 2, light: o.light, size: o.size ?? 9, align: 'right', w: this.colW * 0.45, originY: 0.5 }); this.rights.push(rt); this.objs.push(rt);
      const z = scene.add.zone(cx, cy, o.hitW ?? this.colW, this.rowH).setOrigin(0).setScrollFactor(0).setDepth(d + 4).setInteractive({ useHandCursor: true });
      const point = (silent = false) => { const idx = this.top * cols + r; if (!this.active || idx >= this.items.length) return false; if (this.cursor !== idx) { this.cursor = idx; this.render(); if (!silent) Audio.sfxPlay('select'); o.onMove?.(idx); return true; } return false; };
      // Mouse: hovering highlights an option and one click chooses it. Touch: one tap chooses, except in lists
      // that preview the highlighted row (moves, journal, shop), where the first tap previews and the second chooses.
      const hover = (p: Phaser.Input.Pointer) => { if (!p.wasTouch) point(); };
      z.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, hover); z.on(Phaser.Input.Events.GAMEOBJECT_POINTER_MOVE, hover);
      z.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, (p: Phaser.Input.Pointer) => { if (!this.active || !primary(p) || this.top * cols + r >= this.items.length) return; const moved = point(true); if (moved && p.wasTouch && o.onMove) { Audio.sfxPlay('select'); return; } this.pick(); });
      this.zones.push(z); this.objs.push(z);
    }
    this.cursor = Math.max(0, Math.min(o.start ?? 0, items.length - 1)); this.render(true);
    // mouse wheel scrolls long lists
    this.onWheel = (_p: unknown, _o: unknown, _dx: number, dy: number) => { if (!this.active || !dy || Math.ceil(this.items.length / cols) <= this.rowsVisible) return; const prev = this.cursor; this.cursor = Math.max(0, Math.min(this.items.length - 1, this.cursor + Math.sign(dy) * cols)); if (prev !== this.cursor) { Audio.sfxPlay('select'); this.render(); o.onMove?.(this.cursor); } };
    scene.input.on(Phaser.Input.Events.POINTER_WHEEL, this.onWheel);
    if (o.anim !== false) popIn(scene, this.objs.filter(x => x !== this.cur), 3, 100);
  }
  get rowsVisible() { return this.rows.length / (this.o.cols ?? 1); }
  render(instant = false) {
    const cols = this.o.cols ?? 1, vis = this.rowsVisible;
    const row = Math.floor(this.cursor / cols); if (row < this.top) this.top = row; if (row >= this.top + vis) this.top = row - vis + 1;
    this.rows.forEach((t, r) => {
      const it = this.items[this.top * cols + r]; const right = it?.right ?? '';
      const rw = right ? Math.min(this.colW * 0.45, measure(right, this.o.size ?? 9) + 2) : 0;
      if (!this.o.grid) (t.getData('fit') as TextOpts).w = this.colW - 12 - (rw ? rw + 4 : 0);
      setLabel(t, it ? it.label : ''); t.setAlpha(it?.disabled ? 0.42 : 1); setLabel(this.rights[r], right); this.rights[r].setAlpha(it?.disabled ? 0.42 : 1);
    });
    const r = this.cursor - this.top * cols;
    const tx = this.o.x + this.pad + (r % cols) * this.colW, ty = this.o.y + this.pad + Math.floor(r / cols) * this.rowH;
    this.hlTween?.stop();
    if (instant || !this.objs.length) { this.hl.x = tx; this.hl.y = ty; this.drawCursor(); }
    else this.hlTween = this.scene.tweens.add({ targets: this.hl, x: tx, y: ty, duration: 70, ease: 'Quad.easeOut', onUpdate: () => this.drawCursor() });
    // scroll hints
    const total = Math.ceil(this.items.length / cols); this.more.clear();
    if (total > vis) { const ax = this.o.x + this.o.w - 7, top = this.o.y + this.pad, bot = this.o.y + this.pad + vis * this.rowH; this.more.fillStyle(AMBER, 1);
      if (this.top > 0) this.more.fillTriangle(ax, top + 3, ax + 4, top + 3, ax + 2, top); if (this.top + vis < total) this.more.fillTriangle(ax, bot - 3, ax + 4, bot - 3, ax + 2, bot); }
  }
  private drawCursor() {
    const { x, y } = this.hl, h = this.rowH; const it = this.items[this.cursor];
    this.cur.clear().fillStyle(this.o.light ? 0xffffff : AMBER, this.o.light ? 0.16 : 0.3).fillRoundedRect(x + 1, y + 0.5, this.colW - 2, h - 1, 2.5).fillStyle(0xffffff, this.o.light ? 0.08 : 0.3).fillRoundedRect(x + 1.6, y + 1, this.colW - 3.2, Math.min(3, h * 0.3), 1.4).fillStyle(this.o.light ? 0xffffff : 0xa9661c, this.o.light ? 0.2 : 0.3).fillRoundedRect(x + 1.6, y + h - 1.3, this.colW - 3.2, 0.5, 0.25);
    if (this.o.grid) { this.cur.lineStyle(1, INK, 0.8).strokeRoundedRect(x + 1, y + 0.5, this.colW - 2, h - 1, 2.5); return; }
    const cy = y + h / 2; this.cur.fillStyle(it?.disabled ? 0x8a7a66 : 0x120a04, 1).fillTriangle(x + 3, cy - 3, x + 3, cy + 3, x + 7, cy).fillStyle(0xffd77a, 1).fillTriangle(x + 3.6, cy - 2.1, x + 3.6, cy + 2.1, x + 6.2, cy);
  }
  choose(): Promise<T | null> { this.active = true; ActiveMenus.add(this); return new Promise(res => (this.resolve = res)); }
  update() {
    if (!this.active) return; const cols = this.o.cols ?? 1, n = this.items.length; const prev = this.cursor;
    if (Input.pressed('down')) this.cursor = Math.min(n - 1, this.cursor + cols); if (Input.pressed('up')) this.cursor = Math.max(0, this.cursor - cols);
    if (cols > 1) { if (Input.pressed('right') && this.cursor % cols < cols - 1 && this.cursor + 1 < n) this.cursor++; if (Input.pressed('left') && this.cursor % cols > 0) this.cursor--; }
    if (prev !== this.cursor) { Audio.sfxPlay('select'); this.render(); this.o.onMove?.(this.cursor); }
    if (Input.consume('confirm')) this.pick();
    else if (Input.consume('back') && this.o.cancel !== false) { Audio.sfxPlay('back'); this.finish(null); }
  }
  private pick() { const it = this.items[this.cursor]; if (!it || it.disabled) { Audio.sfxPlay('bump'); return; } Audio.sfxPlay('confirm'); this.finish(it.value); }
  /** End the menu from outside with a value (used by widgets drawn over a menu, such as the Options sliders). */
  close(v: T | null) { if (this.active) this.finish(v); }
  /** Move the highlight to a row from outside. */
  pointAt(i: number) { if (this.active && this.cursor !== i && i >= 0 && i < this.items.length) { this.cursor = i; this.render(); this.o.onMove?.(i); } }
  private finish(v: T | null) { this.active = false; ActiveMenus.delete(this); const r = this.resolve; this.resolve = undefined; r?.(v); }
  destroy() { this.active = false; ActiveMenus.delete(this); this.hlTween?.stop(); this.scene.input.off(Phaser.Input.Events.POINTER_WHEEL, this.onWheel); this.objs.forEach(o => o.destroy()); }
}

// ---------------------------------------------------------------- dialogue
const TEXT_W = 224;
/** Bottom-of-screen dialogue box with a typewriter effect. Tap anywhere or press Confirm to advance. */
export class DialogBox {
  box: Phaser.GameObjects.Graphics; body: Phaser.GameObjects.Text; name: Phaser.GameObjects.Text; nameBox: Phaser.GameObjects.Graphics; arrow: Phaser.GameObjects.Graphics;
  private full: string[] = []; private shown = 0; private done = false; private wait?: () => void; private acc = 0; private hitZone: Phaser.GameObjects.Zone; private tapped = false; private visible = false; private arrowT = 0;
  /** Top of the box and lines per page. The slim box (map scenes) holds two lines, so more of the world stays in view. */
  readonly boxY: number; readonly perPage: number;
  constructor(public scene: Phaser.Scene, public depth = 300, slim = false) {
    const BOX_Y = (this.boxY = slim ? 129 : 111); this.perPage = slim ? 2 : 3;
    this.box = tablet(scene, 1, BOX_Y, W - 2, H - BOX_Y - 1, PARCH, depth);
    this.nameBox = scene.add.graphics().setDepth(depth).setScrollFactor(0);
    this.name = label(scene, 10, BOX_Y - 6.3, '', { light: true, depth: depth + 1, size: 8.5, w: 110, weight: 900, originY: 0.5 });
    this.body = label(scene, 8, BOX_Y + 4, '', { depth: depth + 1, size: 9, plain: true });
    this.arrow = scene.add.graphics().setDepth(depth + 1).setScrollFactor(0);
    // The tap-to-advance area sits under everything else that can be clicked, so a menu or button shown
    // with the dialogue always gets the click, whatever depth it was created at.
    this.hitZone = scene.add.zone(0, 0, W, 400).setOrigin(0).setScrollFactor(0).setDepth(-1000).setInteractive();
    this.hitZone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, (p: Phaser.Input.Pointer) => { if (primary(p)) this.tapped = true; });
    this.hide();
  }
  /** Kept for code that writes a prompt straight into the box (battle "What will X do?"). */
  get lines() { const self = this; return [{ setText(s: string) { self.prompt[0] = s; self.body.setText(self.prompt.filter(Boolean).join('\n')); return this; } }, { setText(s: string) { self.prompt[1] = s; self.body.setText(self.prompt.filter(Boolean).join('\n')); return this; } }]; }
  private prompt: string[] = ['', ''];
  hide() { this.visible = false; [this.box, this.nameBox, this.name, this.body, this.arrow].forEach(o => o.setVisible(false)); this.hitZone.disableInteractive(); }
  /** In a taller view the box sits at the bottom of it. */
  private off = 0;
  private place() { const off = viewH(this.scene) - H; this.off = off; this.box.y = off; this.nameBox.y = off; this.name.y = this.boxY - 6.3 + off; this.body.y = this.boxY + 4 + off; }
  show() {
    if (!this.visible) this.place();
    const was = this.visible; this.visible = true; [this.box, this.body].forEach(o => o.setVisible(true)); this.hitZone.setInteractive();
    if (!was) { this.prompt = ['', '']; this.body.setText(''); popIn(this.scene, [this.box, this.body], 5, 120); }
  }
  /** Show text, three lines per page; resolves after the last page is dismissed. */
  async say(s: string, speaker?: string, keepOpen = false, auto = 0) {
    this.auto = auto; this.show();
    const pages = wrapText(s, TEXT_W, 9 * 0.9 * (G.options.textScale ?? 1), 700, true); const BOX_Y = this.boxY, LINES = this.perPage;
    if (speaker) {
      const w = Math.min(120, Math.max(36, measure(speaker, 8.5, 900) + 14));
      this.nameBox.clear().fillStyle(0x000000, 0.25).fillRoundedRect(3.5, BOX_Y - 12.25, w, 13, 3).fillStyle(INK, 1).fillRoundedRect(3, BOX_Y - 13, w, 13, 3).fillStyle(0x7a4a26, 1).fillRoundedRect(3.75, BOX_Y - 12.25, w - 1.5, 11.5, 2.5);
      setLabel(this.name, speaker); this.name.setVisible(true); this.nameBox.setVisible(true);
    } else { this.name.setVisible(false); this.nameBox.setVisible(false); }
    for (let i = 0; i < pages.length; i += LINES) await this.page(pages.slice(i, i + LINES), i + LINES >= pages.length && keepOpen);
  }
  private page(lines: string[], noWait: boolean) {
    this.full = lines; this.shown = 0; this.done = false; this.acc = 0; this.body.setText(''); this.arrow.setVisible(false); this.tapped = false;
    return new Promise<void>(res => { this.wait = () => res(); if (noWait) this.noWait = true; });
  }
  private noWait = false; private auto = 0; private autoT = 0;
  update(dt: number) {
    if (this.arrow.visible) { this.arrowT += dt; this.arrow.y = this.off + Math.sin(this.arrowT / 160) * 1.2; }
    if (!this.wait) return; const total = this.full.join('').length;
    const skip = Input.consume('confirm') || Input.consume('back') || this.tapped; this.tapped = false;
    if (!this.done) {
      if (skip) this.shown = total; else { this.acc += dt; const d = textDelay(); while (this.acc >= d && this.shown < total) { this.acc -= d; this.shown++; } }
      let left = this.shown; const vis = this.full.map(l => { const part = l.slice(0, Math.max(0, left)); left -= l.length; return part; });
      this.body.setText(vis.join('\n'));
      if (this.shown >= total) {
        this.done = true; this.autoT = this.auto;
        if (this.noWait) { this.noWait = false; const w = this.wait; this.wait = undefined; w(); return; }
        this.arrow.clear().fillStyle(INK, 1).fillTriangle(W - 15, H - 10, W - 7, H - 10, W - 11, H - 5.5).fillStyle(AMBER, 1).fillTriangle(W - 13.6, H - 9.3, W - 8.4, H - 9.3, W - 11, H - 6.6).setVisible(true); this.arrowT = 0;
      }
      return;
    }
    if (this.auto) { this.autoT -= dt; if (this.autoT <= 0 || skip) { this.arrow.setVisible(false); const w = this.wait; this.wait = undefined; w(); } return; }
    if (skip) { Audio.sfxPlay('select'); this.arrow.setVisible(false); const w = this.wait; this.wait = undefined; w(); return; }
    // holding B fast-forwards: a finished page turns by itself after a short beat
    if (Input.isHeld('back')) { this.holdT += dt; if (this.holdT > 260) { this.holdT = 0; this.arrow.setVisible(false); const w = this.wait; this.wait = undefined; w(); } } else this.holdT = 0;
  }
  private holdT = 0;
  get busy() { return !!this.wait; }
  destroy() { [this.box, this.nameBox, this.name, this.body, this.arrow, this.hitZone].forEach(o => o.destroy()); }
}
/** Hook a Menu/DialogBox's update into a scene's loop until it is destroyed. */
export function pump(scene: Phaser.Scene, obj: { update: (dt: number) => void }) { const f = (_t: number, dt: number) => obj.update(dt); scene.events.on(Phaser.Scenes.Events.UPDATE, f); return () => scene.events.off(Phaser.Scenes.Events.UPDATE, f); }
export async function runMenu<T>(scene: Phaser.Scene, items: MenuItem<T>[], o: MenuOpts) { const m = new Menu(scene, items, o); const off = pump(scene, m); const v = await m.choose(); off(); m.destroy(); return v; }
export const fmtTime = (sec: number) => `${Math.floor(sec / 3600)}:${String(Math.floor(sec / 60) % 60).padStart(2, '0')}`;
