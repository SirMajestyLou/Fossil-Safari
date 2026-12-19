// The agreed 0.3.0 roster (150 ids, by island) so art can be checked before the content files are merged.
export const ROSTER: Record<string, string[]> = {
  cambria: 'anomalocaris olenoides hallucigenia opabinia wiwaxia pikaia marrella'.split(' '),
  devonia: 'dunkleosteus tiktaalik ichthyostega acanthostega jaekelopterus cladoselache bothriolepis eusthenopteron agoniatites'.split(' '),
  coalmire: 'meganeura arthropleura pulmonoscorpius hylonomus tullimonstrum edestus stethacanthus megarachne crassigyrinus'.split(' '),
  redbed: 'dimetrodon edaphosaurus inostrancevia helicoprion diplocaulus scutosaurus moschops lystrosaurus eryops estemmenosuchus cotylorhynchus'.split(' '),
  dunewater: 'coelophysis eoraptor herrerasaurus plateosaurus postosuchus desmatosuchus placerias nothosaurus shonisaurus tanystropheus eudimorphodon cynognathus mastodonsaurus'.split(' '),
  marrow: 'allosaurus stegosaurus camarasaurus dryosaurus ornitholestes brachiosaurus diplodocus apatosaurus brontosaurus ceratosaurus torvosaurus camptosaurus gargoyleosaurus archaeopteryx compsognathus rhamphorhynchus dilophosaurus megalosaurus kentrosaurus pterodactylus dimorphodon ichthyosaurus plesiosaurus liopleurodon mamenchisaurus yangchuanosaurus'.split(' '),
  lancebank: 'tyrannosaurus triceratops velociraptor ankylosaurus spinosaurus giganotosaurus carnotaurus deinonychus utahraptor therizinosaurus gallimimus oviraptor iguanodon parasaurolophus edmontosaurus maiasaura pachycephalosaurus styracosaurus protoceratops argentinosaurus pteranodon quetzalcoatlus mosasaurus elasmosaurus archelon deinosuchus sarcosuchus microraptor baryonyx struthiomimus albertosaurus'.split(' '),
  oilshale: 'otodus titanoboa basilosaurus paraceratherium gastornis andrewsarchus uintatherium phorusrhacos daeodon eohippus deinotherium platybelodon alligator megacerops ambulocetus hyaenodon chalicotherium moeritherium'.split(' '),
  mammoth: 'mammuthus mammut palaeoloxodon smilodon homotherium panthera polar-bear cave-bear arctodus coelodonta elasmotherium megaloceros aenocyon megatherium glyptodon doedicurus castoroides diprotodon thylacoleo varanus dinornis teratornis macrauchenia gigantopithecus bison procoptodon'.split(' '),
};
export const ALL = Object.values(ROSTER).flat();
