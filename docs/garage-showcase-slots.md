# Garage showcase: art slots (overnight plan, step 3)

The code side of the showcase is in `src/renderer/game/systems/driveTrainRig.js`. It stands Zuzu's bike on the orange rear-wheel lift stand in the garage, and a tap on the bike turns the pedals: the chain runs and the raised rear wheel spins, then coasts.

**None of this is visible yet.** The rig mounts only when the address has `?showcase` and all five pictures below are loaded textures. None exists, so the garage shows the rack bike exactly as before. No stand-in is drawn.

| Texture key | What it is | Frames |
|---|---|---|
| `showcase.stand` | The orange rear-wheel lift stand: flat U-shaped base on the floor, two short upright arms that cradle the chainstays. No logos or text. | 1 |
| `showcase.bike_on_stand` | Zuzu's kid-size bike, side on, frame and front wheel only, **purple spokes**, leaning forward a little (rear lifted 6 px over a 96 px wheelbase). Front tyre on the floor. | 1 |
| `showcase.rear_wheel_spin` | The rear wheel, **purple spokes**, in 8 frames that cover 30 degrees (a 12-spoke wheel repeats every 30 degrees). | 8 |
| `showcase.crank_turn` | Chainring, crank arms and pedals, 8 frames covering one whole turn. | 8 |
| `showcase.chain_run` | The chain between chainring and rear cog, 4 frames covering one link of travel. | 4 |

All five share one origin: bottom centre of the bike, on the floor line under the stand. The wheel, crank and chain are drawn in place on a canvas the same size as the bike, so they line up with no offsets.

Why frames and not a turning picture: with this game's settings a rotated image does not draw whole (half of it can drop out on some frames), so nothing in the rig rotates a picture.

Rules that apply to this art: production art only, 1 px warm brown outline, key light from the top left, no brand names, and Zuzu's spokes stay purple. GPU generation needs an Executive Brain approval id and budget first; the owner picks the final set before anything is switched on.

Lighting layout when it mounts: the garage's four string lights as now, plus one warm key light up and to the left of the bike (radius 170, strength 0.5). The low-effects switch turns it off like every other light.
