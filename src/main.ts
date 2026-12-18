import Phaser from 'phaser';
import { Input, buildTouchPad } from './input';
import { G } from './state';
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

/** Pick the largest whole zoom that fits (so pixel art stays even), then render at that size times the screen density so text is sharp. */
function layout() {
  const isTouch = G.options.showTouch === 'on' || (G.options.showTouch === 'auto' && matchMedia('(pointer: coarse)').matches);
  const tall = window.innerHeight > window.innerWidth;
  const portrait = isTouch && (G.options.portrait || tall);
  app.classList.toggle('touch', isTouch); app.classList.toggle('portrait', portrait); app.classList.toggle('lefty', G.options.leftHanded);
  const pad = 12; const availW = window.innerWidth - pad * 2, availH = (portrait ? window.innerHeight * 0.58 : window.innerHeight) - pad * 2;
  const z = Math.max(1, Math.floor(Math.min(availW / W, availH / H)));
  const dpr = Math.min(3, window.devicePixelRatio || 1); const R = Math.max(2, Math.min(10, Math.round(z * dpr)));
  if (R !== View.R || game.scale.width !== W * R) { View.R = R; game.scale.resize(W * R, H * R); refreshResolution(game); }
  const cssZoom = z / R; if (Math.abs(game.scale.zoom - cssZoom) > 1e-6) game.scale.setZoom(cssZoom);
  frame.style.padding = z >= 3 ? '6px' : '3px';
}
window.addEventListener('resize', layout); window.addEventListener('orientationchange', () => setTimeout(layout, 200)); window.addEventListener('fs-options', layout);
game.events.once(Phaser.Core.Events.READY, () => { layout(); document.getElementById('boot')?.remove(); });

if ('serviceWorker' in navigator && import.meta.env.PROD && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
// Right-click anywhere on the game is Back (the same as Esc), so the mouse alone can leave any menu.
document.getElementById('game')!.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 2) { e.preventDefault(); Input.tap('back'); } });
(window as any).__fossil = { game, G, menus: ActiveMenus };
