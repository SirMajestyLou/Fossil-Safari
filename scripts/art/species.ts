// Art spec for every round-2 species: body plan, colours [body, belly, accent], features, and body-part tags.
// Tags decide which shared moves a species can learn (for example only animals with teeth learn biting moves).
import type { Spec } from './plans-a';
import { SPEC_NEW } from './species-new';
const S = (p: string, c: [string, string, string], tg: string, o: Record<string, any> = {}): Spec => ({ p, c, tg, ...o });
const THERO = 'jaws teeth legs tail claws', SAURO = 'jaws teeth legs tail neck herb', ORNI = 'beak legs tail herb grind';

export const SPEC: Record<string, Spec> = {
  // Late Jurassic
  brachiosaurus: S('sauropod', ['#7a8a6a', '#c8c4a4', '#5a6a4a'], SAURO, { legF: 1.35, up: 0.95, neck: 1.1, arch: true, tail: 0.7, pat: 'mottle' }),
  diplodocus: S('sauropod', ['#8a7a5a', '#d8ccaa', '#6a5a3a'], SAURO, { up: 0.25, neck: 1.25, tail: 1.5, whip: true, bulk: 0.8, head: 0.9, snout: 1.3, pat: 'bands' }),
  apatosaurus: S('sauropod', ['#6a6a62', '#b8b4a0', '#4a4a44'], SAURO, { up: 0.3, neck: 0.95, neckR: 1.5, tail: 1.2, bulk: 1.15, pat: 'none' }),
  ceratosaurus: S('theropod', ['#8a5a3a', '#d8c098', '#3a2a1e'], THERO, { horn: true, brow: true, osteoderms: true, snout: 1.1, deep: 1.15, arm: 0.7, fingers: 4, pat: 'stripes' }),
  torvosaurus: S('theropod', ['#6a4a3a', '#c8ae8a', '#4a2a1e'], THERO, { bulk: 1.2, head: 1.2, snout: 1.15, arm: 0.6, pat: 'mottle' }),
  camptosaurus: S('ornithopod', ['#7a8a5a', '#d4d0a4', '#5a6a3a'], ORNI, { bulk: 1.05, quad: 0.6, thumb: true, pat: 'stripes' }),
  gargoyleosaurus: S('quadDino', ['#7a6a4a', '#c8b890', '#5a4a34'], 'beak legs tail herb armor', { armor: 'spiky', flank: true, leg: 0.75, bulk: 0.9, head: 0.85, pat: 'none' }),
  archaeopteryx: S('bird', ['#3a3a40', '#c8c4b8', '#202028'], 'jaws teeth legs feathers wings flies claws', { fly: true, boneTail: true, teethJaw: true, handClaws: true, neck: 0.5, legH: 0.8 }),
  compsognathus: S('theropod', ['#9a7a4a', '#e0d0a8', '#5a3a20'], THERO + ' feathers', { bulk: 0.7, leg: 1.05, neck: 1.2, head: 0.9, tail: 1.3, fea: 1, pat: 'stripes' }),
  rhamphorhynchus: S('pterosaur', ['#7a5a3a', '#d8c8a8', '#c8602a'], 'jaws teeth wings flies tail', { tail: 'vane', teeth: 6, head: 0.8, neck: 0.3 }),
  // Cambrian
  anomalocaris: S('arthropod', ['#c86a4a', '#e8c0a0', '#a84a30'], 'claws swims compound', { kind: 'radiodont' }),
  opabinia: S('arthropod', ['#8a7a6a', '#d0c4b4', '#a86a5a'], 'swims compound claws', { kind: 'opabinia' }),
  hallucigenia: S('arthropod', ['#c8a080', '#eadccc', '#6a5040'], 'legs claws armor', { kind: 'lobopod', spines: true }),
  wiwaxia: S('arthropod', ['#6a7a5a', '#c8ccb0', '#a8a070'], 'armor', { kind: 'wiwaxia' }),
  marrella: S('arthropod', ['#5a8aa8', '#c8dce4', '#8ac0d0'], 'legs molts shell swims', { kind: 'shrimp', headSpines: true, antennae: true, len: 0.8 }),
  olenoides: S('arthropod', ['#7a6a5a', '#c8bca8', '#9a8670'], 'legs molts shell armor', { kind: 'trilobite', antennae: true, tailSpines: true, genalSpines: true }),
  pikaia: S('fish', ['#a8b0a0', '#e0e4d8', '#7a8a7a'], 'swims tail', { headKind: 'eel', depth: 0.16, tailKind: 'eel', dorsal: 'none', pat: 'none', myomeres: true, eye: 0.7 }),
  haikouichthys: S('fish', ['#8aa0a8', '#d8e4e8', '#6a8088'], 'swims tail', { headKind: 'jawless', depth: 0.22, tailKind: 'round', dorsal: 'long', pat: 'none', myomeres: true, gillPouches: true }),
  ottoia: S('arthropod', ['#c89a7a', '#ead0bc', '#8a5a3a'], 'swims', { kind: 'worm' }),
  sidneyia: S('arthropod', ['#7a6a5a', '#c8b8a0', '#5a4a3a'], 'legs claws molts shell swims', { kind: 'shrimp', fan: true, carapace: true, antennae: true }),
  waptia: S('arthropod', ['#8ab0a0', '#d8e8e0', '#5a8070'], 'legs molts shell swims', { kind: 'shrimp', fork: true, carapace: true, antennae: true }),
  canadaspis: S('arthropod', ['#9a8a6a', '#d8ccb0', '#7a6a4a'], 'legs molts shell swims', { kind: 'shrimp', carapace: true, fan: true }),
  aysheaia: S('arthropod', ['#b08a6a', '#e0ccb4', '#8a6a4a'], 'legs claws', { kind: 'lobopod', grasp: true }),
  vauxia: S('plant', ['#c8a060', '#e8d0a0', '#8a6a3a'], 'sessile', { kind: 'sponge' }),
  leanchoilia: S('arthropod', ['#6a8ab0', '#c8d8e8', '#4a6a90'], 'legs claws molts shell swims', { kind: 'shrimp', greatClaws: true, len: 0.9 }),
  cambroraster: S('arthropod', ['#b8784a', '#e8c8a8', '#8a5a34'], 'claws swims shell', { kind: 'radiodont', dome: true, rake: true }),
  // Devonian
  dunkleosteus: S('fish', ['#5a6a7a', '#d0d8dc', '#8a8a80'], 'jaws swims tail armor', { headKind: 'armor', depth: 0.32, tailKind: 'hetero', dorsal: 'shark', blades: true, pat: 'none' }),
  tiktaalik: S('sprawler', ['#6a7a5a', '#c8c8a8', '#4a5a3a'], 'jaws teeth swims tail legs skin', { headKind: 'flat', legH: 0.4, len: 1.1, finTail: true, noClaws: true, tail: 0.9, pat: 'scales' }),
  acanthostega: S('sprawler', ['#5a7a6a', '#c0d0b8', '#3a5a4a'], 'jaws teeth swims tail legs skin', { headKind: 'flat', legH: 0.4, finTail: true, noClaws: true, bulk: 0.8, gills: true, pat: 'spots' }),
  ichthyostega: S('sprawler', ['#6a6a4a', '#c8c4a0', '#4a4a30'], 'jaws teeth swims tail legs skin', { headKind: 'flat', legH: 0.5, bulk: 1.15, finTail: true, noClaws: true, pat: 'mottle' }),
  bothriolepis: S('fish', ['#8a7a5a', '#d8ccb0', '#a8946a'], 'swims tail armor shell', { headKind: 'box', depth: 0.3, tailKind: 'hetero', dorsal: 'normal', pat: 'none' }),
  cladoselache: S('fish', ['#5a6a7a', '#e0e4e8', '#3a4a5a'], 'jaws teeth swims tail', { headKind: 'shark', depth: 0.24, tailKind: 'lunate', dorsal: 'shark', fangs: true, pat: 'none' }),
  eusthenopteron: S('fish', ['#6a7a4a', '#d0d4b0', '#5a6a3a'], 'jaws teeth swims tail fins', { depth: 0.24, tailKind: 'diphy', lobes: true, fangs: true, pat: 'scales' }),
  prototaxites: S('plant', ['#b8a888', '#e0d8c4', '#8a7a5a'], 'fungus', { kind: 'column' }),
  archaeopteris: S('plant', ['#3a6a3a', '#a8c890', '#4a7a3a'], 'plant tree', { kind: 'tree' }),
  rhynia: S('plant', ['#4a7a3a', '#a8c890', '#5a8a42'], 'plant', { kind: 'stalks' }),
  jaekelopterus: S('arthropod', ['#7a4a3a', '#d8b4a0', '#9a5a40'], 'legs claws molts shell swims', { kind: 'eurypterid', claws: true }),
  dipterus: S('fish', ['#7a6a4a', '#d8ccae', '#5a4a30'], 'jaws swims tail fins', { depth: 0.26, tailKind: 'diphy', lobes: true, dorsal: 'none', pat: 'scales' }),
  cephalaspis: S('fish', ['#7a6a5a', '#d8ccb8', '#9a8a70'], 'swims tail armor', { headKind: 'shield', depth: 0.26, tailKind: 'hetero', dorsal: 'normal', cornua: true, pat: 'scales' }),
  agoniatites: S('arthropod', ['#c8a878', '#ecdcc0', '#8a6a4a'], 'swims shell jaws armor', { kind: 'ammonoid', pat: 'bands' }),
  hyneria: S('fish', ['#5a5a3a', '#c8c4a4', '#3a3a24'], 'jaws teeth swims tail fins', { depth: 0.26, tailKind: 'diphy', lobes: true, fangs: true, len: 1.1, pat: 'scales' }),
  cooksonia: S('plant', ['#5a8a3a', '#b0d090', '#6a9a44'], 'plant', { kind: 'stalks', sporangia: 'round' }),
  // Carboniferous
  meganeura: S('arthropod', ['#3a6a6a', '#a8d0c8', '#4a8a7a'], 'legs flies wings compound', { kind: 'dragonfly' }),
  arthropleura: S('arthropod', ['#5a4a3a', '#b8a490', '#a8784a'], 'legs molts shell armor', { kind: 'millipede' }),
  pulmonoscorpius: S('arthropod', ['#4a3a2a', '#a8947a', '#6a5038'], 'legs claws molts shell venom', { kind: 'scorpion' }),
  lepidodendron: S('plant', ['#5a6a3a', '#b0b88a', '#4a7a3a'], 'plant tree', { kind: 'scaletree' }),
  calamites: S('plant', ['#4a7a3a', '#a8c890', '#5a8a42'], 'plant tree', { kind: 'horsetail' }),
  hylonomus: S('sprawler', ['#7a6a3a', '#d0c8a0', '#4a3a20'], 'jaws teeth legs tail claws', { headKind: 'lizard', legH: 0.6, bulk: 0.7, tail: 1.2, pat: 'stripes' }),
  tullimonstrum: S('arthropod', ['#9a7aa0', '#dccce0', '#6a4a70'], 'swims claws', { kind: 'tully', pat: 'none' }),
  edestus: S('fish', ['#5a6a7a', '#e0e4e8', '#3a4a5a'], 'jaws teeth swims tail', { headKind: 'shark', depth: 0.24, tailKind: 'lunate', dorsal: 'shark', scissor: true, len: 1.1, pat: 'none' }),
  akmonistion: S('fish', ['#4a5a6a', '#d0d8e0', '#6a7a8a'], 'jaws teeth swims tail', { headKind: 'shark', depth: 0.26, tailKind: 'hetero', dorsal: 'anvil', pat: 'none' }),
  proterogyrinus: S('sprawler', ['#5a6a4a', '#c0c4a0', '#3a4a30'], 'jaws teeth legs tail skin swims', { headKind: 'flat', len: 1.25, legH: 0.5, tail: 1.3, bulk: 0.85, pat: 'bands' }),
  crassigyrinus: S('sprawler', ['#4a5a5a', '#b8c4c0', '#2a3a3a'], 'jaws teeth tail skin swims', { headKind: 'croc', head: 1.2, snout: 0.75, legH: 0.25, len: 1.2, finTail: true, noClaws: true, pat: 'mottle' }),
  amphibamus: S('sprawler', ['#7a8a4a', '#d8dca8', '#4a5a2a'], 'jaws legs tail skin', { headKind: 'flat', head: 1.1, legH: 0.6, bulk: 0.7, tail: 0.7, eye: 1.4, pat: 'spots' }),
  petrolacosaurus: S('sprawler', ['#8a6a4a', '#d8c8a8', '#5a3a2a'], 'jaws teeth legs tail claws', { headKind: 'lizard', legH: 0.85, bulk: 0.7, neck: 0.45, tail: 1.4, pat: 'stripes' }),
  megarachne: S('arthropod', ['#5a4a3a', '#b8a890', '#7a6048'], 'legs claws molts shell swims', { kind: 'eurypterid' }),
  westlothiana: S('sprawler', ['#6a5a3a', '#c8bc98', '#3a2a1a'], 'jaws teeth legs tail claws', { headKind: 'lizard', legH: 0.45, len: 1.3, bulk: 0.65, tail: 1.1, pat: 'scales' }),
  archaeothyris: S('sprawler', ['#7a5a3a', '#d0bc98', '#4a3020'], 'jaws teeth legs tail claws', { headKind: 'dog', legH: 0.7, bulk: 0.8, tail: 1.1, pat: 'stripes' }),
  psaronius: S('plant', ['#3a6a3a', '#a8c890', '#4a8a3a'], 'plant tree', { kind: 'treefern' }),
  // Permian
  dimetrodon: S('sprawler', ['#8a5a3a', '#d8c09a', '#c8783a'], 'jaws teeth legs tail claws', { headKind: 'dog', sail: 'spine', sailH: 1.1, legH: 0.7, len: 1.1, pat: 'stripes' }),
  edaphosaurus: S('sprawler', ['#7a7a4a', '#d0ccaa', '#c8a04a'], 'jaws legs tail claws herb grind', { headKind: 'tiny', sail: 'cross', sailH: 0.85, legH: 0.6, bulk: 1.15, barrel: true, pat: 'spots' }),
  eryops: S('sprawler', ['#6a5a3a', '#c8b894', '#4a3a24'], 'jaws teeth legs tail skin swims', { headKind: 'flat', head: 1.35, legH: 0.6, bulk: 1.2, tail: 0.7, pat: 'mottle' }),
  diplocaulus: S('sprawler', ['#6a7a5a', '#c8d0b0', '#4a5a3a'], 'jaws legs tail skin swims', { headKind: 'boomerang', legH: 0.3, bulk: 0.8, tail: 1.1, finTail: true, noClaws: true, pat: 'spots' }),
  seymouria: S('sprawler', ['#8a6a4a', '#d8c4a4', '#5a4028'], 'jaws teeth legs tail claws', { headKind: 'flat', head: 0.9, legH: 0.75, bulk: 0.9, tail: 0.9, pat: 'mottle' }),
  cotylorhynchus: S('sprawler', ['#8a7a5a', '#d8ccb0', '#6a5a3a'], 'jaws legs tail claws herb', { headKind: 'tiny', head: 0.9, barrel: true, bulk: 1.4, legH: 0.75, tail: 0.7, pat: 'none' }),
  scutosaurus: S('sprawler', ['#8a7a5a', '#d0c4a4', '#a08a5a'], 'jaws legs tail herb armor', { headKind: 'box', knobs: true, bulk: 1.35, legH: 0.85, tail: 0.35, pat: 'none' }),
  inostrancevia: S('sprawler', ['#7a5a3a', '#d4bc98', '#4a3020'], 'jaws teeth legs tail claws sabre', { headKind: 'sabre', head: 1.15, legH: 1.05, bulk: 1.05, tail: 0.6, pat: 'stripes' }),
  moschops: S('sprawler', ['#8a6a4a', '#d4c0a0', '#5a4028'], 'jaws teeth legs tail herb', { headKind: 'box', head: 1.05, bulk: 1.35, legH: 1, tail: 0.3, pat: 'none' }),
  lystrosaurus: S('sprawler', ['#9a8a6a', '#dcd4b8', '#6a5a3a'], 'beak tusks legs tail claws herb', { headKind: 'tusk', bulk: 1.05, legH: 0.65, tail: 0.25, pat: 'none' }),
  helicoprion: S('fish', ['#6a7a8a', '#e0e4e8', '#4a5a6a'], 'jaws teeth swims tail', { headKind: 'shark', depth: 0.22, tailKind: 'lunate', dorsal: 'shark', whorl: true, len: 1.1, pat: 'none' }),
  mesosaurus: S('marine', ['#6a7a6a', '#c8d0c0', '#4a5a4a'], 'jaws teeth swims tail legs', { kind: 'meso', len: 0.9, neck: 0.2, tail: 1.2, depth: 0.6 }),
  glossopteris: S('plant', ['#3a6a3a', '#a8c890', '#5a8a4a'], 'plant tree', { kind: 'tongue' }),
  estemmenosuchus: S('sprawler', ['#7a4a3a', '#d4b49a', '#a86a40'], 'jaws teeth legs tail horns', { headKind: 'dog', horns: 'crown', head: 1.2, bulk: 1.2, legH: 0.9, tail: 0.4, pat: 'none' }),
  coelurosauravus: S('sprawler', ['#6a6a4a', '#c8c8a8', '#a87a3a'], 'jaws teeth legs tail claws glides', { headKind: 'lizard', glider: true, legH: 0.55, bulk: 0.6, tail: 1.4, pat: 'bands' }),
  diadectes: S('sprawler', ['#7a6a4a', '#d0c4a0', '#5a4a30'], 'jaws teeth legs tail herb grind', { headKind: 'box', head: 0.95, bulk: 1.2, legH: 0.7, tail: 0.8, pat: 'mottle' }),
  varanops: S('sprawler', ['#7a6040', '#d4c4a0', '#4a3a24'], 'jaws teeth legs tail claws', { headKind: 'lizard', snout: 1.1, legH: 0.8, len: 1.1, tail: 1.2, pat: 'spots' }),
  // Triassic
  coelophysis: S('theropod', ['#a87a4a', '#e8d4b0', '#6a4a2a'], THERO, { bulk: 0.75, leg: 1.05, neck: 1.4, head: 0.95, snout: 1.35, deep: 0.75, tail: 1.3, pat: 'stripes' }),
  eoraptor: S('theropod', ['#8a6a4a', '#dccca8', '#5a3e28'], THERO, { bulk: 0.75, leg: 0.95, neck: 0.95, head: 0.9, snout: 0.9, tail: 1.1, arm: 1.1, pat: 'spots' }),
  herrerasaurus: S('theropod', ['#9a5a3a', '#dcc0a0', '#5a2e1c'], THERO, { bulk: 0.95, head: 1.05, snout: 1.1, arm: 1.1, tail: 1.1, pat: 'stripes' }),
  plateosaurus: S('ornithopod', ['#8a7a4a', '#d8cca4', '#6a5a30'], 'jaws teeth legs tail claws herb neck', { neck: 1.8, head: 0.75, bulk: 1.1, thumb: true, tail: 1.2, pat: 'bands' }),
  postosuchus: S('sprawler', ['#7a4a34', '#d4b498', '#4a2a1c'], 'jaws teeth legs tail claws armor', { headKind: 'dog', head: 1.3, legH: 1.15, bulk: 1.1, tail: 1.1, scutes: true, pat: 'none' }),
  desmatosuchus: S('sprawler', ['#7a6a4a', '#d0c4a4', '#a89060'], 'jaws legs tail claws armor herb', { headKind: 'tiny', head: 1.1, scutes: true, shoulderSpikes: true, bulk: 1.2, legH: 0.75, tail: 1, pat: 'none' }),
  placerias: S('sprawler', ['#9a7a5a', '#dccab0', '#6a4a30'], 'beak tusks legs tail claws herb', { headKind: 'tusk', tusks: true, bulk: 1.4, legH: 0.8, tail: 0.25, pat: 'none' }),
  nothosaurus: S('marine', ['#5a6a6a', '#c8d0cc', '#3a4a4a'], 'jaws teeth swims tail flippers', { kind: 'notho', neck: 0.6, tail: 1.1, depth: 0.75 }),
  shonisaurus: S('marine', ['#5a6a7a', '#d0d8e0', '#3a4a5a'], 'jaws swims tail flippers', { kind: 'ichthyo', depth: 1.15, len: 1.15, tail: 0.9 }),
  tanystropheus: S('marine', ['#7a7a5a', '#d4d0b4', '#4a4a30'], 'jaws teeth swims tail legs neck', { kind: 'tany', neck: 1.15, tail: 1.1, depth: 0.65 }),
  eudimorphodon: S('pterosaur', ['#5a6a5a', '#c8d0c0', '#3a8a8a'], 'jaws teeth wings flies tail', { tail: 'vane', teeth: 8, head: 0.75 }),
  longisquama: S('sprawler', ['#8a7a5a', '#dcd0b4', '#c88a3a'], 'jaws teeth legs tail claws', { headKind: 'lizard', plumes: true, legH: 0.75, bulk: 0.55, tail: 1.2, pat: 'bands' }),
  henodus: S('marine', ['#8a7a5a', '#dcd0b4', '#6a5a3a'], 'beak swims flippers shell armor', { kind: 'placo', ridges: true }),
  cynognathus: S('mammal', ['#8a6a4a', '#d8c4a4', '#5a3e28'], 'jaws teeth legs tail claws', { headKind: 'dog', head: 1.25, fur: 'none', legH: 0.75, tail: 'long', fangs: true, pat: 'stripes', ears: 'none' }),
  mastodonsaurus: S('sprawler', ['#5a5a3a', '#c4c0a0', '#3a3a24'], 'jaws teeth legs tail skin swims', { headKind: 'flat', head: 1.6, palateFang: true, legH: 0.45, bulk: 1.2, tail: 0.8, pat: 'mottle' }),
  dicroidium: S('plant', ['#4a7a3a', '#a8c890', '#5a8a42'], 'plant tree', { kind: 'forktree' }),
  // Late Cretaceous
  tyrannosaurus: S('theropod', ['#6a4a34', '#d4b894', '#3a2618'], THERO, { bulk: 1.35, head: 1.45, snout: 0.95, deep: 1.3, arm: 0.42, fingers: 2, leg: 1.05, neck: 0.85, pat: 'mottle', eye: 0.9 }),
  triceratops: S('quadDino', ['#7a6a4a', '#d4c8a4', '#9a6a3a'], 'beak legs tail herb grind horns frill', { frill: 1.15, horns: 'tri', head: 1.35, bulk: 1.2, leg: 0.95, tail: 0.75, pat: 'mottle' }),
  ankylosaurus: S('quadDino', ['#6a6a4a', '#c8c4a0', '#8a7a50'], 'beak legs tail herb armor clubtail', { armor: 'spiky', club: true, flank: true, leg: 0.75, bulk: 1.25, tail: 0.9, head: 0.95, pat: 'none' }),
  edmontosaurus: S('ornithopod', ['#6a7a6a', '#cccfc0', '#8a5a3a'], ORNI, { bill: true, quad: 1, bulk: 1.25, head: 1.15, tail: 1.1, pat: 'bands' }),
  pachycephalosaurus: S('ornithopod', ['#7a6a4a', '#d4c8a8', '#a88a5a'], ORNI + ' horns', { dome: true, bulk: 1.05, head: 1.05, pat: 'stripes' }),
  velociraptor: S('theropod', ['#8a6a4a', '#dccca8', '#5a3a24'], THERO + ' feathers sickle', { fea: 2, sickle: true, bulk: 0.75, leg: 0.95, snout: 1.2, deep: 0.8, arm: 1.2, tail: 1.2, pat: 'stripes' }),
  parasaurolophus: S('ornithopod', ['#6a7a5a', '#d4d4b4', '#c86a3a'], ORNI + ' crest', { bill: true, tube: true, quad: 1, bulk: 1.15, tail: 1.1, pat: 'stripes' }),
  quetzalcoatlus: S('pterosaur', ['#c8c0b0', '#f0ece4', '#c85a3a'], 'jaws wings flies legs', { neck: 1, head: 1.3, crest: 'tall', span: 1.15, tail: 'none' }),
  mosasaurus: S('marine', ['#4a5a6a', '#d8dce0', '#2a3a4a'], 'jaws teeth swims tail flippers', { kind: 'mosa', len: 1.15, tail: 1.1, depth: 0.9, fluke: true }),
  elasmosaurus: S('marine', ['#5a6a5a', '#cfd6cc', '#3a4a3a'], 'jaws teeth swims tail flippers neck', { kind: 'plesio', neck: 1.4, tail: 0.6, depth: 0.95 }),
  archelon: S('marine', ['#5a6a5a', '#c8ccc0', '#4a5a4a'], 'beak swims flippers shell armor', { kind: 'turtle', ridges: true, hookBeak: true }),
  deinosuchus: S('sprawler', ['#4a5a3a', '#bcc4a0', '#3a4a2a'], 'jaws teeth legs tail claws armor swims', { headKind: 'croc', head: 1.2, snout: 1, scutes: true, legH: 0.4, len: 1.3, bulk: 1.15, tail: 1.3, pat: 'none' }),
  struthiomimus: S('theropod', ['#8a7a6a', '#e0d8c8', '#4a3a30'], 'beak legs tail claws feathers', { fea: 1, beak: true, bulk: 0.85, leg: 1.25, neck: 1.5, head: 0.6, snout: 1.2, arm: 1.2, tail: 1.1 }),
  didelphodon: S('mammal', ['#6a5a4a', '#c8b8a4', '#3a2e24'], 'jaws teeth legs tail claws fur', { headKind: 'opossum', head: 1.2, legH: 0.6, bulk: 0.8, tail: 'thin', fangs: true, ears: 'round' }),
  pteranodon: S('pterosaur', ['#d8d0c0', '#f4f0e8', '#c8603a'], 'beak wings flies', { crest: 'back', head: 1.25, span: 1.15, neck: 0.5, tail: 'none' }),
  archaeanthus: S('plant', ['#3a6a3a', '#a8c890', '#4a7a3a'], 'plant tree', { kind: 'flower' }),
  // Eocene
  gastornis: S('bird', ['#4a3e34', '#a89a88', '#2a221c'], 'beak legs feathers', { beak: 'massive', head: 1.35, neck: 0.55, legH: 1, bulk: 1.3 }),
  darwinius: S('mammal', ['#7a5a3a', '#d8c4a0', '#4a3424'], 'jaws teeth legs tail fur herb', { headKind: 'primate', legH: 0.8, bulk: 0.7, tail: 'long', ears: 'round', iris: '#a86a20' }),
  eurotamandua: S('mammal', ['#8a7a5a', '#d8ccb0', '#5a4a30'], 'jaws legs tail claws fur', { headKind: 'anteater', bigClaws: true, legH: 0.7, bulk: 0.9, tail: 'long', ears: 'none', pat: 'bands' }),
  propalaeotherium: S('mammal', ['#7a5a3a', '#d4c0a0', '#4a3424'], 'jaws teeth legs tail fur herb grind', { headKind: 'horse', legH: 1.05, bulk: 0.8, tail: 'short', ears: 'pointy', pat: 'spots' }),
  ailuravus: S('mammal', ['#8a6a4a', '#dccaa8', '#5a4028'], 'jaws teeth legs tail claws fur herb', { headKind: 'rodent', legH: 0.65, bulk: 0.75, tail: 'bushy', ears: 'round' }),
  icaronycteris: S('bat', ['#6a5040', '#b8a08a', '#3a2a20'], 'jaws teeth wings flies fur claws', { thumbs: true }),
  knightia: S('fish', ['#8aa0b0', '#eef2f4', '#5a7080'], 'jaws swims tail', { depth: 0.3, tailKind: 'fork', dorsal: 'normal', len: 0.8, pat: 'scales' }),
  diplomystus: S('fish', ['#7a8a9a', '#e4e8ec', '#4a5a6a'], 'jaws teeth swims tail', { depth: 0.42, tailKind: 'fork', dorsal: 'normal', pat: 'scales' }),
  uintatherium: S('mammal', ['#6a5a4a', '#c4b8a4', '#4a3a2a'], 'jaws teeth legs tail herb horns tusks', { headKind: 'uinta', horns: 'knobs', sabre: true, legW: 1.3, legH: 0.9, bulk: 1.35, tail: 'short', fur: 'none', ears: 'pointy' }),
  basilosaurus: S('marine', ['#5a6a7a', '#d8dce0', '#3a4a5a'], 'jaws teeth swims tail flippers', { kind: 'whale', len: 1.4, tail: 1.3, depth: 0.7, hindLegs: true }),
  pakicetus: S('mammal', ['#8a6a4a', '#d8c4a4', '#5a4028'], 'jaws teeth legs tail fur swims', { headKind: 'dog', snout: 1.2, legH: 0.85, bulk: 0.8, tail: 'long', ears: 'pointy', fangs: true }),
  andrewsarchus: S('mammal', ['#5a4a3a', '#b8a890', '#3a2a1e'], 'jaws teeth legs tail fur', { headKind: 'dog', head: 1.5, legH: 0.85, bulk: 1.15, tail: 'long', ears: 'round', fangs: true }),
  diplocynodon: S('sprawler', ['#5a6040', '#c4c8a8', '#3a4028'], 'jaws teeth legs tail claws armor swims', { headKind: 'croc', head: 0.9, scutes: true, legH: 0.4, len: 1.1, tail: 1.2, pat: 'bands' }),
  titanomyrma: S('arthropod', ['#4a2e20', '#9a7058', '#6a4430'], 'legs venom wings flies jaws', { kind: 'ant' }),
  nypa: S('plant', ['#4a7a3a', '#a8c890', '#4a8a3a'], 'plant', { kind: 'palm' }),
  onychonycteris: S('bat', ['#5a4436', '#a8907a', '#2e221a'], 'jaws teeth wings flies fur claws', { thumbs: true, allClaws: true }),
  // Pleistocene
  mammuthus: S('mammal', ['#6a4a30', '#a8885e', '#4a3220'], 'jaws legs tail fur herb grind tusks', { headKind: 'elephant', trunk: 1.2, tusks: 1.2, fur: 'woolly', legW: 1.4, legH: 1.05, bulk: 1.45, hump: true, tail: 'short', ears: 'none', headUp: 2 }),
  coelodonta: S('mammal', ['#6a5034', '#b09670', '#4a3420'], 'jaws legs tail fur herb grind horns', { headKind: 'rhino', horns: 'nose', hornLean: 1.4, fur: 'woolly', legW: 1.15, legH: 0.8, bulk: 1.35, hump: true, tail: 'short', ears: 'pointy', headUp: -6 }),
  smilodon: S('mammal', ['#a8844a', '#e4d0a8', '#6a5030'], 'jaws teeth legs tail claws fur sabre', { headKind: 'cat', sabre: true, legH: 0.95, bulk: 1.2, tail: 'short', ears: 'round', pat: 'spots' }),
  megatherium: S('mammal', ['#6a5034', '#b4986e', '#4a3420'], 'jaws teeth legs tail claws fur herb', { headKind: 'sloth', bigClaws: true, plantigrade: true, legH: 0.95, bulk: 1.5, tail: 'long', ears: 'none', fur: 'woolly' }),
  glyptodon: S('mammal', ['#5a4a3a', '#b8a890', '#8a7458'], 'jaws teeth legs tail herb grind shell armor', { headKind: 'wombat', shell: true, tail: 'stub', legW: 1.2, legH: 0.5, bulk: 1.3, fur: 'none', ears: 'round' }),
  megaloceros: S('mammal', ['#8a6440', '#dcc4a0', '#5a4028'], 'jaws teeth legs tail fur herb grind horns', { headKind: 'deer', antlers: true, hoof: true, legH: 1.25, bulk: 1, neck: 0.7, tail: 'short', ears: 'pointy', hump: true }),
  aenocyon: S('mammal', ['#7a6a5a', '#d8ccbc', '#4a4038'], 'jaws teeth legs tail claws fur canid', { headKind: 'dog', legH: 1.05, bulk: 0.95, tail: 'bushy', ears: 'pointy', fangs: true, iris: '#d0a030' }),
  arctodus: S('mammal', ['#5a3e2a', '#a8865e', '#3a2618'], 'jaws teeth legs claws fur', { headKind: 'bear', head: 1.05, legH: 1.25, bulk: 1.25, plantigrade: true, tail: 'none', ears: 'round', hump: true }),
  diprotodon: S('mammal', ['#6a5444', '#b8a48c', '#4a3828'], 'jaws teeth legs claws fur herb grind', { headKind: 'wombat', head: 1.25, legW: 1.3, plantigrade: true, legH: 0.85, bulk: 1.45, tail: 'none', ears: 'round' }),
  thylacoleo: S('mammal', ['#8a6a44', '#dcc8a4', '#4a3420'], 'jaws teeth legs tail claws fur', { headKind: 'cat', head: 1.15, legH: 0.85, bulk: 1.05, tail: 'long', ears: 'round', pat: 'stripes', bigClaws: true }),
  varanus: S('sprawler', ['#6a5a3a', '#c8bc98', '#4a3a24'], 'jaws teeth legs tail claws venom', { headKind: 'lizard', head: 1.2, legH: 0.55, len: 1.25, bulk: 1.15, tail: 1.3, scaled: true, pat: 'spots' }),
  dinornis: S('bird', ['#6a4e34', '#b89a74', '#4a3420'], 'beak legs feathers', { beak: 'straight', neck: 1.1, legH: 1.35, bulk: 1.2, head: 0.8 }),
  castoroides: S('mammal', ['#6a4a30', '#b8966c', '#3a2a1c'], 'jaws teeth legs tail claws fur herb swims', { headKind: 'beaver', legH: 0.55, bulk: 1.15, tail: 'flat', ears: 'round' }),
  teratornis: S('bird', ['#2e2a28', '#8a8278', '#1a1614'], 'beak legs feathers wings flies', { fly: true, beak: 'hook', bareHead: true, neck: 0.5, legH: 0.8, bulk: 1 }),
  macrauchenia: S('mammal', ['#8a6a4a', '#dcc8a8', '#5a4028'], 'jaws teeth legs tail fur herb grind', { headKind: 'horse', trunk: 0.5, legH: 1.3, neck: 1.1, bulk: 1, hoof: true, tail: 'short', ears: 'pointy' }),
  panthera: S('mammal', ['#c8a878', '#f0e4cc', '#8a6a44'], 'jaws teeth legs tail claws fur', { headKind: 'cat', legH: 1, bulk: 1.1, tail: 'long', ears: 'round', fangs: true, pat: 'none' }),
};

