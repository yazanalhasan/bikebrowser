# Act 2, region slice 1: the Altiplano cooperative (Mexico & Andes)

Branch `feat/act2-region-slice1`, based on `integration/act2-ebike` (the e-bike bench plus the approved art). Draft PR, base `integration/act2-ebike`.

## Why this region

`arc.md`'s Act 2 table ties the **e-bike** build to "Mexico & Andes": a battery technician who shares pack test records, and lithium brine. This slice takes the Andean half: a cooperative on the altiplano (about 3,700 m) that pumps brine into shallow evaporation ponds. It is the first place the child's own e-bike has to do real work, in thin air and cold, and the only people who can tell the child how a cold pack behaves are the ones the child has to greet properly first. Arabia stays with the boat build, Mexico City and the rest of the table stay for later slices. The cultural frame is respectful and plain: a working cooperative, real architecture (whitewashed adobe, dry-stone walls and terraces, corrugated-metal roofs, a solar panel on a post), real crops (quinoa, ichu bunch-grass), real materials. No turbans-and-camels style shortcuts, no costumes, no people drawn at all.

Languages: **Spanish** (the working language) and **Southern Quechua** (optional, for extra trust).

## What was built

| piece | where |
|---|---|
| Region scene | `src/renderer/game/scenes/AltiplanoScene.js` (key `AltiplanoScene`, label "Altiplano Cooperative") |
| Layout (no pixel literals in the scene) | `public/layouts/altiplano.layout.json` |
| Data (phrases, situations, trust levels, route, records, guide lines) | `src/renderer/game/data/altiplano.js` |
| Route physics (pure) | `src/renderer/game/systems/altiplanoRoute.js` |
| Trust, trade, ride, completion (pure) | `src/renderer/game/systems/altiplanoQuest.js` |
| Dialog state machine (pure) | `src/renderer/game/systems/altiplanoFlow.js` |
| Global-map entry | `data/worldMapData.js` (`andes_altiplano`), `isLocationUnlocked` (`ebikeProven`), `WorldMapScene` lock hint |
| Music | `scripts/audio/build_altiplano_loop.py` -> `public/game/audio/music/altiplano_loop.{ogg,mp3}` |
| Art | `public/game/altiplano/*.png`, provenance in `docs/act2-altiplano-art.md` |

No new named NPC. The voices are signs and windows: a region guide post, a courtesy board, a weigh-house scale, a records window, a trade counter, a route board.

### Reaching it

`andes_altiplano` is a node on the wider map (region `wider_earth`). It is revealed by Act 1 completion (same mechanism as the "Road beyond the desert" node) and **opens only when the child's e-bike is proven** (`state.ebike.proven`), so the bench is what opens the road, as `arc.md` §3.1 says. While locked, tapping the marker says what is missing.

Note for the reviewer: the brief said the Act 2 global-map kit and "gate" were on main. They are not on this base: only the existing `wider_earth_gate` ceremony node is. Card #67 (`art/card67-global-map-art-kit`) and `feat/act2-e1-global-map-data` are separate unmerged branches. This slice integrates through the existing `worldMapData` entry points and does not depend on either. If those land, the node only needs its `mapPos` retuned.

### The language-trust mechanic

1. **Learn** phrases at the Courtesy Board (Buenos días, Con permiso, Por favor, Gracias; optional Allillanchu? and Sulpayki). Each card gives the text, a sound-out, the meaning and when to use it. Nothing is spoken aloud.
2. **Use** them where they fit, in a fixed chain: gate greeting -> weigh-house pass -> records window request (-> thanks). A phrase that does not fit costs nothing and the reply is kind. A phrase that was not learned cannot be used (the button says so). "Say it in English" is always available and loses nothing; it just earns no trust.
3. **Trust** is derived from what was said, never stored: one point per solved situation, one more if the optional Quechua phrase was used. Levels: 1 = greeted (the counter will deal), 2 = neighbour (the records, the pond gate, a free loaned pack sleeve), 3 = friend (a better price). Level 3 needs the optional Quechua, so the main path works with Spanish alone.
4. **Trade**: the pack sleeve costs 12 / 10 / 8 Zuzubucks by trust level, or is lent free at level 2, so nobody is stuck for want of coins.

