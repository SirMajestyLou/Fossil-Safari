// The story half of `npm run content`: encounter zones, trainers, Wardens, rival and every map script, built by rule
// from whatever roster the creature half produced. No species id is written in this file.
import { ISLANDS } from '../../src/world/islands';
import { TRIALS, wardenId, openedBy, trialOf, type Trial } from '../../src/world/story';
import { CAST, WARDENS } from './people';
import { buildQuests, qFlag } from '../../src/world/quests';

type Cr = { id: string; genus: string; island: string; tier?: number; habitat?: string; types: string[]; baseStats: Record<string, number>; catchRate: number; starter?: boolean };
type Step = Record<string, unknown>;
export interface WorldIn { items?: { items: any[] }; creatures: Cr[]; enc: { zones: Record<string, any> }; trainers: { trainers: any[] }; dialogue: { scripts: Record<string, Step[]> }; errors: string[]; facts?: Record<string, { sign: string; facts: string[] }> }

/** How strong a creature is, for ordering: base stats, nudged up when it is hard to catch. */
/** Battle balance (see scripts/sim-balance.ts): how many levels each Warden's team sits below the trial level. The late Wardens lead the
 *  strongest animals in the game, so they give up a few levels to stay beatable by a team caught along the way. */
const WARDEN_EASE: number[] = (process.env.WEASE ?? '1,-1,-2,-2,0,-1,0,1,3,3,5,5').split(',').map(Number);
export const strength = (c: Cr) => Object.values(c.baseStats).reduce((a, b) => a + b, 0) + (255 - c.catchRate) * 0.5;
const isWater = (c: Cr) => (c.habitat ? c.habitat === 'water' || c.habitat === 'shore' : c.types.includes('Water'));
const hash = (s: string) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h; };
const rngOf = (s: string) => { let x = hash(s) || 1; return () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296); };

/** The creatures that live on a trial's trail, weakest first. Islands with two trials are split by `tier`
 *  (or, when the roster has no tier 2 on that island, by strength: the stronger half lives on the second trail). */
export function trailPool(creatures: Cr[], t: Trial): Cr[] {
  const all = creatures.filter(c => c.island === t.island).sort((a, b) => strength(a) - strength(b) || a.id.localeCompare(b.id));
  const two = TRIALS.filter(x => x.island === t.island).length > 1;
  if (!two) return all;
  if (all.some(c => c.tier === 2)) return all.filter(c => (c.tier ?? 1) === t.tier);
  const half = Math.ceil(all.length / 2); return t.tier === 1 ? all.slice(0, half) : all.slice(half);
}
/** Wild level range on a trial's trail: a few below the Warden. */
/** 1.6.3: the first trail is a level gentler (2 to 5), after the player lost three fights in a row at the start. */
export const wildLevels = (t: Trial) => (t.n === 1 ? { lo: 2, hi: 5 } : { lo: Math.max(2, t.level - 6), hi: t.level - 3 });

