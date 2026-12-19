// The people of the Strata Isles: every trail's trainers, rangers, medics and locals, and the twelve Trial Wardens.
// Parties are NOT written here: scripts/content/world.ts builds them from the roster by rule, so this file never names a species a trainer owns.
// Every fact a character states must be true; contested science says so.
export interface TrainerRow { id: string; name: string; title: string; sprite: string; intro: string; lose: string; win: string; after: string; /** Waits in a side pocket; not needed to open the Trial Gate. */ optional?: boolean }
export interface TrailCast {
  /** Played once, the first time the player sets foot on this trail. [speaker, line] */
  arrival: [string, string][];
  /** The big sign at the start of the trail. An island's first trail uses ISLAND_FACTS[island].sign instead when the roster provides one. */
  sign: string;
  /** Camp healer and shopkeeper (only trails with a Ranger Camp area: the ones the ferry docks at). */
  ranger?: { name: string; line: string }; outfitter?: string;
  /** Healer at the rest spot halfway along the trail. */
  medic: { name: string; line: string };
  /** In trail order; the last non-optional one stands nearest the gate. */
  trainers: TrainerRow[];
  /** Fallback lines for locals; an island's ISLAND_FACTS facts replace them when the roster provides some. */
  locals: { name: string; sprite: string; line: string }[];
  /** Story hints added to the direction signs along the trail, in order. */
  hints: string[];
}
const T = (id: string, title: string, name: string, sprite: string, intro: string, lose: string, win: string, after: string, optional = false): TrainerRow => ({ id, name, title, sprite, intro, lose, win, after, ...(optional ? { optional } : {}) });

