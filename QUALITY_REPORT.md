# Babylon: quality report (24 December 2026)

All checks ran in a cloud workspace **without a graphics card** (Chrome with software rendering). No real phone or laptop has run this yet. Frame times here only compare builds with each other.

## Tests
| Check | Result |
|---|---|
| Production build | passes; Vite notes one chunk over 500 kB (three.js, as before) |
| 11 addresses of the site, phone and desktop size (22 loads), Giza and Rome included | no console errors, no failed requests, no sideways overflow |
| 32 places (24 in 575 BC, 8 today) opened through the real interface | each opens its card and view |
| 14 walking routes: road, both gates, precinct, ziggurat stairs, terrace, Esagila, palace to throne, market, house and its roof, bridge, quay, temple, potters, city gate | walkable end to end |
| Accessibility (axe, WCAG 2.2 AA and best practice): field guide, title, explore, card, today | 0 violations. Text over the moving 3D picture cannot be judged by the tool |
| Memory: era switched 6 times, garden 6 times | stable after one leak was found and fixed |

## Cost
| | Desktop tier | Phone tier |
|---|---|---|
| Triangles per frame with shadows, at the gate | about 2.0 million | about 0.97 million |
| Air view | about 2.3 million | about 0.81 million |
| Market | about 1.5 million | about 0.80 million |
| Draw calls | 110 to 260 | 115 to 170 |
| New pictures downloaded | about 0.5 MB | the same |

Load on a simulated 9 Mbit/s phone connection: about 1.4 s to download 1.2 MB, about 1.1 s to build the city on this machine's processor. The first picture then takes several more seconds here only because there is no graphics chip.

Rome's phone tier was 0.7 to 0.9 million, so phones should feel similar. That is a guess until someone tries.

## Visual review: what was found and fixed
- Ground showed through the paving; walls and clay too orange; blue too dark, then too bright
- City gap between palace and ziggurat; groves too thin; fields ran up to the palace wall
- Houses and trees crashed the test renderer (batched drawing), replaced by plain instancing
- Skin too pale, robes too bright, feet sliding out from under long robes; cloth now has folds
- Shaded side of leaves and barley went black-orange
- Ziggurat washed out in the morning light; baked brick looked like planks
- Temple dado broken into boxes; breccia looked like lit windows
- Two palace views started under the floor; stairs, a roof hatch, a city gate and the house door were blocked

## Known limits
- Stylised, not photoreal. People have simple modelled faces and hands, no skin or cloth textures.
- Jumps into rooms and between streets now fade; long flights from the air can still brush past walls.
- The procession loops along the street; wagons do not turn and pass through walkers if you stand in the way.
- Hero lines such as "about 120 lions" are Koldewey's calculation; our street shows 60 a side.
- Line of the outer wall, farm canals, Summer Palace position and today's river are simplified.
- Sound was tested for errors, not listened to.