// ---------------------------------------------------------------- 0.3.0 roster: mammals, crocodilians and snakes on the newer body plans
const N = (p: string, c: [string, string, string], o: Record<string, any> = {}): Spec => ({ p, c, ...o });
/** body-part tags of the rows written before the 0.3.0 art pass (kept so scripts/content keeps working until tags live in the content files) */
const OLD_TG: Record<string, string | undefined> = Object.fromEntries(Object.entries(SPEC).map(([k, v]) => [k, v.tg]));
Object.assign(SPEC, {
  // elephants and relatives
  mammuthus: N('elephant', ['#7a4e2a', '#8e6a44', '#4a3020'], { fur: 'woolly', L: 31, hipH: 35, shH: 44, hump: 3.5, depth: 27, dome: 1.3, headY: -3.5, ear: 0.62, tusk: 'mammoth', tuskL: 0.9, shag: 11, trunk: 0.94, hs: 1.08, legW: 5.8 }),
  mammut: N('elephant', ['#6a5440', '#86705a', '#463628'], { fur: 'woolly', L: 33, hipH: 32, shH: 34, depth: 20, dome: 0.78, ear: 0.85, tusk: 'mastodon', tuskL: 0.84, shag: 2.6, trunk: 0.78, topknot: false, legW: 4.5 , hs: 1.2 }),
  palaeoloxodon: N('elephant', ['#8c8678', '#a39c8c', '#5e584e'], { fur: 'none', L: 26, hipH: 40, shH: 45, depth: 21, dome: 1.12, twinDome: true, headY: -2, ear: 1.3, tusk: 'straight', tuskL: 1.08, trunk: 1.02, legW: 4.2 , hs: 1.1 }),
  deinotherium: N('elephant', ['#7e7468', '#9a9084', '#544c44'], { fur: 'none', L: 27, hipH: 40, shH: 44, depth: 20, dome: 0.74, ear: 1.1, tusk: 'down', tuskL: 1, trunk: 0.92, legW: 4.1 , hs: 1.08 }),
  platybelodon: N('elephant', ['#84786a', '#a09484', '#584e44'], { fur: 'none', L: 31, hipH: 33, shH: 35, depth: 20, dome: 0.8, ear: 1.0, tusk: 'short', tuskL: 0.9, shovel: true, trunkPts: [[9.4, -0.6, 3.6], [14, 5, 3.3], [20, 10.6, 2.8], [27, 13.6, 2.2], [30, 16.4, 1.6]], trunk: 1 , hs: 1.12 }),
  moeritherium: N('beast', ['#7e7466', '#a89e8e', '#544c42'], { head: 'tapir', fur: 'none', L: 36, hipH: 20, shH: 20, depth: 15.5, legs: 'pillar', legW: 2.5, neck: 5, neckA: 0.15, neckW: 6, tail: 'short', tusklets: true, hs: 0.95, earK: 0.9 }),
  // cats
  smilodon: N('beast', ['#b48a50', '#ead8b2', '#6a4a28'], { head: 'cat', hs: 1.16, sabre: 8.6, L: 27, hipH: 30, shH: 35, depth: 14.5, belly: 11.5, legW: 3.5, foreK: 1.28, neck: 8.5, neckA: 0.42, neckW: 6, tail: 'short', tailL: 0.9, pat: 'spots', claws: 0.6, iris: '#b8c048' }),
  homotherium: N('beast', ['#a48c64', '#e2d4b4', '#5e4c34'], { head: 'lion', hs: 1.02, sabre: 4.4, sabreW: 1.35, L: 26, hipH: 30, shH: 37, depth: 14, belly: 10.5, legW: 2.9, foreK: 1.1, neck: 10, neckA: 0.5, neckW: 5.2, tail: 'short', tailL: 1, claws: 0.5, iris: '#c8b048' }),
  panthera: N('beast', ['#caa878', '#f0e4c8', '#8a6a44'], { head: 'lion', hs: 1.12, fangs: true, L: 31, hipH: 32, shH: 34, depth: 14.5, belly: 11, legW: 3.1, foreK: 1.15, neck: 9, neckA: 0.5, neckW: 6, tail: 'tuft', tailL: 1.2, iris: '#c8a038' }),
  thylacoleo: N('beast', ['#8e6e48', '#e0ccaa', '#4a3420'], { head: 'cat', hs: 1.12, fangs: true, L: 28, hipH: 27, shH: 29, depth: 14.5, legW: 3.4, foreK: 1.25, neck: 7, neckA: 0.4, neckW: 6, tail: 'long', tailL: 0.9, pat: 'stripes', claws: 1.1 }),
  // bears
  'polar-bear': N('beast', ['#ece6d2', '#fbf8ee', '#cdc4ac'], { head: 'polar', hs: 0.98, nose: '#1c1818', L: 32, hipH: 32, shH: 29.5, sag: -0.6, depth: 17.5, legs: 'planti', legW: 3.9, neck: 12, neckA: 0.28, neckW: 6.2, tail: 'short', tailL: 0.5, claws: 0.8, iris: '#3a2a1c', earK: 0.9 }),
  'cave-bear': N('beast', ['#74502e', '#9a7a52', '#4a3018'], { head: 'cave', hs: 1.1, L: 29, hipH: 28, shH: 31, hump: 2.8, depth: 19, legs: 'planti', legW: 4.3, neck: 7, neckA: 0.2, neckW: 7.2, tail: 'short', tailL: 0.4, claws: 1, iris: '#6a4018' }),
  arctodus: N('beast', ['#5c4028', '#8a6c4a', '#3a2616'], { head: 'shortface', hs: 1.0, L: 27, hipH: 34, shH: 36, depth: 16.5, legs: 'planti', legW: 3.4, neck: 8, neckA: 0.5, neckW: 6.4, tail: 'short', tailL: 0.4, claws: 0.9, iris: '#7a4a1c' }),
  // rhinos and other big browsers
  coelodonta: N('beast', ['#7c5a36', '#9c7c56', '#4c3420'], { head: 'rhino', horns: 'woolly', fur: 'woolly', shag: 4, L: 31, hipH: 28, shH: 30, hump: 4.5, depth: 19.5, legs: 'pillar', legW: 3.3, neck: 6, neckA: -0.3, neckW: 7.6, tail: 'tuft', tailL: 0.7, hs: 1.02 }),
  elasmotherium: N('beast', ['#6e5c48', '#8e7c66', '#44382c'], { head: 'rhino', horns: 'unicorn', fur: 'woolly', shag: 2.4, L: 33, hipH: 31, shH: 34, hump: 5, depth: 20, legs: 'pillar', legW: 3.5, neck: 6.5, neckA: -0.2, neckW: 7.8, tail: 'tuft', tailL: 0.7, hs: 1.05 }),
  paraceratherium: N('beast', ['#8e8674', '#aaa290', '#5c5648'], { head: 'horse', hs: 1.12, ears: 'tube', fur: 'none', L: 29, hipH: 40, shH: 44, depth: 19, legs: 'pillar', legW: 3.3, neck: 21, neckA: 0.82, neckW: 5.4, tail: 'tuft', tailL: 0.9 }),
  megacerops: N('beast', ['#766a5c', '#948878', '#4a4238'], { head: 'bronto', horns: 'y', fur: 'none', L: 32, hipH: 31, shH: 35, hump: 4.5, depth: 20.5, legs: 'pillar', legW: 3.6, neck: 6, neckA: -0.12, neckW: 7.6, tail: 'tuft', tailL: 0.7 }),
  uintatherium: N('beast', ['#6e6052', '#90826e', '#463c32'], { head: 'uinta', horns: 'knobs', sabre: 5.2, fur: 'none', L: 31, hipH: 29, shH: 30, depth: 19.5, legs: 'pillar', legW: 3.6, neck: 6.5, neckA: 0.02, neckW: 7, tail: 'tuft', tailL: 0.7 }),
  chalicotherium: N('beast', ['#7c6448', '#a88c6a', '#4e3c28'], { head: 'horse', hs: 0.92, L: 23, hipH: 26, shH: 40, depth: 16, belly: 14, legs: 'planti', legW: 3, claws: 1.3, neck: 13, neckA: 0.8, neckW: 5, tail: 'short', sag: 0 }),
  diprotodon: N('beast', ['#7c6652', '#a08a74', '#4e3e30'], { head: 'wombat', hs: 1.06, L: 32, hipH: 30, shH: 30, depth: 20.5, legs: 'planti', legW: 3.7, claws: 0.6, neck: 6, neckA: 0.08, neckW: 7.6, tail: 'short', tailL: 0.6, nose: '#3a2a26' }),
  megatherium: N('beast', ['#7c5e3c', '#9c7e58', '#4c3822'], { head: 'sloth', hs: 1.05, fur: 'woolly', shag: 3, L: 19, hipH: 25, shH: 43, depth: 20, legs: 'planti', legW: 4.4, claws: 2.8, neck: 8, neckA: 0.35, neckW: 7, tail: 'thick', tailL: 1, ears: 'none' }),
  gigantopithecus: N('beast', ['#aa5c2a', '#c8814a', '#6a3416'], { head: 'ape', hs: 1.1, face: '#4e403c', fur: 'woolly', shag: 4.5, L: 21, hipH: 26, shH: 39, depth: 19, legs: 'planti', legW: 3.6, foreK: 1.05, claws: 0, neck: 5.5, neckA: 0.5, neckW: 7.4, tail: 'none', earK: 0.8 }),
  castoroides: N('beast', ['#6c4a2e', '#96704a', '#3c2a1a'], { head: 'beaver', hs: 1.05, L: 28, hipH: 21, shH: 18.5, sag: -1.6, depth: 16, legs: 'planti', legW: 2.5, claws: 0.6, neck: 5, neckA: 0.1, neckW: 6.4, tail: 'flat', nose: '#2a1a18' }),
  // hoofed mammals
  megaloceros: N('beast', ['#8e6a44', '#dcc6a2', '#5a4028'], { head: 'deer', antlers: 1, L: 28, hipH: 33, shH: 35, hump: 2.4, depth: 14.5, belly: 11.5, legs: 'hoof', legW: 2.3, neck: 11, neckA: 0.86, neckW: 4.7, tail: 'short', tailL: 0.6, maneRidge: 0 }),
  bison: N('beast', ['#6a4e34', '#8a6c4c', '#34241a'], { head: 'bison', hs: 1.02, horns: 'bison', cape: true, beard: 4.6, hump: 7.5, L: 30, hipH: 28, shH: 32, depth: 19, belly: 13.5, legs: 'hoof', legW: 2.8, neck: 6, neckA: -0.32, neckW: 7.8, tail: 'tuft', tailL: 0.8 }),
  eohippus: N('beast', ['#8c6a44', '#dcc8a4', '#5a4028'], { head: 'horse', hs: 0.82, eyeK: 1.25, L: 24, hipH: 22.5, shH: 20.5, sag: -1.8, depth: 10.5, legs: 'hoof', legW: 1.8, neck: 8, neckA: 0.72, neckW: 3.6, tail: 'long', tailL: 0.62, pat: 'dapple' }),
  macrauchenia: N('beast', ['#927048', '#dcc8a6', '#5c4228'], { head: 'horse', hs: 0.9, trunklet: true, L: 28, hipH: 33, shH: 35, depth: 14.5, belly: 12, legs: 'hoof', legW: 2.5, neck: 18, neckA: 1.02, neckW: 4.3, tail: 'tuft', tailL: 0.8 }),
  daeodon: N('beast', ['#705a46', '#a08a70', '#42342a'], { head: 'pig', hs: 1.08, flanges: true, fangs: 1.5, hump: 6.5, maneRidge: 2.6, L: 28, hipH: 28, shH: 31, depth: 16.5, belly: 12.5, legs: 'hoof', legW: 2.5, neck: 7, neckA: 0.02, neckW: 7.4, tail: 'tuft', tailL: 0.7 }),
  andrewsarchus: N('beast', ['#6c5640', '#a89272', '#40301e'], { head: 'andrews', fangs: 1.5, L: 31, hipH: 27, shH: 29, depth: 15, belly: 11.5, legs: 'hoof', legW: 2.7, neck: 8, neckA: 0.3, neckW: 6.6, tail: 'long', tailL: 0.9, maneRidge: 1.6 }),
  // other predators
  thylacinus: N('beast', ['#b89a62', '#ecdcb8', '#4a3620'], { head: 'wolf', hs: 1.05, L: 30, hipH: 27, shH: 27.5, depth: 11.5, belly: 9, legW: 2.2, neck: 8.5, neckA: 0.45, neckW: 4.8, tail: 'long', tailL: 1.05, pat: 'stripes', earK: 0.8 }),
  aenocyon: N('beast', ['#8c7a64', '#e0d6c4', '#4c4034'], { head: 'wolf', hs: 1.08, fangs: true, L: 28, hipH: 30, shH: 31.5, depth: 12.8, belly: 9.4, legW: 2.4, neck: 9.5, neckA: 0.56, neckW: 5.2, tail: 'bushy', iris: '#d8a830', maneRidge: 1.4 }),
  hyaenodon: N('beast', ['#8c6e4c', '#dcc8a6', '#52402c'], { head: 'hyaeno', fangs: 1.5, L: 30, hipH: 27, shH: 28, depth: 12.8, belly: 10, legW: 2.6, neck: 8, neckA: 0.4, neckW: 5.6, tail: 'long', tailL: 1, earK: 0.9 }),
  ambulocetus: N('beast', ['#66584a', '#b4a690', '#3c3228'], { head: 'andrews', hs: 0.8, fangs: 1.4, ears: 'none', L: 37, hipH: 15.5, shH: 15, depth: 12.5, legs: 'planti', legW: 2.4, claws: 0.4, neck: 6, neckA: 0.12, neckW: 5.6, tail: 'thick', tailL: 1.5 }),
  cynognathus: N('beast', ['#8c6a48', '#d8c4a2', '#563c26'], { head: 'hyaeno', hs: 0.95, fangs: 1.5, earK: 0.5, L: 29, hipH: 22, shH: 23, depth: 13, legW: 2.9, neck: 6, neckA: 0.25, neckW: 6, tail: 'long', tailL: 0.7, pat: 'stripes' }),
  // pouched, shelled and scaly
  procoptodon: N('kangaroo', ['#9c7a56', '#e4d2b4', '#5c4630'], { head: 'roo', hs: 0.86, claws: 1.3 }),
  glyptodon: N('glyptodont', ['#6c5646', '#a8947c', '#8e7c60']),
  doedicurus: N('glyptodont', ['#66584a', '#a09080', '#7e7462'], { club: true }),
  titanoboa: N('snake', ['#6a6a3a', '#dccf9c', '#2e2c18'], { girth: 6 }),
  alligator: N('croc', ['#44503a', '#d2d2aa', '#2c3626'], { snout: 0.8, snoutW: 1.35, bulk: 0.95 }),
  deinosuchus: N('croc', ['#4c5a3c', '#c8caa2', '#343e28'], { snout: 0.98, snoutW: 1.45, bulk: 1.2, toothK: 1.2 }),
  sarcosuchus: N('croc', ['#6a5c40', '#d4c8a0', '#463a26'], { snout: 1.3, snoutW: 0.72, bulb: true, bulk: 1.1 }),
});

