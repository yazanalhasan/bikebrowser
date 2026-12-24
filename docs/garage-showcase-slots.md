# Garage showcase: art slots (overnight plan, step 3)

> **Status refreshed 2026-12-24** (verified on `main` @ 63b95522). The art now **exists**: all five files are in the repo, committed in e4db7855 ("art(card-40): add Garage Showcase drivetrain sprites", Card #40 / PR #27 approved), registered in `src/game/assets/act1ArtRegistry.js` (`ART.showcase_stand`, `ART.showcase_bike_on_stand`, `ACT1_SHOWCASE_SHEETS`), listed in `docs/act1-art-manifest.json` (origin `authored`, QA score 4) and added to the preload manifest (`src/game/assets/assetManifest.js`). `tests/garage-showcase-art-wiring.test.mjs` covers the registration. **The switch is still OFF by default**: the rig mounts only when the URL contains `?showcase` (checked by `showcaseEnabled()` in `driveTrainRig.js`; there is no localStorage setting for it, unlike `?hudicons`) AND all five textures are loaded. Without `?showcase` the garage shows the rack bike as before. Whether the owner has approved making it default-on is an open owner question (audit item 4). Not re-verified in a browser in this docs pass. Note: code comments in `driveTrainRig.js` ("All of it is pending") and `ZuzuGarageScene.js` ("None of that art exists yet") are stale; they were left alone (docs-only change).

The code side of the showcase is in `src/renderer/game/systems/driveTrainRig.js`. It stands Zuzu's bike on the orange rear-wheel lift stand in the garage, and a tap on the bike turns the pedals: the chain runs and the raised rear wheel spins, then coasts.

**Visible only with `?showcase`.** The rig mounts only when the address has `?showcase` and all five pictures below are loaded textures. (When this paragraph was first written none existed; all five now do - see the status note above.) With the switch off the garage shows the rack bike exactly as before. No stand-in is drawn.

| Texture key | File | Canvas | What it is | Frames |
|---|---|---|---|---|
| `showcase.stand` | `public/assets/game/act1/showcase/stand.png` | 128x112 | The orange rear-wheel lift stand: flat U-shaped base on the floor, two short upright arms that cradle the chainstays. No logos or text. | 1 |
| `showcase.bike_on_stand` | `.../showcase/bike_on_stand.png` | 128x112 | Zuzu's kid-size bike, side on, frame and front wheel only, **purple spokes**, leaning forward a little (rear lifted 6 px over a 96 px wheelbase). Front tyre on the floor. | 1 |
| `showcase.rear_wheel_spin` | `.../showcase/rear_wheel_spin.png` | 1024x112 strip | The rear wheel, **purple spokes**, in 8 frames that cover 30 degrees (a 12-spoke wheel repeats every 30 degrees). | 8 |
| `showcase.crank_turn` | `.../showcase/crank_turn.png` | 1024x112 strip | Chainring, crank arms and pedals, 8 frames covering one whole turn. | 8 |
| `showcase.chain_run` | `.../showcase/chain_run.png` | 512x112 strip | The chain between chainring and rear cog, 4 frames covering one link of travel. | 4 |

All five share one origin: bottom centre of the bike, on the floor line under the stand. The wheel, crank and chain are drawn in place on a canvas the same size as the bike, so they line up with no offsets.

Why frames and not a turning picture: with this game's settings a rotated image does not draw whole (half of it can drop out on some frames), so nothing in the rig rotates a picture.

Rules that apply to this art: production art only, 1 px warm brown outline, key light from the top left, no brand names, and Zuzu's spokes stay purple. GPU generation needs an Executive Brain approval id and budget first; the owner picks the final set before anything is switched on (the set is now committed; the default-on decision is still the owner's).

Lighting layout when it mounts: the garage's four string lights as now, plus one warm key light up and to the left of the bike (radius 170, strength 0.5). The low-effects switch turns it off like every other light.
