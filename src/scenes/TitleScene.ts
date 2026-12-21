import Phaser from 'phaser';
import { Input } from '../input';
import { Audio } from '../audio/tracker';
import { listSlots, loadSlot, importToSlot } from '../state';
import { codeDialog } from '../platform/storage';
import { decodeSaveCode } from '../core/savecode';
import { label, runMenu, fmtTime, W, pump, DialogBox, applyCamera, FONT } from '../ui/ui';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }
  private started = false; private prompt!: Phaser.GameObjects.Text; private sub!: Phaser.GameObjects.Text;
  create() {
    applyCamera(this); this.started = false;
    const bg = this.add.image(0, 0, this.textures.exists('cover') ? 'cover' : 'title').setOrigin(0).setScale(0.25); // painted at 4x and 20 units wider than the screen, so it can drift
    this.tweens.add({ targets: bg, x: -20, duration: 14000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    { const sh = this.add.graphics(); sh.fillGradientStyle(0x0a0618, 0x0a0618, 0x0a0618, 0x0a0618, 0.55, 0.55, 0, 0).fillRect(0, 0, W, 84); sh.fillGradientStyle(0x0a0618, 0x0a0618, 0x0a0618, 0x0a0618, 0, 0, 0.5, 0.5).fillRect(0, 122, W, 38); }
    const logo = (s: string, y: number, size: number) => this.add.text(W / 2, y, s, { fontFamily: FONT, fontStyle: '900', fontSize: size + 'px', color: '#f6b845', stroke: '#2b1608', strokeThickness: 3, resolution: 8, shadow: { offsetX: 0, offsetY: 2, color: '#00000088', blur: 0, fill: true, stroke: true } }).setOrigin(0.5, 0);
    const a = logo('FOSSIL', 5, 27), b = logo('SAFARI', 36, 27);
    for (const t of [a, b]) { const g = t.context.createLinearGradient(0, 0, 0, t.height); g.addColorStop(0.15, '#fff6cf'); g.addColorStop(0.45, '#f3cf72'); g.addColorStop(0.65, '#d9a23c'); g.addColorStop(0.95, '#8f5f18'); t.setFill(g as any); }
    this.tweens.add({ targets: [a, b], y: '+=1.5', duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.sub = label(this, W / 2, 72, 'Explorers of the Strata Isles', { light: true, align: 'center', size: 8.5, shadow: true });
    this.prompt = label(this, W / 2, 138, matchMedia('(pointer: coarse)').matches ? 'Tap to start' : 'Click or press Enter to start', { light: true, align: 'center', size: 9, shadow: true });
    this.tweens.add({ targets: this.prompt, alpha: 0.3, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    label(this, 3, 151, 'v' + __APP_VERSION__, { light: true, size: 6.5 }).setAlpha(0.6);
    this.input.once(Phaser.Input.Events.POINTER_UP, () => this.begin());
    Audio.play('title');
    this.cameras.main.fadeIn(400);
  }
  override update() { if (!this.started && (Input.consume('confirm') || Input.consume('menu'))) this.begin(); }
  private async begin() {
    if (this.started) return; this.started = true; Audio.unlock(); Audio.play('title'); Audio.sfxPlay('confirm'); this.prompt.destroy();
    for (;;) {
      const slots = await listSlots();
      const latest = slots.map((s, i) => ({ s, i })).filter(x => x.s).sort((a, b) => (b.s!.savedAt > a.s!.savedAt ? 1 : -1))[0];
      const items = [...(latest ? [{ label: 'Continue', right: latest.s!.player.name, value: 'continue' }] : []), { label: 'New Game', value: 'new' }, { label: 'Load Game', value: 'load', disabled: !latest }, { label: 'Enter Save Code', value: 'code' }, { label: 'Options', value: 'options' }];
      const v = await runMenu(this, items, { x: 64, y: 86, w: 112, cancel: false, rowH: 13 });
      if (v === 'continue' && latest) { await loadSlot(latest.i); return this.go(); }
      if (v === 'load') { const slot = await this.pickSlot(slots, false); if (slot != null && (await loadSlot(slot))) return this.go(); }
      if (v === 'new') { const slot = await this.pickSlot(slots, true); if (slot != null) { this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => this.scene.start('NewGame', { slot })); return; } }
      if (v === 'code') { const slot = await this.pickSlot(slots, true, 'Pick a slot for the save'); if (slot == null) continue;
        const t = await codeDialog({ title: 'Enter a save code', note: `Paste a code copied from another device (Menu, Save Game, Move this save). It goes into slot ${slot + 1}.` }); if (!t) continue;
        const d = new DialogBox(this); const off = pump(this, d);
        try { const s = await decodeSaveCode(t); await importToSlot(slot, s); off(); d.destroy(); if (await loadSlot(slot)) return this.go(); }
        catch (e: any) { await d.say(e.message); off(); d.destroy(); } }
      if (v === 'options') { await new Promise<void>(res => { this.scene.launch('Menu', { page: 'options', from: 'Title', onClose: res }); this.scene.pause(); }); }
    }
  }
  private async pickSlot(slots: Awaited<ReturnType<typeof listSlots>>, forNew: boolean, title?: string): Promise<number | null> {
    const items = slots.map((s, i) => ({ label: s ? `Slot ${i + 1}: ${s.player.name}` : `Slot ${i + 1}: empty`, right: s ? `${s.journal.caught.length} caught, ${fmtTime(s.playSeconds)}` : '', value: i, disabled: !forNew && !s }));
    this.sub.setVisible(false); const head = label(this, W / 2, 74, title ?? (forNew ? 'Pick a slot for your new game' : 'Pick a save to load'), { light: true, align: 'center', shadow: true, depth: 250 });
    const slot = await runMenu<number | null>(this, [...items, { label: 'Back', right: '', value: null, disabled: false }], { x: 14, y: 84, w: 212, rowH: 13 });
    head.destroy();
    if (slot == null) { this.sub.setVisible(true); return null; }
    if (forNew && slots[slot]) {
      const d = new DialogBox(this); const off = pump(this, d); await d.say(`Slot ${slot + 1} already has ${slots[slot]!.player.name}'s game. ${title ? 'Put the new save' : 'Start over'} in this slot? The old save will be replaced.`, undefined, true);
      const ok = await runMenu(this, [{ label: 'No, keep it', value: false }, { label: 'Yes, replace', value: true }], { x: 140, y: 66, w: 96, depth: 320 }); off(); d.destroy(); this.sub.setVisible(true); return ok ? slot : null;
    }
    this.sub.setVisible(true); return slot;
  }
  private go() { Audio.sfxPlay('save'); this.cameras.main.fadeOut(300, 0, 0, 0); this.time.delayedCall(320, () => this.scene.start('Overworld', { fromSave: true })); }
}
