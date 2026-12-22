import Phaser from 'phaser';
import { Input } from '../input';
import { Audio } from '../audio/tracker';
import { C } from '../core/content';
import { ensureFx } from './battleFx';
import { G, saveGame, healParty, giveItem, markSeen, spawn, spawnWild, addCreature, awardSeal, RARE_ODDS } from '../state';
import { afterCatch, breaks, streakPull, streakRareOdds, STREAK_CAP } from '../core/streak';
import { weighted, randInt } from '../core/rng';
import { DialogBox, pump, runMenu, label, setLabel, tablet, W, applyCamera, View, INK, AMBER, primary, viewH } from '../ui/ui';
import { DV, OPP, DIR_ROW, crTex, CR_STARTER, type Dir } from '../world/sprites';
import { ISLANDS, islandOf } from '../world/islands';
import { TRIALS, TRIAL_COUNT, TRAIL_MAPS, trialOfMap, trialOf, sealCount, hasSeal, ferryOpen, ferryLockText } from '../world/story';
import { SONGS } from '../audio/songs';
import { fmtTime } from '../ui/ui';
import type { Creature } from '../core/types';
import { fossilSpecies, JOURNAL_PRIZES } from '../core/fossil';
import { nameOf, maxHp } from '../core/creature';
import { crTexOf } from '../world/sprites';
import { GIANT_BARS, giantLevel, GIANT_SCALE, giantSpecies, giantPrize, LEGENDS, LEGEND_TURNS, LEGEND_BOLTS, huntTrails, legendsOpen, type Legend } from '../core/giants';
import { rematchTeam, REMATCH_REWARD, REMATCH_HELD } from '../core/rematch';
import { STAMPEDE_SEALS, STAMPEDE_FEE, STAMPEDE_MARKS, BOOSTS, EDGE_MAX, waveKind, waveLevel, waveEdge, waveSpecies, wavePrize, offerBoosts, applyBoost, newEdge, edgeStats, type BoostId } from '../core/stampede';
import { LEAGUE_ROUNDS, CHAMPION, drawBracket, leagueTeam, leagueEdge, leagueHeals, leaguePrize, type Entrant, type Bracket } from '../core/league';
import { SAFARI_FEE, SAFARI_NETS, SAFARI_STEPS, SAFARI_RATE, SAFARI_RARE_ODDS, reservePool, reserveLevel, reserveOpen } from '../core/safari';
import { dayFraction, dayPhase, dayLight, NIGHT_LEGEND_BOOST, SIGHTING_BOOST, sightingTrail, type DayPhase } from '../core/daytime';
import { BattleScene } from './BattleScene';
import { ensureBattleBg } from './BootScene';

type Props = Record<string, any>;
/** assets/tiles.json: what the 4x tileset contains (written by scripts/art/tiles.ts). */
interface TileInfo { px: number; margin: number; spacing: number; cols: number; names: Record<number, string>; family: Record<string, string>; order: string[]; edge: Record<string, number>; pool?: Record<string, number>; cover: Record<string, number>; sway: Record<string, number>; fringe: Record<string, [number, number]>; glint: number; fleck: Record<string, number>; alpha: string[]; base: string[] }
/** A legend is called by its organism's own name (the player asked for this); a star before the name marks it. */
const legendName = (l: { species: string }) => C.creatures[l.species].commonName;
/** 2.4: something placed on a trail while the game runs: a roaming giant, a hunted legend, or the signs a legend left behind. */
interface Roamer { kind: 'giant' | 'legend' | 'tracks'; id: string; species: string; x: number; y: number; img: Phaser.GameObjects.Image | Phaser.GameObjects.Container; extra: Phaser.GameObjects.GameObject[]; next: number; walking: boolean; wet: boolean; bolts: number }
interface Npc { name: string; x: number; y: number; dir: Dir; sprite?: Phaser.GameObjects.Sprite; props: Props; kind: string; home?: { x: number; y: number }; nextWander?: number; walking?: boolean }
const propsOf = (o: { properties?: { name: string; value: any }[] }): Props => Object.fromEntries((o.properties ?? []).map(p => [p.name, p.value]));
const STARTER_COUNTER: Record<string, string> = { dolphin: 'venus-flytrap', 'venus-flytrap': 'ghost-fungus', 'ghost-fungus': 'dolphin', allosaurus: 'mammuthus', stegosaurus: 'allosaurus', mammuthus: 'stegosaurus' };
export interface BattleRequest { /** the backdrop picture chosen and loaded for this battle (3.0.4) */ bgKey?: string; /** two organisms a side (2.1); trainer battles only */ double?: boolean; /** a Safari Hunt meeting (2.0): no battle, only bait, creeping and Reserve Nets */ safari?: boolean; /** part of the day outdoors (2.0): picks the backdrop light for a wild meeting */ phase?: DayPhase; /** an Alpha den fight (1.7): the wild foe picks its moves well */ alpha?: boolean; /** a roaming giant (2.4) */ giant?: boolean; /** a hunted legend (2.4): it slips away after this many turns */ fleeAfter?: number; /** 2.5: the Bag stays shut, with this line as the reason */ bagShut?: string; /** 2.5: Stampede boosts on the player's stats */ edge?: Partial<Record<'atk' | 'def' | 'ins' | 'res' | 'spd', number>>; /** 2.5: a multiplier on the foe's stats */ foeEdge?: number; /** 2.5: how the opponent thinks, when the usual rule does not fit */ ai?: 'random' | 'keen' | 'smart'; /** 2.5: salves the opponent may use */ foeHeals?: number; /** 2.5: a word for the foe's name plate in place of its life stage */ tag?: string; wild: boolean; foe: Creature[]; trainerId?: string; trainerName?: string; /** Trial number when the opponent is a Warden */ seal?: number; /** opposing species the player had already met before this battle (they get strong/weak hints) */ knownFoes?: string[]; bg: string; canLose?: boolean; /** Battle song id; BattleScene picks the usual one when omitted. */ music?: string }
/** A song id if the music set has it, otherwise a fallback that always exists. */
const song = (id: string, fallback: string) => (SONGS[id] ? id : fallback);
const WALK_MS = 150, RUN_MS = 118, BIKE_MS = 84; // 2.0: the player found sprint too fast; run is now about a quarter quicker than walking, the bike well under twice
export const BIKE_PRICE = 800;

/** Loose objects that can be searched, with the chance that something is inside. */
const LOOT: Record<string, { name: string; chance: number }> = { barrel: { name: 'barrel', chance: 0.6 }, crate: { name: 'crate', chance: 0.6 }, bones: { name: 'old bones', chance: 0.5 }, skull: { name: 'skull', chance: 0.5 }, cannon: { name: 'old cannon', chance: 0.55 }, anchor: { name: 'anchor', chance: 0.5 }, jolly: { name: 'pirate flag', chance: 0.55 }, shells: { name: 'shells', chance: 0.3 }, starfish: { name: 'starfish', chance: 0.3 } };
const LOOT_POOL = [['amber-capsule', 'fern-poultice', 'clay-wrap'], ['resin-capsule', 'cycad-salve', 'smoke-bundle'], ['copal-capsule', 'horsetail-tonic', 'reviving-root'], ['deep-amber-capsule', 'ginkgo-draught', 'spring-flask']];
export class OverworldScene extends Phaser.Scene {
  constructor() { super('Overworld'); }
  map!: Phaser.Tilemaps.Tilemap; mapName = ''; mapProps: Props = {}; coll: number[][] = []; zones: { zone: string; x: number; y: number; w: number; h: number }[] = [];
  warps: { x: number; y: number; w: number; props: Props }[] = []; triggers: { x: number; y: number; w: number; h: number; props: Props }[] = []; npcs: Npc[] = [];
  player!: Phaser.GameObjects.Sprite; shadow!: Phaser.GameObjects.Ellipse; px = 0; py = 0; dir: Dir = 'down'; busy = false; dlg!: DialogBox; layers: Phaser.GameObjects.GameObject[] = [];
  private stepsSinceBattle = 0; private turnHold = 0;
  /** The step in progress: from (fx,fy) to (px,py), t ms into `dur`. */
  private mv: { fx: number; fy: number; t: number; dur: number } | null = null;
  private path: { x: number; y: number }[] = []; private pathTarget: Npc | null = null; private menuBtn!: Phaser.GameObjects.Container;