const ZONE_NAMES: Record<string, [a: string, b: string, c: string, w: string]> = {
  'morrison-trail': ['Fern thicket', 'Conifer grove', 'Deep fern brake', 'Creek shallows'], 'isle-cambria': ['Sponge garden', 'Reef flats', 'Deep reef', 'Tide pools'],
  'isle-devonia': ['Shore scrub', 'First forest', 'Reef deeps', 'Reef shallows'], 'isle-coalmire': ['Club moss floor', 'Scale tree wood', 'Fern brake', 'Swamp pools'],
  'isle-redbed': ['Red plains', 'Dry scrub', 'Seed fern stand', 'Drying lake'], 'isle-dunewater': ['Dune scrub', 'Oasis edge', 'Conifer wash', 'Oasis lagoon'],
  'marrow-coast': ['Coast ferns', 'Sauropod grove', 'Sea cliffs', 'Sundance shallows'], 'isle-lancebank': ['Flower meadow', 'Magnolia wood', 'Flood plain', 'River shallows'],
  'isle-lancebank-2': ['Badland scrub', 'Dry gullies', 'Tyrant grounds', 'Inland sea shore'], 'isle-oilshale': ['Forest floor', 'Palm wood', 'Grass plain', 'Lake shallows'],
  'isle-mammoth': ['Steppe grass', 'Dwarf willow', 'Snow drifts', 'Frozen lakeshore'], 'isle-mammoth-2': ['Wind-swept steppe', 'Glacier edge', 'Deep drifts', 'Meltwater pools'],
};
/** What people on each trail say about the legendary chameleon (organism 151). One local per trail tells one of these. */
const RUMOURS = [
  'They say a chameleon lives on these islands that nobody has ever caught. Number 151.',
  'My grandmother saw the Chameleon once. She blinked, and it was gone.',
  'The Chameleon is real. It hides in the deepest grass, on every island at once.',
  'Wardens fear only one creature: the Chameleon. It takes the colour of whatever it faces.',
  'I have searched ten years for the Chameleon. Deep grass. Always the deep grass.',
  'Some say the Chameleon is older than the Rift itself.',
  'You could walk past the Chameleon a hundred times and never know.',
  'A ranger swore the grass looked back at her. That was the Chameleon.',
  'Catch all 150 and you are great. Catch the Chameleon and you are a legend.',
  'The Chameleon only shows itself to the patient. Keep walking the deep grass.',
  'Bring your best net if you hunt the Chameleon. It will not wait for a second throw.',
  'Even Professor Calder has never seen the Chameleon. Maybe you will be the first.'];
export const ZONE_KINDS = ['a', 'b', 'c', 'w'] as const;

