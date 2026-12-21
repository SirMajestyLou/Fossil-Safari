export type StatKey = 'hp' | 'atk' | 'def' | 'ins' | 'res' | 'spd';
export type StageKey = 'atk' | 'def' | 'ins' | 'res' | 'spd' | 'acc' | 'eva';
export type Category = 'Physical' | 'Natural' | 'Display';
export type Evidence = 'Fossil evidence' | 'Strong inference' | 'Contested hypothesis';
export type MajorStatus = 'envenomed' | 'spore-sick' | 'chilled' | 'drowsy' | 'asleep';
export type StatusId = MajorStatus | 'mired' | 'stunned';

export type MoveEffect =
  | { kind: 'statStage'; target: 'self' | 'foe'; stats: Partial<Record<StageKey, number>>; chance?: number }
  | { kind: 'status'; status: StatusId; chance?: number }
  | { kind: 'heal'; fraction: number }
  | { kind: 'rest' }
  | { kind: 'rooted' }
  | { kind: 'multiHit'; min: number; max: number }
  | { kind: 'highCrit' }
  | { kind: 'neverMiss' }
  /** In a double battle the move hits both opponents, each at reduced power (rules: SPREAD_POWER). */
  | { kind: 'spread' };

export interface MoveDef {
  id: string; name: string; type: string; category: Category; power: number; accuracy: number; stamina: number;
  priority?: number; contact?: boolean; effects?: MoveEffect[]; evidence: Evidence; note: string; sourceIds: string[]; /** Set on a signature move: the id of the one creature that learns it. */ signature?: string;
}
export interface StageDef { name: string; minLevel: number; sprite: string }
/** commonName = everyday name shown to the player ("Woolly Mammoth"); genus/species = scientific name shown beside it. period = the island's era; epoch = when this animal lived, in plain words.
 *  tier = 1 early / 2 late part of its island (islands with two Strata Trials); habitat = where it is met; tags = body parts (decide which shared moves it can learn). */
export interface CreatureDef {
  id: string; number: number; commonName: string; genus: string; species?: string; nameMeaning: string; clade: string; period: string; maRange: [number, number];
  formation: string; length: string; mass: string; diet: string; types: string[]; baseStats: Record<StatKey, number>; trait: string;
  catchRate: number; xpYield: number; growthRate: 'quick' | 'steady' | 'slow'; stages: StageDef[]; learnset: { level: number; move: string }[];
  fact: string; sourceIds: string[]; starter: boolean; simplifiedLineage: boolean; legendary?: boolean; island: string; epoch: string; tier: 1 | 2; habitat: 'land' | 'water' | 'air' | 'shore'; tags: string[]; body?: string; contested?: string;
}
export type TraitHook =
  | { kind: 'statMul'; stat: StatKey; mul: number }
  | { kind: 'damageTakenMul'; category: Category; mul: number }
  | { kind: 'lowHpStatMul'; stat: StatKey; mul: number; threshold: number }
  | { kind: 'alwaysFlee' }
  | { kind: 'critMul'; mul: number }
  | { kind: 'typeDamageTakenMul'; type: string; mul: number }
  | { kind: 'critImmune' }
  | { kind: 'endTurnHeal'; fraction: number }
  | { kind: 'contactRecoil'; fraction: number }
  | { kind: 'typePowerMul'; type: string; mul: number }
  | { kind: 'lowHpTypePowerMul'; type: string; mul: number; threshold: number }
  | { kind: 'categoryPowerMul'; category: Category; mul: number }
  | { kind: 'statusImmune'; status: StatusId }
  | { kind: 'contactStatus'; status: StatusId; chance: number }
  | { kind: 'onEntryStage'; target: 'self' | 'foe'; stat: StageKey; delta: number }
  | { kind: 'drainOnHit'; fraction: number }
  | { kind: 'survivor' }
  | { kind: 'superEffectiveTakenMul'; mul: number }
  | { kind: 'accuracyMul'; mul: number }
  | { kind: 'firstStrikeMul'; mul: number }
  | { kind: 'statusPowerMul'; mul: number }
  | { kind: 'finisherMul'; mul: number; threshold: number }
  | { kind: 'secondaryChanceMul'; mul: number }
  | { kind: 'hitStage'; stat: StageKey; delta: number; chance: number }
  | { kind: 'multiHitMax' };