// ---------------------------------------------------------------- 0.3.0 roster: dinosaurs on the flowing-silhouette plans, plus additions on older plans
Object.assign(SPEC, {
  // big meat-eaters
  tyrannosaurus: N('biped', ['#6e543a', '#dcc6a0', '#3c2a1c'], { head: 'deep', hs: 1.1, brow: 'ridge', bulk: 1.5, leg: 30, bodyL: 17, tail: 36, neck: 8.5, neckA: 0.72, neckW: 1.4, arm: 0.42, fingers: 2, pat: 'mottle', gape: 0.16, toothL: 1.25, eyeK: 0.85 }),
  albertosaurus: N('biped', ['#7c6c5a', '#d8ccb4', '#4a3e32'], { head: 'deep', hs: 0.86, brow: 'ridge', bulk: 1.12, leg: 32, tail: 38, neck: 9.5, neckA: 0.75, neckW: 1.25, arm: 0.42, fingers: 2, pat: 'bands', gape: 0.12 }),
  allosaurus: N('biped', ['#a86c34', '#e8d2a2', '#96301c'], { head: 'std', brow: 'horn', bulk: 1.1, leg: 28, tail: 40, neck: 11, neckA: 0.85, neckW: 1.15, arm: 1, pat: 'stripes', gape: 0.14 }),
  giganotosaurus: N('biped', ['#7c7250', '#d6caa2', '#4a4228'], { head: 'std', hs: 1.24, snout: 1.08, brow: 'ridge', bulk: 1.36, leg: 29, tail: 38, neck: 9.5, neckA: 0.75, neckW: 1.3, arm: 0.66, pat: 'bands', gape: 0.14 }),
  carnotaurus: N('biped', ['#9c5238', '#e2c4a0', '#5c2a1c'], { head: 'short', hs: 1.08, brow: 'bull', bulk: 1.05, leg: 31, tail: 40, neck: 11, neckA: 0.85, neckW: 1.2, arm: 0.22, handClaw: 0.4, osteoderms: true, pat: 'mottle', gape: 0.12 }),
  ceratosaurus: N('biped', ['#8c5a3a', '#dcc29a', '#3c2a1e'], { head: 'std', nasal: true, brow: 'horn', osteoderms: true, bulk: 1.02, leg: 27, arm: 0.75, fingers: 4, pat: 'stripes', toothL: 1.3, gape: 0.14 }),
  torvosaurus: N('biped', ['#6c4c3a', '#ccb08c', '#42281c'], { head: 'std', hs: 1.12, snout: 1.12, bulk: 1.26, leg: 28, arm: 0.72, handClaw: 1.3, neckW: 1.2, pat: 'mottle', gape: 0.12 }),
  megalosaurus: N('biped', ['#6e7448', '#d2cea2', '#3e4426'], { head: 'std', bulk: 1.16, leg: 27, arm: 0.82, neckW: 1.15, pat: 'bands', gape: 0.1 }),
  yangchuanosaurus: N('biped', ['#7e8c4a', '#dcd8a6', '#b0522a'], { head: 'std', brow: 'ridge', crest: 'snout', backCrest: true, bulk: 1.1, leg: 28, arm: 0.9, pat: 'stripes', gape: 0.12 }),
  spinosaurus: N('biped', ['#687482', '#dad6c2', '#c0683a'], { head: 'long', crest: 'snout', sail: 24, tailFin: 6, bulk: 1.2, leg: 19, bodyL: 21, tail: 42, neck: 13, neckA: 0.72, neckW: 1.05, arm: 1.3, handClaw: 1.5, pat: 'bands', gape: 0.1, belly: 9 }),
  baryonyx: N('biped', ['#5c6c52', '#d2d4b4', '#34422c'], { head: 'long', hs: 0.86, crest: 'snout', bulk: 1, leg: 26, tail: 46, neck: 13, neckA: 0.8, arm: 1.35, handClaw: 2, pat: 'saddle', gape: 0.1 }),
  dilophosaurus: N('biped', ['#8c7c4c', '#e0d6aa', '#c0562e'], { head: 'slim', hs: 1.1, crest: 'twin', bulk: 0.86, leg: 28, tail: 48, neck: 15, neckA: 0.9, arm: 1.1, pat: 'spots', gape: 0.1 }),
  herrerasaurus: N('biped', ['#9c5c3c', '#dec2a2', '#5c2e1c'], { head: 'std', hs: 0.84, bulk: 0.9, leg: 27, tail: 46, arm: 1.15, pat: 'stripes', gape: 0.1 }),
  coelophysis: N('biped', ['#aa7c4c', '#ead6b2', '#6a4a2a'], { head: 'slim', hs: 0.9, snout: 1.15, bulk: 0.62, leg: 27, tail: 50, neck: 17, neckA: 0.8, neckW: 0.85, arm: 1, pat: 'stripes', gape: 0.06 }),
  eoraptor: N('biped', ['#8c6c4c', '#decea8', '#5a3e28'], { head: 'slim', hs: 0.8, bulk: 0.7, leg: 25, tail: 46, neck: 12, arm: 1.1, pat: 'spots', gape: 0.06 }),
  compsognathus: N('biped', ['#9c7c4c', '#e2d2aa', '#5a3a20'], { head: 'slim', hs: 0.74, fea: 1, bulk: 0.6, leg: 25, tail: 48, neck: 13, neckW: 0.85, arm: 1, pat: 'stripes', gape: 0.06, eyeK: 1.2 }),
  ornitholestes: N('biped', ['#7c6c4c', '#dcd0ac', '#3e5a6a'], { head: 'slim', hs: 0.84, fea: 1, bulk: 0.7, leg: 26, tail: 48, neck: 12, arm: 1.35, pat: 'bands', gape: 0.06 }),
  // raptors and other feathered dinosaurs
  velociraptor: N('biped', ['#b08c58', '#eee2c2', '#5c3c24'], { head: 'slim', hs: 0.92, fea: 2, sickle: 1, bulk: 0.68, leg: 24, tail: 46, neck: 13, neckA: 0.95, neckW: 0.9, arm: 1.15, pat: 'stripes', gape: 0.1, eyeK: 1.15 }),
  deinonychus: N('biped', ['#7c5e40', '#e2d2b2', '#4a3626'], { head: 'slim', hs: 1.02, fea: 2, sickle: 1.3, bulk: 0.86, leg: 26, tail: 46, neck: 13, arm: 1.2, pat: 'bands', gape: 0.12 }),
  utahraptor: N('biped', ['#5c4c40', '#cfc2ac', '#34281e'], { head: 'slim', hs: 1.2, fea: 2, sickle: 1.6, bulk: 1.1, leg: 27, tail: 44, neck: 12, neckW: 1.1, arm: 1.15, pat: 'saddle', gape: 0.12 }),
  microraptor: N('biped', ['#34364a', '#6a6e86', '#565c84'], { head: 'slim', hs: 0.72, fea: 2, wing: 1.4, legWing: 1, tailFan: 1.5, sickle: 0.6, bulk: 0.56, leg: 22, tail: 44, neck: 11, arm: 1.3, gape: 0.04, eyeK: 1.3, iris: '#d85030' }),
  archaeopteryx: N('biped', ['#4e4a54', '#cac6ba', '#77727e'], { head: 'slim', hs: 0.7, fea: 2, wing: 1.5, tailFan: 1.7, sickle: 0.4, bulk: 0.6, leg: 21, tail: 40, neck: 11, arm: 1.3, gape: 0.04, eyeK: 1.3 }),
  oviraptor: N('biped', ['#8c6c4c', '#e2d4b4', '#b4643a'], { head: 'parrot', crest: 'casque', fea: 2, wing: 0.9, tailFan: 1.2, bulk: 0.8, leg: 27, tail: 34, neck: 14, neckA: 1.0, neckW: 0.85, arm: 1.1, pat: 'bands' }),
  gallimimus: N('biped', ['#8c7c6a', '#e4dcca', '#4c3c30'], { head: 'beak', fea: 1, bulk: 0.86, leg: 33, tail: 42, neck: 21, neckA: 1.08, neckW: 0.75, arm: 1.2, handClaw: 0.8, eyeK: 1.2, pat: 'countershade' }),
  struthiomimus: N('biped', ['#7a6450', '#e0d2bc', '#3a2c22'], { head: 'beak', hs: 0.95, fea: 2, wing: 0.7, tailFan: 0.7, bulk: 0.82, leg: 32, tail: 40, neck: 20, neckA: 1.1, neckW: 0.75, arm: 1.15, handClaw: 0.8, eyeK: 1.2 }),
  therizinosaurus: N('biped', ['#8c7c5c', '#dcd2b2', '#4c5a3a'], { head: 'tiny', hs: 1.25, fea: 1, bulk: 1.5, belly: 11, leg: 28, bodyL: 15, tail: 30, pitch: -5, neck: 27, neckA: 1.12, neckW: 0.8, arm: 1.7, handClaw: 5.2, pat: 'bands' }),
  // plant-eaters on two legs
  plateosaurus: N('biped', ['#8c7c4c', '#dacea6', '#6a5a30'], { head: 'tiny', hs: 1.3, bulk: 1.15, leg: 27, tail: 48, neck: 23, neckA: 0.78, neckW: 0.9, arm: 1.3, handClaw: 1.4, pat: 'bands' }),
  dryosaurus: N('biped', ['#647a3a', '#c8c496', '#3a4a1e'], { head: 'orni', hs: 0.8, bulk: 0.8, leg: 27, tail: 46, neck: 12, neckA: 0.95, arm: 0.9, handClaw: 0.5, fingers: 4, pat: 'stripes', eyeK: 1.2 }),
  camptosaurus: N('biped', ['#7c8c5c', '#d6d2a6', '#5a6a3a'], { head: 'orni', bulk: 1.08, leg: 26, tail: 44, neck: 11, neckA: 0.85, arm: 1, handClaw: 0.5, fingers: 4, pat: 'bands' }),
  iguanodon: N('biped', ['#6c7c54', '#d0d2ac', '#44522e'], { head: 'orni', hs: 1.16, bulk: 1.3, leg: 27, tail: 44, neck: 11, neckA: 0.8, neckW: 1.15, arm: 1.5, handClaw: 0.6, fingers: 3, thumb: true, hoofed: true, pat: 'bands' }),
  parasaurolophus: N('biped', ['#6c7c5c', '#d6d6b6', '#c86c3c'], { head: 'duck', crest: 'tube', quad: 1, bulk: 1.2, leg: 27, tail: 44, neck: 12, neckA: 0.9, neckW: 1.1, hoofed: true, pat: 'stripes' }),
  edmontosaurus: N('biped', ['#6c7c6c', '#ced2c2', '#8c5c3c'], { head: 'duck', hs: 1.12, quad: 1, backCrest: true, bulk: 1.3, leg: 27, tail: 46, neck: 11, neckA: 0.8, neckW: 1.15, hoofed: true, pat: 'bands' }),
  maiasaura: N('biped', ['#8c7c5a', '#dcd2b2', '#5c4a30'], { head: 'duck', hs: 0.98, crest: 'snout', quad: 1, bulk: 1.16, leg: 26, tail: 44, neck: 11, neckA: 0.85, hoofed: true, pat: 'saddle' }),
  pachycephalosaurus: N('biped', ['#7c6c4c', '#d6caaa', '#b08c54'], { head: 'orni', hs: 0.98, crest: 'dome', bulk: 1, leg: 27, tail: 44, neck: 10, neckA: 0.95, neckW: 1.1, arm: 0.7, handClaw: 0.5, fingers: 4, pat: 'stripes' }),
  // sauropods
  brachiosaurus: N('sauro', ['#7c8c6c', '#cac6a6', '#5a6a4a'], { head: 'brachio', hipH: 26, shH: 36, L: 22, neck: 47, up: 1.08, bend: 0.2, tail: 34, tailDrop: 13, arch: 0, pat: 'mottle', hs: 1.15 }),
  camarasaurus: N('sauro', ['#8c7c5a', '#d6ccaa', '#5c4c34'], { head: 'box', hs: 1.2, hipH: 27, shH: 29, neck: 30, up: 0.78, neckW: 1.25, tail: 40, pat: 'bands' }),
  diplodocus: N('sauro', ['#8c7c5c', '#dacead', '#5a4a30'], { head: 'diplo', hipH: 29, shH: 26, neck: 40, up: 0.32, bend: 0.1, neckW: 0.8, tail: 50, whip: true, bulk: 0.82, tailDrop: 11, pat: 'bands', hs: 1.3 }),
  apatosaurus: N('sauro', ['#6c6c64', '#bab6a2', '#44443e'], { head: 'diplo', hipH: 31, shH: 28, neck: 34, up: 0.5, bend: 0.12, neckW: 1.28, tail: 42, whip: true, bulk: 1.02, tailDrop: 9, pat: 'countershade', hs: 1.35 }),
  brontosaurus: N('sauro', ['#76704e', '#c8c29c', '#4a4630'], { head: 'diplo', hipH: 31, shH: 28.5, neck: 35, up: 0.62, bend: 0.14, neckW: 1.36, tail: 42, whip: true, bulk: 1.0, tailDrop: 9, pat: 'saddle', hs: 1.35 }),
  mamenchisaurus: N('sauro', ['#8a8a5c', '#d8d6ac', '#5a5a38'], { head: 'box', hs: 1.15, hipH: 26, shH: 27, neck: 64, up: 0.62, bend: 0.16, neckW: 0.8, tail: 40, bulk: 0.9, pat: 'stripes' }),
  argentinosaurus: N('sauro', ['#a08c68', '#dcd0b0', '#6a5a40'], { head: 'box', hs: 1.2, hipH: 30, shH: 31, neck: 44, up: 0.6, tail: 46, bulk: 1.24, pat: 'mottle' }),
  // plates, armour and horns
  stegosaurus: N('plated', ['#647a3a', '#c8c496', '#3a4a1e'], { plates: 9, plateH: 17, plateC: '#c05a30', thago: 11, hipH: 31, shH: 20, pat: 'mottle', tail: 32 }),
  kentrosaurus: N('plated', ['#7c6c4c', '#d2c6a2', '#4c3e28'], { plates: 13, plateH: 8.5, spikesFrom: 0.56, plateC: '#8a5a3a', thago: 12, shoulderSpike: true, hipH: 28, shH: 19, pat: 'bands' }),
  ankylosaurus: N('plated', ['#6c6c4c', '#cac6a2', '#8c7c52'], { armor: true, club: true, hipH: 21, shH: 20, bulk: 1.16, tail: 34, tailUp: 3, arch: 1, neck: 8, legW: 3.5, sideSpikes: 0.9, hs: 1.05 }),
  gargoyleosaurus: N('plated', ['#7c6c4c', '#cabc94', '#5c4c36'], { armor: true, flank: 1, shoulderSpike: true, hipH: 19, shH: 18, bulk: 0.98, tail: 32, tailUp: 2, arch: 1, neck: 8, legW: 3.2 }),
  triceratops: N('horned', ['#7c6c4c', '#d6caa6', '#a06c3c'], { browHorn: 1, noseHorn: 0.6, frill: 1, bulk: 1.1, pat: 'mottle', frillSpot: '#5a2e1c' }),
  styracosaurus: N('horned', ['#8c6c4a', '#dccaa6', '#b8542c'], { frillSpikes: 6, noseHorn: 1.8, frill: 0.84, hs: 0.92, bulk: 1, pat: 'bands' }),
  protoceratops: N('horned', ['#b0926a', '#e8dcc0', '#8a6a44'], { frill: 0.88, epi: false, hs: 0.86, bulk: 0.8, hipH: 24, shH: 21, legW: 3.2, tail: 28, pat: 'bands' }),
});

