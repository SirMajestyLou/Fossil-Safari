// The era islands of the Strata Isles. Shared by the game and the map builder (scripts/build-maps.ts).
// Each island holds creatures from one slice of time only, so every island is era-correct.
export interface Island {
  id: string; name: string; era: string; levels: string; map: string;
  /** Oldest and youngest age this island covers, in millions of years ago. Every creature placed here must have lived inside it. */
  span: [number, number];
  /** The map the ferry docks at. The exact tile is that map's own dockX/dockY properties, written by the map builder. */
  dock: { map: string };
  /** Every map on this island: its trail(s) and Trial Hall(s). Must agree with TRIALS in story.ts (a test checks it). */
  maps: string[];
  /** Position on the island map screen (layout units) and land colour. */
  mx: number; my: number; color: number; blurb: string;
}
export const ISLANDS: Island[] = [
  { id: 'cambria', span: [539, 485], name: 'Cambria Shoals', era: 'Cambrian', levels: '7-13', map: 'isle-cambria', dock: { map: 'isle-cambria' }, maps: ['isle-cambria', 'trial-2'], mx: 34, my: 40, color: 0x6fb3a8,
    blurb: 'Shallow seas full of the first animals with eyes, shells and legs. No land plants grow here yet.' },
  { id: 'devonia', span: [419, 359], name: 'Devonia Reef', era: 'Devonian', levels: '11-17', map: 'isle-devonia', dock: { map: 'isle-devonia' }, maps: ['isle-devonia', 'trial-3'], mx: 86, my: 34, color: 0x4f8f6a,
    blurb: 'The Age of Fishes. Armoured fish rule the reef while the first forests and four-legged animals appear on shore.' },
  { id: 'coalmire', span: [359, 299], name: 'Coalmire', era: 'Carboniferous', levels: '15-21', map: 'isle-coalmire', dock: { map: 'isle-coalmire' }, maps: ['isle-coalmire', 'trial-4'], mx: 142, my: 34, color: 0x3f6b3a,
    blurb: 'Steamy swamp forests of giant club mosses. Huge insects and millipedes thrive in the oxygen-rich air.' },
  { id: 'redbed', span: [299, 252], name: 'Redbed Steppe', era: 'Permian', levels: '19-25', map: 'isle-redbed', dock: { map: 'isle-redbed' }, maps: ['isle-redbed', 'trial-5'], mx: 200, my: 42, color: 0xb3643f,
    blurb: 'Dry red plains where sail-backed and tusked ancestors of mammals roam.' },
  { id: 'dunewater', span: [252, 201], name: 'Dunewater', era: 'Triassic', levels: '23-29', map: 'isle-dunewater', dock: { map: 'isle-dunewater' }, maps: ['isle-dunewater', 'trial-6'], mx: 214, my: 86, color: 0xcf9a55,
    blurb: 'Hot dunes and river oases where the first dinosaurs, pterosaurs and sea reptiles appear.' },
  { id: 'marrow', span: [201, 145], name: 'Marrow Creek', era: 'Jurassic', levels: '3-33', map: 'marrow-creek', dock: { map: 'morrison-trail' }, maps: ['marrow-creek', 'field-station', 'ranger-camp', 'wild-reserve', 'morrison-trail', 'trial-1', 'marrow-coast', 'trial-7'], mx: 120, my: 84, color: 0x5a9644,
    blurb: 'Home: the fern plains and warm seas of the Jurassic, ruled by giant sauropods.' },
  { id: 'lancebank', span: [145, 66], name: 'Lancebank', era: 'Cretaceous', levels: '31-41', map: 'isle-lancebank', dock: { map: 'isle-lancebank' }, maps: ['isle-lancebank', 'trial-8', 'isle-lancebank-2', 'trial-9'], mx: 188, my: 121, color: 0x6c9a3a,
    blurb: 'The Cretaceous, the last and greatest age of the dinosaurs. Flowering plants bloom here for the first time.' },
  { id: 'oilshale', span: [66, 2.6], name: 'Oilshale Hollow', era: 'Paleogene and Neogene', levels: '39-45', map: 'isle-oilshale', dock: { map: 'isle-oilshale' }, maps: ['isle-oilshale', 'trial-10'], mx: 120, my: 119, color: 0x3f8f4a,
    blurb: 'The Age of Mammals, after the dinosaurs. Giant sharks, snakes, whales and the first elephants and horses live here.' },
  { id: 'mammoth', span: [2.6, 0], name: 'Mammoth Steppe', era: 'Pleistocene', levels: '43-53', map: 'isle-mammoth', dock: { map: 'isle-mammoth' }, maps: ['isle-mammoth', 'trial-11', 'isle-mammoth-2', 'trial-12'], mx: 44, my: 112, color: 0xd8e4e8,
    blurb: 'The Ice Age. Cold grassland roamed by woolly giants and great cats.' },
];
/** Which island a map belongs to. */
export function islandOf(map: string): Island | undefined { return ISLANDS.find(i => i.maps.includes(map)) ?? ISLANDS.find(i => i.id === 'marrow'); }
