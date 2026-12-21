import Phaser from 'phaser';
import { moveBlurb, catWord } from '../core/moveText';
import { Input } from '../input';
import { Audio } from '../audio/tracker';
import { C } from '../core/content';
import { G, saveGame, saveOptions, giveItem, listSlots, loadSlot, repair } from '../state';
import { TRIALS, TRIAL_COUNT, sealCount, hasSeal, objective, ferryOpen, ferryLockText } from '../world/story';
import { maxHp, nameOf, starName, sciName, livedText, stageIndex, calcStat, xpForLevel, healFull } from '../core/creature';
import { effectiveness } from '../core/typeChart';
import { useItemOn } from '../core/items';
import { exportSave, importSave } from '../core/save';
import { downloadText, pickTextFile, codeDialog } from '../platform/storage';
import { encodeSaveCode, decodeSaveCode } from '../core/savecode';
import { buildQuests, qFlag } from '../world/quests';
import { makeDig, strike, clue, bonesLeft, digState, DIG } from '../core/dig';
import { fit, tablet, label, setLabel, runMenu, DialogBox, pump, typeBadge, hpBar, W, H, INK, AMBER, fmtTime, applyCamera, chip, popIn, DEEP, backButton, primary, ActiveMenus } from '../ui/ui';
import { crTex, crTexOf } from '../world/sprites';
import { ISLANDS, islandOf } from '../world/islands';
import type { Creature } from '../core/types';
/** True when a scientific name fits a small one-line box without being cut; otherwise callers show the genus alone. */
const fits = (s: string, w: number) => !fit(s, { size: 6.5, min: 6, w }).lines[0].endsWith('...');

type Obj = Phaser.GameObjects.GameObject;
const EVIDENCE: Record<string, [string, number]> = { 'Fossil evidence': ['FOSSIL', 0x2f6d3a], 'Strong inference': ['INFERRED', 0x7a4a2a], 'Contested hypothesis': ['CONTESTED', 0xc2392b] };