Object.assign(SPEC, {
  stethacanthus: S('fish', ['#4a5a6a', '#d0d8e0', '#6a7a8a'], '', { headKind: 'shark', depth: 0.26, tailKind: 'hetero', dorsal: 'anvil', pat: 'none' }),
  otodus: S('fish', ['#5a6672', '#eef0f0', '#3a444e'], '', { headKind: 'shark', depth: 0.34, tailKind: 'lunate', dorsal: 'shark', fangs: true, len: 1.1, pat: 'none', mega: true }),
  pterodactylus: S('pterosaur', ['#8a7a5a', '#e4dcc4', '#d0a040'], '', { crest: 'snout', head: 0.95, span: 0.95, neck: 0.5, tail: 'none', teeth: 8 }),
  dimorphodon: S('pterosaur', ['#5a5a4a', '#d0ccb4', '#c8503a'], '', { head: 1.0, deepHead: true, span: 0.9, neck: 0.3, tail: 'vane', teeth: 7 }),
  ichthyosaurus: S('marine', ['#4a5a6a', '#d8dee4', '#2a3a4a'], '', { kind: 'ichthyo', depth: 1, len: 1, tail: 0.9 }),
  plesiosaurus: S('marine', ['#5a6a5a', '#d2d8cc', '#3a4a3a'], '', { kind: 'plesio', neck: 0.95, tail: 0.55, depth: 0.95 }),
  liopleurodon: S('marine', ['#3a4654', '#d8dce0', '#222c38'], '', { kind: 'plio', neck: 0.14, tail: 0.6, depth: 1.1, head: 1.5 }),
  phorusrhacos: S('bird', ['#6a5a48', '#d8ccb4', '#3a2e24'], '', { beak: 'hook', head: 1.5, neck: 1.0, legH: 1.3, bulk: 1.05 }),
});

