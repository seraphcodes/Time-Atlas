// Words for the Athens field guide. Claims come from
// src/athens/content/athens.js and HISTORICAL_SOURCES.md. Change a fact there
// first, then here. level: 'documented' | 'inferred' | 'invented'.
export { LEVELS } from './giza-page'

export const intro = {
  place: 'Athens',
  date: '430 BC',
  region: 'Attica, the age of Pericles',
  lead: 'See the Acropolis at first light, climb the ramp to a Parthenon that is two years old, stand before Athena in gold and ivory, and go down to the square where Socrates is asking questions.',
  cta: 'Enter Athens, 430 BC',
  note: 'A guided flight, then free exploration in 3D. Made for phones and laptops. It is a big scene, so it takes a moment to load.',
  part: 'The land is the real land, from a European elevation model. The public buildings stand where excavated plans put them. Around them we built some seven thousand houses, the walls, olive groves and the people.',
  facts: [
    ['Parthenon', '69.5 × 30.9 m, 46 outer columns'],
    ['Athena Parthenos', 'about 11.5 m of gold and ivory'],
    ['City wall', 'about 6 km round'],
    ['Places you can open', '42, then and now'],
  ],
}

export const stops = [
  {
    title: 'A rock at sunrise',
    text: 'You begin over the roofs with the Acropolis against the first light, then draw back until the Long Walls run out under you to the sea, and come in again round the rock.',
    marks: [['documented', 'The hills, the line of the walls, the streets round the rock'], ['invented', 'Every ordinary house and field']],
  },
  {
    title: 'The Parthenon, painted',
    text: 'Fluted columns that swell and a floor that curves, 92 carved panels, two crowded gables and a frieze 160 metres long, in blue, red and gold. Walk between the columns and in through the east door to the great statue.',
    marks: [['documented', 'Plan, sizes, curves, and what the sculptures were about'], ['inferred', 'The colours, the statue’s details, the inside of the roof'], ['invented', 'The lost middle of the east gable']],
  },
  {
    title: 'The Agora and Socrates',
    text: 'Stalls under awnings, plane trees, the round house of the city’s presidents, the king archon’s stoa and the Painted Stoa. By a shoemaker’s shop a man in an old cloak is asking what courage is.',
    marks: [['documented', 'The public buildings, Simon’s house, the plane trees'], ['invented', 'The stalls, the faces and this conversation']],
  },
  {
    title: 'The people decide',
    text: 'On the Pnyx thousands of men sit on the bare hill. Start a debate and watch the hands go up. The card also says who was not there: women, settled foreigners and the enslaved.',
    marks: [['documented', 'The place, the vote by raised hands, the quorum of 6,000'], ['inferred', 'The speaker’s platform'], ['invented', 'The words of the debate']],
  },
  {
    title: 'Behind the walls',
    text: 'A family house with its court, loom and dining room, a potters’ yard where the wheels turn and a kiln smokes, marble workers, bronze casters and a wine shop.',
    marks: [['documented', 'House plans, looms, kilns and how the pots were made'], ['invented', 'These particular families and workshops']],
  },
  {
    title: 'A theatre of wood',
    text: 'No marble half circle yet: wooden benches on a slope, a dancing floor, a painted stage hut and fifteen masked dancers. Next to it the Odeion of Pericles, a forest of ninety posts.',
    marks: [['inferred', 'The straight benches and the stage building'], ['invented', 'The few lines they speak, which are ours']],
  },
  {
    title: 'Then and now',
    text: 'Tap Today and the paint is gone, the Erechtheion and the later stoas appear in cool grey, and the modern city fills the plain. Pale outlines show what is missing.',
    marks: [['documented', 'What stands and what came later'], ['inferred', 'Which single stones stand where']],
  },
  {
    title: 'Your turn',
    text: 'Drag to look around, pinch to zoom, and tap a place to read about it. Walk here puts you on the ground: pinch, scroll or use the arrow keys to walk, or tap the ground to go there. Turn the sound on for wind, cicadas, crowd and hammers.',
    marks: [],
  },
]

