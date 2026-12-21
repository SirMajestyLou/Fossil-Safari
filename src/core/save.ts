// Versioned save format with a migration chain. Storage is pluggable (IndexedDB on web, native prefs on mobile).
import type { Creature } from './types';

export const SAVE_VERSION = 3;
export const SLOT_COUNT = 3;
export interface SaveData {
  version: number; savedAt: string; playSeconds: number;
  player: { name: string; look: number };
  map: string; x: number; y: number; dir: 'up' | 'down' | 'left' | 'right';
  party: Creature[]; archive: Creature[]; bag: Record<string, number>; money: number;
  flags: Record<string, boolean>; journal: { seen: string[]; caught: string[] };
  lastCamp: { map: string; x: number; y: number }; /** steps of Smoke Bundle left (1.6) */ repel?: number;
  starter?: string; rivalStarter?: string;
  /** A Safari Hunt in progress (2.0): steps and Reserve Nets left, and how many organisms were netted. */
  safari?: { steps: number; nets: number; caught: number };
  /** Catch streak (2.3): the organism being chained and how many have been netted in a row. */
  streak?: { species: string; n: number };
  /** Legendary hunts under way (2.4): how far each trail of clues has been followed, and how many times the legend got away. */
  hunts?: Record<string, { stage: 0 | 1 | 2; tries: number }>;
  /** The Stampede (2.5): best wave reached and runs made. */
  stampede?: { best: number; runs: number };
  /** The Fossil League (2.5): titles won (the season is one more) and the furthest round won. */
  league?: { titles: number; best: number };
  /** Strata Seals held: trial numbers 1 to 12, in the order they were earned. */
  seals: number[];
}
export interface StorageAdapter { get(key: string): Promise<string | null>; set(key: string, v: string): Promise<void>; del(key: string): Promise<void> }

/** Each entry upgrades a save from version N to N+1. Add one here whenever the format changes. */
export const MIGRATIONS: Record<number, (s: any) => any> = {
  // v1 (pre-release prototype): items were an array of {id,count}; there was no lastCamp; party was "team".
  1: (s: any) => {
    const bag: Record<string, number> = {};
    for (const it of s.items ?? []) bag[it.id] = (bag[it.id] ?? 0) + it.count;
    const { items, team, ...rest } = s;
    return { ...rest, version: 2, party: team ?? s.party ?? [], archive: s.archive ?? [], bag, lastCamp: s.lastCamp ?? { map: 'ranger-camp', x: 5, y: 7 }, journal: s.journal ?? { seen: [], caught: [] } };
  },
  // v2 (0.2.x): the ferry sailed anywhere and there were no Strata Trials. 0.3 rebuilt every map around the 12 Trials, so old
  // positions and trainer flags mean nothing now: the player keeps their creatures, journal, bag and funds and wakes up at home
  // in Marrow Creek (or in the Field Station if they never chose a partner), with no Seals yet.
  2: (s: any) => {
    const started = !!s.flags?.gotStarter; const flags: Record<string, boolean> = {};
    for (const k of ['gotStarter', 'menuHintShown', 'beat:rival-1']) if (s.flags?.[k]) flags[k] = true;
    return { ...s, version: 3, seals: [], flags, ...(started ? { map: 'marrow-creek', x: 14, y: 12, dir: 'down', lastCamp: { map: 'ranger-camp', x: 5, y: 7 } } : { map: 'field-station', x: 5, y: 7, dir: 'up', lastCamp: { map: 'field-station', x: 5, y: 6 } }) };
  },
};
export function migrate(raw: any): SaveData {
  if (!raw || typeof raw !== 'object' || typeof raw.version !== 'number') throw new Error('Not a Fossil Safari save');
  if (raw.version > SAVE_VERSION) throw new Error(`Save is from a newer version (${raw.version})`);
  let s = raw;
  while (s.version < SAVE_VERSION) { const m = MIGRATIONS[s.version]; if (!m) throw new Error('No migration from v' + s.version); s = m(s); }
  // 2.5: legends keep their organism's own name (they were once given a title as a nickname); the star marks them
  for (const c of [...(s.party ?? []), ...(s.archive ?? [])]) if (c && c.legend && LEGEND_TITLES.includes(c.nickname)) delete c.nickname;
  return s as SaveData;
}
const LEGEND_TITLES = ['Ghost Fang', 'Old Tyrant', 'Sky Emperor', 'Frost Monarch'];
export const slotKey = (slot: number) => `fossil-safari/slot-${slot}`;
export async function writeSlot(st: StorageAdapter, slot: number, data: SaveData) { data.version = SAVE_VERSION; data.savedAt = new Date().toISOString(); await st.set(slotKey(slot), JSON.stringify(data)); }
export async function readSlot(st: StorageAdapter, slot: number): Promise<SaveData | null> { const v = await st.get(slotKey(slot)); return v ? migrate(JSON.parse(v)) : null; }
export function exportSave(data: SaveData) { return JSON.stringify({ format: 'fossil-safari-save', ...data }, null, 1); }
export function importSave(text: string): SaveData { const o = JSON.parse(text); if (o.format && o.format !== 'fossil-safari-save') throw new Error('Not a Fossil Safari save'); delete o.format; return migrate(o); }
export function memoryStorage(): StorageAdapter & { map: Map<string, string> } { const map = new Map<string, string>(); return { map, get: async k => map.get(k) ?? null, set: async (k, v) => void map.set(k, v), del: async k => void map.delete(k) }; }