export class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }
  dlg!: DialogBox; data0: any; layer: Obj[] = [];
  create(data: any) {
    applyCamera(this);
    this.data0 = data; this.layer = []; this.dlg = new DialogBox(this, 500); pump(this, this.dlg);
    this.run().then(r => {
      const cb = data.onClose;
      if (r === '__title') { this.scene.stop(data.from); this.scene.stop(); this.scene.start('Title'); return; }
      if (r === '__loaded') { this.scene.stop(data.from); this.scene.stop(); this.scene.start('Overworld', { fromSave: true }); return; }
      this.world(true); this.scene.stop(); if (data.from) this.scene.resume(data.from); cb?.(r);
    });
  }
  private clear() { this.layer.forEach(o => o.destroy()); this.layer = []; }
  private keep<T extends Obj | Obj[]>(o: T): T { if (Array.isArray(o)) this.layer.push(...o); else this.layer.push(o); return o; }
  /** Full-screen page with a title bar. `sub` is a short note shown on the right of the bar. */
  /** On a tall phone view a full page hides the map, so the bands above and below it are plain; the small pause card lets it show. */
  private world(show: boolean) { const o = this.scene.get('Overworld'), b = this.scene.get('Battle'); if (!o || !(o.sys.isPaused() || o.sys.isActive())) return; if (show && (b?.sys.isPaused() || b?.sys.isActive())) return; o.sys.setVisible(show); }
  private backdrop(title: string, sub = '', titleW?: number, back = true) {
    this.clear(); this.world(false);
    const bg = this.keep(this.add.graphics().setDepth(90)); bg.fillStyle(DEEP, 1).fillRect(0, 0, W, H);
    for (let y = 22; y < H; y += 8) bg.fillStyle(0x264a32, 1).fillRect(0, y, W, 4);
    this.keep(tablet(this, 0, 0, W, 19, 0x5a3a22));
    const subW = sub ? Math.min(100, 8 + measureSub(sub)) : 0;
    const tx = back ? 33 : 8; if (back) this.keep(backButton(this, 4, 4, 230));
    this.keep(label(this, tx, 3.5, title, { light: true, size: 9.5, weight: 900, w: (titleW ?? W - 8 - subW) - tx, shadow: true }));
    if (sub) this.keep(label(this, W - 8, 4.5, sub, { light: true, size: 8, align: 'right', w: subW }));
  }
  private async say(s: string) { await this.dlg.say(s); this.dlg.hide(); }
  private async ask(q: string, yes = 'Yes', no = 'No') { await this.dlg.say(q, undefined, true); const v = await runMenu(this, [{ label: yes, value: true }, { label: no, value: false }], { x: 150, y: 70, w: 86, depth: 520 }); this.dlg.hide(); return !!v; }
  private waitBack() { return new Promise<void>(res => { const z = this.keep(this.add.zone(0, 0, W, H).setOrigin(0).setInteractive().setDepth(95)); let done = false; const f = () => { if (done) return; if (Input.consume('back') || Input.consume('confirm') || Input.consume('menu')) fin(); }; const fin = () => { done = true; this.events.off('update', f); res(); }; z.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, (p: Phaser.Input.Pointer) => { if (primary(p)) fin(); }); this.events.on('update', f); }); }
  private backHint(s = 'Click Back, right-click or press Esc to go back') { this.keep(label(this, W / 2, H - 9, s, { light: true, size: 7, align: 'center', shadow: true, depth: 120 }).setAlpha(0.8)); }

  async run(): Promise<any> {
    switch (this.data0.page) {
      case 'start': return this.startMenu();
      case 'party': return this.party(this.data0.mode ?? 'field');
      case 'bag': return this.bag(this.data0.mode ?? 'field');
      case 'options': return this.options();
      case 'shop': return this.shop(this.data0.stock);
      case 'archive': return this.archive();
      case 'pause': return this.battlePause();
      case 'dig': return this.dig();
    }
  }
  // ---------------- pause menu ----------------
  async startMenu() {
    let last = 0;
    for (;;) {
      this.clear(); this.world(true);
      const dim = this.keep(this.add.rectangle(0, 0, W, H, 0x000000, 0.35).setOrigin(0).setDepth(90)); popIn(this, [dim], 0, 120);
      const card = this.keep(tablet(this, 4, 4, 142, 84));
      const isle = islandOf(G.s.map);
      const t1 = this.keep(label(this, 11, 7, G.s.player.name, { size: 10, weight: 900, w: 128 }));
      const t2 = this.keep(label(this, 11, 19, `$${G.s.money}   ${fmtTime(G.s.playSeconds + Math.floor((Date.now() - G.sessionStart) / 1000))} played`, { size: 7.5, w: 128 }));
      const t3 = this.keep(label(this, 11, 29, `${isle ? isle.name : 'Strata Isles'}  ·  ${G.s.journal.caught.length}/${C.creatureList.length} caught`, { size: 7.5, w: 128 }));
      // Strata Seals: a socket for each of the twelve, filled as they are earned, and the next thing to do
      const t4 = this.keep(label(this, 11, 40, `Seals ${sealCount(G.s)}/${TRIAL_COUNT}`, { size: 7.5, weight: 900, w: 44 }));
      const sg = this.keep(this.add.graphics().setDepth(101)); for (let i = 1; i <= TRIAL_COUNT; i++) { const x = 60 + (i - 1) * 7, y = 45.5; sg.fillStyle(INK, 1).fillCircle(x, y, 2.8); sg.fillStyle(hasSeal(G.s, i) ? AMBER : 0xd8c8b0, 1).fillCircle(x, y, 2.1); }
      const t5 = this.keep(label(this, 11, 52, 'NEXT', { size: 6, weight: 900, color: 0x8a6a46 }));
      const t6 = this.keep(label(this, 11, 59, objective(G.s), { size: 7.5, min: 6, w: 128, lines: 3, h: 26 }));
      popIn(this, [card, t1, t2, t3, t4, sg, t5, t6], 3, 140);
      const items = [{ label: 'Field Journal', value: 'journal' }, { label: 'Party', value: 'party', disabled: !G.s.party.length }, { label: 'Bag', value: 'bag' }, { label: 'Island Map', value: 'map' }, { label: 'Quests', value: 'quests' },
        { label: 'Save Game', value: 'save' }, { label: 'Load Game', value: 'load' }, { label: 'Options', value: 'options' }, { label: 'Quit to Title', value: 'quit' }, { label: 'Resume', value: 'close' }];
      const v = await runMenu(this, items, { x: 150, y: 4, w: 86, start: last, depth: 200, rowH: 12 }); last = Math.max(0, items.findIndex(i => i.value === v));
      if (v == null || v === 'close') return;
      if (v === 'journal') await this.journal(); if (v === 'party') await this.party('field'); if (v === 'bag') await this.bag('field');
      if (v === 'quests') await this.quests();
      if (v === 'map') await this.islandMap(); if (v === 'save') await this.saveMenu(); if (v === 'options') await this.options();
      if (v === 'load') { const r = await this.loadMenu(); if (r) return '__loaded'; }
      if (v === 'quit') { if (await this.ask('Quit to the title screen? Anything since your last save will be lost.', 'Save and quit', 'Cancel')) { if (G.s.party.length) await saveGame(); return '__title'; } }
    }
  }
  /** The same menu in battle, minus the things the battle screen already has (Party, Bag) and loading or quitting.
   *  A save made here keeps your progress and your team as it is now; the fight itself is not stored. */
  async battlePause() {
    let last = 0;
    for (;;) {
      this.clear(); this.keep(this.add.rectangle(0, 0, W, H, 0x000000, 0.45).setOrigin(0).setDepth(90));
      this.keep(label(this, W / 2, 26, 'Paused', { light: true, size: 14, weight: 900, align: 'center', shadow: true }));
      const v = await runMenu(this, [{ label: 'Resume battle', value: 'close' }, { label: 'Field Journal', value: 'journal' }, { label: 'Island Map', value: 'map' }, { label: 'Save Game', value: 'save' }, { label: 'Options', value: 'options' }], { x: 70, y: 46, w: 100, depth: 200, start: last });
      last = Math.max(0, ['close', 'journal', 'map', 'save', 'options'].indexOf(v as string));
      if (v == null || v === 'close') return;
      if (v === 'journal') await this.journal(); if (v === 'map') await this.islandMap(); if (v === 'save') await this.saveMenu(); if (v === 'options') await this.options();
    }
  }
  // ---------------- party ----------------
  async party(mode: 'field' | 'battle' | 'pick'): Promise<number | null> {
    let cur = 0;
    for (;;) {
      const canBack = mode !== 'battle' || this.data0.cancel !== false;
      this.backdrop(mode === 'battle' ? 'Choose a creature' : mode === 'pick' ? 'Use on which creature?' : 'Party', `${G.s.party.length}/6`, undefined, canBack);
      const P = G.s.party;
      P.forEach((c, i) => {
        const y = 21 + i * 22.5, def = C.creatures[c.species], mx = maxHp(C, c);
        this.keep(tablet(this, 2, y, 236, 22, c.hp <= 0 ? 0xd8c8b0 : 0xf6ecd4, 100));
        this.keep(chip(this, 22, y + 3, 26, 16, 0xcfe3e8, 1, 101));
        const im = this.keep(this.add.image(35, y + 19, ...crTexOf(this, c, true)).setOrigin(0.5, 1).setDepth(102)); im.setScale(Math.min(16 / im.height, 26 / im.width));
        this.keep(label(this, 52, y + 1.6, starName(C, c), { size: 8.5, min: 6, weight: 900, w: 80 }));
        this.keep(label(this, 52, y + 11.2, `Lv ${c.level}  ${def.stages[stageIndex(def, c.level)].name}`, { size: 7, w: 80 })).setAlpha(0.75);
        const g = this.keep(this.add.graphics().setDepth(102)); hpBar(g, 150, y + 5.2, 62, c.hp / mx);
        this.keep(label(this, 136, y + 2.8, 'HP', { size: 6.5, weight: 900, color: 0xc2392b }));
        this.keep(label(this, 232, y + 10, `${c.hp}/${mx}`, { size: 7.5, align: 'right', w: 48 }));
        if (c.status) this.keep(label(this, 136, y + 10.2, c.status, { size: 7, color: 0xa03a2a, w: 46 }));
        else if (mode === 'battle' && [this.data0.active].flat().includes(i)) this.keep(label(this, 136, y + 10.2, 'in battle', { size: 7, w: 46 })).setAlpha(0.6);
      });
      const v = await runMenu(this, P.map((_c, i) => ({ label: '', value: i })), { x: 0, y: 21, w: 22, hitW: W, rowH: 22.5, start: cur, depth: 200, frame: false, cancel: canBack });
      if (v == null) return null; cur = v;
      if (mode === 'pick') return v; // 1.0: choosing who gets an item is one click
      const c = P[v];
      const opts = mode === 'battle' ? [{ label: 'Send out', value: 'send', disabled: c.hp <= 0 || [this.data0.active].flat().includes(v) }, { label: 'Summary', value: 'sum' }, { label: 'Cancel', value: 'x' }]
        : [{ label: 'Summary', value: 'sum' }, { label: 'Move up', value: 'up', disabled: v === 0 }, { label: 'Make leader', value: 'lead', disabled: v === 0 }, ...(c.held && C.items[c.held] ? [{ label: `Take ${C.items[c.held].name}`, value: 'take' }] : []), { label: 'Cancel', value: 'x' }];
      const a = await runMenu(this, opts, { x: c.held ? 116 : 146, y: c.held ? 76 : 88, w: c.held ? 120 : 90, depth: 220 });
      if (a === 'take' && c.held) { giveItem(c.held, 1); const nm = C.items[c.held].name; delete c.held; Audio.sfxPlay('confirm'); await this.say(`The ${nm} went back in the Bag.`); }
      if (a === 'send') return v;
      if (a === 'sum') await this.summary(c);
      if (a === 'up') { [P[v - 1], P[v]] = [P[v], P[v - 1]]; cur = v - 1; }
      if (a === 'lead') { P.unshift(P.splice(v, 1)[0]); cur = 0; }
    }
  }
  async summary(c: Creature) {
    let tab = 0;
    for (;;) {
      const def = C.creatures[c.species], st = stageIndex(def, c.level), stage = def.stages[st];
      this.backdrop(`${nameOf(C, c)}`, '', 138);
      if (tab === 0) {
        this.keep(tablet(this, 2, 21, 92, 88, 0xdfe9c9)); const im = this.keep(this.add.image(48, 96, ...crTexOf(this, c)).setOrigin(0.5, 1).setDepth(105)); im.setScale(Math.min(1, 80 / im.width, 58 / im.height));
        this.keep(label(this, 48, 96.5, c.nickname ? def.commonName : fits(sciName(def), 86) ? sciName(def) : def.genus, { size: 6.5, min: 6, align: 'center', w: 86, depth: 106 })).setAlpha(0.8);
        def.types.forEach((t, i) => this.keep(typeBadge(this, 5 + i * 43, 25, t, 110, 41)));
        this.keep(tablet(this, 96, 21, 142, 88));
        const stats: [string, string][] = [['Vitality', 'hp'], ['Attack', 'atk'], ['Defense', 'def'], ['Instinct', 'ins'], ['Resilience', 'res'], ['Speed', 'spd']];
        stats.forEach(([n, k], i) => { const y = 25 + i * 11; this.keep(label(this, 102, y, n, { size: 8, w: 60 })); const v = k === 'hp' ? `${c.hp}/${maxHp(C, c)}` : String(calcStat(C, def, c.level, k as any)); this.keep(label(this, 232, y, v, { size: 8, weight: 900, align: 'right', w: 50 }));
          const g = this.keep(this.add.graphics().setDepth(101)); const bv = def.baseStats[k as 'hp']; g.fillStyle(INK, 0.15).fillRoundedRect(158, y + 4, 40, 3, 1.5).fillStyle(bv >= 90 ? 0x3c9a4a : bv >= 60 ? AMBER : 0xb05a3a, 1).fillRoundedRect(158, y + 4, 40 * Math.min(1, bv / 130), 3, 1.5); });
        const nxt = xpForLevel(def.growthRate, c.level + 1) - c.xp; this.keep(label(this, 102, 92, `Lv ${c.level} ${stage.name}. Next level: ${nxt} XP`, { size: 7.5, w: 130 })).setAlpha(0.8);
        const tr = C.traits[def.trait]; this.keep(tablet(this, 2, 110, 236, 49));
        this.keep(label(this, 8, 113, `Ability: ${tr.name}`, { size: 8.5, weight: 900, w: 224 }));
        this.keep(label(this, 8, 124, tr.description, { size: 7.5, w: 224, lines: 2, h: 20 }));
        const nextStage = def.stages[st + 1]; this.keep(label(this, 8, 146, nextStage ? `Grows into a ${nextStage.name} at Lv ${nextStage.minLevel}` : 'Fully grown', { size: 7.5, w: 118 })).setAlpha(0.7);
        this.keep(label(this, 232, 146, `Met at Lv ${c.metLevel}, ${islandOf(c.metMap)?.name ?? 'Marrow Creek'}`, { size: 7.5, w: 100, align: 'right' })).setAlpha(0.7);
      } else {
        this.keep(tablet(this, 2, 21, 236, 138));
        c.moves.forEach((m, i) => { const d = C.moves[m.id]; const y = 25 + i * 33.4;
          this.keep(label(this, 8, y, d.name, { size: 8.5, weight: 900, w: 72 })); this.keep(typeBadge(this, 82, y + 0.5, d.type, 110, 41));
          this.keep(label(this, 232, y + 0.8, `${catWord(d.category)}${d.category !== 'Display' ? `  Pow ${d.power}` : ''}  Acc ${d.accuracy}  SP ${m.sp}/${d.stamina}`, { size: 7, min: 6, w: 100, align: 'right' })).setAlpha(0.85);
          this.keep(label(this, 8, y + 11, (moveBlurb(d) ? moveBlurb(d) + '. ' : '') + d.note, { size: 7, min: 6, w: 224, lines: 2, h: 19 })).setAlpha(0.75); });
      }
      const v = await runMenu(this, [{ label: 'Stats', value: 0 }, { label: 'Moves', value: 1 }], { x: 140, y: 1, w: 98, cols: 2, rowH: 17, start: tab, depth: 210, frame: false, grid: true, light: true, size: 8 });
      if (v == null) return; tab = v;
    }
  }
  // ---------------- journal ----------------
  async journal() {
    let cur = Math.max(0, C.creatureList.findIndex(d => G.s.journal.seen.includes(d.id)));
    for (;;) {
      this.backdrop('Field Journal', `Seen ${G.s.journal.seen.length}  Caught ${G.s.journal.caught.length}  of ${C.creatureList.length}`);
      const items = C.creatureList.map(d => { const seen = G.s.journal.seen.includes(d.id), caught = G.s.journal.caught.includes(d.id); return { label: `${String(d.number).padStart(3, '0')}  ${seen ? d.commonName : '???'}`, right: caught ? '●' : '', value: d.id, disabled: !seen }; });
      this.keep(tablet(this, 140, 21, 98, 138, 0xdfe9c9));
      const pic = this.keep(this.add.image(189, 120, '__DEFAULT').setOrigin(0.5, 1).setDepth(150).setVisible(false));
      const where = this.keep(label(this, 189, 122, '', { size: 7.5, align: 'center', w: 90, lines: 2, h: 20, depth: 151 }));
      const sci = this.keep(label(this, 189, 35.5, '', { size: 6.5, min: 6, align: 'center', w: 90, depth: 151 })).setAlpha(0.8);
      const nm = this.keep(label(this, 189, 25, '', { size: 9, weight: 900, align: 'center', w: 90, depth: 151 }));
      this.keep(label(this, 189, 146, '● = caught', { size: 7, align: 'center', depth: 151 })).setAlpha(0.7);
      const upd = (i: number) => { const d = C.creatureList[i]; const isle = ISLANDS.find(s => s.id === d.island);
        if (G.s.journal.seen.includes(d.id)) { pic.setTexture(...crTex(d.id, d.stages.length - 1)).setVisible(true); pic.setScale(Math.min(1, 88 / pic.width, 72 / pic.height)); setLabel(nm, d.commonName); setLabel(sci, fits(sciName(d), 90) ? sciName(d) : d.genus); setLabel(where, `${livedText(d).era}\n${isle?.name ?? ''}`); }
        else { pic.setVisible(false); setLabel(nm, '???'); setLabel(sci, ''); setLabel(where, `Not seen yet.\nLook on ${isle?.name ?? 'the islands'}.`); } };
      upd(cur);
      const v = await runMenu(this, items, { x: 2, y: 21, w: 136, maxRows: 10, rowH: 13.2, start: cur, depth: 200, size: 8.5, onMove: i => { cur = i; upd(i); } });
      if (v == null) return;
      cur = C.creatureList.findIndex(d => d.id === v); await this.journalEntry(v);
    }
  }
  async journalEntry(id: string) {
    let tab = 0;
    for (;;) {
      const d = C.creatures[id], caught = G.s.journal.caught.includes(id);
      this.backdrop(`#${String(d.number).padStart(3, '0')}`, '', 70); const lived = livedText(d);
      if (tab === 0) {
        this.keep(tablet(this, 2, 21, 92, 92, 0xcfe3e8)); const im = this.keep(this.add.image(48, 110, ...crTex(id, d.stages.length - 1)).setOrigin(0.5, 1).setDepth(105)); im.setScale(Math.min(1, 84 / im.width, 70 / im.height));
        d.types.forEach((t, i) => this.keep(typeBadge(this, 5 + i * 43, 25, t, 110, 41)));
        if (d.contested) { this.keep(tablet(this, 37, 37, 54, 11, 0xc2392b, 106)); this.keep(label(this, 64, 38.5, 'CONTESTED', { size: 6.5, weight: 900, color: 0xffffff, align: 'center', w: 50, depth: 107 })); }
        this.keep(tablet(this, 96, 21, 142, 92));
        // everyday name large, scientific name smaller underneath
        this.keep(label(this, 102, 23.5, d.commonName, { size: 10, weight: 900, w: 130 }));
        this.keep(label(this, 102, 35, sciName(d), { size: 7, min: 6, w: 130 })).setAlpha(0.75);
        const key = (x: number, y: number, k: string) => this.keep(label(this, x, y, k, { size: 6, weight: 900, color: 0x8a6a46 }));
        key(102, 44.5, 'Lived'); if (lived.note) this.keep(label(this, 232, 44.5, lived.note, { size: 6, align: 'right', w: 104, color: 0x8a6a46 }));
        this.keep(label(this, 102, 51.5, `${lived.era}\n${lived.span}`, { size: 7, min: 6, w: 130, lines: 2, h: 17 }));
        key(102, 69.5, 'Group'); this.keep(label(this, 102, 76.5, d.clade, { size: 7, min: 6, w: 130, lines: 2, h: 17 }));
        key(102, 94.5, 'Diet'); this.keep(label(this, 102, 101.5, d.diet, { size: 7, min: 6, w: 130 }));
        this.keep(tablet(this, 0, 114, W, 46, 0xfff8e6));
        key(7, 117.5, 'Found in'); this.keep(label(this, 40, 117, d.formation, { size: 7, min: 6, w: 193, lines: 2, h: 17 }));
        key(7, 137.5, 'Size'); this.keep(label(this, 40, 137, `${d.length}, ${d.mass}`, { size: 7, min: 6, w: 193, lines: 2, h: 17 }));
      } else if (tab === 1) {
        this.keep(tablet(this, 0, 21, W, 139, 0xfff8e6)); let y = 24;
        this.keep(label(this, 7, y, 'Name means', { size: 6, weight: 900, color: 0x8a6a46 })); y += 6.5;
        y += this.keep(label(this, 7, y, `"${d.nameMeaning}"`, { size: 8, w: 226, lines: 2, h: 20 })).height + 2;
        if (!caught) this.keep(label(this, 7, y, 'Catch one to unlock its field notes.', { size: 8, w: 226, lines: 2, h: 20 }));
        else {
          this.keep(label(this, 7, y, 'Field notes', { size: 6, weight: 900, color: 0x8a6a46 })); y += 6.5;
          y += this.keep(label(this, 7, y, d.fact, { size: 8, min: 6.5, w: 226, lines: 5, h: d.contested ? 40 : 60 })).height + 3;
          if (d.contested) { this.keep(tablet(this, 5, y, 54, 11, 0xc2392b, 106)); this.keep(label(this, 32, y + 1.5, 'CONTESTED', { size: 6.5, weight: 900, color: 0xffffff, align: 'center', w: 50, depth: 107 })); y += 12.5;
            this.keep(label(this, 7, y, d.contested, { size: 7.5, min: 6.5, w: 226, lines: 5, h: 145 - y })); }
        }
        this.keep(label(this, 7, 147.5, `Stages: ${caught ? d.stages.map(s => s.name).join(' > ') : '?'}`, { size: 6.8, w: 226 })).setAlpha(0.7);
      } else if (tab === 2) {
        this.keep(tablet(this, 0, 21, W, 139)); let y = 25;
        const tr = C.traits[d.trait];
        this.keep(label(this, 7, y, `Ability: ${tr.name}`, { size: 8, weight: 900, w: 226 })); y += 10;
        y += this.keep(label(this, 7, y, tr.description, { size: 7, w: 226, lines: 2, h: 18 })).setAlpha(0.8).height + 1; const step = Math.min(11, (153 - y) / d.learnset.length);
        for (const l of d.learnset) {
                    const m = C.moves[l.move]; const [tag, col] = EVIDENCE[m.evidence] ?? ['', INK];
          this.keep(label(this, 7, y, `Lv ${l.level}`, { size: 7, w: 24 })).setAlpha(0.7);
          this.keep(label(this, 32, y, m.name, { size: 7.5, weight: 900, w: 92 }));
          this.keep(typeBadge(this, 126, y + 0.2, m.type, 110, 41));
          this.keep(label(this, 233, y, tag, { size: 6.5, weight: 900, color: col, align: 'right', w: 66 })); y += step;
        }
      } else {
        this.keep(tablet(this, 0, 21, W, 139)); let y = 25;
        const ids = [...new Set([...d.sourceIds, ...d.learnset.flatMap(l => C.moves[l.move].sourceIds)])];
        // every citation in full; the type shrinks a step when an animal has many, and anything still left over is counted on the last line
        const size = ids.length > 4 ? 6 : ids.length > 3 ? 6.5 : 7; let shown = 0;
        for (const s of ids) { const t = label(this, 7, y, C.sources[s] ?? s, { size, min: 6, w: 226, lines: 5, h: 46 }); if (y + t.height > (shown < ids.length - 1 ? 148 : 157)) { t.destroy(); break; } this.keep(t); y += t.height + 2.5; shown++; }
        if (shown < ids.length) this.keep(label(this, 7, 149.5, `and ${ids.length - shown} more in the game's source list`, { size: 6.5, w: 226 })).setAlpha(0.7);
      }
      const v = await runMenu(this, ['Info', 'Notes', 'Moves', 'Sources'].map((t, i) => ({ label: t, value: i })), { x: 74, y: 1, w: 164, cols: 4, rowH: 17, start: tab, depth: 210, frame: false, grid: true, light: true, size: 8 });
      if (v == null) return; tab = v;
    }
  }
  // ---------------- bag ----------------
  async bag(mode: 'field' | 'battle'): Promise<any> {
    let cur = 0;
    for (;;) {
      this.backdrop(mode === 'battle' ? 'Bag: use what?' : 'Bag', `$${G.s.money}`);
      const ids = Object.keys(G.s.bag).filter(k => G.s.bag[k] > 0 && C.items[k]);
      if (!ids.length) { await this.say('Your bag is empty. The Outfitter Post at any Ranger Camp sells supplies.'); return null; }
      this.keep(tablet(this, 0, 117, W, 43));
      const info = this.keep(label(this, 7, 121, '', { size: 8, w: 226, lines: 3, h: 34, depth: 110 }));
      const show = (i: number) => { const it = C.items[ids[i]]; if (it) setLabel(info, it.description); };
      show(Math.min(cur, ids.length - 1));
      const v = await runMenu(this, ids.map(id => ({ label: C.items[id].name, right: `x${G.s.bag[id]}`, value: id })), { x: 2, y: 21, w: 236, maxRows: 7, start: cur, depth: 200, onMove: i => { cur = i; show(i); } });
      if (v == null) return null;
      const it = C.items[v];
      if (it.kind === 'capsule') { if (mode === 'battle') { if (!this.data0.wild) { await this.say("You can't use nets on a trainer's creature."); continue; } return { itemId: v }; } await this.say('Throw nets during a wild encounter: choose Bag in battle.'); continue; }
      if (it.kind === 'fossil' || it.kind === 'trophy') { await this.say(it.kind === 'fossil' ? 'Take it to Assistant Ravi at the Marrow Creek Field Station. He can wake what sleeps inside.' : it.description); continue; }
      if (it.kind === 'repel') { if (mode === 'battle') { await this.say('Light it on the trail, not in a battle.'); continue; } if ((G.s.repel ?? 0) > 0) { await this.say(`Smoke is still burning: ${G.s.repel} steps left.`); continue; } G.s.bag[v]--; G.s.repel = it.steps ?? 200; Audio.sfxPlay('confirm'); await this.say(`The ${it.name} smoulders. No wild organisms for ${G.s.repel} steps.`); continue; }
      if (it.kind === 'held') { if (mode === 'battle') { await this.say('Give held items from the Bag outside battle.'); continue; } const t = await this.party('pick'); if (t == null) continue; const c = G.s.party[t]; const was = c.held; if (was === v) { await this.say(`${nameOf(C, c)} already holds one.`); continue; } if (was) giveItem(was, 1); c.held = v; G.s.bag[v]--; Audio.sfxPlay('confirm'); await this.say(was ? `${nameOf(C, c)} swapped its ${C.items[was].name} for the ${it.name}.` : `${nameOf(C, c)} now holds the ${it.name}.`); continue; }
      if (it.kind === 'rod') { await this.say('Stand at the edge of any water, face it and press A (or click the water) to cast your best rod.'); continue; }
      const t = await this.party('pick');
      if (t == null) continue;
      if (mode === 'battle') return { itemId: v, target: t };
      const c = G.s.party[t];
      if (it.kind === 'heal' || it.kind === 'revive') { const msg = useItemOn(C, it, c); if (!msg) { await this.say('It would have no effect.'); continue; } G.s.bag[v]--; Audio.sfxPlay('heal'); await this.say(msg); }
      if (it.kind === 'cure') { if (!c.status) { await this.say('It would have no effect.'); continue; } c.status = null; c.sleepTurns = 0; G.s.bag[v]--; Audio.sfxPlay('heal'); await this.say(`${nameOf(C, c)} is back to normal.`); }
    }
  }
  // ---------------- shop ----------------
  async shop(stock: string[]) {
    let cur = 0;
    for (;;) {
      this.backdrop('Outfitter Post', `Funds $${G.s.money}`);
      this.keep(tablet(this, 0, 117, W, 43)); const info = this.keep(label(this, 7, 121, '', { size: 8, w: 226, lines: 3, h: 34, depth: 110 }));
      const show = (i: number) => { const it = C.items[stock[i]]; setLabel(info, `${it.description}  You have ${G.s.bag[it.id] ?? 0}.`); }; show(cur);
      const v = await runMenu(this, stock.map(id => ({ label: C.items[id].name, right: C.items[id].kind === 'rod' && (G.s.bag[id] ?? 0) > 0 ? 'Owned' : `$${C.items[id].price}`, value: id })), { x: 2, y: 21, w: 236, depth: 200, start: cur, maxRows: 7, onMove: i => { cur = i; show(i); } });
      if (v == null) return;
      const it = C.items[v]; const maxN = Math.min(99, Math.floor(G.s.money / it.price));
      if (it.kind === 'rod') { // a rod is bought once
        if ((G.s.bag[v] ?? 0) > 0) { await this.say(`You already own the ${it.name}.`); continue; }
        if (maxN < 1) { await this.say("You don't have enough funds."); continue; }
        const ok = await runMenu(this, [{ label: 'Buy it', right: `$${it.price}`, value: 1 }, { label: 'Cancel', right: '', value: 0 }], { x: 136, y: 62, w: 100, depth: 220 });
        if (!ok) continue; G.s.money -= it.price; giveItem(v, 1); Audio.sfxPlay('confirm'); await this.say(`You bought the ${it.name}. Face any water and press A to fish.`); continue; }
      if (maxN < 1) { await this.say("You don't have enough funds."); continue; }
      const n = await runMenu(this, [1, 5, 10].filter(k => k <= maxN).map(k => ({ label: `Buy ${k}`, right: `$${k * it.price}`, value: k })).concat([{ label: 'Cancel', right: '', value: 0 }]), { x: 136, y: 62, w: 100, depth: 220 });
      if (!n) continue; G.s.money -= n * it.price; giveItem(v, n); Audio.sfxPlay('confirm'); await this.say(`You bought ${n} ${it.name}${n > 1 ? 's' : ''}.`);
    }
  }
  // ---------------- archive ----------------
  async archive() {
    for (;;) {
      this.backdrop('Organism Storage', `${G.s.archive.length} stored`);
      this.keep(label(this, 8, 26, 'Organisms you catch while your team is full wait here, fully rested. Swap them in and out at any healing post.', { light: true, size: 7.5, w: 224, lines: 2, h: 20 }));
      const full = G.s.party.length >= 6, none = !G.s.archive.length;
      const a = await runMenu(this, [{ label: 'Take out an organism', value: 'w', disabled: none || full }, { label: 'Store an organism', value: 'd', disabled: G.s.party.length <= 1 }, { label: 'Swap one for one', value: 's', disabled: none }], { x: 2, y: 48, w: 236, depth: 200 });
      if (a == null) return;
      const row = (c: typeof G.s.party[0], i: number) => ({ label: starName(C, c), right: `Lv ${c.level}`, value: i });
      const from = a === 'd' ? G.s.party : G.s.archive;
      this.backdrop('Organism Storage', a === 'd' ? 'Store which one?' : 'Take out which one?');
      const i = await runMenu(this, from.map(row), { x: 2, y: 21, w: 236, maxRows: 8, depth: 210 });
      if (i == null) continue;
      if (a === 'w') G.s.party.push(...G.s.archive.splice(i, 1));
      else if (a === 'd') { if (G.s.party.filter((c, k) => k !== i && c.hp > 0).length === 0) { await this.say('You need at least one organism that can still battle.'); continue; } const c = G.s.party.splice(i, 1)[0]; healFull(C, c); G.s.archive.push(c); }
      else { this.backdrop('Organism Storage', 'Swap with whom?'); const j = await runMenu(this, G.s.party.map(row), { x: 2, y: 21, w: 236, maxRows: 8, depth: 210 }); if (j == null) continue;
        const out = G.s.party[j]; healFull(C, out); G.s.party[j] = G.s.archive[i]; G.s.archive[i] = out; }
      Audio.sfxPlay('confirm');
    }
  }
  // ---------------- quest log (1.6) ----------------
  async quests() {
    const all = buildQuests(C.zones, C.creatures); let cur = 0;
    for (;;) {
      const known = all.filter(q => G.s.flags[qFlag(q, 'on')] || G.s.flags[qFlag(q, 'done')]), done = all.filter(q => G.s.flags[qFlag(q, 'done')]).length;
      this.backdrop('Quests', `Done ${done} of ${all.length}`);
      if (!known.length) { await this.say('No quests yet. Talk to people along the trails. Every trail has two who need a hand.'); return; }
      this.keep(tablet(this, 0, 117, W, 43)); const info = this.keep(label(this, 7, 121, '', { size: 8, w: 226, lines: 3, h: 34, depth: 110, plain: true }));
      const show = (i: number) => { const q = known[i]; if (q) setLabel(info, G.s.flags[qFlag(q, 'done')] ? `Done. ${q.giver} on ${q.place} was grateful.` : q.kind === 'fetch' && G.s.flags[qFlag(q, 'got')] ? `You have the pack. Take it back to ${q.giver} on ${q.place}.` : q.hint); }; show(Math.min(cur, known.length - 1));
      const v = await runMenu(this, known.map((q, i) => ({ label: q.title, right: G.s.flags[qFlag(q, 'done')] ? 'Done' : 'Open', value: i })), { x: 2, y: 21, w: 236, maxRows: 7, start: Math.min(cur, known.length - 1), depth: 200, onMove: i => { cur = i; show(i); } });
      if (v == null) return; cur = v;
    }
  }
  // ---------------- fossil dig (1.5) ----------------
  /** The dig puzzle: open squares with a limited number of pick strikes. A number counts the fossil pieces touching that square. */
  async dig(): Promise<{ won: boolean; spare: number }> {
    const d = makeDig(G.rng); this.data0.dig = d; let cur = 0; const X = 32, Y = 36, CW = 28, RH = 19, D0 = 200;
    for (;;) {
      const st = digState(d);
      this.backdrop('Fossil Dig', `Picks ${d.picks}   Pieces ${DIG.bones - bonesLeft(d)}/${DIG.bones}`);
      this.keep(label(this, W / 2, 22, 'A number counts the fossil pieces touching that square.', { light: true, size: 7.5, align: 'center', w: 232, shadow: true, plain: true }));
      const g = this.keep(this.add.graphics().setDepth(D0 + 0.5));
      for (let i = 0; i < d.open.length; i++) { const x = X + 4 + (i % d.cols) * CW + 0.8, y = Y + 4 + Math.floor(i / d.cols) * RH + 0.8, w = CW - 1.6, h = RH - 1.6; const show = d.open[i] || (st !== 'play' && d.bone[i]);
        if (!show) { g.fillStyle(0x6f6a62, 1).fillRoundedRect(x, y, w, h, 2); g.fillStyle(0x8d877c, 1).fillRoundedRect(x, y, w, h - 2.2, 2); g.fillStyle(0x5a554e, 0.8).fillRect(x + 5 + (i * 7) % 11, y + 4 + (i * 5) % 7, 4.5, 0.8).fillRect(x + 12 - (i * 3) % 8, y + 10 - (i % 3), 0.8, 3.4); }
        else if (d.bone[i]) { g.fillStyle(d.open[i] ? 0xd9b77c : 0x9a8468, 1).fillRoundedRect(x, y, w, h, 2); const cx = x + w / 2, cy = y + h / 2; g.fillStyle(0x7a6444, 1).fillRoundedRect(cx - 8, cy - 2.2, 16, 4.4, 2); g.fillStyle(0xfbf3dc, 1).fillRoundedRect(cx - 7.4, cy - 1.6, 14.8, 3.2, 1.5).fillCircle(cx - 7.4, cy - 1.9, 2).fillCircle(cx - 7.4, cy + 1.9, 2).fillCircle(cx + 7.4, cy - 1.9, 2).fillCircle(cx + 7.4, cy + 1.9, 2); }
        else { g.fillStyle(0x3a2d20, 1).fillRoundedRect(x, y, w, h, 2); g.fillStyle(0x4d3c2b, 1).fillRoundedRect(x + 0.8, y + 0.8, w - 1.6, h - 1.6, 1.5); } }
      if (st !== 'play') {
        this.keep(tablet(this, X, Y, CW * d.cols + 8, RH * d.rows + 9, undefined, D0));
        if (st === 'won') { Audio.sfxPlay('caught'); await this.say(d.picks >= 4 ? `The whole fossil, with ${d.picks} picks to spare. Clean work!` : 'The whole fossil is free!'); return { won: true, spare: d.picks }; }
        Audio.sfxPlay('bump'); await this.say('Your picks are worn out. The fossil is still in the rock.');
        return { won: false, spare: 0 };
      }
      const v = await runMenu(this, d.open.map((o, i) => ({ label: o && !d.bone[i] ? (clue(d, i) ? String(clue(d, i)) : '') : '', value: i })), { x: X, y: Y, w: CW * d.cols + 8, cols: d.cols, rowH: RH, grid: true, start: cur, depth: D0, plain: true, size: 10, anim: false, light: false });
      if (v == null) { if (await this.ask('Stop digging? You can come back to this spot.', 'Stop', 'Keep digging')) return { won: false, spare: 0 }; continue; }
      cur = v; const r = strike(d, v); if (!r) { Audio.sfxPlay('bump'); continue; } const found = r === 'bone'; Audio.sfxPlay(found ? 'confirm' : 'hit');
    }
  }
  // ---------------- map ----------------
  async islandMap() {
    this.backdrop('The Strata Isles', `Seals ${sealCount(G.s)}/${TRIAL_COUNT}`);
    const g = this.keep(this.add.graphics().setDepth(100)); g.fillStyle(0x2f6f9a).fillRect(0, 19, W, 141);
    for (let i = 0; i < 40; i++) g.fillStyle(0x3d82be, 0.6).fillRoundedRect((i * 53) % W, 24 + ((i * 37) % 130), 10, 1, 0.5);
    const here = islandOf(G.s.map);
    let selIdx = Math.max(0, ISLANDS.findIndex(i => i.id === here?.id));
    this.keep(tablet(this, 0, 139, W, 21, 0xf6ecd4, 101)); const info = this.keep(label(this, W / 2, 141.5, '', { size: 7.5, min: 6, align: 'center', w: 228, lines: 2, h: 17, depth: 102 }));
    const mark = this.keep(this.add.graphics().setDepth(103));
    for (const isle of ISLANDS) {
      const { mx: x, my: y } = isle; const visited = !!G.s.flags['visited:' + isle.id] || isle.id === 'marrow';
      g.fillStyle(0xe8d29a).fillEllipse(x, y, 30, 16); g.fillStyle(visited ? isle.color : 0x8a7e64).fillEllipse(x, y - 1, 24, 11);
      this.keep(label(this, x, y + 8, isle.name, { light: true, size: 6.5, align: 'center', shadow: true, depth: 101 }));
      // one socket per Strata Trial on this island, filled when its Seal is held
      const ts = TRIALS.filter(t => t.island === isle.id); ts.forEach((t, k) => { const sx = x + (k - (ts.length - 1) / 2) * 8, sy = y - 12; g.fillStyle(INK, 1).fillCircle(sx, sy, 3.2); g.fillStyle(hasSeal(G.s, t.n) ? AMBER : 0x6f7f8a, 1).fillCircle(sx, sy, 2.4); if (hasSeal(G.s, t.n)) g.fillStyle(0xfff2c0, 1).fillCircle(sx - 0.8, sy - 0.8, 0.8); });
    }
    const sel = (i: number) => { const isle = ISLANDS[i]; const caught = C.creatureList.filter(d => d.island === isle.id && G.s.journal.caught.includes(d.id)).length; const total = C.creatureList.filter(d => d.island === isle.id).length;
      const ts = TRIALS.filter(t => t.island === isle.id), held = ts.filter(t => hasSeal(G.s, t.n));
      setLabel(info, `${isle.name}: ${isle.era}, Lv ${isle.levels}. Caught ${caught}/${total}. ${held.length === ts.length ? `Seal${ts.length > 1 ? 's' : ''} earned: ${held.map(t => t.seal.replace(' Seal', '')).join(', ')}.` : ferryOpen(G.s, isle.id) ? `Seals ${held.length}/${ts.length}: next, the ${ts.find(t => !hasSeal(G.s, t.n))!.seal}.` : `Ferry locked. ${ferryLockText(isle.id)}.`}`); mark.clear().lineStyle(1, 0xffffff, 1).strokeEllipse(isle.mx, isle.my, 34, 19);
      if (here?.id === isle.id) mark.fillStyle(0xe0483a, 1).fillCircle(isle.mx, isle.my - 2, 2.2); };
    sel(selIdx);
    await new Promise<void>(res => { const f = () => { if (Input.pressed('right') || Input.pressed('down')) { selIdx = (selIdx + 1) % ISLANDS.length; sel(selIdx); Audio.sfxPlay('select'); } if (Input.pressed('left') || Input.pressed('up')) { selIdx = (selIdx + ISLANDS.length - 1) % ISLANDS.length; sel(selIdx); Audio.sfxPlay('select'); } if (Input.consume('back') || Input.consume('confirm') || Input.consume('menu')) { this.events.off('update', f); res(); } }; this.events.on('update', f);
      const z = this.keep(this.add.zone(0, 0, W, H).setOrigin(0).setInteractive().setDepth(95)); z.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, (p: Phaser.Input.Pointer) => { if (!primary(p)) return; const k = ISLANDS.findIndex(i => Math.hypot(p.worldX - i.mx, p.worldY - i.my) < 18); if (k >= 0) { selIdx = k; sel(k); Audio.sfxPlay('select'); } }); });
  }
  // ---------------- save / load ----------------
  private slotLine(s: Awaited<ReturnType<typeof listSlots>>[number], i: number) { return s ? `Slot ${i + 1}: ${s.player.name}` : `Slot ${i + 1}: empty`; }
  private slotRight(s: Awaited<ReturnType<typeof listSlots>>[number]) { return s ? `${s.journal.caught.length} caught, ${fmtTime(s.playSeconds)}` : ''; }
  async saveMenu() {
    for (;;) {
      const slots = await listSlots();
      this.backdrop('Save Game', `Playing in slot ${G.slot + 1}`);
      const items = [...slots.map((s, i) => ({ label: `Save to ${this.slotLine(s, i)}`, right: i === G.slot ? 'current' : this.slotRight(s), value: 'slot' + i })), { label: 'Move this save to another device', value: 'move' }];
      this.keep(label(this, 8, 112, 'Saving to another slot makes a copy and switches you to that slot. To play on another phone or computer, use the save code.', { light: true, size: 7.5, w: 224, lines: 4, h: 40 }));
      const v = await runMenu(this, items, { x: 2, y: 21, w: 236, depth: 200 });
      if (v == null) return;
      if (v.startsWith('slot')) { const i = +v.slice(4); if (slots[i] && i !== G.slot && !(await this.ask(`Slot ${i + 1} has ${slots[i]!.player.name}'s game. Replace it with this one?`, 'Replace', 'Cancel'))) continue; G.slot = i; await saveGame(); Audio.sfxPlay('save'); await this.say(`Saved to slot ${i + 1}.`); }
      if (v === 'move') await this.moveSave();
      if (v === 'export') { downloadText(`fossil-safari-${G.s.player.name}.json`, exportSave(G.s)); await this.say('Save file exported. Check your downloads.'); }
      if (v === 'import') { const t = await pickTextFile(); if (!t) continue; try { const s = repair(importSave(t)); G.save = s; await saveGame(); await this.say(`Imported ${s.player.name}'s save into slot ${G.slot + 1}. Use Load Game to play it.`); } catch (e: any) { await this.say('That file could not be read: ' + e.message); } }
    }
  }
  /** 2.3: carry the save to another device, by code (copy and paste) or by file. */
  async moveSave() {
    for (;;) {
      this.backdrop('Move Your Save', `Slot ${G.slot + 1}`);
      this.keep(label(this, 8, 96, 'A save code is your whole game as text. Copy it here, send it to yourself, and enter it on the other device from the title screen or this page.', { light: true, size: 7.5, w: 224, lines: 5, h: 50 }));
      const v = await runMenu(this, [{ label: 'Copy my save code', value: 'copy' }, { label: 'Enter a save code', value: 'enter' }, { label: 'Export save to a file', value: 'export' }, { label: 'Import save from a file', value: 'import' }], { x: 2, y: 21, w: 236, depth: 200 });
      if (v == null) return;
      if (v === 'copy') { await saveGame(); const code = await encodeSaveCode(G.s); await codeDialog({ title: 'Your save code', note: 'Copy this code and send it to yourself. On the other device choose Enter Save Code on the title screen and paste it.', value: code }); }
      if (v === 'enter') { const t = await codeDialog({ title: 'Enter a save code', note: `Paste a code copied from another device. It will replace the game in slot ${G.slot + 1}.` }); if (!t) continue;
        try { const s = repair(await decodeSaveCode(t)); G.save = s; await saveGame(); Audio.sfxPlay('save'); await this.say(`${s.player.name}'s game is now in slot ${G.slot + 1}. Use Load Game to play it.`); } catch (e: any) { await this.say(e.message); } }
      if (v === 'export') { downloadText(`fossil-safari-${G.s.player.name}.json`, exportSave(G.s)); await this.say('Save file exported. Check your downloads.'); }
      if (v === 'import') { const t = await pickTextFile(); if (!t) continue; try { const s = repair(importSave(t)); G.save = s; await saveGame(); await this.say(`Imported ${s.player.name}'s save into slot ${G.slot + 1}. Use Load Game to play it.`); } catch (e: any) { await this.say('That file could not be read: ' + e.message); } }
    }
  }
  async loadMenu(): Promise<boolean> {
    const slots = await listSlots();
    this.backdrop('Load Game');
    this.keep(label(this, 8, 70, 'Loading replaces the game you are playing now. Save first if you want to keep your progress.', { light: true, size: 7.5, w: 136, lines: 4, h: 40 }));
    const v = await runMenu(this, slots.map((s, i) => ({ label: this.slotLine(s, i), right: this.slotRight(s), value: i, disabled: !s })), { x: 2, y: 21, w: 236, depth: 200 });
    if (v == null) return false;
    if (!(await this.ask(`Load ${slots[v]!.player.name}'s game from slot ${v + 1}?`, 'Load', 'Cancel'))) return false;
    const ok = await loadSlot(v); if (!ok) { await this.say('That slot could not be read.'); return false; }
    Audio.sfxPlay('save'); return true;
  }
  // ---------------- options ----------------
  async options() {
    let cur = 0;
    for (;;) {
      this.backdrop('Options'); const o = G.options; const pct = (v: number) => `${Math.round(v * 100)}%`;
      const items = [
        { label: 'Text speed', value: 'text' }, { label: 'Music volume', value: 'music' }, { label: 'Sound volume', value: 'sfx' },
        { label: 'Text size', value: 'tsize' },
        { label: 'Touch controls', right: o.showTouch, value: 'touch' }, { label: 'Left-handed layout', right: o.leftHanded ? 'on' : 'off', value: 'lefty' }, { label: 'Portrait layout', right: o.portrait ? 'on' : 'off', value: 'portrait' },
        { label: 'Colour-blind type marks', right: o.colorBlindIcons ? 'on' : 'off', value: 'cb' }, { label: 'Reduced flashing', right: o.reducedFlashing ? 'on' : 'off', value: 'flash' }, { label: 'Type chart', value: 'chart' }, { label: 'Done', value: 'done' },
      ];
      // Sliders on the first four rows: drag the knob or click anywhere on the track. (Enter on the row still steps the value, for keyboard play.)
      const SPEEDS = ['slow', 'normal', 'fast'] as const, SIZES = [1, 1.04, 1.08, 1.12];
      const sliders: { row: number; steps: number; get: () => number; set: (f: number) => void; text: () => string; redraw?: boolean }[] = [
        { row: 0, steps: 2, get: () => SPEEDS.indexOf(o.textSpeed as any) / 2, set: f => (o.textSpeed = SPEEDS[Math.round(f * 2)] as any), text: () => o.textSpeed },
        { row: 1, steps: 20, get: () => o.music, set: f => { o.music = f; Audio.applyVolume(); }, text: () => pct(o.music) },
        { row: 2, steps: 20, get: () => o.sfx, set: f => { o.sfx = f; Audio.applyVolume(); }, text: () => pct(o.sfx) },
        { row: 3, steps: 3, get: () => Math.max(0, SIZES.findIndex(z => Math.abs(z - o.textScale) < 0.021)) / 3, set: f => (o.textScale = SIZES[Math.round(f * 3)]), text: () => (o.textScale === 1 ? 'normal' : o.textScale >= 1.12 ? 'large' : `+${Math.round((o.textScale - 1) * 100)}%`), redraw: true },
      ];
      const TX = 112, TW = 82;
      for (const sl of sliders) {
        const cy = 21 + 4 + sl.row * 11.2 + 5.6, g = this.keep(this.add.graphics().setDepth(206)), val = this.keep(label(this, 233, cy - 4.6, sl.text(), { size: 8, align: 'right', w: 34, depth: 206 }));
        const draw = (hot = false) => { const f = Phaser.Math.Clamp(sl.get(), 0, 1), kx = TX + f * TW; g.clear();
          g.fillStyle(INK, 1).fillRoundedRect(TX - 2, cy - 2.2, TW + 4, 4.4, 2.2).fillStyle(0xd9c7a0, 1).fillRoundedRect(TX - 1.2, cy - 1.4, TW + 2.4, 2.8, 1.4).fillStyle(AMBER, 1).fillRoundedRect(TX - 1.2, cy - 1.4, Math.max(2.8, kx - TX + 1.2), 2.8, 1.4);
          if (sl.steps <= 3) for (let k = 0; k <= sl.steps; k++) g.fillStyle(INK, 0.55).fillCircle(TX + (k / sl.steps) * TW, cy, 0.7);
          g.fillStyle(INK, 1).fillCircle(kx, cy, hot ? 4.4 : 4).fillStyle(hot ? 0xffd77a : 0xfff4d6, 1).fillCircle(kx, cy, hot ? 3.4 : 3); setLabel(val, sl.text()); };
        draw();
        const z = this.keep(this.add.zone(TX - 6, cy - 6, TW + 12, 12).setOrigin(0).setDepth(207).setInteractive({ useHandCursor: true, draggable: false }));
        let down = false, before = sl.get();
        const at = (p: Phaser.Input.Pointer) => { const wx = this.cameras.main.getWorldPoint(p.x, p.y).x, f = Math.round(Phaser.Math.Clamp((wx - TX) / TW, 0, 1) * sl.steps) / sl.steps; if (Math.abs(f - sl.get()) > 1e-6) { sl.set(f); Audio.unlock(); if (sl.row === 2) Audio.sfxPlay('select'); } draw(true); };
        const up = () => { if (!down) return; down = false; draw(); saveOptions(); if (sl.redraw && Math.abs(before - sl.get()) > 1e-6) [...ActiveMenus].find(m => m.active)?.close('redraw'); };
        z.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, (p: Phaser.Input.Pointer) => { if (!primary(p)) return; down = true; before = sl.get(); cur = sl.row; at(p); });
        z.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => { draw(true); [...ActiveMenus].find(m => m.active)?.pointAt(sl.row); }); z.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => { if (!down) draw(); });
        const mv = (p: Phaser.Input.Pointer) => { if (down) at(p); }; this.input.on(Phaser.Input.Events.POINTER_MOVE, mv); this.input.on(Phaser.Input.Events.POINTER_UP, up);
        z.once(Phaser.GameObjects.Events.DESTROY, () => { this.input.off(Phaser.Input.Events.POINTER_MOVE, mv); this.input.off(Phaser.Input.Events.POINTER_UP, up); });
      }
      const v = await runMenu<string>(this, items, { x: 2, y: 21, w: 236, start: cur, depth: 200, onMove: i => (cur = i), rowH: 11.2 });
      if (v === 'redraw') continue;
      if (v == null || v === 'done') return;
      const cyc = <T>(arr: T[], x: T) => arr[(arr.indexOf(x) + 1) % arr.length];
      if (v === 'text') o.textSpeed = cyc(['slow', 'normal', 'fast'] as const as any, o.textSpeed);
      if (v === 'music') o.music = cyc([0, 0.25, 0.5, 0.75, 1], [0, 0.25, 0.5, 0.75, 1].reduce((x, y) => (Math.abs(y - o.music) < Math.abs(x - o.music) ? y : x))); if (v === 'sfx') o.sfx = cyc([0, 0.25, 0.5, 0.75, 1], [0, 0.25, 0.5, 0.75, 1].reduce((x, y) => (Math.abs(y - o.sfx) < Math.abs(x - o.sfx) ? y : x)));
      if (v === 'tsize') o.textScale = cyc(SIZES, SIZES.reduce((x, y) => (Math.abs(y - o.textScale) < Math.abs(x - o.textScale) ? y : x)));
      if (v === 'touch') o.showTouch = cyc(['auto', 'on', 'off'] as any, o.showTouch);
      if (v === 'lefty') o.leftHanded = !o.leftHanded; if (v === 'portrait') o.portrait = !o.portrait; if (v === 'cb') o.colorBlindIcons = !o.colorBlindIcons; if (v === 'flash') o.reducedFlashing = !o.reducedFlashing;
      if (v === 'chart') await this.typeChart();
      saveOptions(); Audio.unlock(); Audio.applyVolume();
    }
  }
  async typeChart() {
    this.backdrop('Type chart', 'row attacks column'); const T = C.types.types, g = this.keep(this.add.graphics().setDepth(100)); const cs = 14.5, ox = 34, oy = 33, rh = 8.25;
    T.forEach((t, i) => { const col = parseInt(C.types.colors[t].slice(1), 16); g.fillStyle(col).fillRoundedRect(2, oy + i * rh, 30, rh - 1, 1.5); g.fillStyle(col).fillRoundedRect(ox + i * cs, 21, cs - 1, 11, 1.5); });
    T.forEach((a, i) => T.forEach((d, j) => { const m = effectiveness(C.types, a, [d]); g.fillStyle(0xffffff, 0.06).fillRect(ox + j * cs, oy + i * rh, cs - 1, rh - 1); if (m === 1) return; g.fillStyle(m > 1 ? 0x58c058 : m === 0 ? 0x111111 : 0xe0483a).fillRoundedRect(ox + j * cs + 2, oy + i * rh + 1, cs - 5, rh - 3, 1); }));
    T.forEach((t, i) => { this.keep(label(this, 17, oy + i * rh - 0.6, C.types.abbr[t], { light: true, size: 6, align: 'center', weight: 900, shadow: true })); this.keep(label(this, ox + i * cs + (cs - 1) / 2, 22.5, C.types.abbr[t], { light: true, size: 5.5, align: 'center', weight: 900, shadow: true })); });
    this.keep(label(this, W / 2, H - 8.2, 'Green: strong (1.5x)   Red: weak (0.67x)   Click anywhere to close', { light: true, size: 6.4, align: 'center', shadow: true }));
    await this.waitBack();
  }
}
function measureSub(s: string) { const c = document.createElement('canvas').getContext('2d')!; c.font = '700 32px Nunito'; return c.measureText(s).width / 4; }
export const _k = { INK, H, popIn };
