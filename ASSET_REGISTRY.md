# Assets of the Athens experience

No model, texture, photo, font or sound was bought or taken from others. One outside data set shapes the land.

| File | What | Made by | Licence |
|---|---|---|---|
| `src/athens/img/dem.json`, `tools/athens/dem_raw.txt` | Heights of the basin of Athens | **EU-DEM v1.1**, European Union, Copernicus Land Monitoring Service, read through OpenTopoData; resampled and reshaped by us | Free use with attribution; notice in `NOTICE.md` and on the About page |
| `src/athens/img/people.bin/json` | 19 kinds of people, 5 animals, near and far | `tools/athens/people.py`, `statues.py`, sculpted in code | ours |
| `src/athens/img/statues.bin/json` | Athena Parthenos, Promachos, gable and metope figures, herm, Tyrannicides | `tools/athens/statues.py`; own shapes after descriptions, no scans | ours |
| `src/athens/img/frieze-*.webp`, `paintings.webp` | Our own frieze; panels for the Painted Stoa | `tools/athens/frieze.py`, `paintings.py` | ours |
| Marble, limestone, plaster, tiles, rock, ground, sea | Computed in shaders | `src/athens/world/materials.js`, `Land.jsx`, `water.js` | ours |
| Buildings, trees, pots, tools | Built in code | `src/athens/world/*.jsx` | ours |
| Sound (wind, crowd, cicadas, hammers, fountain, double pipe) | Made live in the browser; the tune is ours | `src/athens/sound.js` | ours |
| `src/site/img/athens-dawn, -open, -then, -now`, `public/og-athens.jpg` | Stills of our own scene | headless Chrome | ours |

Three plans on Wikimedia Commons were used to read positions (see the reference boards); none is copied. Tools not shipped: numpy, scikit-image, pyfqmr, OpenCV. No new npm dependency.

# Assets of the Babylon experience

No outside model, texture, photo, font or sound was added for Babylon. Nothing was bought.

| File | What | Made by | Licence |
|---|---|---|---|
| `src/babylon/img/relief-color.webp`, `relief-normal.webp`, `reliefs.json` | Lion, bull and dragon as relief: colour, normals, height grid | `tools/babylon/reliefs.py`, drawn from published measurements | ours |
| `src/babylon/img/bands.webp`, `throne.webp` | Rosette, stripe and triangle bands; throne-room front | `tools/babylon/ornament.py`, after the excavators' description | ours |
| `src/babylon/img/plants.webp` | Palm frond, reeds, barley | `tools/babylon/plants.py` | ours |
| Brick, plaster, glaze, paving, earth, water, sky | Computed in shaders | `src/babylon/world/materials.js`, `Land.jsx` | ours |
| People, animals, boats, houses, palms | Built in code | `src/babylon/world/*.jsx` | ours |
| Sound (wind, water, crowd, mallet, birds) | Made live in the browser | `src/babylon/sound.js` | ours |
| `src/site/img/babylon-*.webp/jpg`, `public/og-babylon.jpg` | Stills of our own 3D scene | headless Chrome | ours |

Python tools used to draw the pictures (not shipped): numpy, OpenCV, cairocffi. No new npm dependency.
