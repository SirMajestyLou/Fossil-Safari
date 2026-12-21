// Pure, deterministic-with-seed battle engine. Scenes feed it actions and play back the events it returns.
import type { Content } from './content';
import type { Creature, MoveDef, StageKey, StatusId, MajorStatus, StatKey } from './types';
import { calcStat, maxHp, nameOf, gainXp, stageIndex } from './creature';
import { computeDamage, rollRandom } from './damage';
import { effectiveness, effectivenessText, typeDamage } from './typeChart';
import { catchChance, rollCatch } from './catch';
import { GIANT_EVERY, GIANT_SURGE, GIANT_POWER, giantNettable } from './giants';
import { useItemOn } from './items';
import { randInt, type Rng } from './rng';

export type Side = 'player' | 'foe';
export type BattleEvent =
  | { t: 'msg'; text: string }
  | { t: 'hp'; side: Side; hp: number; max: number; /** doubles: which of the side's two places */ slot?: number }
  | { t: 'anim'; side: Side; kind: 'attack' | 'hit' | 'faint' | 'status' | 'stat-up' | 'stat-down' | 'heal' | 'gather' | 'bolt'; /** for the picture only: the move's type and category on 'attack'; damage, match-up and crit on 'hit' */ type?: string; cat?: string; dmg?: number; eff?: number; crit?: boolean; /** the move's id, so the screen can play that move's own animation */ move?: string; slot?: number; /** doubles: the place the attack is aimed at */ at?: number }
  | { t: 'send'; side: Side; index: number; slot?: number }
  | { t: 'capsule'; wobbles: number; caught: boolean }
  | { t: 'xp'; amount: number; slot?: number }
  | { t: 'level'; level: number }
  | { t: 'growth'; stage: string }
  | { t: 'learn'; move: string }
  | { t: 'learnPrompt'; move: string }
  | { t: 'status'; side: Side; status: StatusId | null; slot?: number }
  | { t: 'needSwitch'; slot?: number }
  | { t: 'end'; result: 'win' | 'lose' | 'run' | 'caught' };
export type Action = { kind: 'move'; index: number } | { kind: 'switch'; index: number } | { kind: 'item'; itemId: string; target?: number } | { kind: 'run' };

export interface Volatile { stages: Record<StageKey, number>; mired: number; rooted: boolean; stunned: boolean }
export const freshVol = (): Volatile => ({ stages: { atk: 0, def: 0, ins: 0, res: 0, spd: 0, acc: 0, eva: 0 }, mired: 0, rooted: false, stunned: false });
const STAT_NAMES: Record<StageKey, string> = { atk: 'Attack', def: 'Defense', ins: 'Instinct', res: 'Resilience', spd: 'Speed', acc: 'accuracy', eva: 'evasion' };
const STATUS_NAMES: Record<StatusId, string> = { envenomed: 'envenomed', 'spore-sick': 'spore-sick', chilled: 'chilled', drowsy: 'drowsy', asleep: 'asleep', mired: 'mired', stunned: 'stunned' };

export interface BattleOptions { player: Creature[]; foe: Creature[]; wild: boolean; trainerName?: string; rng: Rng; bag?: Record<string, number>; climate?: string | null;
  /** How the opponent thinks. 'random': weighted chance (wild creatures, Story mode). 'keen': usually its best move. 'smart': also switches out of bad match-ups, heals, sets up and finishes. */
  ai?: 'random' | 'keen' | 'smart'; /** healing salves a smart opponent may use */ foeHeals?: number; /** Hard mode Trials: the player's Bag stays shut */ noItems?: boolean;
  /** 2.4: a roaming giant (several health bars, a warned surge every third turn, nettable only on its last bar) */ giant?: boolean; /** balance testing only: override the giant's ordinary and surge damage multipliers */ giantTune?: { power?: number; surge?: number }; /** 2.4: a wild organism that slips away after this many turns */ fleeAfter?: number;
  /** 2.5: the Bag (nets too) stays shut; this line says why (the Stampede, League matches) */ bagShut?: string; /** 2.5: lasting Stampede boosts: multipliers on the player's stats */ edge?: Partial<Record<Exclude<StatKey, 'hp'>, number>>; /** 2.5: late Stampede waves and League seasons: one multiplier on every foe stat but health */ foeEdge?: number }