export const thenNow = {
  then: { label: '430 BC', text: 'Our reconstruction of the Parthenon two years after its sculptures were finished. The colours follow traces but are partly guesswork.' },
  now: { label: 'Today', text: 'Our model of the same view. An explosion in 1687 destroyed the middle; much of the sculpture is in Athens and London.' },
}

export const ledger = [
  ['The shape of the hills and the plain', 'documented', 'EU-DEM elevation model; cliffs, Areopagus and Pnyx reshaped by hand, and the Agora lowered to its ancient level'],
  ['Positions of the Parthenon, Propylaia, Agora buildings, Pnyx, theatre and gates', 'documented', 'Published plans matched to coordinates, good to a few metres'],
  ['Parthenon: 69.5 × 30.9 m, 8 × 17 columns 10.43 m high, floor curved by 11 cm', 'documented', 'Surveys by Orlandos and Korres'],
  ['Blue, red and gold paint', 'inferred', 'Traces on the marbles and on other buildings; the pattern is ours'],
  ['The gable sculptures', 'inferred', 'Drawings of 1674, Pausanias and surviving pieces; the centre of the east gable is invented'],
  ['Our frieze', 'invented', 'Carved by our own scripts after the known subjects and order, not a copy of the slabs'],
  ['Athena Parthenos: gold and ivory, about 11.5 m, Victory on her hand', 'documented', 'Pausanias, Thucydides, small Roman copies'],
  ['Her face, colours and the column under her hand', 'inferred', 'Copies differ; the column is debated'],
  ['Propylaia unfinished, with lifting knobs left on the walls', 'documented', 'The building itself'],
  ['No Nike temple, Erechtheion or Stoa of Attalos', 'documented', 'All later than 430 BC'],
  ['A patched-up west room of the old Athena temple', 'inferred', 'Disputed among scholars'],
  ['Temple of Hephaistos still without a roof', 'inferred', 'Begun about 449, finished about 421–415 BC; the exact state in 430 is unknown'],
  ['Royal Stoa, Tholos, Old Council House, Painted Stoa', 'documented', 'American School excavations in the Agora'],
  ['The panels in the Painted Stoa', 'invented', 'The real pictures are lost'],
  ['A law court in the walled enclosure', 'inferred', 'Many now think it was a shrine of Aiakos'],
  ['Simon the shoemaker by the Agora', 'inferred', 'Hobnails and a cup with his name; Diogenes Laertius tells the story'],
  ['Socrates’ looks and gestures', 'invented', 'After later portraits; no words are put in his mouth'],
  ['Pnyx: seats on the bare slope, facing the city', 'documented', 'Kourouniotes and Thompson 1932'],
  ['The debate and the lines in the theatre', 'invented', 'Written by us and labelled so'],
  ['Straight banks of wooden benches in the theatre', 'inferred', 'Post-holes and early seats; still debated'],
  ['The pyramid roof of the Odeion', 'inferred', 'Plutarch and Pausanias; ninety posts from partial digs'],
  ['Houses round a court, dining room, looms', 'documented', 'Excavated houses and finds'],
  ['Every single house, its place and its family', 'invented', 'Fitted between the known streets and walls'],
  ['Clothes', 'inferred', 'Vase paintings and sculpture'],
  ['The order of the Panathenaic procession', 'inferred', 'Texts and the frieze; numbers and faces are ours'],
  ['A peaceful day in 430 BC', 'invented', 'In fact there was war, and the plague began that year'],
  ['Today: standing columns, later buildings, modern town', 'inferred', 'Simplified; the modern houses are generic'],
]

export { athensSources as sources } from '../site/credits'

export const next = { place: 'Babylon', date: '575 BC', status: 'Open now', href: 'destinations/babylon/' }