export function buildWorld({ creatures, enc, trainers, dialogue, errors, facts, items }: WorldIn) {
  const S = dialogue.scripts;
  const say = (line: string, speaker = ''): Step => (speaker ? { say: line, speaker } : { say: line });
  const isle = (id: string) => ISLANDS.find(i => i.id === id)!;
  const pools: Record<number, Cr[]> = {};

  for (const t of TRIALS) {
    const cast = CAST[t.trail]; if (!cast) { errors.push(`no cast for ${t.trail}`); continue; }
    const pool = (pools[t.n] = trailPool(creatures.filter(c => !(c as any).legendary), t)); if (pool.length < 3) { errors.push(`${t.trail}: only ${pool.length} creatures live here`); continue; }
    const bg = t.trail === 'marrow-coast' ? 'battle-coast' : t.island === 'marrow' ? 'battle-ferns' : `battle-${t.island}`;
    // ----- encounter zones: land animals in the grass, water and shore animals in the shallows, the strong and rare deep in -----
    const { lo, hi } = wildLevels(t);
    let land = pool.filter(c => !isWater(c)), wet = pool.filter(isWater); if (!land.length) land = wet; if (!wet.length) wet = land;
    const wt = (c: Cr) => Math.max(1, Math.round(c.catchRate / 12));
    const rows = (list: Cr[], l0: number, l1: number, w: (c: Cr, i: number) => number = wt) => list.map((c, i) => ({ species: c.id, minLevel: Math.min(hi, l0), maxLevel: Math.min(hi, Math.max(l0, l1)), weight: Math.max(1, Math.round(w(c, i))) }));
    const names = ZONE_NAMES[t.trail];
    const deep = [...new Set([...land.slice(Math.floor(land.length / 2)), ...wet.slice(Math.floor(wet.length / 2))])];
    enc.zones[`${t.trail}-a`] = { name: names[0], rate: 0.11, bg, entries: rows(land.slice(0, Math.max(1, Math.ceil(land.length * 0.6))), lo, lo + 1) };
    enc.zones[`${t.trail}-b`] = { name: names[1], rate: 0.11, bg, entries: rows(land, lo + 1, lo + 2, (c, i) => wt(c) * (i < land.length * 0.4 ? 0.5 : 1.5)) };
    enc.zones[`${t.trail}-c`] = { name: names[2], rate: 0.1, bg, entries: rows(deep, hi - 1, hi) };
    enc.zones[`${t.trail}-c`].entries.push({ species: 'chameleon', minLevel: hi, maxLevel: hi, weight: 1 }); // the legendary chameleon: a faint chance in the deepest grass of every trail
    enc.zones[`${t.trail}-w`] = { name: names[3], rate: 0.11, bg: t.island === 'marrow' ? 'battle-marsh' : bg, entries: rows(wet, lo, lo + 2) };
    // ----- trail trainers: parties picked from this trail's creatures by rising strength -----
    const req = cast.trainers.filter(r => !r.optional);
    cast.trainers.forEach(row => {
      const i = row.optional ? 1 : req.indexOf(row); const r = rngOf(row.id);
      const size = Math.min(pool.length, Math.max(1, Math.min(4, 2 + Math.floor(t.n / 4)) - (i === 0 ? 1 : 0)));
      const late = t.n >= 11 ? 4 : t.n >= 8 ? 3 : 0; // the late islands hold the strongest animals, so their trail trainers sit a little lower
      const top = (row.optional ? t.level - 2 : t.level - 4 + Math.min(2, i)) - late - (t.n === 1 ? 1 : 0);
      // a window of the strength-ordered pool: early trainers use the weak end, later ones the middle; Wardens keep the very top
      const centre = Math.round((pool.length - 1) * (row.optional ? 0.55 : (i + 0.6) / (req.length + 1.2))), span = Math.max(size, Math.ceil(pool.length / 4));
      const from = Math.max(0, Math.min(pool.length - span, centre - Math.floor(span / 2))); const win = pool.slice(from, from + span);
      const picks: Cr[] = []; while (picks.length < size && win.length) picks.push(win.splice(Math.floor(r() * win.length), 1)[0]);
      picks.sort((a, b) => strength(a) - strength(b));
      const party = picks.map((c, k) => ({ species: c.id, level: Math.max(2, top - (picks.length - 1 - k)) }));
      const who = `${row.title} ${row.name}`;
      trainers.trainers.push({ id: row.id, name: row.name, title: row.title, sprite: row.sprite, reward: top * 45 * (row.optional ? 2 : 1), bg, party, intro: `${row.id}-intro`, defeat: `${row.id}-lose`, victory: `${row.id}-win`, ...(row.optional && party.length >= 3 ? { double: true } : {}) }); // 2.1: the side-pocket trainer of each later trail fights two against two
      S[`${row.id}-intro`] = [say(row.intro, who)]; S[`${row.id}-lose`] = [say(row.lose, who)]; S[`${row.id}-win`] = [say(row.win, who)]; S[`${row.id}-after`] = [say(row.after, who)];
    });
    // ----- the Trial Warden: the strongest of the trail, the ace at the trial level -----
    const W = WARDENS[t.n], wid = wardenId(t.n), wname = `${t.wardenTitle} ${t.warden}`, fill = (s: string) => s.replace(/\{seal\}/g, t.seal);
    const team = pool.slice(-Math.min(t.team, pool.length));
    trainers.trainers.push({ id: wid, name: t.warden, title: t.wardenTitle, sprite: t.n === 12 ? 'professor' : 'warden', reward: 500 * t.n, bg: 'battle-trial', seal: t.n, rewardItem: W.reward[0], rewardCount: W.reward[1],
      party: team.map((c, k) => ({ species: c.id, level: Math.max(2, t.level - WARDEN_EASE[t.n - 1] - Math.min(3, team.length - 1 - k)) })), intro: `${wid}-intro`, defeat: `${wid}-lose`, victory: `${wid}-win` });
    S[`${wid}-intro`] = W.pre.map(l => say(l, wname)); S[`${wid}-lose`] = W.lose.map(l => say(fill(l), wname)); S[`${wid}-win`] = [say(W.win, wname)];
    S[`${wid}-after`] = [say(W.after, wname), say(W.fact, wname)];
    // what the Warden says once the Seal is in your hand: the true fact, then where the story goes next
    const next: Step[] = [say(W.fact, wname)]; const opened = openedBy(t.n), nt = TRIALS[t.n];
    if (t.n === 1) next.push(say('One more thing. Shipwright Sal in Marrow Creek sells trail bikes to Seal holders. Get one before you sail.', wname));
    if (t.n === 6) next.push(say('Next stop is back home: the Sundance Coast gate by the Morrison ferry dock is open.', wname));
    else if (opened) next.push(say(`The ferry now sails to ${opened.name}. ${nt.wardenTitle} ${nt.warden} is next. Go get it.`, wname));
    else if (nt) next.push(say(`The gate behind my hall is open. Next: ${nt.place} and the ${nt.seal}.`, wname));
    S[`seal-${t.n}`] = next;
    S[`sealstone-${t.n}`] = [{ ...say(`Seal Stone. You earned the ${t.seal} here.`), ifFlag: `seal:${t.n}` }, { ...say(`Seal Stone. Beat ${wname} to earn the ${t.seal}.`), ifNotFlag: `seal:${t.n}` }];
    S[`hall-sign-${t.n}`] = [say(`STRATA TRIAL ${t.n} of 12. ${wname}. Seal: the ${t.seal}.`)];
    // ----- the trail's own people and signs -----
    const first = TRIALS.find(x => x.island === t.island)!.n === t.n, F = facts?.[t.island];
    S[`sign-${t.trail}`] = [say(first && F?.sign ? F.sign : cast.sign)];
    S[`arrive-${t.trail}`] = [...cast.arrival.map(([who, line]) => say(line, who)), { setFlag: `arrived:${t.trail}` }];
    S[`medic-${t.trail}`] = [say(cast.medic.line, `Medic ${cast.medic.name}`), { heal: true }, say('All healed. If your team goes down, you wake up here.', `Medic ${cast.medic.name}`)];
    if (cast.ranger) {
      S[`ranger-${t.trail}`] = [say(cast.ranger.line, `Ranger ${cast.ranger.name}`), { heal: true }, say('All healed. Get back out there.', `Ranger ${cast.ranger.name}`)];
      S[`shop-${t.trail}`] = [say('Outfitter Post. Nets, tonics and fishing rods. More Seals, more stock.', `Outfitter ${cast.outfitter}`), { shop: SHOP }];
    }
    const k0 = TRIALS.filter(x => x.island === t.island && x.n < t.n).length * cast.locals.length;
    cast.locals.forEach((l, i) => { S[`local-${t.trail}-${i}`] = [say(i === 0 ? RUMOURS[(t.n - 1) % RUMOURS.length] : F?.facts?.length ? F.facts[(k0 + i) % F.facts.length] : l.line, l.name)]; });
    cast.hints.forEach((h, i) => { S[`hint-${t.trail}-${i}`] = [say(h)]; });
    // four ranger supply caches per trail, tucked into side pockets; what is inside grows with the journey
    const tier = t.n <= 2 ? 0 : t.n <= 5 ? 1 : t.n <= 8 ? 2 : 3;
    const loot: [string, number][] = [[['amber-capsule', 'resin-capsule', 'copal-capsule', 'deep-amber-capsule'][tier], tier < 2 ? 3 : 2], [['fern-poultice', 'cycad-salve', 'horsetail-tonic', 'ginkgo-draught'][tier], tier < 2 ? 3 : 2], ['spring-flask', 2], ['reviving-root', tier < 2 ? 1 : 2]]; // four caches a trail since 0.4.0 (the player asked for more to find)
    loot.forEach(([item, count], i) => { const f = `cache:${t.trail}:${i}`; S[`cache-${t.trail}-${i}`] = [{ ...say('The chest is empty.'), ifFlag: f }, { ...say('A buried treasure chest!'), ifNotFlag: f }, { give: item, count, ifNotFlag: f }, { setFlag: f }]; });
  }
  // 1.6: two side quests a trail
  for (const q of buildQuests(enc.zones, Object.fromEntries(creatures.map(c => [c.id, c as any])))) {
    const on = qFlag(q, 'on'), got = qFlag(q, 'got'), done = qFlag(q, 'done'), G = q.giver, prize = [{ give: q.reward[0], count: q.reward[1] }, ...(q.money ? [{ money: q.money }] : [])];
    if (q.kind === 'show') S[`quest-${q.id}`] = [{ ...say('Thanks again for showing me. I still think about it.', G), ifFlag: done },
      { ...say(`I have looked for a ${q.speciesName} on this trail for weeks. Bring one in your party and show me. I will make it worth your while.`, G), ifNotFlag: done, ifNotHas: q.species }, { setFlag: on, ifNotFlag: done },
      { ...say(`A real ${q.speciesName}! Look at it. Magnificent. Here, you have earned this.`, G), ifNotFlag: done, ifHas: q.species }, ...prize.map(p => ({ ...p, ifNotFlag: done, ifHas: q.species })), { setFlag: done, ifNotFlag: done, ifHas: q.species }];
    else { S[`quest-${q.id}`] = [{ ...say('That pack has been everywhere with me. Thank you.', G), ifFlag: done },
      { ...say('I dropped my field pack somewhere off the path on this trail. If you find it, bring it back and I will reward you.', G), ifNotFlag: got }, { setFlag: on, ifNotFlag: done },
      { ...say('My pack! You found it. Take this, with my thanks.', G), ifFlag: got, ifNotFlag: done }, ...prize.map(p => ({ ...p, ifFlag: got, ifNotFlag: done })), { setFlag: done, ifFlag: got, ifNotFlag: done }];
      S[`quest-${q.id}-pack`] = [{ ...say('You already picked up the pack that lay here.'), ifFlag: got }, { ...say('A lost field pack! Its owner must be somewhere on this trail.'), ifNotFlag: got }, { setFlag: got }]; }
  }
  // 1.7: one Alpha den a trail (the player chose this to replace the dig spots)
  for (const t of TRIALS) { const f = `den:${t.trail}`; S[`den-${t.trail}`] = [{ ...say('The den is quiet. Its Alpha is gone.'), ifFlag: f }, { ...say('Deep claw marks ring this den. A low growl rolls out. An ALPHA lives here: bigger, stronger and smarter than the rest.'), ifNotFlag: f }, { alpha: t.trail, ifNotFlag: f }]; }
  S['assistant-lab'] = [say('I hand out the Field Journal prizes, and I can help a creature remember an old move.', 'Assistant Ravi'), { lab: true }];
  for (const i of ISLANDS) S[`ferry-${i.id}`] = [say('Rift ferry. Where to, ranger?', 'Captain Ode'), { ferry: true }];

  // ----- Reza, the rival: his partner (the one that beats your starter) plus the pick of the trail -----
  const rival = (id: string, n: number, extra: number) => {
    const t = trialOf(n), pool = pools[n] ?? [], lv = t.level - 1; const below = extra ? pool.slice(0, Math.max(0, pool.length - t.team)).slice(-extra) : [];
    trainers.trainers.push({ id, name: 'Reza', title: 'Rival', sprite: 'rival', reward: lv * 50, bg: t.island === 'marrow' ? 'battle-ferns' : `battle-${t.island}`,
      party: [...below.map((c, k) => ({ species: c.id, level: lv - (below.length - k) })), { species: '$rival', level: lv }], intro: `${id}-intro`, defeat: `${id}-lose`, victory: `${id}-win` });
  };
  rival('rival-2', 3, 1); rival('rival-3', 6, 2); rival('rival-4', 9, 3);
  rival('rival-a', 1, 0); rival('rival-b', 4, 1); rival('rival-c', 7, 2); rival('rival-d', 11, 3);
  const R = 'Reza';
  Object.assign(S, {
    'rival-2-intro': [say('{player}! I have trained the whole way here. Battle me!', R)],
    'rival-2-lose': [say('Still ahead of me. Not for long! The Rift is getting worse, so hurry.', R)],
    'rival-2-win': [say('Told you I trained. Catch me if you can.', R)],
    'rival-2-after': [say('Go get the Reef Seal. I will pass you soon.', R)],
    'rival-3-intro': [say('Six Trials down! Let us see who is really ahead, {player}.', R)],
    'rival-3-lose': [say('Okay, you are good. They say the twelfth hall has no Warden. Strange.', R)],
    'rival-3-win': [say('Yes! Finally! I will wait for you at the next one.', R)],
    'rival-3-after': [say('A hall with no Warden. Who gives out its Seal?', R)],
    'rival-4-intro': [say('I stopped racing you a while ago. Now I just want to see how strong we both are. Ready?', R)],
    'rival-4-lose': [say('Our best fight yet. Go get the Crown Seal.', R)],
    'rival-4-win': [say('I WON! Go heal. You still have to beat Regina.', R)],
    'rival-4-after': [say('See you on the ice, {player}.', R)],
    'rival-a-intro': [say('{player}! First Trial is just ahead. Warm-up battle, right now!', R)],
    'rival-a-lose': [say('Ugh. Fine. Bram is mine first anyway!', R)],
    'rival-a-win': [say('Ha! Train harder or Bram will flatten you.', R)],
    'rival-a-after': [say('I hear Sal builds bikes for Seal holders. I am getting one.', R)],
    'rival-b-intro': [say('This swamp ate my boots. I need a win. Battle!', R)],
    'rival-b-lose': [say('You keep getting better. So will I.', R)],
    'rival-b-win': [say('That is one for me! Keep count, {player}.', R)],
    'rival-b-after': [say('Ember hits hard. Bring water.', R)],
    'rival-c-intro': [say('Home waters, {player}. Halfway there. Show me what the islands taught you!', R)],
    'rival-c-lose': [say('Six Seals and still you win. Respect.', R)],
    'rival-c-win': [say('Yes! Home turf! Go heal up.', R)],
    'rival-c-after': [say('Isla is a Grand Warden. No easy fights from here.', R)],
    'rival-d-intro': [say('Cold enough for you? One more battle before the last halls!', R)],
    'rival-d-lose': [say('You are the real thing. Finish this, {player}.', R)],
    'rival-d-win': [say('I got you! Now go beat Sigrid anyway.', R)],
    'rival-d-after': [say('I will make camp up the pass. Find my fire.', R)],
    'reza-talk-isle-cambria': [say('{player}! Nice bike. Mine is faster. Race you to Pearl!', R), say('An old sailor here swears he saw a chameleon the size of a horse. Sure he did.', R)],
    'reza-talk-isle-lancebank': [say('Tyrant country. I saw a T. rex footprint bigger than my bike.', R), say('See you in the Badlands. Bring your best team.', R)],
    'reza-talk-isle-oilshale': [say('Two islands left. I am not slowing down, and neither are you.', R), { ...say('Here. Found these in a wreck on the beach.', R), ifNotFlag: 'reza-wreck' }, { give: 'reviving-root', count: 2, ifNotFlag: 'reza-wreck' }, { setFlag: 'reza-wreck' }],
    'town-chest': [{ ...say('The chest is empty.'), ifFlag: 'town-chest' }, { ...say('An old sea chest, half buried by the pond!'), ifNotFlag: 'town-chest' }, { give: 'amber-capsule', count: 3, ifNotFlag: 'town-chest' }, { setFlag: 'town-chest' }],
    'shipwright': [{ ...say('I build trail bikes from old ship timber. Seal holders only. Win the Fern Seal and come back.', 'Shipwright Sal'), ifNotFlag: 'seal:1' },
      { ...say('How does she ride? Press B or click BIKE to hop on and off.', 'Shipwright Sal'), ifFlag: 'bike' },
      { ...say('A Fern Seal! Then you have earned a look. One trail bike, ship oak and brass. Twice as fast as running.', 'Shipwright Sal'), ifFlag: 'seal:1', ifNotFlag: 'bike' },
      { buyBike: true, ifFlag: 'seal:1', ifNotFlag: 'bike' }],
    'reserve-keeper': [{ ...say('This gate leads to the Strata Reserve. Seal holders only. Win the Fern Seal and come back.', 'Keeper Odell'), ifNotFlag: 'seal:1' },
      { ...say('Welcome to the Strata Reserve. No battles in there. Just you, your wits and a bag of Reserve Nets.', 'Keeper Odell'), ifFlag: 'seal:1' }, { safari: true, ifFlag: 'seal:1' }],
    'league-herald': [{ league: true }],
    'reserve-sign': [say('STRATA RESERVE. Toss bait to calm an organism. Creep closer for an easier throw. Rare colours are seen here more than anywhere.')],
    'reza-gift': [{ ...say('I bought too many of these. Take some.', R), ifNotFlag: 'reza-gift' }, { give: 'reviving-root', count: 2, ifNotFlag: 'reza-gift' }, { ...say('Sol is tough. Bring something that can take a hit.', R), ifFlag: 'reza-gift' }, { setFlag: 'reza-gift' }],
    'reza-fire': [{ ...say('You look frozen. Sit by my fire.', R), ifNotFlag: 'rift-mended' }, { heal: true, ifNotFlag: 'rift-mended' }, { ...say('Take these too.', R), ifNotFlag: 'reza-fire' }, { give: 'ginkgo-draught', count: 3, ifNotFlag: 'reza-fire' },
      { ...say('You should be the one to open that hall. Go finish it!', R), ifNotFlag: 'rift-mended' }, { setFlag: 'reza-fire' }],
    'reza-warden': [say('Warden Reza of the Ice Age. Thanks for the race, {player}. It made me who I am.', 'Warden Reza')],
    // The ending: the Rift is mended, Reza takes the twelfth hall, the player becomes Rift Keeper.
    'ending': [say('The twelve Seals ring out. The Rift is mended.'),
      say('Every creature is safe in its own time. You did that, {player}.', 'Prof. Calder'),
      say('I missed it?! I ran the whole pass!', R), say('This hall needs a Warden, Reza. You never gave up once. It is yours.', 'Prof. Calder'), say('Me? A Warden? YES!', R),
      say('And you, {player}, are the Rift Keeper. All twelve layers are yours to protect. Now go fill that Field Journal.', 'Prof. Calder'), { setFlag: 'rift-mended' }],
    'gate-coast': [say('This gate leads to the Sundance Coast and the Grand Trial.')],
    'dock-ranger': [say('Long walk back to town, isn\'t it? I keep a kit by the dock. Let me see your team.', 'Ranger Tove'), { heal: true }, say('All rested. Safe crossing!', 'Ranger Tove')],
  });
  S['sign-ferry'] = [say('RIFT FERRY DOCK. The ferry sails to an island once you hold the Seal before it. Twelve Seals mend the Rift.')];
  S['outfitter'][1] = { shop: SHOP };
}
/** Everything an Outfitter can ever sell; the game shows only what the player's Seals have unlocked (ItemDef.minSeals). */
export const SHOP = ['amber-capsule', 'resin-capsule', 'copal-capsule', 'deep-amber-capsule', 'fern-poultice', 'cycad-salve', 'horsetail-tonic', 'ginkgo-draught', 'spring-flask', 'reviving-root', 'clay-wrap', 'smoke-bundle', 'flint-fang', 'amber-lens', 'shell-plate', 'moss-wrap', 'keen-claw', 'bamboo-rod', 'oak-rod', 'steel-rod', 'golden-rod'];