// ---------------------------------------------------------------- 0.3.0 roster: flying reptiles, sea reptiles, whales and ground birds
Object.assign(SPEC, {
  pteranodon: N('ptero', ['#d0c8b8', '#f4f0e8', '#c8603a'], { crest: 'back', beakL: 27, beakC: '#d8cfae', span: 1.1, neck: 0.4, neckA: 0.5, tail: 'none', gape: 0.5 }),
  quetzalcoatlus: N('ptero', ['#c8c0b0', '#f0ece4', '#c85a3a'], { crest: 'tall', beakL: 26, beakC: '#d2c8a8', span: 1.05, neck: 1.0, neckA: 0.42, neckW: 0.9, tail: 'none', gape: 0.3 }),
  pterodactylus: N('ptero', ['#8a7a5a', '#e4dcc4', '#d0a040'], { crest: 'snout', beakL: 18, span: 0.92, neck: 0.5, neckA: 0.6, tail: 'none', teeth: 8, gape: 0.3 }),
  rhamphorhynchus: N('ptero', ['#7a5a3a', '#d8c8a8', '#c8602a'], { beakL: 16, span: 0.95, neck: 0.3, neckA: 0.4, tail: 'vane', teeth: 7, toothL: 1.7, gape: 0.5 }),
  dimorphodon: N('ptero', ['#5a5a4a', '#d0ccb4', '#c8503a'], { beakL: 13, deep: 1.9, beakC: '#b86a4a', span: 0.86, neck: 0.26, neckA: 0.4, tail: 'vane', teeth: 6, toothL: 1.3, gape: 0.4, hs: 1.1 }),
  eudimorphodon: N('ptero', ['#5a6a5a', '#c8d0c0', '#3a8a8a'], { beakL: 13, span: 0.86, neck: 0.3, neckA: 0.45, tail: 'vane', teeth: 9, gape: 0.4 }),
  ichthyosaurus: N('sea', ['#46586a', '#e2e6e8', '#26343f'], { head: 'slim', snout: 1.35, hs: 0.86, eyeK: 1.9, toothL: 0.7, len: 26, depth: 0.95, tail: 20, neck: 3, fluke: 'ichthyo', dorsal: 1, flip: 11, flipW: 1.4, hindK: 0.6, gape: 0.06 }),
  shonisaurus: N('sea', ['#566676', '#d6dce2', '#34424e'], { head: 'slim', snout: 1.3, hs: 0.9, eyeK: 1.5, noTeeth: true, len: 30, depth: 1.25, tail: 20, neck: 3, fluke: 'ichthyo', dorsal: 0.4, flip: 14, flipW: 0.9, hindK: 0.85, gape: 0.04 }),
  plesiosaurus: N('sea', ['#5a6c5c', '#dadfd2', '#38483a'], { head: 'slim', hs: 0.56, toothL: 1.6, len: 26, depth: 0.95, tail: 14, neck: 30, neckA: 0.36, neckW: 0.9, flip: 18, flipW: 1.1, gape: 0.1 }),
  elasmosaurus: N('sea', ['#56686a', '#d6dcd6', '#344446'], { head: 'slim', hs: 0.5, toothL: 1.8, len: 24, depth: 0.9, tail: 12, neck: 48, neckA: 0.42, neckW: 0.8, flip: 17, flipW: 1.1, gape: 0.1 }),
  liopleurodon: N('sea', ['#38465a', '#dce0e2', '#202a38'], { head: 'long', hs: 1.02, toothL: 1.5, len: 28, depth: 1.1, tail: 15, neck: 4, flip: 19, flipW: 1.25, gape: 0.14, pat: 'saddle' }),
  mosasaurus: N('sea', ['#48586a', '#dadee2', '#28384a'], { head: 'std', hs: 0.9, snout: 1.15, toothL: 1.1, len: 28, depth: 0.82, tail: 34, neck: 4, fluke: 'mosa', flip: 11, flipW: 1.4, scales: true, gape: 0.14, pat: 'bands', wave: 1.5 }),
  nothosaurus: N('sea', ['#5c6c6a', '#cad2cc', '#3a4a48'], { head: 'slim', hs: 0.74, toothL: 1.7, len: 26, depth: 0.7, tail: 30, neck: 16, neckA: 0.3, legs: true, gape: 0.1, pat: 'bands', wave: 1 }),
  tanystropheus: N('sea', ['#7c7c5c', '#d6d2b6', '#4a4a30'], { head: 'slim', hs: 0.5, toothL: 1.5, len: 20, depth: 0.6, tail: 26, neck: 50, neckA: 0.3, neckW: 0.62, legs: true, gape: 0.08, pat: 'bands' }),
  basilosaurus: N('sea', ['#5c6a78', '#dadee0', '#3a4654'], { head: 'long', hs: 0.74, len: 40, depth: 0.62, tail: 34, neck: 3, fluke: 'whale', flip: 9, flipW: 1.5, noHind: true, hindLegs: true, gape: 0.1, wave: 2.4, pat: 'countershade' }),
  phorusrhacos: N('fowl', ['#7a6850', '#dcd0b6', '#3c3026'], { beak: 'hook', hs: 1.12, leg: 30, bulk: 0.95, neck: 17, neckA: 1.22, wing: 0.55, claw: 1.3, crestF: true, iris: '#e8c040' }),
  gastornis: N('fowl', ['#4c4036', '#a89a88', '#2a221c'], { beak: 'massive', hs: 1.12, leg: 24, bulk: 1.25, neck: 12, neckA: 1.2, neckW: 1.3, wing: 0.55, tailL: 0.8 }),
  dinornis: N('fowl', ['#6c5036', '#b89a74', '#4a3420'], { beak: 'moa', hs: 0.9, leg: 32, bulk: 1.2, neck: 24, neckA: 1.3, neckW: 0.9, wing: 0, shaggy: true, tailL: 0.5, beakC: '#7a6a4a' }),
  teratornis: N('fowl', ['#2e2a28', '#6a625a', '#1a1614'], { beak: 'vulture', hs: 1.0, leg: 19, bulk: 1.1, neck: 9, neckA: 1.0, neckW: 1.2, wing: 1.6, tailL: 1.3, bareHead: '#b85a48', bareNeck: '#b85a48', ruff: '#e8e2d2', beakC: '#d8c890' }),
});

