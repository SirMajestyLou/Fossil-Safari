import Phaser from 'phaser';
import { Audio } from '../audio/tracker';
import { C } from '../core/content';
import { sealCount } from '../world/story';
import { G, addCreature, markCaught } from '../state';
import { Battle, resolveLearn, type BattleEvent, type Side } from '../core/battle';
import { DoubleBattle, isSpread, type DoubleAction } from '../core/battle2';
import { maxHp, nameOf, starName, sciName, stageIndex, xpForLevel, healFull } from '../core/creature';
import { DialogBox, pump, runMenu, tablet, fit, label, setLabel, hpBar, typeBadge, W, INK, applyCamera, Menu, backButton, View, ActiveMenus } from '../ui/ui';
import { Input } from '../input';
import { PHASE_LOOKS, type DayPhase } from '../core/daytime';
import { newHunt, huntCatch, huntTurn, afterMiss, RANGE_WORDS } from '../core/safari';
import { rollCatch } from '../core/catch';
import { crTex, crTexOf, rareSparkle, CR_BASE } from '../world/sprites';
import type { BattleRequest } from './OverworldScene';
import { ensureFx, castFx, impactFx } from './battleFx';
import { lookOf, moveFx, chargeFx } from './moveFx';
import { moveBlurb } from '../core/moveText';
import { cryOf } from '../core/cry';
import { GIANT_SCALE } from '../core/giants';
import { effectiveness } from '../core/typeChart';
import { BG_VARIANTS, BATTLE_BGS } from './BootScene';

const STATUS_TAG: Record<string, [string, number]> = { envenomed: ['VEN', 0x7a3a9a], 'spore-sick': ['SPR', 0xa0607a], chilled: ['CHL', 0x7ac0d8], drowsy: ['DRW', 0x8a8a6a], asleep: ['SLP', 0x6a6a8a] };

