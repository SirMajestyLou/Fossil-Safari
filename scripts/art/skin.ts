// Skin relief. Every organism gets a fine surface height map for what really covers it: pebbled scales, armour scutes,
// overlapping snake and fish scales, feathers with barbs, fur that lies down the body, cracked thick hide, wet skin, glossy
// shell, bark, soft fungus flesh. render.ts lights this relief together with the body's own roundness, so the texture catches
// the sun and sinks into shadow instead of being a flat print.
import { SPEC } from './species';

export type Skin = 'scales' | 'scutes' | 'shingle' | 'fishscale' | 'feathers' | 'fur' | 'wool' | 'hide' | 'wet' | 'warts' | 'chitin' | 'bark' | 'leaf' | 'fungus' | 'none';
export interface SkinLook { /** strength of the relief in the lighting */ amp: number; /** shine */ spec: number; /** how much the grooves darken */ ao: number }
export const SKIN_LOOK: Record<Skin, SkinLook> = {
  scales: { amp: 1.05, spec: 1.35, ao: 0.2 }, scutes: { amp: 1.35, spec: 1.2, ao: 0.26 }, shingle: { amp: 1.0, spec: 1.7, ao: 0.18 }, fishscale: { amp: 0.85, spec: 2.0, ao: 0.14 },
  feathers: { amp: 1.0, spec: 0.9, ao: 0.2 }, fur: { amp: 0.95, spec: 0.55, ao: 0.2 }, wool: { amp: 1.2, spec: 0.4, ao: 0.26 }, hide: { amp: 1.15, spec: 0.8, ao: 0.24 },
  wet: { amp: 0.35, spec: 2.4, ao: 0.06 }, warts: { amp: 0.9, spec: 1.9, ao: 0.14 }, chitin: { amp: 0.5, spec: 2.6, ao: 0.1 }, bark: { amp: 1.2, spec: 0.5, ao: 0.26 },
  leaf: { amp: 0.6, spec: 1.1, ao: 0.12 }, fungus: { amp: 0.55, spec: 0.9, ao: 0.12 }, none: { amp: 0, spec: 1.6, ao: 0 },
};
const BY_PLAN: Record<string, Skin> = {
  theropod: 'scales', sauropod: 'scales', ornithopod: 'scales', quadDino: 'scales', biped: 'scales', sauro: 'scales', horned: 'scales', plated: 'scales', crawler: 'scales', sprawler: 'scales',
  croc: 'scutes', snake: 'shingle', ptero: 'fur', beast: 'fur', mammal: 'fur', kangaroo: 'fur', bat: 'fur', elephant: 'hide', fowl: 'feathers', bird: 'feathers', pterosaur: 'fur',
  sea: 'wet', shark: 'wet', fish: 'fishscale', marine: 'scales', glyptodont: 'scutes', arthropod: 'chitin', plant: 'bark', squid: 'wet',
};
const BY_ID: Record<string, Skin> = {
  // smooth-skinned swimmers
  'blue-whale': 'wet', 'humpback-whale': 'wet', 'sperm-whale': 'hide', narwhal: 'wet', 'manta-ray': 'wet', hammerhead: 'wet', swordfish: 'wet', dolphin: 'wet', orca: 'wet', octopus: 'warts', 'giant-squid': 'wet', 'colossal-squid': 'wet',
  'electric-eel': 'wet', axolotl: 'wet', bullfrog: 'warts', walrus: 'hide', dunkleosteus: 'scutes', bothriolepis: 'scutes', cephalaspis: 'scutes', pikaia: 'wet', haikouichthys: 'wet',
  tiktaalik: 'fishscale', acanthostega: 'wet', ichthyostega: 'wet', eryops: 'warts', diplocaulus: 'wet', mastodonsaurus: 'warts', crassigyrinus: 'wet', amphibamus: 'wet', proterogyrinus: 'wet',
  // fur, feathers and scales among the one-off drawings
  'grey-squirrel': 'fur', rabbit: 'fur', koala: 'wool', platypus: 'fur', sloth: 'wool', 'giant-panda': 'fur', 'great-horned-owl': 'feathers', 'emperor-penguin': 'feathers', chameleon: 'scales',
  piranha: 'fishscale', clownfish: 'fishscale', seahorse: 'scutes', 'moon-jellyfish': 'none', 'lions-mane-jellyfish': 'none', 'box-jellyfish': 'none',
  'horseshoe-crab': 'chitin', 'garden-spider': 'chitin', tarantula: 'fur', 'spider-crab': 'chitin', 'honey-bee': 'fur', 'giant-hornet': 'chitin', monarch: 'leaf', firefly: 'chitin', ladybird: 'chitin', 'praying-mantis': 'chitin', 'stag-beetle': 'chitin', 'hercules-beetle': 'chitin',
  // thick-skinned giants and woolly coats
  'white-rhino': 'hide', hippopotamus: 'hide', uintatherium: 'hide', moeritherium: 'hide', paraceratherium: 'hide', megacerops: 'hide', 'cape-buffalo': 'hide', coelodonta: 'wool', megatherium: 'wool', elasmotherium: 'wool',
  gigantopithecus: 'wool', wolverine: 'wool', mammuthus: 'wool', mammut: 'wool', bison: 'wool', 'american-bison': 'wool', 'polar-bear': 'wool', 'cave-bear': 'wool', 'brown-bear': 'wool', arctodus: 'wool', gorilla: 'wool', camel: 'wool',
  lystrosaurus: 'hide', placerias: 'hide', moschops: 'hide', cotylorhynchus: 'hide', estemmenosuchus: 'hide', cynognathus: 'fur', ambulocetus: 'fur', basilosaurus: 'wet',
  ankylosaurus: 'scutes', gargoyleosaurus: 'scutes', desmatosuchus: 'scutes', scutosaurus: 'scutes', postosuchus: 'scutes', 'komodo-dragon': 'scales', varanus: 'scales', diplocynodon: 'scutes',
  // fungi
  'death-cap': 'fungus', 'zombie-ant-fungus': 'fungus', 'fly-agaric': 'fungus', morel: 'fungus', chanterelle: 'fungus', 'honey-fungus': 'fungus', 'button-mushroom': 'fungus', 'giant-puffball': 'fungus', 'turkey-tail': 'fungus', 'ghost-fungus': 'fungus', prototaxites: 'fungus',
  // plants
  bamboo: 'leaf', baobab: 'bark', saguaro: 'leaf', 'giant-sequoia': 'bark', 'coast-redwood': 'bark', 'corpse-flower': 'leaf', 'sago-cycad': 'bark', dandelion: 'leaf', ginkgo: 'bark', 'venus-flytrap': 'leaf', 'pitcher-plant': 'leaf',
  'giant-kelp': 'wet', 'giant-water-lily': 'leaf', 'sphagnum-moss': 'fungus', 'english-oak': 'bark', 'strangler-fig': 'bark', 'coconut-palm': 'bark', 'dog-rose': 'leaf', sunflower: 'leaf', rafflesia: 'warts', 'monkey-puzzle': 'bark', 'dragon-blood-tree': 'bark',
  vauxia: 'fungus', rhynia: 'leaf', cooksonia: 'leaf', archaeanthus: 'leaf', glossopteris: 'leaf', horsetail: 'leaf', calamites: 'bark',
};
/** What covers this organism. Feathered dinosaurs get feathers, bare-skinned mammals get hide. */
export function skinOf(id: string): Skin {
  if (BY_ID[id]) return BY_ID[id];
  const s = (SPEC as Record<string, any>)[id]; if (!s) return 'none';
  if (s.fea || s.feathers) return 'feathers';
  if (s.fur === 'none') return 'hide';
  if (s.fur === 'woolly') return 'wool';
  if (s.p === 'arthropod' && (s.kind === 'worm' || s.kind === 'lobopod' || s.kind === 'tully' || s.kind === 'opabinia')) return 'wet';
  return BY_PLAN[s.p] ?? 'none';
}

