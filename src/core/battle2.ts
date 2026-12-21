// Double battles (2.1): two organisms a side. Built on the single-battle engine: for every move the engine is aimed at one
// attacker and one target, so every rule (types, traits, held items, statuses, climate) is exactly the one singles use.
// Trainer battles only: no nets and no running.
import type { Content } from './content';
import type { Creature, MoveDef } from './types';
import { Battle, freshVol, type BattleEvent, type BattleOptions, type Side, type Volatile } from './battle';
import { maxHp, nameOf } from './creature';
import { useItemOn } from './items';

export type DoubleAction = { kind: 'move'; index: number; target: number } | { kind: 'switch'; index: number } | { kind: 'item'; itemId: string; target: number } | { kind: 'wait' };
/** Each hit of a move that strikes both foes does this share of its normal damage. */
export const SPREAD_POWER = 0.75;
export const isSpread = (m: MoveDef | null | undefined) => !!m && m.category !== 'Display' && (m.effects ?? []).some(e => e.kind === 'spread');
interface Actor { side: Side; slot: number; move: MoveDef | null; target: number; pri: number; spd: number; tie: number; spIndex: number }

export class DoubleBattle extends Battle {
  /** Party index standing in each of the two places of a side, or -1 when the place is empty. */
  pA: number[] = [-1, -1]; fA: number[] = [-1, -1];
  private vols = new Map<Creature, Volatile>();
  private downed = new Set<Creature>();
  /** Player organisms that have shared the field with each foe, for XP. */
  private met = new Map<Creature, Set<number>>();
  constructor(C: Content, o: BattleOptions) {
    super(C, { ...o, wild: false });
    const live = (list: Creature[]) => list.map((c, i) => (c.hp > 0 ? i : -1)).filter(i => i >= 0);
    const p = live(o.player), f = live(o.foe); this.pA = [p[0] ?? -1, p[1] ?? -1]; this.fA = [f[0] ?? -1, f[1] ?? -1];
    this.noteMet();
  }
  at(side: Side, slot: number): Creature | null { const i = (side === 'player' ? this.pA : this.fA)[slot]; return i >= 0 ? (side === 'player' ? this.o.player : this.o.foe)[i] : null; }
  alive(side: Side, slot: number) { const c = this.at(side, slot); return !!c && c.hp > 0; }
  private volOf(c: Creature) { let v = this.vols.get(c); if (!v) { v = freshVol(); this.vols.set(c, v); } return v; }
  private noteMet() { for (const fs of [0, 1]) { const f = this.at('foe', fs); if (!f || f.hp <= 0) continue; let set = this.met.get(f); if (!set) { set = new Set(); this.met.set(f, set); } for (const ps of [0, 1]) if (this.alive('player', ps)) set.add(this.pA[ps]); } }
  /** Point the single-battle rules at one player place and one foe place. Empty places fall back to the other place of that side. */
  private aim(pSlot: number, fSlot: number) {
    const ps = this.pA[pSlot] >= 0 ? pSlot : 1 - pSlot, fs = this.fA[fSlot] >= 0 ? fSlot : 1 - fSlot;
    this.pi = Math.max(0, this.pA[ps]); this.fi = Math.max(0, this.fA[fs]); this.pv = this.volOf(this.p); this.fv = this.volOf(this.f); this.aimP = ps; this.aimF = fs;
  }
  private aimP = 0; private aimF = 0;
  /** Run `fn` and mark every event it adds with the places it is about. */
  private tagged(ev: BattleEvent[], fn: () => void, attacker?: Side) {
    const from = ev.length; fn();
    for (let i = from; i < ev.length; i++) { const e = ev[i] as { side?: Side; slot?: number; at?: number; t: string; kind?: string };
      if (e.side && e.slot === undefined) e.slot = e.side === 'player' ? this.aimP : this.aimF;
      if (e.t === 'xp' && e.slot === undefined) e.slot = this.aimP;
      if (e.t === 'anim' && e.kind === 'attack' && attacker) e.at = attacker === 'player' ? this.aimF : this.aimP; }
  }
  override firstMessages(): BattleEvent[] {
    const ev: BattleEvent[] = [{ t: 'msg', text: `${this.o.trainerName} wants a double battle!` }];
    const names = (side: Side) => [0, 1].map(s => this.at(side, s)).filter(Boolean).map(c => nameOf(this.C, c!)).join(' and ');
    ev.push({ t: 'msg', text: `${this.o.trainerName} sent out ${names('foe')}!` });
    for (const s of [0, 1]) if (this.fA[s] >= 0) ev.push({ t: 'send', side: 'foe', index: this.fA[s], slot: s });
    for (const s of [0, 1]) if (this.pA[s] >= 0) ev.push({ t: 'send', side: 'player', index: this.pA[s], slot: s });
    ev.push({ t: 'msg', text: `Go, ${names('player')}!` });
    for (const s of [0, 1]) if (this.alive('foe', s)) { this.aim(s, s); this.tagged(ev, () => this.entry('foe', ev)); }
    for (const s of [0, 1]) if (this.alive('player', s)) { this.aim(s, s); this.tagged(ev, () => this.entry('player', ev)); }
    return ev;
  }
  /** Can the organism in this player place be called back? */
  canSwitchSlot(slot: number) { const c = this.at('player', slot); return !!c && this.volOf(c).mired === 0; }
  /** Party members who are not on the field and can still fight. */
  bench(side: Side = 'player') { const list = side === 'player' ? this.o.player : this.o.foe, act = side === 'player' ? this.pA : this.fA; return list.map((c, i) => i).filter(i => list[i].hp > 0 && !act.includes(i)); }
  private opponent(side: Side, want: number) { const o: Side = side === 'player' ? 'foe' : 'player'; return this.alive(o, want) ? want : this.alive(o, 1 - want) ? 1 - want : -1; }
  private foeChoice(slot: number): { index: number; target: number } {
    const f = this.at('foe', slot)!, ai = this.o.ai ?? 'random', targets = [0, 1].filter(s => this.alive('player', s));
    if (!targets.length) return { index: -1, target: 0 };
    let target = targets[Math.floor(this.o.rng() * targets.length)];
    if (ai !== 'random' && targets.length > 1) { // go for the organism it can hurt most; a smart one finishes the weaker of two equal targets
      const score = (s: number) => { const p = this.at('player', s)!; return this.bestWorth(f, p) * (ai === 'smart' ? 1.3 - 0.3 * p.hp / maxHp(this.C, p) : 1); };
      if (this.o.rng() < 0.85) target = score(0) >= score(1) ? 0 : 1;
    }
    this.aim(target, slot);
    const opts = f.moves.map((m, i) => ({ m: this.C.moves[m.id], i, sp: m.sp })).filter(x => x.sp > 0); if (!opts.length) return { index: -1, target };
    if (ai === 'random') return { index: this.chooseFoeMove(), target };
    // a move that hits both organisms is worth what it does to the two of them together
    const value = (m: MoveDef) => isSpread(m) && targets.length > 1 ? SPREAD_POWER * targets.reduce((n, s) => n + this.worth(f, this.at('player', s)!, m), 0) : this.worth(f, this.p, m);
    const best = opts.map(x => ({ ...x, w: value(x.m) })).sort((a, b) => b.w - a.w)[0];
    return { index: best.w > 0 && this.o.rng() < 0.85 ? best.i : this.chooseFoeMove(), target };
  }
  /** One full turn. `acts[slot]` is the choice for the organism in that player place (ignored for an empty or fainted place). */
  actDouble(acts: (DoubleAction | null)[]): BattleEvent[] {
    if (this.over) return [];
    const ev: BattleEvent[] = []; this.turn++; const bag = this.o.bag ?? {};
    // switches and items come first, in place order
    for (const slot of [0, 1]) { const a = acts[slot], c = this.at('player', slot); if (!a || !c || c.hp <= 0) continue;
      if (a.kind === 'switch') { const to = this.o.player[a.index];
        if (!to || to.hp <= 0 || this.pA.includes(a.index) || !this.canSwitchSlot(slot)) { ev.push({ t: 'msg', text: `${nameOf(this.C, c)} stays in.` }); continue; }
        ev.push({ t: 'msg', text: `Come back, ${nameOf(this.C, c)}!` }); this.vols.delete(c); this.pA[slot] = a.index; this.vols.delete(to); this.downed.delete(to);
        ev.push({ t: 'send', side: 'player', index: a.index, slot }, { t: 'msg', text: `Go, ${nameOf(this.C, to)}!` }); this.aim(slot, slot); this.tagged(ev, () => this.entry('player', ev)); this.noteMet(); }
      else if (a.kind === 'item') { const it = this.C.items[a.itemId], target = this.o.player[a.target];
        if (!it || !bag[a.itemId] || !target || it.kind === 'capsule') { ev.push({ t: 'msg', text: it?.kind === 'capsule' ? `Trainers' organisms can't be caught.` : 'You have none left.' }); continue; }
        const ts = this.pA.indexOf(a.target), mx = maxHp(this.C, target);
        if (it.kind === 'heal' || it.kind === 'revive') { const msg = useItemOn(this.C, it, target); if (!msg) { ev.push({ t: 'msg', text: 'It would have no effect.' }); continue; } bag[a.itemId]--; ev.push({ t: 'msg', text: `Used a ${it.name}.` }); if (ts >= 0) ev.push({ t: 'hp', side: 'player', hp: target.hp, max: mx, slot: ts }, { t: 'anim', side: 'player', kind: 'heal', slot: ts }, { t: 'status', side: 'player', status: target.status, slot: ts }); ev.push({ t: 'msg', text: msg }); }
        else if (it.kind === 'cure') { const v = this.vols.get(target); if (!target.status && !(v && (v.mired || v.stunned))) { ev.push({ t: 'msg', text: 'It would have no effect.' }); continue; } bag[a.itemId]--; target.status = null; target.sleepTurns = 0; if (v) { v.mired = 0; v.stunned = false; } if (ts >= 0) ev.push({ t: 'status', side: 'player', status: null, slot: ts }); ev.push({ t: 'msg', text: `${nameOf(this.C, target)} is back to normal.` }); } }
    }
    // everyone else attacks, fastest first
    const actors: Actor[] = [];
    for (const slot of [0, 1]) { const a = acts[slot], c = this.at('player', slot); if (!a || a.kind !== 'move' || !c || c.hp <= 0) continue;
      const pm = c.moves[a.index], move = pm && pm.sp > 0 ? this.C.moves[pm.id] : null; this.aim(slot, a.target);
      actors.push({ side: 'player', slot, move, target: a.target, pri: move?.priority ?? 0, spd: this.stat('player', 'spd'), tie: this.o.rng(), spIndex: pm ? a.index : -1 }); }
    for (const slot of [0, 1]) { if (!this.alive('foe', slot)) continue; const ch = this.foeChoice(slot), f = this.at('foe', slot)!, move = ch.index >= 0 ? this.C.moves[f.moves[ch.index].id] : null; this.aim(ch.target, slot);
      actors.push({ side: 'foe', slot, move, target: ch.target, pri: move?.priority ?? 0, spd: this.stat('foe', 'spd'), tie: this.o.rng(), spIndex: ch.index }); }
    actors.sort((a, b) => b.pri - a.pri || b.spd - a.spd || a.tie - b.tie);
    actors.forEach((a, n) => {
      if (this.over || !this.alive(a.side, a.slot)) return;
      const c = this.at(a.side, a.slot)!, tgt = this.opponent(a.side, a.target); if (tgt < 0) return;
      if (a.spIndex >= 0 && c.moves[a.spIndex] && a.move) c.moves[a.spIndex].sp = Math.max(0, c.moves[a.spIndex].sp - 1);
      const opp: Side = a.side === 'player' ? 'foe' : 'player', both = isSpread(a.move) && this.alive(opp, 0) && this.alive(opp, 1);
      const point = (to: number) => { if (a.side === 'player') this.aim(a.slot, to); else this.aim(to, a.slot); };
      point(tgt); this.firstSide = n === 0 ? a.side : null; this.powerMul = both ? SPREAD_POWER : 1;
      this.tagged(ev, () => this.useMove(a.side, a.move, ev), a.side);
      if (both && this.acted && c.hp > 0 && this.alive(opp, 1 - tgt)) { // the same move carries on into the other foe
        point(1 - tgt); this.follow = true; try { this.tagged(ev, () => this.useMove(a.side, a.move, ev), a.side); } finally { this.follow = false; } }
      this.powerMul = 1; this.acted = false;
      this.firstSide = null; this.faints(ev);
    });
    if (!this.over) { // end of turn: each organism on the field in turn
      for (const side of ['player', 'foe'] as Side[]) for (const slot of [0, 1]) { if (this.over || !this.alive(side, slot)) continue; const opp = this.opponent(side, slot);
        if (side === 'player') this.aim(slot, opp < 0 ? slot : opp); else this.aim(opp < 0 ? slot : opp, slot);
        if (opp < 0) continue; this.tagged(ev, () => this.residual(side, ev)); }
      this.climateTick(ev); this.faints(ev);
    }
    if (!this.over) this.refill(ev);
    return ev;
  }
  /** Announce every organism that has just dropped, hand out XP, and end the battle when a side has nobody left. */
  private faints(ev: BattleEvent[]) {
    if (this.over) return;
    for (const side of ['foe', 'player'] as Side[]) for (const slot of [0, 1]) { const c = this.at(side, slot); if (!c || c.hp > 0 || this.downed.has(c)) continue;
      c.hp = 0; c.status = null; c.sleepTurns = 0; this.downed.add(c); this.vols.delete(c);
      ev.push({ t: 'anim', side, kind: 'faint', slot }, { t: 'msg', text: `${side === 'player' ? nameOf(this.C, c) : 'The foe ' + nameOf(this.C, c)} fainted!` });
      if (side === 'foe') { const who = [...(this.met.get(c) ?? [])].filter(i => this.o.player[i].hp > 0); if (who.length) { this.participants = new Set(who); const ps = this.pA.indexOf(who[0]); this.fi = this.fA[slot]; this.pi = ps >= 0 ? who[0] : Math.max(0, this.pA.find(i => i >= 0 && this.o.player[i].hp > 0) ?? who[0]); this.aimP = Math.max(0, this.pA.indexOf(this.pi)); this.aimF = slot; this.tagged(ev, () => this.awardXp(ev)); } }
    }
    if (!this.o.player.some(c => c.hp > 0)) { ev.push({ t: 'msg', text: 'You have no creatures left who can battle!' }); this.finish(ev, 'lose'); return; }
    if (!this.o.foe.some(c => c.hp > 0)) { ev.push({ t: 'msg', text: `You defeated ${this.o.trainerName}!` }); this.finish(ev, 'win'); }
  }
  /** Fill empty places: the opponent at once, the player by choice (a `needSwitch` event names the place). */
  private refill(ev: BattleEvent[]) {
    for (const slot of [0, 1]) { if (this.alive('foe', slot)) continue; const next = this.bench('foe')[0];
      if (next === undefined) { this.fA[slot] = -1; continue; }
      this.fA[slot] = next; this.downed.delete(this.o.foe[next]); ev.push({ t: 'msg', text: `${this.o.trainerName} sent out ${nameOf(this.C, this.o.foe[next])}!` }, { t: 'send', side: 'foe', index: next, slot }); this.aim(slot, slot); this.tagged(ev, () => this.entry('foe', ev)); }
    for (const slot of [0, 1]) { if (this.alive('player', slot)) continue; if (this.bench('player').length > this.pendingSlots(ev)) ev.push({ t: 'needSwitch', slot }); else this.pA[slot] = -1; }
    this.noteMet();
  }
  private pendingSlots(ev: BattleEvent[]) { return ev.filter(e => e.t === 'needSwitch').length; }
  /** Places the player still has to fill after faints. */
  emptySlots() { return [0, 1].filter(s => !this.alive('player', s) && this.bench('player').length > 0); }
  /** The player sends a benched organism into an empty place. */
  sendTo(slot: number, index: number): BattleEvent[] {
    const c = this.o.player[index]; if (this.over || !c || c.hp <= 0 || this.pA.includes(index) || this.alive('player', slot)) return [];
    this.pA[slot] = index; this.vols.delete(c); this.downed.delete(c); const ev: BattleEvent[] = [{ t: 'send', side: 'player', index, slot }, { t: 'msg', text: `Go, ${nameOf(this.C, c)}!` }];
    this.aim(slot, slot); this.tagged(ev, () => this.entry('player', ev)); this.noteMet(); return ev;
  }
}