export const CAST: Record<string, TrailCast> = {
  'morrison-trail': {
    arrival: [['', 'The Morrison Trail winds north through the ferns. Somewhere at its far end stands the first Trial Hall.']],
    sign: 'MORRISON TRAIL. Jurassic Period, about 150 million years ago. Fern plains and conifer woods. No grass grows here yet, and no flowers.',
    medic: { name: 'Pim', line: 'Tired feet? Tired claws? Sit a minute. I will patch up your team.' },
    trainers: [
      T('student-ines', 'Student', 'Ines', 'student', 'Quick quiz! Did grass grow in the Jurassic? No! Now battle me!', 'You know your ferns from your grasses.', 'Better luck next time. The Ranger Camp in town will patch you up.', 'Ferns, horsetails, cycads and conifers. That was the Jurassic menu.'),
      T('hiker-otto', 'Hiker', 'Otto', 'hiker', 'I have walked this trail for forty years. Let us see if you can keep up!', 'Ha! Young legs win.', 'Slow and steady, kid.', 'Rows of sauropod footprints run side by side in the rock. That is how we know the long-necks walked in herds.'),
      T('kid-wren', 'Kid', 'Wren', 'kid', 'My partner is small, but it bites! Go!', 'Aww. It was nap time anyway.', 'Told you it bites!', 'Not all dinosaurs were giants. Compsognathus weighed about as much as a chicken.'),
      T('hunter-gus', 'Fossil Hunter', 'Gus', 'hunter', 'Shh! I was following tracks. Well, now you have to battle me.', 'The tracks say you are the better trainer. Fair enough.', 'Back to my tracks.', 'Allosaurus teeth have tiny saw edges, like a steak knife.', true),
    ],
    locals: [
      { name: 'Birdwatcher', sprite: 'assistant', line: 'Archaeopteryx had feathers and wings like a bird, but teeth and a long bony tail like a small dinosaur.' },
      { name: 'Hiker', sprite: 'hiker', line: 'Stegosaurus had four sharp spikes on its tail. Scientists call that spiky tail a thagomizer, a name that started as a joke in a cartoon.' },
    ],
    hints: ['Every Trial Hall has a gate. It opens once you have beaten the trainers along its trail.', 'Prof. Calder says each Strata Seal steadies one layer of time.', 'The rift ferry waits beyond the Trial Hall. It sails only for Seal holders.'],
  },
  'isle-cambria': {
    arrival: [['Captain Ode', 'Cambria Shoals! More than 500 million years back. No soil, and not one green plant on land. Everything alive here lives in the sea.'], ['Captain Ode', 'See that shimmer on the water? That is the Rift, fraying. Warden Pearl keeps this layer. Her hall is at the far end of the sandbars.']],
    sign: 'CAMBRIA SHOALS. Cambrian Period, about 510 million years ago. No plants or animals live on land yet: everything here lives in the sea.',
    ranger: { name: 'Maeve', line: 'Welcome to Shoals Camp. Salt water is hard on a creature. Let me patch yours up.' }, outfitter: 'Kit',
    medic: { name: 'Sal', line: 'Halfway there! Dry off and let me look at your team.' },
    trainers: [
      T('cambria-lin', 'Diver', 'Lin', 'student', 'I dive here every day. Ready to meet the first animals with eyes?', 'Wow. You and your team really work together.', 'The Cambrian seas are tough!', 'Trilobites had eyes of crystal. Their lenses were made of the mineral calcite.'),
      T('cambria-ash', 'Fossil Hunter', 'Ash', 'hunter', 'The animals here look like nothing alive today. Let me show you!', 'Strange and wonderful, and beaten.', 'Strange wins!', 'Opabinia had five eyes and a claw on the end of a long trunk. When scientists first showed a drawing of it, the room laughed.'),
      T('cambria-tam', 'Tide Pooler', 'Tam', 'kid', 'I found these in a tide pool! Battle me, battle me!', 'They are still the best ones.', 'Tide pool power!', 'Hallucigenia was first drawn upside down! Scientists thought its spines were legs.'),
      T('cambria-petra', 'Geologist', 'Petra', 'hiker', 'These rocks are my whole life. My team is a close second.', 'You are solid as a rock.', 'Rock solid!', 'Anomalocaris was the giant hunter of its day, and it was only about as long as your arm.', true),
    ],
    locals: [
      { name: 'Researcher', sprite: 'assistant', line: 'Pikaia had a stiff rod running along its back, an early step toward a backbone. It is one of our very distant cousins.' },
      { name: 'Tide Pooler', sprite: 'kid', line: 'No trees, no grass, no bugs on the land. In the Cambrian all the animals lived in the sea.' },
    ],
    hints: ['The shimmer on the water is the Rift. It grows calmer near a Seal.', 'Warden Pearl likes quiet. Walk softly near her hall.', 'Trial Gate ahead. Unbeaten trail trainers keep it shut.'],
  },
  'isle-devonia': {
    arrival: [['Captain Ode', 'Devonia Reef. The Age of Fishes! The sea is full of armoured fish, and the very first forests grow on the shore.'], ['Captain Ode', 'Young Reza came over on the morning boat, chasing something. He looked in a hurry.']],
    sign: 'DEVONIA REEF. Devonian Period, about 380 million years ago. The Age of Fishes, and the first forests.',
    ranger: { name: 'Okon', line: 'Devonia camp! Fish bites and stings, I have seen them all. Rest here.' }, outfitter: 'Marlo',
    medic: { name: 'Bree', line: 'The reef is long. Take a breath here and let me tend your team.' },
    trainers: [
      T('devonia-bo', 'Angler', 'Bo', 'hiker', 'Armoured fish are the best fish. Let me prove it.', 'You cut right through the armour!', 'Armour wins again!', 'Dunkleosteus had no teeth. It sliced its food with sharp blades of bone.'),
      T('devonia-priya', 'Student', 'Priya', 'student', 'I study how fish first walked onto land. Battle me, for science!', 'Fascinating! Your team adapted better.', 'Fins to feet!', 'Acanthostega had eight fingers on each hand. Five fingers came later.'),
      T('devonia-nell', 'Reef Guide', 'Nell', 'assistant', 'Welcome to the reef tour! First stop: a battle.', 'And that ends the tour. Well fought.', 'Please keep your hands inside the boat!', 'Devonian reefs were built by sponges and corals of kinds that no longer exist.'),
      T('devonia-milo', 'Kid', 'Milo', 'kid', 'I can hold my breath for ages. Can your team?', 'Okay. I need air.', 'Blub blub! I win!', 'Sea scorpions were not real scorpions. The biggest grew longer than a grown-up is tall.', true),
    ],
    locals: [
      { name: 'Botanist', sprite: 'assistant', line: 'The first forests grew in the Devonian. Before trees, the land had only low, small plants.' },
      { name: 'Hiker', sprite: 'hiker', line: 'Tiktaalik was dug up in Arctic Canada in 2004. The team chose those rocks because they were just the right age.' },
    ],
    hints: ['A note is pinned here: "Stray flyer seen over the reef. Wrong era by 200 million years! Reza."', 'Warden Finn says: take the first step.', 'Trial Gate ahead. Unbeaten trail trainers keep it shut.'],
  },
  'isle-coalmire': {
    arrival: [['Captain Ode', 'Coalmire. Breathe in! The air here holds far more oxygen than the air at home. That may be one reason the bugs grow so big.'], ['Captain Ode', 'Warden Ember keeps the coal forest. Follow the boardwalks. And watch for millipedes.']],
    sign: 'COALMIRE. Carboniferous Period, about 310 million years ago. Swamp forests here will one day become coal.',
    ranger: { name: 'Juno', line: 'The air is rich and the mud is deep. Rest up at Coalmire camp.' }, outfitter: 'Tansy',
    medic: { name: 'Odd', line: 'Mud up to your knees? Mine too. Sit, and I will see to your team.' },
    trainers: [
      T('coalmire-max', 'Bug Catcher', 'Max', 'kid', 'My bugs are the biggest bugs ever. Want to see?', 'Even giant bugs can lose. Who knew?', 'Big bugs rule!', 'Meganeura looked like a dragonfly, with wings about 70 centimetres across.'),
      T('coalmire-iggy', 'Coal Miner', 'Iggy', 'hiker', 'Every lump of coal was once a forest like this one. Let us battle under the scale trees.', 'You dig deep, friend.', 'Back to the pit with you!', 'The scale trees here are giant club mosses. Their tiny cousins still grow on forest floors today.'),
      T('coalmire-dara', 'Naturalist', 'Dara', 'assistant', 'Hush! You will scare the millipede. Oh well. Battle?', 'What a fine specimen of a trainer you are.', 'Noted in my book: I won.', 'Arthropleura was a millipede as long as a small car. It is the biggest creepy-crawly ever known to walk on land.'),
      T('coalmire-bog', 'Fossil Hunter', 'Bog', 'hunter', 'I lost my boot in the mire. Then I lost my temper. Fight me!', 'Now I have lost a battle as well.', 'I found my pride, at least.', 'Hylonomus, one of the first reptiles, was found inside fossil tree stumps in Nova Scotia, Canada.', true),
    ],
    locals: [
      { name: 'Kid', sprite: 'kid', line: 'Megarachne was once called the biggest spider ever. Then scientists found out it was a sea scorpion!' },
      { name: 'Researcher', sprite: 'assistant', line: 'Nobody is sure what the Tully Monster was. Some say it had a backbone, some say it did not. The journal marks it Contested.' },
    ],
    hints: ['The mire hums at night. The Rift is thin here.', 'Warden Ember says: take a deep breath first.', 'Trial Gate ahead. Unbeaten trail trainers keep it shut.'],
  },
  'isle-redbed': {
    arrival: [['Captain Ode', 'Redbed Steppe. Hot, dry and red as rust. Long before any dinosaur, the sail-backs ruled here.'], ['Captain Ode', 'Carry water. Warden Sol will not go easy on you, and neither will the sun.']],
    sign: 'REDBED STEPPE. Permian Period, about 280 million years ago. Hot and dry, ruled by the early relatives of mammals.',
    ranger: { name: 'Cass', line: 'Hot out there, isn\'t it? Redbed camp has shade and water. Let me help.' }, outfitter: 'Dusty',
    medic: { name: 'Wick', line: 'Shade! Water! And a medic. You found all three.' },
    trainers: [
      T('redbed-okafor', 'Professor', 'Okafor', 'professor', 'Dimetrodon is NOT a dinosaur. Let me teach you why, in battle.', 'Lesson learned, by me!', 'Class dismissed.', 'Dimetrodon is closer kin to you than to any dinosaur. It died out about 40 million years before the first dinosaurs appeared.'),
      T('redbed-rusty', 'Trail Ranger', 'Rusty', 'ranger', 'Out here everything is built to take the heat. Is your team?', 'Tough team. You would do fine out here.', 'Drink some water and try again.', 'Diplocaulus had a head shaped like a boomerang, and it grew wider as the animal grew up.'),
      T('redbed-jo', 'Artist', 'Jo', 'student', 'Hold still, I am sketching you. No? Then battle!', 'I will draw you as the winner.', 'A masterpiece of a win!', 'Moschops had a skull roof about ten centimetres thick. It may have butted heads with its rivals.'),
      T('redbed-pip', 'Kid', 'Pip', 'kid', 'Buzz, buzz! That is the sound of a saw-tooth shark!', 'The saw got stuck.', 'Buzz! I win!', 'Helicoprion kept its teeth in a spiral, like a buzz saw. For a hundred years nobody knew where in its mouth the spiral sat.', true),
    ],
    locals: [
      { name: 'Explorer', sprite: 'hiker', line: 'In the Permian the continents were joined in one giant land called Pangaea.' },
      { name: 'Researcher', sprite: 'assistant', line: 'Lystrosaurus lived through the worst extinction of all time. Afterwards its fossils turn up across much of the world.' },
    ],
    hints: ['Dust devils dance where the Rift is thin. Keep to the trail.', 'Warden Sol says: learn to last.', 'Trial Gate ahead. Unbeaten trail trainers keep it shut.'],
  },
  'isle-dunewater': {
    arrival: [['Captain Ode', 'Dunewater. The Triassic! The very first dinosaurs live here, and they are still small. Cousins of crocodiles are the bosses.'], ['Captain Ode', 'This is the sixth layer. Earn its Seal and half the Rift will be steady.']],
    sign: 'DUNEWATER. Triassic Period, about 220 million years ago. The first dinosaurs, pterosaurs and sea reptiles appear.',
    ranger: { name: 'Amira', line: 'Dunewater oasis camp. Sand in everything. Rest here a while.' }, outfitter: 'Zaid',
    medic: { name: 'Tumble', line: 'An oasis, a tent and a medic. Lucky you! Let me see your team.' },
    trainers: [
      T('dunewater-kai', 'Dune Runner', 'Kai', 'student', 'The first dinosaurs were small and fast. Just like me!', 'Outrun at last.', 'Too slow!', 'Hundreds of Coelophysis skeletons were found together at Ghost Ranch in New Mexico.'),
      T('dunewater-noor', 'Lagoon Diver', 'Noor', 'hiker', 'The lagoon is full of reptiles that went back to the sea. Dive in!', 'You swim with the best.', 'Washed out!', 'Tanystropheus had a neck longer than its body and tail put together, with only 13 neck bones.'),
      T('dunewater-zed', 'Fossil Hunter', 'Zed', 'hunter', 'I dig up giants for a living. Now, dig this!', 'Buried!', 'I dug you a hole.', 'Shonisaurus was a sea reptile about 15 metres long. It is the state fossil of Nevada.'),
      T('dunewater-sandy', 'Kid', 'Sandy', 'kid', 'I built a sand castle and you stepped on it! Battle!', 'Fine. It was a small castle.', 'Castle avenged!', 'Pterosaurs were the first animals with backbones to fly. The earliest ones we know lived in the Triassic.', true),
    ],
    locals: [
      { name: 'Hiker', sprite: 'hiker', line: 'Postosuchus looked a lot like a dinosaur, but it was a cousin of crocodiles.' },
      { name: 'Researcher', sprite: 'assistant', line: 'Cynognathus fossils turn up in Africa, South America and Antarctica. The animals walked between them when the lands were joined.' },
    ],
    hints: ['Footprints in the sand: sneakers, running. Reza is ahead of you.', 'Warden Dawn says: be quick to change.', 'Trial Gate ahead. Unbeaten trail trainers keep it shut.'],
  },
  'marrow-coast': {
    arrival: [['', 'Beyond the gate the ferns give way to salt wind. This is the Sundance Coast, where the Jurassic sea meets the land.'], ['', 'The giants of home live here. So does the Grand Warden.']],
    sign: 'SUNDANCE COAST. Jurassic Period. A warm, shallow sea full of ichthyosaurs and plesiosaurs, and a shore where the biggest sauropods feed.',
    medic: { name: 'Coral', line: 'Sea spray stings a scratch. Hold still and I will see to your team.' },
    trainers: [
      T('coast-mara', 'Sailor', 'Mara', 'hunter', 'The Jurassic sea is no pond. Sea reptiles rule it. Ready?', 'You sail well.', 'Overboard with you!', 'Plesiosaurs swam with four big flippers, a little like a sea turtle with a very long neck.'),
      T('coast-dex', 'Climber', 'Dex', 'hiker', 'I climbed a cliff to look a long-neck in the eye. Worth it. Now you!', 'What a view from down here.', 'Top of the world!', 'Brachiosaurus had front legs longer than its back legs, so its back sloped up like a giraffe\'s.'),
      T('coast-tia', 'Student', 'Tia', 'student', 'Liopleurodon could smell its prey under water. Can you smell defeat?', 'I smell my own defeat.', 'Smells like victory.', 'Scientists think Liopleurodon smelled its prey by letting sea water flow through its snout as it swam.'),
      T('coast-bea', 'Kid', 'Bea', 'kid', 'I am the queen of this beach! Bow or battle!', 'The queen will have an ice cream now.', 'Long live me!', 'Some ichthyosaurs had eyes as big as dinner plates, for seeing in deep, dark water.', true),
    ],
    locals: [
      { name: 'Beachcomber', sprite: 'assistant', line: 'Mary Anning found her first ichthyosaur skeleton when she was about twelve years old.' },
      { name: 'Hiker', sprite: 'hiker', line: 'The long-necked giants did not chew. They stripped leaves off and swallowed them whole.' },
    ],
    hints: ['Seven is the middle of the journey. The Grand Warden is waiting at the end of this shore.', 'Grand Warden Isla says: go deeper than you think you can.', 'Trial Gate ahead. Unbeaten trail trainers keep it shut.'],
  },
  'isle-lancebank': {
    arrival: [['Captain Ode', 'Lancebank! The Cretaceous. Smell that? Flowers. The world never had those before now.'], ['Captain Ode', 'Two Wardens share this island. Flora keeps the meadows. Past her hall, Regina keeps the badlands.']],
    sign: 'LANCEBANK. Late Cretaceous Period, about 68 million years ago. The last of the giant dinosaurs, and the first flowers.',
    ranger: { name: 'Reyes', line: 'Lancebank camp. Big teeth out there. Let us get your team ready.' }, outfitter: 'Poppy',
    medic: { name: 'Clover', line: 'Petals in your hair and scratches on your team. Sit down, dear.' },
    trainers: [
      T('lancebank-june', 'Birdwatcher', 'June', 'student', 'Did you know birds are living dinosaurs? Meet their cousins!', 'Your team flew higher.', 'Feathers win!', 'Velociraptor had feathers and was about the size of a turkey.'),
      T('lancebank-hank', 'Rancher', 'Hank', 'hiker', 'I herd duckbills for a living. Yee-haw, battle!', 'Round me up and call me beaten.', 'Git along now!', 'Maiasaura means "good mother lizard". It was found beside nests full of babies.'),
      T('lancebank-vi', 'Botanist', 'Vi', 'assistant', 'Careful of the flowers! Oh, you want a battle? Lovely.', 'You have grown on me.', 'Nipped in the bud.', 'Triceratops had a beak like a parrot at the front, and hundreds of teeth packed at the back for slicing plants.'),
      T('lancebank-rory', 'Kid', 'Rory', 'kid', 'RAWR! I am a dinosaur!', 'Rawr. A very small rawr.', 'RAWR means I win!', 'Pachycephalosaurus had a dome of solid bone on its head, about 25 centimetres thick.', true),
    ],
    locals: [
      { name: 'Hiker', sprite: 'hiker', line: 'Healed wounds on Triceratops frills show they really did lock horns with each other.' },
      { name: 'Researcher', sprite: 'assistant', line: 'Ankylosaurus swung a heavy club of bone on its tail. A big one could hit hard enough to break bone.' },
    ],
    hints: ['Flowers lean toward the hall. Even they can feel the Rift.', 'Warden Flora says: small new things matter most.', 'Trial Gate ahead. Unbeaten trail trainers keep it shut.'],
  },
  'isle-lancebank-2': {
    arrival: [['', 'Past the hall the land turns wild and bare. These are the Lancebank Badlands, home of the biggest hunters that ever walked.']],
    sign: 'LANCEBANK BADLANDS. Late Cretaceous Period. Tyrant dinosaurs hunt here, and giant reptiles rule the inland sea.',
    medic: { name: 'Flint', line: 'You made it past the big ones? Sit. I will see to your team.' },
    trainers: [
      T('badlands-rook', 'Sea Captain', 'Rook', 'hunter', 'The inland sea is mine. Brave the deep!', 'Sunk by a landlubber!', 'Back to shore with you.', 'Mosasaurus was a giant sea lizard, kin to monitor lizards and snakes.'),
      T('badlands-tess', 'Tracker', 'Tess', 'ranger', 'Big tracks. Fresh. Yours are smaller. Battle?', 'You leave a big mark.', 'Tracked and beaten.', 'Tyrannosaurus could bite through bone. Bits of bone turn up in its fossil droppings.'),
      T('badlands-cy', 'Pilot', 'Cy', 'hiker', 'I fly a glider. Quetzalcoatlus flies better. Let me show you.', 'Grounded.', 'Clear skies for me!', 'Quetzalcoatlus stood as tall as a giraffe, with wings about ten metres across.'),
      T('badlands-li', 'Professor', 'Li', 'professor', 'Spinosaurus: swimmer or wader? We argue all day. Let us settle a battle instead.', 'I concede the point.', 'My argument stands.', 'Scientists still argue about how well Spinosaurus could swim. The journal marks it Contested.', true),
    ],
    locals: [
      { name: 'Geologist', sprite: 'hiker', line: 'A rock from space about ten kilometres wide hit the Earth 66 million years ago. It ended the age of the giant dinosaurs.' },
      { name: 'Birdwatcher', sprite: 'student', line: 'Birds are the only dinosaurs that lived through the great extinction. So dinosaurs are still with us!' },
    ],
    hints: ['Something huge walked here. The footprints are full of rain.', 'Warden Regina says: a ruler looks after the small.', 'Trial Gate ahead. Unbeaten trail trainers keep it shut.'],
  },
  'isle-oilshale': {
    arrival: [['Captain Ode', 'Oilshale Hollow. The giant dinosaurs are gone. Now the mammals get their turn, and some of them grow huge.'], ['Captain Ode', 'Ten layers down this road, ranger. Warden Moss is shy. Knock softly.']],
    sign: 'OILSHALE HOLLOW. Paleogene and Neogene Periods, from 66 to about 3 million years ago. The Age of Mammals.',
    ranger: { name: 'Lise', line: 'Oilshale camp, by the lake. Warm, isn\'t it? Rest here.' }, outfitter: 'Birch',
    medic: { name: 'Hazel', line: 'Shh, the little ones are napping. Come, I will tend your team quietly.' },
    trainers: [
      T('oilshale-ida', 'Student', 'Ida', 'student', 'My thesis is on early mammals. My team is my research!', 'Peer review: you win.', 'Published!', 'The first horses were about the size of a fox, and they walked on several toes instead of one hoof.'),
      T('oilshale-wade', 'Angler', 'Wade', 'hiker', 'Giant sharks in the sea, and whales too. Let\'s go!', 'That is the one that got away.', 'Reeled in!', 'Basilosaurus means "king lizard", but it was a whale. It still had tiny back legs.'),
      T('oilshale-bao', 'Snake Keeper', 'Bao', 'hunter', 'My favourite animal is thirteen metres of snake. Battle?', 'Squeezed out.', 'All wrapped up!', 'Titanoboa was about 13 metres long and weighed more than a tonne. It lived about 60 million years ago.'),
      T('oilshale-fern', 'Kid', 'Fern', 'kid', 'My tooth fell out! A Megalodon tooth is way bigger. Battle!', 'I want my tooth back.', 'Chomp!', 'A Megalodon tooth can be as big as a grown-up\'s hand.', true),
    ],
    locals: [
      { name: 'Researcher', sprite: 'assistant', line: 'Whales came from four-legged land animals. Ambulocetus, the "walking whale", could both walk and swim.' },
      { name: 'Hiker', sprite: 'hiker', line: 'Paraceratherium was a rhino with no horn, and one of the biggest land mammals ever. It browsed in the treetops.' },
    ],
    hints: ['The lake is too still. Even the Rift seems to be holding its breath.', 'Warden Moss says: quiet patience wins in the end.', 'Trial Gate ahead. Unbeaten trail trainers keep it shut.'],
  },
  'isle-mammoth': {
    arrival: [['Captain Ode', 'Mammoth Steppe. The Ice Age. Button your coat! Out there walk the woolly giants.'], ['Captain Ode', 'This is the last island, ranger. Two halls. Sigrid keeps the first. The second has had no Warden for years.']],
    sign: 'MAMMOTH STEPPE. Pleistocene Epoch, the Ice Age, about 20,000 years ago. Woolly giants roam the cold grassland.',
    ranger: { name: 'Nanuq', line: 'Brr! Mammoth Steppe camp. Warm up by the fire and let me tend your team.' }, outfitter: 'Yuki',
    medic: { name: 'Ember', line: 'Come in out of the wind. Hot soup, and a look at your team.' },
    trainers: [
      T('mammoth-anya', 'Tracker', 'Anya', 'hunter', 'I follow tracks in the snow. Yours led straight to a battle.', 'I lost the trail on that one.', 'Tracked and caught!', 'The antlers of the Irish Elk were about 3.6 metres across, and it grew a new pair every year.'),
      T('mammoth-ward', 'Explorer', 'Ward', 'hiker', 'I have come from the far south, where the giants have pouches. Battle me!', 'Well played, friend.', 'That was close!', 'Diprotodon was the biggest marsupial ever: a wombat cousin as big as a rhino.'),
      T('mammoth-tuva', 'Herder', 'Tuva', 'student', 'Cold toes, warm heart, strong team. Ready?', 'You warmed me right up.', 'Brr. Better luck next time.', 'Woolly mammoths had small ears and a thick coat to keep the heat in. Whole frozen ones have been found in the ground.'),
      T('mammoth-ollie', 'Kid', 'Ollie', 'kid', 'Snowball fight! Wait, no. Creature fight!', 'My hands are cold anyway.', 'Splat! I win!', 'The sabre teeth of Smilodon grew up to 28 centimetres long.', true),
    ],
    locals: [
      { name: 'Artist', sprite: 'student', line: 'Ice Age people painted cave lions on cave walls. The pictures show them without manes.' },
      { name: 'Kid', sprite: 'kid', line: 'There was a giant beaver in the Ice Age. It was as big as a black bear!' },
    ],
    hints: ['Someone has swept the snow from the path to the far hall. Someone is expecting you.', 'Warden Sigrid says: nobody lasts alone.', 'Trial Gate ahead. Unbeaten trail trainers keep it shut.'],
  },
  'isle-mammoth-2': {
    arrival: [['', 'Glacier Pass. The last stretch of the last layer. The air shimmers here: the Rift is worn thin.'], ['', 'Far up the pass, torches burn outside a hall that should be empty.']],
    sign: 'GLACIER PASS. Pleistocene Epoch. Ice, wind and the hardiest animals of the Ice Age. The twelfth Trial Hall stands at the top.',
    medic: { name: 'Frost', line: 'Last tent before the top. Let me make sure your team is ready.' },
    trainers: [
      T('glacier-bjorn', 'Ice Fisher', 'Bjorn', 'hiker', 'Nothing is biting today. Except my team!', 'Not even a nibble.', 'Caught one!', 'The short-faced bear was one of the biggest bears ever. Standing up, it was over three metres tall.'),
      T('glacier-saga', 'Storyteller', 'Saga', 'assistant', 'Every tale needs a hard chapter near the end. I am yours.', 'And the hero walked on.', 'The tale is not over. Try again.', 'The Siberian Unicorn was real: a giant Ice Age rhino. Scientists think it carried one huge horn.'),
      T('glacier-inga', 'Scout', 'Inga', 'ranger', 'I am the last scout before the hall. Nobody gets by untested.', 'Go on. The Keeper is waiting.', 'Rest, and try me again.', 'Dire wolves were not close kin of grey wolves. Their DNA shows the two lines split millions of years ago.'),
      T('glacier-lumi', 'Kid', 'Lumi', 'kid', 'I made a snow mammoth! It is my team mascot. Fight!', 'The snow mammoth melted a little.', 'Snow mammoth wins!', 'A frozen baby mammoth named Lyuba still had her mother\'s milk in her stomach after about 42,000 years.', true),
    ],
    locals: [
      { name: 'Researcher', sprite: 'assistant', line: 'Giant ground sloths were as heavy as elephants. They walked on the sides of their feet because of their huge claws.' },
      { name: 'Hiker', sprite: 'hiker', line: 'Glyptodon was a cousin of armadillos, with a bony shell as big as a small car.' },
    ],
    hints: ['Sneaker prints in the snow. Reza came this way.', 'The twelfth hall has had no Warden for years. So who lit the torches?', 'The last Trial Gate. Unbeaten trail trainers keep it shut.'],
  },
};