export class Battle {
  pi = 0; fi = 0; pv = freshVol(); fv = freshVol(); over = false; result: 'win' | 'lose' | 'run' | 'caught' | null = null;
  climate: string | null; climateTurns = 0; participants = new Set<number>(); pendingLearn: { creature: Creature; move: string }[] = []; caught: Creature | null = null; turn = 0;
  constructor(public C: Content, public o: BattleOptions) { this.climate = o.climate ?? null; if (this.climate) this.climateTurns = C.rules.climateTurns; this.pi = Math.max(0, o.player.findIndex(c => c.hp > 0)); this.participants.add(this.pi); }
  get p() { return this.o.player[this.pi]; }
  get f() { return this.o.foe[this.fi]; }
  protected cr(s: Side) { return s === 'player' ? this.p : this.f; }
  protected vol(s: Side) { return s === 'player' ? this.pv : this.fv; }
  protected other(s: Side): Side { return s === 'player' ? 'foe' : 'player'; }
  protected label(s: Side) { const n = nameOf(this.C, this.cr(s)); return s === 'player' ? n : this.o.wild ? 'The wild ' + n : 'The foe ' + n; }
  protected held(c: Creature) { return c.held ? this.C.items[c.held]?.hook : undefined; }
  protected trait(c: Creature) { return this.C.traits[this.C.creatures[c.species].trait]?.hook; }
  protected stat(s: Side, k: Exclude<StatKey, 'hp'>) {
    const c = this.cr(s), def = this.C.creatures[c.species]; let v = calcStat(this.C, def, c.level, k);
    const st = this.vol(s).stages[k as StageKey] ?? 0; v *= this.C.rules.statStageMultipliers[st + 6];
    if (s === 'player') v *= this.o.edge?.[k] ?? 1; else v *= this.o.foeEdge ?? 1;
    const h = this.trait(c);
    if (h?.kind === 'statMul' && h.stat === k) v *= h.mul;
    if (h?.kind === 'lowHpStatMul' && h.stat === k && c.hp / maxHp(this.C, c) <= h.threshold) v *= h.mul;
    if (k === 'spd' && c.status === 'chilled') v *= 0.5;
    return Math.max(1, v);
  }
  firstMessages(): BattleEvent[] {
    const ev: BattleEvent[] = [];
    if (this.o.wild) ev.push({ t: 'msg', text: `A wild ${nameOf(this.C, this.f)} appeared!` });
    if (this.o.wild && this.f.legend) ev.push({ t: 'msg', text: 'This is a legend. There is no other like it.' });
    else if (this.o.wild && this.f.rare) ev.push({ t: 'msg', text: 'Its colours are different. This is a rare variant, about one in two hundred!' });
    else ev.push({ t: 'msg', text: `${this.o.trainerName} wants to battle!` }, { t: 'msg', text: `${this.o.trainerName} sent out ${nameOf(this.C, this.f)}!` });
    ev.push({ t: 'send', side: 'player', index: this.pi }, { t: 'msg', text: `Go, ${nameOf(this.C, this.p)}!` });
    if (this.climate) ev.push({ t: 'msg', text: `${this.C.rules.climate[this.climate].name} grips the field.` });
    this.entry('foe', ev); this.entry('player', ev);
    return ev;
  }
  canSwitch() { return this.pv.mired === 0; }
  /** Run one full turn for the player's action. */
  act(a: Action): BattleEvent[] {
    if (this.over) return [];
    const ev: BattleEvent[] = []; this.turn++;
    if (a.kind === 'run') {
      if (!this.o.wild) { ev.push({ t: 'msg', text: "You can't leave a trainer battle!" }); return ev; }
      if (this.pv.mired > 0) { ev.push({ t: 'msg', text: `${nameOf(this.C, this.p)} is mired and can't get away!` }); }
      else {
        const h = this.trait(this.p); const ps = this.stat('player', 'spd'), fs = this.stat('foe', 'spd');
        const ok = h?.kind === 'alwaysFlee' || ps >= fs || this.o.rng() < this.C.rules.fleeBase + (ps / fs) * 0.4 + this.turn * 0.1;
        if (ok) { ev.push({ t: 'msg', text: 'Got away safely!' }); return this.finish(ev, 'run'); }
        ev.push({ t: 'msg', text: "Couldn't get away!" });
      }
      this.foeTurn(ev); this.endTurn(ev); return ev;
    }
    if (a.kind === 'switch') {
      const to = this.o.player[a.index]; if (!to || to.hp <= 0 || a.index === this.pi) { this.turn--; ev.push({ t: 'msg', text: to && a.index === this.pi ? `${nameOf(this.C, this.p)} is already out!` : 'That creature cannot battle.' }); return ev; }
      if (!this.canSwitch()) { ev.push({ t: 'msg', text: `${nameOf(this.C, this.p)} is mired and can't switch out!` }); return ev; }
      ev.push({ t: 'msg', text: `Come back, ${nameOf(this.C, this.p)}!` }); this.pi = a.index; this.pv = freshVol(); this.participants.add(a.index);
      ev.push({ t: 'send', side: 'player', index: a.index }, { t: 'msg', text: `Go, ${nameOf(this.C, this.p)}!` });
      this.entry('player', ev); this.foeTurn(ev); this.endTurn(ev); return ev;
    }
    if (a.kind === 'item' && this.o.bagShut) { this.turn--; ev.push({ t: 'msg', text: this.o.bagShut }); return ev; }
    if (a.kind === 'item' && this.o.noItems && this.C.items[a.itemId]?.kind !== 'capsule') { ev.push({ t: 'msg', text: 'Hard mode: the Bag stays shut in a Trial battle.' }); return ev; }
    if (a.kind === 'item') {
      const it = this.C.items[a.itemId]; const bag = this.o.bag ?? {};
      if (!it || !bag[a.itemId]) { ev.push({ t: 'msg', text: 'You have none left.' }); return ev; }
      if (it.kind === 'capsule') {
        if (!this.o.wild) { ev.push({ t: 'msg', text: `${this.o.trainerName} blocks the net! Trainers' creatures can't be caught.` }); return ev; }
        const bars = this.f.giant ?? 1;
        if (bars > 1 && !giantNettable(this.f.hp, maxHp(this.C, this.f), bars)) { this.turn--; ev.push({ t: 'msg', text: 'It is far too strong to net yet. Wear it down to its last health bar first.' }); return ev; }
        bag[a.itemId]--; ev.push({ t: 'msg', text: `You threw ${/^[AEIOU]/.test(it.name) ? 'an' : 'a'} ${it.name}!` });
        const def = this.C.creatures[this.f.species];
        const p = catchChance(this.C.rules, def.catchRate, this.f.hp, maxHp(this.C, this.f) / bars, this.f.status, it);
        const r = rollCatch(this.o.rng, p); ev.push({ t: 'capsule', ...r });
        if (r.caught) { ev.push({ t: 'msg', text: `Gotcha! ${def.commonName} was caught in the net!` }); this.caught = this.f; this.f.status = null; delete this.f.giant; return this.finish(ev, 'caught'); }
        ev.push({ t: 'msg', text: ['Oh no! It broke free!', 'Argh! Almost had it!', 'So close!', ''][r.wobbles] });
      } else {
        const target = a.target != null ? this.o.player[a.target] : this.p; const max = maxHp(this.C, target);
        if (it.kind === 'heal' || it.kind === 'revive') { const msg = useItemOn(this.C, it, target); if (!msg) { ev.push({ t: 'msg', text: 'It would have no effect.' }); return ev; } bag[a.itemId]--; ev.push({ t: 'msg', text: `Used a ${it.name}.` }); if (target === this.p) ev.push({ t: 'hp', side: 'player', hp: target.hp, max }, { t: 'anim', side: 'player', kind: 'heal' }, { t: 'status', side: 'player', status: target.status }); ev.push({ t: 'msg', text: msg }); }
        else if (it.kind === 'cure') { if (!target.status && !(target === this.p && (this.pv.mired || this.pv.stunned))) { ev.push({ t: 'msg', text: 'It would have no effect.' }); return ev; } bag[a.itemId]--; target.status = null; target.sleepTurns = 0; if (target === this.p) { this.pv.mired = 0; this.pv.stunned = false; ev.push({ t: 'status', side: 'player', status: null }); } ev.push({ t: 'msg', text: `${nameOf(this.C, target)} is back to normal.` }); }
      }
      this.foeTurn(ev); this.endTurn(ev); return ev;
    }
    // move
    const pm = this.p.moves[a.index];
    const plan = this.foePlan();
    if (this.foeSpecial(plan, ev)) { // the opponent healed or switched first; only the player's move is left
      const pMove0 = pm && pm.sp > 0 ? this.C.moves[pm.id] : null; if (pm) pm.sp = Math.max(0, pm.sp - (pMove0 ? 1 : 0));
      this.useMove('player', pMove0, ev); this.checkFaints(ev); if (!this.over) this.endTurn(ev); return ev;
    }
    const fmIdx = plan.kind === 'move' ? plan.i : -1;
    const pMove = pm && pm.sp > 0 ? this.C.moves[pm.id] : null;
    const fMove = fmIdx >= 0 ? this.C.moves[this.f.moves[fmIdx].id] : null;
    const pPri = pMove?.priority ?? 0, fPri = fMove?.priority ?? 0;
    const ps = this.stat('player', 'spd'), fs = this.stat('foe', 'spd');
    const playerFirst = pPri !== fPri ? pPri > fPri : ps !== fs ? ps > fs : this.o.rng() < 0.5;
    const order: Side[] = playerFirst ? ['player', 'foe'] : ['foe', 'player'];
    this.firstSide = order[0];
    for (const s of order) {
      if (this.over) break;
      const c = this.cr(s); if (c.hp <= 0) continue;
      if (s === 'player') { if (pm) pm.sp = Math.max(0, pm.sp - (pMove ? 1 : 0)); this.useMove('player', pMove, ev); }
      else this.foeUse(fmIdx, ev);
      if (this.checkFaints(ev)) break;
    }
    this.firstSide = null;
    if (!this.over) this.endTurn(ev);
    return ev;
  }
  /** Who acted first this turn (for first-strike traits). */
  protected firstSide: Side | null = null;
  protected traitName(c: Creature) { return this.C.traits[this.C.creatures[c.species].trait]?.name ?? ''; }
  /** Traits that act when a creature enters battle. */
  protected entry(s: Side, ev: BattleEvent[]) {
    const c = this.cr(s), h = this.trait(c); if (!h || h.kind !== 'onEntryStage' || c.hp <= 0) return;
    ev.push({ t: 'msg', text: `${this.label(s)}'s ${this.traitName(c)}!` });
    this.changeStage(h.target === 'self' ? s : this.other(s), h.stat, h.delta, ev);
  }
  protected chooseFoeMove(): number {
    const opts = this.f.moves.map((m, i) => ({ m: this.C.moves[m.id], i, sp: m.sp })).filter(x => x.sp > 0);
    if (!opts.length) return -1;
    const scored = opts.map(x => { const eff = typeDamage(effectiveness(this.C.types, x.m.type, this.C.creatures[this.p.species].types), this.C.rules.typeScale); const stab = this.C.creatures[this.f.species].types.includes(x.m.type) ? 1.5 : 1; const sc = x.m.category === 'Display' ? (this.turn <= 1 ? 30 : 16) : x.m.power * eff * stab; return { ...x, w: Math.max(5, sc) }; });
    const total = scored.reduce((s, x) => s + x.w * x.w, 0); let r = this.o.rng() * total;
    for (const x of scored) { r -= x.w * x.w; if (r < 0) return x.i; } return scored[0].i;
  }
  /** Rough worth of one of `c`'s moves against `t`: power, accuracy, own-type bonus and type match-up. */
  protected worth(c: Creature, t: Creature, m: MoveDef) { if (m.category === 'Display' || !m.power) return 0; const eff = typeDamage(effectiveness(this.C.types, m.type, this.C.creatures[t.species].types), this.C.rules.typeScale); return m.power * (m.accuracy ?? 100) / 100 * (this.C.creatures[c.species].types.includes(m.type) ? 1.5 : 1) * eff; }
  protected bestWorth(c: Creature, t: Creature) { return Math.max(0, ...c.moves.filter(m => m.sp > 0).map(m => this.worth(c, t, this.C.moves[m.id]))); }
  protected foeHealsLeft = -1; private foeSwitchedAt = -9; private foeSetUp = new Set<Creature>();
  /** A smart opponent's plan for this turn: heal, switch, or a move (see BattleOptions.ai). */
  protected foePlan(): { kind: 'move'; i: number } | { kind: 'heal' } | { kind: 'switch'; to: number } {
    const ai = this.o.wild && !this.o.giant ? 'random' : this.o.ai ?? 'random', rng = this.o.rng;
    if (ai === 'random') return { kind: 'move', i: this.chooseFoeMove() };
    const f = this.f, p = this.p, opts = f.moves.map((m, i) => ({ m: this.C.moves[m.id], i, sp: m.sp })).filter(x => x.sp > 0);
    if (!opts.length) return { kind: 'move', i: -1 };
    const best = opts.map(x => ({ ...x, w: this.worth(f, p, x.m) })).sort((a, b) => b.w - a.w)[0];
    if (ai === 'keen') return { kind: 'move', i: rng() < 0.85 && best.w > 0 ? best.i : this.chooseFoeMove() };
    if (this.foeHealsLeft < 0) this.foeHealsLeft = this.o.foeHeals ?? 0;
    const hpFrac = f.hp / maxHp(this.C, f), pFrac = p.hp / maxHp(this.C, p);
    // finish a weakened target rather than do anything fancy
    if (pFrac <= 0.3 && best.w > 0) return { kind: 'move', i: best.i };
    if (hpFrac <= 0.33 && this.foeHealsLeft > 0 && f.status !== 'asleep') return { kind: 'heal' };
    // leave a losing match-up: its own attacks are resisted while the player's hit hard, and a team-mate does better
    const mine = this.bestWorth(f, p), theirs = this.bestWorth(p, f);
    if (this.turn - this.foeSwitchedAt > 2 && hpFrac > 0.25 && !this.fv.mired && theirs > mine * 1.6) {
      let to = -1, bs = mine / Math.max(1, theirs) * 1.5;
      this.o.foe.forEach((c, i) => { if (i === this.fi || c.hp <= 0) return; const sc = this.bestWorth(c, p) / Math.max(1, this.bestWorth(p, c)); if (sc > bs) { bs = sc; to = i; } });
      if (to >= 0) return { kind: 'switch', to };
    }
    // open with a strengthening move once, while healthy
    if (hpFrac > 0.7 && pFrac > 0.5 && !this.foeSetUp.has(f)) { const up = opts.find(x => x.m.category === 'Display' && (x.m.effects ?? []).some(e => e.kind === 'statStage' && e.target === 'self' && Object.values(e.stats).some(d => (d ?? 0) > 0))); this.foeSetUp.add(f); if (up && rng() < 0.6) return { kind: 'move', i: up.i }; }
    return { kind: 'move', i: best.w > 0 && rng() < 0.9 ? best.i : this.chooseFoeMove() };
  }
  /** Carry out a heal or a switch. Returns true when the opponent's turn is used up. */
  protected foeSpecial(plan: ReturnType<Battle['foePlan']>, ev: BattleEvent[]): boolean {
    if (this.over || this.f.hp <= 0 || plan.kind === 'move') return false;
    if (plan.kind === 'heal') { this.foeHealsLeft--; const mx = maxHp(this.C, this.f); this.f.hp = Math.min(mx, this.f.hp + Math.floor(mx * 0.5)); ev.push({ t: 'msg', text: `${this.o.trainerName} used a Healing Salve!` }, { t: 'anim', side: 'foe', kind: 'heal' }, { t: 'hp', side: 'foe', hp: this.f.hp, max: mx }); return true; }
    ev.push({ t: 'msg', text: `${this.o.trainerName} called back ${nameOf(this.C, this.f)}!` }); this.fi = plan.to; this.fv = freshVol(); this.foeSwitchedAt = this.turn;
    ev.push({ t: 'send', side: 'foe', index: this.fi }, { t: 'msg', text: `${this.o.trainerName} sent out ${nameOf(this.C, this.f)}!` }); this.entry('foe', ev); return true;
  }
  protected foeTurn(ev: BattleEvent[]) { if (this.over || this.f.hp <= 0) return; const plan = this.foePlan(); if (this.foeSpecial(plan, ev)) return; this.foeUse(plan.kind === 'move' ? plan.i : -1, ev); this.checkFaints(ev); }
  /** 2.4 giants: turns the giant has acted, and the move it is gathering for (-1 = none). */
  private giantClock = 0; gathering = -1;
  /** The opponent uses the move at this index (-1 = out of Stamina). A giant spends every third turn gathering itself, which warns the
   *  player, and its next strike is a surge. */
  protected foeUse(i: number, ev: BattleEvent[]) {
    const f = this.f;
    if (this.o.giant && f.hp > 0) {
      if (this.gathering >= 0) { const g = this.gathering; this.gathering = -1; const pm = f.moves[g], m = pm && pm.sp > 0 ? this.C.moves[pm.id] : null; if (m) pm.sp--;
        const asleep = f.status === 'asleep' || this.fv.stunned; if (!asleep && m) ev.push({ t: 'msg', text: `The giant unleashes its full strength!` });
        this.powerMul = this.o.giantTune?.surge ?? GIANT_SURGE; try { this.useMove('foe', m, ev); } finally { this.powerMul = 1; } return; }
      this.giantClock++;
      if (this.giantClock % GIANT_EVERY === 0 && f.status !== 'asleep' && !this.fv.stunned) {
        const opts = f.moves.map((m, k) => ({ k, m: this.C.moves[m.id], sp: m.sp })).filter(x => x.sp > 0 && x.m.category !== 'Display').map(x => ({ ...x, w: this.worth(f, this.p, x.m) })).sort((a, b) => b.w - a.w);
        if (opts.length && opts[0].w > 0) { this.gathering = opts[0].k; ev.push({ t: 'anim', side: 'foe', kind: 'gather' }, { t: 'msg', text: `${this.label('foe')} rears up and gathers its strength! It is about to use ${opts[0].m.name}!` }); return; }
      }
    }
    if (i >= 0) f.moves[i].sp--; this.powerMul = this.o.giant ? this.o.giantTune?.power ?? GIANT_POWER : 1; try { this.useMove('foe', i >= 0 ? this.C.moves[f.moves[i].id] : null, ev); } finally { this.powerMul = 1; }
  }
  /** Double battles: `follow` marks the second target of a move that hits both foes (the user has already acted and been announced); `acted` tells whether the move got as far as being used; `powerMul` scales the damage of the hit. */
  protected follow = false; protected acted = false; protected powerMul = 1;
  protected useMove(s: Side, m: MoveDef | null, ev: BattleEvent[]) {
    const c = this.cr(s), v = this.vol(s), t = this.other(s), tc = this.cr(t), tv = this.vol(t), R = this.C.rules, rng = this.o.rng;
    if (this.follow && m) return this.strike(s, m, ev);
    this.acted = false;
    // can it act?
    if (v.stunned) { v.stunned = false; ev.push({ t: 'msg', text: `${this.label(s)} is stunned and can't move!` }); return; }
    if (c.status === 'asleep') {
      if ((c.sleepTurns ?? 0) > 0) { c.sleepTurns!--; ev.push({ t: 'msg', text: `${this.label(s)} is fast asleep.` }); return; }
      c.status = null; ev.push({ t: 'status', side: s, status: null }, { t: 'msg', text: `${this.label(s)} woke up!` });
    }
    if (c.status === 'chilled' && rng() < R.status.chilledSkipChance) { ev.push({ t: 'msg', text: `${this.label(s)} is too chilled to move!` }); return; }
    if (!m) { // out of stamina: a weak, tiring lunge
      ev.push({ t: 'msg', text: `${this.label(s)} has no Stamina left and lunges wildly!` });
      const dmg = Math.max(1, Math.floor(maxHp(this.C, c) / 10)); tc.hp = Math.max(0, tc.hp - dmg); ev.push({ t: 'anim', side: t, kind: 'hit' }, { t: 'hp', side: t, hp: tc.hp, max: maxHp(this.C, tc) });
      return;
    }
    ev.push({ t: 'msg', text: `${this.label(s)} used ${m.name}!` }, { t: 'anim', side: s, kind: 'attack', type: m.type, cat: m.category, move: m.id });
    this.acted = true; this.strike(s, m, ev);
  }
  /** The move lands (or misses) on the current target and its extra effects happen. */
  private strike(s: Side, m: MoveDef, ev: BattleEvent[]) {
    const c = this.cr(s), v = this.vol(s), t = this.other(s), tc = this.cr(t), tv = this.vol(t), R = this.C.rules, rng = this.o.rng;
    const effs = m.effects ?? [];
    const selfOnly = m.category === 'Display' && effs.every(e => (e.kind === 'statStage' && e.target === 'self') || e.kind === 'heal' || e.kind === 'rest' || e.kind === 'rooted');
    if (!selfOnly && !effs.some(e => e.kind === 'neverMiss')) {
      const st = Math.max(-6, Math.min(6, v.stages.acc - tv.stages.eva));
      const ah = this.trait(c), accMul = ah?.kind === 'accuracyMul' ? ah.mul : 1;
      if (rng() * 100 >= m.accuracy * accMul * R.accuracyStageMultipliers[st + 6]) { ev.push({ t: 'msg', text: this.follow ? `It missed ${this.label(t)}!` : `${this.label(s)}'s attack missed!` }); return; }
    }
    if (m.category !== 'Display') {
      const multi = effs.find(e => e.kind === 'multiHit') as { min: number; max: number } | undefined;
      const hits = multi ? (this.trait(c)?.kind === 'multiHitMax' ? multi.max : randInt(rng, multi.min, multi.max)) : 1; let landed = 0; let eff = 1;
      for (let h = 0; h < hits && tc.hp > 0 && c.hp > 0; h++) {
        const r = this.hit(s, m, ev); if (r < 0) break; eff = r; landed++;
      }
      if (eff !== 1 && landed) { const tx = effectivenessText(eff); if (tx) ev.push({ t: 'msg', text: tx }); }
      if (hits > 1 && landed) ev.push({ t: 'msg', text: `Hit ${landed} time${landed > 1 ? 's' : ''}!` });
      if (eff === 0) return;
      if (c.hp <= 0) return; // knocked out by its own contact with spikes or stings: the move's healing and other effects no longer happen
    }
    const sh = this.trait(c), chanceMul = sh?.kind === 'secondaryChanceMul' ? sh.mul : 1;
    for (const e of effs) {
      if (this.follow && ((e.kind === 'statStage' && e.target === 'self') || e.kind === 'heal' || e.kind === 'rest' || e.kind === 'rooted')) continue; // its own gains happen once, not once per target
      if ('chance' in e && e.chance != null && rng() >= Math.min(1, e.chance * chanceMul)) continue;
      if (e.kind === 'statStage') { const who = e.target === 'self' ? s : t; if (who === t && tc.hp <= 0) continue; for (const [k, d] of Object.entries(e.stats)) this.changeStage(who, k as StageKey, d!, ev); }
      else if (e.kind === 'status') { if (tc.hp > 0) this.inflict(t, e.status, ev, m.category === 'Display'); }
      else if (e.kind === 'heal') { const mx = maxHp(this.C, c); if (c.hp >= mx) ev.push({ t: 'msg', text: `${this.label(s)}'s Vitality is already full!` }); else { c.hp = Math.min(mx, c.hp + Math.floor(mx * e.fraction)); ev.push({ t: 'anim', side: s, kind: 'heal' }, { t: 'hp', side: s, hp: c.hp, max: mx }, { t: 'msg', text: `${this.label(s)} recovered Vitality.` }); } }
      else if (e.kind === 'rest') { const mx = maxHp(this.C, c); c.hp = mx; c.status = 'asleep'; c.sleepTurns = 2; ev.push({ t: 'hp', side: s, hp: mx, max: mx }, { t: 'status', side: s, status: 'asleep' }, { t: 'msg', text: `${this.label(s)} settled down to wait it out, and fell asleep fully restored.` }); }
      else if (e.kind === 'rooted') { if (v.rooted) ev.push({ t: 'msg', text: 'But it is already rooted.' }); else { v.rooted = true; ev.push({ t: 'msg', text: `${this.label(s)} spread its underground stems.` }); } }
    }
  }
  /** One damaging hit. Returns the type multiplier, or -1 if nothing happened. */
  protected hit(s: Side, m: MoveDef, ev: BattleEvent[]): number {
    const c = this.cr(s), t = this.other(s), tc = this.cr(t), R = this.C.rules, rng = this.o.rng;
    const tdef = this.C.creatures[tc.species], cdef = this.C.creatures[c.species];
    const typeMul = typeDamage(effectiveness(this.C.types, m.type, tdef.types), this.C.rules.typeScale);
    if (typeMul === 0) { ev.push({ t: 'msg', text: `It doesn't affect ${this.label(t)}...` }); return 0; }
    const phys = m.category === 'Physical';
    const atk = this.stat(s, phys ? 'atk' : 'ins'), dfn = this.stat(t, phys ? 'def' : 'res');
    const ah = this.trait(c), dh = this.trait(tc);
    let critP = (m.effects ?? []).some(e => e.kind === 'highCrit') ? R.damage.highCritChance : R.damage.critChance;
    if (ah?.kind === 'critMul') critP *= ah.mul;
    const ih = this.held(c), jh = this.held(tc); if (ih?.kind === 'critMul') critP *= ih.mul;
    const crit = dh?.kind !== 'critImmune' && rng() < critP;
    let other = 1;
    if (ih?.kind === 'categoryPowerMul' && ih.category === m.category) other *= ih.mul; if (jh?.kind === 'allDamageTakenMul') other *= jh.mul;
    if (dh?.kind === 'damageTakenMul' && dh.category === m.category) other *= dh.mul;
    if (dh?.kind === 'typeDamageTakenMul' && dh.type === m.type) other *= dh.mul;
    if (ah?.kind === 'typePowerMul' && ah.type === m.type) other *= ah.mul;
    if (ah?.kind === 'lowHpTypePowerMul' && ah.type === m.type && c.hp / maxHp(this.C, c) <= ah.threshold) other *= ah.mul;
    if (ah?.kind === 'categoryPowerMul' && ah.category === m.category) other *= ah.mul;
    if (ah?.kind === 'firstStrikeMul' && this.firstSide === s) other *= ah.mul;
    if (ah?.kind === 'statusPowerMul' && tc.status) other *= ah.mul;
    if (ah?.kind === 'finisherMul' && tc.hp / maxHp(this.C, tc) <= ah.threshold) other *= ah.mul;
    if (dh?.kind === 'superEffectiveTakenMul' && typeMul > 1) other *= dh.mul;
    if (this.climate) { const cl = R.climate[this.climate]; if (cl.boost.includes(m.type)) other *= R.climateBoost; if (cl.weaken.includes(m.type)) other *= R.climateWeaken; }
    const dmg = computeDamage(R.damage, { level: c.level, power: m.power, atk, def: dfn, stab: cdef.types.includes(m.type), typeMul, random: rollRandom(R.damage, rng()), crit, otherMul: other * this.powerMul });
    const tmax = maxHp(this.C, tc), wasFull = tc.hp >= tmax;
    let dealt = Math.min(tc.hp, dmg); tc.hp = Math.max(0, tc.hp - dmg);
    let endured = false;
    if (tc.hp <= 0 && wasFull && dh?.kind === 'survivor') { tc.hp = 1; dealt = tmax - 1; endured = true; }
    ev.push({ t: 'anim', side: t, kind: 'hit', type: m.type, cat: m.category, dmg: dealt, eff: typeMul, crit, move: m.id }, { t: 'hp', side: t, hp: tc.hp, max: tmax });
    if (crit) ev.push({ t: 'msg', text: 'A critical hit!' });
    if (endured) ev.push({ t: 'msg', text: `${this.label(t)} held on thanks to ${this.traitName(tc)}!` });
    if (ah?.kind === 'drainOnHit' && dealt > 0 && c.hp > 0) { const mx = maxHp(this.C, c); if (c.hp < mx) { c.hp = Math.min(mx, c.hp + Math.max(1, Math.floor(dealt * ah.fraction))); ev.push({ t: 'hp', side: s, hp: c.hp, max: mx }, { t: 'msg', text: `${this.label(s)} regained Vitality with ${this.traitName(c)}.` }); } }
    if (tc.hp > 0 && dh?.kind === 'hitStage' && rng() < dh.chance) { ev.push({ t: 'msg', text: `${this.label(t)}'s ${this.traitName(tc)}!` }); this.changeStage(t, dh.stat, dh.delta, ev); }
    if (m.contact && dh?.kind === 'contactStatus' && c.hp > 0 && rng() < dh.chance) { ev.push({ t: 'msg', text: `${this.label(t)}'s ${this.traitName(tc)}!` }); this.inflict(s, dh.status, ev); }
    if (m.contact && dh?.kind === 'contactRecoil' && c.hp > 0) { const d = Math.max(1, Math.floor(maxHp(this.C, c) * dh.fraction)); c.hp = Math.max(0, c.hp - d); ev.push({ t: 'hp', side: s, hp: c.hp, max: maxHp(this.C, c) }, { t: 'msg', text: `${this.label(s)} was scraped by ${this.C.traits[tdef.trait].name}!` }); }
    return typeMul;
  }
  protected changeStage(s: Side, k: StageKey, d: number, ev: BattleEvent[]) {
    const v = this.vol(s), old = v.stages[k]; v.stages[k] = Math.max(-6, Math.min(6, old + d));
    if (v.stages[k] === old) { ev.push({ t: 'msg', text: `${this.label(s)}'s ${STAT_NAMES[k]} won't go any ${d > 0 ? 'higher' : 'lower'}!` }); return; }
    ev.push({ t: 'anim', side: s, kind: d > 0 ? 'stat-up' : 'stat-down' }, { t: 'msg', text: `${this.label(s)}'s ${STAT_NAMES[k]} ${d > 0 ? (d > 1 ? 'rose sharply' : 'rose') : d < -1 ? 'fell sharply' : 'fell'}!` });
  }
  inflict(s: Side, st: StatusId, ev: BattleEvent[], announceFail = false) {
    const c = this.cr(s), v = this.vol(s), R = this.C.rules;
    const h = this.trait(c);
    if (h?.kind === 'statusImmune' && (h.status === st || (h.status === 'asleep' && st === 'drowsy'))) { ev.push({ t: 'msg', text: `${this.label(s)}'s ${this.traitName(c)} keeps it from being ${STATUS_NAMES[st]}!` }); return; }
    if (st === 'mired') { if (v.mired > 0) { if (announceFail) ev.push({ t: 'msg', text: `${this.label(s)} is already mired.` }); return; } v.mired = randInt(this.o.rng, R.status.miredMinTurns, R.status.miredMaxTurns); ev.push({ t: 'anim', side: s, kind: 'status' }, { t: 'msg', text: `${this.label(s)} is mired and can't escape!` }); return; }
    if (st === 'stunned') { v.stunned = true; ev.push({ t: 'msg', text: `${this.label(s)} is stunned!` }); return; }
    if (c.status) { if (announceFail) ev.push({ t: 'msg', text: 'But it failed!' }); return; }
    c.status = st as MajorStatus; if (st === 'asleep') c.sleepTurns = randInt(this.o.rng, R.status.sleepMinTurns, R.status.sleepMaxTurns);
    ev.push({ t: 'anim', side: s, kind: 'status' }, { t: 'status', side: s, status: st }, { t: 'msg', text: st === 'drowsy' ? `${this.label(s)} grew drowsy...` : `${this.label(s)} is ${STATUS_NAMES[st]}!` });
  }
  protected endTurn(ev: BattleEvent[]) {
    for (const s of ['player', 'foe'] as Side[]) { if (this.over) return; this.residual(s, ev); }
    this.climateTick(ev);
    this.checkFaints(ev);
    // 2.4: a hunted legend does not wait around
    const n = this.o.fleeAfter; if (n && this.o.wild && !this.over && this.f.hp > 0) { const left = n - this.turn;
      if (left <= 0) { this.fled = true; ev.push({ t: 'anim', side: 'foe', kind: 'bolt' }, { t: 'msg', text: `${this.label('foe')} slipped away into the wild!` }); this.finish(ev, 'run'); }
      else if (left === 1) ev.push({ t: 'msg', text: `${this.label('foe')} is about to bolt!` });
      else if (left === 3) ev.push({ t: 'msg', text: `${this.label('foe')} is growing restless.` }); }
  }
  /** True when a hunted organism left by itself (the result is then 'run'). */
  fled = false;
  protected climateTick(ev: BattleEvent[]) { if (!this.over && this.climate && --this.climateTurns <= 0) { ev.push({ t: 'msg', text: `The ${this.C.rules.climate[this.climate].name} passed.` }); this.climate = null; } }
  /** End-of-turn effects on one side's active creature: venom, spores, drowsiness, mire, slow healing. */
  protected residual(s: Side, ev: BattleEvent[]) {
    const R = this.C.rules;
    {
      const c = this.cr(s), v = this.vol(s); if (c.hp <= 0) return; const mx = maxHp(this.C, c);
      if (c.status === 'envenomed') { c.hp = Math.max(0, c.hp - Math.max(1, Math.floor(mx * R.status.envenomedFraction))); ev.push({ t: 'anim', side: s, kind: 'status' }, { t: 'hp', side: s, hp: c.hp, max: mx }, { t: 'msg', text: `${this.label(s)} is hurt by venom!` }); }
      if (c.status === 'spore-sick') { const d = Math.min(c.hp, Math.max(1, Math.floor(mx * R.status.sporeSickFraction))); c.hp = Math.max(0, c.hp - d); const o = this.cr(this.other(s)); if (o.hp > 0) { o.hp = Math.min(maxHp(this.C, o), o.hp + d); ev.push({ t: 'hp', side: this.other(s), hp: o.hp, max: maxHp(this.C, o) }); } ev.push({ t: 'hp', side: s, hp: c.hp, max: mx }, { t: 'msg', text: `Spores sap ${this.label(s)}'s Vitality!` }); }
      if (c.status === 'drowsy') { c.status = 'asleep'; c.sleepTurns = randInt(this.o.rng, R.status.sleepMinTurns, R.status.sleepMaxTurns); ev.push({ t: 'status', side: s, status: 'asleep' }, { t: 'msg', text: `${this.label(s)} fell asleep!` }); }
      if (v.mired > 0) { v.mired--; if (v.mired === 0) ev.push({ t: 'msg', text: `${this.label(s)} pulled free of the mire.` }); }
      const h = this.trait(c);
      const heal = (v.rooted ? R.status.rootedFraction : 0) + (h?.kind === 'endTurnHeal' ? h.fraction : 0) + (this.held(c)?.kind === 'endTurnHeal' ? this.held(c).fraction : 0);
      if (heal > 0 && c.hp > 0 && c.hp < mx) { c.hp = Math.min(mx, c.hp + Math.max(1, Math.floor(mx * heal))); ev.push({ t: 'hp', side: s, hp: c.hp, max: mx }, { t: 'msg', text: `${this.label(s)} restored a little Vitality.` }); }
    }
  }
  /** Handle fainting. Returns true if the turn should stop. */
  protected checkFaints(ev: BattleEvent[]): boolean {
    if (this.over) return true;
    // 0.7.5: both sides are settled together. Before, a win ended the battle first and left the player's creature standing at 0 Vitality (venom on both sides, recoil on the last hit).
    const fDown = this.f.hp <= 0, pDownNow = this.p.hp <= 0 && !this.pDown;
    if (!fDown && !pDownNow) return false;
    const down = (c: Creature) => { c.hp = 0; c.status = null; c.sleepTurns = 0; };
    if (fDown) { down(this.f); ev.push({ t: 'anim', side: 'foe', kind: 'faint' }, { t: 'msg', text: `${this.label('foe')} fainted!` }); }
    if (pDownNow) { down(this.p); this.pDown = true; this.participants.delete(this.pi); ev.push({ t: 'anim', side: 'player', kind: 'faint' }, { t: 'msg', text: `${nameOf(this.C, this.p)} fainted!` }); }
    if (fDown) this.awardXp(ev);
    if (!this.o.player.some(c => c.hp > 0)) { ev.push({ t: 'msg', text: 'You have no creatures left who can battle!' }); this.finish(ev, 'lose'); return true; }
    if (fDown) {
      const next = this.o.foe.findIndex(c => c.hp > 0);
      if (next < 0) { if (!this.o.wild) ev.push({ t: 'msg', text: `You defeated ${this.o.trainerName}!` }); this.finish(ev, 'win'); return true; }
      this.fi = next; this.fv = freshVol(); this.participants = new Set(this.pDown ? [] : [this.pi]); ev.push({ t: 'msg', text: `${this.o.trainerName} sent out ${nameOf(this.C, this.f)}!` }, { t: 'send', side: 'foe', index: next });
      if (this.pDown) this.foeEntryOwed = true; else this.entry('foe', ev); // its entry trait waits for the player's next creature
    }
    if (pDownNow) ev.push({ t: 'needSwitch' });
    return true;
  }
  protected foeEntryOwed = false;
  /** After a faint, the player picks the next creature. */
  /** The active creature's faint has been announced and the player has not sent the next one yet. */
  protected pDown = false;
  sendNext(index: number): BattleEvent[] { if (this.over || !this.o.player[index] || this.o.player[index].hp <= 0) return []; this.pDown = false; this.pi = index; this.pv = freshVol(); this.participants.add(index); const ev: BattleEvent[] = [{ t: 'send', side: 'player', index }, { t: 'msg', text: `Go, ${nameOf(this.C, this.p)}!` }]; if (this.foeEntryOwed) { this.foeEntryOwed = false; this.entry('foe', ev); } this.entry('player', ev); return ev; }
  protected awardXp(ev: BattleEvent[]) {
    const foe = this.f, def = this.C.creatures[foe.species];
    const parts = [...this.participants].filter(i => this.o.player[i]?.hp > 0); if (!parts.length) return;
    const X = this.C.rules.xp;
    // Everyone who fought gets the full amount; healthy team mates who stayed out get a share, so a whole team grows together.
    const total = Math.max(1, Math.floor(def.xpYield * foe.level / X.divisor * (this.o.wild ? 1 : X.trainerMul) * (1 + foe.level * (X.perLevel ?? 0))));
    const bench = Math.floor(total * (X.benchShare ?? 0));
    const give = (i: number, amount: number, quiet: boolean) => {
      const c = this.o.player[i]; if (!quiet) ev.push({ t: 'msg', text: `${nameOf(this.C, c)} gained ${amount} XP!` });
      if (i === this.pi) ev.push({ t: 'xp', amount });
      for (const lv of gainXp(this.C, c, amount)) {
        ev.push({ t: 'level', level: lv.level }, { t: 'msg', text: `${nameOf(this.C, c)} grew to level ${lv.level}!` });
        if (i === this.pi) ev.push({ t: 'hp', side: 'player', hp: c.hp, max: maxHp(this.C, c) });
        if (lv.grewTo) ev.push({ t: 'msg', text: `What? ${nameOf(this.C, c)} is evolving!` }, { t: 'growth', stage: lv.grewTo }, { t: 'msg', text: `${nameOf(this.C, c)} evolved into its ${lv.grewTo} form! All its stats rose.` });
        for (const m of lv.learned) ev.push({ t: 'learn', move: m }, { t: 'msg', text: `${nameOf(this.C, c)} learned ${this.C.moves[m].name}!` });
        for (const m of lv.pending) { this.pendingLearn.push({ creature: c, move: m }); ev.push({ t: 'learnPrompt', move: m }); }
      }
    };
    for (const i of parts) give(i, total, false);
    const rest = this.o.player.map((_c, i) => i).filter(i => !parts.includes(i) && this.o.player[i].hp > 0);
    if (bench > 0 && rest.length) { ev.push({ t: 'msg', text: `The rest of your team gained ${bench} XP by watching.` }); for (const i of rest) give(i, bench, true); }
  }
  protected finish(ev: BattleEvent[], r: 'win' | 'lose' | 'run' | 'caught') { this.over = true; this.result = r; ev.push({ t: 'end', result: r }); return ev; }
  stageOfActive() { return stageIndex(this.C.creatures[this.p.species], this.p.level); }
}
/** Replace move `slot` (or skip with null) for a pending learn. */
export function resolveLearn(C: Content, c: Creature, move: string, slot: number | null) { if (slot == null) return false; c.moves[slot] = { id: move, sp: C.moves[move].stamina }; return true; }