There is no synthesized or recorded speech anywhere. The audio is one instrumental loop and the game's existing UI effects.

### The engineering / resource quest (uses the child's e-bike)

The cooperative's records window has two test cards (NMC and LFP): how much of its 20 °C energy a pack gives back at -10, 0, 10 and 20 °C. The child reads both, then plans a 40 km round trip to the ponds in four legs with an assist level per leg, **after predicting** how it will end. The model reads the child's own bench design (`state.ebike.design`) and is simplified on purpose:

- air density falls with altitude (barometric formula), so the rider's own power falls (about 7% per km above 1,500 m) and drag falls;
- the motor's wheel power comes from the bench spec; speed solves power = rolling + grade + drag;
- pack energy is the bench label Wh, divided by the cold factor read from the printed record at the pack's temperature (air temperature plus +10 °C when a felt sleeve is fitted);
- the trip needs to finish within 2.5 riding hours of daylight and leave at least 15% of the usable 90% of the pack.

Calibration (so it is neither trivial nor a soft-lock): the bench's good 48 V 12 Ah NMC design passes with 10 plans without the sleeve and 16 with it; 46 of the 152 bench-passing designs pass without the sleeve, 12 more only with it; 94 small-pack designs cannot, and the board then says "this pack is too small for the trip: go back to the bench and add capacity". A ride is recorded only when it passes **and** the prediction band was right. The pond rope opens when the cooperative trusts the child, the records are read and the recorded ride **re-simulates** to a pass. The jar must be the one tagged `salmuera`. One jar of brine, then a once-only reward (25 Zuzubucks, 10 reputation, one journal line). Completion is always re-derived, never a stored flag.

Free resource nodes: silver ore and a handful of quinoa (one each, no gating).

## Facts used, with sources to check

- The altiplano is a high plain near 3,700 m, with about two thirds of sea-level oxygen. (Standard atmosphere tables; the model uses the barometric formula.) Thinner air limits the rider, not the sealed battery cells; on screen, rider oxygen, pack temperature and route demand are named as separate causes (card #293).
- Lithium for batteries is often recovered from brines by solar evaporation in shallow ponds over many months; water use is the sensitive point. (USGS Mineral Commodity Summaries: Lithium.)
- Quinoa is in the amaranth family with beets and spinach, not a true grain. (FAO quinoa factsheet.)
- Terraces hold soil and warmth on a steep slope. (General Andean agronomy; no figure used.)
- Cold lowers the energy a lithium pack delivers; LFP loses more than NMC at the same temperature. (Direction is textbook; the numbers on the cards are the game's round figures for teaching and are **not measurements** of any real pack.)

## Needs native-speaker review

Flagged `needsNativeReview` in `data/altiplano.js` (the tests fail if a Quechua phrase loses the flag):

- **`qu_allillanchu` "Allillanchu?"** and **`qu_sulpayki` "Sulpayki"** (Southern Quechua, Cusco-Collao, taken from `data/languages.js`). Confirm spelling, the sound-out, and whether the greeting is used this way at an altiplano cooperative. Other varieties say it differently (for example "yusulpayki").
- The existing `data/languages.js` `qu_wasicha` ("house") is a diminutive; not used here, noted for the reviewer of that file.
- The four **Spanish** phrases and the jar tags (`salmuera`, `agua`, `sal`) are standard, but the sound-out spellings for children ("BWEH-nohs DEE-ahs" and so on) deserve a Spanish speaker's glance.
- The `needsNativeReview` flags are the shipped record; nothing about Quechua is presented as authoritative.

## Known limits

- Phrase learning is read-and-recognize; the child is not asked to produce speech.
- The route physics is a teaching model, not a simulator.
- The art is `status: reference`, pending the owner's curation (see `docs/act2-altiplano-art.md`, including why it came from a hosted model rather than the local GPU chain).
