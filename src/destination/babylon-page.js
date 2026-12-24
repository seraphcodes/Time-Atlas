// Words for the Babylon field guide. Claims come from
// src/babylon/content/babylon.js and HISTORICAL_SOURCES.md. Change a fact there
// first, then here. level: 'documented' | 'inferred' | 'invented'.
export { LEVELS } from './giza-page'

export const intro = {
  place: 'Babylon',
  date: '575 BC',
  region: 'Mesopotamia, the reign of Nebuchadnezzar II',
  lead: 'Fly in over the Euphrates at sunrise, walk between the lions to the Ishtar Gate, climb the ziggurat, stand before the king, and lose yourself in a market street.',
  cta: 'Enter Babylon, 575 BC',
  note: 'A guided flight, then free exploration in 3D. Made for phones and laptops. It is a big scene, so it takes a moment to load.',
  part: 'The great buildings stand where surveyed coordinates put them. Around them we built some 3,700 houses, the river, the walls, date gardens and fields, and gave the streets their people.',
  facts: [
    ['Inner city', 'about 1.8 × 2.7 km'],
    ['Ziggurat, base', '91.5 × 91.5 m'],
    ['Ziggurat, height', 'about 90 m, disputed'],
    ['Places you can open', '32'],
  ],
}

export const stops = [
  {
    title: 'Over the river',
    text: 'You begin on the Euphrates at sunrise, with the ziggurat dark against the light, then rise over the roofs. The river runs through the middle of the city, between double walls and a moat about 80 metres wide.',
    marks: [['documented', 'Walls, moat and the old course of the river'], ['invented', 'The fields and every ordinary house']],
  },
  {
    title: 'The Ishtar Gate and the lions',
    text: 'About 120 lions walk along the street walls towards you. Behind them rise bulls and dragons on blue glazed brick. Start the New Year procession and watch the gods ride out through the gate. The reliefs here are drawn from the measurements of the originals, as raised shapes with light falling across them, not flat pictures.',
    marks: [['documented', 'The plan, the animals, the paving, the 3% ramp'], ['inferred', 'Heights, arches, battlements and the rows on the lost upper part']],
  },
  {
    title: 'The ziggurat',
    text: 'Etemenanki, “foundation of heaven and earth”. Walk up the great stair to the first terrace, 33 metres above the court, and look over the city. Many scholars see it behind the story of the Tower of Babel.',
    marks: [['documented', 'The base and the three stairs'], ['inferred', 'Seven stages and 90 metres, from an ancient tablet; the link with Babel']],
  },
  {
    title: 'The palace of Nebuchadnezzar',
    text: 'Five courts lead from the street to the throne room, with its fifty-metre front of glazed columns and lions. Step out of the sun into the hall where the king receives his visitors.',
    marks: [['documented', 'The plan, the throne room and its glazed front'], ['invented', 'Throne, rugs, braziers and the people']],
  },
  {
    title: 'Everyday Babylon',
    text: 'A market with dates, pots and wool, lanes with saw-tooth walls, a house you can enter with its court, loom and bread oven, a potters’ yard with smoking kilns, the quay with its round boats, and a farm by a canal.',
    marks: [['documented', 'The house type, the street walls, the bridge piers'], ['invented', 'These particular stalls, workshops, families and fields']],
  },
  {
    title: 'The Hanging Gardens: history or legend?',
    text: 'Nobody has found them. The card tells you what ancient writers said, why archaeologists doubt it, and why some look to Nineveh instead. If you like, you can switch on a garden, clearly marked as imagined.',
    marks: [['inferred', 'What the ancient writers describe'], ['invented', 'The garden itself']],
  },
  {
    title: 'Then and now',
    text: 'Tap Today and the city melts into bare mounds. The ziggurat is a square of water, the palace walls are from the 1980s, and the gate’s oldest foundations still carry unglazed animals. Pale outlines show what is missing.',
    marks: [['documented', 'What survives and what was rebuilt'], ['inferred', 'The exact shape of the mounds and paths']],
  },
  {
    title: 'Your turn',
    text: 'Drag to look around, pinch to zoom, and tap a place to read about it. Walk here puts you on the ground: pinch, scroll or use the arrow keys to walk, or tap the ground to go there. Turn the sound on for river, crowd and wind.',
    marks: [],
  },
]

