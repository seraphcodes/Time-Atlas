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
