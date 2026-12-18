// Live game state plus options. Saves are snapshots of `G.save`.
import { C } from './core/content';
import { SAVE_VERSION, type SaveData, type StorageAdapter, writeSlot, readSlot, SLOT_COUNT } from './core/save';
import { createCreature, healFull } from './core/creature';
import { makeRng } from './core/rng';
import type { Creature } from './core/types';
import { getStorage } from './platform/storage';

export interface Options { textSpeed: 'slow' | 'normal' | 'fast'; music: number; sfx: number; leftHanded: boolean; portrait: boolean; reducedFlashing: boolean; colorBlindIcons: boolean; showTouch: 'auto' | 'on' | 'off'; textScale: number }
const OPT_KEY = 'fossil-safari/options';
export const defaultOptions = (): Options => ({ textSpeed: 'normal', music: 0.6, sfx: 0.8, leftHanded: false, portrait: false, reducedFlashing: false, colorBlindIcons: false, showTouch: 'auto', textScale: 1 });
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
    flags: {}, journal: { seen: [], caught: [] }, lastCamp: { map: 'field-station', x: 5, y: 6 } };
  return G.save;
}
export async function saveGame() {
  const s = G.s; s.playSeconds += Math.floor((Date.now() - G.sessionStart) / 1000); G.sessionStart = Date.now();
  await writeSlot(await storage(), G.slot, s);
}
export async function loadSlot(slot: number) { const s = await readSlot(await storage(), slot); if (!s) return false; G.save = s; G.slot = slot; G.sessionStart = Date.now(); return true; }
export async function listSlots() { const st = await storage(); const out: (SaveData | null)[] = []; for (let i = 0; i < SLOT_COUNT; i++) { try { out.push(await readSlot(st, i)); } catch { out.push(null); } } return out; }

export function addCreature(c: Creature): 'party' | 'archive' { markCaught(c.species); if (G.s.party.length < 6) { G.s.party.push(c); return 'party'; } G.s.archive.push(c); return 'archive'; }
export function markSeen(sp: string) { if (!G.s.journal.seen.includes(sp)) G.s.journal.seen.push(sp); }
export function markCaught(sp: string) { markSeen(sp); if (!G.s.journal.caught.includes(sp)) G.s.journal.caught.push(sp); }
export function giveItem(id: string, n = 1) { G.s.bag[id] = (G.s.bag[id] ?? 0) + n; }
export function healParty() { for (const c of G.s.party) healFull(C, c); }
export function spawn(species: string, level: number, map = G.save?.map ?? 'unknown') { return createCreature(C, species, level, G.rng, map); }
export const textDelay = () => ({ slow: 45, normal: 22, fast: 6 })[G.options.textSpeed];