  create(data: { fromSave?: boolean }) {
    applyCamera(this);
    this.dlg = new DialogBox(this, 300, true); pump(this, this.dlg);
    const s = G.s; this.dir = s.dir; this.busy = false; this.mv = null; this.path = [];
    this.loadMap(s.map, s.x, s.y, false);
    this.events.on(Phaser.Scenes.Events.RESUME, () => { Audio.play(this.mapSong()); this.mv = null; });
    this.input.on(Phaser.Input.Events.POINTER_UP, (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => this.onTap(p, over));
    this.buildMenuButton();
    if (data.fromSave) this.cameras.main.fadeIn(300);
    
  }
  /** Small always-visible buttons (MENU, SPRINT, and BIKE once owned), easy to hit with a mouse or finger. */
  private chips: Record<string, { c: Phaser.GameObjects.Container; lit: Phaser.GameObjects.Graphics }> = {}; private sprintLock = false;
  private chip(id: string, x: number, w: number, text: string, onTap: () => void) {
    const g = this.add.graphics(); g.fillStyle(0x000000, 0.25).fillRoundedRect(x + 0.5, 3.75, w, 13, 4); g.fillStyle(INK, 0.85).fillRoundedRect(x, 3, w, 13, 4); g.lineStyle(0.75, AMBER, 1).strokeRoundedRect(x + 0.4, 3.4, w - 0.8, 12.2, 3.6);
    const lit = this.add.graphics(); lit.fillStyle(AMBER, 0.55).fillRoundedRect(x + 1, 4, w - 2, 11, 3).setVisible(false);
    const t = label(this, x + w / 2, 9.7, text, { light: true, size: 6.6, weight: 900, align: 'center', originY: 0.5 });
    const z = this.add.zone(x, 3, w, 13).setOrigin(0).setScrollFactor(0).setInteractive({ useHandCursor: true });
    z.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, (p: Phaser.Input.Pointer, _x: any, _y: any, ev: Phaser.Types.Input.EventData) => { ev.stopPropagation(); if (!primary(p)) return; if (this.dlg.busy) { Input.tap('confirm'); return; } if (!this.busy) { this.path = []; onTap(); } });
    const c = this.add.container(0, 0, [g, lit, t, z]).setDepth(450).setScrollFactor(0, 0, true); this.chips[id] = { c, lit }; return c;
  }
  private buildMenuButton() {
    this.chips = {};
    this.menuBtn = this.chip('menu', W - 38, 34, 'MENU', () => this.openMenu());
    this.chip('sprint', W - 76, 36, 'SPRINT', () => { this.sprintLock = !this.sprintLock; Audio.sfxPlay('confirm'); this.toast(this.sprintLock ? 'Sprint on' : 'Sprint off', 600); });
    this.chip('bike', W - 106, 28, 'BIKE', () => this.toggleBike());
  }
  // ---------------- the trail bike ----------------
  private bikeG?: Phaser.GameObjects.Graphics; private bikeDir = '';
  get riding() { return !!G.s.flags.bike && !!G.s.flags.riding && !this.mapProps.indoor; }
  toggleBike() {
    if (!G.s.flags.bike) return;
    if (this.mapProps.indoor) { this.toast('No riding indoors.', 800); return; }
    G.s.flags.riding = !G.s.flags.riding; Audio.sfxPlay('confirm'); this.toast(G.s.flags.riding ? 'You hop on the trail bike.' : 'You hop off the bike.', 800); this.syncHud();
  }
  /** Keep the chips and the bike drawing in step with the game state. Called every frame; cheap. */
  private syncHud() {
    const free = !this.busy && !this.dlg.busy, show = free || !!this.mv;
    this.menuBtn.setVisible(show); this.chips.sprint.c.setVisible(show && !this.riding && !matchMedia('(pointer: coarse)').matches); this.chips.sprint.lit.setVisible(this.sprintLock);
    this.chips.bike.c.setVisible(show && !!G.s.flags.bike && !this.mapProps.indoor); this.chips.bike.lit.setVisible(this.riding);
    const r = this.riding;
    if (!r) { if (this.bikeG) { this.bikeG.destroy(); this.bikeG = undefined; this.bikeDir = ''; this.player?.setOrigin(0.5, 2 / 3); } return; }
    if (!this.player?.active) return;
    if (!this.bikeG || !this.bikeG.active) { this.bikeG = this.add.graphics(); this.bikeDir = ''; this.player.setOrigin(0.5, 2 / 3 + 0.09); }
    const g = this.bikeG; g.setPosition(this.player.x, this.player.y + 3).setDepth(this.player.depth + 0.01);
    const spin = this.mv ? Math.floor(this.mv.t / 40) % 2 : 0, key = this.dir + spin; if (key === this.bikeDir) return; this.bikeDir = key; g.clear();
    const tyre = 0x1c1a1a, rim = 0xb9c2c8, frame = 0xc8352b, steel = 0x3a3f46;
    if (this.dir === 'left' || this.dir === 'right') {
      const f = this.dir === 'right' ? 1 : -1;
      for (const wx of [-4.6, 4.6]) { g.fillStyle(tyre, 1).fillCircle(wx, 2.2, 3.3); g.fillStyle(rim, 1).fillCircle(wx, 2.2, 2.2); g.fillStyle(0x8fd0e8, 0.25).fillCircle(wx, 2.2, 1.9); g.lineStyle(0.45, steel, 1); for (let a = 0; a < 4; a++) { const an = a * Math.PI / 4 + spin * Math.PI / 8; g.lineBetween(wx - Math.cos(an) * 2.1, 2.2 - Math.sin(an) * 2.1, wx + Math.cos(an) * 2.1, 2.2 + Math.sin(an) * 2.1); } g.fillStyle(steel, 1).fillCircle(wx, 2.2, 0.6); }
      g.lineStyle(1.1, frame, 1); g.lineBetween(-4.6, 2.2, -1.2 * f, -2.2); g.lineBetween(-1.2 * f, -2.2, 3.4 * f, -2.6); g.lineBetween(3.4 * f, -2.6, 4.6 * f, 2.2); g.lineBetween(-1.2 * f, -2.2, 0.4 * f, 2.2); g.lineBetween(0.4 * f, 2.2, -4.6 * f, 2.2); g.lineBetween(0.4 * f, 2.2, 3.4 * f, -2.6);
      g.lineStyle(0.9, steel, 1); g.lineBetween(3.4 * f, -2.6, 3.0 * f, -4.6); g.lineBetween(2.2 * f, -4.8, 4.2 * f, -4.4); g.fillStyle(0x2a1c12, 1).fillRoundedRect(-2.6 * f - 1.4, -3.4, 2.8, 1.1, 0.5);
    } else {
      g.fillStyle(tyre, 1).fillEllipse(0, 2.4, 2.6, 6.6); g.fillStyle(rim, 1).fillEllipse(0, 2.4, 1.0, 4.6);
      g.lineStyle(1.1, frame, 1); g.lineBetween(-1.3, -1.6, -1.3, 2.2); g.lineBetween(1.3, -1.6, 1.3, 2.2);
      g.lineStyle(0.9, steel, 1); g.lineBetween(-4.2, -2.4, 4.2, -2.4); g.fillStyle(0x2a1c12, 1).fillRect(-5, -3, 1.6, 1.2).fillRect(3.4, -3, 1.6, 1.2);
    }
  }
  // ---------------- map loading ----------------
  loadMap(name: string, tx: number, ty: number, announce = true, runEnter = true) {
    this.clearRoamers();
    this.layers.forEach(l => { this.tweens.killTweensOf(l); l.destroy(); }); this.layers = []; this.npcs.forEach(n => n.sprite?.destroy()); this.npcs = []; this.player?.destroy(); this.shadow?.destroy();
    this.covers.forEach(c => c.destroy()); this.covers = [];
    this.mapName = name; const TI = this.tileInfo();
    // Maps are written in 16-unit tiles; the art is 4x. Tell the parser the real tile size, then draw every layer at 1/4 scale. Game logic stays in 16-unit tiles.
    { const d = this.cache.tilemap.get('map-' + name).data; if (d.tilewidth !== TI.px) { d.tilewidth = d.tileheight = TI.px; for (const t of d.tilesets ?? []) { const img = this.textures.get('tiles').getSourceImage(); t.tilewidth = t.tileheight = TI.px; t.margin = TI.margin; t.spacing = TI.spacing; t.imagewidth = img.width; t.imageheight = img.height; t.columns = TI.cols; } } }
    const map = this.make.tilemap({ key: 'map-' + name }); this.map = map;
    const ts = map.addTilesetImage('strata-tiles', 'tiles', TI.px, TI.px, TI.margin, TI.spacing)!;
    this.mapProps = Object.fromEntries(((map.properties as any[]) ?? []).map(p => [p.name, p.value]));
    const K = 16 / TI.px, ground = map.createLayer('ground', ts, 0, 0)!.setDepth(0).setScale(K), decor = map.createLayer('decor', ts, 0, 0)!.setDepth(1).setScale(K), above = map.createLayer('above', ts, 0, 0)!.setDepth(90).setScale(K);
    this.layers.push(ground, decor, above); this.dressGround(map, ts, ground as Phaser.Tilemaps.TilemapLayer, K);
    this.ambience(); this.daylight(true); if (!this.mapProps.safari && G.s.safari) G.s.safari = undefined; this.drawSafariHud();
    const cl = map.getLayer('collision')!; this.coll = cl.data.map(row => row.map(t => (t.index > 0 ? 1 : 0)));
    for (const k of Object.keys(G.s.flags)) if (k.startsWith(`loot:${name}:`)) { const [x, y] = k.split(':').slice(2).map(Number); map.removeTileAt(x, y, true, false, 'decor'); if (this.coll[y]) this.coll[y][x] = 0; } // 1.6.3: searched objects stay gone
    const obj = (n: string) => map.getObjectLayer(n)?.objects ?? [];
    this.zones = obj('encounters').map(o => ({ zone: propsOf(o).zone, x: o.x! / 16, y: o.y! / 16, w: o.width! / 16, h: o.height! / 16 }));
    this.warps = obj('warps').map(o => ({ x: o.x! / 16, y: o.y! / 16, w: o.width! / 16, props: propsOf(o) }));
    this.triggers = obj('triggers').map(o => ({ x: o.x! / 16, y: o.y! / 16, w: o.width! / 16, h: o.height! / 16, props: propsOf(o) }));
    for (const o of obj('npcs')) {
      const p = propsOf(o); if (p.hideIfFlag && G.s.flags[p.hideIfFlag]) continue; if (p.showIfFlag && !G.s.flags[p.showIfFlag]) continue;
      const n: Npc = { name: o.name, x: o.x! / 16, y: o.y! / 16, dir: (p.dir ?? 'down') as Dir, props: p, kind: o.type ?? 'npc' };
      if (p.gate && this.gateOpen(p)) { this.openGateTile(n.x, n.y); continue; }
      if (p.sprite) { n.sprite = this.add.sprite(n.x * 16 + 8, n.y * 16 + 8, this.textures.exists('char-' + p.sprite) ? 'char-' + p.sprite : 'char-hiker', DIR_ROW[n.dir] * 3).setOrigin(0.5, 2 / 3).setScale(0.25).setDepth(10 + n.y + 0.5); n.home = { x: n.x, y: n.y }; n.nextWander = this.time.now + 1500 + Math.random() * 3000; }
      this.npcs.push(n);
    }
    this.px = tx; this.py = ty; G.s.map = name; G.s.x = tx; G.s.y = ty; this.mv = null; this.path = [];
    this.shadow = this.add.ellipse(tx * 16 + 8, ty * 16 + 14, 10, 3.5, 0x000000, 0.25).setDepth(9).setVisible(false); // the soft shadow is painted into the 4x sprite now
    this.player = this.add.sprite(tx * 16 + 8, ty * 16 + 8, 'char-player-' + G.s.player.look, DIR_ROW[this.dir] * 3).setOrigin(0.5, 2 / 3).setScale(0.25).setDepth(10 + ty + 0.5);
    const gids = (k: string) => new Set(String(this.mapProps[k] ?? '').split(',').filter(Boolean).map(Number)); this.wetGids = gids('wetGids'); this.tallGids = gids('tallGids'); this.setCovers([[tx, ty]]); this.spawnRoamers();
    this.updateCamera();
    Audio.play(this.mapSong());
    if (announce) this.banner(this.mapProps.title ?? name);
    if (name !== 'field-station' || G.s.flags.gotStarter) { const isle = islandOf(name); if (isle && !G.s.flags['visited:' + isle.id]) G.s.flags['visited:' + isle.id] = true; }
    if (runEnter && this.enterPending()) { this.busy = true; this.time.delayedCall(350, () => this.runScript(this.mapProps.onEnter)); }
  }
  /** True while this map's arrival scene has not been played yet. */
  private enterPending() { return !!this.mapProps.onEnter && !!C.scripts[this.mapProps.onEnter] && !G.s.flags[this.mapProps.onEnterIfNotFlag]; }
  /** The map's song. Trial Halls ask for 'trial'; until the music set has it they play their island's song. */
  private mapSong() { const id = this.mapProps.music ?? 'town'; if (SONGS[id]) return id; const isle = islandOf(this.mapName); return isle && SONGS[isle.id] ? isle.id : 'route'; }
  // ---------------- gates ----------------
  /** A Trial Gate opens when every trail trainer it names is beaten; a Seal gate opens for the holder of its Seal. */
  private gateOpen(p: Props) { return p.gate === 'trail' ? String(p.need ?? '').split(',').filter(Boolean).every(id => G.s.flags['beat:' + id]) : hasSeal(G.s, p.seal); }
  private openGateTile(x: number, y: number) { this.map.removeTileAt(x, y, true, false, 'decor'); if (this.coll[y]) this.coll[y][x] = 0; }
  /** Open any gate whose condition has just been met. Returns true if one opened. */
  private refreshGates() {
    const open = this.npcs.filter(n => n.kind === 'gate' && this.gateOpen(n.props)); if (!open.length) return false;
    for (const g of open) this.openGateTile(g.x, g.y); this.npcs = this.npcs.filter(n => !open.includes(n));
    Audio.sfxPlay('door');
    return true;
  }
  private gateText(p: Props) {
    if (p.gate === 'seal') return `This gate is sealed. It opens only for a holder of the ${trialOf(p.seal).seal}.`;
    const left = String(p.need ?? '').split(',').filter(id => id && !G.s.flags['beat:' + id]).length;
    return `The Trial Gate is shut. ${left === 1 ? 'One trail trainer still waits' : `${left} trail trainers still wait`} along this trail. Beat ${left === 1 ? 'them' : 'them all'} and it will open.`;
  }
  /** Keep the player centred; small rooms sit in the middle of the screen. Scroll snaps to whole device pixels so nothing shimmers. */
  private updateCamera() {
    const cam = this.cameras.main, mw = this.map.width * 16, mh = this.map.height * 16, R = View.R;
    const sx = mw <= W ? (mw - W) / 2 : Phaser.Math.Clamp(this.player.x - W / 2, 0, mw - W);
    const VH = viewH(this), sy = mh <= VH ? (mh - VH) / 2 : Phaser.Math.Clamp(this.player.y - VH / 2 - 4, 0, mh - VH);
    cam.setScroll(Math.round(sx * R) / R, Math.round(sy * R) / R);
  }
  private bannerObjs: Phaser.GameObjects.GameObject[] = [];
  banner(title: string) {
    this.bannerObjs.forEach(o => { this.tweens.killTweensOf(o); o.destroy(); });
    const t = label(this, 12, -19, title, { depth: 401, size: 9, weight: 900, w: 180 }); const w = t.width + 16; const box = tablet(this, 4, -22, w, 18, 0xf6ecd4, 400);
    this.bannerObjs = [box, t];
    this.tweens.add({ targets: [box, t], y: '+=26', duration: 260, ease: 'Back.easeOut', hold: 1700, yoyo: true, onComplete: () => { box.destroy(); t.destroy(); } });
  }
  private toastObjs: Phaser.GameObjects.GameObject[] = [];
  toast(s: string, ms = 1100) {
    this.toastObjs.forEach(o => { this.tweens.killTweensOf(o); o.destroy(); }); // a newer notice replaces the one showing
    const t = label(this, W / 2, 27, s, { light: true, depth: 402, size: 8, align: 'center', w: 220, lines: 2, h: 22, shadow: true });
    const bg = this.add.graphics().setScrollFactor(0).setDepth(401).fillStyle(INK, 0.8).fillRoundedRect(W / 2 - t.width / 2 - 6, 26, t.width + 12, t.height + 1, 4);
    this.toastObjs = [t, bg];
    this.tweens.add({ targets: [t, bg], alpha: 0, delay: ms, duration: 400, onComplete: () => { t.destroy(); bg.destroy(); } });
  }
  // ---------------- movement ----------------
  blocked(x: number, y: number) {
    if (x < 0 || y < 0 || x >= this.map.width || y >= this.map.height) return true;
    if (this.coll[y]?.[x]) return true;
    if (this.roamers.some(r => r.x === x && r.y === y)) return true;
    return this.npcs.some(n => n.x === x && n.y === y && (n.sprite || n.kind === 'sign' || n.kind === 'gate'));
  }
  setFacing(d: Dir) { this.dir = d; G.s.dir = d; this.player.anims.stop(); this.player.setFrame(DIR_ROW[d] * 3); }
  override update(time: number, dt: number) {
    if (time > this.dayNext) { this.dayNext = time + 1000; this.daylight(); }
    this.updateNpcs(time); this.updateRoamers(time);
    const free = !this.busy && !this.dlg.busy; this.syncHud();
    if (free && !this.mv && G.s.flags.gotStarter && !G.s.flags.menuHintShown) { G.s.flags.menuHintShown = true; this.toast(matchMedia('(pointer: coarse)').matches ? 'Tip: hold B to sprint. Tap MENU for the menu. Tap the ground to walk, or water to fish.' : 'Tip: hold Shift or click SPRINT to run. Click MENU or press Esc for the menu. Click the ground to walk.', 4200); }
    if (this.mv) { this.advance(dt); this.updateCamera(); return; }
    this.updateCamera();
    if (this.busy || this.dlg.busy) return;
    // 1.6: on the touch pad B never opens the menu (holding it sprints); Esc and right-click still do on a computer
    if (Input.consume('menu') || (Input.consume('back') && !Input.fromPad('back'))) { this.path = []; this.openMenu(); return; }
    if (Input.consume('confirm')) { this.path = []; this.interact(); return; }
    if (Input.consume('bike')) { this.toggleBike(); }
    this.tryStep(dt, 0);
  }
  /** Read input (or the tap path) and start the next step. Returns true if a step started. */
  private tryStep(dt: number, carry: number): boolean {
    let d = (['up', 'down', 'left', 'right'] as Dir[]).find(k => Input.isHeld(k) || Input.pressed(k));
    if (d) this.path = [];
    if (!d && this.path.length) {
      const n = this.path[0]; d = n.x > this.px ? 'right' : n.x < this.px ? 'left' : n.y > this.py ? 'down' : 'up';
      if (this.blocked(n.x, n.y)) { this.path = []; d = undefined; }
    }
    if (!d) {
      this.turnHold = 0; if (this.player.anims.isPlaying) this.setFacing(this.dir);
      if (this.pathTarget) { const t = this.pathTarget; this.pathTarget = null; const dd: Dir = t.x > this.px ? 'right' : t.x < this.px ? 'left' : t.y > this.py ? 'down' : 'up'; this.setFacing(dd); this.interact(); }
      return false;
    }
    const fromPath = !!this.path.length && !Input.isHeld(d);
    if (!fromPath && d !== this.dir && !this.player.anims.isPlaying && carry === 0) { this.setFacing(d); this.turnHold = 80; return false; }
    if (!fromPath && this.turnHold > 0) { this.turnHold -= dt; if (!Input.isHeld(d)) return false; }
    this.dir = d; G.s.dir = d;
    const [dx, dy] = DV[d], nx = this.px + dx, ny = this.py + dy;
    if (this.blocked(nx, ny)) { this.setFacing(d); if (Input.pressed(d)) Audio.sfxPlay('bump'); this.path = []; return false; }
    if (fromPath) this.path.shift();
    const ride = this.riding, run = ride || Input.isHeld('run') || Input.padHeld('back') || this.sprintLock || (fromPath && this.path.length > 3);
    const key = `player-${G.s.player.look}-walk-${d}`;
    if (ride) { this.player.anims.stop(); this.player.setFrame(DIR_ROW[d] * 3); }
    else if (this.player.anims.currentAnim?.key !== key || !this.player.anims.isPlaying) this.player.anims.play({ key, frameRate: run ? 14 : 10 }, true);
    else this.player.anims.msPerFrame = 1000 / (run ? 14 : 10);
    this.mv = { fx: this.px, fy: this.py, t: carry, dur: ride ? BIKE_MS : run ? RUN_MS : WALK_MS };
    this.px = nx; this.py = ny; G.s.x = nx; G.s.y = ny;
    this.setCovers([[this.mv.fx, this.mv.fy], [nx, ny]]); this.rustle(nx, ny); this.tracks(this.mv.fx, this.mv.fy, d, run, ride);
    return true;
  }
  // ---------------- ground dressing, tall grass and shallows (rendering only) ----------------
  /** 2.3: sprinting kicks up dust behind you, and sand, snow and mud keep your footprints (or the bike's tyre line) for a moment. */
  private tracks(x: number, y: number, d: Dir, run: boolean, ride: boolean) {
    const t = (this.layers[0] as Phaser.Tilemaps.TilemapLayer | undefined)?.getTileAt(x, y); if (!t || this.tallGids.has(t.index) || this.wetGids.has(t.index) || this.mapProps.indoor) return;
    const TI = this.tileInfo(), fam = TI.family[TI.names[t.index - 1]] ?? '', cx = x * 16 + 8, cy = y * 16 + 13, [dx, dy] = DV[d], soft = fam === 'sand' || fam === 'snow' || fam === 'mud';
    if (soft) { const col = fam === 'snow' ? 0x8fa6c4 : fam === 'mud' ? 0x3d2c1c : 0x8a6a3c, side = dx !== 0;
      const marks = ride ? [this.add.rectangle(cx, cy, side ? 15 : 2, side ? 2 : 15, col, 0.5)] : [-1, 1].map(k => this.add.ellipse(cx + (side ? k * 3 : k * 2.5), cy + (side ? k * 1.5 : k * 2), side ? 4 : 2.6, side ? 2.6 : 4, col, 0.55));
      for (const m of marks) { m.setDepth(1.5); this.tweens.add({ targets: m, alpha: 0, delay: 900, duration: 1400, onComplete: () => m.destroy() }); } }
    if (run) { const col = fam === 'snow' ? 0xffffff : fam === 'grass' ? 0xd8e6b0 : fam === 'mud' || fam === 'peat' ? 0x7a6248 : fam === 'sand' ? 0xb8935a : 0xe6d2a8;
      for (let k = 0; k < 3; k++) { const p = this.add.ellipse(cx - dx * 3 + (k - 1) * 3 * Math.abs(dy), cy - dy * 2 + (k - 1) * 1.5 * Math.abs(dx), 4, 3, col, 0.7).setDepth(10 + y + 0.4);
        this.tweens.add({ targets: p, x: p.x - dx * (5 + k * 2) + (k - 1) * 2, y: p.y - dy * 4 - 4 - k, scaleX: 2, scaleY: 2, alpha: 0, delay: k * 30, duration: 380 + k * 40, ease: 'Quad.easeOut', onComplete: () => p.destroy() }); } }
  }
  private covers: Phaser.GameObjects.Image[] = []; private wetGids = new Set<number>(); private tallGids = new Set<number>();
  /** Tile names, ground families and effect frames, written beside the tileset by `npm run art`. */
  /** Outdoor air: slow cloud shadows everywhere, and drifting bits that suit the island (snow, dust, spores, leaves, sea sparkle).
   *  Drawn in screen space above the tree crowns and below every panel; all of it is removed with the map. */
  /** Seconds played, counting this sitting. */
  private playSecs() { return G.s.playSeconds + Math.floor((Date.now() - G.sessionStart) / 1000); }
  private dayRect?: Phaser.GameObjects.Rectangle; private dayNext = 0; private phase: DayPhase = 'day';
  /** 2.0: outdoor light follows the game clock. A full-view sheet multiplies the picture: white by day, amber at dusk, blue at night. */
  private daylight(fresh = false) {
    const f = dayFraction(this.playSecs()), ph = dayPhase(f), out = !this.mapProps.indoor;
    if (!this.dayRect || !this.dayRect.scene) this.dayRect = this.add.rectangle(0, 0, W, 400, 0xffffff).setOrigin(0).setScrollFactor(0).setDepth(96).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.dayRect.setVisible(out).setFillStyle(dayLight(f), 1);
    if (!fresh && out && ph !== this.phase && !this.busy) this.toast({ day: 'The sun is up.', dusk: 'The sun is going down.', night: 'Night falls. Rare organisms stir in the dark.', dawn: 'The sky is getting light.' }[ph], 1600);
    this.phase = ph;
  }
  private ambience() {
    if (this.mapProps.indoor) return; ensureFx(this);
    const kind: Record<string, [string, number, number, number, number, number]> = { // shape, tint, count, fall speed, sideways drift, alpha
      mammoth: ['dot', 0xffffff, 26, 26, -10, 0.85], redbed: ['dot', 0xe8c090, 12, 4, 34, 0.5], dunewater: ['dot', 0xf0deb0, 12, 4, 30, 0.5], coalmire: ['puff', 0xd8f0a0, 10, -6, 6, 0.55],
      lancebank: ['leaf', 0xb8d86a, 9, 14, 16, 0.8], oilshale: ['leaf', 0x8fc86a, 9, 12, 14, 0.8], ferns: ['leaf', 0x9fd070, 6, 12, 14, 0.7], coast: ['spark', 0xffffff, 7, 0, 0, 0.7], cambria: ['spark', 0xffffff, 8, 0, 0, 0.7], devonia: ['spark', 0xffffff, 8, 0, 0, 0.7] };
    const k = kind[this.mapProps.battleBg as string]; if (!k) return; const [shape, tint, n, fall, drift, alpha] = k;
    for (let i = 0; i < n; i++) {
      const s = this.add.image(0, 0, 'fx-' + shape).setScrollFactor(0).setDepth(95).setTint(tint).setScale(shape === 'dot' ? 0.07 + (i % 3) * 0.025 : 0.14).setAlpha(0); this.layers.push(s);
      if (shape === 'spark') { // a glint that blinks on and off in place
        const blink = () => { if (!s.active) return; s.setPosition(Math.random() * W, Math.random() * (viewH(this) - 10)); this.tweens.add({ targets: s, alpha: { from: 0, to: alpha }, duration: 500, yoyo: true, delay: Math.random() * 3000, onComplete: blink }); }; blink(); continue; }
      const run = () => { if (!s.active) return; const life = 5000 + Math.random() * 5000, x0 = Math.random() * (W + 60) - 30, y0 = fall > 2 ? -8 : Math.random() * viewH(this), t = life / 1000; s.setPosition(x0, y0).setAlpha(alpha).setRotation(Math.random() * 6);
        this.tweens.add({ targets: s, x: x0 + drift * t + Math.sin(i) * 8, y: y0 + fall * t, rotation: s.rotation + (shape === 'leaf' ? 4 : 0), duration: life, onComplete: run });
        if (fall <= 2) this.tweens.add({ targets: s, alpha: 0, duration: 900, delay: life - 900 }); };
      this.time.delayedCall(i * 350, run);
    }
  }
  private tileInfo(): TileInfo { return this.cache.json.get('tileinfo') as TileInfo; }
  private groundTile(x: number, y: number) { const t = (this.layers[0] as Phaser.Tilemaps.TilemapLayer).getTileAt(x, y); return t && (this.tallGids.has(t.index) || this.wetGids.has(t.index)) ? t : null; }
  /** Dress the ground so it never looks like a checkerboard: where two kinds of ground meet, the higher one (thicket over grass over sand over path over water...)
   *  overhangs the lower with a soft, wavy edge, and water gets a foam line along every shore. Props with a see-through background that were placed on the
   *  ground layer get the nearest plain ground slid underneath. Nothing here changes the map data the game logic reads. */
  private dressGround(map: Phaser.Tilemaps.Tilemap, ts: Phaser.Tilemaps.Tileset, ground: Phaser.Tilemaps.TilemapLayer, K: number) {
    const TI = this.tileInfo(), w = map.width, h = map.height, rank = new Map(TI.order.map((f, i) => [f, i] as [string, number]));
    const names: (string | undefined)[] = [], fam: (string | undefined)[] = [], gid: number[] = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = ground.getTileAt(x, y), n = t ? TI.names[t.index - 1] : undefined; names.push(n); fam.push(n ? TI.family[n] : undefined); gid.push(t ? t.index : 0); }
    const alpha = new Set(TI.alpha), base = new Set(TI.base); let under: Phaser.Tilemaps.TilemapLayer | null = null;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const n = names[y * w + x]; if (!n || !alpha.has(n)) continue; let found = 0;
      for (let r = 1; r < 9 && !found; r++) for (let dy = -r; dy <= r && !found; dy++) for (let dx = -r; dx <= r && !found; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const m = names[Y * w + X]; if (m && base.has(m)) found = gid[Y * w + X]; }
      if (!found) continue; under ??= map.createBlankLayer('under', ts, 0, 0)!.setDepth(-1).setScale(K); under.putTileAt(found, x, y);
    }
    if (under) this.layers.push(under);
    if (!this.mapProps.indoor && this.textures.exists('mottle')) this.layers.push(this.add.tileSprite(0, 0, w * 16, h * 16, 'mottle').setOrigin(0).setTileScale(K).setDepth(0.7).setAlpha(0.18)); // broad light and shade over all ground
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? undefined : fam[y * w + x]);
    // a single tile of shallows with land on all four sides is drawn as a puddle in that land, not as a square of water
    const isWet = (g: string | undefined) => g === 'water' || g === 'shallows', pools = new Set<number>(), src = fam.slice(), srcAt = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? undefined : src[y * w + x]);
    if (TI.pool) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (src[y * w + x] !== 'shallows') continue; const nb = [srcAt(x, y - 1), srcAt(x + 1, y), srcAt(x, y + 1), srcAt(x - 1, y)]; if (nb.some(isWet)) continue;
      const cnt = new Map<string, number>(); nb.forEach(g => { if (g && TI.pool![g] !== undefined) cnt.set(g, (cnt.get(g) ?? 0) + 1); }); const best = [...cnt.entries()].sort((p, q) => q[1] - p[1] || (rank.get(q[0]) ?? 0) - (rank.get(p[0]) ?? 0))[0]; if (best) { pools.add(y * w + x); fam[y * w + x] = best[0]; } }
    const put = (x: number, y: number, frame: number, depth: number) => this.layers.push(this.add.image(x * 16, y * 16, 'tilef', frame).setOrigin(0).setScale(K).setDepth(depth));
    const SIDE: [number, number, number][] = [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]], DIAG: [number, number, number][] = [[1, -1, 3], [1, 1, 6], [-1, 1, 12], [-1, -1, 9]]; // corner order NE, SE, SW, NW with the two edges each one touches
    const place = (x: number, y: number, key: string, mask: number, diag: number, depth: number) => { const b = TI.edge[key]; if (b === undefined) return; if (mask) put(x, y, b + (((x * 7 + y * 13 + ((x * y) % 3)) & 1) ? 15 : 0) + mask - 1, depth); DIAG.forEach(([, , adj], k) => { if ((diag >> k) & 1 && !(mask & adj)) put(x, y, b + 30 + k, depth); }); }; // two edge shapes, mixed so borders do not repeat
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const f = fam[y * w + x]; if (!f) continue; const r = rank.get(f) ?? 99, wet = f === 'water' || f === 'shallows';
      const over = new Map<string, [number, number]>(); let landM = 0, landD = 0;
      if (pools.has(y * w + x)) put(x, y, TI.pool![f] + ((x + y * 3) & 1), 0.35);
      const note = (g: string | undefined, bit: number, diag: boolean) => { if (!g || g === f) return; if ((rank.get(g) ?? 99) < r) { const e = over.get(g) ?? [0, 0]; e[diag ? 1 : 0] |= bit; over.set(g, e); } if (wet && g !== 'water' && g !== 'shallows') { if (diag) landD |= bit; else landM |= bit; } };
      for (const [dx, dy, bit] of SIDE) note(at(x + dx, y + dy), bit, false); DIAG.forEach(([dx, dy], k) => note(at(x + dx, y + dy), 1 << k, true));
      if (wet && (landM || landD)) place(x, y, 'foam', landM, landD, 0.3);
      // tufty plants lean out over the edge of their patch, and open water glints
      const n = names[y * w + x]!, fr = TI.fringe[n]; if (fr) { const grp = n.replace(/2$/, ''), open = (X: number) => { const m = names[y * w + X], g = fam[y * w + X]; return m?.replace(/2$/, '') !== grp && (rank.get(g ?? '') ?? 99) >= r; }; if (x > 0 && open(x - 1)) put(x - 1, y, fr[0], 0.6); if (x < w - 1 && open(x + 1)) put(x + 1, y, fr[1], 0.6); } // not where the neighbour's ground overhangs this tile
      if (wet && !pools.has(y * w + x)) { const hsh = ((x * 73856093) ^ (y * 19349663)) >>> 0; if ((landM || landD) && (hsh >>> 5) % 100 < 9) { // 0.9.0: wisps of steam rise where warm water meets the shore
          const st = this.add.ellipse(x * 16 + 8, y * 16 + 6, 10, 5, 0xffffff, 1).setDepth(900).setAlpha(0); this.layers.push(st as any); const d0 = (hsh >>> 9) % 3000;
          this.tweens.add({ targets: st, y: y * 16 - 8, scaleX: 1.9, scaleY: 1.9, duration: 3600, delay: d0, repeat: -1 }); this.tweens.add({ targets: st, alpha: 0.3, duration: 1800, delay: d0, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); } if (hsh % 100 < (f === 'water' ? 55 : 30)) { const gl = this.add.image(x * 16, y * 16, 'tilef', TI.glint + (hsh >>> 8) % 4).setOrigin(0).setScale(K).setDepth(0.2).setAlpha(0.15); this.layers.push(gl); this.tweens.add({ targets: gl, alpha: 0.95, duration: 1300 + (hsh >>> 4) % 1400, delay: (hsh >>> 12) % 2200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); } }
      // 1.6.1: where two higher grounds meet at this tile's corner (tall grass beside forest floor), the lower overhang also runs under the higher one,
      // so no notch of bare ground shows between their rounded ends
      if (over.size > 1) { const es = [...over.entries()]; for (const [g, e] of es) for (const [h2, e2] of es) if (h2 !== g && (rank.get(h2) ?? 0) < (rank.get(g) ?? 0)) { e[0] |= e2[0]; e[1] |= e2[1]; } }
      [...over.entries()].sort((a, b) => (rank.get(b[0]) ?? 0) - (rank.get(a[0]) ?? 0)).forEach(([g, e], j) => place(x, y, g, e[0], e[1], 0.4 + j * 0.01)); // highest family last, so it ends on top
    }
  }
  /** In tall plants and shallow water the front of the tile is drawn again over the walker, so feet sink in. */
  private setCovers(tiles: [number, number][]) {
    const TI = this.tileInfo(); this.covers.forEach(c => { this.tweens.killTweensOf(c); c.setVisible(false); });
    tiles.forEach(([x, y], i) => { const t = this.groundTile(x, y), f = t ? TI.cover[TI.names[t.index - 1]] : undefined; if (f === undefined) return; const c = (this.covers[i] ??= this.add.image(0, 0, 'tilef', 0).setOrigin(0).setScale(16 / TI.px)); c.setFrame(f).setPosition(x * 16, y * 16).setDepth(10 + y + 0.9).setVisible(true); });
  }
  /** Plants sway and shed a few leaves when stepped into; water spreads ripples. */
  private rustle(x: number, y: number) {
    const t = this.groundTile(x, y); if (!t) return; const TI = this.tileInfo(), name = TI.names[t.index - 1], cx = x * 16 + 8, by = y * 16, K = 16 / TI.px, sw = TI.sway[name];
    if (sw !== undefined) { // the whole clump leans one way, then the other, and settles
      const s = this.add.image(cx, by + 16, 'tilef', sw).setOrigin(0.5, 1).setScale(K).setDepth(2), lean = this.dir === 'left' ? -1 : 1;
      this.tweens.chain({ targets: s, tweens: [{ angle: 7 * lean, scaleY: K * 0.93, duration: 90, ease: 'Sine.easeOut' }, { angle: -5 * lean, scaleY: K * 1.03, duration: 150, ease: 'Sine.easeInOut' }, { angle: 3 * lean, scaleY: K, duration: 130, ease: 'Sine.easeInOut' }, { angle: 0, duration: 120, ease: 'Sine.easeInOut' }], onComplete: () => s.destroy() });
      const cv = this.covers.find(c => c && c.visible && c.x === x * 16 && c.y === by); if (cv) this.tweens.add({ targets: cv, x: { from: x * 16 - 0.7, to: x * 16 + 0.7 }, duration: 80, yoyo: true, repeat: 2, ease: 'Sine.easeInOut', onComplete: () => cv.setX(x * 16) });
    }
    if (this.wetGids.has(t.index)) {
      Audio.sfxPlay('splash');
      for (let k = 0; k < 3; k++) { const e = this.add.ellipse(cx, by + 13, 7, 2.5).setStrokeStyle(0.6, 0xffffff, 0.8).setDepth(2).setAlpha(0); this.tweens.add({ targets: e, scaleX: 2.6, scaleY: 2.3, alpha: { from: 0.9, to: 0 }, delay: 40 + k * 120, duration: 460, ease: 'Quad.easeOut', onComplete: () => e.destroy() }); }
      return;
    }
    Audio.sfxPlay('rustle'); const col = TI.fleck[name] ?? 0x5fb04a;
    for (let k = 0; k < 5; k++) { const dir = k % 2 ? 1 : -1, b = this.add.ellipse(cx + dir * (1.5 + k), by + 11, 2.4, 1.1, col).setDepth(10 + y + 0.95).setAngle(dir * 25);
      this.tweens.add({ targets: b, x: b.x + dir * (4 + k * 1.3), y: { value: by + 3 - k, ease: 'Quad.easeOut' }, angle: dir * 160, alpha: { from: 1, to: 0 }, delay: 40 + k * 15, duration: 360 + k * 30, onComplete: () => b.destroy() }); }
  }
  private advance(dt: number) {
    const m = this.mv!; m.t += dt; const k = Math.min(1, m.t / m.dur);
    const R = View.R, x = Math.round(((m.fx + (this.px - m.fx) * k) * 16 + 8) * R) / R, y = Math.round(((m.fy + (this.py - m.fy) * k) * 16 + 8) * R) / R; // whole device pixels: no shimmer
    this.player.setPosition(x, y).setDepth(10 + y / 16); this.shadow.setPosition(x, y + 6);
    if (k < 1) return;
    const carry = m.t - m.dur; this.mv = null; this.setCovers([[this.px, this.py]]);
    const event = this.arriveEvent();
    if (event) { this.player.anims.stop(); this.setFacing(this.dir); this.busy = true; event().finally(() => { if (!this.scene.isPaused() && !this.dlg.busy) { /* script decides */ } }); return; }
    // nothing happened here: keep walking without a pause if a direction is still held
    if (!(this.busy || this.dlg.busy) && this.tryStep(0, Math.min(carry, 40))) this.advance(0);
    else if (!this.mv) this.setFacing(this.dir);
  }
  private at<T extends { x: number; y: number; w: number; h?: number }>(list: T[], x: number, y: number) { return list.find(o => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + (o.h ?? 1)); }
  /** Decide synchronously whether stepping here starts something; returns the action, or null to keep walking. */
  private arriveEvent(): (() => Promise<void>) | null {
    const w = this.at(this.warps, this.px, this.py); if (w) return async () => { this.path = []; this.doWarp(w.props); };
    const tr = this.at(this.triggers, this.px, this.py);
    if (tr && !(tr.props.ifNotFlag && G.s.flags[tr.props.ifNotFlag])) return async () => { this.path = []; await this.runScript(tr.props.script); if (tr.props.pushBack) await this.step(OPP[this.dir]); this.busy = false; };
    const seen = this.trainerSeeing(); if (seen) return async () => { this.path = []; await this.trainerApproach(seen.n, seen.k); this.busy = false; };
    { const ln = this.lootAt(this.px, this.py); if (ln) { const got = this.rollLoot(this.px, this.py, ln); if (got) this.toast(got, 1600); } }
    const z = this.at(this.zones, this.px, this.py); this.stepsSinceBattle++;
    if (this.mapProps.safari) return this.safariStep(z?.zone);
    if ((G.s.repel ?? 0) > 0) { G.s.repel!--; if (!G.s.repel) return async () => { this.path = []; this.busy = true; await this.dlg.say('The Smoke Bundle has burned out. Wild organisms will come close again.'); this.dlg.hide(); this.busy = false; }; return null; }
    if (z && G.s.party.some(c => c.hp > 0)) { const zone = C.zones[z.zone]; if (this.stepsSinceBattle > 2 && G.rng() < zone.rate) { this.stepsSinceBattle = 0; return async () => { this.path = []; await this.wildEncounter(z.zone); }; } }
    return null;
  }
  private step(d: Dir) { return new Promise<void>(res => { const [dx, dy] = DV[d]; this.px += dx; this.py += dy; G.s.x = this.px; G.s.y = this.py; this.player.anims.play(`player-${G.s.player.look}-walk-${this.dir}`, true); this.tweens.add({ targets: [this.player], x: this.px * 16 + 8, y: this.py * 16 + 8, duration: WALK_MS, onUpdate: () => this.shadow.setPosition(this.player.x, this.player.y + 6), onComplete: () => { this.setFacing(this.dir); res(); } }); }); }
  private doWarp(p: Props) {
    this.busy = true; Audio.sfxPlay('door'); this.player.anims.stop();
    this.cameras.main.fadeOut(160, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, async () => {
      this.dir = p.dir ?? this.dir; this.loadMap(p.map, p.tx, p.ty); this.setFacing(this.dir);
      this.cameras.main.fadeIn(200);
      if (this.mapProps.camp) G.s.lastCamp = { map: this.mapName, x: p.tx, y: p.ty - 1 };
      if (this.mapProps.indoor && G.s.party.length) { await saveGame(); this.toast('Autosaved'); }
      if (!this.mapProps.onEnter || G.s.flags[this.mapProps.onEnterIfNotFlag]) this.busy = false;
    });
  }
  // ---------------- NPC life ----------------
  private updateNpcs(time: number) {
    for (const n of this.npcs) {
      if (!n.sprite || !n.props.wander || n.walking || this.busy || this.dlg.busy || time < (n.nextWander ?? 0)) continue;
      n.nextWander = time + 1800 + Math.random() * 3500;
      const d = (['up', 'down', 'left', 'right'] as Dir[])[Math.floor(Math.random() * 4)]; const [dx, dy] = DV[d]; const nx = n.x + dx, ny = n.y + dy;
      n.dir = d; n.sprite.setFrame(DIR_ROW[d] * 3);
      if (Math.abs(nx - n.home!.x) > 2 || Math.abs(ny - n.home!.y) > 2 || this.blocked(nx, ny) || (nx === this.px && ny === this.py) || this.at(this.warps, nx, ny) || (this.mv && nx === this.px && ny === this.py)) continue;
      n.walking = true; n.x = nx; n.y = ny; n.sprite.anims.play(`${n.props.sprite}-walk-${d}`, true);
      this.tweens.add({ targets: n.sprite, x: nx * 16 + 8, y: ny * 16 + 8, duration: 300, onUpdate: () => { if (n.sprite?.active) n.sprite.setDepth(10 + n.sprite.y / 16); }, onComplete: () => { n.walking = false; if (!n.sprite?.active) return; n.sprite.anims.stop(); n.sprite.setFrame(DIR_ROW[n.dir] * 3); } });
    }
  }
  // ---------------- tap / click to walk ----------------
  private onTap(p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) {
    if (over.length || this.busy || this.dlg.busy || this.scene.isPaused() || !primary(p)) return;
    const wx = p.worldX, wy = p.worldY; const tx = Math.floor(wx / 16), ty = Math.floor(wy / 16);
    if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) return;
    const npc = this.npcs.find(n => n.x === tx && n.y === ty) ?? this.counterNpc(tx, ty);
    if (npc) { // walk next to them and talk
      const goal = this.bfs(this.px, this.py, (x, y) => Math.abs(x - npc.x) + Math.abs(y - npc.y) === 1 || (this.isCounter(x, y, npc)));
      if (goal) { this.path = goal; this.pathTarget = npc; if (!goal.length) { this.tryStep(0, 0); } }
      return;
    }
    if (Math.abs(tx - this.px) + Math.abs(ty - this.py) === 1) { const wt = this.map.getTileAt(tx, ty, true, 'ground'); if (wt && String(this.tileInfo().names[wt.index - 1] ?? '').startsWith('water')) { this.setFacing(tx > this.px ? 'right' : tx < this.px ? 'left' : ty > this.py ? 'down' : 'up'); this.fish(tx, ty); return; } }
    if (this.roamers.some(r => r.x === tx && r.y === ty)) { if (Math.abs(tx - this.px) + Math.abs(ty - this.py) === 1) { this.setFacing(tx > this.px ? 'right' : tx < this.px ? 'left' : ty > this.py ? 'down' : 'up'); this.interact(); } else { const r = this.bfs(this.px, this.py, (x, y) => Math.abs(x - tx) + Math.abs(y - ty) === 1); if (r) { this.path = r; this.pathTarget = null; } } return; }
    if (this.blocked(tx, ty) && this.lootAt(tx, ty)) { if (Math.abs(tx - this.px) + Math.abs(ty - this.py) === 1) { this.setFacing(tx > this.px ? 'right' : tx < this.px ? 'left' : ty > this.py ? 'down' : 'up'); this.interact(); } else { const r = this.bfs(this.px, this.py, (x, y) => Math.abs(x - tx) + Math.abs(y - ty) === 1); if (r) { this.path = r; this.pathTarget = null; } } return; }
    if (this.blocked(tx, ty)) return;
    const route = this.bfs(this.px, this.py, (x, y) => x === tx && y === ty); if (route) { this.path = route; this.pathTarget = null; }
  }
  private counterNpc(tx: number, ty: number) { const t = this.map.getTileAt(tx, ty, true, 'ground'); if (!t || t.index - 1 !== 34) return undefined; return this.npcs.find(n => n.x === tx && (n.y === ty - 1 || n.y === ty + 1)); }
  private isCounter(x: number, y: number, n: Npc) { if (x !== n.x || Math.abs(y - n.y) !== 2) return false; const t = this.map.getTileAt(x, (y + n.y) / 2, true, 'ground'); return !!t && t.index - 1 === 34; }
  private bfs(sx: number, sy: number, goal: (x: number, y: number) => boolean): { x: number; y: number }[] | null {
    if (goal(sx, sy)) return [];
    const W2 = this.map.width, prev = new Map<number, number>(); const q = [sy * W2 + sx]; prev.set(q[0], -1);
    while (q.length) {
      const k = q.shift()!; const x = k % W2, y = Math.floor(k / W2);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, nk = ny * W2 + nx; if (prev.has(nk) || this.blocked(nx, ny)) continue; prev.set(nk, k);
        if (goal(nx, ny)) { const out: { x: number; y: number }[] = []; let c = nk; while (c !== q[0] && prev.get(c) !== -1) { out.unshift({ x: c % W2, y: Math.floor(c / W2) }); c = prev.get(c)!; } return out; }
        if (q.length < 4000) q.push(nk);
      }
    }
    return null;
  }
  // ---------------- interaction ----------------
  /** 1.6.3: every loose object on the ground can be searched once for a random-rarity find, and is gone afterwards. Returns the object's name, if one lies here. */
  private lootAt(x: number, y: number) { const t = this.map.getTileAt(x, y, false, 'decor'); if (!t) return null; const n = String(this.tileInfo().names[t.index - 1] ?? ''); return LOOT[n] ? n : null; }
  private rollLoot(x: number, y: number, n: string): string {
    const L = LOOT[n]; G.s.flags[`loot:${this.mapName}:${x}:${y}`] = true; this.map.removeTileAt(x, y, true, false, 'decor'); if (this.coll[y]) this.coll[y][x] = 0;
    if (G.rng() >= L.chance) return '';
    const r = G.rng(), tier = r < 0.04 ? 3 : r < 0.17 ? 2 : r < 0.45 ? 1 : 0, pool = LOOT_POOL[tier].filter(id => C.items[id]), id = pool[Math.floor(G.rng() * pool.length)];
    giveItem(id, 1); Audio.sfxPlay(tier >= 2 ? 'caught' : 'confirm'); return `${['Common', 'Rare', 'Epic', 'Legendary'][tier]} find: ${C.items[id].name}!`;
  }
  private npcAt(x: number, y: number) { return this.npcs.find(n => n.x === x && n.y === y); }
  private async interact() {
    const [dx, dy] = DV[this.dir]; let n = this.npcAt(this.px + dx, this.py + dy);
    const ro = this.roamers.find(r => r.x === this.px + dx && r.y === this.py + dy); if (ro) { await this.meetRoamer(ro); return; }
    const tile = this.map.getTileAt(this.px + dx, this.py + dy, true, 'ground');
    if (!n && tile && tile.index - 1 === 34 /* counter */) n = this.npcAt(this.px + dx * 2, this.py + dy * 2);
    if (!n) { const lx = this.px + dx, ly = this.py + dy, ln = this.lootAt(lx, ly); if (ln) { this.busy = true; this.player.anims.stop(); const got = this.rollLoot(lx, ly, ln); await this.dlg.say(`You search the ${LOOT[ln].name}. ${got || 'Nothing inside.'}`); this.dlg.hide(); this.busy = false; return; } }
    if (!n) { if (tile && String(this.tileInfo().names[tile.index - 1] ?? '').startsWith('water')) await this.fish(this.px + dx, this.py + dy); return; }
    this.busy = true; this.player.anims.stop();
    if (n.sprite) { n.dir = OPP[this.dir]; n.sprite.setFrame(DIR_ROW[n.dir] * 3); n.nextWander = this.time.now + 4000; }
    if (n.kind === 'gate') await this.dlg.say(this.gateText(n.props));
    else if (n.props.trainer && !G.s.flags['beat:' + n.props.trainer]) await this.trainerBattle(n);
    else { if (n.props.line) await this.dlg.say(n.props.line, n.props.speaker); if (n.props.script && C.scripts[n.props.script]) await this.runScript(n.props.script, n); else if (!n.props.line) await this.dlg.say('Lovely day for fieldwork, isn\'t it?', n.props.speaker); }
    if (n.props.trainer && String(n.props.trainer).startsWith('warden-') && G.s.flags['beat:' + n.props.trainer] && G.s.flags['rift-mended']) await this.rematch(n);
    this.dlg.hide(); this.busy = false;
  }
  /** 2.0: after the ending every Warden offers a rematch with a full team of six near the level cap. */
  private async rematch(n: Npc) {
    const tr = C.trainers[n.props.trainer]; if (!tr?.seal || tr.party === 'counterStarter') return;
    const who = `${tr.title} ${tr.name}`, key = 'rematch:' + tr.seal, won = !!G.s.flags[key], trial = trialOf(tr.seal);
    await this.dlg.say(won ? 'Back for another round, Rift Keeper? My full team is ready.' : 'You mended the Rift. Now face my full team, with nothing held back!', who);
    const go = await runMenu(this, [{ label: 'Rematch', right: 'Lv 58', value: true }, { label: 'Not now', value: false }], { x: 120, y: 72 + viewH(this) - 160, w: 116, depth: 370 }); this.dlg.hide(); if (!go) return;
    const foe = rematchTeam(C, tr.party, trial.island).map((p, i) => { const c = spawn(p.species, p.level); if (i >= 3) c.held = REMATCH_HELD[(tr.seal! + i) % REMATCH_HELD.length]; return c; });
    const r = await this.startBattle({ wild: false, foe, trainerId: tr.id + '-re', seal: tr.seal, trainerName: who, bg: tr.bg ?? 'battle-trial', music: tr.seal === TRIAL_COUNT ? 'final' : 'trial' });
    this.busy = true;
    if (r !== 'win') { await this.blackout(); this.busy = true; return; }
    G.s.flags[key] = true; G.s.money += REMATCH_REWARD; await this.dlg.say(won ? 'Still the best on the isles. Well fought!' : 'Beaten at my very best. The isles are in good hands.', who);
    await this.dlg.say(`You received $${REMATCH_REWARD} of research funds for the win.`);
    if (!won && C.items['fossil-grade-capsule']) { giveItem('fossil-grade-capsule', 1); Audio.sfxPlay('confirm'); await this.dlg.say(`${who} hands you a ${C.items['fossil-grade-capsule'].name}, a net that never fails.`); }
    const left = TRIALS.filter(t => !G.s.flags['rematch:' + t.n]).length;
    if (!won && left === 0 && !G.s.flags['grand-keeper']) { G.s.flags['grand-keeper'] = true; G.s.money += 20000; Audio.sfxPlay('caught'); await this.dlg.say('All twelve Wardens beaten at full strength! Word spreads across the Strata Isles: you are the Grand Keeper.'); await this.dlg.say('The Wardens pool a prize of $20000 for your research.'); }
    else if (!won) await this.dlg.say(`${left} Warden${left === 1 ? '' : 's'} still wait${left === 1 ? 's' : ''} for a rematch.`);
  }
  private trainerSeeing(): { n: Npc; k: number } | null {
    for (const n of this.npcs) {
      const id = n.props.trainer; if (!id || G.s.flags['beat:' + id] || !n.sprite) continue;
      const [dx, dy] = DV[n.dir]; const sight = n.props.sight ?? 3;
      for (let k = 1; k <= sight; k++) { const x = n.x + dx * k, y = n.y + dy * k; if (x === this.px && y === this.py) return { n, k }; if (this.blocked(x, y)) break; }
    }
    return null;
  }
  private async trainerApproach(n: Npc, k: number) {
    this.player.anims.stop(); this.setFacing(OPP[n.dir]); const [dx, dy] = DV[n.dir];
    const ex = label(this, n.sprite!.x, n.sprite!.y - 24, '!', { size: 14, weight: 900, color: 0xc2392b, align: 'center', depth: 200 }).setScrollFactor(1);
    Audio.sfxPlay('encounter'); this.tweens.add({ targets: ex, y: ex.y - 3, duration: 120, yoyo: true }); await this.wait(650); ex.destroy();
    for (let s = 1; s < k; s++) { n.x += dx; n.y += dy; await new Promise<void>(r => { n.sprite!.anims.play(`${n.props.sprite}-walk-${n.dir}`, true); this.tweens.add({ targets: n.sprite, x: n.x * 16 + 8, y: n.y * 16 + 8, duration: WALK_MS, onComplete: () => r() }); }); }
    n.sprite!.anims.stop(); n.sprite!.setFrame(DIR_ROW[n.dir] * 3);
    await this.trainerBattle(n);
  }
  wait(ms: number) { return new Promise<void>(r => this.time.delayedCall(ms, () => r())); }
  private fill(s: string) { return s.replace(/\{player\}/g, G.s.player.name).replace(/\{rival\}/g, 'Reza').replace(/\{starter\}/g, G.s.starter ? C.creatures[G.s.starter].genus : 'your partner').replace(/\{rivalStarter\}/g, G.s.rivalStarter ? C.creatures[G.s.rivalStarter].genus : 'one').replace(/\{caught\}/g, String(G.s.journal.caught.length)).replace(/\{seals\}/g, String(sealCount(G.s))); }
  async runScript(id: string, npc?: Npc) {
    const steps = C.scripts[id]; if (!steps) return; this.busy = true;
    for (const st of steps) {
      if (st.ifFlag && !G.s.flags[st.ifFlag]) continue; if (st.ifNotFlag && G.s.flags[st.ifNotFlag]) continue;
      if (st.ifHas && !G.s.party.some(c => c.species === st.ifHas)) continue; if (st.ifNotHas && G.s.party.some(c => c.species === st.ifNotHas)) continue;
      if (st.money) { G.s.money += st.money; Audio.sfxPlay('confirm'); await this.dlg.say(`${G.s.player.name} received $${st.money}.`); }
      if (st.say) await this.dlg.say(this.fill(st.say), st.speaker || undefined);
      if (st.starterChoice) await this.starterChoice();
      if (st.give) { giveItem(st.give, st.count ?? 1); Audio.sfxPlay('confirm'); await this.dlg.say(`${G.s.player.name} received ${st.count ?? 1} ${C.items[st.give].name}${(st.count ?? 1) > 1 ? 's' : ''}.`); }
      if (st.setFlag) G.s.flags[st.setFlag] = true;
      if (st.heal) { G.s.lastCamp = { map: this.mapName, x: this.px, y: this.py }; Audio.duck(1500); Audio.sfxPlay('heal'); healParty(); this.cameras.main.flash(G.options.reducedFlashing ? 0 : 400, 255, 240, 200); await this.wait(1300);
        if (G.s.flags.gotStarter && !this.mapProps.safari) { await this.dlg.say('Your team is rested. Do you want to open your organism storage?'); const open = await runMenu(this, [{ label: 'No thanks', value: false }, { label: `Organism storage (${G.s.archive.length})`, value: true }], { x: 96, y: 72 + viewH(this) - 160, w: 140, depth: 370 }); this.dlg.hide(); if (open) await this.openMenu('archive'); } }
      if (st.shop) { this.dlg.hide(); await this.openMenu('shop', { stock: (st.shop as string[]).filter(id => C.items[id] && !C.items[id].storyOnly && (C.items[id].minSeals ?? 0) <= sealCount(G.s)) }); }
      if (st.buyBike) { const ok = await runMenu(this, [{ label: `Buy the bike ($${BIKE_PRICE})`, value: true, disabled: G.s.money < BIKE_PRICE }, { label: 'Not now', value: false }], { x: 110, y: 72 + viewH(this) - 160, w: 126, depth: 370 }); this.dlg.hide();
        if (ok) { G.s.money -= BIKE_PRICE; G.s.flags.bike = true; G.s.flags.riding = true; Audio.sfxPlay('caught'); await this.dlg.say(`${G.s.player.name} got the Trail Bike! Click BIKE or press B to hop on and off.`); await this.dlg.say('Fresh off the slip. She flies. Your friend Reza bought one an hour ago and tore off for the ferry.', 'Shipwright Sal'); }
        else await this.dlg.say(G.s.money < BIKE_PRICE ? `It is $${BIKE_PRICE}. Win a few battles and come back.` : 'She will be here when you are ready.', 'Shipwright Sal'); }
      if (st.archive) { this.dlg.hide(); await this.openMenu('archive'); }
      if (st.dig) { this.dlg.hide(); const r = (await this.openMenu('dig')) as { won: boolean; spare: number } | undefined;
        if (r?.won) { G.s.flags[st.dig] = true; giveItem(st.fossil, 1); Audio.sfxPlay('confirm'); await this.dlg.say(`${G.s.player.name} dug up a ${C.items[st.fossil].name}! Assistant Ravi at the Field Station can wake it.`);
          if (r.spare >= 4) { const n = sealCount(G.s), bonus = n >= 8 ? 'deep-amber-capsule' : n >= 5 ? 'copal-capsule' : n >= 2 ? 'resin-capsule' : 'amber-capsule'; giveItem(bonus, 2); await this.dlg.say(`Clean work! Under the slab you also find 2 ${C.items[bonus].name}s.`); } }
        else await this.dlg.say('The spot is still here. Come back and try again any time.'); }
      if (st.lab) await this.lab();
      if (st.safari) await this.safariGate();
      if (st.league) await this.league();
      if (st.alpha) { const go = await runMenu(this, [{ label: 'Step inside', right: `Lv ${Math.min(60, (TRIALS.find(x => x.trail === st.alpha)?.level ?? 9) + 2)}`, value: true }, { label: 'Back away', value: false }], { x: 120, y: 72 + viewH(this) - 160, w: 116, depth: 370 }); this.dlg.hide(); if (go) await this.alphaDen(st.alpha); }
      if (st.ferry) { this.dlg.hide(); if (await this.ferry()) return; }
      if (st.battle) { this.dlg.hide(); const tr = C.trainers[st.battle]; const npcR = this.npcs.find(n => n.props.sprite === tr.sprite) ?? npc; await this.trainerBattle(npcR ?? { name: tr.id, x: 0, y: 0, dir: 'down', props: {}, kind: 'npc' }, true, tr.id); }
    }
    this.dlg.hide();
    if (id === 'calder-intro') { const r = this.npcs.find(n => n.name === 'rival'); if (r?.sprite) { r.sprite.anims.play('rival-walk-down', true); this.tweens.add({ targets: r.sprite, y: r.sprite.y + 80, duration: 900, onComplete: () => { r.sprite?.destroy(); this.npcs = this.npcs.filter(n => n !== r); } }); } }
    if (!npc) this.busy = false;
  }
  /** An Alpha den (1.7): the trail's mightiest organism, two levels above the Warden's trail level, holding an item, fought as a wild battle. Beat it or catch it and the den falls quiet. */
  private async alphaDen(trail: string) {
    const t = TRIALS.find(x => x.trail === trail) ?? trialOf(1), HELD = ['flint-fang', 'amber-lens', 'shell-plate', 'moss-wrap', 'keen-claw'];
    const pool = [...new Set(['a', 'b', 'c', 'w'].flatMap(k => (C.zones[`${trail}-${k}`]?.entries ?? []).map(e => e.species)))].map(id => C.creatures[id]).filter(c => c && !c.legendary && !c.starter);
    const might = (c: (typeof pool)[number]) => Object.values(c.baseStats).reduce((a, b) => a + b, 0) + (c.period === 'Today' ? 0 : 40); // the old giants lead
    const top = pool.sort((a, b) => might(b) - might(a))[0]; if (!top) return;
    const foe = spawn(top.id, Math.min(60, t.level + 2)); foe.alpha = true; foe.nickname = `Alpha ${top.commonName ?? top.genus}`; foe.held = HELD[(t.n - 1) % HELD.length]; markSeen(top.id);
    const zone = C.zones[`${trail}-c`] ?? C.zones[`${trail}-a`];
    const r = await this.startBattle({ wild: true, alpha: true, foe: [foe], bg: zone?.bg ?? (this.mapProps.battleBg ? 'battle-' + this.mapProps.battleBg : 'battle-ferns') });
    if (r === 'lose') { await this.blackout(); return; }
    if (r === 'win' || r === 'caught') { G.s.flags[`den:${trail}`] = true; this.busy = true;
      if (r === 'win') { const prize = t.n >= 8 ? 'deep-amber-capsule' : t.n >= 4 ? 'copal-capsule' : 'resin-capsule'; giveItem(prize, 3); G.s.money += 150 * t.n; Audio.sfxPlay('caught'); await this.dlg.say(`The Alpha is beaten! In the den you find 3 ${C.items[prize].name}s and $${150 * t.n}.`); }
      else await this.dlg.say(`You caught the Alpha! It still holds its ${C.items[foe.held!].name}. The den falls quiet.`);
      this.dlg.hide(); }
  }
  /** Move relearner (1.6): any move from the creature's own list at or below its level, free. */
  private async relearn() {
    const R = 'Assistant Ravi', P = G.s.party, my = viewH(this) - 160;
    const ci = await runMenu(this, P.map((c, i) => ({ label: nameOf(C, c), right: `Lv ${c.level}`, value: i })), { x: 60, y: 30 + my, w: 176, depth: 380 }); if (ci == null) return;
    const c = P[ci], known = new Set(c.moves.map(m => m.id)), old = [...new Set(C.creatures[c.species].learnset.filter(l => l.level <= c.level && !known.has(l.move) && C.moves[l.move]).map(l => l.move))];
    if (!old.length) { await this.dlg.say(`${nameOf(C, c)} already knows every move it has learned so far.`, R); return; }
    const mv = await runMenu(this, old.map(id => ({ label: C.moves[id].name, right: C.moves[id].type, value: id })), { x: 60, y: 30 + my, w: 176, maxRows: 7, depth: 380 }); if (mv == null) return;
    if (c.moves.length >= 4) { await this.dlg.say(`Which move should ${nameOf(C, c)} forget for ${C.moves[mv].name}?`, R);
      const f = await runMenu(this, c.moves.map((m, i) => ({ label: C.moves[m.id].name, right: C.moves[m.id].type, value: i })), { x: 60, y: 30 + my, w: 176, depth: 380 }); if (f == null) return;
      const gone = C.moves[c.moves[f].id].name; c.moves[f] = { id: mv, sp: C.moves[mv].stamina }; Audio.sfxPlay('confirm'); await this.dlg.say(`${nameOf(C, c)} forgot ${gone} and remembered ${C.moves[mv].name}!`, R); }
    else { c.moves.push({ id: mv, sp: C.moves[mv].stamina }); Audio.sfxPlay('confirm'); await this.dlg.say(`${nameOf(C, c)} remembered ${C.moves[mv].name}!`, R); }
  }
  /** Assistant Ravi's bench (1.5): wake fossils into organisms and hand out Field Journal prizes. */
  private async lab() {
    const R = 'Assistant Ravi';
    for (;;) {
      const fossils = Object.keys(G.s.bag).filter(k => G.s.bag[k] > 0 && C.items[k]?.kind === 'fossil'), caught = G.s.journal.caught.length;
      const due = JOURNAL_PRIZES.filter(p => caught >= p.at && !G.s.flags['prize:' + p.at]), next = JOURNAL_PRIZES.find(p => caught < p.at);
      const v = await runMenu(this, [...(fossils.length ? [{ label: 'Wake a fossil', right: `x${fossils.reduce((a, k) => a + G.s.bag[k], 0)}`, value: 'wake' }] : []), { label: 'Journal prizes', right: due.length ? 'Ready!' : next ? `${caught}/${next.at}` : 'All won', value: 'prize' }, { label: 'Teach an old move', value: 'move' }, { label: 'Goodbye', value: 'bye' }], { x: 96, y: 48 + viewH(this) - 160, w: 140, depth: 370 });
      if (v === 'move') { await this.relearn(); continue; }
      if (v == null || v === 'bye') return;
      if (v === 'prize') {
        if (!due.length) { await this.dlg.say(next ? `You have caught ${caught}. Reach ${next.at} for the next prize: ${next.text}.` : 'Every prize is yours. The Journal is complete. Remarkable.', R); continue; }
        for (const p of due) { G.s.flags['prize:' + p.at] = true; for (const [id, n] of p.items) giveItem(id, n); G.s.money += p.money; Audio.sfxPlay('caught'); await this.dlg.say(`${p.at} caught! Your prize: ${p.text}.`, R); }
        continue;
      }
      if (!fossils.length) { await this.dlg.say('No fossils yet. Look for the little red flags on the trails. Every trail has two dig spots.', R); continue; }
      const f = fossils.length === 1 ? fossils[0] : await runMenu(this, fossils.map(k => ({ label: C.items[k].name, right: `x${G.s.bag[k]}`, value: k })), { x: 60, y: 30 + viewH(this) - 160, w: 176, maxRows: 7, depth: 380 });
      if (f == null) continue;
      const pick = fossilSpecies(C, f, G.s.journal.caught, G.rng); if (!pick) { await this.dlg.say('Odd. This one is only rock.', R); continue; }
      G.s.bag[f]--; this.dlg.hide(); Audio.duck(1500); Audio.sfxPlay('heal'); this.cameras.main.flash(G.options.reducedFlashing ? 0 : 500, 255, 240, 200); await this.wait(1200);
      const c = spawn(pick.species, pick.level, 'field-station'), fresh = !G.s.journal.caught.includes(pick.species), where = addCreature(c); Audio.sfxPlay('caught');
      await this.dlg.say(`The fossil stirs... It is ${/^[AEIOU]/i.test(nameOf(C, c)) ? 'an' : 'a'} ${nameOf(C, c)}, level ${c.level}!${fresh ? ' A new Journal entry!' : ''}`, R);
      await this.dlg.say(where === 'party' ? `${nameOf(C, c)} joined your party.` : `Your party is full, so ${nameOf(C, c)} went to the Archive terminal.`);
    }
  }
  /** The rift ferry: pick an island to sail to. It only sails to islands whose Seal requirement is met. Returns true if we travelled. */
  private async ferry(): Promise<boolean> {
    const here = islandOf(this.mapName);
    const items = ISLANDS.map(i => { const open = ferryOpen(G.s, i.id); return { label: i.name, right: i.id === here?.id ? 'You are here' : open ? `${i.era}, Lv ${i.levels}` : ferryLockText(i.id), value: i.id, disabled: i.id === here?.id || !open }; });
    items.push({ label: 'Stay here', right: '', value: '', disabled: false });
    const head = tablet(this, 2, 2, W - 4, 16, 0xf6ecd4, 340); const ht = label(this, 9, 5, `Where to? You hold ${sealCount(G.s)} of ${TRIAL_COUNT} Strata Seals.`, { size: 8, w: W - 20, depth: 341 });
    const v = await runMenu(this, items, { x: 2, y: 19, w: W - 4, maxRows: 7, rowH: 12, depth: 350, start: Math.max(0, items.findIndex(i => !i.disabled)) });
    head.destroy(); ht.destroy();
    if (!v) return false;
    const isle = ISLANDS.find(i => i.id === v)!; const props = Object.fromEntries((((this.cache.tilemap.get('map-' + isle.dock.map)?.data?.properties as any[]) ?? [])).map(p => [p.name, p.value]));
    Audio.sfxPlay('door'); this.cameras.main.fadeOut(500, 10, 30, 50); await this.wait(520);
    this.loadMap(isle.dock.map, props.dockX ?? props.spawnX, props.dockY ?? props.spawnY, true, false); this.setFacing('down'); this.cameras.main.fadeIn(500);
    G.s.lastCamp = { map: this.mapName, x: this.px, y: this.py };
    if (this.enterPending()) { await this.wait(300); await this.runScript(this.mapProps.onEnter); }
    else { await this.dlg.say(`The ferry crosses the Rift and docks at ${isle.name}.`); this.dlg.hide(); }
    this.busy = false;
    return true;
  }
  private async starterChoice() {
    const ids = C.creatureList.filter(c => c.starter).map(c => c.id);
    const bg = tablet(this, 6, 4, 228, 82, 0xdfe9c9, 350); const objs: Phaser.GameObjects.GameObject[] = [bg];
    objs.push(label(this, W / 2, 8, 'Choose your partner', { size: 10, weight: 900, align: 'center', depth: 352 }));
    const imgs = ids.map((id, i) => { const im = this.add.image(42 + i * 74, 67, ...crTex(id, 0)).setScrollFactor(0).setDepth(351).setOrigin(0.5, 1).setScale(CR_STARTER.off); objs.push(im); return im; });
    const info = label(this, W / 2, 69, '', { size: 8, align: 'center', w: 216, lines: 1, depth: 352 }); objs.push(info);
    const desc = (i: number) => { const d = C.creatures[ids[i]]; setLabel(info, `${d.commonName}: ${d.types.join(' / ')} type. ${d.diet}.`); imgs.forEach((im, j) => { im.setAlpha(j === i ? 1 : 0.5); im.setScale(j === i ? CR_STARTER.on : CR_STARTER.off); }); };
    desc(0); this.dlg.hide();
    let pick: string | null = null;
    while (!pick) {
      const v = await runMenu(this, ids.map(id => ({ label: C.creatures[id].commonName.replace('Bottlenose ', ''), value: id })), { x: 6, y: 87, w: 228, cols: 3, cancel: false, depth: 360, onMove: desc, grid: true });
      if (!v) continue;
      await this.dlg.say(`${C.creatures[v].fact}`, C.creatures[v].commonName, true);
      info.setVisible(false); const ok = await runMenu(this, [{ label: `Take ${C.creatures[v].commonName}`, value: true }, { label: 'Look again', value: false }], { x: 120, y: 72, w: 116, depth: 370 }); info.setVisible(true); this.dlg.hide();
      if (ok) pick = v;
    }
    objs.forEach(o => o.destroy());
    const c = spawn(pick, 5, 'field-station'); addCreature(c); G.s.starter = pick; G.s.rivalStarter = STARTER_COUNTER[pick];
    Audio.sfxPlay('caught'); await this.dlg.say(`${G.s.player.name} received a ${C.creatures[pick].commonName} ${C.creatures[pick].stages[0].name.toLowerCase()}!`);
  }
  // ---------------- battles ----------------
  startBattle(req: BattleRequest): Promise<'win' | 'lose' | 'run' | 'caught'> {
    return new Promise(res => {
      this.busy = true; this.player.anims.stop(); Audio.sfxPlay('encounter'); this.dlg.hide(); this.menuBtn.setVisible(false);
      req.knownFoes = req.foe.map(f => f.species).filter(sp => G.s.journal.seen.includes(sp));
      for (const f of req.foe) markSeen(f.species);
      // the backdrop is fetched on first use (it is in memory at once after that), then the battle opens
      void ensureBattleBg(this, BattleScene.pickBg(req)).then(bgKey => {
        this.scene.launch('Battle', { ...req, bgKey, onEnd: (r: 'win' | 'lose' | 'run' | 'caught') => { this.scene.stop('Battle'); this.scene.setVisible(true); this.scene.resume(); this.menuBtn.setVisible(true); this.cameras.main.fadeIn(250); res(r); } });
        this.scene.pause(); this.scene.setVisible(false);
      });
    });
  }
  /** Fishing: cast the best rod you own at the water you face. Better rods bite more often and pull up rarer, stronger organisms. */
  private async fish(wx: number, wy: number) {
    const rod = Object.keys(G.s.bag).filter(k => G.s.bag[k] > 0 && C.items[k]?.kind === 'rod').map(k => C.items[k]).sort((a, b) => (b.rodTier ?? 0) - (a.rodTier ?? 0))[0];
    this.busy = true; this.player.anims.stop();
    if (!rod) { await this.dlg.say('The water is full of life. A fishing rod from an Outfitter shop would let you fish here.'); this.dlg.hide(); this.busy = false; return; }
    if (!G.s.party.some(c => c.hp > 0)) { this.busy = false; return; }
    const tier = rod.rodTier ?? 0, bx = wx * 16 + 8, by = wy * 16 + 9;
    const lineG = this.add.graphics().setDepth(200); const bob = this.add.container(this.player.x, this.player.y - 6).setDepth(201); const bg = this.add.graphics(); bg.fillStyle(0x1a0f06, 1).fillCircle(0, 0, 1.9).fillStyle(0xf4efe2, 1).fillCircle(0, 0.2, 1.4).fillStyle([0xd8453a, 0x3f8fd8, 0x9a5fd0, 0xf2c23c][tier], 1).fillRect(-1.4, -1.5, 2.8, 1.5); bob.add(bg);
    const draw = () => { lineG.clear().lineStyle(0.5, 0xf4efe2, 0.9).lineBetween(this.player.x + (this.dir === 'left' ? -4 : 4), this.player.y - 9, bob.x, bob.y); };
    await new Promise<void>(r => this.tweens.add({ targets: bob, x: bx, duration: 380, ease: 'Sine.easeOut', onUpdate: draw, onComplete: () => r() }));
    bob.setPosition(bx, by); draw(); Audio.sfxPlay('select');
    const ring = (big = false) => { const e = this.add.ellipse(bx, by + 1, 5, 2).setStrokeStyle(0.6, 0xffffff, 0.9).setDepth(199); this.tweens.add({ targets: e, scaleX: big ? 4 : 2.6, scaleY: big ? 3.4 : 2.2, alpha: 0, duration: big ? 520 : 700, onComplete: () => e.destroy() }); };
    ring(); const bobT = this.tweens.add({ targets: bob, y: by + 1, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', onUpdate: draw });
    this.toast(`You cast the ${rod.name}...`, 900); await this.wait(900 + Math.random() * 1100); ring();
    const bite = G.rng() < [0.55, 0.7, 0.85, 1][tier]; const done = () => { bobT.stop(); bob.destroy(); lineG.destroy(); };
    if (!bite) { await this.wait(500); done(); await this.dlg.say('Nothing is biting. Cast again!'); this.dlg.hide(); this.busy = false; return; }
    bobT.stop(); this.tweens.add({ targets: bob, y: by + 3, duration: 90, yoyo: true, repeat: 3, onUpdate: draw }); ring(true); ring(true); Audio.sfxPlay('encounter');
    const ex = label(this, this.player.x, this.player.y - 26, '!', { size: 14, weight: 900, color: 0xffd23a, align: 'center', depth: 220 }).setScrollFactor(1); await this.wait(650); ex.destroy(); done();
    const zoneId = (trialOfMap(this.mapName)?.trail ?? 'morrison-trail') + '-w', zone = C.zones[zoneId]; if (!zone) { this.busy = false; return; }
    const pool = zone.entries.map(e => ({ ...e, weight: Math.pow(e.weight, 1 - 0.25 * tier) })); const e = weighted(G.rng, pool);
    const foe = spawnWild(e.species, Math.min(60, randInt(G.rng, e.minLevel, e.maxLevel) + tier));
    await this.dlg.say('A bite! You haul in the line!'); this.dlg.hide();
    const r = await this.startBattle({ wild: true, foe: [foe], phase: this.mapProps.indoor ? undefined : this.phase, bg: zone.bg ?? 'battle-coast' }); await this.countStreak(foe, r); if (r === 'lose') await this.blackout(); else this.busy = false;
  }
  // ---------------- 2.0 Safari Hunt in the Strata Reserve ----------------
  private safariHud?: Phaser.GameObjects.GameObject[];
  private drawSafariHud() {
    this.safariHud?.forEach(o => o.destroy()); this.safariHud = undefined; const s = G.s.safari;
    if (!this.mapProps.safari || !s) return;
    const t = label(this, 8, 22.5, `Steps ${s.steps}   Nets ${s.nets}   Netted ${s.caught}`, { light: true, depth: 302, size: 7.5, w: 130 });
    const bg = this.add.graphics().setScrollFactor(0).setDepth(301).fillStyle(INK, 0.8).fillRoundedRect(3, 20, t.width + 10, 13, 4); this.safariHud = [bg, t];
  }
  private async safariGate() {
    const go = await runMenu(this, [{ label: `Start a Safari Hunt ($${SAFARI_FEE})`, value: 'go', disabled: G.s.money < SAFARI_FEE }, { label: 'How does it work?', value: 'how' }, { label: 'The Stampede', value: 'herd' }, { label: 'Chameleon sightings', value: 'cham' }, { label: 'Legendary hunts', value: 'legend' }, { label: 'Not now', value: 'no' }], { x: 96, y: 50 + viewH(this) - 160, w: 140, depth: 370 }); this.dlg.hide();
    if (go === 'herd') { await this.stampede(); return; }
    if (go === 'how') { await this.dlg.say(`You get ${SAFARI_NETS} Reserve Nets and ${SAFARI_STEPS} steps. Your own organisms stay out of it. Toss bait to calm a wild one, creep closer, then throw.`, 'Keeper Odell'); await this.dlg.say('The Reserve holds organisms from every island you have reached, and rare colours turn up there five times as often.', 'Keeper Odell'); return; }
    if (go === 'cham') { const t = sightingTrail(TRIALS, sealCount(G.s), this.playSecs()); await this.dlg.say(`Hunters say the great chameleon was seen on ${t.place} today. It hides in the deepest grass and mostly shows itself after dark.`, 'Keeper Odell'); await this.dlg.say('It moves on every day, so ask me again tomorrow. Bring your best nets.', 'Keeper Odell'); return; }
    if (go === 'legend') { await this.legendTalk(); return; }
    if (go !== 'go') { await this.dlg.say(G.s.money < SAFARI_FEE ? `The hunt costs $${SAFARI_FEE}. Come back when you have it.` : 'The gate is open whenever you are ready.', 'Keeper Odell'); return; }
    G.s.money -= SAFARI_FEE; G.s.safari = { steps: SAFARI_STEPS, nets: SAFARI_NETS, caught: 0 }; Audio.sfxPlay('confirm');
    await this.dlg.say(`Here are your ${SAFARI_NETS} Reserve Nets. Good hunting!`, 'Keeper Odell'); this.dlg.hide();
    this.cameras.main.fadeOut(300); await this.wait(320); this.dir = 'down'; this.loadMap('wild-reserve', 14, 3); this.setFacing('down'); this.cameras.main.fadeIn(300);
  }
  /** One step inside the Reserve: the step count runs down, and tall grass may hide an organism. */
  private safariStep(zone?: string): (() => Promise<void>) | null {
    const s = G.s.safari; if (!s) return async () => { this.path = []; await this.safariEnd('You have no hunt running. Keeper Odell walks you back to the gate.'); };
    s.steps--; this.drawSafariHud();
    if (s.steps <= 0) return async () => { this.path = []; await this.safariEnd('A horn sounds: your steps are used up. The hunt is over.'); };
    if (zone && this.stepsSinceBattle > 2 && G.rng() < SAFARI_RATE) { this.stepsSinceBattle = 0; return async () => { this.path = []; await this.safariEncounter(zone); }; }
    return null;
  }
  private async safariEncounter(zone: string) {
    const s = G.s.safari!, part = (zone.endsWith('-b') ? 'b' : zone.endsWith('-c') ? 'c' : 'a') as 'a' | 'b' | 'c', seals = sealCount(G.s);
    const open = reserveOpen(TRIALS, seals), e = weighted(G.rng, reservePool(C.creatureList, part, open));
    const foe = spawn(e.species, reserveLevel(seals, G.rng)); if (G.rng() < ((globalThis as { __fossilRare?: number }).__fossilRare ?? SAFARI_RARE_ODDS)) foe.rare = true; markSeen(foe.species);
    await this.startBattle({ wild: true, safari: true, foe: [foe], phase: this.phase, bg: part === 'b' ? 'battle-marsh' : 'battle-ferns' });
    this.drawSafariHud();
    if (s.nets <= 0) { await this.safariEnd('That was your last Reserve Net. The hunt is over.'); return; }
    this.busy = false;
  }
  private async safariEnd(msg: string) {
    this.busy = true; const had = !!G.s.safari, n = G.s.safari?.caught ?? 0; await this.dlg.say(msg); if (had) await this.dlg.say(n ? `You netted ${n} organism${n === 1 ? '' : 's'} on this hunt. Well done!` : 'Nothing netted this time. The Reserve will be here when you want another go.', 'Keeper Odell');
    G.s.safari = undefined; this.dlg.hide(); this.cameras.main.fadeOut(300); await this.wait(320); this.dir = 'down'; this.loadMap('marrow-creek', 23, 12); this.setFacing('down'); this.cameras.main.fadeIn(300); this.busy = false;
  }
  private async wildEncounter(zoneId: string) {
    const zone = C.zones[zoneId], night = !this.mapProps.indoor && this.phase === 'night'; const e = weighted(G.rng, (() => { const here = zoneId.startsWith(sightingTrail(TRIALS, sealCount(G.s), this.playSecs()).trail + '-'), k = (night ? NIGHT_LEGEND_BOOST : 1) * (here ? SIGHTING_BOOST : 1); return k === 1 ? zone.entries : zone.entries.map(n => (C.creatures[n.species]?.legendary ? { ...n, weight: n.weight * k } : n)); })()); const chain = G.s.streak, again = chain && G.rng() < streakPull(chain.n) ? zone.entries.find(n => n.species === chain.species) : undefined, pick = again ?? e; const foe = spawnWild(pick.species, randInt(G.rng, pick.minLevel, pick.maxLevel));
    const r = await this.startBattle({ wild: true, foe: [foe], phase: this.mapProps.indoor ? undefined : this.phase, bg: zone.bg ?? (zoneId.includes('marsh') ? 'battle-marsh' : (this.mapProps.battleBg ? 'battle-' + this.mapProps.battleBg : 'battle-ferns')) });
    await this.countStreak(foe, r);
    if (r === 'win') { // small finds keep wild battles worth having: a little funding every time, and now and then something left behind
      const funds = 6 + foe.level * 3; G.s.money += funds; let msg = `You logged the sighting: $${funds} of research funds.`;
      if (G.rng() < 0.28) { const tier = Math.min(3, Math.floor(foe.level / 14)), item = G.rng() < 0.5 ? ['amber-capsule', 'resin-capsule', 'copal-capsule', 'deep-amber-capsule'][tier] : ['fern-poultice', 'cycad-salve', 'horsetail-tonic', 'ginkgo-draught'][tier];
        if (C.items[item]) { giveItem(item, 1); msg += ` Searching the spot, you also found a ${C.items[item].name}!`; Audio.sfxPlay('confirm'); } }
      this.busy = true; await this.dlg.say(msg); this.dlg.hide();
    }
    if (r === 'lose') await this.blackout(); else this.busy = false;
  }
  // ---------------- 2.5 the Stampede and the Fossil League ----------------
  /** The Stampede: wave after wave of wild organisms with no healing but the one boost picked after each wave. */
  private async stampede() {
    const K = 'Keeper Odell', seals = sealCount(G.s), rec = (G.s.stampede ??= { best: 0, runs: 0 });
    if (seals < STAMPEDE_SEALS) { await this.dlg.say(`When the herds run, the whole Reserve shakes. Earn ${STAMPEDE_SEALS} Seals and I will let you stand in their way.`, K); return; }
    await this.dlg.say(rec.best ? `The herds are running again. Your best is wave ${rec.best}.` : 'The herds are running. Stand your ground for as many waves as you can.', K);
    for (;;) {
      const go = await runMenu(this, [{ label: `Face the Stampede ($${STAMPEDE_FEE})`, value: 'go', disabled: G.s.money < STAMPEDE_FEE }, { label: 'How does it work?', value: 'how' }, { label: 'Not now', value: 'no' }], { x: 96, y: 86 + viewH(this) - 160, w: 140, depth: 370 }); this.dlg.hide();
      if (go === 'how') { await this.dlg.say('Wild organisms charge one after another. Nobody heals you between waves and the Bag stays shut. After each wave you pick one of three boosts.', K); await this.dlg.say('Every fifth wave a Herd Leader charges, and every tenth a colossal one with two health bars. It ends when your team is down or you walk away. You keep what you earned either way.', K); continue; }
      if (go !== 'go') { if (G.s.money < STAMPEDE_FEE) await this.dlg.say(`It costs $${STAMPEDE_FEE} to mend the fences afterwards. Come back when you have it.`, K); return; }
      break;
    }
    G.s.money -= STAMPEDE_FEE; rec.runs++; healParty(); Audio.sfxPlay('confirm');
    await this.dlg.say('I have rested your team. Here they come!', K); this.dlg.hide();
    const edge = newEdge(), open = reserveOpen(TRIALS, seals); let wave = 0, earned = 0, last: string | undefined, why: 'lose' | 'leave' = 'leave';
    for (;;) {
      const w = wave + 1, kind = waveKind(w), sp = waveSpecies(C.creatureList, open, w, G.rng, last); last = sp;
      const foe = spawn(sp, waveLevel(Math.max(...G.s.party.map(c => c.level)), w)), name = C.creatures[sp].commonName;
      if (kind === 'leader') { foe.alpha = true; foe.held = REMATCH_HELD[(w / 5) % REMATCH_HELD.length]; }
      if (kind === 'colossal') { foe.giant = 2; foe.hp = maxHp(C, foe); foe.held = REMATCH_HELD[(w / 5) % REMATCH_HELD.length]; }
      this.busy = true;
      await this.dlg.say(kind === 'colossal' ? `Wave ${w}: the ground shakes. A colossal ${name}, Level ${foe.level}, with two health bars!` : kind === 'leader' ? `Wave ${w}: the Herd Leader! A huge ${name}, Level ${foe.level}.` : `Wave ${w}: a ${name} breaks from the herd. Level ${foe.level}.`); this.dlg.hide();
      const r = await this.startBattle({ wild: true, foe: [foe], bg: 'battle-ferns', phase: this.phase, giant: kind === 'colossal', alpha: kind === 'leader', tag: kind === 'colossal' ? 'Colossal' : kind === 'leader' ? 'Herd Leader' : `Wave ${w}`, bagShut: 'The herd is on you. There is no time to open the Bag!', edge: edgeStats(edge), foeEdge: waveEdge(w), music: kind === 'herd' ? undefined : 'trial' });
      this.busy = true;
      if (r !== 'win') { why = r === 'lose' ? 'lose' : 'leave'; break; }
      wave = w; const prize = wavePrize(w); earned += prize; Audio.sfxPlay('confirm');
      await this.dlg.say(`Wave ${w} is cleared! $${prize} more, $${earned} so far. Pick a boost before the next wave.`);
      const offer = offerBoosts(C, G.s.party, edge, G.rng), steps = { fang: edge.atk, hide: edge.def, wind: edge.spd } as Record<string, number>;
      const pick = await runMenu<BoostId | 'leave'>(this, [...offer.map(b => ({ label: BOOSTS[b].short, right: b in steps ? `${steps[b]}/${EDGE_MAX}` : '', value: b as BoostId | 'leave' })), { label: 'Leave with your winnings', right: '', value: 'leave' as BoostId | 'leave' }], { x: 30, y: 62 + viewH(this) - 160, w: 206, depth: 370, cancel: false }); this.dlg.hide();
      if (pick === 'leave' || !pick) break;
      await this.dlg.say(applyBoost(C, pick, G.s.party, edge, c => nameOf(C, c)));
    }
    G.s.money += earned; const first = wave > rec.best; if (first) rec.best = wave; healParty();
    await this.dlg.say(why === 'lose' ? `The herd thunders past and I pull you clear. You held for ${wave} wave${wave === 1 ? '' : 's'}.` : `You step out of the dust after ${wave} wave${wave === 1 ? '' : 's'}.`, K);
    await this.dlg.say(`${earned ? `You earned $${earned}. ` : ''}${first && wave ? `Wave ${wave} is your new best! ` : rec.best ? `Your best is wave ${rec.best}. ` : ''}Your team is rested.`, K);
    for (const m of STAMPEDE_MARKS) if (rec.best >= m.wave && !G.s.flags['stampede:' + m.wave]) { G.s.flags['stampede:' + m.wave] = true; G.s.money += m.money; if (m.item) giveItem(m.item, m.count ?? 1); Audio.sfxPlay('caught');
      await this.dlg.say(`Wave ${m.wave}! I name you ${m.title}. Here is $${m.money}${m.item ? ` and ${m.count} ${C.items[m.item].name}${(m.count ?? 1) > 1 ? 's' : ''}` : ''}.`, K); }
    await saveGame(); this.toast('Autosaved'); this.dlg.hide();
  }
  /** The Fossil League: three bracket rounds and the title match, with no healing in between. */
  private async league() {
    const H = 'Herald Juno';
    if (!G.s.flags['rift-mended']) { await this.dlg.say('The Fossil League gathers the best keepers of every island. It opens when the Rift is mended. Come back with all twelve Seals.', H); return; }
    const rec = (G.s.league ??= { titles: 0, best: 0 }), season = rec.titles + 1;
    await this.dlg.say(rec.titles ? `Welcome back, Champion. Season ${season} is harder than the last. Will you defend your title?` : 'Welcome to the Fossil League! Eight keepers, one bracket, one champion.', H);
    for (;;) {
      const go = await runMenu(this, [{ label: `Enter season ${season}`, value: 'go' }, { label: 'How does it work?', value: 'how' }, { label: 'Not now', value: 'no' }], { x: 110, y: 86 + viewH(this) - 160, w: 126, depth: 370 }); this.dlg.hide();
      if (go === 'how') { await this.dlg.say(`Win three rounds, then the title match against ${rec.titles ? 'the keeper who wants your crown' : 'the champion'}. Nobody heals your team between matches, and the Bag stays shut during a match.`, H); await this.dlg.say('Between matches you may use your own Bag. Every title you win opens a harder season with bigger prizes.', H); continue; }
      if (go !== 'go') return; break;
    }
    healParty(); await this.dlg.say('The League medics rest your team before the first round. After that you are on your own.', H);
    const partner = G.s.rivalStarter && C.creatures[G.s.rivalStarter] ? G.s.rivalStarter : (C.creatureList.find(c => c.starter && c.id !== G.s.starter) ?? C.creatureList[0]).id;
    const wardens: Entrant[] = TRIALS.map(t => ({ id: 'warden-' + t.n, name: t.warden, trainer: 'warden-' + t.n, island: t.island })), rival: Entrant = { id: 'rival', name: 'Reza', trainer: 'rival-d', island: 'mammoth' };
    const br = drawBracket(wardens, rival, season, G.rng), full = (e: Entrant) => (e.id === CHAMPION.id ? (rec.titles ? 'Challenger Vesper' : CHAMPION.name) : e.id === 'rival' ? 'Rival Reza' : `${C.trainers[e.trainer!]?.title ?? 'Warden'} ${e.name}`);
    let won = 0, earned = 0;
    for (let round = 0; round < 4; round++) {
      const opp = round < 3 ? br.path[round] : CHAMPION, card = this.bracketCard(br, round);
      await this.dlg.say(`${LEAGUE_ROUNDS[round]}: ${G.s.player.name} against ${full(opp)}.`, H); card.forEach(o => o.destroy());
      for (;;) { // between matches the player may tend the team from their own Bag, or walk away
        const pick = await runMenu(this, [{ label: 'Start the match', value: 'go' }, { label: 'Open the Bag', value: 'bag' }, { label: 'Check the team', value: 'team' }, { label: 'Withdraw', value: 'out' }], { x: 120, y: 74 + viewH(this) - 160, w: 116, depth: 370, cancel: false }); this.dlg.hide();
        if (pick === 'bag') { await this.openMenu('bag'); this.busy = true; continue; }
        if (pick === 'team') { await this.openMenu('party'); this.busy = true; continue; }
        if (pick === 'out') { await this.dlg.say('Withdraw from the League? Your run ends here.'); const sure = await runMenu(this, [{ label: 'Stay in', value: false }, { label: 'Withdraw', value: true }], { x: 150, y: 86 + viewH(this) - 160, w: 86, depth: 370 }); this.dlg.hide(); if (sure) { round = 9; break; } continue; }
        if (!G.s.party.some(c => c.hp > 0)) { await this.dlg.say('Nobody on your team can stand. Open the Bag first, or withdraw.'); continue; }
        break;
      }
      if (round > 3) break;
      const foe = leagueTeam(C, opp, season, round, partner).map(p => { const c = spawn(p.species, p.level); if (p.held) c.held = p.held; return c; });
      const r = await this.startBattle({ wild: false, foe, trainerId: `league-${season}-${opp.id}`, trainerName: full(opp), bg: 'battle-trial', music: round === 3 ? 'final' : 'trial', ai: 'smart', foeHeals: leagueHeals(season, round), foeEdge: leagueEdge(season), bagShut: 'League rules: the Bag stays shut during a match.' });
      this.busy = true;
      if (r !== 'win') break;
      won = round + 1; const prize = leaguePrize(season, round); earned += prize; G.s.money += prize;
      if (round < 3) { Audio.sfxPlay('confirm'); await this.dlg.say(`${G.s.player.name} wins the ${LEAGUE_ROUNDS[round].toLowerCase()}! $${prize} in prize money. Your team gets no rest.`, H); }
    }
    rec.best = Math.max(rec.best, won);
    if (won === 4) {
      rec.titles++; G.s.flags['league-champion'] = true; giveItem('fossil-grade-capsule', 1);
      if (SONGS['seal']) Audio.play('seal'); else Audio.sfxPlay('seal'); this.cameras.main.flash(G.options.reducedFlashing ? 0 : 500, 255, 236, 170);
      const card = this.bracketCard(br, 4);
      await this.dlg.say(`${G.s.player.name} is the Fossil League Champion of season ${season}!`, H); card.forEach(o => o.destroy()); Audio.play(this.mapSong());
      await this.dlg.say(`The title pays $${leaguePrize(season, 3)} and a Master Net. That makes ${rec.titles} title${rec.titles === 1 ? '' : 's'}. Season ${season + 1} is open, and it is harder.`, H);
    } else await this.dlg.say(won ? `Your run ends in the ${LEAGUE_ROUNDS[won].toLowerCase()}. You take home $${earned}. Season ${season} waits for you.` : `Your run ends in the first round. Season ${season} waits for you.`, H);
    healParty(); await this.dlg.say('The medics have rested your team.', H);
    await saveGame(); this.toast('Autosaved'); this.dlg.hide();
  }
  /** The bracket on a tablet. `done` is how many rounds the player has won, so later columns fill in as the League goes on. */
  private bracketCard(br: Bracket, done: number) {
    const objs: Phaser.GameObjects.GameObject[] = [tablet(this, 5, 5, 230, 104, 0xfff8e6, 310)], g = this.add.graphics().setScrollFactor(0).setDepth(311); objs.push(g);
    const nm = (e: Entrant) => (e.id === 'player' ? G.s.player.name : e.name), put = (x: number, y: number, e: Entrant, w = 54) => objs.push(label(this, x, y, nm(e), { size: 6.5, min: 5, weight: e.id === 'player' ? 900 : 700, color: e.id === 'player' ? 0xa8401c : undefined, w, depth: 312 }));
    objs.push(label(this, W / 2, 9, `FOSSIL LEAGUE  ·  SEASON ${br.season}`, { size: 7.5, weight: 900, color: 0x8a6a46, align: 'center', w: 220, depth: 312 }));
    g.lineStyle(1, AMBER, 0.75);
    br.slots.forEach((e, i) => { const y = 22 + i * 10.4; put(12, y, e); g.lineBetween(68, y + 4, 74, y + 4); if (i % 2) { g.lineBetween(74, y + 4, 74, y - 6.4); g.lineBetween(74, y - 1.2, 80, y - 1.2); } });
    br.semis.forEach((e, i) => { const y = 27.2 + i * 20.8; if (done >= 1) put(83, y - 4, e); g.lineBetween(138, y, 144, y); if (i % 2) { g.lineBetween(144, y, 144, y - 20.8); g.lineBetween(144, y - 10.4, 150, y - 10.4); } });
    br.finalists.forEach((e, i) => { const y = 37.6 + i * 41.6; if (done >= 2) put(153, y - 4, e, 50); g.lineBetween(204, y, 210, y); if (i) { g.lineBetween(210, y, 210, y - 41.6); } });
    objs.push(label(this, 153, 54, done >= 4 ? 'CHAMPION' : done >= 3 ? 'TITLE MATCH' : 'FINAL', { size: 6, weight: 900, color: 0x8a6a46, w: 76, depth: 312 }));
    if (done >= 3) objs.push(label(this, 153, 62, done >= 4 ? G.s.player.name : `${G.s.player.name} v Vesper`, { size: 6.5, min: 5, weight: 900, color: 0xa8401c, w: 76, depth: 312 }));
    this.tweens.add({ targets: objs, alpha: { from: 0, to: 1 }, duration: 250 });
    return objs;
  }
  // ---------------- 2.4 roaming giants and legendary hunts ----------------
  private roamers: Roamer[] = [];
  private giants = giantSpecies(TRAIL_MAPS, C.zones, C.creatures);
  private openTrails() { return Math.min(TRAIL_MAPS.length, sealCount(G.s) + 1); }
  private clearRoamers() { for (const r of this.roamers) { this.tweens.killTweensOf(r.img); r.img.destroy(); r.extra.forEach(o => { this.tweens.killTweensOf(o); o.destroy(); }); } this.roamers = []; }
  private dropRoamer(r: Roamer) { this.tweens.killTweensOf(r.img); r.img.destroy(); r.extra.forEach(o => { this.tweens.killTweensOf(o); o.destroy(); }); this.roamers = this.roamers.filter(x => x !== r); }
  /** Every tile the player can walk to from where they stand, with its walking distance. */
  private reach(): { x: number; y: number; d: number }[] {
    const W2 = this.map.width, seen = new Map<number, number>([[this.py * W2 + this.px, 0]]), q = [this.py * W2 + this.px], out: { x: number; y: number; d: number }[] = [];
    while (q.length) { const k = q.shift()!, x = k % W2, y = Math.floor(k / W2), d = seen.get(k)!; out.push({ x, y, d });
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, nk = ny * W2 + nx; if (seen.has(nk) || this.blocked(nx, ny) || this.at(this.warps, nx, ny)) continue; seen.set(nk, d + 1); q.push(nk); } }
    return out;
  }
  private groundKind(x: number, y: number): 'wet' | 'tall' | 'open' { const t = (this.layers[0] as Phaser.Tilemaps.TilemapLayer | undefined)?.getTileAt(x, y); return t && this.wetGids.has(t.index) ? 'wet' : t && this.tallGids.has(t.index) ? 'tall' : 'open'; }
  /** Put this trail's giant, and any legend or legend's sign that belongs here, on the map. */
  private spawnRoamers() {
    const t = TRIALS.find(x => x.trail === this.mapName); if (!t || this.mapProps.indoor || !G.s.party.length) return;
    const cells = this.reach().filter(c => c.d >= 8 && !this.at(this.triggers, c.x, c.y) && !this.npcAt(c.x, c.y)), pick = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)];
    const dry = cells.filter(c => this.groundKind(c.x, c.y) === 'open'), wet = cells.filter(c => this.groundKind(c.x, c.y) === 'wet'); if (!dry.length) return;
    const taken = new Set<string>(), free = (l: typeof cells) => l.filter(c => !taken.has(c.x + ',' + c.y));
    const sp = this.giants[t.trail];
    if (sp && !G.s.flags['giant:' + t.trail]) { const water = C.creatures[sp].habitat === 'water' && wet.length > 0, spot = pick(water ? wet : dry); taken.add(spot.x + ',' + spot.y); this.addRoamer('giant', t.trail, sp, spot.x, spot.y, water);
      this.time.delayedCall(2400, () => { if (this.mapName === t.trail && !this.busy && !this.dlg.busy) this.toast(`A colossal ${C.creatures[sp].commonName} roams this trail.`, 2200); }); }
    for (const L of LEGENDS) { const h = G.s.hunts?.[L.id]; if (!h || G.s.flags['legend:' + L.id]) continue; const tr = huntTrails(L, h.tries, this.openTrails()); if (TRAIL_MAPS[tr[h.stage]] !== t.trail) continue;
      const spot = pick(free(dry)); if (!spot) continue; taken.add(spot.x + ',' + spot.y); this.addRoamer(h.stage < 2 ? 'tracks' : 'legend', L.id, L.species, spot.x, spot.y, false); }
  }
  private addRoamer(kind: Roamer['kind'], id: string, species: string, x: number, y: number, wet: boolean) {
    const px = x * 16 + 8, py = y * 16 + 15, extra: Phaser.GameObjects.GameObject[] = []; let img: Roamer['img'];
    if (kind === 'tracks') { // a patch of marks on the ground inside a slow gold ring, easy to spot from across the trail
      const g = this.add.graphics(); for (const [ox, oy] of [[-4, 2], [1, -2], [5, 3]]) { g.fillStyle(0x3a2a18, 0.85).fillEllipse(ox, oy - 8, 4, 5); for (const k of [-1.6, 0, 1.6]) g.fillCircle(ox + k, oy - 11.4, 0.9); }
      img = this.add.container(px, py, [g]).setDepth(2.5); const ring = this.add.ellipse(px, py - 8, 20, 14).setStrokeStyle(1, 0xffd23a, 0.95).setDepth(2.4); extra.push(ring);
      const mark = label(this, px, py - 30, '?', { size: 12, weight: 900, color: 0xffd23a, align: 'center', depth: 220 }).setScrollFactor(1); extra.push(mark); this.tweens.add({ targets: mark, y: mark.y - 3, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: ring, scaleX: 1.5, scaleY: 1.5, alpha: { from: 0.95, to: 0.15 }, duration: 1100, repeat: -1, ease: 'Sine.easeOut' });
    } else {
      const L = LEGENDS.find(l => l.id === id), look = spawn(species, kind === 'giant' ? 60 : L?.level ?? 40); if (kind === 'legend') { look.rare = true; look.legend = id; }
      const [key, frame] = crTexOf(this, look), big = kind === 'giant' ? 46 : 32;
      extra.push(this.add.ellipse(px, py - 1, big * 0.62, big * 0.16, 0x000000, 0.28).setDepth(9));
      img = this.add.image(px, py, key, frame).setOrigin(0.5, 1).setScale(big / 256).setDepth(10 + y + 0.5);
      this.tweens.add({ targets: img, scaleY: big / 256 * 1.03, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      if (kind === 'legend') { const tw = this.time.addEvent({ delay: 420, loop: true, callback: () => { if (!img.active) { tw.remove(); return; } const s = this.add.star(img.x + (Math.random() - 0.5) * 26, img.y - 6 - Math.random() * 26, 4, 0.8, 2.6, 0xfff0a0).setDepth(img.depth + 0.1); this.tweens.add({ targets: s, alpha: 0, scaleX: 0.3, scaleY: 0.3, y: s.y - 5, duration: 520, onComplete: () => s.destroy() }); } }); }
    }
    this.roamers.push({ kind, id, species, x, y, img, extra, next: this.time.now + 1200 + Math.random() * 1200, walking: false, wet, bolts: kind === 'legend' ? LEGEND_BOLTS : 0 });
  }
  private moveRoamer(r: Roamer, nx: number, ny: number, ms: number) {
    r.walking = true; const img = r.img as Phaser.GameObjects.Image; if (nx !== r.x) img.setFlipX(nx < r.x); r.x = nx; r.y = ny;
    const sh = r.extra[0] as Phaser.GameObjects.Ellipse;
    this.tweens.add({ targets: img, x: nx * 16 + 8, y: ny * 16 + 15, duration: ms, onUpdate: () => { if (!img.active) return; img.setDepth(10 + (img.y - 15) / 16 + 0.5); sh?.setPosition(img.x, img.y - 1); }, onComplete: () => { r.walking = false; } });
  }
  private updateRoamers(time: number) {
    if (this.busy || this.dlg.busy) return;
    for (const r of this.roamers) {
      if (r.kind === 'tracks' || r.walking) continue;
      if (r.kind === 'legend' && r.bolts > 0 && Math.abs(r.x - this.px) + Math.abs(r.y - this.py) <= 2) { // it sees you and bolts to another part of the trail
        const far = this.reach().filter(c => c.d >= 9 && this.groundKind(c.x, c.y) === 'open' && !this.at(this.triggers, c.x, c.y) && !this.npcAt(c.x, c.y) && !this.roamers.some(o => o.x === c.x && o.y === c.y));
        if (far.length) { const to = far[Math.floor(Math.random() * far.length)], name = LEGENDS.find(l => l.id === r.id)?.name ?? 'It'; r.bolts--; Audio.sfxPlay('rustle'); this.moveRoamer(r, to.x, to.y, Math.min(1500, 260 + 70 * (Math.abs(to.x - r.x) + Math.abs(to.y - r.y))));
          this.toast(r.bolts > 0 ? `${name} bolted! It is still somewhere on this trail.` : `${name} bolted again. It is running out of places to hide.`, 2000); continue; }
        r.bolts = 0;
      }
      if (time < r.next) continue; r.next = time + 900 + Math.random() * 1500;
      const [dx, dy] = DV[(['up', 'down', 'left', 'right'] as Dir[])[Math.floor(Math.random() * 4)]], nx = r.x + dx, ny = r.y + dy, k = this.groundKind(nx, ny);
      if (this.blocked(nx, ny) || (nx === this.px && ny === this.py) || this.at(this.warps, nx, ny) || this.at(this.triggers, nx, ny) || k === 'tall' || (r.wet ? k !== 'wet' : k === 'wet')) continue;
      this.moveRoamer(r, nx, ny, r.kind === 'giant' ? 520 : 340);
    }
  }
  private async meetRoamer(r: Roamer) {
    this.busy = true; this.player.anims.stop(); this.path = [];
    const def = C.creatures[r.species], bg = (C.zones[`${this.mapName}-c`] ?? C.zones[`${this.mapName}-a`])?.bg ?? (this.mapProps.battleBg ? 'battle-' + this.mapProps.battleBg : 'battle-ferns'), menuAt = { x: 110, y: 72 + viewH(this) - 160, w: 126, depth: 370 };
    if (r.kind === 'tracks') { const L = LEGENDS.find(l => l.id === r.id)!, h = G.s.hunts![L.id], tr = huntTrails(L, h.tries, this.openTrails()); Audio.sfxPlay('confirm');
      await this.dlg.say(L.clue[h.stage as 0 | 1]); h.stage = (h.stage + 1) as 1 | 2; const next = TRIALS.find(t => t.trail === TRAIL_MAPS[tr[h.stage]])!.place;
      await this.dlg.say(h.stage === 1 ? `The legendary ${legendName(L)} came this way. The signs lead toward ${next}.` : `These are fresh. The legendary ${legendName(L)} has gone to ground on ${next}. It will run when it sees you: corner it.`);
      this.dropRoamer(r); this.dlg.hide(); this.busy = false; return; }
    if (r.kind === 'giant') { const t = TRIALS.find(x => x.trail === r.id)!, lv = giantLevel(t.n, t.level), name = `Colossal ${def.commonName}`;
      await this.dlg.say(`The ${name} towers over the trail. Level ${lv}, with ${GIANT_BARS} health bars. It can only be netted on its last bar, and it warns you before its biggest strike.`);
      const go = await runMenu(this, [{ label: 'Fight the giant', value: true }, { label: 'Back away', value: false }], menuAt); this.dlg.hide(); if (!go) { this.busy = false; return; }
      const foe = spawn(r.species, lv); foe.giant = GIANT_BARS; foe.hp = maxHp(C, foe); foe.nickname = name; foe.held = REMATCH_HELD[(t.n - 1) % REMATCH_HELD.length]; markSeen(r.species);
      const res = await this.startBattle({ wild: true, giant: true, foe: [foe], bg, music: 'trial' });
      if (res === 'lose') { await this.blackout(); return; }
      this.busy = true;
      if (res === 'caught') { G.s.flags['giant:' + r.id] = true; this.dropRoamer(r); const n = TRAIL_MAPS.filter(m => G.s.flags['giant:' + m]).length; Audio.sfxPlay('caught');
        await this.dlg.say(`You netted the ${name}! That is ${n} of ${TRAIL_MAPS.length} giants.`);
        if (n === TRAIL_MAPS.length && !G.s.flags['giant-master']) { G.s.flags['giant-master'] = true; G.s.money += 15000; giveItem('fossil-grade-capsule', 1); await this.dlg.say('Every giant of the islands walks with you now. Word reaches the Field Station: $15000 and a Master Net are yours.'); } }
      else if (res === 'win') { this.dropRoamer(r); if (!G.s.flags['giantbeat:' + r.id]) { G.s.flags['giantbeat:' + r.id] = true; const prize = giantPrize(t.n); G.s.money += prize; Audio.sfxPlay('caught'); await this.dlg.say(`The ${name} is beaten and lumbers off to recover. Hunters pay you $${prize} for the feat. It will be back if you still want to net it.`); }
        else await this.dlg.say(`The ${name} lumbers off to recover. It will be back.`); }
      this.dlg.hide(); this.busy = false; return; }
    const L = LEGENDS.find(l => l.id === r.id)!, h = G.s.hunts![L.id];
    await this.dlg.say(`The legendary ${legendName(L)}! It is ${L.boast}. It will not stay for more than ${LEGEND_TURNS} turns.`);
    const go = await runMenu(this, [{ label: 'Step closer', value: true }, { label: 'Back away', value: false }], menuAt); this.dlg.hide(); if (!go) { this.busy = false; return; }
    const foe = spawn(L.species, L.level); foe.rare = true; foe.legend = L.id; foe.held = L.held; markSeen(L.species);
    const res = await this.startBattle({ wild: true, foe: [foe], fleeAfter: LEGEND_TURNS, bg, music: 'trial' });
    this.dropRoamer(r);
    if (res === 'caught') { this.busy = true; G.s.flags['legend:' + L.id] = true; delete G.s.hunts![L.id]; const n = LEGENDS.filter(l => G.s.flags['legend:' + l.id]).length; Audio.sfxPlay('caught');
      await this.dlg.say(`The legendary ${legendName(L)} is yours! There is no other like it. That is ${n} of ${LEGENDS.length} legends.`);
      if (n === LEGENDS.length && !G.s.flags['legend-master']) { G.s.flags['legend-master'] = true; G.s.money += 20000; giveItem('fossil-grade-capsule', 2); await this.dlg.say('All four legends, netted by one keeper. Keeper Odell sends $20000 and two Master Nets with his respect.'); }
      this.dlg.hide(); this.busy = false; return; }
    G.s.hunts![L.id] = { stage: 0, tries: h.tries + 1 };
    if (res === 'lose') { await this.blackout(); return; }
    this.busy = true; await this.dlg.say(`The legendary ${legendName(L)} is gone. Keeper Odell in Marrow Creek will hear where it turns up next.`); this.dlg.hide(); this.busy = false;
  }
  private async legendTalk() {
    const K = 'Keeper Odell', seals = sealCount(G.s), left = LEGENDS.filter(l => !G.s.flags['legend:' + l.id]), open = legendsOpen(seals).filter(l => !G.s.flags['legend:' + l.id]);
    if (!left.length) { await this.dlg.say('You netted all four legends. I never thought I would see the day.', K); return; }
    if (!open.length) { await this.dlg.say(`There are four legends on these islands, each the only one of its kind. Earn ${left[0].seals} Seals and I will tell you about the first.`, K); return; }
    let L: Legend | null = open[0];
    if (open.length > 1) { await this.dlg.say('Which legend do you want to hear about?', K); L = await runMenu<Legend | null>(this, [...open.map(l => ({ label: '★ ' + legendName(l), right: `Lv ${l.level}`, value: l as Legend | null })), { label: 'Never mind', right: '', value: null }], { x: 60, y: 44 + viewH(this) - 160, w: 176, depth: 370 }); this.dlg.hide(); if (!L) return; }
    G.s.hunts ??= {}; const h = (G.s.hunts[L.id] ??= { stage: 0, tries: 0 }), tr = huntTrails(L, h.tries, this.openTrails()), place = (i: number) => TRIALS.find(t => t.trail === TRAIL_MAPS[tr[i]])!.place;
    await this.dlg.say(`The legendary ${legendName(L)}: ${L.boast}.`, K);
    await this.dlg.say(h.stage === 0 ? `Fresh signs of it were found on ${place(0)}. Look for marks on the ground there and follow where they lead.` : h.stage === 1 ? `You found its first sign. The next should be on ${place(1)}.` : `It has gone to ground on ${place(2)}. It bolts when you come near, so corner it. Then you get one chance.`, K);
    if (left.length > open.length) await this.dlg.say(`Earn ${left.find(l => !open.includes(l))!.seals} Seals and I will have another story for you.`, K);
  }
  /** 2.3 catch streaks: netting the same organism again builds the chain; running from it or blacking out ends it. */
  private async countStreak(foe: Creature, r: 'win' | 'lose' | 'run' | 'caught') {
    const was = G.s.streak, name = C.creatures[foe.species].commonName;
    if (r === 'caught') { const now = afterCatch(was, foe.species); G.s.streak = now;
      if (now.n >= 2) { this.busy = true; Audio.sfxPlay('shimmer'); await this.dlg.say(`Catch streak: ${now.n} ${name} in a row! ${now.n >= STREAK_CAP ? 'The streak is at its best.' : now.n === 2 ? 'Keep netting them: they will turn up more often, at higher levels, and rare colours get likelier.' : `Rare colours are now 1 in ${Math.round(1 / streakRareOdds(RARE_ODDS, now.n))}.`}`); this.dlg.hide(); this.busy = false; } }
    else if (breaks(was, foe.species, r)) { const n = was!.n; delete G.s.streak; if (n >= 2) this.toast(`Your catch streak of ${n} ended.`, 1800); }
  }
  private async trainerBattle(n: Npc, fromScript = false, trainerId?: string) {
    const tr = C.trainers[trainerId ?? n.props.trainer]; if (!tr) return;
    await this.runScriptLines(tr.intro);
    const rivalPartner = G.s.rivalStarter && C.creatures[G.s.rivalStarter] ? G.s.rivalStarter : (C.creatureList.find(c => c.starter && c.id !== G.s.starter) ?? C.creatureList[0]).id;
    const foe = tr.party === 'counterStarter' ? [spawn(rivalPartner, tr.level ?? 5)] : tr.party.map(p => spawn(p.species === '$rival' ? rivalPartner : p.species, Math.min(60, p.level + (tr.seal && tr.seal > 1 ? 1 : 0))));
    const canLose = tr.id === 'rival-1';
    const r = await this.startBattle({ wild: false, foe, double: tr.double, trainerId: tr.id, seal: tr.seal, trainerName: `${tr.title} ${tr.name}`, bg: tr.bg ?? (this.mapProps.battleBg ? 'battle-' + this.mapProps.battleBg : 'battle-ferns'), canLose, music: tr.seal ? (tr.seal === TRIAL_COUNT ? 'final' : 'trial') : undefined });
    this.busy = true;
    if (r === 'win') {
      G.s.flags['beat:' + tr.id] = true; await this.runScriptLines(tr.defeat); G.s.money += tr.reward;
      if (tr.seal) await this.earnSeal(tr);
      else { await this.dlg.say(`You received $${tr.reward} of research funds for the win.`); if (this.refreshGates()) await this.dlg.say('Every trainer on this trail is beaten. Somewhere ahead, the Trial Gate swings open!'); }
    }
    else { await this.runScriptLines(tr.victory); if (canLose) { G.s.flags['beat:' + tr.id] = true; healParty(); await this.dlg.say('Prof. Calder patched up your hatchling. No harm done.'); } else await this.blackout(); }
    this.dlg.hide(); if (!fromScript) this.busy = false;
  }
  /** Beating a Trial Warden: the Seal, the fanfare, the Warden's gift, then where the story goes next. */
  private async earnSeal(tr: typeof C.trainers[string]) {
    const t = trialOf(tr.seal!), who = `${tr.title} ${tr.name}`; awardSeal(t.n); const n = sealCount(G.s);
    if (SONGS['seal']) Audio.play('seal'); else Audio.sfxPlay('seal');
    this.cameras.main.flash(G.options.reducedFlashing ? 0 : 500, 255, 236, 170);
    const card = this.sealCard(t.seal, t.n);
    await this.dlg.say(`${G.s.player.name} earned the ${t.seal}! That makes ${n} of ${TRIAL_COUNT} Strata Seals.`);
    card.forEach(o => o.destroy()); Audio.play(this.mapSong());
    await this.dlg.say(`${who} awards you $${tr.reward} of research funds.`);
    if (tr.rewardItem && C.items[tr.rewardItem]) { const k = tr.rewardCount ?? 1; giveItem(tr.rewardItem, k); Audio.sfxPlay('confirm'); await this.dlg.say(`${who} also gives you ${k} ${C.items[tr.rewardItem].name}${k > 1 ? 's' : ''}.`); }
    await this.runScriptLines('seal-' + t.n);
    if (t.n === TRIAL_COUNT || n === TRIAL_COUNT) { if (!G.s.flags['rift-mended']) await this.ending(); }
    await saveGame(); this.toast('Autosaved');
  }
  /** A tablet showing the Seal just earned and all twelve sockets. */
  private sealCard(name: string, n: number) {
    const objs: Phaser.GameObjects.GameObject[] = [tablet(this, 40, 18, 160, 62, 0xfff8e6, 310)];
    objs.push(label(this, W / 2, 23, `STRATA SEAL ${n} OF ${TRIAL_COUNT}`, { size: 7, weight: 900, color: 0x8a6a46, align: 'center', w: 150, depth: 311 }));
    objs.push(label(this, W / 2, 33, name, { size: 13, weight: 900, align: 'center', w: 150, depth: 311 }));
    const g = this.add.graphics().setScrollFactor(0).setDepth(311); objs.push(g);
    for (let i = 1; i <= TRIAL_COUNT; i++) { const x = 54 + (i - 1) * 12, y = 65, held = hasSeal(G.s, i); g.fillStyle(INK, 1).fillCircle(x, y, 4.6); g.fillStyle(held ? AMBER : 0xd8c8b0, 1).fillCircle(x, y, 3.8); if (held) g.fillStyle(0xfff2c0, 1).fillCircle(x - 1.2, y - 1.2, 1.1); if (i === n) g.lineStyle(1, 0xc2392b, 1).strokeCircle(x, y, 6); }
    this.tweens.add({ targets: objs, alpha: { from: 0, to: 1 }, duration: 250 });
    return objs;
  }
  /** The ending: the Rift is mended. A short scene, the credits, then the game carries on. */
  private async ending() {
    await this.wait(400); this.cameras.main.flash(G.options.reducedFlashing ? 0 : 900, 255, 255, 255); Audio.play(song('ending', 'title'));
    await this.runScript('ending'); this.busy = true;
    const r = this.npcs.find(x => x.name === 'reza'); if (!r && this.map.getObjectLayer('npcs')?.objects.some(o => o.name === 'reza')) { this.cameras.main.fadeOut(300); await this.wait(320); this.loadMap(this.mapName, this.px, this.py, false, false); this.cameras.main.fadeIn(300); this.busy = true; }
    const objs: Phaser.GameObjects.GameObject[] = [this.add.rectangle(0, 0, W, 400, 0x10180f, 0.92).setOrigin(0).setScrollFactor(0).setDepth(600)];
    const secs = G.s.playSeconds + Math.floor((Date.now() - G.sessionStart) / 1000);
    const lines: [string, number, number, number][] = [['FOSSIL SAFARI', 16, 900, 12], ['The Rift is mended.', 10, 900, 36], [`Rift Keeper ${G.s.player.name}`, 9, 700, 52], [`${TRIAL_COUNT} Strata Seals   ·   ${G.s.journal.caught.length} of ${C.creatureList.length} creatures recorded   ·   ${fmtTime(secs)} played`, 7.5, 700, 63],
      ['Every creature in this game was a real animal. Every fact was checked against the fossil record.', 7.5, 700, 86], ['Thank you for playing!', 9, 900, 110]];
    for (const [text, size, weight, y] of lines) objs.push(label(this, W / 2, y, text, { light: true, size, weight, align: 'center', w: 220, lines: 2, h: 22, depth: 601, shadow: true }));
    this.tweens.add({ targets: objs, alpha: { from: 0, to: 1 }, duration: 600 });
    this.dlg.hide(); this.menuBtn.setVisible(false);
    await runMenu(this, [{ label: 'Continue playing', value: true }], { x: 70, y: 126, w: 100, depth: 610, cancel: false, grid: true, cols: 1, rowH: 16 });
    objs.forEach(o => o.destroy()); Audio.play(this.mapSong());
    await this.dlg.say('You can keep exploring every island, catch what you missed, and challenge Warden Reza up Glacier Pass.'); await this.dlg.say('The Fossil League has opened too. Herald Juno in Marrow Creek is taking names.'); this.dlg.hide();
  }
  private async runScriptLines(id: string) { for (const st of C.scripts[id] ?? []) if (st.say) await this.dlg.say(this.fill(st.say), st.speaker); }
  private async blackout() {
    this.busy = true; await this.dlg.say('Your creatures are worn out. You hurry back to the last camp to rest...');
    healParty(); const c = G.s.lastCamp; this.cameras.main.fadeOut(400);
    await this.wait(450); this.loadMap(c.map, c.x, c.y); this.setFacing('down'); this.cameras.main.fadeIn(400);
    await this.dlg.say('Everyone is rested and ready again.'); this.dlg.hide(); this.busy = false;
  }
  // ---------------- menus ----------------
  openMenu(page = 'start', extra: Record<string, any> = {}): Promise<any> {
    let out: any; return new Promise(res => { this.busy = true; this.player.anims.stop(); this.setFacing(this.dir); this.scene.launch('Menu', { page, ...extra, from: 'Overworld', onClose: (r: any) => { out = r; res(r); } }); this.scene.pause(); this.events.once(Phaser.Scenes.Events.RESUME, () => { if (page === 'start') this.busy = false; res(out); }); });
  }
}
