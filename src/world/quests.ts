// Side quests (1.6): two on every trail. One list feeds both the script generator and the in-game quest log.
import { TRIALS } from './story';

export interface Quest { id: string; trail: string; place: string; kind: 'show' | 'fetch'; giver: string; species?: string; speciesName?: string; reward: [string, number]; money: number; title: string; hint: string }
const HELD = ['flint-fang', 'amber-lens', 'shell-plate', 'moss-wrap', 'keen-claw'];
const NET = ['amber-capsule', 'resin-capsule', 'copal-capsule', 'deep-amber-capsule'];
const SHOW = ['Naturalist Ines', 'Diver Tavi', 'Sketcher Noor', 'Collector Bo', 'Tracker Ayla', 'Painter Sunny', 'Sailor Kit', 'Scout Rhea', 'Keeper Jun', 'Rider Maro', 'Trapper Elin', 'Elder Suvi'];
const FETCH = ['Hiker Pip', 'Shell Hunter Oro', 'Camper Dell', 'Miner Tam', 'Herder Zo', 'Nomad Fen', 'Fisher Lark', 'Climber Ash', 'Guide Wren', 'Digger Cole', 'Hunter Brin', 'Skater Ivo'];
type Zones = Record<string, { entries: { species: string; weight: number }[] } | undefined>;
type Crs = Record<string, { commonName?: string; genus: string; legendary?: boolean; starter?: boolean } | undefined>;

export function buildQuests(zones: Zones, creatures: Crs): Quest[] {
  const out: Quest[] = [];
  for (const t of TRIALS) {
    const i = t.n - 1, tier = t.n <= 2 ? 0 : t.n <= 5 ? 1 : t.n <= 8 ? 2 : 3;
    // the rarest organism of the trail's deep grass (never the legend or a partner)
    let pick: { species: string; weight: number } | undefined;
    for (const k of ['c', 'b', 'a']) { const es = (zones[`${t.trail}-${k}`]?.entries ?? []).filter(e => creatures[e.species] && !creatures[e.species]!.legendary && !creatures[e.species]!.starter); if (es.length) { pick = es.reduce((a, b) => (b.weight < a.weight ? b : a)); break; } }
    if (pick) { const cr = creatures[pick.species]!, name = cr.commonName ?? cr.genus;
      out.push({ id: `${t.trail}-show`, trail: t.trail, place: t.place, kind: 'show', giver: SHOW[i], species: pick.species, speciesName: name, reward: t.n % 2 ? [HELD[(i / 2) % HELD.length], 1] : [NET[tier], 4], money: t.n % 2 ? 0 : 300 * t.n,
        title: `A ${name} for ${SHOW[i].split(' ').pop()}`, hint: `${SHOW[i]} on ${t.place} wants to see a ${name}. Catch one there, put it in your party and talk to them.` }); }
    out.push({ id: `${t.trail}-fetch`, trail: t.trail, place: t.place, kind: 'fetch', giver: FETCH[i], reward: [tier < 2 ? 'reviving-root' : 'spring-flask', 2], money: 400 * t.n,
      title: `${FETCH[i].split(' ').pop()}'s lost pack`, hint: `${FETCH[i]} lost a field pack somewhere off the path on ${t.place}. Find it and bring it back.` });
  }
  return out;
}
export const qFlag = (q: { id: string }, s: 'on' | 'got' | 'done') => `q:${q.id}:${s}`;