const hash = (ix: number, iy: number, sd: number) => { let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(sd, 2246822519)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sm = (t: number) => t * t * (3 - 2 * t), clamp = (v: number) => v < 0 ? 0 : v > 1 ? 1 : v;
function noise(x: number, y: number, sd: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = sm(x - ix), fy = sm(y - iy);
  const a = hash(ix, iy, sd), b = hash(ix + 1, iy, sd), c = hash(ix, iy + 1, sd), d = hash(ix + 1, iy + 1, sd);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
/** Nearest and second nearest scattered points: [F1, F2, random number of the nearest cell], distances in cells. */
function cells(x: number, y: number, jit: number, sd: number, out: number[]) {
  const ix = Math.floor(x), iy = Math.floor(y); let f1 = 9, f2 = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = ix + i, cy = iy + j, px = cx + 0.5 + (hash(cx, cy, sd) - 0.5) * jit, py = cy + 0.5 + (hash(cx, cy, sd + 7) - 0.5) * jit, d = Math.hypot(px - x, py - y);
    if (d < f1) { f2 = f1; f1 = d; id = hash(cx, cy, sd + 13); } else if (d < f2) f2 = d;
  }
  out[0] = f1; out[1] = f2; out[2] = id;
}
/** Overlapping rows (snake scales, fish scales, feathers): each one rises toward its free edge, then drops onto the next row. */
function shingle(u: number, v: number, barbs: number) {
  const row = Math.floor(v), uu = u + (row & 1) * 0.5, fu = uu - Math.floor(uu) - 0.5, fv = v - row;
  const edge = 1 - Math.pow(Math.abs(fu) * 2, 2.4) * 0.55, lip = fv > edge ? 0 : fv / edge; // rounded free edge
  let h = lip * (1 - Math.abs(fu) * 0.5);
  if (barbs) h = h * (1 - barbs) + barbs * (0.5 + 0.5 * Math.sin((Math.abs(fu) * 9 - fv * 7) * 2.2)) * lip + (Math.abs(fu) < 0.035 ? 0.18 * lip : 0); // barbs and a shaft
  return h;
}
/** Height (0 to 1) of the skin relief at each pixel of a w x h picture. `u` is the picture width the art is drawn for. */
export function skinRelief(kind: Skin, w: number, h: number, seed: number, grain = 1): Float32Array {
  const B = new Float32Array(w * h); if (kind === 'none') return B.fill(0.5);
  const U = w / 512 * grain, o = [0, 0, 0];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0.5;
    switch (kind) {
      case 'scales': { cells(x / (7.5 * U), y / (7.5 * U), 0.85, seed, o); const g = clamp((o[1] - o[0]) / 0.3); v = sm(g) * (0.62 + 0.38 * o[2]) * (1 - 0.25 * o[0]); break; }
      case 'scutes': { cells(x / (15 * U), y / (11 * U), 0.42, seed, o); const g = clamp((o[1] - o[0]) / 0.22); v = sm(g) * (0.55 + 0.45 * Math.max(0, 1 - o[0] * 1.7)) * (0.8 + 0.2 * o[2]) + 0.12 * noise(x / (2.5 * U), y / (2.5 * U), seed); break; }
      case 'shingle': { const a = x * 0.82 + y * 0.57, b = -x * 0.57 + y * 0.82; v = shingle(b / (8 * U), -a / (7 * U), 0); break; }
      case 'fishscale': { v = shingle(y / (8.5 * U), -x / (7.5 * U), 0); break; }
      case 'feathers': { const a = x * 0.86 - y * 0.5, b = x * 0.5 + y * 0.86; v = shingle(b / (13 * U), -a / (17 * U), 0.34); break; }
      case 'fur': { const a = x * 0.92 + y * 0.4, b = -x * 0.4 + y * 0.92; v = 0.6 * noise(a / (2.4 * U), b / (17 * U), seed) + 0.4 * noise(a / (1.3 * U) + 9, b / (9 * U), seed + 3); break; }
      case 'wool': { const wv = Math.sin(y / (9 * U) + noise(x / (22 * U), y / (22 * U), seed + 5) * 6) * 3 * U, a = (x + wv) * 0.94 + y * 0.34, b = -(x + wv) * 0.34 + y * 0.94;
        v = 0.5 * noise(a / (3 * U), b / (26 * U), seed) + 0.25 * noise(a / (1.5 * U) + 9, b / (12 * U), seed + 3) + 0.25 * noise(x / (17 * U), y / (13 * U), seed + 8); break; }
      case 'hide': { const wx = x + noise(x / (30 * U), y / (30 * U), seed + 2) * 10 * U; cells(wx / (19 * U), y / (11 * U), 0.95, seed, o); const g = clamp((o[1] - o[0]) / 0.13);
        cells(x / (6 * U), y / (5 * U), 0.9, seed + 21, o); v = sm(g) * 0.62 + 0.24 * sm(clamp((o[1] - o[0]) / 0.25)) + 0.14 * noise(x / (2.2 * U), y / (2.2 * U), seed); break; }
      case 'wet': v = 0.5 * noise(x / (9 * U), y / (5 * U), seed) + 0.5 * noise(x / (22 * U), y / (10 * U), seed + 4); break;
      case 'warts': { cells(x / (10 * U), y / (10 * U), 0.9, seed, o); v = (o[2] > 0.35 ? Math.max(0, 1 - o[0] / (0.2 + 0.22 * o[2])) : 0) * 0.8 + 0.2 * noise(x / (4 * U), y / (4 * U), seed); break; }
      case 'chitin': { cells(x / (5 * U), y / (5 * U), 0.9, seed, o); v = 1 - (o[2] > 0.6 ? Math.max(0, 1 - o[0] / 0.3) : 0) * 0.8 - 0.2 * noise(x / (14 * U), y / (14 * U), seed); break; }
      case 'bark': { const wx = x + noise(x / (26 * U), y / (40 * U), seed + 2) * 12 * U, n = noise(wx / (5 * U), y / (38 * U), seed), m = noise(wx / (2.4 * U) + 5, y / (16 * U), seed + 3);
        v = clamp(1 - Math.abs(n - 0.5) * 3.2) * 0.62 + 0.26 * m + (noise(x / (9 * U), y / (3 * U), seed + 9) > 0.8 ? -0.12 : 0.12); break; }
      case 'leaf': { const a = x * 0.6 - y * 0.8, n = Math.abs(((a / (9 * U)) % 1 + 1) % 1 - 0.5) * 2; v = 0.55 * clamp(n * 2.4) + 0.45 * noise(x / (3.4 * U), y / (3.4 * U), seed); break; }
      case 'fungus': { v = 0.55 * noise(x / (6 * U), y / (6 * U), seed) + 0.25 * noise(x / (2.4 * U), y / (2.4 * U), seed + 3) + 0.2 * Math.abs(Math.sin(x / (3.2 * U) + noise(x / (20 * U), y / (20 * U), seed) * 4)); break; }
    }
    B[y * w + x] = v;
  }
  return B;
}
