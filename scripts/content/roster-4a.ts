// 0.5.0 roster, part A: mammals alive today, and the dodo. The player asked for famous, common animals alongside the fossil ones.
// Every row is a real species. Sizes are rounded figures from the standard references cited. "live" marks animals alive today (or lost in
// historical times): their `ma` is [rough age of their group in million years, 0] and the Journal shows them as living animals.
import { T, E } from './kit';
import type { Sp } from './types';
import type { TraitHook } from '../../src/core/types';

export const SOURCES_4: Record<string, string> = {
  'nowak-1999': "Nowak, R. M. (1999). Walker's Mammals of the World, 6th edition. Johns Hopkins University Press.",
  'macdonald-2009': 'Macdonald, D. W. (ed.) (2009). The Encyclopedia of Mammals. Oxford University Press.',
  'del-hoyo-1992': 'del Hoyo, J., Elliott, A. & Sargatal, J. (eds) (1992-2013). Handbook of the Birds of the World. Lynx Edicions.',
  'vitt-caldwell-2014': 'Vitt, L. J. & Caldwell, J. P. (2014). Herpetology: An Introductory Biology of Amphibians and Reptiles, 4th edition. Academic Press.',
  'helfman-2009': 'Helfman, G. S., Collette, B. B., Facey, D. E. & Bowen, B. W. (2009). The Diversity of Fishes, 2nd edition. Wiley-Blackwell.',
  'brusca-2016': 'Brusca, R. C., Moore, W. & Shuster, S. M. (2016). Invertebrates, 3rd edition. Sinauer Associates.',
  'grimaldi-engel-2005': 'Grimaldi, D. & Engel, M. S. (2005). Evolution of the Insects. Cambridge University Press.',
  'mabberley-2017': "Mabberley, D. J. (2017). Mabberley's Plant-Book, 4th edition. Cambridge University Press.",
  'taylor-2009': 'Taylor, T. N., Taylor, E. L. & Krings, M. (2009). Paleobotany: The Biology and Evolution of Fossil Plants, 2nd edition. Academic Press.',
  'webster-weber-2007': 'Webster, J. & Weber, R. (2007). Introduction to Fungi, 3rd edition. Cambridge University Press.',
  'hume-2006': 'Hume, J. P. (2006). The history of the Dodo Raphus cucullatus and the penguin of Mauritius. Historical Biology 18, 65-89.',
  'hueber-2001': 'Hueber, F. M. (2001). Rotted wood-alga-fungus: the history and life of Prototaxites Dawson 1859. Review of Palaeobotany and Palynology 116, 123-158.',
  'ferguson-2003': 'Ferguson, B. A. et al. (2003). Coarse-scale population structure of pathogenic Armillaria species in a mixed-conifer forest in the Blue Mountains of northeast Oregon. Canadian Journal of Forest Research 33, 612-623.',
  'hughes-2011': 'Hughes, D. P. et al. (2011). Behavioral mechanisms and morphological symptoms of zombie ants dying from fungal infection. BMC Ecology 11, 13.',
};

type Cat = 'Physical' | 'Natural' | 'Display';
/** Compact row builder for living species. sig = [name, type, category, power, accuracy, stamina, contact, effects, note]. */
export function mk(id: string, cn: string, g: string, sp: string, mean: string, clade: string, isl: string, tier: 0 | 1 | 2, hab: Sp['hab'], age: number, where: string, len: string, mass: string, diet: string,
  ty: string[], bs: Sp['bs'], gr: Sp['gr'], cr: number, kit: string[], stg: string, tg: string, tr: [string, string, TraitHook],
  sig: [string, string, Cat, number, number, number, boolean, any[] | null, string], fact: string, src: string[], extra: Partial<Sp> = {}): Sp {
  return { id, cn, g, sp, mean, clade, isl, ...(tier ? { tier } : {}), hab, ma: [age, 0], fm: where, len, mass, diet, ty, bs, gr, cr, kit, stg, tg, tr,
    sig: [sig[0], sig[1], sig[2], sig[3], sig[4], sig[5], sig[6], sig[7], 'F', sig[8], src], fact, src, live: 'Alive today', ...extra };
}
const M = ['nowak-1999', 'macdonald-2009'];
const CATT = 'jaws teeth legs tail claws fur paws', DOG = 'jaws teeth legs tail claws fur canid paws', HOOF = 'jaws teeth legs tail fur herb grind hooves';