Object.assign(SPEC, {
  otodus: N('shark', ['#5c6874', '#f2f2ee', '#39434d'], { depth: 1.3, blunt: true, lunate: true, bigTeeth: true, gapeK: 1.5, eyeK: 0.9 }),
  cladoselache: N('shark', ['#5a6a7a', '#e2e6ea', '#3a4a5a'], { depth: 0.82, lunate: true, finSpines: true, noAnal: true, eyeK: 1.5, gapeK: 0.6 }),
  stethacanthus: N('shark', ['#4c5c6c', '#d2dae2', '#7a6a5a'], { depth: 0.9, anvil: true, gapeK: 0.6 }),
  helicoprion: N('shark', ['#6a7a8a', '#e2e6ea', '#4a5a6a'], { depth: 1.0, lunate: true, whorl: 1.15, noAnal: true }),
  edestus: N('shark', ['#5c6c7c', '#e2e6ea', '#3c4c5c'], { depth: 0.95, lunate: true, scissor: true }),
});

// ---------------------------------------------------------------- 0.3.0 roster: low-slung walkers (early tetrapods, amphibians, synapsids, early reptiles, big lizards)
Object.assign(SPEC, {
  tiktaalik: N('crawler', ['#6c7c5a', '#ccccaa', '#4a5a3a'], { head: 'flat', hs: 1.0, skin: 'scaly', fins: true, finTail: 1, L: 28, h: 3, bulk: 0.85, tail: 26, tailDrop: 1, neck: 4, neckA: 0.12, pat: 'mottle', gape: 0.06 }),
  acanthostega: N('crawler', ['#5a7a6a', '#c2d2ba', '#3a5a4a'], { head: 'flat', hs: 0.86, skin: 'smooth', finTail: 1.3, noClaws: true, toes: 5, L: 24, h: 3.4, bulk: 0.74, tail: 32, tailDrop: 1, legW: 2, neck: 3, neckA: 0.1, pat: 'spots', gills: true, gape: 0.06 }),
  ichthyostega: N('crawler', ['#6c6c4a', '#cac6a2', '#4a4a30'], { head: 'flat', hs: 1.02, skin: 'smooth', finTail: 0.9, noClaws: true, toes: 5, L: 25, h: 4.6, bulk: 1.05, barrel: 9.4, tail: 28, tailDrop: 2.4, legW: 2.8, neck: 3, neckA: 0.12, pat: 'mottle', gape: 0.06 }),
  crassigyrinus: N('crawler', ['#4a5a5a', '#bac6c2', '#2a3a3a'], { head: 'flat', hs: 1.3, skin: 'smooth', finTail: 1.2, noClaws: true, L: 32, h: 1.6, bulk: 0.8, tail: 34, tailDrop: 0.6, legW: 1.3, neck: 3, neckA: 0.06, pat: 'mottle', toothL: 1.5, gape: 0.12 }),
  eryops: N('crawler', ['#6c5c3c', '#cab896', '#4a3a24'], { head: 'flat', hs: 1.32, skin: 'smooth', noClaws: true, L: 26, h: 6, bulk: 1.18, tail: 22, legW: 3.2, neck: 3, neckA: 0.14, pat: 'mottle', gape: 0.1 }),
  mastodonsaurus: N('crawler', ['#5c5c3c', '#c6c2a2', '#3a3a24'], { head: 'flat', hs: 1.7, skin: 'smooth', noClaws: true, palateFang: true, finTail: 0.7, L: 28, h: 3, bulk: 1.1, tail: 24, tailDrop: 1.6, legW: 2.2, neck: 2, neckA: 0.06, pat: 'mottle', gape: 0.1 }),
  diplocaulus: N('crawler', ['#6c7c5c', '#cad2b2', '#4a5a3a'], { head: 'boomerang', skin: 'smooth', finTail: 0.9, noClaws: true, L: 24, h: 2.4, bulk: 0.72, tail: 30, tailDrop: 1, legW: 1.7, neck: 3, neckA: 0.1, pat: 'spots' }),
  hylonomus: N('crawler', ['#7c6c3c', '#d2caa2', '#4a3a20'], { head: 'slim', hs: 0.6, L: 24, h: 5, bulk: 0.62, tail: 44, legW: 1.7, toes: 5, neck: 5, neckA: 0.3, pat: 'stripes', gape: 0.06, eyeK: 1.3 }),
  varanus: N('crawler', ['#6c5c3c', '#cabe9a', '#3a2e1c'], { head: 'slim', hs: 1.0, snout: 1.1, L: 30, h: 7, bulk: 1.0, tail: 46, legW: 2.8, toes: 5, neck: 9, neckA: 0.3, neckR: 4.6, pat: 'spots', gape: 0.1 }),
  dimetrodon: N('crawler', ['#8c5c3c', '#dac29c', '#c8783a'], { head: 'short', hs: 0.92, sail: 27, sailC: '#c8703a', L: 26, h: 8, bulk: 0.95, tail: 34, legW: 2.8, toes: 5, neck: 4, neckA: 0.26, pat: 'stripes', toothL: 1.3, gape: 0.14 }),
  edaphosaurus: N('crawler', ['#7c7c4c', '#d2ceac', '#c8a04a'], { head: 'tiny', hs: 1.0, sail: 22, crossbars: true, sailC: '#b89a48', L: 27, h: 7, bulk: 1.12, barrel: 10, tail: 32, legW: 2.8, toes: 5, neck: 5, neckA: 0.2, pat: 'spots' }),
  cotylorhynchus: N('crawler', ['#8c7c5c', '#dacdb2', '#6a5a3a'], { head: 'tiny', hs: 0.86, skin: 'smooth', L: 30, h: 7.4, bulk: 1.4, barrel: 10.6, tail: 30, legW: 3.6, toes: 5, neck: 5, neckA: 0.26, neckR: 4.4, neckEnd: 2.9 }),
  inostrancevia: N('crawler', ['#7c5c3c', '#d6be9a', '#4a3020'], { head: 'std', hs: 1.02, sabre: 7.5, skin: 'smooth', L: 27, h: 14, bulk: 1.0, tail: 20, tailDrop: 9, legW: 3.1, neck: 6, neckA: 0.34, pat: 'stripes', gape: 0.08, toothL: 0.8 }),
  moschops: N('crawler', ['#8c6c4c', '#d6c2a2', '#5a4028'], { head: 'box', hs: 1.1, skin: 'smooth', L: 26, h: 12, slope: 6, bulk: 1.34, barrel: 10, tail: 12, tailDrop: 8, legW: 3.8, neck: 5, neckA: 0.4, neckR: 6 }),
  estemmenosuchus: N('crawler', ['#7c4c3c', '#d6b69c', '#a86c40'], { head: 'box', hs: 1.14, crown: true, tusks: 3.6, skin: 'smooth', L: 27, h: 12, slope: 3, bulk: 1.22, tail: 14, tailDrop: 8, legW: 3.6, neck: 5, neckA: 0.3, neckR: 5.8 }),
  scutosaurus: N('crawler', ['#8c7c5c', '#d2c6a6', '#a08c5c'], { head: 'box', hs: 1.02, cheek: true, knobs: true, skin: 'scaly', L: 26, h: 12, bulk: 1.36, barrel: 10, tail: 11, tailDrop: 8, legW: 3.9, neck: 4, neckA: 0.2, neckR: 6 }),
  lystrosaurus: N('crawler', ['#9c8c6c', '#ded6ba', '#6a5a3a'], { head: 'box', hs: 0.92, beak: true, tusks: 4, skin: 'smooth', L: 23, h: 7, bulk: 1.06, barrel: 9.4, tail: 9, tailDrop: 5, legW: 3, neck: 3, neckA: 0.14 }),
  placerias: N('crawler', ['#9c7c5c', '#deccb2', '#6a4a30'], { head: 'box', hs: 1.12, beak: true, tusks: 5, skin: 'smooth', L: 27, h: 12, bulk: 1.38, barrel: 10, tail: 11, tailDrop: 8, legW: 3.8, neck: 4, neckA: 0.2, neckR: 6 }),
  postosuchus: N('crawler', ['#7c4c36', '#d6b69a', '#4a2a1c'], { head: 'std', hs: 1.0, scutes: true, L: 27, h: 15, bulk: 1.0, tail: 40, tailDrop: 7, legW: 3, neck: 6, neckA: 0.4, pat: 'bands', gape: 0.12 }),
  desmatosuchus: N('crawler', ['#7c6c4c', '#d2c6a6', '#a89060'], { head: 'tiny', hs: 1.3, scutes: true, shoulderSpikes: true, L: 30, h: 8, bulk: 1.14, tail: 38, legW: 3, neck: 5, neckA: 0.16 }),
});

