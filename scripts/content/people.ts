// The people of each era island: trainers, rangers, ferry captains and locals with something to say.
type TrainerRow = { id: string; name: string; title: string; sprite: string; party: [string, number][]; intro: string; lose: string; win: string; after: string };
export interface IslandPeople { sign: string; ranger: string; rangerName: string; captain: string; trainers: TrainerRow[]; locals: { name: string; sprite: string; line: string }[] }

export const ISLAND_PEOPLE: Record<string, IslandPeople> = {
  cambria: {
    sign: 'CAMBRIA SHOALS. Cambrian Period, about 510 million years ago. No plants or animals live on land yet: everything here lives in the sea.',
    ranger: 'Welcome to the Cambria Shoals camp. Salt water is hard on a creature. Let me patch yours up.', rangerName: 'Maeve', captain: 'Ode',
    trainers: [
      { id: 'cambria-diver', name: 'Lin', title: 'Diver', sprite: 'student', party: [['marrella', 0], ['olenoides', 2]], intro: 'I dive here every day. Ready to test your team against the first animals with eyes?', lose: 'Wow. You and your creatures really work together.', win: 'The Cambrian seas are tough!', after: 'Over 25,000 Marrella fossils have been found in the Burgess Shale. They were everywhere!' },
      { id: 'cambria-hunter', name: 'Ash', title: 'Fossil Hunter', sprite: 'hunter', party: [['opabinia', 1], ['wiwaxia', 2], ['sidneyia', 3]], intro: 'Five eyes, one nozzle. My Opabinia sees you coming!', lose: 'Seeing everything still was not enough.', win: 'Told you. Five eyes!', after: 'The Burgess Shale is in the Canadian Rockies. These animals lived on a sea floor that is now a mountain.' },
      { id: 'cambria-warden', name: 'Ruth', title: 'Strata Warden', sprite: 'ranger', party: [['pikaia', 3], ['cambroraster', 4], ['anomalocaris', 6]], intro: 'I guard the oldest island. Only trainers who respect deep time may pass. Show me!', lose: 'You have earned the respect of the Cambrian. Well done.', win: 'Study the shoals a little more, then come back.', after: 'Anomalocaris was the top predator of its world, and it was only about as long as your arm.' },
    ],
    locals: [
      { name: 'Tide Pooler', sprite: 'kid', line: 'Hallucigenia was drawn upside down at first! Scientists thought its spines were legs.' },
      { name: 'Geologist', sprite: 'hiker', line: 'The rocks here are over 500 million years old. Look closely and you can see ripple marks from ancient waves.' },
      { name: 'Researcher', sprite: 'assistant', line: 'Pikaia might be one of our earliest relatives. Everything with a backbone, including you, shares its body plan.' },
    ],
  },
  devonia: {
    sign: 'DEVONIA REEF. Devonian Period, about 380 million years ago. The Age of Fishes, and the first forests.',
    ranger: 'Devonia camp! Fish-bites and stings, I have seen them all. Rest here.', rangerName: 'Okon', captain: 'Ode',
    trainers: [
      { id: 'devonia-angler', name: 'Bo', title: 'Angler', sprite: 'hiker', party: [['cephalaspis', 1], ['dipterus', 2], ['bothriolepis', 3]], intro: 'Armoured fish are the best fish. Let me prove it.', lose: 'Your team cut right through the armour!', win: 'Armour wins again!', after: 'Bothriolepis fossils have been found on every continent, even Antarctica.' },
      { id: 'devonia-student', name: 'Priya', title: 'Student', sprite: 'student', party: [['acanthostega', 2], ['tiktaalik', 4]], intro: 'I am studying the move from water to land. Battle me for science!', lose: 'Fascinating! Your creatures adapted better.', win: 'Fins to feet. That is evolution in action!', after: 'Tiktaalik had a neck. Fish before it could not turn their heads at all.' },
      { id: 'devonia-warden', name: 'Hale', title: 'Strata Warden', sprite: 'ranger', party: [['eusthenopteron', 3], ['jaekelopterus', 5], ['dunkleosteus', 6]], intro: 'The reef is ruled by giants. Can you stand against them?', lose: 'You have tamed the Age of Fishes.', win: 'Not yet. The reef is deep and patient.', after: 'Jaekelopterus was a sea scorpion longer than a person. Its claw alone was nearly half a metre.' },
    ],
    locals: [
      { name: 'Botanist', sprite: 'assistant', line: 'Archaeopteris was one of the first real trees, with true wood. Before it, the land was mostly bare.' },
      { name: 'Hiker', sprite: 'hiker', line: 'See those tall trunks? Prototaxites. Most scientists think it was a fungus as tall as a house!' },
      { name: 'Kid', sprite: 'kid', line: 'Acanthostega had eight fingers on each hand! I only have five.' },
    ],
  },
  coalmire: {
    sign: 'COALMIRE. Carboniferous Period, about 310 million years ago. Swamp forests here will one day become coal.',
    ranger: 'Breathe deep: the air here is richer in oxygen than at home. Rest up at Coalmire camp.', rangerName: 'Juno', captain: 'Ode',
    trainers: [
      { id: 'coalmire-bugger', name: 'Max', title: 'Bug Catcher', sprite: 'kid', party: [['pulmonoscorpius', 1], ['meganeura', 3]], intro: 'My bugs are the biggest bugs ever. Want to see?', lose: 'Even giant bugs can lose...', win: 'Big bugs rule!', after: 'Meganeura had wings as wide as a hawk. The extra oxygen in the air may have helped insects grow big.' },
      { id: 'coalmire-miner', name: 'Iggy', title: 'Coal Miner', sprite: 'hiker', party: [['calamites', 2], ['proterogyrinus', 3], ['lepidodendron', 4]], intro: 'Every lump of coal was once a forest like this one. Let us battle under the scale trees.', lose: 'You dig deep, friend.', win: 'Back to the pit with you!', after: 'Lepidodendron is not related to the trees of today. It is a giant club moss, a relative of tiny plants still alive today.' },
      { id: 'coalmire-warden', name: 'Fenn', title: 'Strata Warden', sprite: 'ranger', party: [['tullimonstrum', 4], ['edestus', 5], ['arthropleura', 6]], intro: 'The swamp hides strange things. Even scientists cannot agree what some of them are.', lose: 'You handled the mysteries of the mire.', win: 'The swamp keeps its secrets.', after: 'Nobody agrees what Tullimonstrum was. Some say a fish, others say an invertebrate. The journal marks it Contested.' },
    ],
    locals: [
      { name: 'Naturalist', sprite: 'assistant', line: 'Hylonomus, one of the first reptiles, was found inside a fossil tree stump at Joggins, Canada.' },
      { name: 'Hiker', sprite: 'hiker', line: 'Watch your feet. Arthropleura was a millipede as long as a car.' },
      { name: 'Kid', sprite: 'kid', line: 'Megarachne was called the biggest spider ever. Then they found out it was a sea scorpion!' },
    ],
  },
  redbed: {
    sign: 'REDBED STEPPE. Permian Period, about 280 million years ago. Hot and dry, ruled by the ancestors of mammals.',
    ranger: 'Hot out there, isn\'t it? Redbed camp has shade and water. Let me help.', rangerName: 'Sol', captain: 'Ode',
    trainers: [
      { id: 'redbed-ranger', name: 'Cass', title: 'Trail Ranger', sprite: 'ranger', party: [['seymouria', 1], ['eryops', 3], ['diplocaulus', 3]], intro: 'Out here, everything is built to survive the heat. Let\'s see if your team can.', lose: 'Tough team. You\'d do fine out here.', win: 'Drink some water and try again.', after: 'Diplocaulus had a head shaped like a boomerang, and it got wider as it grew.' },
      { id: 'redbed-prof', name: 'Okafor', title: 'Professor', sprite: 'professor', party: [['edaphosaurus', 2], ['lystrosaurus', 3], ['dimetrodon', 5]], intro: 'Dimetrodon is NOT a dinosaur. Let me teach you why, in battle.', lose: 'Lesson learned, by me!', win: 'Class dismissed.', after: 'Dimetrodon is closer to mammals than to dinosaurs. It lived 40 million years before the first dinosaur.' },
      { id: 'redbed-warden', name: 'Vera', title: 'Strata Warden', sprite: 'hunter', party: [['scutosaurus', 4], ['helicoprion', 5], ['inostrancevia', 7]], intro: 'The end of this age was the worst extinction in Earth\'s history. Only the strong remained.', lose: 'Like Lystrosaurus, you survived.', win: 'Extinct. Try again.', after: 'Lystrosaurus survived the great dying at the end of the Permian and spread across the world.' },
    ],
    locals: [
      { name: 'Explorer', sprite: 'hiker', line: 'Glossopteris leaves are found on five continents. That helped prove the continents were once joined.' },
      { name: 'Kid', sprite: 'kid', line: 'Helicoprion had teeth in a spiral, like a buzz saw! Nobody knew where it went for 100 years.' },
      { name: 'Artist', sprite: 'student', line: 'I\'m sketching Moschops. Its skull was so thick on top!' },
    ],
  },
  dunewater: {
    sign: 'DUNEWATER. Triassic Period, about 220 million years ago. The first dinosaurs, pterosaurs and mammal cousins appear.',
    ranger: 'Dunewater oasis camp. Sand in everything. Rest here a while.', rangerName: 'Amira', captain: 'Ode',
    trainers: [
      { id: 'dunewater-runner', name: 'Kai', title: 'Dune Runner', sprite: 'student', party: [['eoraptor', 2], ['coelophysis', 4]], intro: 'The first dinosaurs were small and fast. Just like me!', lose: 'Outrun at last.', win: 'Too slow!', after: 'Hundreds of Coelophysis were found together at Ghost Ranch in New Mexico.' },
      { id: 'dunewater-diver', name: 'Noor', title: 'Lagoon Diver', sprite: 'hiker', party: [['henodus', 3], ['nothosaurus', 4], ['tanystropheus', 5]], intro: 'The lagoon holds reptiles that went back to the sea. Dive in!', lose: 'You swim with the best.', win: 'Washed out!', after: 'Tanystropheus had a neck longer than its body and tail together, but only 13 neck bones.' },
      { id: 'dunewater-warden', name: 'Theo', title: 'Strata Warden', sprite: 'ranger', party: [['placerias', 5], ['postosuchus', 6], ['shonisaurus', 8]], intro: 'In the Triassic, the crocodile line ruled, not the dinosaurs. Ready?', lose: 'The dawn of the dinosaurs is yours.', win: 'Crocodile cousins win the day.', after: 'Postosuchus looked like a dinosaur, but it was a relative of crocodiles.' },
    ],
    locals: [
      { name: 'Hiker', sprite: 'hiker', line: 'Dicroidium was the most common plant across the southern lands. Its fronds fork in two.' },
      { name: 'Kid', sprite: 'kid', line: 'Longisquama has long things on its back. Nobody knows if they are feathers or scales!' },
      { name: 'Researcher', sprite: 'assistant', line: 'Cynognathus fossils are found in Africa, South America and Antarctica. They walked between them when the land was joined.' },
    ],
  },
  lancebank: {
    sign: 'LANCEBANK. Late Cretaceous Period, about 68 million years ago. The last of the giant dinosaurs, and the first flowers.',
    ranger: 'Lancebank camp. Big teeth out there. Let\'s get your team ready.', rangerName: 'Reyes', captain: 'Ode',
    trainers: [
      { id: 'lancebank-birder', name: 'June', title: 'Birdwatcher', sprite: 'student', party: [['struthiomimus', 2], ['pteranodon', 3], ['velociraptor', 5]], intro: 'Did you know birds are living dinosaurs? Let me show you their cousins.', lose: 'Your team flew higher.', win: 'Feathers win!', after: 'Velociraptor had feathers and was about the size of a turkey.' },
      { id: 'lancebank-diver', name: 'Rook', title: 'Sea Captain', sprite: 'hunter', party: [['archelon', 3], ['elasmosaurus', 4], ['mosasaurus', 6]], intro: 'The inland sea is mine. Brave the deep!', lose: 'Sunk by a landlubber!', win: 'Back to shore with you.', after: 'Mosasaurus was a giant sea lizard, related to monitor lizards and snakes.' },
      { id: 'lancebank-warden', name: 'Rhea', title: 'Strata Warden', sprite: 'ranger', party: [['triceratops', 6], ['ankylosaurus', 7], ['tyrannosaurus', 8]], intro: 'The tyrant king waits for you. This is the hardest battle in the Strata Isles until the Ice Age.', lose: 'You have faced the king and won.', win: 'The tyrant king stands.', after: 'Tyrannosaurus could bite through bone. Bone fragments are found in its fossil droppings.' },
    ],
    locals: [
      { name: 'Botanist', sprite: 'assistant', line: 'Archaeanthus bloomed like a magnolia. Flowering plants only spread across the world in the Cretaceous.' },
      { name: 'Kid', sprite: 'kid', line: 'Quetzalcoatlus was as tall as a giraffe and it could still fly!' },
      { name: 'Hiker', sprite: 'hiker', line: 'Healed wounds on Triceratops skulls show they really did fight with their horns.' },
    ],
  },
  oilshale: {
    sign: 'OILSHALE HOLLOW. Eocene Epoch, about 48 million years ago. After the dinosaurs: early horses, bats, primates and whales.',
    ranger: 'Oilshale camp, by the lake. Warm, isn\'t it? The whole world was hot then. Rest here.', rangerName: 'Lise', captain: 'Ode',
    trainers: [
      { id: 'oilshale-student', name: 'Ida', title: 'Student', sprite: 'student', party: [['propalaeotherium', 2], ['ailuravus', 3], ['darwinius', 4]], intro: 'My thesis is on the Messel Pit. My team is my research!', lose: 'Peer review: you win.', win: 'Published!', after: 'Propalaeotherium was a horse relative the size of a fox. Grape seeds were found in its stomach.' },
      { id: 'oilshale-angler', name: 'Wade', title: 'Angler', sprite: 'hiker', party: [['knightia', 2], ['diplomystus', 3], ['basilosaurus', 6]], intro: 'Fish in the lake, whales in the sea. Let\'s go!', lose: 'The one that got away...', win: 'Reeled in!', after: 'Basilosaurus means "king lizard", but it was really a whale.' },
      { id: 'oilshale-warden', name: 'Moss', title: 'Strata Warden', sprite: 'ranger', party: [['uintatherium', 6], ['gastornis', 7], ['andrewsarchus', 8]], intro: 'Mammals took over when the dinosaurs vanished. See what they became.', lose: 'The Age of Mammals salutes you.', win: 'Mammals rule here.', after: 'Gastornis was once drawn as a terrifying predator. Its bone chemistry suggests it ate plants.' },
    ],
    locals: [
      { name: 'Kid', sprite: 'kid', line: 'Titanomyrma ant queens were as big as hummingbirds!' },
      { name: 'Researcher', sprite: 'assistant', line: 'Pakicetus was an early whale. It had four legs and walked on land.' },
      { name: 'Hiker', sprite: 'hiker', line: 'Onychonycteris could fly before bats could echolocate. Its ears were not built for it yet.' },
    ],
  },
  mammoth: {
    sign: 'MAMMOTH STEPPE. Pleistocene Epoch, the Ice Age, about 20,000 years ago. Woolly giants roam the cold grassland.',
    ranger: 'Brr! Mammoth Steppe camp. Warm up by the fire and let me tend your team.', rangerName: 'Nanuq', captain: 'Ode',
    trainers: [
      { id: 'mammoth-tracker', name: 'Anya', title: 'Tracker', sprite: 'hunter', party: [['castoroides', 2], ['megaloceros', 4], ['aenocyon', 5]], intro: 'I follow tracks in the snow. Yours led straight to a battle.', lose: 'Lost the trail on that one.', win: 'Tracked and caught!', after: 'Megaloceros antlers were 3.6 metres across, and they grew back every year.' },
      { id: 'mammoth-explorer', name: 'Ward', title: 'Explorer', sprite: 'hiker', party: [['diprotodon', 3], ['varanus', 4], ['thylacoleo', 6]], intro: 'I have come from the far south, where the giants are marsupials and lizards. Battle me!', lose: 'Well played, mate.', win: 'Strewth, that was close.', after: 'Diprotodon was the biggest marsupial ever, a wombat relative as big as a rhino.' },
      { id: 'mammoth-warden', name: 'Sigrid', title: 'Strata Warden', sprite: 'ranger', party: [['coelodonta', 7], ['smilodon', 8], ['mammuthus', 9]], intro: 'I am the last Warden. Beat me, and you have mastered every era of the Strata Isles.', lose: 'From the Cambrian to the Ice Age: you are a true Field Ranger. Congratulations!', win: 'The Ice Age endures. Warm up and come back.', after: 'The last mammoths lived until about 4,000 years ago, on Wrangel Island.' },
    ],
    locals: [
      { name: 'Kid', sprite: 'kid', line: 'Smilodon\'s teeth were longer than my hand!' },
      { name: 'Artist', sprite: 'student', line: 'Ice Age people painted cave lions on cave walls. They were drawn without manes.' },
      { name: 'Researcher', sprite: 'assistant', line: 'DNA showed that "different moa species" were just big females and small males of the same bird.' },
    ],
  },
};