export const ROSTER_4A: Sp[] = [
  // ---------------- Marrow Creek (home island): everyday animals ----------------
  mk('red-fox', 'Red Fox', 'Vulpes', 'vulpes', 'fox (Latin)', 'canid (dog family)', 'marrow', 1, 'land', 7, 'Lives today across Europe, Asia, North America and Australia', 'about 70 cm plus tail', 'about 6 kg', 'Eats almost anything',
    ['Swift'], [58, 62, 50, 58, 52, 86], 'quick', 150, ['canid', 'forage'], 'kit', DOG, ['Mouse Pounce', 'It leaps high and dives nose first onto hidden prey', T.acc(1.1)],
    ['Snow Dive', 'Swift', 'Physical', 60, 100, 20, true, [E.crit], 'Foxes listen for mice under snow or grass, then jump and dive onto them.'], 'The red fox lives across more of the world than any other wild member of the dog family.', M),
  mk('raccoon', 'Raccoon', 'Procyon', 'lotor', 'before the dog; lotor means washer', 'procyonid (raccoon family)', 'marrow', 1, 'land', 5, 'Lives today in North and Central America', 'about 60 cm plus tail', 'about 6 kg', 'Eats almost anything',
    ['Swift'], [60, 58, 54, 66, 56, 74], 'quick', 150, ['forage', 'digger'], 'kit', 'jaws teeth legs tail claws fur hands', ['Clever Paws', 'Front paws nearly as nimble as hands', T.sec(1.5)],
    ['Night Raid', 'Swift', 'Physical', 60, 100, 20, true, [E.st('foe', { def: -1 }, 0.3)], 'Raccoons are active at night and can open latches, jars and bins.'], "A raccoon's front paws are so sensitive that it can find food by touch alone.", M),
  mk('grey-squirrel', 'Grey Squirrel', 'Sciurus', 'carolinensis', 'shadow tail', 'rodent (squirrel family)', 'marrow', 1, 'land', 36, 'Lives today in eastern North America, and brought to Europe', 'about 25 cm plus tail', 'about 0.5 kg', 'Nuts, seeds and buds',
    ['Swift', 'Plant'], [48, 50, 44, 56, 50, 90], 'quick', 190, ['forage', 'swift'], 'kit', 'jaws teeth legs tail claws fur', ['Bushy Tail', 'Its tail is a balance pole, a blanket and a parachute', T.stat('spd', 1.08)],
    ['Acorn Toss', 'Plant', 'Natural', 55, 100, 25, false, null, 'Squirrels bury thousands of nuts each autumn.'], 'Squirrels plant forests by accident: the acorns they bury and forget can grow into oaks.', M),
  mk('rabbit', 'Rabbit', 'Oryctolagus', 'cuniculus', 'digging hare; cuniculus means tunnel', 'lagomorph (rabbits and hares)', 'marrow', 1, 'land', 40, 'Lives today wild in Europe; kept and released worldwide', 'about 40 cm', 'about 1.5 kg', 'Plant eater',
    ['Swift', 'Ground'], [46, 44, 42, 50, 48, 92], 'quick', 200, ['forage', 'burrow'], 'kit', 'jaws teeth legs tail fur herb', ['Wide Eyes', 'It can see almost all the way around itself', T.entry('self', 'spd', 1)],
    ['Burrow Bolt', 'Ground', 'Physical', 55, 100, 25, true, null, 'Rabbits live in shared tunnel systems called warrens.'], "A rabbit's front teeth never stop growing, so it must keep gnawing.", M),

  // ---------------- Dunewater: marsupials, the platypus and other old mammal lines ----------------
  mk('red-kangaroo', 'Red Kangaroo', 'Osphranter', 'rufus', 'rufus means red', 'marsupial (kangaroo family)', 'dunewater', 0, 'land', 15, 'Lives today in the dry inland of Australia', 'about 1.4 m plus tail', 'up to about 90 kg', 'Plant eater',
    ['Swift'], [78, 88, 62, 40, 56, 88], 'steady', 75, ['roo', 'swift'], 'joey', 'jaws teeth legs tail claws fur herb roo', ['Spring Tendons', 'Leg tendons store energy like springs', T.stat('spd', 1.16)],
    ['Tail-Prop Kick', 'Swift', 'Physical', 90, 90, 10, true, null, 'A fighting kangaroo balances on its tail and kicks with both back feet.'], 'The red kangaroo is the largest marsupial alive today. A newborn joey is about the size of a jelly bean.', M),
  mk('koala', 'Koala', 'Phascolarctos', 'cinereus', 'pouch bear, ash-coloured', 'marsupial (koala family)', 'dunewater', 0, 'land', 25, 'Lives today in the eucalyptus forests of eastern Australia', 'about 75 cm', 'about 9 kg', 'Eucalyptus leaves',
    ['Plant'], [74, 56, 66, 52, 78, 34], 'steady', 120, ['graze', 'forage'], 'joey', 'jaws teeth legs claws fur herb grind', ['Gum-Leaf Gut', 'It digests eucalyptus leaves that would poison most animals', T.tdmg('Poison', 0.5)],
    ['Eucalyptus Nap', 'Plant', 'Display', 0, 100, 10, false, [E.heal(0.5)], 'Koalas sleep up to 20 hours a day to save energy.'], 'Koalas are not bears. They are marsupials and carry their young in a pouch.', M),
  mk('platypus', 'Platypus', 'Ornithorhynchus', 'anatinus', 'bird snout, duck-like', 'monotreme (egg-laying mammal)', 'dunewater', 0, 'shore', 120, 'Lives today in the rivers of eastern Australia and Tasmania', 'about 50 cm', 'about 1.5 kg', 'Meat eater (river insects and shrimp)',
    ['Water', 'Poison'], [62, 60, 58, 74, 62, 62], 'steady', 90, ['aquatic', 'toxin'], 'puggle', 'beak legs tail claws fur swims venom', ['Electric Bill', 'Its bill senses the tiny electric signals of prey', T.acc(1.17)],
    ['Venom Spur', 'Poison', 'Physical', 70, 100, 15, true, [E.ss('envenomed', 0.4)], 'A male platypus has a venomous spur on each back ankle.'], 'The platypus is a mammal that lays eggs. Scientists who first saw a specimen thought it was a fake.', M),
  mk('little-brown-bat', 'Little Brown Bat', 'Myotis', 'lucifugus', 'mouse ear, light-fleeing', 'bat', 'dunewater', 0, 'air', 52, 'Lives today across North America', 'about 9 cm, wingspan 25 cm', 'about 8 g', 'Insect eater',
    ['Wind'], [44, 50, 40, 70, 52, 88], 'quick', 150, ['gale', 'forage'], 'pup', 'jaws teeth wings flies fur claws legs', ['Echolocation', 'It finds insects in the dark by listening to echoes', T.acc(1.22)],
    ['Echo Pulse', 'Wind', 'Natural', 60, 100, 20, false, [E.sure], 'Bats send out high squeaks and listen for the echoes.'], 'Bats are the only mammals that can truly fly. One little brown bat can eat hundreds of insects in an hour.', M),
  mk('sloth', 'Three-toed Sloth', 'Bradypus', 'variegatus', 'slow foot', 'xenarthran (sloths, anteaters, armadillos)', 'dunewater', 0, 'land', 30, 'Lives today in the rainforests of Central and South America', 'about 60 cm', 'about 4.5 kg', 'Leaf eater',
    ['Plant'], [70, 58, 70, 45, 80, 20], 'slow', 120, ['graze', 'core'], 'baby', 'jaws teeth legs claws fur herb', ['Algae Coat', 'Green algae grow in its fur and hide it among the leaves', T.entry('self', 'def', 1)],
    ['Slow Hook', 'Plant', 'Physical', 75, 100, 15, true, null, 'Long hooked claws let a sloth hang from branches without effort.'], 'A sloth moves so slowly that it climbs down to the ground only about once a week.', M),

  // ---------------- Redbed Steppe: desert life ----------------
  mk('camel', 'Camel', 'Camelus', 'dromedarius', 'running camel', 'camelid (camel family)', 'redbed', 0, 'land', 45, 'Lives today in North Africa and the Middle East, mostly as a working animal', 'about 2 m at the hump', 'about 500 kg', 'Plant eater',
    ['Fire', 'Titan'], [92, 72, 74, 40, 74, 56], 'slow', 75, ['flame', 'hoof'], 'calf', HOOF, ['Fat Hump', 'The hump stores fat, not water', T.tdmg('Fire', 0.5)],
    ['Sandstorm Trek', 'Fire', 'Natural', 75, 100, 15, false, [E.st('foe', { acc: -1 }, 0.3)], 'Camels can close their nostrils and have double rows of eyelashes to keep out blowing sand.'], 'A thirsty camel can drink more than 100 litres of water in a few minutes.', M),

  // ---------------- Oilshale Hollow: the age of mammals ----------------
  mk('gorilla', 'Gorilla', 'Gorilla', 'gorilla', 'from a Greek word for a tribe of hairy people', 'great ape', 'oilshale', 0, 'land', 10, 'Lives today in the forests of central Africa', 'about 1.7 m standing', 'up to about 180 kg', 'Plant eater',
    ['Titan'], [96, 98, 78, 55, 66, 48], 'slow', 45, ['ape', 'giant'], 'infant', 'jaws teeth legs fur herb hands', ['Silverback', 'The grey-backed leader protects the whole family', T.low('atk', 1.35, 0.5)],
    ['Chest Beat', 'Titan', 'Display', 0, 100, 15, false, [E.st('self', { atk: 1, def: 1 })], 'Male gorillas beat their chests with cupped hands to warn rivals.'], 'Gorillas are gentle plant eaters and build a fresh nest to sleep in every night.', M),
  mk('chimpanzee', 'Chimpanzee', 'Pan', 'troglodytes', 'named after the Greek forest god Pan', 'great ape', 'oilshale', 0, 'land', 7, 'Lives today in the forests of west and central Africa', 'about 1.2 m standing', 'about 45 kg', 'Fruit, leaves, insects and some meat',
    ['Swift'], [70, 76, 58, 78, 62, 76], 'steady', 75, ['ape', 'forage'], 'infant', 'jaws teeth legs fur herb hands', ['Tool User', 'It shapes sticks to fish for termites', T.cat('Natural', 1.14)],
    ['Stone Hammer', 'Armor', 'Natural', 75, 100, 15, false, null, 'Chimpanzees crack hard nuts with stone hammers.'], 'Chimpanzees and bonobos are our closest living relatives.', M),
  mk('giant-panda', 'Giant Panda', 'Ailuropoda', 'melanoleuca', 'cat foot, black and white', 'bear', 'oilshale', 0, 'land', 19, 'Lives today in the mountain bamboo forests of central China', 'about 1.5 m', 'about 100 kg', 'Bamboo',
    ['Plant', 'Titan'], [100, 84, 82, 40, 70, 36], 'slow', 60, ['bear', 'graze'], 'cub', 'jaws teeth legs tail claws fur herb grind paws', ['Bamboo Diet', 'It eats bamboo for up to 14 hours a day', T.tdmg('Plant', 0.55)],
    ['Bamboo Crunch', 'Plant', 'Physical', 80, 100, 15, true, [E.heal(0.25)], 'A panda has a false thumb, a wrist bone that helps it grip bamboo.'], 'A giant panda is a bear, but about 99% of its food is bamboo.', M),
  mk('horse', 'Horse', 'Equus', 'ferus', 'wild horse (Latin)', 'equid (horse family)', 'oilshale', 0, 'land', 55, 'Lives today worldwide as a domestic animal; wild in Mongolia', 'about 1.5 m at the shoulder', 'about 450 kg', 'Plant eater',
    ['Swift'], [80, 78, 64, 42, 58, 92], 'steady', 75, ['hoof', 'swift'], 'foal', HOOF, ['Open-Plain Runner', 'Long legs with a single hoof on each foot', T.first(1.15)],
    ['Gallop Strike', 'Swift', 'Physical', 80, 95, 15, true, null, 'A galloping horse can pass 60 km/h.'], 'The first horses, about 55 million years ago, were the size of a small dog and had several toes.', M),
  mk('blue-whale', 'Blue Whale', 'Balaenoptera', 'musculus', 'winged whale', 'baleen whale', 'oilshale', 0, 'water', 50, 'Lives today in every ocean', 'up to about 30 m', 'up to about 150 t or more', 'Krill',
    ['Water', 'Titan'], [125, 88, 80, 50, 74, 45], 'slow', 20, ['filter', 'aquatic', 'giant'], 'whale', 'jaws swims tail flippers', ['Ocean Giant', 'The largest animal known to have lived', T.se(0.8)],
    ['Krill Gulp', 'Water', 'Natural', 90, 95, 10, false, [E.heal(0.25)], 'A blue whale takes in a huge mouthful of water and strains out the krill with its baleen.'], 'The blue whale is the largest animal ever known, heavier than any dinosaur found so far.', M),
  mk('orca', 'Orca', 'Orcinus', 'orca', 'of the kingdom of the dead', 'toothed whale (dolphin family)', 'oilshale', 0, 'water', 11, 'Lives today in every ocean', 'up to about 8 m', 'up to about 6 t', 'Meat eater',
    ['Water', 'Fang'], [92, 102, 72, 60, 66, 78], 'slow', 30, ['shark', 'aquatic'], 'whale', 'jaws teeth swims tail flippers', ['Pod Tactics', 'Family pods hunt with planned teamwork', T.fin(1.25)],
    ['Wave Wash', 'Water', 'Natural', 85, 95, 10, false, [E.st('foe', { spd: -1 }, 0.3)], 'Orcas swim side by side to make a wave that washes seals off ice floes.'], 'The orca, or killer whale, is the largest member of the dolphin family.', M),
  mk('dolphin', 'Bottlenose Dolphin', 'Tursiops', 'truncatus', 'dolphin-like, cut short', 'toothed whale (dolphin family)', 'oilshale', 0, 'water', 11, 'Lives today in warm and mild seas worldwide', 'about 3 m', 'about 250 kg', 'Fish and squid',
    ['Water', 'Swift'], [70, 68, 56, 82, 62, 92], 'steady', 75, ['aquatic', 'swift'], 'whale', 'jaws teeth swims tail flippers', ['Sonar Clicks', 'It finds fish with bursts of sound', T.crit(1.3)],
    ['Sonar Burst', 'Water', 'Natural', 70, 100, 15, false, [E.sure], 'Dolphins find prey by clicking and listening to the echoes.'], 'Dolphins sleep with half of their brain at a time, so they can keep coming up to breathe.', M),

  // ---------------- Mammoth Steppe: the big mammals ----------------
  mk('brown-bear', 'Brown Bear', 'Ursus', 'arctos', 'bear (Latin and Greek)', 'bear', 'mammoth', 1, 'land', 1.2, 'Lives today in North America, Europe and Asia', 'about 2.4 m', 'up to about 400 kg', 'Eats almost anything',
    ['Titan', 'Fang'], [100, 98, 78, 40, 66, 50], 'slow', 45, ['bear', 'giant'], 'cub', CATT, ['Winter Fat', 'Thick fat stored for the long winter sleep', T.heal(0.055)],
    ['Salmon Swipe', 'Water', 'Physical', 80, 95, 15, true, null, 'Brown bears stand in rivers and catch leaping salmon.'], 'A brown bear can sleep through the winter for months without eating or drinking. The grizzly is a kind of brown bear.', M),
  mk('grey-wolf', 'Grey Wolf', 'Canis', 'lupus', 'dog wolf (Latin)', 'canid (dog family)', 'mammoth', 1, 'land', 1, 'Lives today in North America, Europe and Asia', 'about 1.5 m plus tail', 'about 40 kg', 'Meat eater',
    ['Fang', 'Ice'], [76, 86, 62, 48, 58, 84], 'steady', 75, ['canid', 'icy'], 'pup', DOG, ['Family Pack', 'Wolves hunt as a family team', T.first(1.22)],
    ['Chase Down', 'Swift', 'Physical', 70, 100, 15, true, [E.st('self', { spd: 1 }, 0.3)], 'Wolves wear prey down in long chases.'], 'Every pet dog, from the smallest to the largest, descends from wolves.', M),
  mk('zebra', 'Zebra', 'Equus', 'quagga', 'horse; quagga is a Khoikhoi name', 'equid (horse family)', 'mammoth', 1, 'land', 4, 'Lives today on the grasslands of eastern and southern Africa', 'about 1.3 m at the shoulder', 'about 300 kg', 'Grass eater',
    ['Swift'], [78, 72, 64, 40, 58, 84], 'steady', 90, ['hoof', 'swift'], 'foal', HOOF, ['Dazzle Stripes', 'A running herd of stripes is hard to follow', T.stat('spd', 1.12)],
    ['Rear Kick', 'Swift', 'Physical', 75, 95, 15, true, null, 'A zebra defends itself with powerful kicks from its back legs.'], 'Every zebra has its own stripe pattern, like a fingerprint.', M),
  mk('american-bison', 'American Bison', 'Bison', 'bison', 'wild ox', 'bovid (cattle family)', 'mammoth', 1, 'land', 2, 'Lives today on the plains of North America', 'about 1.8 m at the shoulder', 'up to about 900 kg', 'Grass eater',
    ['Titan'], [100, 92, 82, 35, 64, 56], 'slow', 60, ['horn', 'hoof'], 'calf', HOOF + ' horns', ['Prairie Hump', 'A hump of muscle lets it plough through deep snow', T.tdmg('Ice', 0.7)],
    ['Thunder Herd', 'Titan', 'Physical', 90, 90, 10, true, null, 'Bison herds once numbered in the tens of millions.'], 'The American bison is the largest land animal in North America.', M),
  mk('moose', 'Moose', 'Alces', 'alces', 'elk (Latin)', 'deer', 'mammoth', 1, 'land', 2, 'Lives today in the northern forests of North America, Europe and Asia', 'about 2 m at the shoulder', 'up to about 600 kg', 'Plant eater',
    ['Titan', 'Ice'], [98, 88, 74, 40, 64, 58], 'slow', 60, ['horn', 'icy'], 'calf', HOOF + ' horns', ['Broad Antlers', 'Antlers up to 1.8 m across, regrown every year', T.recoil(0.1)],
    ['Antler Shove', 'Armor', 'Physical', 80, 95, 15, true, null, 'Bull moose lock antlers and push against each other in autumn.'], 'The moose is the largest deer in the world and a strong swimmer.', M),
  mk('dodo', 'Dodo', 'Raphus', 'cucullatus', 'cucullatus means hooded', 'pigeon family (flightless)', 'mammoth', 1, 'land', 20, 'Lived on the island of Mauritius in the Indian Ocean', 'about 70 cm tall', 'about 10-18 kg', 'Fruit and seeds',
    ['Swift'], [72, 60, 58, 40, 56, 40], 'steady', 120, ['bigbird', 'forage'], 'bird', 'beak legs feathers', ['Island Tame', 'It had no fear, because its island had no hunters', T.stat('res', 1.15)],
    ['Hooked Beak Chop', 'Swift', 'Physical', 70, 100, 15, true, null, 'The dodo had a large hooked beak and could give a hard bite.'], 'The dodo was a giant flightless pigeon. It died out less than 100 years after sailors reached its island.', ['hume-2006'], { live: 'Died out in the late 1600s' }),
  mk('african-elephant', 'African Elephant', 'Loxodonta', 'africana', 'slanting tooth', 'elephant', 'mammoth', 2, 'land', 5, 'Lives today in Africa south of the Sahara', 'up to about 3.3 m at the shoulder', 'up to about 6 t', 'Plant eater',
    ['Titan', 'Ground'], [110, 95, 85, 45, 70, 35], 'slow', 30, ['trunk', 'giant'], 'calf', 'jaws legs tail herb grind tusks trunk', ['Great Ears', 'Huge ears shed heat like radiators', T.tdmg('Fire', 0.7)],
    ['Dust Bath Blast', 'Ground', 'Natural', 80, 95, 10, false, [E.st('foe', { acc: -1 }, 0.3)], 'Elephants throw dust and mud over themselves to protect their skin.'], 'The African elephant is the largest land animal alive today. Its trunk has tens of thousands of muscles.', M),
  mk('lion', 'Lion', 'Panthera', 'leo', 'lion (Latin)', 'big cat', 'mammoth', 2, 'land', 2, 'Lives today in Africa, with a small population in India', 'about 2 m plus tail', 'up to about 190 kg', 'Meat eater',
    ['Fang'], [86, 100, 70, 45, 60, 74], 'steady', 45, ['cat', 'bite'], 'cub', CATT, ['Mighty Roar', 'A roar that can be heard 8 km away', T.entry('foe', 'ins', -1)],
    ['Pride Ambush', 'Fang', 'Physical', 85, 95, 10, true, [E.crit], 'Lionesses hunt together, spreading out to surround their prey.'], 'Lions are the only cats that live in large family groups, called prides.', M),
  mk('tiger', 'Tiger', 'Panthera', 'tigris', 'tiger (Latin and Greek)', 'big cat', 'mammoth', 2, 'land', 2, 'Lives today in the forests of India, Southeast Asia and eastern Russia', 'up to about 3 m with tail', 'up to about 260 kg', 'Meat eater',
    ['Fang', 'Swift'], [84, 104, 66, 45, 60, 80], 'steady', 45, ['cat', 'swift'], 'cub', CATT, ['Striped Coat', 'Stripes break up its outline in tall grass', T.hit('eva', 1, 0.2)],
    ['Jungle Ambush', 'Fang', 'Physical', 90, 90, 10, true, null, 'Tigers hunt alone, creeping close and then charging.'], 'The tiger is the biggest cat alive today, and no two tigers have the same stripes.', M),
  mk('giraffe', 'Giraffe', 'Giraffa', 'camelopardalis', 'from an Arabic name; camel-leopard', 'giraffid (giraffe family)', 'mammoth', 2, 'land', 1, 'Lives today on the savannas of Africa', 'up to about 5.5 m tall', 'up to about 1.2 t', 'Leaf eater',
    ['Titan', 'Swift'], [96, 84, 68, 45, 62, 66], 'slow', 60, ['titan', 'hoof'], 'calf', HOOF + ' neck horns', ['Lookout', 'From 5 m up it sees danger first', T.entry('self', 'acc', 1)],
    ['Neck Swing', 'Titan', 'Physical', 85, 90, 10, true, [E.ss('stunned', 0.2)], 'Male giraffes fight by swinging their necks and hitting with their heads.'], 'A giraffe has seven neck bones, the same number as you. It is the tallest animal alive.', M),
  mk('hippopotamus', 'Hippopotamus', 'Hippopotamus', 'amphibius', 'river horse', 'hippopotamid (closest living relatives of whales)', 'mammoth', 2, 'shore', 8, 'Lives today in the rivers and lakes of Africa', 'about 4 m', 'up to about 3 t', 'Grass eater',
    ['Water', 'Titan'], [108, 100, 84, 35, 66, 36], 'slow', 45, ['giant', 'aquatic', 'bite'], 'calf', 'jaws teeth legs tail herb swims tusks', ['Skin Shield', 'Its skin oozes a red fluid that works as sunscreen', T.dmg('Natural', 0.83)],
    ['Gape Clash', 'Water', 'Physical', 90, 90, 10, true, [E.st('foe', { atk: -1 }, 0.3)], 'Hippos open their mouths very wide to show their tusks, and fight jaw to jaw.'], 'The closest living relatives of the hippo are whales and dolphins.', M),
  mk('white-rhino', 'White Rhinoceros', 'Ceratotherium', 'simum', 'horned beast, flat-nosed', 'rhinoceros', 'mammoth', 2, 'land', 5, 'Lives today on the grasslands of southern Africa', 'about 1.8 m at the shoulder', 'up to about 2.3 t', 'Grass eater',
    ['Armor', 'Titan'], [104, 96, 96, 30, 62, 44], 'slow', 45, ['horn', 'giant'], 'calf', 'jaws legs tail herb grind horns armor hooves', ['Thick Hide', 'Skin up to 5 cm thick', T.dmg('Physical', 0.87)],
    ['Rhino Charge', 'Armor', 'Physical', 95, 85, 10, true, null, 'A rhino can charge at about 50 km/h.'], 'Rhino horn is made of keratin, the same material as your fingernails.', M),
];
