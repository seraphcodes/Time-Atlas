# Release checklist: Rome, AD 100 (milestone 3)

Branch `rome-100-ad`. Nothing here is deployed. You merge and deploy yourself.

## 1. On your phone, on the Vercel branch preview

Open the preview link (Vercel dashboard → Deployments → the `rome-100-ad` preview, or the PR page on GitHub). Do these in order and note anything that feels wrong.

- [ ] **Load.** `/experience/rome-100-ad/` shows the loading screen, then the aerial descent. Note roughly how many seconds that takes.
- [ ] **Smoothness.** Scroll down through the four captions. Is it smooth? If it stutters badly, open the same page with `?q=low` added to the address and compare.
- [ ] **Look and zoom.** Drag to look around, pinch to zoom, double tap to go home.
- [ ] **A card.** Tap the Colosseum. The card opens, the camera frames the building above it, "Close" works.
- [ ] **Then and now.** Tap **Today** in the top corner. The ghost outlines appear. Tap **AD 100** to come back. An open card turns into its twin.
- [ ] **Walk.** Tap **Walk here**, drag to look, pinch to walk, tap the ground to go there. Walk into a house wall: you should stop, not pass through. **Fly up** returns you.
- [ ] **Turn the phone sideways** and back. Nothing should break or get cut off.
- [ ] **Other pages.** Home, Explore, Timeline, the Rome field guide (`/destinations/rome/`), About. Giza still works.
- [ ] **Frame rate in Today mode** (the one thing I could not test): walk through the Forum in Today and note if it drops.

## 2. Before you merge

- [ ] Open a pull request from `rome-100-ad` into `main` and read the file list once (about 60 files).
- [ ] About page credits list the Rome pictures and sources (they do; check the wording suits you).
- [ ] Imprint details are still yours and still what you want public.
- [ ] Sharing: the share picture (`og-rome.jpg`) is served from the production address, so a link preview for the Rome pages only works **after** the merge. After you deploy, paste the Rome link into a chat app to check it.

## 3. Deploy and roll back

1. Merge the pull request into `main`. Vercel deploys production by itself.
2. Open the live site on your phone and repeat section 1 quickly.
3. If something is badly wrong: on GitHub, open the merged pull request and press **Revert**, then merge the revert. Vercel redeploys the old version in a minute. Giza and the other pages are not touched by Rome, so they keep working either way.

## 4. What was checked in session 9

| Area | Result |
|---|---|
| Build | `npm run build` passes |
| Console | No errors on Rome, the Rome field guide, Home, About, Giza (headless Chrome, phone size, touch) |
| Accessibility | axe-core (WCAG 2.2 AA and best practice): 0 violations on the field guide, the hero, the orbit view, an open card and Today mode. Axe cannot judge text over the 3D picture, so chip contrast was raised by hand |
| Keyboard | Tab reaches the place list; Enter opens a card; Escape closes it and focus returns |
| Reduced motion | Flights shorten, the destination ring stops pulsing, the loading bar stops sliding |
| Performance | See HANDOFF.md, "Session 9". Measured in software rendering, so only before/after comparisons are meaningful |
| Facts | Lateran doors, the obelisk, the Via dei Fori Imperiali and the Colosseum axis checked again. One claim was too broad and was changed (FACT-CHECK-ROME.md, session 9) |

## 5. Known limits you are releasing with

- Not tested on a real phone by me. Your check above is the real test.
- Walking passes through monuments (houses block you). Said in the walk hint.
- The Palatine ruins, the Theatre of Marcellus and the Pantheon's piazza are outlines in Today mode.
- The terrain is AD 100 ground, so the modern road rides over the hill it removed. Said on the card.
- The crowd does not move out of your way, and it is thin in places.
- Claridge (2010) and Coarelli (2014) were never read directly; the Colosseum's axis is good to about ten degrees.
- The first load builds the whole city in your phone (a second or two of work after the download).