export class BattleScene extends Phaser.Scene {
  static lastBg = '';
  /** Which backdrop this battle uses. A trainer always fights in the same light; wild meetings get a fresh view each time, never the one just seen; outdoors the light matches the time of day. */
  static pickBg(req: { bg: string; phase?: DayPhase; trainerId?: string }): string {
    const base = BATTLE_BGS.includes(req.bg) ? req.bg : 'battle-ferns', looks = BG_VARIANTS.filter(v => BATTLE_BGS.includes(base + v)), hashId = (t: string) => { let h = 7; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
    const timed = req.phase ? looks.filter(v => PHASE_LOOKS[req.phase!].includes(v)) : [], pool = timed.length ? timed : looks;
    let look = req.trainerId ? looks[hashId(req.trainerId) % looks.length] : pool[Math.floor(Math.random() * pool.length)]; if (!req.trainerId && pool.length > 1 && base + look === BattleScene.lastBg) look = pool[(pool.indexOf(look) + 1) % pool.length]; BattleScene.lastBg = base + look;
    return base + look;
  }
  constructor() { super('Battle'); }
  b!: Battle; req!: BattleRequest & { onEnd: (r: any) => void }; dlg!: DialogBox;
  foeSpr!: Phaser.GameObjects.Image; plSpr!: Phaser.GameObjects.Image; foePanel!: Phaser.GameObjects.Container; plPanel!: Phaser.GameObjects.Container;
  bg!: Phaser.GameObjects.Image;
  shownHp: Record<Side, number> = { player: 0, foe: 0 }; panelG: Record<Side, Phaser.GameObjects.Graphics> = {} as any; hpText!: Phaser.GameObjects.Text;

  create(req: BattleRequest & { onEnd: (r: any) => void }) {
    applyCamera(this); this.req = req;
    // One difficulty (1.6.1, the player asked for a single tough but fair setting): Wardens and the rival think ahead (switch, heal, set up, finish),
    // other trainers usually pick their best move, wild organisms act loosely.
    const boss = !!req.seal || !!req.trainerId?.startsWith('rival');
    const early = sealCount(G.s) === 0; // before the first Seal everyone goes easier: the opening hours teach, they do not punish
    const ai = req.ai ? req.ai : req.alpha || req.giant ? 'keen' : req.wild ? 'random' : early ? (req.seal ? 'keen' : 'random') : boss ? 'smart' : 'keen';
    const foeHeals = req.foeHeals !== undefined ? req.foeHeals : !boss || early ? 0 : req.seal ? (req.seal >= 7 ? 2 : 1) : req.trainerId === 'rival-1' ? 0 : 1;
    this.dbl = !!req.double && !req.wild;
    const opts = { player: G.s.party, foe: req.foe, wild: req.wild, trainerName: req.trainerName, rng: G.rng, bag: G.s.bag, ai: ai as 'random' | 'keen' | 'smart', foeHeals, giant: !!req.giant && req.wild, fleeAfter: req.wild ? req.fleeAfter : undefined, bagShut: req.bagShut, edge: req.edge, foeEdge: req.foeEdge };
    if (this.dbl) { this.d = new DoubleBattle(C, opts); this.b = this.d; } else this.b = new Battle(C, opts);
    Audio.play(req.music ?? (req.wild ? 'battle' : 'trainer'));
    this.add.rectangle(0, 0, W, 160, 0x1c1710).setOrigin(0);
    ensureFx(this); const key = req.bgKey && this.textures.exists(req.bgKey) ? req.bgKey : 'battle-ferns';
    this.bg = this.add.image(W / 2, 80, key).setDisplaySize(W, 160); this.bg.setData('sx', this.bg.scaleX).setData('sy', this.bg.scaleY); // backdrops are painted at 4x
    if (this.dbl) { this.createDouble(); return; }
    this.add.ellipse(176, 64, 74, 14, 0x000000, 0.22).setDepth(4); this.add.ellipse(62, 110, 86, 15, 0x000000, 0.22).setDepth(4);
    this.foeSpr = this.add.image(176, 66, ...crTexOf(this, this.b.f)).setOrigin(0.5, 1).setDepth(5).setFlipX(true).setScale(CR_BASE.front * (this.b.f.alpha ? 1.22 : this.b.f.giant ? GIANT_SCALE : 1));
    this.plSpr = this.add.image(62, 112, '__DEFAULT').setOrigin(0.5, 1).setDepth(6).setVisible(false);
    this.foeSpr.x = 262; this.tweens.add({ targets: this.foeSpr, x: 176, duration: 420, delay: 380, ease: 'Cubic.easeOut', onComplete: () => { this.breathe(this.foeSpr); if (this.req.wild && !this.dbl) this.cry('foe'); if (this.b.f.rare) { rareSparkle(this, 176, 40); Audio.sfxPlay('confirm'); } } }); // the foe strides in as the strata part
    this.dlg = new DialogBox(this, 300); pump(this, this.dlg); this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.snap, this); this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.snap, this); this.bobs.clear(); });
    this.foePanel = this.add.container(0, 0).setDepth(100); this.plPanel = this.add.container(0, 0).setDepth(100).setVisible(false);
    this.drawPanel('foe'); this.strataWipe().then(() => this.run());
  }
  /** Battle intro: bands of rock strata slide across the screen, then part. */
  private strataWipe() {
    return new Promise<void>(res => {
      const cols = [0x8a6a46, 0xc8a46a, 0x4a4a52, 0xb07a46, 0x6a5a3a, 0xe0c890, 0x3a3a42, 0x9a7a52, 0xc89a5a, 0x5a4a36];
      const bands = cols.map((c, i) => { const h = 16; const g = this.add.rectangle(i % 2 ? W * 1.5 : -W * 0.5, i * h + h / 2, W, h, c).setDepth(1000); const edge = this.add.rectangle(g.x, i * h + h - 1, W, 2, 0x2b1d12).setDepth(1001); return [g, edge]; });
      bands.forEach(([g, e], i) => { g.x = e.x = W / 2; });
      this.time.delayedCall(80, () => bands.forEach(([g, e], i) => this.tweens.add({ targets: [g, e], x: i % 2 ? -W : W * 2, duration: 420, delay: i * 35, ease: 'Quad.easeIn', onComplete: () => { g.destroy(); e.destroy(); if (i === bands.length - 1) res(); } })));
    });
  }
  /** Idle motion. Creature art is smooth and sampled with LINEAR filtering, so a slow "breathing" swell about the feet is clean at
   *  any size: no rows pop in or out (the old pixel sprites showed horizontal lines when stretched). */
  private bobs = new Map<Phaser.GameObjects.Image, Phaser.Tweens.Tween>();
  private breathe(spr: Phaser.GameObjects.Image) {
    this.still(spr); const o = { v: 0 }, sx = Math.abs(spr.scaleX), sy = spr.scaleY; spr.setData('baseY', spr.y).setData('sx', sx).setData('sy', sy);
    this.bobs.set(spr, this.tweens.add({ targets: o, v: 1, duration: 1250 + Math.random() * 350, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', onUpdate: () => { spr.setScale(sx * (1 - 0.008 * o.v), sy * (1 + 0.02 * o.v)); } }));
  }
  /** Stop the idle motion and put the sprite back at rest, before another animation moves it. */
  private still(spr: Phaser.GameObjects.Image) { const t = this.bobs.get(spr); if (t) { t.stop(); this.bobs.delete(spr); spr.y = spr.getData('baseY'); spr.setScale(spr.getData('sx'), spr.getData('sy')); } }
  /** Keep resting sprites on whole screen pixels so their edges stay as sharp as the art allows. */
  private snap() { const R = View.R; for (const s of [this.foeSpr, this.plSpr]) if (s && this.bobs.has(s)) { s.x = Math.round(s.x * R) / R; s.y = Math.round(s.y * R) / R; } }
  private tw(cfg: Phaser.Types.Tweens.TweenBuilderConfig) { return new Promise<void>(r => this.tweens.add({ ...cfg, onComplete: () => r() })); }
  private panelRect(side: Side): [number, number, number, number] { if (this.dbl) { const s = this.cur[side]; return side === 'foe' ? [3, 3 + s * 22, 112, 21] : [125, 65 + s * 22, 112, 21]; } return side === 'foe' ? [3, 3, 120, 35] : [117, 72, 120, 38]; }
  // ---------------- double battles (2.1): two places a side; the screen is pointed at one place of each side at a time ----------------
  dbl = false; d!: DoubleBattle; private cur: Record<Side, number> = { player: 0, foe: 0 };
  private spr2: Record<Side, Phaser.GameObjects.Image[]> = { player: [], foe: [] }; private pan2: Record<Side, Phaser.GameObjects.Container[]> = { player: [], foe: [] };
  private pg2: Record<Side, (Phaser.GameObjects.Graphics | undefined)[]> = { player: [], foe: [] }; private shown2: Record<Side, number[]> = { player: [0, 0], foe: [0, 0] }; private hpText2: (Phaser.GameObjects.Text | undefined)[] = [];
  private static readonly SPOT: Record<Side, [number, number][]> = { foe: [[150, 58], [198, 63]], player: [[38, 108], [86, 113]] };
  private scaleOf(side: Side) { return (side === 'foe' ? CR_BASE.front : CR_BASE.back) * (this.dbl ? 0.8 : 1); }
  /** The organism the screen is showing for a side. */
  private cre(side: Side) { return this.dbl ? (this.d.at(side, this.cur[side]) ?? (side === 'foe' ? this.b.f : this.b.p)) : side === 'foe' ? this.b.f : this.b.p; }
  /** Point the screen's sprite, panel and HP bar for a side at one of its two places. */
  private point(side: Side, slot: number) {
    if (!this.dbl) return; const old = this.cur[side]; this.shown2[side][old] = this.shownHp[side]; this.pg2[side][old] = this.panelG[side]; if (side === 'player') this.hpText2[old] = this.hpText;
    this.cur[side] = slot; this.shownHp[side] = this.shown2[side][slot]; if (this.pg2[side][slot]) this.panelG[side] = this.pg2[side][slot]!; if (side === 'player' && this.hpText2[slot]) this.hpText = this.hpText2[slot]!;
    if (side === 'foe') { this.foeSpr = this.spr2.foe[slot]; this.foePanel = this.pan2.foe[slot]; } else { this.plSpr = this.spr2.player[slot]; this.plPanel = this.pan2.player[slot]; }
  }
  private createDouble() {
    for (const side of ['foe', 'player'] as Side[]) for (const s of [0, 1]) { const [x, y] = BattleScene.SPOT[side][s];
      this.add.ellipse(x, y - 2, side === 'foe' ? 52 : 60, 11, 0x000000, 0.22).setDepth(4);
      this.spr2[side][s] = this.add.image(x, y, '__DEFAULT').setOrigin(0.5, 1).setDepth(side === 'foe' ? 5 + s * 0.1 : 6 + s * 0.1).setVisible(false).setFlipX(side === 'foe');
      this.pan2[side][s] = this.add.container(0, 0).setDepth(100).setVisible(false); }
    this.foeSpr = this.spr2.foe[0]; this.plSpr = this.spr2.player[0]; this.foePanel = this.pan2.foe[0]; this.plPanel = this.pan2.player[0];
    this.dlg = new DialogBox(this, 300); pump(this, this.dlg); this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.snap, this); this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.snap, this); this.bobs.clear(); });
    this.strataWipe().then(() => this.runDouble());
  }
  /** Compact panel for doubles: name, level, status and HP bar on two short lines. */
  private drawPanel2(side: Side) {
    const c = side === 'foe' ? this.foePanel : this.plPanel; c.removeAll(true); const cr = this.d.at(side, this.cur[side]); if (!cr || cr.hp <= 0) { c.setVisible(false); return; }
    c.setVisible(true); const mx = maxHp(C, cr), [x, y, w, h] = this.panelRect(side); c.add(tablet(this, x, y, w, h));
    const lv = label(this, x + w - 5, y + 2.6, `Lv ${cr.level}`, { size: 6.5, weight: 900, align: 'right' }); c.add(lv); c.add(label(this, x + 5, y + 2, starName(C, cr), { size: 7.5, min: 5.6, weight: 900, w: w - 12 - lv.width }));
    if (cr.status) { const [tag, col] = STATUS_TAG[cr.status] ?? ['???', 0]; const g0 = this.add.graphics().fillStyle(INK).fillRoundedRect(x + 4, y + 10.6, 18, 6.6, 2).fillStyle(col).fillRoundedRect(x + 4.5, y + 11.1, 17, 5.6, 1.6); c.add(g0); c.add(label(this, x + 13, y + 10.3, tag, { light: true, size: 5.6, weight: 900, align: 'center' })); }
    else c.add(label(this, x + 5, y + 10.6, 'HP', { size: 6, weight: 900, color: 0xc2392b }));
    const g = this.add.graphics(); c.add(g); this.panelG[side] = g; this.pg2[side][this.cur[side]] = g; this.shownHp[side] = cr.hp; this.shown2[side][this.cur[side]] = cr.hp;
    if (side === 'player') { this.hpText = label(this, x + w - 5, y + 10.4, '', { size: 6, align: 'right' }); this.hpText2[this.cur.player] = this.hpText; c.add(this.hpText); }
    this.drawHp(side, cr.hp, mx);
  }
  private redrawAll() { for (const side of ['foe', 'player'] as Side[]) for (const s of [0, 1]) { this.point(side, s); this.drawPanel(side); const cr = this.d.at(side, s); if (!cr || cr.hp <= 0) this.spr2[side][s].setVisible(false); } }
  private async fillEmpty() {
    for (const slot of this.d.emptySlots()) { this.point('player', slot); await this.say('Choose who steps in.');
      for (;;) { const i = await this.menuPage('party', { mode: 'battle', active: this.d.pA.filter((x, k) => x >= 0 && this.d.alive('player', k)), cancel: false }); if (i != null && this.d.bench().includes(i)) { this.plSpr.setVisible(false); await this.play(this.d.sendTo(slot, i)); break; } } }
  }
  private async runDouble() {
    await this.play(this.d.firstMessages());
    while (!this.d.over) {
      await this.fillEmpty(); this.redrawAll();
      const acts: (DoubleAction | null)[] = [null, null];
      for (let slot = 0; slot < 2; slot++) { if (!this.d.alive('player', slot)) continue; this.point('player', slot); let a: DoubleAction | null = null; while (!a) a = await this.chooseDouble(slot, acts); acts[slot] = a; }
      await this.play(this.d.actDouble(acts)); await this.handleLearns();
      if (!this.d.over) this.redrawAll();
    }
    await this.finish();
  }
  /** Pick what the organism in one of your places does this turn. */
  private async chooseDouble(slot: number, acts: (DoubleAction | null)[]): Promise<DoubleAction | null> {
    const cr = this.d.at('player', slot)!, who = nameOf(C, cr), spr = this.spr2.player[slot];
    this.dlg.show(); this.dlg.body.setText(''); const mark = this.add.triangle(spr.x, spr.y - spr.displayHeight - 3, -4, -5, 4, -5, 0, 1, 0xfff0a0).setStrokeStyle(0.6, INK).setDepth(30); this.tweens.add({ targets: mark, y: mark.y - 3, duration: 380, yoyo: true, repeat: -1 });
    const prompt = label(this, 8, 116, `What will ${who} do?`, { size: 9, w: 108, lines: 3, h: 38, depth: 305 });
    const v = await runMenu(this, [{ label: 'Fight', value: 'moves' }, { label: 'Bag', value: 'bag' }, { label: 'Party', value: 'party', disabled: !this.d.bench().length }, { label: 'Wait', value: 'wait' }], { x: 118, y: 111, w: 121, cols: 2, rowH: 19, cancel: false, depth: 320, size: 9.5, grid: false });
    prompt.destroy(); mark.destroy();
    if (v === 'wait') return { kind: 'wait' };
    if (v === 'moves') { const m = await this.chooseMove(); if (!m) return null; const md = C.moves[cr.moves[m.index]?.id], effs = md?.effects ?? [];
      const selfOnly = !!md && md.category === 'Display' && effs.every(e => (e.kind === 'statStage' && e.target === 'self') || e.kind === 'heal' || e.kind === 'rest' || e.kind === 'rooted');
      const foes = [0, 1].filter(s => this.d.alive('foe', s)); if (selfOnly || foes.length < 2 || isSpread(md)) return { kind: 'move', index: m.index, target: foes[0] ?? 0 };
      this.dlg.show(); this.dlg.body.setText(''); const p2 = label(this, 8, 116, `Aim ${md.name} at which foe?`, { size: 9, w: 108, lines: 3, h: 38, depth: 305 });
      const t = await runMenu(this, [...foes.map(s => { const f = this.d.at('foe', s)!, eff = md.category === 'Display' ? 1 : effectiveness(C.types, md.type, C.creatures[f.species].types), known = (this.req.knownFoes ?? []).includes(f.species) || G.s.journal.caught.includes(f.species); return { label: nameOf(C, f), right: !known || eff === 1 ? '' : eff === 0 ? 'None' : eff > 1 ? 'Strong' : 'Weak', value: s }; }), { label: 'Back', value: -1 }], { x: 118, y: 111, w: 121, rowH: 15, cancel: true, depth: 320, size: 8.5 });
      p2.destroy(); if (t == null || t < 0) return null; return { kind: 'move', index: m.index, target: t }; }
    if (v === 'party') { if (!this.d.canSwitchSlot(slot)) { await this.say(`${who} is mired and can't switch out!`); return null; }
      const taken = acts.filter(a => a?.kind === 'switch').map(a => (a as { index: number }).index), i = await this.menuPage('party', { mode: 'battle', active: [...this.d.pA.filter(x => x >= 0), ...taken], cancel: true });
      return i == null || !this.d.bench().includes(i) || taken.includes(i) ? null : { kind: 'switch', index: i }; }
    if (v === 'bag') { const r = await this.menuPage('bag', { mode: 'battle', wild: false }); return r ? { kind: 'item', itemId: r.itemId, target: r.target ?? this.d.pA[slot] } : null; }
    return null;
  }
  private drawPanel(side: Side) {
    if (this.dbl) return this.drawPanel2(side);
    const c = side === 'foe' ? this.foePanel : this.plPanel; c.removeAll(true);
    const cr = side === 'foe' ? this.b.f : this.b.p, def = C.creatures[cr.species], mx = maxHp(C, cr);
    const [x, y, w, h] = this.panelRect(side);
    c.add(tablet(this, x, y, w, h));
    const lv = label(this, x + w - 6, y + 4.4, `Lv ${cr.level}`, { size: 7.5, weight: 900, align: 'right' }); c.add(lv);
    c.add(label(this, x + 6, y + 3.5, starName(C, cr), { size: 8.5, min: 6, weight: 900, w: w - 13.5 - lv.width }));
    // scientific name small underneath; the genus alone when the full name would not fit
    const sw = side === 'foe' ? w - 24 : 72, sci = sciName(def); c.add(label(this, x + 7, y + (side === 'foe' ? 23.2 : 22.2), fit(sci, { size: 6.5, min: 6, w: sw }).lines[0].endsWith('...') ? def.genus : sci, { size: 6.5, min: 6, w: sw }).setAlpha(0.7));
    const st = side === 'foe' && this.req.tag ? this.req.tag : cr.alpha ? 'Den Alpha' : cr.giant ? 'Giant' : cr.legend ? 'Legend' : def.stages[stageIndex(def, cr.level)].name;
    if (side === 'foe' && G.s.journal.caught.includes(cr.species)) { const g = this.add.graphics(); g.fillStyle(INK).fillCircle(x + w - 10, y + 27.6, 2.6).fillStyle(0xd98e2b).fillCircle(x + w - 10, y + 27.6, 2); c.add(g); }
    if (cr.status) { const [tag, col] = STATUS_TAG[cr.status] ?? ['???', 0]; const g = this.add.graphics().fillStyle(INK).fillRoundedRect(x + 7, y + 13.5, 22, 8.5, 2).fillStyle(col).fillRoundedRect(x + 7.6, y + 14.1, 20.8, 7.3, 1.6); c.add(g); c.add(label(this, x + 18, y + 13.6, tag, { light: true, size: 6.5, weight: 900, align: 'center' })); }
    else c.add(label(this, x + 7, y + 13.5, st, { size: 7, w: 35, min: 5 }).setAlpha(0.7));
    const g = this.add.graphics(); c.add(g); this.panelG[side] = g; this.shownHp[side] = cr.hp;
    c.add(label(this, x + 44, y + 13.6, 'HP', { size: 6.5, weight: 900, color: 0xc2392b }));
    if (side === 'player') { this.hpText = label(this, x + w - 7, y + 22.5, '', { size: 7.5, align: 'right' }); c.add(this.hpText); }
    this.drawHp(side, cr.hp, mx);
  }
  private drawHp(side: Side, hp: number, mx: number) {
    const g = this.panelG[side]; g.clear(); const [x, y, w] = this.panelRect(side);
    if (this.dbl) { hpBar(g, x + 24, y + 11.8, side === 'player' ? w - 62 : w - 30, hp / mx); if (side === 'player') setLabel(this.hpText, `${Math.ceil(hp)}/${mx}`); return; }
    const bars = side === 'foe' ? this.b.f.giant ?? 1 : 1;
    if (bars > 1) { const gap = 2, bw = (w - 63 - gap * (bars - 1)) / bars, seg = mx / bars; for (let k = 0; k < bars; k++) hpBar(g, x + 56 + k * (bw + gap), y + 15.5, bw, Math.max(0, Math.min(1, (hp - k * seg) / seg))); }
    else hpBar(g, x + 56, y + 15.5, w - 63, hp / mx);
    if (side === 'player') { setLabel(this.hpText, `${Math.ceil(hp)} / ${mx}`); const cr = this.b.p, def = C.creatures[cr.species]; const a = xpForLevel(def.growthRate, cr.level), b2 = xpForLevel(def.growthRate, cr.level + 1); const f = Math.min(1, (cr.xp - a) / Math.max(1, b2 - a)); g.fillStyle(INK).fillRoundedRect(x + 7, y + 32, w - 14, 2.5, 1.2).fillStyle(0x4aa8e8).fillRoundedRect(x + 7.5, y + 32.5, Math.max(0, (w - 15) * f), 1.5, 0.7); }
  }
  private tweenHp(side: Side, to: number, mx: number) {
    return new Promise<void>(res => { const o = { v: this.shownHp[side] }; this.tweens.add({ targets: o, v: to, duration: Math.min(700, 30 * Math.abs(o.v - to) + 150), onUpdate: () => this.drawHp(side, o.v, mx), onComplete: () => { this.shownHp[side] = to; this.drawHp(side, to, mx); res(); } }); });
  }
  private say(s: string) { return this.dlg.say(s, undefined, false, ({ slow: 1050, normal: 620, fast: 330 } as const)[G.options.textSpeed]); }
  /** Hold B (or the right mouse button) to fast-forward the fight (1.6). Menus keep their normal speed. */
  override update() { const fast = (Input.isHeld('back') && ActiveMenus.size === 0 ? 3 : 1) * ((window as any).__fossilSlow ?? 1); if (this.tweens.timeScale !== fast) { this.tweens.timeScale = fast; this.time.timeScale = fast; } }
  private wait(ms: number) { return new Promise<void>(r => this.time.delayedCall(ms, () => r())); }
  /** 2.3: the call of the organism standing on that side (low and slow when it faints). */
  private cry(side: Side, drop = false) { const c = this.cre(side), def = c && C.creatures[c.species]; if (def) Audio.cry(cryOf(def), drop); }
  /** 2.3: growing into the next life stage, shown in full. The field darkens, the organism turns to light and flickers between its old
   *  and new shape faster and faster while sparks gather, then it bursts out in its new form. Everything stays inside the battle picture. */
  private async evolve(spr: Phaser.GameObjects.Image, cr: { species: string }, k: number) {
    this.still(spr); this.tweens.killTweensOf(spr); spr.setAlpha(1).setAngle(0).setVisible(true);
    const quiet = G.options.reducedFlashing, ms = (n: number) => n;
    const oldTex: [string, string | number] = [spr.texture.key, spr.frame.name], newTex = crTexOf(this, cr as never), d = spr.depth;
    const cx = spr.x, cy = spr.y - spr.displayHeight * 0.5, made: Phaser.GameObjects.GameObject[] = [];
    const veil = this.add.rectangle(120, 80, 240, 160, 0x06040a, 1).setAlpha(0).setDepth(d - 0.05); made.push(veil); this.tweens.add({ targets: veil, alpha: 0.62, duration: ms(350) });
    const glow = this.add.ellipse(cx, cy, 30, 30, 0xfff0b8, 1).setAlpha(0).setDepth(d - 0.02); made.push(glow); this.tweens.add({ targets: glow, alpha: 0.45, scaleX: 2.4, scaleY: 2.4, duration: ms(900), ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
    Audio.sfxPlay('shimmer'); await this.wait(ms(380)); spr.setTint(0xfff6d8).setTintMode(Phaser.TintModes.FILL);
    // sparks drift in from all round while the shape flickers
    const sparks = this.time.addEvent({ delay: ms(70), loop: true, callback: () => { const a = Math.random() * Math.PI * 2, r = 46 + Math.random() * 18, s = this.add.rectangle(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.7, 2, 2, [0xfff6d8, 0xffd23a, 0x9ee8ff][Math.floor(Math.random() * 3)]).setDepth(d + 0.2).setAngle(45); this.tweens.add({ targets: s, x: cx, y: cy, alpha: { from: 1, to: 0.2 }, duration: ms(420), ease: 'Quad.easeIn', onComplete: () => s.destroy() }); } });
    let gap = 360; const flick = quiet ? 4 : 13;
    for (let i = 0; i < flick; i++) { const toNew = i % 2 === 0; spr.setTexture((toNew ? newTex : oldTex)[0], (toNew ? newTex : oldTex)[1]).setTint(0xfff6d8).setTintMode(Phaser.TintModes.FILL).setScale(k * (toNew ? 1 : 0.92));
      this.tweens.add({ targets: spr, scaleX: spr.scaleX * 1.06, scaleY: spr.scaleY * 1.06, duration: ms(gap * 0.5), yoyo: true }); if (i % 3 === 0) Audio.sfxPlay('select'); await this.wait(ms(gap)); if (!quiet) gap = Math.max(70, gap * 0.82); }
    sparks.remove(); this.tweens.killTweensOf(spr); this.tweens.killTweensOf(glow);
    // the burst: a ring, rays and a shower of light, then the new form in full colour
    spr.setTexture(...newTex).setTint(0xffffff).setTintMode(Phaser.TintModes.FILL).setScale(k * 0.7); Audio.sfxPlay('caught');
    if (!quiet) { const fl = this.add.rectangle(120, 80, 240, 160, 0xfff6d8, 0.85).setDepth(d + 0.4); this.tweens.add({ targets: fl, alpha: 0, duration: ms(420), onComplete: () => fl.destroy() }); }
    for (const [w, t, dl] of [[1.6, 520, 0], [1, 640, 110]] as const) { const ring = this.add.ellipse(cx, cy, 16, 16).setStrokeStyle(w, 0xffd23a, 0.95).setDepth(d + 0.3); this.tweens.add({ targets: ring, scaleX: 8, scaleY: 6, alpha: 0, delay: ms(dl), duration: ms(t), ease: 'Quad.easeOut', onComplete: () => ring.destroy() }); }
    for (let i = 0; i < 12; i++) { const a = Math.PI * 2 * i / 12, ray = this.add.rectangle(cx, cy, 14, 1.4, i % 2 ? 0xfff6d8 : 0xffd23a).setDepth(d + 0.3).setRotation(a); this.tweens.add({ targets: ray, x: cx + Math.cos(a) * 52, y: cy + Math.sin(a) * 38, scaleX: 0.2, alpha: 0, duration: ms(520), ease: 'Quad.easeOut', onComplete: () => ray.destroy() }); }
    for (let i = 0; i < 16; i++) { const s = this.add.rectangle(cx + (Math.random() - 0.5) * 50, cy - 20 - Math.random() * 20, 2, 2, i % 2 ? 0xffd23a : 0xffffff).setDepth(d + 0.3).setAngle(45); this.tweens.add({ targets: s, y: s.y + 46 + Math.random() * 20, alpha: 0, delay: ms(120 + i * 35), duration: ms(700), onComplete: () => s.destroy() }); }
    await this.tw({ targets: spr, scaleX: k, scaleY: k, duration: ms(460), ease: 'Back.easeOut' }); spr.clearTint().setTintMode(Phaser.TintModes.MULTIPLY); this.drawPanel('player'); this.cry('player');
    this.tweens.add({ targets: [veil, glow], alpha: 0, duration: ms(400), onComplete: () => made.forEach(o => o.destroy()) }); await this.wait(ms(450)); this.breathe(spr);
  }
  /** Send-out: a bundled net is tossed onto the field, bursts open in a flash with flying rope ends and dust, and the organism springs out of it and lands. */
  private async release(spr: Phaser.GameObjects.Image, x: number, y: number, fromX: number, scale: number) {
    this.still(spr); this.tweens.killTweensOf(spr); spr.setVisible(true).setAlpha(0).setAngle(0).setPosition(x, y).setScale(scale * 0.05);
    const ball = this.makeNet(27, 44).setPosition(fromX, y - 8).setScale(0.2); Audio.sfxPlay('throw');
    await new Promise<void>(r => { const o = { t: 0 }; this.tweens.add({ targets: o, t: 1, duration: 380, onUpdate: () => { ball.x = fromX + (x - fromX) * o.t; ball.y = y - 8 - 34 * Math.sin(Math.PI * o.t) + 8 * o.t; ball.angle = o.t * 540; }, onComplete: () => r() }); });
    ball.destroy(); Audio.sfxPlay('bump');
    const flash = this.add.ellipse(x, y - 16, 12, 12, 0xfff6d8, 0.95).setDepth(21); this.tweens.add({ targets: flash, scaleX: 6.5, scaleY: 5, alpha: 0, duration: 300, ease: 'Quad.easeOut', onComplete: () => flash.destroy() });
    for (let k = 0; k < 10; k++) { const a = Math.PI * 2 * k / 10 + 0.3, rope = this.add.rectangle(x, y - 14, 7, 1.4, k % 2 ? 0xf2ead0 : 0xb8823a).setDepth(21).setRotation(a);
      this.tweens.add({ targets: rope, x: x + Math.cos(a) * 34, y: y - 14 + Math.sin(a) * 24 + 10, rotation: a + 3, alpha: 0, duration: 460, ease: 'Quad.easeOut', onComplete: () => rope.destroy() }); }
    for (const d of [-1, 1]) for (let k = 0; k < 3; k++) { const puff = this.add.ellipse(x + d * 6, y - 1, 7, 4, 0xe8dcc0, 0.7).setDepth(4.5); this.tweens.add({ targets: puff, x: x + d * (18 + k * 9), y: y - 2 - k * 2, scaleX: 1.8, scaleY: 1.5, alpha: 0, duration: 420 + k * 90, delay: 120, onComplete: () => puff.destroy() }); }
    spr.setAlpha(1); await this.tw({ targets: spr, scaleX: scale, scaleY: scale, y: y - 7, duration: 170, ease: 'Back.easeOut' });
    await this.tw({ targets: spr, y, duration: 110, ease: 'Quad.easeIn' }); await this.tw({ targets: spr, scaleY: scale * 0.9, scaleX: scale * 1.06, duration: 70, yoyo: true });
    spr.setScale(scale).setPosition(x, y); this.breathe(spr);
  }
  private async sendPlayer() {
    const cr = this.b.p; this.plSpr.setTexture(...crTexOf(this, cr)); this.plPanel.setVisible(true); this.drawPanel('player');
    await this.release(this.plSpr, 62, 112, -10, CR_BASE.back);
  }
  private async play(events: BattleEvent[]) {
    for (const e of events) {
      if (this.dbl) { const x = e as { side?: Side; slot?: number; at?: number };
        if (x.side && x.slot !== undefined) this.point(x.side, x.slot); else if (e.t === 'xp' && e.slot !== undefined) this.point('player', e.slot);
        if (x.side && x.at !== undefined) this.point(x.side === 'foe' ? 'player' : 'foe', x.at);
        if (e.t === 'send') { const spr = e.side === 'foe' ? this.foeSpr : this.plSpr, [px, py] = BattleScene.SPOT[e.side][this.cur[e.side]]; spr.setTexture(...crTexOf(this, this.cre(e.side))).setFlipX(e.side === 'foe'); this.drawPanel(e.side); await this.release(spr, px, py, e.side === 'foe' ? 250 : -10, this.scaleOf(e.side)); this.cry(e.side); continue; }
        if (e.t === 'needSwitch') continue; // filled before the next turn
        if (e.t === 'growth') { await this.evolve(this.plSpr, this.cre('player'), this.scaleOf('player')); continue; }
        if (e.t === 'xp') { const cr = this.cre('player'); this.drawHp('player', cr.hp, maxHp(C, cr)); continue; }
        if (e.t === 'anim' && !(e.side === 'foe' ? this.foeSpr : this.plSpr).visible) continue; }
      switch (e.t) {
        case 'msg': if (e.text) await this.say(e.text); break;
        case 'send': if (e.side === 'player') await this.sendPlayer(); else { this.foeSpr.setTexture(...crTexOf(this, this.b.f)); this.drawPanel('foe'); await this.release(this.foeSpr, 176, 66, 250, CR_BASE.front); } this.cry(e.side); break;
        case 'hp': await this.tweenHp(e.side, e.hp, e.max); break;
        case 'status': this.drawPanel(e.side); break;
        case 'anim': await this.anim(e.side, e.kind, e); break;
        case 'capsule': await this.capsuleAnim(e.wobbles, e.caught); break;
        case 'level': Audio.sfxPlay('levelup'); this.drawPanel('player'); break;
        case 'growth': await this.evolve(this.plSpr, this.b.p, CR_BASE.back); break;
        case 'xp': this.drawHp('player', this.b.p.hp, maxHp(C, this.b.p)); break;
        case 'needSwitch': { await this.say('Choose your next creature.'); const i = await this.choosePartner(false); this.plSpr.setVisible(false); await this.play(this.b.sendNext(i!)); break; }
        case 'end': break;
      }
    }
  }
  /** Middle of a creature's body, where effects start and land. */
  private mid(side: Side) { const s = side === 'foe' ? this.foeSpr : this.plSpr; return { x: s.x, y: (s.getData('baseY') ?? s.y) - s.displayHeight * 0.42 }; }
  /** the running move animation, so nothing is left on screen when the battle closes */
  private fxDone: Promise<void> = Promise.resolve();
  private async anim(side: Side, kind: string, e: { type?: string; cat?: string; dmg?: number; eff?: number; crit?: boolean; move?: string } = {}) {
    const spr = side === 'foe' ? this.foeSpr : this.plSpr, dir = side === 'foe' ? -1 : 1;
    const look = kind === 'attack' ? lookOf(e.move) : undefined;
    if (look) { // this move's own animation; an organism's own special move charges up first
      this.still(spr); const x = spr.x, y = spr.y, sx = spr.scaleX, sy = spr.scaleY, from = this.mid(side), to = this.mid(side === 'foe' ? 'player' : 'foe');
      if (look.sig) { Audio.sfxPlay('shimmer'); this.tweens.add({ targets: spr, scaleX: sx * 1.07, scaleY: sy * 1.07, duration: 200, yoyo: true, ease: 'Sine.easeInOut' }); await chargeFx(this, look, from); }
      if (look.cat === 'Physical') { // wind up and lunge; the blow lands as the lunge peaks
        await this.tw({ targets: spr, x: x - 4 * dir, scaleX: sx * 0.97, duration: 90, ease: 'Sine.easeOut' });
        await this.tw({ targets: spr, x: x + 15 * dir, y: y - 2, scaleX: sx * 1.04, duration: 85, ease: 'Cubic.easeIn' });
        const fx = moveFx(this, look, from, to); this.fxDone = fx.done;
        const back = this.tw({ targets: spr, x, y, scaleX: sx, scaleY: sy, duration: 190, ease: 'Cubic.easeOut' });
        await Promise.all([fx.contact, back]); this.breathe(spr); return;
      }
      Audio.sfxPlay(look.cat === 'Natural' ? 'cast' : 'shimmer');
      await this.tw({ targets: spr, x: x - 5 * dir, scaleY: sy * 1.05, duration: 110, ease: 'Sine.easeOut' });
      const fx = moveFx(this, look, from, to); this.fxDone = fx.done;
      await this.tw({ targets: spr, x: x + 4 * dir, scaleY: sy, duration: 90, ease: 'Cubic.easeOut' }); await fx.contact;
      await this.tw({ targets: spr, x, y, scaleX: sx, scaleY: sy, duration: 120, ease: 'Sine.easeOut' }); this.breathe(spr); return;
    }
    if (kind === 'attack' && (e.cat === 'Special' || e.cat === 'Display')) { // rear back and let the move fly
      this.still(spr); const x = spr.x, y = spr.y, sx = spr.scaleX, sy = spr.scaleY;
      Audio.sfxPlay(e.cat === 'Special' ? 'cast' : 'shimmer');
      await this.tw({ targets: spr, x: x - 5 * dir, scaleY: sy * 1.05, duration: 110, ease: 'Sine.easeOut' });
      const fx = castFx(this, this.mid(side), this.mid(side === 'foe' ? 'player' : 'foe'), e.type, e.cat);
      await this.tw({ targets: spr, x: x + 4 * dir, scaleY: sy, duration: 90, ease: 'Cubic.easeOut' }); await fx;
      await this.tw({ targets: spr, x, y, scaleX: sx, scaleY: sy, duration: 120, ease: 'Sine.easeOut' }); this.breathe(spr); return;
    }
    this.still(spr);
    const x0 = spr.x, y0 = spr.y, sx0 = spr.scaleX, sy0 = spr.scaleY;
    if (kind === 'attack') { // wind up, lunge, settle
      await this.tw({ targets: spr, x: x0 - 4 * dir, scaleX: sx0 * 0.97, duration: 90, ease: 'Sine.easeOut' });
      await this.tw({ targets: spr, x: x0 + 15 * dir, y: y0 - 2, scaleX: sx0 * 1.04, duration: 85, ease: 'Cubic.easeIn' });
      await this.tw({ targets: spr, x: x0, y: y0, scaleX: sx0, duration: 190, ease: 'Cubic.easeOut' });
    }
    if (kind === 'hit') { // knocked back with a short shake; the blink is skipped when reduced flashing is on
      const big = (e.eff ?? 1) > 1 || !!e.crit;
      Audio.sfxPlay((e.eff ?? 1) > 1 ? 'super' : (e.eff ?? 1) < 1 ? 'weak' : 'hit'); impactFx(this, this.mid(side), -dir, e);
      if (!G.options.reducedFlashing) { spr.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL); this.time.delayedCall(70, () => spr.clearTint().setTintMode(Phaser.TintModes.MULTIPLY)); }
      await this.wait(big ? 70 : 35); // a held beat on impact
      if (!G.options.reducedFlashing) this.tweens.add({ targets: spr, alpha: 0.25, duration: 60, yoyo: true, repeat: 2, onComplete: () => spr.setAlpha(1) });
      await this.tw({ targets: spr, x: x0 - 6 * dir, scaleX: sx0 * 0.95, scaleY: sy0 * 1.03, duration: 60, ease: 'Quad.easeOut' });
      for (const d of [4, -3, 2, -1]) await this.tw({ targets: spr, x: x0 + d * dir, duration: 45, ease: 'Sine.easeInOut' });
      await this.tw({ targets: spr, x: x0, scaleX: sx0, scaleY: sy0, duration: 90, ease: 'Sine.easeOut' }); spr.setAlpha(1);
    }
    if (kind === 'faint') { // slump, then sink out of sight
      Audio.sfxPlay('faint'); this.cry(side, true);
      await this.tw({ targets: spr, scaleY: sy0 * 0.86, scaleX: sx0 * 1.05, duration: 160, ease: 'Sine.easeIn' });
      await this.tw({ targets: spr, y: y0 + 26, scaleY: sy0 * 0.55, alpha: 0, duration: 380, ease: 'Cubic.easeIn' });
    }
    if (kind === 'stat-up' || kind === 'stat-down') { Audio.sfxPlay(kind === 'stat-up' ? 'statup' : 'statdown'); await new Promise<void>(r => this.tweens.add({ targets: spr, y: spr.y + (kind === 'stat-up' ? -4 : 4), duration: 130, ease: 'Sine.easeInOut', yoyo: true, repeat: 1, onComplete: () => r() })); }
    if (kind === 'gather') { // the giant swells and glows as a warning: one turn to get ready
      Audio.sfxPlay('statup'); this.cry(side);
      const cx = spr.x, cy = spr.y - spr.displayHeight * 0.5, glow = this.add.ellipse(cx, cy, 40, 40, 0xff5a3a, 1).setAlpha(0).setDepth(spr.depth - 0.02);
      this.tweens.add({ targets: glow, alpha: 0.5, scaleX: 2.2, scaleY: 2, duration: 260, yoyo: true, repeat: 1, onComplete: () => glow.destroy() });
      for (let k = 0; k < 10; k++) { const m = this.add.rectangle(cx + (Math.random() - 0.5) * 60, spr.y - 2, 2, 2, k % 2 ? 0xffd23a : 0xff7a4a).setDepth(spr.depth + 0.2).setAngle(45); this.tweens.add({ targets: m, y: m.y - 40 - Math.random() * 20, alpha: 0, delay: k * 40, duration: 620, onComplete: () => m.destroy() }); }
      await this.tw({ targets: spr, scaleX: sx0 * 1.1, scaleY: sy0 * 1.1, duration: 260, ease: 'Sine.easeOut' }); await this.tw({ targets: spr, scaleX: sx0, scaleY: sy0, duration: 300, ease: 'Sine.easeInOut' }); await this.wait(120);
    }
    if (kind === 'bolt') { this.still(spr); Audio.sfxPlay('rustle'); await this.tw({ targets: spr, x: spr.x + 110, alpha: 0, duration: 380, ease: 'Quad.easeIn' }); return; }
    if (kind === 'status') { Audio.sfxPlay('status'); await this.wait(250); }
    if (kind === 'heal') { Audio.sfxPlay('heal'); await this.wait(200); }
    if (kind !== 'faint' && spr.visible && spr.alpha > 0.9) this.breathe(spr);
  }
  /** A weighted cast net: a dome of rope mesh with small weights along the rim, drawn around (0, 0) = the middle of its rim. */
  private makeNet(hw: number, h: number) {
    const g = this.add.graphics(), N = 7, pt = (u: number, f: number): [number, number] => [u * hw * Math.sin(f * Math.PI / 2) ** 0.8, -h * Math.cos(f * Math.PI / 2) + (f > 0.98 ? Math.abs(Math.sin(u * 9)) * 2 : 0)];
    for (const [w, col] of [[1.5, 0x3a2a14], [0.6, 0xf2ead0]] as const) {
      g.lineStyle(w, col, 1);
      for (let k = 0; k <= N; k++) { const u = -1 + 2 * k / N; g.beginPath(); for (let n = 0; n <= 10; n++) { const [x, y] = pt(u, n / 10); n ? g.lineTo(x, y) : g.moveTo(x, y); } g.strokePath(); } // ropes from the crown to the rim
      for (const f of [0.3, 0.52, 0.72, 0.88, 1]) { g.beginPath(); for (let n = 0; n <= 18; n++) { const u = -1 + n / 9, [x, y] = pt(u, f), sag = Math.sin((n % 2) * Math.PI / 2) * 1.2; n ? g.lineTo(x, y + sag) : g.moveTo(x, y + sag); } g.strokePath(); } // rings, sagging between the ropes
    }
    for (let k = 0; k <= N; k++) { const [x, y] = pt(-1 + 2 * k / N, 1); g.fillStyle(0x3a2a14).fillCircle(x, y + 1, 1.7).fillStyle(0xb8823a).fillCircle(x, y + 1, 1.1); }
    g.fillStyle(0x3a2a14).fillCircle(0, -h, 2).fillStyle(0xf2ead0).fillCircle(0, -h, 1.2);
    return this.add.container(0, 0, [g]).setDepth(20);
  }
  /** Throw the net: it flies up as a tight bundle, spreads open in the air, drops over the animal and pins it. The animal struggles once per
   *  wobble. Caught: the net is drawn tight around it. Escaped: the animal throws the net off. */
  private async capsuleAnim(wobbles: number, caught: boolean) {
    const fx = 176, fy = 66, foe = this.foeSpr; Audio.sfxPlay('throw');
    const net = this.makeNet(27, 44).setPosition(40, 100).setScale(0.16, 0.16);
    await new Promise<void>(r => { const o = { t: 0 }; this.tweens.add({ targets: o, t: 1, duration: 620, ease: 'Sine.easeOut', onUpdate: () => { const t = o.t, open = Math.max(0, (t - 0.45) / 0.55);
      net.x = 40 + (fx - 40) * t; net.y = 100 + (fy - 34 - 100) * t - 46 * Math.sin(Math.PI * t) + 44; net.angle = (1 - open) * (t * 620) + open * 0; net.setScale(0.16 + 0.94 * open, 0.16 + 0.5 * open); }, onComplete: () => r() }); });
    this.still(foe); net.angle = 0;
    await this.tw({ targets: net, x: fx, y: fy + 1, scaleX: 1, scaleY: 1, duration: 200, ease: 'Quad.easeIn' }); Audio.sfxPlay('bump');
    await Promise.all([this.tw({ targets: net, scaleY: 0.9, scaleX: 1.07, duration: 90, yoyo: true }), this.tw({ targets: foe, scaleY: foe.scaleY * 0.92, duration: 90, yoyo: true })]);
    for (let i = 0; i < wobbles; i++) { await this.wait(300); Audio.sfxPlay('wobble'); const d = i % 2 ? -1 : 1;
      await Promise.all([this.tw({ targets: foe, x: fx + 4 * d, angle: 5 * d, duration: 80, yoyo: true, repeat: 2 }), this.tw({ targets: net, x: fx + 3 * d, scaleX: 1.1, angle: 4 * d, duration: 80, yoyo: true, repeat: 2 })]); foe.setPosition(fx, fy).setAngle(0); net.setPosition(fx, fy + 1).setAngle(0).setScale(1, 1); }
    await this.wait(320);
    if (caught) { Audio.sfxPlay('caught');
      await Promise.all([this.tw({ targets: net, scaleX: 0.62, scaleY: 0.66, duration: 260, ease: 'Back.easeIn' }), this.tw({ targets: foe, scaleX: foe.scaleX * 0.62, scaleY: foe.scaleY * 0.62, duration: 260, ease: 'Back.easeIn' })]);
      for (let k = 0; k < 7; k++) { const a = -Math.PI * (0.1 + 0.8 * k / 6), st = this.add.star(fx, fy - 16, 4, 1.2, 3.4, 0xfff0a0).setDepth(21); this.tweens.add({ targets: st, x: fx + Math.cos(a) * 30, y: fy - 16 + Math.sin(a) * 26, alpha: 0, angle: 180, duration: 520, onComplete: () => st.destroy() }); }
      await this.wait(560); }
    else { Audio.sfxPlay('hit');
      this.tweens.add({ targets: net, x: fx + 34, y: fy - 62, angle: 70, alpha: 0, scaleX: 0.7, scaleY: 0.5, duration: 420, ease: 'Quad.easeOut', onComplete: () => net.destroy() });
      await this.tw({ targets: foe, y: fy - 9, duration: 130, yoyo: true, ease: 'Quad.easeOut' }); foe.setPosition(fx, fy); this.breathe(foe); }
  }

  /** 2.0 Safari Hunt: no fighting. Bait calms the organism, creeping closer makes the throw easier, and it may leave at any moment. */
  private async safari() {
    const foe = this.b.f, def = C.creatures[foe.species], name = def.commonName, s = G.s.safari!, h = newHunt();
    await this.say(`A wild ${name} is grazing ahead. It has not noticed you.`); if (foe.rare) await this.say('Its colours are different. This is a rare variant!');
    let result: 'caught' | 'run' = 'run';
    for (;;) {
      this.dlg.show(); this.dlg.body.setText('');
      const prompt = label(this, 8, 114, `Trust ${'\u25cf'.repeat(h.trust)}${'\u25cb'.repeat(3 - h.trust)}\nRange: ${RANGE_WORDS[h.close]}\nNet holds: ${Math.round(huntCatch(def.catchRate, h) * 100)}%`, { size: 8, w: 108, lines: 3, h: 40, depth: 305 });
      const v = await runMenu(this, [{ label: `Net x${s.nets}`, value: 'net', disabled: s.nets <= 0 }, { label: 'Bait', value: 'bait' }, { label: 'Creep', value: 'creep', disabled: h.close >= 3 }, { label: 'Leave', value: 'leave' }], { x: 118, y: 111, w: 121, cols: 2, rowH: 19, cancel: false, depth: 320, size: 8.5, grid: false });
      prompt.destroy();
      if (v === 'leave' || v == null) { await this.say('You back away quietly.'); break; }
      let t;
      if (v === 'net') { s.nets--; const roll = rollCatch(G.rng, huntCatch(def.catchRate, h)); await this.say('You throw a Reserve Net!'); await this.capsuleAnim(roll.wobbles, roll.caught);
        if (roll.caught) { healFull(C, foe); markCaught(foe.species); const where = addCreature(foe); s.caught++; await this.say(`Gotcha! The ${name} was netted.`); await this.dlg.say(`${name} was added to your Field Journal.`); if (where === 'archive') await this.dlg.say('Your party is full, so it was sent to the Field Station Archive.'); result = 'caught'; break; }
        t = afterMiss(h, name, G.rng); if (s.nets <= 0 && !t.fled) { for (const line of t.text) await this.say(line); await this.say('You are out of Reserve Nets.'); break; } }
      else { t = huntTurn(h, v as 'bait' | 'creep', name, G.rng); if (v === 'creep' && !t.fled) { const k = CR_BASE.front * (1 + 0.07 * h.close); this.still(this.foeSpr); await this.tw({ targets: this.foeSpr, scaleX: k, scaleY: k, duration: 260 }); this.breathe(this.foeSpr); } }
      for (const line of t.text) await this.say(line);
      if (t.fled) { this.still(this.foeSpr); await this.tw({ targets: this.foeSpr, x: 270, alpha: 0, duration: 380, ease: 'Quad.easeIn' }); break; }
    }
    this.dlg.hide(); this.cameras.main.fadeOut(300); await this.wait(320); Audio.stop(); this.req.onEnd(result);
  }
  private async run() {
    if (this.req.safari) return this.safari();
    await this.play(this.b.firstMessages());
    while (!this.b.over) {
      const action = await this.chooseAction(); if (!action) continue;
      await this.play(this.b.act(action));
      await this.handleLearns();
      if (!this.b.over) for (const side of ['player', 'foe'] as Side[]) this.drawPanel(side);
    }
    await this.finish();
  }
  private async chooseAction(): Promise<any> {
    const who = nameOf(C, this.b.p);
    this.dlg.show(); this.dlg.body.setText('');
    const prompt = label(this, 8, 116, `What will ${who} do?`, { size: 9, w: 108, lines: 3, h: 38, depth: 305 });
    const m = new Menu(this, [{ label: 'Fight', value: 'moves' }, { label: 'Bag', value: 'bag' }, { label: 'Party', value: 'party' }, { label: 'Run', value: 'run', disabled: !this.req.wild }], { x: 118, y: 111, w: 121, cols: 2, rowH: 19, cancel: false, depth: 320, size: 9.5, grid: false });
    const off = pump(this, m); const pauseBtn = backButton(this, 209, 3, 320, 'Menu', 28, 'menu');
    const pauseWatch = () => { if (Input.consume('menu')) { m.active = false; this.menuPage('pause', {}).then(() => { m.active = true; }); } };
    this.events.on('update', pauseWatch);
    const v = await m.choose(); this.events.off('update', pauseWatch); off(); m.destroy(); prompt.destroy(); pauseBtn.forEach(o => o.destroy());
    if (v === 'moves') return this.chooseMove();
    if (v === 'run') return { kind: 'run' };
    if (v === 'party') { if (!this.b.canSwitch()) { await this.say(`${who} is mired and can't switch out!`); return null; } const i = await this.choosePartner(true); return i == null || i === this.b.pi ? null : { kind: 'switch', index: i }; }
    if (v === 'bag' && this.req.bagShut) { await this.say(this.req.bagShut); return null; } // 2.5: the Stampede and League matches
    if (v === 'bag') { const r = await this.menuPage('bag', { mode: 'battle', wild: this.req.wild }); return r ? { kind: 'item', itemId: r.itemId, target: r.target } : null; }
    return null;
  }
  private async chooseMove() {
    const cr = this.cre('player');
    if (cr.moves.every(m => m.sp <= 0)) { await this.say(`${nameOf(C, cr)} is out of Stamina for every move!`); return { kind: 'move', index: 0 }; } const objs: Phaser.GameObjects.GameObject[] = [tablet(this, 164, 111, 75, 48, 0xf6ecd4, 320)];
    objs.push(...backButton(this, 210, 113.5, 322));
    const spT = label(this, 170, 114.5, '', { size: 7.5, w: 38, depth: 321 }), catT = label(this, 170, 122, '', { size: 7, min: 6, w: 66, depth: 321 }), fxT = label(this, 170, 129.5, '', { size: 6.5, min: 5.6, w: 66, lines: 2, h: 18, depth: 321 }), hintT = label(this, 236, 149, '', { size: 7.5, weight: 900, w: 26, align: 'right', depth: 322 }); objs.push(spT, catT, fxT, hintT);
    const typeObjs: Phaser.GameObjects.GameObject[] = [];
    // Each move shows its power, accuracy and effect, and (against a species you have met before) how well its type does.
    const known = !this.dbl && ((this.req.knownFoes ?? []).includes(this.b.f.species) || G.s.journal.caught.includes(this.b.f.species)); // in doubles the hint is shown when you pick the target
    const show = (i: number) => { const m = cr.moves[i]; if (!m) return; const d = C.moves[m.id]; setLabel(spT, `SP ${m.sp}/${d.stamina}`);
      setLabel(catT, d.category === 'Display' ? `Status  Acc ${d.accuracy}` : `Pow ${d.power}  Acc ${d.accuracy}`); setLabel(fxT, moveBlurb(d) || (d.category === 'Natural' ? 'Special attack' : 'Physical attack'));
      const eff = d.category === 'Display' ? 1 : effectiveness(C.types, d.type, C.creatures[this.cre('foe').species].types);
      setLabel(hintT, !known || eff === 1 ? '' : eff === 0 ? 'None' : eff > 1 ? 'Strong' : 'Weak'); hintT.setTint(eff > 1 ? 0x2e7d32 : 0xa33a2a);
      typeObjs.forEach(o => o.destroy()); typeObjs.length = 0; typeObjs.push(...typeBadge(this, 170, 148, d.type, 322, 40)); };
    show(0);
    const v = await runMenu(this, cr.moves.map((m, i) => ({ label: C.moves[m.id].name, value: i, disabled: m.sp <= 0 })), { x: 1, y: 111, w: 163, cols: 2, rowH: 19, depth: 320, onMove: show, size: 8.5 });
    objs.forEach(o => o.destroy()); typeObjs.forEach(o => o.destroy());
    if (v == null) return null;
    return { kind: 'move', index: v };
  }
  private menuPage(page: string, extra: Record<string, any>): Promise<any> {
    return new Promise(res => { this.scene.launch('Menu', { page, ...extra, from: 'Battle', onClose: (r: any) => res(r) }); this.scene.pause(); });
  }
  private async choosePartner(cancel: boolean): Promise<number | null> {
    for (;;) { const r = await this.menuPage('party', { mode: 'battle', active: this.b.pi, cancel }); if (r != null || cancel) return r ?? null; }
  }
  private async handleLearns() {
    while (this.b.pendingLearn.length) {
      const { creature, move } = this.b.pendingLearn.shift()!; const mn = C.moves[move].name, n = nameOf(C, creature);
      await this.dlg.say(`${n} wants to learn ${mn}, but already knows four moves. Forget one?`, undefined, true);
      const slot = await runMenu(this, [...creature.moves.map((m, i) => ({ label: C.moves[m.id].name, value: i })), { label: `Keep old moves`, value: -1 }], { x: 118, y: 36, w: 120, depth: 330 });
      if (slot != null && slot >= 0) { const old = C.moves[creature.moves[slot].id].name; resolveLearn(C, creature, move, slot); await this.say(`${n} forgot ${old} and learned ${mn}!`); }
      else await this.say(`${n} did not learn ${mn}.`);
    }
  }
  private async finish() {
    const r = this.b.result!;
    if (r === 'caught' && this.b.caught) { const c = this.b.caught; markCaught(c.species); const where = addCreature(c); await this.dlg.say(`${C.creatures[c.species].commonName} was added to your Field Journal and fully healed.`); if (where === 'archive') await this.dlg.say('Your party is full, so it was sent to the Field Station Archive.'); }
    if (r === 'win') { Audio.play('victory'); await this.wait(300); } else if (r === 'lose') { Audio.play('defeat'); await this.wait(900); }
    this.dlg.hide(); this.cameras.main.fadeOut(300); await this.wait(320); Audio.stop(); this.req.onEnd(r);
  }
}
export const _k = { runMenu, W };

