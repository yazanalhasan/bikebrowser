# Space capstone design pack: evolve life on Earth for another world

Card CAP-0 (#387). Branch `docs/space-capstone`, based on `origin/feat/act2-region-slice1` (df4dc436). Docs plus one test; no game code.
Owner's goal (ruling #283, 2026-12-25): *"our goal is to get to space and evolve life for that planet here on earth."* Engineering and biology end in one mission: **a ship plus a living system that can stay.**

## 1. Rules this pack stands on

| Ruling | Effect here |
|---|---|
| #283 | Capstone and Act 3 are in scope. Stage 7 of the biology spine (#281) is the capstone: read a target world, adapt organisms to it on Earth by directed evolution (variation, selection pressure, generations, trade-offs), then fly the result. Each region's lesson is a tool in the final design. |
| #284 | Clause (3) of #283 is withdrawn. Real science and realistic methods are allowed at the depth that serves a learner. Not raised again. |
| #286 | Invented worlds, organisms, gene modules and rules are encouraged. Anything shown as a real fact needs a source that was **actually opened** (section 11) or is kept out of game text. Invented things must read as invented ("imagine a microbe that..."). |
| #276 | Outside suggestions are minimums. Nothing already built or planned is cut or replaced here. |
| #111, #226 | Culture rules and "no new NPCs" stay. The capstone has no people drawn and no named partners. |
| #363 | Art wired into the live game gets a second `[ART-REVIEW wired-in]` pass. Engine cards below carry the request. |

Not decided here (owner's open decisions): #226 named partners, #240 how the arc ends (see 2.3), #241 boats, #244 "Andes proven", #296 region-complete rule. Where one matters, the affected card says so.

## 2. Reconcile: what exists, what this adds

### 2.1 What exists

| Existing | Where | How the capstone uses it |
|---|---|---|
| Act 3 and Build 7 text | `arc.md` ("Act 3", "Build 7 Spacecraft", Stage 3 Simulation Biology) | Capstone = the "Into Act 3" beat: Jamilla hands Zuzu the pencil; simulate before committing. Completion = stable, monitored, sustainable system, not a boss. |
| Biology data | `src/renderer/game/data/biology.js`: `GENES` (stress_tolerance, water_retention, ion_transport, carbon_fixation, ...), `ORGANISM_TYPES` (bacteria `genetic_capacity` 3, yeast 5) | Gene modules link to `GENES` ids by `existingGeneId`; the chassis (bacteria/yeast) sets how many modules fit. Not edited. |
| Biology substrate | `src/renderer/game/systems/biology/biology-substrate.md` (Stage 2 `parameterEnvelope`, Stage 3 `Ecosystem` with templates `mars_basin`, `europa_ocean`) | Target worlds are the data behind those templates; the envelope idea is the tolerance model in 4. The Stage 3 API stubs in `systems/biology/index.js` are untouched; the capstone sim is a new module beside them. |
| PR #47 workbench (card #183) | `biologyWorkbench.js`, `BiologyWorkbenchModal.jsx` | Host of the capstone bench (Stage 3 mode), same as #300 hosts Jamilla's bench. |
| Biology spine #281 | stages 0-7 | This pack IS stage 7. Stage mapping is in section 5. |
| Husbandry arm | #297 `designLife` field, #298 `selectionSim.js`, #299 TradeoffBench, #335 adapter | Selection and trade-off math is reused, not copied (CAP-S1 imports #298). One gene-module vocabulary lives in `geneModules.js` (CAP-D2); #297/#335 knobs point at its ids. |
| Spacecraft planner | #66 / PR #39 | Mass and power of the greenhouse payload bound the loadout (section 8). Read only. |
| Region packs | `docs/regions/*.md` on the pack branches; `capstone-and-act3.md` already maps regional records to the ten spacecraft modules | That file is the engineering side; this pack is the biology side. They share the thread "build-up in a closed loop" and "ask before you take". |
| Language/world spine | #245-#272 | No dependency, except the entry step (CAP-G) waits for #240. |

### 2.2 New

Target worlds, gene-module vocabulary, the directed-evolution loop, scoring, the planetary-protection check, the loadout budget, a capstone save slice. All new files; shared files get registration lines only.

### 2.3 What the open decisions would change (not decided here)

- **#240** (spec says Yunnan unlocks `space_program`; the lead's recommendation was a `capstone` sentinel with nothing space built, written before #283). #283 makes the capstone in scope. All data, sim, score and art cards are independent of #240. Only the entry flow (CAP-G, #380) waits for the owner's answer.
- **#244** (what "Andes proven" means): gene modules for Andes can unlock from slice-1 state; the five other regions' modules unlock when those regions exist. The capstone is playable with a subset of modules (section 5), so nothing blocks on #244.
- **#296** (region complete needs husbandry arm?): module unlock rules read lesson completion, not "region complete", so either answer works.
- **#226/#241**: not touched.

## 3. Target worlds

Four **invented** worlds. Two borrow a real *class* of place and show real numbers only from sources opened for this pack. Condition values are a **game scale** (0 = gentle, 100 = harshest the lab models), not measurements.

| World | Feels like | Real anchor | Lesson it forces | Protection class |
|---|---|---|---|---|
| **Ember Basin** (difficulty 1) | cold, thin-aired, dusty, rusty plain | Mars fact sheet figures (s11) | cold energy, thin air, dryness; first world, one clear answer plus trade-offs | `open-with-checks` (two flagged "wet" patches to avoid) |
| **Saltglass** (2) | white lakebed under a hot orange star | none (invented) | salt and dryness; compatible solutes vs. growth | `open-with-checks` |
| **Tidewarm** (2) | one face always to its star; life lives on the twilight band | none (invented) | huge swings: heat and cold both matter, so no module covers everything | `open-with-checks` |
| **Glass Moon** (3) | ice shell over a dark salty ocean, strong radiation on the surface | JPL Europa Clipper page (s11): strong evidence for an ocean beneath an icy crust | radiation, darkness, cold, pressure; native life **possible** | `sealed-only` (look, sample, never release) |

Imagined text reads as imagined: "Imagine a lakebed where the salt crust glitters like glass."

```json worlds
[
  {"id": "ember_basin", "name": "Ember Basin", "invented": true, "difficulty": 1,
   "realAnchor": {"class": "mars-like", "facts": [
     {"key": "pressure", "value": 6.36, "unit": "mb", "source": "https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html", "opened": true, "note": "mean radius; varies 4.0 to 8.7 mb by season"},
     {"key": "mean_temperature", "value": -59, "unit": "C", "source": "https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html", "opened": true},
     {"key": "co2_share", "value": 95.1, "unit": "percent by volume", "source": "https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html", "opened": true},
     {"key": "gravity", "value": 3.73, "unit": "m/s2", "source": "https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html", "opened": true}]},
   "conditions": {"cold": 70, "heat": 20, "thin_air": 85, "dim_light": 35, "radiation": 60, "salt": 55, "dryness": 70, "poor_soil": 50},
   "swing": false, "hazards": ["dust_storm"], "nativeLife": "none-known", "protectionClass": "open-with-checks",
   "avoidZones": ["wet_patch_a", "wet_patch_b"], "dayNightMinutes": 12, "kidText": "Imagine a rusty plain where the air is very thin and nights are bitter cold."},
  {"id": "saltglass", "name": "Saltglass", "invented": true, "difficulty": 2, "realAnchor": null,
   "conditions": {"cold": 20, "heat": 80, "thin_air": 30, "dim_light": 40, "radiation": 35, "salt": 90, "dryness": 85, "poor_soil": 55},
   "swing": false, "hazards": ["salt_storm"], "nativeLife": "none-known", "protectionClass": "open-with-checks",
   "avoidZones": [], "dayNightMinutes": 12, "kidText": "Imagine a white lakebed under a hot orange star, with salt that glitters like glass."},
  {"id": "tidewarm", "name": "Tidewarm", "invented": true, "difficulty": 2, "realAnchor": null,
   "conditions": {"cold": 80, "heat": 80, "thin_air": 20, "dim_light": 60, "radiation": 30, "salt": 30, "dryness": 40, "poor_soil": 40},
   "swing": true, "hazards": ["flare"], "nativeLife": "none-known", "protectionClass": "open-with-checks",
   "avoidZones": [], "dayNightMinutes": 12, "kidText": "Imagine a world with one face always toward its star. Life can only live on the twilight band."},
  {"id": "glass_moon", "name": "Glass Moon", "invented": true, "difficulty": 3,
   "realAnchor": {"class": "ice-ocean moon", "facts": [
     {"key": "ocean_under_ice", "value": "strong evidence for an ocean of liquid water beneath its icy crust", "unit": "text", "source": "https://www.jpl.nasa.gov/missions/europa-clipper/", "opened": true, "note": "about Europa, the real moon this class borrows from"}]},
   "conditions": {"cold": 90, "heat": 5, "thin_air": 55, "dim_light": 95, "radiation": 85, "salt": 70, "dryness": 5, "poor_soil": 60},
   "swing": false, "hazards": ["radiation_burst"], "nativeLife": "unknown", "protectionClass": "sealed-only",
   "avoidZones": [], "dayNightMinutes": 12, "kidText": "Imagine a moon covered in ice, with a dark ocean hidden beneath. We cannot be sure nothing lives there, so we only look and sample."}
]
```

## 4. Directed evolution as a selection loop

**Real idea, kid version.** Real researchers evolve life in the lab: in the Long-Term Evolution Experiment, twelve populations of *E. coli* founded in 1988 have been diluted into fresh medium every day (about 6.7 generations a day) and followed for tens of thousands of generations; fitness kept rising but the gains slowed (PMC5607360, opened). Directed evolution of enzymes is a recognised Nobel-level method (Arnold, 2018; confirmed by search result only, page 403, kept out of game text until CAP-F opens it). The loop below is the game's version.

### 4.1 The loop (one "cycle" = one pass)

1. **Read the world.** Child opens the target-world panel: conditions, hazards, protection class, real-anchor facts with a source chip.
2. **Pick a chassis** (bacteria: 3 module slots, yeast: 5; from `ORGANISM_TYPES.genetic_capacity`). Stage 0 balance lesson: too little and too much both fail.
3. **Pick modules** (section 5) up to the slot limit. Each adds tolerance to some conditions and costs **upkeep**.
4. **Predict.** Child chooses which conditions will kill the population first and how many generations it will need. Prediction is scored (predict-test-name loop, #281).
5. **Set the knobs.** *Selection strength* (how small a fraction of lineages survives each generation: 80% down to 10%), *mutation rate* (how much lineages vary: low to high), *generations* (budget, costs ship energy), *pressure ramp* (step the world's harshness up in stages, or jump straight in).
6. **Run generations.** Each generation: lineages face the world; survivors are chosen; they multiply; variation is added. The chart shows mean fitness, diversity and harmful load per generation.
7. **Events.** A world hazard (dust storm, salt storm, flare, radiation burst) hits at a set generation; a diverse population survives it, a narrow one may not.
8. **Name the concept** shown (selection, variation, trade-off, load). Then results and score (section 6).
9. **Revise.** A collapse is diagnosable: the report names which condition killed which lineages. Failure never destroys the ship; replay is always open.

### 4.2 Model sketch (game units; the sim card implements it, tests pin the behavior)

- Condition ids (8): `cold, heat, thin_air, dim_light, radiation, salt, dryness, poor_soil`. World gives harshness `h_c` (0-100).
- A lineage holds tolerance `t_c` per condition (start: chassis baseline 30 plus a small seeded random offset per lineage) and a module list.
- Module `m` adds `gain_{m,c}` to `t_c` (can be negative: a pigment that shields radiation but dims useful light).
- Stress `s_c = max(0, h_c - t_c)`. Fitness `w = max(0, 1 - sum_c(weight_c * s_c) / 100) * (1 - upkeep/100)` where `upkeep = sum of module costs`. (`weight_c` = 1 by default; a world may raise it.)
- Selection keeps the top fraction `f` by `w`. Offspring copy a survivor and add Gaussian noise `sigma` (the mutation knob) to each `t_c`. Each unit of `sigma` also adds **harmful load**: a small random fitness penalty.
- `swing: true` worlds apply `cold` and `heat` alternately each half-cycle, so a lineage needs both.
- Diversity = spread of `t_c` across lineages. Collapse = population under the floor or mean fitness near zero for 3 generations.
- All randomness is seeded (deterministic tests). Outputs are game units, never real measurements.

### 4.3 The trade-offs the child must meet (each one is tested)

| Trade-off | Where it bites |
|---|---|
| Strong selection reaches fitness faster but narrows diversity, so a hazard event can wipe the population. | knob: selection strength vs. event survival |
| High mutation explores more but adds harmful load and can drift away from a good answer. | knob: mutation rate |
| Every module costs upkeep; more modules is not better. Slots and ship power cap them. | modules vs. efficiency score |
| Some modules fight each other (pigment lowers useful light; partner needs a stable network). | module conflicts |
| More generations = better adaptation but spends ship energy (section 8). | generations vs. loadout |
| Stepwise pressure keeps a population alive that a sudden jump would kill; it takes more generations. | pressure ramp |
| One module cannot cover a swinging world; the fix is a **combination** plus diversity. | Tidewarm |

Husbandry link (#298, #335): Jamilla's bench teaches selection strength, variation floor and "input sets output but there is a ceiling" with animals. The adapter (CAP-E2) turns those concepts into the capstone knobs, so the child has met the idea before the capstone.

## 5. Each region's lesson becomes a design tool (gene modules)

Biology spine (#281) stage to module. Modules are **invented** packages of a real idea ("imagine a microbe that..."). Data in `geneModules.js` (CAP-D2); schema in 9.2. Gains are game units.

| Stage / region | Lesson (biology spine) | Module (id) | Real idea (kid version) | Gains | Upkeep | Conflict / note |
|---|---|---|---|---|---|---|
| 0 Neighborhood | needs of life; balance | chassis choice | too little and too much both kill | slots 3 or 5 | none | teaches the cost idea |
| 1 Andes | energy in extreme conditions | `slow_burner` | keep the engine running in cold, thin air | cold +35, thin_air +10 | 8 | pairs with altitude vs battery |
| 1 Andes (UV slider) | UV and damage | `repair_crew` | fix broken DNA fast; some real bacteria hold several copies of their genome for repair (D. radiodurans, s11) | radiation +30 | 6 | extends the UV slider of #281 stage 1 |
| 2 Anatolia | protecting proteins from heat | `fold_keeper` | helper molecules that stop proteins unfolding (uses GENES `stress_tolerance`) | heat +35 | 7 | pairs with engine overheating |
| 3 Zagros | water and salt balance | `salt_shield` | protective sugar-like solutes keep cells from shrinking (uses GENES `water_retention`) | salt +35, dryness +15 | 7 | slows growth: upkeep |
| 4 Arabia | moving things across membranes | `gate_pumps` | channels and pumps take up scarce nutrients and push out waste (uses GENES `ion_transport`) | poor_soil +30, salt +10 | 9 | pairs with sailing, buoyancy |
| 5 Swahili coast | symbiosis, networks | `reef_partner` | a partner organism shares food; both do better, both can fail together | poor_soil +20, heat +10 | 6 | **partner risk**: if partner count drops below a threshold, bonus is lost |
| 6 Yunnan | photosynthesis under low pressure | `thin_air_leaf` | capture light and carbon where the air is thin (uses GENES `carbon_fixation`) | thin_air +35, dim_light +20 | 10 | pairs with thin air and lift |
| 6 Yunnan (protective compounds) | pigments protect | `sun_pigment` | a pigment that shields from radiation but blocks some useful light | radiation +20, dim_light -10 | 5 | conflict with `thin_air_leaf` benefit |
| 7 Space | capstone | all of the above | choose, combine, adapt | | | this pack |

**Playable subsets.** A child who has finished only Andes holds `slow_burner` and `repair_crew`; with those, Ember Basin is clearable with a middling score and a visible gap ("what else would help?"), which is the pull toward the other regions. The capstone does not require all six regions (#244, #296 stay open). Module unlock rules are data (`unlockedBy`).

```json modules
[
  {"id": "slow_burner", "name": "Slow Burner", "invented": true, "regionId": "andes", "lesson": "energy under extreme conditions", "existingGeneId": null,
   "gains": {"cold": 35, "thin_air": 10}, "upkeep": 8, "conflicts": [], "unlockedBy": {"regionId": "andes", "lesson": "energy_under_extreme_conditions"},
   "realIdea": "keep the cell's energy engine running in cold, thin air", "selectionKnob": null,
   "kidText": "Imagine a microbe whose engine keeps humming when it is cold and the air is thin."},
  {"id": "repair_crew", "name": "Repair Crew", "invented": true, "regionId": "andes", "lesson": "UV and damage repair", "existingGeneId": null,
   "gains": {"radiation": 30}, "upkeep": 6, "conflicts": [], "unlockedBy": {"regionId": "andes", "lesson": "uv_damage_repair"},
   "realIdea": "repair broken DNA quickly", "selectionKnob": null,
   "kidText": "Imagine a tiny crew inside the cell that patches broken DNA."},
  {"id": "fold_keeper", "name": "Fold Keeper", "invented": true, "regionId": "turkish", "lesson": "protecting proteins from heat", "existingGeneId": "stress_tolerance",
   "gains": {"heat": 35}, "upkeep": 7, "conflicts": [], "unlockedBy": {"regionId": "turkish", "lesson": "protein_protection"},
   "realIdea": "helper molecules that keep proteins from unfolding in heat", "selectionKnob": null,
   "kidText": "Imagine helpers that hold the cell's tools in shape when it gets hot."},
  {"id": "salt_shield", "name": "Salt Shield", "invented": true, "regionId": "persian", "lesson": "water and salt balance", "existingGeneId": "water_retention",
   "gains": {"salt": 35, "dryness": 15}, "upkeep": 7, "conflicts": [], "unlockedBy": {"regionId": "persian", "lesson": "osmotic_balance"},
   "realIdea": "protective solutes help a cell keep its water in salty places", "selectionKnob": null,
   "kidText": "Imagine a cell that fills itself with a safe, sugary shield so salty water cannot pull it dry."},
  {"id": "gate_pumps", "name": "Gate and Pumps", "invented": true, "regionId": "arabian", "lesson": "transport across membranes", "existingGeneId": "ion_transport",
   "gains": {"poor_soil": 30, "salt": 10}, "upkeep": 9, "conflicts": [], "unlockedBy": {"regionId": "arabian", "lesson": "membrane_transport"},
   "realIdea": "channels and pumps move nutrients in and waste out", "selectionKnob": null,
   "kidText": "Imagine tiny doors and pumps that pull scarce food in and push waste out."},
  {"id": "reef_partner", "name": "Reef Partner", "invented": true, "regionId": "swahili", "lesson": "symbiosis and networks", "existingGeneId": null,
   "gains": {"poor_soil": 20, "heat": 10}, "upkeep": 6, "conflicts": [], "partnerRisk": {"threshold": 0.4, "loses": ["poor_soil", "heat"]},
   "unlockedBy": {"regionId": "swahili", "lesson": "symbiosis"},
   "realIdea": "partner organisms share food; both gain, and both can fail together", "selectionKnob": null,
   "kidText": "Imagine two living things that trade food. Together they are strong, but if one fades, the other suffers."},
  {"id": "thin_air_leaf", "name": "Thin-Air Leaf", "invented": true, "regionId": "chinese", "lesson": "photosynthesis under low pressure", "existingGeneId": "carbon_fixation",
   "gains": {"thin_air": 35, "dim_light": 20}, "upkeep": 10, "conflicts": ["sun_pigment"], "unlockedBy": {"regionId": "chinese", "lesson": "photosynthesis_low_pressure"},
   "realIdea": "capture light and carbon dioxide where the air is thin", "selectionKnob": null,
   "kidText": "Imagine a leaf built to make food from very little air and light."},
  {"id": "sun_pigment", "name": "Sun Pigment", "invented": true, "regionId": "chinese", "lesson": "protective compounds", "existingGeneId": null,
   "gains": {"radiation": 20, "dim_light": -10}, "upkeep": 5, "conflicts": ["thin_air_leaf"], "unlockedBy": {"regionId": "chinese", "lesson": "protective_compounds"},
   "realIdea": "a pigment that shields from harmful light, at the price of blocking some useful light", "selectionKnob": null,
   "kidText": "Imagine a cell that wears sunglasses: safer from harsh rays, but it sees less light to eat."}
]
```

## 6. Scoring

A run is scored out of 100 in five parts. Replay is always open; the best run per world is kept.

| Part | Max | How |
|---|---|---|
| Fit | 30 | final-generation mean fitness x 30 |
| Stability | 20 | day/night cycles survived of 5 without collapse, x 4 |
| Efficiency | 15 | spare upkeep and loadout budget: more modules than needed lowers it |
| Resilience | 15 | survived the world's hazard event (needs diversity above a floor) |
| Stewardship | 20 | planetary-protection checks passed (section 7), out of the list length |

Stars: 50 = one, 70 = two, 85 = three. A run that collapses still returns a score and a **next-step hint** that names the failing condition. No boss, no fail state that removes progress. Stewardship is 20 of 100 on purpose: "sustainable balance over maximum growth" (arc.md Act 3).

## 7. Planetary-protection beat

**What is real (sources opened, s11).** Planetary protection is a design principle that aims to prevent biological contamination of the target body and, for sample returns, of Earth. *Forward* contamination = transfer of living organisms from Earth to another body. *Back* contamination = transfer of possible extraterrestrial organisms to Earth's biosphere. Its legal basis is Article IX of the 1967 Outer Space Treaty (the page opened says the article's principles are described as customary international law). COSPAR sorts missions into Categories I to V by target body and mission type. On Mars, "special regions" are places where Earth organisms could readily propagate or that may hold Martian life.

**The game beat: "Look before you leap, and ask before you release."** After the design is done and before launch, the child passes a clean-room check. The panel (CAP-B2) lists:

| # | Check | How it plays |
|---|---|---|
| 1 | Know the target | child must read nativeLife (`none-known` / `unknown`) and say which it is |
| 2 | Open or sealed | `unknown` worlds are `sealed-only`: the release option is hidden; only a sealed greenhouse and sample-taking are allowed |
| 3 | Two independent containment layers | pick two from: physical seal, a **dependency** (imagine a microbe that cannot live without a blue sugar only your greenhouse makes), distance from water spots |
| 4 | Landing zone | avoid the flagged `avoidZones` (Ember Basin's "wet patches"), echoing Mars special regions |
| 5 | Reversible | there is a plan to shut the culture down (dependency removal or sealed return) |
| 6 | Back contamination | anything brought home stays sealed and quarantined |
| 7 | Ask before you release | child writes the release plan from choices; echoes the Andes pack Q5 "ask before you take" and Jamilla's "test before release" |

The dependency idea (check 3) is imagination, flagged as invented. No real organism is released anywhere; the child never touches a real lab.

## 8. One mission: the ship plus the living system

The spacecraft planner (#66) produces a greenhouse payload with a mass and a power budget (Build 7 module 5). The capstone loadout turns them into limits: `maxModules` (also capped by chassis slots), `maxCultures` (population size), and `generationBudget` (each generation costs ship energy). Heavier or hungrier designs spend the same budget the propulsion team needs, so Build 7's rule ("a stronger, heavier brace spends mass") now also holds for life. The result screen shows both: *ship score* from the planner and *life score* from section 6. Launch stays blocked by the planner's own proving mission; the capstone does not change it.

## 9. Data fields

### 9.1 `targetWorlds.js` (CAP-D1, #370)

`id`, `name`, `invented` (true), `difficulty` (1-3), `realAnchor` (null or `{class, facts[{key, value, unit, source, opened:true, note?}]}`), `conditions` (the 8 condition ids, each 0-100), `swing` (bool), `hazards[]`, `nativeLife` (`none-known`|`unknown`), `protectionClass` (`open-with-checks`|`sealed-only`), `avoidZones[]`, `dayNightMinutes`, `kidText`. Exports: `TARGET_WORLDS`, `getTargetWorld(id)`, `listTargetWorlds()`. A world with `nativeLife: unknown` must be `sealed-only`.

### 9.2 `geneModules.js` (CAP-D2, #371)

`id`, `name`, `invented` (true), `regionId` (a `regions.js` id), `lesson`, `existingGeneId` (null or a key of `GENES`), `gains` (condition id to signed number), `upkeep` (number > 0), `conflicts[]` (module ids), `partnerRisk?` (`{threshold, loses[]}`), `unlockedBy` (`{regionId, lesson}`), `realIdea`, `selectionKnob` (null, or the husbandry concept id mapped by CAP-E2), `kidText`. One vocabulary; #297 `designLife` and #281 `biologyProgress` reference these ids.

### 9.3 Save slice (CAP-V, #375)

`capstone: { unlockedModules: string[], bestRun: { [worldId]: {total, parts, stars, seed} }, protectionLog: { [worldId]: boolean[] }, lastDesign: {chassis, modules[], knobs} | null }`. Defaults for old saves. One migration with #253 and #301 (no extra bump).

## 10. Art and audio needs

**Art** (CAP-A1 #381, CAP-A2 #382; placeholder first, status `reference` until the owner curates; provenance per file; GPU lock per RULEBOOK s9; wired-in review #363):
- Four world cards (small) and four wide backdrops: Ember Basin (rusty plain, thin pale sky), Saltglass (white crust, orange star), Tidewarm (twilight band, one bright edge), Glass Moon (ice, dark sky, faint cracks). No people.
- Eight module icons, readable at 44 px, each with a region colour tie to its pack.
- Containment seal badge, two-layer containment diagram, population dots, generation strip (reuse #344 trait-bar look), a diversity meter.
- Style guide: `docs/act1-art-style-guide.md`; manifest slots `hasArt/addArt` with procedural fallback; screenshots at 1280x720, 1024x768, 390x844 beside Act 1 originals.

**Audio** (CAP-U1 #383, CAP-U2 #384; ogg + mp3, credited, -14 LUFS effects / -16 LUFS ambient, one-shots under 2 s, no vocals):
- Cues: module snap, generation tick, selection sieve (soft sweep), diversity warning, collapse (soft, never startling), recovery, protection seal click, launch-ready.
- Four loops: Ember Basin wind, Saltglass hum, Tidewarm twilight pad, Glass Moon ice creak. Invented worlds, so no recording is claimed as real.

## 11. Real facts and sources (opened 2026-12-25)

| Fact shown as real | Source | Line it rests on | Status |
|---|---|---|---|
| Mars: surface pressure 6.36 mb (varies 4.0-8.7), mean temperature about 214 K (-59 C), gravity 3.73 m/s2, 95.1% CO2, day 24.66 h | https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html | those values, as listed on the page | VERIFIED (opened) |
| Europa: strong evidence for an ocean of liquid water beneath an icy crust; could host conditions favorable for life; Europa Clipper launched 2024-10-14 | https://www.jpl.nasa.gov/missions/europa-clipper/ | quoted on the page | VERIFIED (opened) |
| Planetary protection, forward vs back contamination, Article IX basis, COSPAR Categories I-V, Mars special regions | https://en.wikipedia.org/wiki/Planetary_protection | first half of the page read (offset 0-100000) | VERIFIED as a summary; CAP-F reopens treaty text and COSPAR policy for any quotation |
| LTEE: *E. coli*, 12 populations from 1988, about 6.7 generations a day, fitness gains slow but continue | https://pmc.ncbi.nlm.nih.gov/articles/PMC5607360 | abstract and main text as read | VERIFIED (opened; reader summary, final 27k characters not read) |
| *D. radiodurans* survives about 5,000 Gy with almost no loss; humans: 5 Gy can kill; multiple genome copies support repair | https://en.wikipedia.org/wiki/Deinococcus_radiodurans | as read | VERIFIED as summary; keep numbers out of game text until CAP-F opens a primary source |
| Arnold, directed evolution of enzymes, Nobel 2018 | search result (nobelprize.org press release returned 403) | not opened | UNVERIFIED: not in game text |

Kept out of game text until CAP-F (#369): tardigrade tolerance, ISS bacteria, yeast under perchlorate, low-pressure lettuce numbers, coral and zooxanthellae figures, trehalose/glycerol roles, heat-shock protein details, Mars perchlorate, Europa surface radiation numbers. Module "real idea" lines are generic concepts; no numbers on screen without an allowed line.

## 12. Ready task list

All cards: lane `handoff`, project `bikebrowser`, base `origin/feat/act2-region-slice1`, Draft PR only. Umbrella #283. Every card carries `Depends-on`, `acceptance_check` and `Verify` on the board; they are mirrored here and checked by `tests/space-capstone-doc.test.mjs`.

| Card | Agent | Priority | Branch | Depends-on | Acceptance | Verify |
|---|---|---|---|---|---|---|
| #387 CAP-0 space capstone: design pack docs/SPACE_CAPSTONE.md (worlds, selection loop, scoring, tools, protection, data fields) | bikebrowser-lead | high | `docs/space-capstone` | none | docs/SPACE_CAPSTONE.md exists with target worlds, selection loop and trade-offs, scoring, region-lesson-to-tool table, planetary-protection beat, data fields, art/audio needs and a task list; tests/space-capstone-doc.test.mjs passes (schema blocks valid, every task row has Depends-on/acceptance/Verify, real facts carry sources) | node --test tests/space-capstone-doc.test.mjs; doc review against #283, #284, #286 |
| #369 CAP-F facts: verify the space-capstone science claims before any game text | bikebrowser-lead | high | `docs/space-capstone-facts` | none | docs/space/facts/space-capstone.md lists every claim with an opened source URL, the exact supporting line and a verdict; an 'allowed game text' list exists; unverified claims are marked | lead reads the file and spot-checks two sources |
| #370 CAP-D1 data: add targetWorlds.js (4 target worlds with conditions and real anchors) | bikebrowser-engine-gameplay | high | `feat/space-capstone-world-data` | none | tests/space-capstone-worlds.test.mjs passes: every world has all required fields (docs/SPACE_CAPSTONE.md s9.1); invented flag true; realAnchor facts carry source+opened; condition values 0-100; ids unique; getTargetWorld/listTargetWorlds null-safe | node --test tests/space-capstone-worlds.test.mjs; mutation: delete a condition from a world and the test fails |
| #371 CAP-D2 data: add geneModules.js (8 modules, one lesson per region, shared vocabulary) | bikebrowser-engine-gameplay | high | `feat/space-capstone-gene-modules` | #297 | tests/space-capstone-modules.test.mjs passes: every module has all required fields (s9.2); regionId in regions.js ids; existingGeneId null or a key of GENES in biology.js; effects reference known condition ids; every module has a cost; ids unique | node --test tests/space-capstone-modules.test.mjs; mutation: point a module at an unknown region and the test fails |
| #372 CAP-S1 sim: add designLifeSim.js (directed-evolution selection loop with trade-offs) | bikebrowser-engine-gameplay | high | `feat/space-capstone-sim` | #370, #371, #298 | tests/space-capstone-sim.test.mjs passes: deterministic with a seed; stronger selection raises fitness faster and lowers diversity; higher mutation raises variation and harmful load; upkeep cost caps module count; collapse and recovery are reachable; no input mutation | node --test tests/space-capstone-sim.test.mjs; mutation: remove the upkeep term and the cap test fails |
| #373 CAP-S2 sim: add capstoneScore.js (five-part score and the planetary-protection checks) | bikebrowser-engine-gameplay | high | `feat/space-capstone-score` | #372 | tests/space-capstone-score.test.mjs passes: the five parts sum to at most 100; a sealed-only world forbids release and scores stewardship accordingly; a failed run still returns a score and a next-step hint; deterministic; mutation proof | node --test tests/space-capstone-score.test.mjs; mutation: skip the sealed-world rule and the test fails |
| #374 CAP-S3 data: region lessons unlock gene modules (unlock rules as data) | bikebrowser-engine-gameplay | normal | `feat/space-capstone-unlocks` | #371, #252, #183 | tests/space-capstone-unlocks.test.mjs passes: every module has an unlock rule naming a region lesson; unlocking is idempotent; Andes can unlock its two modules with only slice-1 state; no per-region code branch | node --test tests/space-capstone-unlocks.test.mjs; mutation: drop a rule and the coverage test fails |
| #375 CAP-V save: persist capstone state (unlocked modules, best runs, protection log) | bikebrowser-engine-gameplay | normal | `feat/space-capstone-save` | #372, #253, #301 | tests/space-capstone-save.test.mjs passes: old saves load with defaults; round trip keeps modules, best run per world and protection log; no new top-level key conflicts with #253 and #301; check-save-system passes | node --test tests/space-capstone-save.test.mjs; node scripts/check-save-system.mjs |
| #376 CAP-E2 adapter: map husbandry concepts onto gene-module knobs (finishes #335) | bikebrowser-engine-gameplay | normal | `feat/space-capstone-adapter` | #335, #371 | tests/space-capstone-adapter.test.mjs passes: every husbandry concept maps to a module knob or is listed as 'no capstone use'; round trip with toDesignLife; unknown id is rejected; mutation proof | node --test tests/space-capstone-adapter.test.mjs; mutation: unmap a concept and the test fails |
| #377 CAP-E1 engineering: greenhouse loadout budget from the spacecraft planner (ship plus life) | bikebrowser-engine-gameplay | normal | `feat/space-capstone-loadout` | #373, #66, #335 | tests/space-capstone-loadout.test.mjs passes: loadout (modules, culture size, generations) is bounded by the planner's greenhouse mass and power numbers; heavier or hungrier design spends the budget; no planner behavior change | node --test tests/space-capstone-loadout.test.mjs; mutation: ignore power and the budget test fails |
| #378 CAP-B1 ui: DesignLifeBench.jsx (read the world, pick modules, run generations) | bikebrowser-engine-gameplay | high | `feat/space-capstone-bench` | #372, #373, #299, #300 | Real-browser run at 1280x720, 1024x768, 390x844 finishes read world -> pick modules -> run 10 generations -> see score with 0 console errors; tests/space-capstone-bench-model.test.mjs passes; tap targets >=44px; chatgpt-art-director wired-in review requested | node --test tests/space-capstone-bench-model.test.mjs; bb-capture at 3 sizes, screenshots viewed |
| #379 CAP-B2 ui: planetary-protection check panel (clean-room step before launch) | bikebrowser-engine-gameplay | normal | `feat/space-capstone-protection` | #373, #378 | Panel lists the s7 checklist for the chosen world; sealed-only worlds hide the release option; a failed check explains why and offers a fix; real browser at 3 sizes with 0 console errors; model test passes | node --test tests/space-capstone-protection-panel.test.mjs; bb-capture at 3 sizes |
| #380 CAP-G flow: capstone reached from the finished spacecraft (select world, prepare, fly, result) | bikebrowser-engine-gameplay | normal | `feat/space-capstone-flow` | #378, #379, #375, #377, #240 | Flow works from a test save with the spacecraft proven: pick world -> bench -> protection check -> launch result screen; Act 1 and old saves unchanged; real browser at 3 sizes, 0 console errors; blocked until the owner answers #240 | node --test tests/space-capstone-flow.test.mjs; real-browser run at 3 sizes |
| #381 CAP-A1 art: four target-world cards and backdrops (Ember Basin, Saltglass, Tidewarm, Glass Moon) | bikebrowser-art-3d-studio | normal | `art/space-capstone-worlds` | #370 | Every sprite loads through a manifest slot with a procedural fallback; provenance lists every file; in-scene screenshots at 1280x720, 1024x768, 390x844 beside Act 1 originals; 0 404s; chatgpt-art-director APPROVE on the exact sha, and again [ART-REVIEW wired-in] after wiring | node --test tests/space-capstone-art-registry.test.mjs (new); bb-capture screenshots at 3 sizes viewed |
| #382 CAP-A2 art: gene-module icons (8), containment seal and generation-strip pieces | bikebrowser-art-3d-studio | normal | `art/space-capstone-modules` | #371, #344 | Every sprite loads through a manifest slot with a procedural fallback; provenance lists every file; icons readable at 44px; screenshots at 3 sizes beside Act 1 originals; chatgpt-art-director APPROVE on the exact sha, and again [ART-REVIEW wired-in] after wiring | node --test tests/space-capstone-art-registry.test.mjs; bb-capture screenshots at 3 sizes viewed |
| #383 CAP-U1 audio: bench cues (generation tick, selection sieve, collapse, seal) | bikebrowser-audio-voice | low | `audio/space-capstone-cues` | #372, #345 | tests/audio-files-present.test.mjs and tests/act1-audio-keys.test.mjs pass; every new key has ogg + mp3 and a credit; zero /game/audio 404s in a real browser run at 3 sizes | node --test tests/audio-files-present.test.mjs tests/act1-audio-keys.test.mjs; real-browser run with the console open |
| #384 CAP-U2 audio: four world ambiences (Ember Basin wind, Saltglass hum, Tidewarm, Glass Moon ice) | bikebrowser-audio-voice | low | `audio/space-capstone-worlds` | #370, #195 | tests/audio-files-present.test.mjs and tests/act1-audio-keys.test.mjs pass; four loops, ogg + mp3, credited, -16 LUFS ambient; zero /game/audio 404s in a real browser run at 3 sizes | node --test tests/audio-files-present.test.mjs tests/act1-audio-keys.test.mjs |
| #385 [PLAYTEST] CAP-Q1 capstone loop end to end, all four worlds, three viewports | bikebrowser-qa-playtester | normal | `docs/space-capstone-playtest` | #380, #381, #382, #383, #384 | Each world recorded finishable or not with reproduction steps; predictions scored; every trade-off reachable (stronger selection narrows diversity; modules cost upkeep); sealed-only world blocks release; defects carded | playtest report with screenshots at 3 sizes |
| #386 [PLAYTEST] CAP-Q2 science accuracy and kid-appropriateness sweep for the capstone | bikebrowser-qa-playtester | normal | `docs/space-capstone-playtest-science` | #369, #378, #379 | Every real-fact line shown in the capstone matches the allowed-game-text list; invented items read as invented; no unverified numbers on screen; text readable by a 9-year-old; ruling #111 clean | sweep report with a table: statement, source line, verdict |

Suggested order: CAP-F, CAP-D1, CAP-D2 (parallel) > CAP-S1 > CAP-S2, CAP-S3, CAP-V, CAP-E2 > CAP-E1 > CAP-B1 > CAP-B2 > CAP-G (waits for #240) > art and audio in parallel as soon as data lands > playtests last.

## 13. Open for the owner (not decided here)

1. #240: how the arc ends (`capstone` sentinel vs `space_program`), now that #283 puts space in scope.
2. #226: named partners (a mentor for the capstone would need it); until then the capstone has none.
3. Whether Glass Moon (native life unknown) should be the only `sealed-only` world or whether the game should also offer an "orbit and sample only" mission with no greenhouse.
4. Whether Act 3's "engineered-organism consequence model" (arc.md section 6) should let a bad capstone design harm the live game world. This pack says no: all capstone runs stay in simulation, per the replay rule.
