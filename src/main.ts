import Phaser from 'phaser';
import { Input, buildTouchPad } from './input';
import { G, healParty, spawn } from './state';
import { C } from './core/content';
import { TRIALS, FERRY_NEEDS } from './world/story';
import { ISLANDS } from './world/islands';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { NewGameScene } from './scenes/NewGameScene';
import { OverworldScene } from './scenes/OverworldScene';
import { BattleScene } from './scenes/BattleScene';
import { MenuScene } from './scenes/MenuScene';
import { W, H, View, refreshResolution, ActiveMenus } from './ui/ui';

const app = document.getElementById('app')!, frame = document.getElementById('frame')!, touch = document.getElementById('touch')!;
buildTouchPad(touch);

const game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', width: W * View.R, height: H * View.R, pixelArt: true, backgroundColor: '#1c1710',
  scale: { mode: Phaser.Scale.NONE, width: W * View.R, height: H * View.R, zoom: 1 },
  input: { gamepad: false }, disableContextMenu: true, banner: false,
  scene: [BootScene, TitleScene, NewGameScene, OverworldScene, BattleScene, MenuScene],
});
game.events.on(Phaser.Core.Events.PRE_STEP, () => Input.update());

/** The part of this page that is really on the screen. When the game is shown inside another page (the share link), that page's
 *  header can push the bottom of the game off the screen; the game then lays itself out in the visible part only. */
const seen = { top: 0, h: Infinity };
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => { const r = es[es.length - 1].intersectionRect; if (r.height < 100) return;
    const top = Math.round(r.top), h = Math.round(r.height), full = h >= window.innerHeight - 2;
    const nt = full ? 0 : top, nh = full ? Infinity : h; if (nt !== seen.top || nh !== seen.h) { seen.top = nt; seen.h = nh; if (game.isBooted) layout(); } },
  { threshold: Array.from({ length: 101 }, (_, i) => i / 100) });
  io.observe(document.getElementById('vp')!);
}
/** The widest notch or rounded-corner margin at the left or right edge, in CSS pixels. */
const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)'; document.body.appendChild(probe);
function safeInset() { const o = (window as any).__safeInset; if (typeof o === 'number') return o; const cs = getComputedStyle(probe); return Math.max(parseFloat(cs.paddingLeft) || 0, parseFloat(cs.paddingRight) || 0); }
/** Pick the largest whole zoom that fits (so pixel art stays even), then render at that size times the screen density so text is sharp. */
function layout() {
  const isTouch = G.options.showTouch === 'on' || (G.options.showTouch === 'auto' && matchMedia('(pointer: coarse)').matches);
  const tall = Math.min(window.innerHeight, seen.h) > window.innerWidth;
  const portrait = isTouch && (G.options.portrait || tall);
  app.classList.toggle('touch', isTouch); app.classList.toggle('portrait', portrait); app.classList.toggle('lefty', G.options.leftHanded);
  // Touch screens: use every pixel (fractional zoom; the canvas is rendered at screen density so it stays sharp). Mouse screens keep whole zooms.
  const pad = isTouch ? 4 : 12; const vw = window.innerWidth;
  // Shown inside another page on a phone and nothing measured: that page's header (about 150px on the share link) may still push the
  // bottom of this frame off the screen without telling us, so never plan for more height than the screen can show under such a header.
  const embedded = window.parent !== window, scr = tall ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
  const guess = isTouch && embedded && seen.h === Infinity && scr > 200 ? scr - 150 : Infinity;
  const vh = Math.max(120, Math.min(window.innerHeight - seen.top, seen.h, guess));
  app.style.top = seen.top + 'px'; app.style.bottom = Math.max(0, window.innerHeight - seen.top - vh) + 'px';
  // Sideways phones: keep a strip each side of the game for the buttons, clear of the notch, so they never sit on top of the picture.
  const inset = isTouch && !portrait ? Math.max(8, safeInset()) : 0, fitH = (vh - pad * 2) / H;
  // The strips are as wide as they can be while the game keeps at least four fifths of its full height: bigger keys matter more than the last few pixels of picture.
  const strip = isTouch && !portrait ? Math.max(inset + 168 * 0.6 + 8, Math.min(inset + 168 * 1.3 + 8, (vw - W * fitH * 0.74) / 2)) : pad;
  const availW = vw - strip * 2, availH = (portrait ? vh * 0.64 : vh) - pad * 2;
  // Upright phones: the game fills the width and the map view grows taller (more rows of the world), leaving room for the buttons below.
  const fit = portrait ? availW / W : Math.min(availW / W, availH / H);
  const z = isTouch ? Math.max(1, Math.floor(fit * 20) / 20) : Math.max(1, Math.floor(fit));
  const dpr = Math.min(3, window.devicePixelRatio || 1); const R = Math.max(2, Math.min(10, Math.round(z * dpr)));
  const VH = portrait ? Math.max(H, Math.min(288, Math.floor((vh - pad * 2 - 168 * 0.85 - 40) / z / 8) * 8)) : H;
  if (R !== View.R || VH !== View.H || game.scale.width !== W * R) { View.R = R; View.H = VH; game.scale.resize(W * R, VH * R); refreshResolution(game); }
  const cssZoom = z / R; if (Math.abs(game.scale.zoom - cssZoom) > 1e-6) game.scale.setZoom(cssZoom);
  // Touch buttons: sized to the free space beside (landscape) or below (portrait) the game, never larger than 0.8 of their old size.
  const side = (vw - W * z) / 2, below = vh - View.H * z - 24;
  // Upright: the game gets a little air under the page header and the buttons grow to use the room below it.
  const ps = portrait ? Math.max(0.55, Math.min(1.25, (below - 24) / 168, (vw - 28) / 336)) : Math.min(1.3, Math.max(0.5, (side - inset - 8) / 168), (vh - 16) / 168);
  if (isTouch && !portrait) app.style.setProperty('--inset', inset + 'px'); else app.style.removeProperty('--inset');
  // Sideways: on its own page the game and the buttons sit in the middle of the screen; inside another page (the share link) they stay pinned to the top, where they are sure to be visible.
  app.classList.toggle('embed', embedded);
  app.style.setProperty('--mid', embedded ? Math.round(pad + 4 + H * z / 2) + 'px' : '50%');
  app.style.setProperty('--top', (portrait ? Math.round(Math.max(8, Math.min(26, below * 0.07))) : 0) + 'px');
  app.style.setProperty('--ps', ps.toFixed(3));
  frame.style.padding = isTouch ? '2px' : z >= 3 ? '6px' : '3px';
}
window.addEventListener('resize', layout); window.addEventListener('orientationchange', () => setTimeout(layout, 200)); window.addEventListener('fs-options', layout);
game.events.once(Phaser.Core.Events.READY, () => { layout(); document.getElementById('boot')?.remove(); });

if ('serviceWorker' in navigator && import.meta.env.PROD && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
// Right-click anywhere on the game is Back (the same as Esc), so the mouse alone can leave any menu.
document.getElementById('game')!.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 2) { e.preventDefault(); Input.tap('back'); } });
(window as any).__fossil = { game, G, menus: ActiveMenus, C, story: { TRIALS, FERRY_NEEDS, ISLANDS }, healParty, spawn }; // test hooks for the automated story run