export interface TraitDef { id: string; name: string; description: string; hook: TraitHook }
export interface ItemDef { id: string; name: string; kind: 'capsule' | 'heal' | 'cure' | 'revive' | 'rod' | 'fossil' | 'trophy' | 'repel' | 'held'; /** Smoke Bundle: steps without wild encounters. */ steps?: number; /** Held items: a battle hook, the same shapes traits use. */ hook?: any; /** Fossils: the trail it was dug on. Revived at the Field Station. */ trail?: string; price: number; /** Fishing rods: 0 common to 3 legendary. */ rodTier?: number; catchMul?: number; neverFails?: boolean; storyOnly?: boolean; heal?: number; cures?: string[]; description: string;
  /** Fraction of Vitality a fainted creature wakes with (kind 'revive'). */ revive?: number; /** Also refills Stamina (a full heal). */ restoreSp?: boolean; /** Outfitters stock it once the player holds this many Strata Seals. */ minSeals?: number }
export interface EncounterZone { name: string; rate: number; bg?: string; entries: { species: string; minLevel: number; maxLevel: number; weight: number }[] }
export interface TrainerDef { id: string; name: string; title: string; sprite: string; reward: number; bg?: string; /** A party entry with species '$rival' stands for the rival's partner (the starter that beats the player's). */ party: 'counterStarter' | { species: string; level: number }[]; level?: number; intro: string; defeat: string; victory: string;
  /** fights two against two (2.1) */ double?: boolean;
  /** Trial Wardens: the Strata Seal (trial number) and gift they award when beaten. */ seal?: number; rewardItem?: string; rewardCount?: number }
export interface Rules {
  damage: { levelMul: number; levelDiv: number; levelAdd: number; div: number; add: number; stab: number; randomMin: number; randomMax: number; critMul: number; critChance: number; highCritChance: number };
  statStageMultipliers: number[]; accuracyStageMultipliers: number[]; stageStatMultiplier: Record<string, number>; stageMul?: number[];
  status: { envenomedFraction: number; sporeSickFraction: number; chilledSkipChance: number; miredMinTurns: number; miredMaxTurns: number; sleepMinTurns: number; sleepMaxTurns: number; rootedFraction: number };
  /** damage multiplier for each type-chart result ("2" = super effective) */ typeScale?: Record<string, number>;
  climateTurns: number; climate: Record<string, { name: string; boost: string[]; weaken: string[]; periods?: string[] }>; climateBoost: number; climateWeaken: number;
  catch: { hpWeight: number; statusBonus: Record<string, number> }; xp: { divisor: number; trainerMul: number; /** Extra XP per foe level, so late levels do not crawl. */ perLevel?: number; /** Share of the XP that healthy party members who stayed out of the fight receive. */ benchShare?: number }; fleeBase: number;
}
export interface TypeChart { types: string[]; colors: Record<string, string>; abbr: Record<string, string>; matrix: number[][] }

/** A creature as stored in a save file. */
export interface Creature {
  uid: string; species: string; nickname?: string; level: number; xp: number; hp: number;
  moves: { id: string; sp: number }[]; status: MajorStatus | null; sleepTurns?: number; metLevel: number; metMap: string; /** id of the item it holds (1.6) */ held?: string; /** an Alpha from a den (1.7): drawn larger */ alpha?: boolean; /** 2.0: a rare colour variant, about 1 wild organism in 200 */ rare?: boolean;
  /** 2.4: a roaming giant while it is wild: its Vitality is multiplied by this many health bars. Removed when it is caught. */ giant?: number; /** 2.4: one of the four legends (its id); kept for good */ legend?: string;
}
