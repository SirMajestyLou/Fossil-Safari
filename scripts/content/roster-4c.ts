// 0.5.0 roster, part C: plants and fungi. They cannot walk, so in battle they stay rooted and fight with thorns, seeds, spores and poison.
// Three true life stages each (for example seedling, sapling, mature tree). Giant kelp is a brown alga, grouped with the plants and marked contested.
import { T, E } from './kit';
import type { Sp } from './types';
import { mk } from './roster-4a';

const P = ['mabberley-2017'], PB = ['taylor-2009'], FU = ['webster-weber-2007'];
const TREE = 'roots leaves', HERB = 'roots leaves', SHROOM = 'spores roots';

export const ROSTER_4C: Sp[] = [
  // ---------------- Marrow Creek (home island): plants and mushrooms everyone knows ----------------
  mk('dandelion', 'Dandelion', 'Taraxacum', 'officinale', 'officinale means used as medicine', 'flowering plant (daisy family)', 'marrow', 1, 'land', 80, 'Grows today on every continent except Antarctica', 'up to about 40 cm tall', 'a few grams', 'Makes its own food from sunlight',
    ['Plant', 'Wind'], [44, 40, 46, 60, 56, 62], 'quick', 220, ['plant', 'core'], 'herb', HERB, ['Parachute Seeds', 'Each seed floats away under its own tuft of hairs', T.entry('self', 'eva', 1)],
    ['Seed Clock', 'Wind', 'Natural', 20, 100, 20, false, [E.multi(2, 5)], 'One puff of wind carries dozens of seeds away.'], 'A dandelion seed can drift for kilometres on the wind. Its name comes from the French for "lion\'s tooth".', P),
  mk('sunflower', 'Sunflower', 'Helianthus', 'annuus', 'sun flower, yearly', 'flowering plant (daisy family)', 'marrow', 1, 'land', 80, 'Grows today worldwide as a crop; wild in North America', 'up to about 3 m tall', 'about 2 kg', 'Makes its own food from sunlight',
    ['Plant', 'Fire'], [70, 52, 56, 78, 60, 36], 'steady', 150, ['plant', 'flame'], 'herb', HERB, ['Sun Tracker', 'Young sunflowers turn to follow the sun across the sky', T.pw('Plant', 1.18)],
    ['Solar Flare', 'Fire', 'Natural', 80, 95, 15, false, null, 'A sunflower head is really hundreds of tiny flowers packed together to catch the light.'], 'A young sunflower turns its head from east to west each day to follow the sun.', P),
  mk('dog-rose', 'Wild Rose', 'Rosa', 'canina', 'rose of dogs', 'flowering plant (rose family)', 'marrow', 2, 'land', 35, 'Grows today in the hedges of Europe and western Asia', 'up to about 3 m tall', 'a few kilograms', 'Makes its own food from sunlight',
    ['Plant'], [62, 72, 66, 54, 58, 42], 'steady', 150, ['plant', 'toxin'], 'herb', HERB + ' thorns', ['Hooked Prickles', 'Curved prickles catch anything that pushes past', T.recoil(0.16)],
    ['Briar Snare', 'Plant', 'Physical', 75, 100, 15, true, [E.st('foe', { spd: -1 }, 0.3)], 'The prickles point backwards, helping the rose climb and hold on.'], 'A rose does not have true thorns but prickles, which grow from its skin and snap off cleanly.', P),
  mk('english-oak', 'Oak Tree', 'Quercus', 'robur', 'oak, strength', 'flowering plant (beech family)', 'marrow', 2, 'land', 56, 'Grows today across Europe', 'up to about 40 m tall', 'many tonnes', 'Makes its own food from sunlight',
    ['Plant', 'Titan'], [104, 84, 96, 40, 70, 16], 'slow', 60, ['plant', 'giant'], 'tree', TREE, ['Heartwood', 'Dense wood that has built ships and roofs for centuries', T.dmg('Physical', 0.86)],
    ['Acorn Rain', 'Plant', 'Natural', 22, 100, 15, false, [E.multi(2, 5)], 'A big oak can drop tens of thousands of acorns in a good year.'], 'An oak tree can live for 1,000 years and is home to hundreds of kinds of insects.', P),

  // ---------------- Cambria Shoals ----------------
  mk('giant-kelp', 'Giant Kelp', 'Macrocystis', 'pyrifera', 'large bladder, pear-bearing', 'brown alga (seaweed, not a true plant)', 'cambria', 0, 'water', 30, 'Grows today on cool rocky coasts of the Pacific and southern oceans', 'up to about 45 m long', 'tens of kilograms', 'Makes its own food from sunlight',
    ['Plant', 'Water'], [86, 54, 60, 62, 70, 40], 'steady', 120, ['plant', 'aquatic'], 'spore', 'leaves roots swims', ['Gas Floats', 'A gas-filled bulb at the base of each blade lifts it toward the light', T.tdmg('Water', 0.6)],
    ['Kelp Tangle', 'Water', 'Physical', 70, 100, 15, true, [E.st('foe', { spd: -1 }, 0.5)], 'Kelp forests are thick enough to slow waves and hide sea otters.'], 'Giant kelp can grow half a metre in a single day, making underwater forests.', P, { cont: 'Kelp is a brown alga. It looks like a plant and makes food from sunlight, but it is not a true plant.' }),

  // ---------------- Devonia Reef ----------------
  { id: 'prototaxites', cn: 'Prototaxites', g: 'Prototaxites', sp: 'loganii', mean: 'first yew', clade: 'giant land organism (long thought to be a fungus)', isl: 'devonia', hab: 'land', ma: [410, 370], fm: 'Gaspe Peninsula, Quebec, Canada', len: 'up to about 8 m tall', mass: 'unknown', diet: 'Probably fed on dead matter',
    ty: ['Fungus', 'Titan'], bs: [108, 70, 90, 60, 76, 14], gr: 'slow', cr: 45, kit: ['fungus', 'giant'], stg: 'fungus', tg: 'spores roots',
    tr: ['Tallest of Its Age', 'It towered over a world where plants were knee-high', T.low('res', 1.4, 0.5)], sig: ['Pillar Topple', 'Fungus', 'Physical', 90, 90, 10, true, null, 'C', 'Contested: its trunks reached about 8 m tall, but what kind of living thing it was is still argued.', ['hueber-2001']],
    fact: 'About 400 million years ago, Prototaxites was the tallest living thing on land, when the tallest plants were knee-high.', src: ['hueber-2001'], cont: 'Long read as a giant fungus. Some newer studies say it belongs to no living group at all.' },

  // ---------------- Coalmire: the coal forest ----------------
  { id: 'scale-tree', cn: 'Scale Tree', g: 'Lepidodendron', sp: 'aculeatum', mean: 'scale tree', clade: 'giant clubmoss', isl: 'coalmire', hab: 'land', ma: [323, 299], fm: 'Coal Measures of Europe and North America', len: 'up to about 30 m tall', mass: 'unknown, probably several tonnes', diet: 'Made its own food from sunlight',
    ty: ['Plant', 'Armor'], bs: [100, 74, 92, 44, 66, 18], gr: 'slow', cr: 60, kit: ['plant', 'giant'], stg: 'spore', tg: 'roots leaves',
    tr: ['Diamond Bark', 'Its bark was patterned with diamond-shaped leaf scars like scales', T.stat('def', 1.18)], sig: ['Coal Forest Crash', 'Plant', 'Physical', 95, 85, 10, true, null, 'F', 'These trees had little wood and often fell, piling up in swamps that later became coal.', ['taylor-2009']],
    fact: 'Much of the coal burned today is the squashed remains of scale-tree forests. They were giant relatives of tiny clubmosses.', src: ['taylor-2009'] },
  mk('horsetail', 'Horsetail', 'Equisetum', 'arvense', 'horse bristle, of the field', 'horsetail (spore plant)', 'coalmire', 0, 'land', 350, 'Grows today across the northern half of the world', 'up to about 60 cm tall', 'a few grams', 'Makes its own food from sunlight',
    ['Plant', 'Ground'], [56, 50, 70, 46, 60, 44], 'quick', 200, ['plant', 'burrow'], 'spore', HERB, ['Glass Stems', 'Its stems are stiffened with silica, the material of sand and glass', T.dmg('Physical', 0.91)],
    ['Scouring Rush', 'Ground', 'Physical', 60, 100, 20, true, [E.st('foe', { def: -1 }, 0.3)], 'People once scrubbed pots with horsetail stems because they are so gritty.'], 'Horsetails are living fossils. In the coal forests their relatives grew as tall as trees.', PB),
  mk('tree-fern', 'Tree Fern', 'Dicksonia', 'antarctica', 'named after the botanist James Dickson; southern', 'fern', 'coalmire', 0, 'land', 180, 'Grows today in the damp forests of eastern Australia and Tasmania', 'up to about 15 m tall', 'hundreds of kilograms', 'Makes its own food from sunlight',
    ['Plant'], [84, 58, 74, 56, 70, 22], 'slow', 120, ['plant', 'core'], 'spore', TREE, ['Fiddleheads', 'New fronds unroll from tight spirals', T.heal(0.07)],
    ['Frond Sweep', 'Plant', 'Physical', 70, 100, 15, true, null, 'Each frond can be more than 2 m long.'], 'Ferns have no flowers or seeds. They spread by spores, as plants did long before the dinosaurs.', P),
  mk('sphagnum-moss', 'Bog Moss', 'Sphagnum', 'palustre', 'moss of the marsh', 'moss', 'coalmire', 0, 'land', 300, 'Grows today in bogs across the northern half of the world', 'stems about 10 cm', 'almost nothing when dry', 'Makes its own food from sunlight',
    ['Plant', 'Water'], [62, 34, 58, 60, 78, 30], 'quick', 220, ['plant', 'mire'], 'spore', 'leaves', ['Living Sponge', 'It can hold about 20 times its own weight in water', T.tdmg('Fire', 0.6)],
    ['Bog Soak', 'Water', 'Natural', 60, 100, 20, false, [E.st('foe', { spd: -1 }, 0.5)], 'Bog moss turns the ground around it into sour, waterlogged peat.'], 'Bog moss builds peat bogs, which store more carbon than all the forests of the world.', P),
  mk('death-cap', 'Death Cap', 'Amanita', 'phalloides', 'phalloides refers to its shape', 'fungus (gilled mushroom)', 'coalmire', 0, 'land', 100, 'Grows today under oaks and other trees in Europe, and spread worldwide', 'cap about 10 cm across', 'about 50 g', 'Trades nutrients with tree roots',
    ['Fungus', 'Poison'], [60, 40, 54, 92, 66, 34], 'steady', 90, ['fungus', 'toxin'], 'fungus', SHROOM, ['Deadly Toxin', 'Cooking does not destroy its poison', T.pw('Poison', 1.3)],
    ['Amatoxin', 'Poison', 'Natural', 90, 95, 10, false, [E.ss('envenomed', 0.5)], 'Its poisons attack the liver, and half a cap can kill an adult.'], 'The death cap causes most of the deadly mushroom poisonings in the world. Never eat a wild mushroom you cannot name.', FU),
  mk('zombie-ant-fungus', 'Zombie-Ant Fungus', 'Ophiocordyceps', 'unilateralis', 'snake club head, one-sided', 'fungus (sac fungus)', 'coalmire', 0, 'land', 48, 'Grows today in tropical forests worldwide', 'stalk about 2 cm', 'less than a gram', 'Feeds on the ants it infects',
    ['Fungus', 'Bug'], [48, 56, 44, 86, 60, 52], 'steady', 90, ['fungus', 'arthropod'], 'fungus', 'spores', ['Puppet Master', 'It steers the ant it infects', T.sec(1.6)],
    ['Mind Spore', 'Fungus', 'Natural', 75, 100, 15, false, [E.ss('spore-sick', 0.5)], 'An infected ant climbs a plant, bites a leaf and stays there while the fungus grows from its head.'], 'This fungus makes an ant climb to just the right height before a stalk grows from the ant and rains spores below.', ['hughes-2011', 'webster-weber-2007']),

  // ---------------- Redbed Steppe ----------------
  mk('ginkgo', 'Ginkgo', 'Ginkgo', 'biloba', 'silver apricot (from Japanese), two-lobed', 'ginkgo (seed plant)', 'redbed', 0, 'land', 270, 'Grows today in city streets worldwide; wild only in China', 'up to about 35 m tall', 'several tonnes', 'Makes its own food from sunlight',
    ['Plant', 'Primordial'], [92, 62, 80, 62, 80, 22], 'slow', 75, ['plant', 'primordial'], 'tree', TREE, ['Last of Its Line', 'The only survivor of a group older than the dinosaurs', T.se(0.75)],
    ['Fan-Leaf Fall', 'Plant', 'Natural', 75, 100, 15, false, null, 'A ginkgo often drops all of its golden fan-shaped leaves in a single day.'], 'Ginkgo leaves from 200 million years ago look almost the same as today\'s. One tree can live more than 1,000 years.', PB),
  mk('sago-cycad', 'Cycad', 'Cycas', 'revoluta', 'revoluta means rolled back', 'cycad (seed plant)', 'redbed', 0, 'land', 280, 'Grows today wild in southern Japan and in gardens worldwide', 'up to about 3 m tall', 'tens of kilograms', 'Makes its own food from sunlight',
    ['Plant', 'Poison'], [78, 60, 84, 52, 66, 20], 'slow', 120, ['plant', 'toxin'], 'tree', TREE + ' thorns', ['Poison Seeds', 'Every part of the plant is poisonous', T.cs('envenomed', 0.25)],
    ['Spiny Crown', 'Plant', 'Physical', 70, 100, 15, true, null, 'Its stiff leaves end in sharp points.'], 'Cycads look like palms but are far older. Dinosaurs walked among forests of them.', PB),
  mk('saguaro', 'Saguaro Cactus', 'Carnegiea', 'gigantea', 'named after Andrew Carnegie; giant', 'flowering plant (cactus family)', 'redbed', 0, 'land', 30, 'Grows today in the Sonoran Desert of Arizona and Mexico', 'up to about 15 m tall', 'up to several tonnes when full of water', 'Makes its own food from sunlight',
    ['Plant', 'Fire'], [96, 70, 86, 40, 62, 14], 'slow', 75, ['plant', 'flame'], 'tree', TREE + ' thorns', ['Water Tank', 'Its pleated trunk swells to store rain', T.tdmg('Fire', 0.4)],
    ['Needle Wall', 'Plant', 'Physical', 80, 100, 15, true, null, 'Spines protect its stored water from thirsty animals.'], 'A saguaro can take 75 years to grow its first arm, and can live for 150 years or more.', P),

  // ---------------- Dunewater ----------------
  mk('monkey-puzzle', 'Monkey Puzzle Tree', 'Araucaria', 'araucana', 'named after the Arauco region of Chile', 'conifer', 'dunewater', 0, 'land', 200, 'Grows today in the Andes of Chile and Argentina', 'up to about 40 m tall', 'many tonnes', 'Makes its own food from sunlight',
    ['Plant', 'Armor'], [98, 78, 100, 36, 64, 16], 'slow', 75, ['plant', 'giant'], 'tree', TREE + ' thorns', ['Armoured Leaves', 'Every branch is wrapped in sharp, leathery leaves', T.recoil(0.2)],
    ['Cone Drop', 'Armor', 'Physical', 85, 90, 10, true, [E.ss('stunned', 0.2)], 'Its cones are the size of a coconut.'], 'Relatives of the monkey puzzle fed the long-necked dinosaurs. Fossil forests of them stand in Arizona as stone.', PB),
  mk('fly-agaric', 'Fly Agaric', 'Amanita', 'muscaria', 'muscaria means of flies', 'fungus (gilled mushroom)', 'dunewater', 0, 'land', 100, 'Grows today under birch and pine across the northern half of the world', 'cap up to about 20 cm across', 'about 100 g', 'Trades nutrients with tree roots',
    ['Fungus', 'Poison'], [64, 46, 56, 78, 64, 40], 'quick', 150, ['fungus', 'toxin'], 'fungus', SHROOM, ['Warning Cap', 'Bright red with white spots: a clear warning', T.hit('atk', -1, 0.3)],
    ['Dizzy Spores', 'Fungus', 'Natural', 70, 100, 15, false, [E.st('foe', { acc: -1 }, 0.5)], 'Eating it causes confusion and sickness.'], 'The red toadstool of fairy tales is real and poisonous. People once crumbled it into milk to kill flies.', FU),
  mk('morel', 'Morel', 'Morchella', 'esculenta', 'esculenta means good to eat', 'fungus (sac fungus)', 'dunewater', 0, 'land', 130, 'Grows today in woods across the northern half of the world', 'about 10 cm tall', 'about 30 g', 'Feeds on dead plant matter',
    ['Fungus', 'Ground'], [58, 48, 60, 70, 62, 44], 'quick', 150, ['fungus', 'burrow'], 'fungus', SHROOM, ['Honeycomb Cap', 'Its cap is a hollow sponge of ridges and pits', T.stat('ins', 1.1)],
    ['Spring Flush', 'Ground', 'Natural', 65, 100, 20, false, null, 'Morels appear for only a few weeks in spring, often after a forest fire.'], 'Morels are among the most prized wild mushrooms, and nobody has found an easy way to farm them.', FU),

  // ---------------- Lancebank: the first flowers ----------------
  mk('giant-water-lily', 'Giant Water Lily', 'Victoria', 'amazonica', 'named after Queen Victoria; of the Amazon', 'flowering plant (water lily family)', 'lancebank', 1, 'water', 125, 'Grows today in the still waters of the Amazon basin', 'leaves up to about 3 m across', 'several kilograms a leaf', 'Makes its own food from sunlight',
    ['Plant', 'Water'], [88, 50, 74, 62, 72, 24], 'steady', 120, ['plant', 'aquatic'], 'herb', 'leaves roots thorns swims', ['Floating Platform', 'Ribs under each leaf hold it up like a raft', T.stat('res', 1.18)],
    ['Lily Pad Slam', 'Water', 'Physical', 75, 100, 15, true, null, 'A full-grown leaf can carry the weight of a small child.'], 'Its flower opens white on the first night, traps beetles inside, then opens pink the next night to let them go.', P),
  mk('coconut-palm', 'Coconut Palm', 'Cocos', 'nucifera', 'grinning face, nut-bearing', 'flowering plant (palm family)', 'lancebank', 1, 'shore', 60, 'Grows today on tropical coasts worldwide', 'up to about 30 m tall', 'several tonnes', 'Makes its own food from sunlight',
    ['Plant', 'Wind'], [90, 74, 72, 50, 64, 26], 'slow', 90, ['plant', 'gale'], 'tree', TREE, ['Storm Bender', 'Its trunk bends in hurricanes instead of breaking', T.tdmg('Wind', 0.6)],
    ['Coconut Drop', 'Plant', 'Physical', 85, 90, 10, true, [E.ss('stunned', 0.2)], 'A ripe coconut weighs more than a kilogram and falls from up to 30 m.'], 'A coconut can float across an ocean for months and still sprout on a new beach.', P),
  mk('venus-flytrap', 'Venus Flytrap', 'Dionaea', 'muscipula', 'named after the goddess Dione; mousetrap', 'flowering plant (sundew family)', 'lancebank', 2, 'land', 65, 'Grows today wild only in the bogs of North and South Carolina, USA', 'traps about 3 cm long', 'a few grams', 'Makes its own food from sunlight, and catches insects',
    ['Plant', 'Fang'], [52, 86, 50, 58, 52, 72], 'quick', 120, ['plant', 'bite'], 'herb', 'leaves roots jaws', ['Trigger Hairs', 'The trap shuts only when two hairs are touched within seconds', T.first(1.3)],
    ['Snap Trap', 'Plant', 'Physical', 80, 100, 15, true, [E.st('foe', { spd: -1 }, 0.3)], 'The trap closes in about a tenth of a second.'], 'A Venus flytrap can count: it waits for a second touch before snapping shut, so raindrops do not fool it.', P),
  mk('corpse-flower', 'Corpse Flower', 'Amorphophallus', 'titanum', 'titanum means giant', 'flowering plant (arum family)', 'lancebank', 2, 'land', 120, 'Grows today wild only in the rainforests of Sumatra, Indonesia', 'bloom up to about 3 m tall', 'the underground stem can weigh over 100 kg', 'Makes its own food from sunlight',
    ['Plant', 'Poison'], [96, 50, 70, 84, 70, 12], 'slow', 60, ['plant', 'toxin'], 'herb', HERB, ['Rotten Smell', 'It smells of rotting meat to draw in flies and beetles', T.entry('foe', 'def', -1)],
    ['Stench Wave', 'Poison', 'Natural', 85, 95, 10, false, [E.st('foe', { atk: -1 }, 0.3)], 'The bloom heats itself to about body temperature to spread its smell.'], 'The corpse flower blooms only once every several years, for just a day or two, and smells like rotting meat.', P),

  // ---------------- Oilshale Hollow ----------------
  mk('bamboo', 'Bamboo', 'Phyllostachys', 'edulis', 'leaf spike, edible', 'flowering plant (grass family)', 'oilshale', 0, 'land', 40, 'Grows today in China and is planted worldwide', 'up to about 25 m tall', 'tens of kilograms a stem', 'Makes its own food from sunlight',
    ['Plant', 'Swift'], [70, 66, 62, 50, 58, 76], 'quick', 150, ['plant', 'swift'], 'herb', HERB, ['Fastest Grower', 'A new shoot can grow close to a metre in a day', T.stat('spd', 1.11)],
    ['Shoot Spear', 'Plant', 'Physical', 70, 100, 15, true, [E.crit], 'New shoots push up through the soil with a hard, pointed tip.'], 'Bamboo is a giant grass, and the fastest-growing plant in the world.', P),
  mk('chanterelle', 'Chanterelle', 'Cantharellus', 'cibarius', 'little cup, good as food', 'fungus (club fungus)', 'oilshale', 0, 'land', 100, 'Grows today in the forests of Europe', 'cap about 8 cm across', 'about 30 g', 'Trades nutrients with tree roots',
    ['Fungus', 'Plant'], [60, 44, 56, 72, 70, 46], 'quick', 150, ['fungus', 'plant'], 'fungus', SHROOM, ['Root Partner', 'Its threads wrap tree roots and swap minerals for sugar', T.heal(0.085)],
    ['Golden Trumpet', 'Fungus', 'Natural', 65, 100, 20, false, [E.heal(0.25)], 'Chanterelles grow only alongside living trees.'], 'A chanterelle smells faintly of apricots. It cannot live without the trees whose roots it partners with.', FU),

  // ---------------- Mammoth Steppe ----------------
  mk('giant-sequoia', 'Giant Sequoia', 'Sequoiadendron', 'giganteum', 'sequoia tree, giant', 'conifer', 'mammoth', 1, 'land', 150, 'Grows today wild only in the Sierra Nevada of California, USA', 'up to about 85 m tall', 'more than 1,000 t', 'Makes its own food from sunlight',
    ['Plant', 'Titan'], [124, 86, 100, 40, 76, 10], 'slow', 30, ['plant', 'giant'], 'tree', TREE, ['Fireproof Bark', 'Spongy bark up to 60 cm thick shrugs off forest fires', T.tdmg('Fire', 0.3)],
    ['Giant Fall', 'Titan', 'Physical', 100, 85, 10, true, null, 'The largest trunks weigh as much as ten blue whales.'], 'The giant sequoia is the largest tree on Earth by volume, and can live for more than 3,000 years.', P),
  mk('baobab', 'Baobab', 'Adansonia', 'digitata', 'named after the botanist Michel Adanson; hand-like', 'flowering plant (mallow family)', 'mammoth', 2, 'land', 30, 'Grows today on the savannas of Africa', 'trunk up to about 10 m wide', 'many tonnes', 'Makes its own food from sunlight',
    ['Plant', 'Ground'], [116, 70, 94, 46, 78, 12], 'slow', 45, ['plant', 'giant'], 'tree', TREE, ['Bottle Trunk', 'Its swollen trunk can store thousands of litres of water', T.low('def', 1.5, 0.5)],
    ['Upside-Down Roots', 'Ground', 'Natural', 80, 95, 15, false, [E.heal(0.25)], 'Bare of leaves in the dry season, its branches look like roots in the air.'], 'A baobab can live for more than 1,000 years. Elephants chew its wet wood when water is scarce.', P),
  mk('honey-fungus', 'Honey Fungus', 'Armillaria', 'ostoyae', 'armillaria means wearing a bracelet', 'fungus (gilled mushroom)', 'mammoth', 2, 'land', 100, 'Grows today in the conifer forests of North America, Europe and Asia', 'one network covers about 9 square kilometres', 'thousands of tonnes (estimate)', 'Feeds on living and dead trees',
    ['Fungus', 'Ground'], [118, 62, 70, 74, 72, 20], 'slow', 45, ['fungus', 'burrow', 'giant'], 'fungus', SHROOM, ['Humongous Fungus', 'One underground network in Oregon may be the largest living thing', T.drain(0.2)],
    ['Bootlace Spread', 'Fungus', 'Physical', 85, 95, 10, true, [E.heal(0.25)], 'Black cords like bootlaces creep through the soil from tree to tree.'], 'A single honey fungus in Oregon spreads under about 9 square kilometres of forest and is thousands of years old.', ['ferguson-2003', 'webster-weber-2007']),

  // ---------------- Marrow Creek mushrooms ----------------
  mk('button-mushroom', 'Button Mushroom', 'Agaricus', 'bisporus', 'bisporus means two-spored', 'fungus (gilled mushroom)', 'marrow', 1, 'land', 100, 'Grows today in grasslands of Europe and North America, and on farms worldwide', 'cap about 6 cm across', 'about 20 g', 'Feeds on dead plant matter',
    ['Fungus'], [56, 40, 52, 56, 60, 44], 'quick', 220, ['fungus', 'core'], 'fungus', SHROOM, ['Grows in the Dark', 'It needs no light, only compost and damp air', T.stat('res', 1.09)],
    ['Compost Feast', 'Fungus', 'Natural', 55, 100, 25, false, [E.heal(0.25)], 'It is farmed on compost in dark sheds.'], 'The white button mushroom, the brown chestnut mushroom and the big portobello are all the same species at different ages.', FU),
  mk('giant-puffball', 'Giant Puffball', 'Calvatia', 'gigantea', 'bald head, giant', 'fungus (puffball)', 'marrow', 2, 'land', 100, 'Grows today in meadows of Europe and North America', 'up to about 50 cm across or more', 'up to several kilograms', 'Feeds on dead plant matter',
    ['Fungus', 'Wind'], [88, 42, 60, 70, 66, 24], 'steady', 150, ['fungus', 'gale'], 'fungus', 'spores', ['Trillions of Spores', 'One puffball can hold several trillion spores', T.stpw(1.35)],
    ['Spore Burst', 'Wind', 'Natural', 80, 95, 15, false, [E.ss('spore-sick', 0.3)], 'A ripe puffball puffs out a brown cloud of spores when anything touches it.'], 'A giant puffball can grow as big as a football in about a week.', FU),
  mk('turkey-tail', 'Turkey Tail', 'Trametes', 'versicolor', 'versicolor means of many colours', 'fungus (bracket fungus)', 'marrow', 2, 'land', 100, 'Grows today on dead wood worldwide', 'brackets about 6 cm across', 'a few grams', 'Feeds on dead wood',
    ['Fungus', 'Armor'], [62, 46, 78, 54, 70, 30], 'quick', 190, ['fungus', 'shell'], 'fungus', 'spores armor', ['Wood Rotter', 'It breaks down the hardest part of dead wood', T.hit('def', -1, 0.25)],
    ['Bracket Stack', 'Fungus', 'Display', 0, 100, 15, false, [E.st('self', { def: 1, res: 1 })], 'It grows in overlapping shelves along fallen logs.'], 'Without wood-rotting fungi like turkey tail, dead trees would pile up and forests would choke.', FU),
];