export interface WardenText { sprite: string; pre: string[]; lose: string[]; /** One true fact about the era, told after the Seal is given. */ fact: string; win: string; after: string; reward: [item: string, count: number] }
/** Trial number -> the Warden's words. Names and seals live in src/world/story.ts. {seal} is filled in by the generator. */
export const WARDENS: Record<number, WardenText> = {
  1: { sprite: 'hiker', reward: ['resin-capsule', 3],
    pre: ['So you are Ione\'s new ranger. I am Bram, Warden of the Jurassic plains.', 'A Warden keeps one layer of time steady. Mine has wobbled ever since the Rift began to fray.', 'Grow slow, grow strong: that is the sauropod way. Show me how you have grown!'],
    lose: ['Ho ho! Well grown indeed.', 'Take the {seal}. Feel that? The ground has stopped humming. One layer is steady again.'],
    fact: 'Here is a true thing to carry with you: one Allosaurus fossil has a wound that fits a Stegosaurus tail spike. The plant-eaters fought back!',
    win: 'Not yet, sprout. Rest at the tent and come again.', after: 'Eleven more Wardens wait across the Rift. Go gently, and go far.' },
  2: { sprite: 'assistant', reward: ['cycad-salve', 3],
    pre: ['Hush. Listen to the water. I am Pearl, Warden of the first seas.', 'Here, life tried everything for the first time. Eyes. Legs. Shells. Curiosity is the oldest strength there is.', 'Come. Let us be curious about each other.'],
    lose: ['Oh! How lovely. I did not see that coming.', 'The {seal} is yours. Look: the tide has gone calm.'],
    fact: 'Remember this: almost every main group of animals alive today first shows up in Cambrian rocks. This is where the big family began.',
    win: 'The sea is patient. So am I. Come back.', after: 'When you feel small, remember that everything started small.' },
  3: { sprite: 'hunter', reward: ['resin-capsule', 5],
    pre: ['Ahoy! Finn, Warden of the Age of Fishes!', 'My motto: take the first step. A fish did it once, and look where that got us all!', 'So step up!'],
    lose: ['Hooked, landed and beaten! Ha!', 'Here is the {seal}. The reef has stopped shivering.'],
    fact: 'My favourite true thing: Tiktaalik was a fish with a neck, lungs and strong front fins. It could prop itself up, like doing a push-up.',
    win: 'Back in the water with you! Try again.', after: 'First steps are always wobbly. Take them anyway.' },
  4: { sprite: 'outfitter', reward: ['reviving-root', 2],
    pre: ['Mind the soot. I am Ember, Warden of the coal forests.', 'Everything here grows big because it takes a deep breath first. Trees. Bugs. Me.', 'Deep breath, ranger. And go!'],
    lose: ['Phew! You burned brighter.', 'The {seal} is yours. Hear that? The mire has gone quiet.'],
    fact: 'A true thing for your journal: the coal people burn is made from swamp forests like this one, pressed under the ground for about 300 million years.',
    win: 'Out of puff? Catch your breath and come back.', after: 'Take a deep breath before every big thing. It works for bugs.' },
  5: { sprite: 'ranger', reward: ['horsetail-tonic', 3],
    pre: ['Sit. Drink. Then we battle. I am Sol, Warden of the red lands.', 'This layer ends in the worst die-off the world has ever known. What I teach is how to last.', 'Show me you can last.'],
    lose: ['Hm. You last longer than I do. Good.', 'Take the {seal}. The dust storms will settle now.'],
    fact: 'Know this: at the end of the Permian, most kinds of living things died out. It is called the Great Dying. The few that lived on gave rise to everything after. You included.',
    win: 'You wilted. Drink, rest, return.', after: 'When it gets hard, be a Lystrosaurus. Keep going.' },
  6: { sprite: 'student', reward: ['copal-capsule', 3],
    pre: ['You made it! I am Dawn, Warden of the first dinosaurs. I ran three laps while I waited.', 'My layer is all about new starts. Small, quick, and ready to change!', 'On your marks. Get set. Battle!'],
    lose: ['Whew! You were quicker to change than I was.', 'The {seal}! Look, the sand has stopped sliding about. Six layers steady. That is half the Rift!'],
    fact: 'True thing, quick: the first dinosaurs were small. In the Triassic the top hunters were cousins of crocodiles, not dinosaurs.',
    win: 'False start! Go again when you are ready.', after: 'New starts are the best. I should know. I am named after one.' },
  7: { sprite: 'hunter', reward: ['ginkgo-draught', 2],
    pre: ['Welcome home, ranger. I am Isla, Grand Warden of the Jurassic sea.', 'You have walked the old layers. The sea teaches one more thing: go deeper than you think you can.', 'Dive in.'],
    lose: ['Deep, and deeper still. Well swum.', 'Take the {seal}. The coast is calm, and seven layers hold.'],
    fact: 'A true thing from the deep: ichthyosaurs looked like dolphins, but they were reptiles. They even gave birth to live young under the water.',
    win: 'Out of your depth, for now. Come back.', after: 'Big teeth lie ahead in the Cretaceous. Go deep, ranger.' },
  8: { sprite: 'assistant', reward: ['deep-amber-capsule', 2],
    pre: ['Oh, hello, dear! Mind the petals. I am Flora, Warden of the first flowers.', 'Something new bloomed in my layer, and the whole world changed colour. Small new things matter most.', 'Now then. Let us see you bloom.'],
    lose: ['Oh, bravo! In full bloom.', 'The {seal}, with my love. The meadow has stopped wilting.'],
    fact: 'A true thing: the oldest flowers we are sure of come from the Cretaceous. Stegosaurus never saw a single one.',
    win: 'Not quite in bloom yet, dear. Try again.', after: 'The badlands lie past my hall. Regina keeps them. She is loud, but kind.' },
  9: { sprite: 'hiker', reward: ['ginkgo-draught', 3],
    pre: ['HALT! You stand before Regina, Warden of the tyrant kings!', 'The biggest hunters that ever walked are in my care. A ruler must be strong AND look after the small. Both!', 'Now. Show me a royal battle!'],
    lose: ['SPLENDID! Ahem. I mean: well fought.', 'Kneel. No, I am joking! Take the {seal}. The badlands are at peace.'],
    fact: 'A true thing, and a strange one: Tyrannosaurus lived closer in time to you than to Stegosaurus.',
    win: 'The crown stays here today. Come back stronger!', after: 'Rule kindly, little ranger.' },
  10: { sprite: 'student', reward: ['spring-flask', 2],
    pre: ['Oh! A visitor. Shh, the little ones are sleeping. I am Moss, Warden of the Age of Mammals.', 'When the giants fell, the small and careful ones were ready. Quiet patience wins in the end.', 'Let us battle. Quietly.'],
    lose: ['Well done. Very well done. I am clapping quietly.', 'The {seal} is yours. The lake has gone still again.'],
    fact: 'A true thing: the first horses were about the size of a fox, and the first whales walked on four legs.',
    win: 'Patience. Rest, then try once more.', after: 'Only the Ice Age is left. Dress warmly, please.' },
  11: { sprite: 'hunter', reward: ['reviving-root', 3],
    pre: ['You walked a long way to stand in the cold with me. I am Sigrid, Warden of the Ice Age herds.', 'Out here nobody lasts alone. The herd keeps you warm. Is your team a herd?', 'Show me.'],
    lose: ['A true herd. You move as one.', 'Take the {seal}. Eleven layers hold.'],
    fact: 'A true thing: the last woolly mammoths lived on Wrangel Island until about 4,000 years ago. The Great Pyramid of Egypt was already standing.',
    win: 'The cold found the gaps in your herd. Warm up and return.', after: 'The twelfth hall is up Glacier Pass. It has had no Warden for years. Yet someone lit its torches this morning.' },
  12: { sprite: 'professor', reward: ['spring-flask', 3],
    pre: ['Hello, {player}. Surprised? I should have told you long ago.', 'I am the twelfth Warden. For years I have held the Rift shut on my own, and I grew tired. That is why it frayed.', 'I did not send you out to mend my mistake. I sent you to see if you could be what comes next.', 'One last lesson. Give it everything!'],
    lose: ['Oh, well done. Well done, {player}!', 'Here is the {seal}. That makes twelve.'],
    fact: 'One last true thing: the Ice Age ended only about 11,700 years ago. People just like us walked beside mammoths, and painted them on cave walls.',
    win: 'Almost. Rest by Reza\'s fire, then come and show me again.', after: 'Twelve layers, steady and safe. And all of them yours to look after, Rift Keeper.' },
};
