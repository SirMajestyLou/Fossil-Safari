// Central access to all JSON content. Everything in-game reads from here; nothing is hard-coded in scenes.
import creaturesJson from '../../content/creatures.json';
import movesJson from '../../content/moves.json';
import typesJson from '../../content/types.json';
import traitsJson from '../../content/traits.json';
import itemsJson from '../../content/items.json';
import encountersJson from '../../content/encounters.json';
import trainersJson from '../../content/trainers.json';
import dialogueJson from '../../content/dialogue.json';
import rulesJson from '../../content/rules.json';
import sourcesJson from '../../content/sources.json';
import type { CreatureDef, MoveDef, TypeChart, TraitDef, ItemDef, EncounterZone, TrainerDef, Rules } from './types';

export interface Content {
  creatures: Record<string, CreatureDef>; creatureList: CreatureDef[]; moves: Record<string, MoveDef>; types: TypeChart;
  traits: Record<string, TraitDef>; items: Record<string, ItemDef>; zones: Record<string, EncounterZone>; trainers: Record<string, TrainerDef>;
  scripts: Record<string, any[]>; rules: Rules; sources: Record<string, string>;
}
const byId = <T extends { id: string }>(a: T[]) => Object.fromEntries(a.map(x => [x.id, x])) as Record<string, T>;
export function buildContent(raw: { creatures: any; moves: any; types: any; traits: any; items: any; encounters: any; trainers: any; dialogue: any; rules: any; sources: any }): Content {
  const list = (raw.creatures.creatures as CreatureDef[]).slice().sort((a, b) => a.number - b.number);
  return {
    creatures: byId(list), creatureList: list, moves: byId(raw.moves.moves), types: raw.types, traits: byId(raw.traits.traits), items: byId(raw.items.items),
    zones: raw.encounters.zones, trainers: byId(raw.trainers.trainers), scripts: raw.dialogue.scripts, rules: raw.rules,
    sources: Object.fromEntries(raw.sources.sources.map((s: any) => [s.id, s.citation])),
  };
}
export const RAW = { creatures: creaturesJson, moves: movesJson, types: typesJson, traits: traitsJson, items: itemsJson, encounters: encountersJson, trainers: trainersJson, dialogue: dialogueJson, rules: rulesJson, sources: sourcesJson };
export const C: Content = buildContent(RAW);
