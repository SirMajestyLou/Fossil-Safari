// Live game state plus options. Saves are snapshots of `G.save`.
import { C } from './core/content';
import { SAVE_VERSION, type SaveData, type StorageAdapter, writeSlot, readSlot, SLOT_COUNT } from './core/save';
import { createCreature, healFull } from './core/creature';
import { makeRng } from './core/rng';
import type { Creature } from './core/types';
import { getStorage } from './platform/storage';
import { streakLevels, streakRareOdds } from './core/streak';
import { ALL_MAPS, TRIAL_COUNT } from './world/story';

export interface Options { textSpeed: 'slow' | 'normal' | 'fast'; music: number; sfx: number; leftHanded: boolean; portrait: boolean; reducedFlashing: boolean; colorBlindIcons: boolean; showTouch: 'auto' | 'on' | 'off'; textScale: number; /** how sharp opponents are: see BattleScene */ difficulty: 'story' | 'normal' | 'hard' }
const OPT_KEY = 'fossil-safari/options';
export const defaultOptions = (): Options => ({ textSpeed: 'normal', music: 0.6, sfx: 0.8, leftHanded: false, portrait: false, reducedFlashing: false, colorBlindIcons: false, showTouch: 'auto', textScale: 1, difficulty: 'normal' });
function loadOptions(): Options { try { return { ...defaultOptions(), ...JSON.parse(localStorage.getItem(OPT_KEY) || '{}') }; } catch { return defaultOptions(); } }

export const G = {
  save: null as SaveData | null, slot: 0, rng: makeRng(), options: loadOptions(), sessionStart: Date.now(),
  storage: null as StorageAdapter | null,
  get s() { if (!this.save) throw new Error('No game loaded'); return this.save; },
};
export function saveOptions() { localStorage.setItem(OPT_KEY, JSON.stringify(G.options)); window.dispatchEvent(new Event('fs-options')); }
export async function storage() { if (!G.storage) G.storage = await getStorage(); return G.storage; }

export function newGame(name: string, look: number, slot: number): SaveData {
  G.slot = slot; G.sessionStart = Date.now();
  G.save = { version: SAVE_VERSION, savedAt: '', playSeconds: 0, player: { name, look }, map: 'field-station', x: 5, y: 7, dir: 'up', party: [], archive: [], bag: {}, money: 1000,
    flags: {}, journal: { seen: [], caught: [] }, lastCamp: { map: 'field-station', x: 5, y: 6 }, seals: [] };
  return G.save;
}
export async function saveGame() {
  const s = G.s; s.playSeconds += Math.floor((Date.now() - G.sessionStart) / 1000); G.sessionStart = Date.now();
  await writeSlot(await storage(), G.slot, s);
}
export async function loadSlot(slot: number) { const s = await readSlot(await storage(), slot); if (!s) return false; G.save = repair(s); G.slot = slot; G.sessionStart = Date.now(); return true; }
/** Make a loaded save safe for today's content: creatures and items that no longer exist are dropped (the roster changed in 0.3),
 *  a player left with no creatures gets their partner back, and a position on a map that no longer exists moves home. */
export function repair(s: SaveData): SaveData {
  const known = (c: Creature) => !!C.creatures[c.species];
  const best = Math.max(5, ...[...s.party, ...s.archive].map(c => c.level));
  for (const c of [...s.party, ...s.archive]) if (known(c)) c.moves = c.moves.filter(m => C.moves[m.id]);
  s.party = s.party.filter(known); s.archive = s.archive.filter(known);
  for (const c of [...s.party, ...s.archive]) if (!c.moves.length) Object.assign(c, { moves: createCreature(C, c.species, c.level, G.rng, c.metMap).moves });
  s.journal.seen = s.journal.seen.filter(id => C.creatures[id]); s.journal.caught = s.journal.caught.filter(id => C.creatures[id]);
  for (const k of Object.keys(s.bag)) if (!C.items[k]) delete s.bag[k];
  for (const c of [...s.party, ...s.archive]) if (c.held && C.items[c.held]?.kind !== 'held') delete c.held;
  if (s.starter && !C.creatures[s.starter]) s.starter = undefined; if (s.rivalStarter && !C.creatures[s.rivalStarter]) s.rivalStarter = undefined;
  if (!s.party.length && s.archive.length) s.party.push(s.archive.shift()!);
  if (!s.party.length && s.flags.gotStarter) { const id = s.starter ?? C.creatureList.find(c => c.starter)?.id ?? C.creatureList[0].id; s.starter = id; s.party.push(createCreature(C, id, best, G.rng, 'field-station')); if (!s.journal.seen.includes(id)) s.journal.seen.push(id); if (!s.journal.caught.includes(id)) s.journal.caught.push(id); }
  s.seals = [...new Set((s.seals ?? []).filter(n => n >= 1 && n <= TRIAL_COUNT))]; for (const n of s.seals) s.flags['seal:' + n] = true;
  const ok = (m: string) => ALL_MAPS.includes(m);
  if (!ok(s.lastCamp?.map)) s.lastCamp = s.flags.gotStarter ? { map: 'ranger-camp', x: 5, y: 7 } : { map: 'field-station', x: 5, y: 6 };
  if (!ok(s.map)) Object.assign(s, s.flags.gotStarter ? { map: 'marrow-creek', x: 14, y: 12, dir: 'down' } : { map: 'field-station', x: 5, y: 7, dir: 'up' });
  return s;
}
/** Award a Strata Seal. Returns false if it was already held. */
export function awardSeal(n: number) { const s = G.s; s.seals ??= []; s.flags['seal:' + n] = true; if (s.seals.includes(n)) return false; s.seals.push(n); return true; }
/** Write a save that came from a code or a file into a slot. */
export async function importToSlot(slot: number, s: SaveData) { await writeSlot(await storage(), slot, repair(s)); }
export async function listSlots() { const st = await storage(); const out: (SaveData | null)[] = []; for (let i = 0; i < SLOT_COUNT; i++) { try { out.push(await readSlot(st, i)); } catch { out.push(null); } } return out; }

export function addCreature(c: Creature): 'party' | 'archive' { healFull(C, c); /* 1.6: a newly caught organism joins fully healed */ markCaught(c.species); if (G.s.party.length < 6) { G.s.party.push(c); return 'party'; } G.s.archive.push(c); return 'archive'; }
export function markSeen(sp: string) { if (!G.s.journal.seen.includes(sp)) G.s.journal.seen.push(sp); }
export function markCaught(sp: string) { markSeen(sp); if (!G.s.journal.caught.includes(sp)) G.s.journal.caught.push(sp); }
export function giveItem(id: string, n = 1) { G.s.bag[id] = (G.s.bag[id] ?? 0) + n; }
export function healParty() { for (const c of G.s.party) healFull(C, c); }
export function spawn(species: string, level: number, map = G.save?.map ?? 'unknown') { return createCreature(C, species, level, G.rng, map); }
/** Odds that a wild organism is a rare colour variant. */
export const RARE_ODDS = 1 / 200;
/** A wild organism: now and then a rare colour variant. */
export function spawnWild(species: string, level: number, odds = RARE_ODDS) { const st = G.s.streak, chained = !!st && st.species === species; const c = spawn(species, Math.min(60, level + (chained ? streakLevels(st!.n) : 0))); if (G.rng() < ((globalThis as { __fossilRare?: number }).__fossilRare ?? Math.max(odds, chained ? streakRareOdds(odds, st!.n) : odds))) c.rare = true; return c; }
export const textDelay = () => ({ slow: 45, normal: 22, fast: 6 })[G.options.textSpeed];