export const thenNow = {
  then: { label: '575 BC', text: 'Our reconstruction of Etemenanki, seven stages high, with the blue shrine the king describes.' },
  now: { label: 'Today', text: 'Our model of the same spot: a trench full of ground water where the baked bricks were dug out, with a pale outline of the lost tower.' },
}

export const ledger = [
  ['Positions of the gate, palaces, ziggurat and temples', 'documented', 'Map coordinates in Pedersén 2021, rounded to about 10 m; the South Palace is shifted 15 m to clear the street'],
  ['The Ishtar Gate was a double gate about 50 m long with a door 4.6 m wide', 'documented', 'Koldewey; Pedersén 2021'],
  ['The gate’s height, about 15 m in front and 20 m behind', 'inferred', 'Reconstructions compared by Pedersén'],
  ['About 120 lions along the Processional Way', 'inferred', 'Koldewey’s calculation from the wall panels'],
  ['Sizes of the lions, bulls and dragons', 'documented', 'Koldewey; Vorderasiatisches Museum'],
  ['The throne-room lions here are copies of the street lion; the originals held their tails raised', 'invented', 'A simplification of ours'],
  ['Late-afternoon light on the gate', 'inferred', 'The front faces north and is only sunlit then, in summer'],
  ['Etemenanki: base 91.5 m, three stairs on the south side', 'documented', 'Excavated foundations'],
  ['Etemenanki: seven stages, about 90 m high', 'inferred', 'The Esagila Tablet, copied in 229 BC; A. R. George reads it as an ideal, not a survey'],
  ['Etemenanki’s shrine in blue glaze', 'inferred', 'Nebuchadnezzar’s inscriptions; no such brick has been identified'],
  ['The South Palace: five courts and a throne room of about 52 × 17 m', 'documented', 'Excavated plan'],
  ['Heights and roofs of the palace; most of its small courts', 'inferred', 'Wall thickness and beam holes'],
  ['White temples with black panels', 'inferred', 'Lime plaster and bitumen found on inner walls'],
  ['The bridge: brick piers of 21 × 9 m over about 126 m', 'documented', 'Excavated piers'],
  ['Houses round a court, saw-tooth walls, no windows, bent entrances', 'documented', 'The Merkes excavations; H. Baker'],
  ['Every single house outside Merkes, and how dense each district was', 'invented', 'Fitted to the known streets and walls'],
  ['Long tunics, shawls, headbands and staffs', 'inferred', 'Herodotus, a century later, and reliefs; women’s dress is poorly known'],
  ['The faces, colours and movements of the people', 'invented', 'Simplified figures'],
  ['Round boats of hides carrying jars', 'documented', 'Herodotus 1.194'],
  ['The market, the potters’ yard and the farm', 'invented', 'Typical of the region; not excavated at these spots'],
  ['The New Year procession: the gods left by this gate, the king at Marduk’s side', 'documented', 'Ritual texts and inscriptions, through Livius.org and ASOR'],
  ['The order of march, the wagons, the statues and the crowd', 'invented', 'Our staging'],
  ['The Hanging Gardens', 'invented', 'Never found; shown only when you ask for them'],
  ['Today: the water-filled square of the ziggurat, the mounds, the walls rebuilt in the 1980s', 'documented', 'Pedersén 2021; UNESCO 2009'],
  ['Today: the line of the modern river and paths, the palace on its hill', 'inferred', 'Approximate positions'],
]

export { babylonSources as sources } from '../site/credits'

export const next = { place: 'Rome', date: 'AD 100', status: 'Open now', href: 'destinations/rome/' }
