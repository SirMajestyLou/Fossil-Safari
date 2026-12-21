import Phaser from 'phaser';
import { Input } from '../input';
import { Audio } from '../audio/tracker';
import { newGame, saveGame } from '../state';
import { label, setLabel, tablet, runMenu, DialogBox, pump, W, Menu, applyCamera, chip, INK, AMBER, popIn, primary } from '../ui/ui';

export class NewGameScene extends Phaser.Scene {
  constructor() { super('NewGame'); }
  async create(data: { slot: number }) {
    applyCamera(this); this.cameras.main.setBackgroundColor('#22402c'); this.cameras.main.fadeIn(300);
    const glow = this.add.graphics(); glow.fillStyle(0x2f5a3c, 1).fillCircle(W / 2, 60, 46); glow.fillStyle(0x3a6b48, 1).fillCircle(W / 2, 60, 34);
    const prof = this.add.sprite(W / 2, 66, 'char-professor', 0).setOrigin(0.5, 2 / 3).setScale(0.85); // whole figure, hat included, stays inside the frame
    this.tweens.add({ targets: prof, y: 64, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const d = new DialogBox(this); const off = pump(this, d);
    Audio.play('station');
    const P = 'Prof. Calder';
    await d.say('Hello! I am Professor Ione Calder of the Marrow Creek Field Station.', P);
    await d.say("Here in the Strata Isles, rifts hold living pockets of Earth's deep past. Our rangers study the creatures there and keep them safe.", P);
    await d.say('You are our new field intern! First, I need to make your Field ID card.', P);
    await d.say('What is your name? This is what everyone in the game will call you.', P);
    d.hide(); prof.setVisible(false); glow.setVisible(false);
    const name = await this.nameEntry();
    prof.setVisible(true); glow.setVisible(true);
    await d.say(`${name}. A fine name for a ranger!`, P);
    await d.say('Next, the photo for your ID card. Pick how you want to look while you explore.', P);
    d.hide(); prof.setVisible(false); glow.setVisible(false);
    const look = await this.lookPick();
    prof.setVisible(true); glow.setVisible(true);
    await d.say(`Your Field ID is ready, ${name}. Come to the Field Station: three young animals are waiting to meet you.`, P);
    off(); d.destroy();
    newGame(name, look, data.slot); await saveGame();
    this.cameras.main.fadeOut(400); this.time.delayedCall(420, () => this.scene.start('Overworld', { fromSave: true }));
  }
  /** Field ID card with a name field and an on-screen keyboard. Typing on a real keyboard works too. */
  private nameEntry(): Promise<string> {
    return new Promise(res => {
      let name = ''; const max = 10; let acc = false; let done = false;
      const made: Phaser.GameObjects.GameObject[] = [];
      made.push(label(this, W / 2, 3, 'Make your Field ID card', { light: true, align: 'center', size: 10, weight: 900, shadow: true }));
      made.push(tablet(this, 20, 16, 200, 30, 0xfff6e2));
      made.push(chip(this, 25, 21, 20, 20, 0xcfe3e8, 1, 101));
      made.push(this.add.sprite(35, 31, 'char-player-0', 0).setOrigin(0.5, 0.6).setScale(0.25).setDepth(102).setScrollFactor(0));
      made.push(label(this, 50, 19, 'NAME', { size: 6.5, weight: 900, color: 0x8a6a46 }));
      const shown = label(this, 50, 27, '', { size: 11, weight: 900, w: 160, plain: true }); made.push(shown);
      const line = this.add.graphics().setDepth(101).setScrollFactor(0).fillStyle(INK, 0.5).fillRect(50, 41, 160, 0.6); made.push(line);
      const hint = label(this, W / 2, 148, 'Type or click the letters, then click OK.', { light: true, align: 'center', size: 7.5, w: 232, shadow: true }); made.push(hint);
      const plain = "ABCDEFGHIJKLMNOPQRSTUVWXYZ-' .abcdefghijklmnopqrstuvwxyz", accents = 'ÁÉÍÓÚÑÇÜÀÈÂÊÔÆØáéíóúñçüàèâêôæø';
      const keys = (set: string) => [...set].map(c => ({ label: c === ' ' ? 'Spc' : c, value: c })).concat([{ label: 'Del', value: '\b' }, { label: 'OK', value: '\n' }, { label: acc ? 'ABC' : 'Àé', value: '§' }]);
      const m = new Menu(this, keys(plain), { x: 8, y: 49, w: 224, cols: 10, rowH: 14, cancel: true, size: 9.5, grid: true, plain: true }); const off = pump(this, m);
      let blink = 0;
      const upd = () => { setLabel(shown, name + (name.length < max && blink < 0.5 ? '|' : '')); };
      const tick = this.time.addEvent({ delay: 450, loop: true, callback: () => { blink = blink ? 0 : 1; upd(); } });
      const finish = () => { done = true; Input.textSink = null; off(); m.destroy(); tick.remove(); made.forEach(o => o.destroy()); res(name.trim()); };
      const warn = () => { Audio.sfxPlay('bump'); setLabel(hint, 'Your name needs at least one letter.'); this.time.delayedCall(1600, () => !done && setLabel(hint, 'Type or click the letters, then click OK.')); };
      const handle = (k: string) => {
        if (k === '\n' || k === 'Enter') { if (name.trim()) { Audio.sfxPlay('confirm'); finish(); } else warn(); return; }
        if (k === '\b' || k === 'Backspace') { name = name.slice(0, -1); upd(); return; }
        if (k === '§') { acc = !acc; m.items = keys(acc ? accents : plain); m.cursor = Math.min(m.cursor, m.items.length - 1); m.render(true); return; }
        if (name.length < max && k.length === 1) { name += k; upd(); Audio.sfxPlay('select'); } else if (name.length >= max) Audio.sfxPlay('bump');
      };
      Input.textSink = handle; upd();
      popIn(this, made, 4, 150);
      (async () => { while (!done) { const v = await m.choose(); if (done) return; if (v == null) handle('\b'); else handle(v); } })();
    });
  }
  private async lookPick(): Promise<number> {
    const objs: Phaser.GameObjects.GameObject[] = [];
    objs.push(label(this, W / 2, 6, 'Choose your look', { light: true, align: 'center', size: 11, weight: 900, shadow: true }));
    objs.push(label(this, W / 2, 21, 'This is how you will appear on the map.', { light: true, align: 'center', size: 8, shadow: true }));
    const pads = [0, 1, 2, 3].map(i => { const g = this.add.graphics(); g.fillStyle(0x000000, 0.2).fillRoundedRect(14 + i * 54, 36, 50, 58, 5); objs.push(g); return g; });
    const sel = this.add.graphics(); objs.push(sel);
    const sprites = [0, 1, 2, 3].map(i => this.add.sprite(39 + i * 54, 66, 'char-player-' + i, 0).setOrigin(0.5, 2 / 3).setScale(0.75));
    sprites.forEach((s, i) => s.setInteractive().on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, (p: Phaser.Input.Pointer) => { if (!primary(p) || !m.active) return; if (m.cursor !== i) { m.cursor = i; m.render(); focus(i); } Input.tap('confirm'); }).on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, (p: Phaser.Input.Pointer) => { if (!p.wasTouch && m.active && m.cursor !== i) { m.cursor = i; m.render(); focus(i); } }));
    const focus = (i: number) => { sprites.forEach((s, j) => { s.setAlpha(j === i ? 1 : 0.55); s.anims.stop(); s.setFrame(0); }); sprites[i].anims.play(`player-${i}-walk-down`); sel.clear().lineStyle(1.5, AMBER, 1).strokeRoundedRect(14 + i * 54, 36, 50, 58, 5); };
    const m = new Menu(this, [0, 1, 2, 3].map(i => ({ label: `Look ${i + 1}`, value: i })), { x: 8, y: 100, w: 224, cols: 4, rowH: 14, cancel: false, onMove: focus });
    focus(0); void pads;
    const off = pump(this, m);
    const v = (await m.choose()) ?? 0; off(); m.destroy(); sprites.forEach(s => s.destroy()); objs.forEach(o => o.destroy()); return v;
  }
}
export const _k = { runMenu };