// ---------------------------------------------------------------- body-part tags
// Rows above carry no `tg`. A species keeps the tags it had before; a new species gets tags worked out from its art options.
// (The roster owns the real tags in the content files; these only keep older tooling running.)
function deriveTags(s: Spec): string {
  const t: string[] = [], add = (...a: string[]) => { for (const v of a.join(' ').split(' ')) if (v && !t.includes(v)) t.push(v); }, h = s.head ?? '';
  switch (s.p) {
    case 'biped': if (['deep', 'std', 'short', 'long', 'slim'].includes(h || 'std')) add('jaws teeth legs tail claws'); else if (h === 'orni' || h === 'duck') add('beak legs tail herb grind'); else add('beak legs tail claws', h === 'tiny' ? 'herb neck' : '');
      if (s.fea) add('feathers'); if (s.sickle) add('sickle'); if (s.crest) add('crest'); if ((s.wing ?? 0) >= 1.4) add('wings glides'); break;
    case 'sauro': add('jaws teeth legs tail neck herb'); break;
    case 'plated': add('beak legs tail herb armor', s.club ? 'clubtail' : ''); break;
    case 'horned': add('beak legs tail herb grind horns frill'); break;
    case 'beast': add('jaws teeth legs', s.tail === 'none' ? '' : 'tail', s.fur === 'none' ? '' : 'fur', ['horse', 'deer', 'bison', 'rhino', 'bronto', 'uinta', 'sloth', 'wombat', 'beaver', 'tapir', 'ape'].includes(h) ? 'herb grind' : 'claws');
      if (s.horns || s.antlers) add('horns'); if (s.sabre) add('sabre'); if (s.tusklets) add('tusks'); if (h === 'wolf') add('canid'); break;
    case 'elephant': add('jaws legs tail herb grind tusks', s.fur === 'woolly' ? 'fur' : ''); break;
    case 'kangaroo': add('jaws teeth legs tail claws fur herb'); break;
    case 'glyptodont': add('jaws teeth legs tail herb grind shell armor', s.club ? 'clubtail' : ''); break;
    case 'snake': add('jaws teeth tail'); break;
    case 'croc': add('jaws teeth legs tail claws armor swims'); break;
    case 'ptero': add(s.teeth ? 'jaws teeth' : 'beak', 'wings flies', s.tail === 'vane' ? 'tail' : ''); break;
    case 'sea': add('jaws teeth swims tail', s.legs ? 'legs' : 'flippers', (s.neck ?? 0) > 20 ? 'neck' : ''); break;
    case 'fowl': add('beak legs feathers', (s.wing ?? 1) > 1.2 ? 'wings flies' : ''); break;
    case 'shark': add('jaws teeth swims tail'); break;
    case 'crawler': add('jaws legs tail', h === 'box' || h === 'tiny' ? 'herb' : 'teeth', s.noClaws || s.fins ? '' : 'claws', s.skin === 'smooth' ? 'skin' : '', s.finTail ? 'swims' : '', s.sabre ? 'sabre' : '', s.tusks ? 'beak tusks' : '', s.scutes || s.knobs ? 'armor' : ''); break;
  }
  return t.join(' ');
}
for (const [id, s] of Object.entries(SPEC)) if (!s.tg) s.tg = OLD_TG[id] || deriveTags(s);
Object.assign(SPEC, SPEC_NEW); // 0.5.0 organisms
