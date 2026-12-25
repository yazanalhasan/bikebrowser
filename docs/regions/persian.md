# Region design pack: Zagros / Iranian Plateau (`persian`)

Curriculum design, docs only. Board card #216. Nothing here is built, merged or approved.

- **Ladder place:** opens after the car (`ms_car_complete`, `data/regions.js`). The work here prepares the **boat** (Build 5).
- **Languages:** Kurdish and Persian. `data/languages.js` files them under `zagros`; the canonical region id is `persian` (arc.md s5 id table).
- **Signature resources (`regions.js`):** copper, zinc, lead, turquoise, lapis lazuli. Its `unlocks` are `alloy_system` and `pigment_chemistry`.
- **Rules applied:** ruling #111; kid-safe; owner update on card #216 (teach preparation and dosing in depth; fictional compounds for anything medicinal; food-safe materials for real preparation).

How to read the tags: **VERIFIED** = stated by a source I opened (list at the end). **PROPOSAL** = game design, invented here. **NATIVE CHECK** = a speaker must confirm before it ships as authoritative.

## 1. The field problem

A mountain valley workshop is fitting out the team's first boat hardware. The fittings in the old spares crate are green, white-crusted or pitted. The water channel that feeds the terraced gardens is running weak. A herding family's two animals (a **made-up** species, the *mossback*) are off colour, and the only remedy on the shelf is a **made-up** plant extract whose strength changes from batch to batch.

One question runs through the region: **how do you know what you have before you trust it?** Metal, water, plant, liquid.

**Carried forward:** the UTM and bridge load trace (Build 1, Build 4 chassis), the model cell (#184), the soil-moisture sensor and Two Patches record (#187), dose-response window (#189), the e-bike trust-by-greeting pattern (`data/altiplano.js`).

**Carried onward:** a certified boat fitting and anode choice (Build 5), a slope-and-water reading (the old side channel in Build 6), a preparation-and-dosing bench (reused in the Arabian region).

## 2. Partner characters (PROPOSAL; roles only, see decision #220)

Built like the Altiplano slice: the speakers are places, with no new named NPC.

| Role | Station | Wants back |
|---|---|---|
| Metalworkers' cooperative | workshop window | which fitting survived salt water, with the trace |
| Water-turn keeper | channel board | where the channel loses water |
| Herding family | pasture gate | a dose card that works for both animals |
| Dyers and weavers' circle | dye yard | a colour recipe that repeats, with credit to who taught it |

## 3. Six quests

Every quest runs **predict → test → name**. The prediction is saved beside the result, a wrong guess costs nothing, and no quiz can replace the run (arc.md s3.1 "How a lesson plays").

### 3.1 Engineering: "Which fitting goes on the boat?"
- **Need:** arc.md s5: compare weathered fittings against fresh ones before choosing boat hardware.
- **Predict:** tap which of four fittings (fresh and weathered brass, fresh and weathered steel) gives way first, and mark where.
- **Test:** pull each on the UTM with the same setup. Overlay the force-stretch traces. Then measure the remaining sound cross-section with the calipers.
- **Name:** stress = force / area; corrosion loses sound area, so the same force means more stress.
- **Changed run:** pick a fitting for a wet, shaking mount within a mass limit. More than one answer passes.
- **Reuse:** `MaterialLabScene`, `systems/materials/materialTestingEngine.js`, `systems/lab/calipers.js`, `LabRigBase.js`.

### 3.2 Chemistry: "The battery nobody asked for"
- **Need:** a steel screw through a copper strap keeps rusting.
- **Predict:** in each pair dipped in model salt water, which metal gets eaten?
- **Test:** steel+copper, steel+zinc, copper+zinc, with a meter across each. Then break the wire, then remove the salt, one change at a time.
- **Name:** galvanic corrosion; a more active metal used on purpose is a **sacrificial anode** (VERIFIED: zinc, magnesium and aluminium alloys are common choices, S9).
- **Stretch:** balance the rusting equation on the Q8 station (#190).
- **Link:** this is Build 2's model cell (#184) running where you do not want it.

### 3.3 Biology: "Who can live on the spoil heap?"
- **Need:** the zinc for anodes comes out of the ground. What grows where miners dug?
- **Predict:** choose which of three seedling lines survives in high-zinc soil, and whether the zinc ends up in roots or leaves.
- **Test:** Stage 2 parametric workbench: one dial (soil zinc), then a second (water). Lines are **simplified models**, labelled as such.
- **Name:** *tolerance* (lives with it) against *accumulation* (stores it). The trade-off: the tolerant line grows more slowly in clean soil (PROPOSAL, a model trait).
- **Heritage hook:** VERIFIED (S7): a survey of the Irankouh zinc-lead mining area in central Iran found 67 plant species on metal-rich soils; leaf zinc peaked near 4,800 µg/g in *Matthiola chenopodiifolia*. Irankouh is in Central Iran; say that, not "a Zagros village".
- **Safety:** nobody eats mine-site plants; lead stays in sealed sample jars.
- **Reuse:** `systems/biology/` Stage 2 (#183), ecology `Species` records.

### 3.4 Pharmacology: "Same medicine, two animals, how often?"
The plant (*lantern-root*), the compound (*lanternin*) and the animals (*mossbacks*) are **made up**, and the screen says so. The units and the arithmetic are real. A fixed line on the bench: "For real medicine, a grown-up with a pharmacist or doctor decides how much."

**Step 1, extract.** 20 g of dried root holds 2% lanternin: 400 mg available. The player predicts, then compares 100 mL of each:

| Method | Recovered | Concentration |
|---|---|---|
| Cold infusion | 20% (80 mg) | 0.8 mg/mL |
| Warm infusion | 50% (200 mg) | 2 mg/mL |
| Long boil (decoction) | 40% (160 mg), some broken down by heat | 1.6 mg/mL |
| Oil as solvent | 5% (20 mg) | 0.2 mg/mL |

**Step 2, filter.** The wet pulp keeps 10 mL. Concentration stays 2 mg/mL; the amount in the flask drops to 180 mg. Predict which of the two changes.

**Step 3, standardize.** A second harvest is 3% strong and extracts to 3 mg/mL. Bring 100 mL to 2 mg/mL: C1 × V1 = C2 × V2, so 100 × 3 = 2 × V2, V2 = 150 mL.

**Step 4, dose by body mass.** 2 mg per kg. The 40 kg animal needs 80 mg = 40 mL; the 20 kg animal needs 40 mg = 20 mL. Predict first what happens if both get 40 mL.

**Step 5, the window.** Model volume 0.5 L per kg (40 kg → 20 L), so 80 mg gives 4 mg/L. It helps at 3 mg/L or more and harms at 10 mg/L or more.

**Step 6, half-life and accumulation.** Half-life 4 h. Draw the predicted curve with a finger, then run three schedules:

| Every | Peaks (mg/L) | What happens |
|---|---|---|
| 8 h | 4, 5, 5.25 (limit 5.33) | falls to about 1.3 between doses: does not help all day |
| 4 h | 4, 6, 7, 7.5 (limit 8) | stays useful after the first few doses (lows approach 4) |
| 2 h | 4, 6.83, 8.83, **10.24** | crosses the harm line on the fourth dose |

Giving the 20 kg animal the large animal's 80 mg starts at 8 mg/L and reaches 12 on the second 4-hourly dose.

**Name:** concentration, dilution, dose per body mass, therapeutic window, half-life, accumulation.
**Real history:** VERIFIED (S1): the James Lind Library summarises Ibn Sina's *Canon of Medicine* rules for testing a drug, including: test one condition at a time, start at the lowest dose and increase gradually, allow for the time the drug needs to act, and expect the effect in all or most cases. The quest card "A very old checklist" lets the player tick which rule their trial followed.
**Changed run:** a new batch of another strength and a 30 kg animal (60 mg, standardized stock, 30 mL).
**Reuse:** Q7 assay curves (#189) and `pharmacodynamics.js` if #181 approves; new pure module for dilution and repeat dosing.

### 3.5 Ethnobotany: "A colour that comes out the same twice"
- **Need:** two dye pots from "the same recipe" do not match.
- **Predict:** which plant gives which colour; does the yellow spice move into water or into oil better?
- **Test (virtual bench, food-safe materials):** onion skins, pomegranate rind, turmeric. Change one thing: chopped size, water warmth, time, or solvent. Filter, then compare swatches against a colour strip. Make two batches match by diluting the stronger one.
- **Name:** extraction, solvent choice, standardizing. VERIFIED (S10): curcumin, turmeric's yellow, dissolves poorly in water and readily in organic solvents.
- **Heritage hook:** VERIFIED (S5): UNESCO lists the carpet-weaving skills of Kashan (2010); natural dyes include madder root, walnut skin, pomegranate skin and vine leaves, and skills pass by apprenticeship, to daughters usually from mothers and grandmothers.
- **Identification and consent card:** look, sketch, ask, never taste an unknown plant. VERIFIED (S4): a 2019 study of Kurdish foraging in southern Iraqi Kurdistan took prior informed consent and followed the International Society of Ethnobiology code; many wild foods it recorded are eaten raw by people who know them. The player asks before recording a teacher's knowledge, may be told no, and writes the teacher's credit on the recipe card.
- **Optional real-world card** (decision #221): a grown-up helps dye a cotton scrap with onion skins.

### 3.6 Ecology: "Where did the water go?"
- **Need:** the garden channel is weak although the hills had snow.
- **Predict:** on a cut-away hillside, draw where water will come out as the tunnel slope changes.
- **Test:** set the slope of a model underground channel: too flat (silts up), gentle (flows), too steep (scours). Read the soil-moisture sensor along the line and find the leak. Share the turn between two gardens and see who goes dry.
- **Name:** aquifer, gradient, recharge.
- **Heritage hook:** VERIFIED (S2): a **qanat** (Persian *kariz*) carries groundwater by gravity through a gently sloping tunnel with vertical shafts for upkeep and air; UNESCO listed "The Persian Qanat" (eleven qanats, 2016). VERIFIED (S3): Hawraman is a Kurdish mountain region spanning Iran and Iraq; the Cultural Landscape of Hawraman/Uramanat was listed in 2021; the region has seasonal movement between lower and higher settlements and dry-stone terraces with walnut and pomegranate. Do not claim Hawraman is watered by qanats: no source here says so.
- **Depletion:** observe only until decision #182.
- **Forward link:** "water follows the channel" is the idea Build 6 tests from the air.

**Geology card (both gems):** VERIFIED (S6): turquoise was in use in Iran by about 7000 BCE, and the Neyshabur mine has produced most of Iran's turquoise for over a millennium. VERIFIED (S8): the great ancient lapis source was Sar-i Sang in Badakhshan, **Afghanistan**, not Iran. Game text must not call lapis an Iranian ore.

## 4. Language terms

Teach by use at stations, as in the Altiplano courtesy board. Every row is **NATIVE CHECK**. Kurdish rows are Kurmanji (see decision #219).

| Meaning | Persian | Kurdish (Kurmanji) | Used for |
|---|---|---|---|
| hello | سلام salaam (not yet in `languages.js`) | silav | opening any station |
| thank you | ممنون mamnoon (new) | spas | closing |
| water | آب aab | av | ecology |
| mountain | کوه kuh (new) | çiya | route sign |
| stone | سنگ sang | kevir | sample tags |
| underground channel | کاریز kariz (new) | — | channel board |
| summer pasture | — | zozan (new) | pasture gate |
| copper | مس mes (new) | — | sample tags |
| turquoise | فیروزه firuze (new) | — | geology card |
| measure / amount | اندازه andaze (new) | — | dose bench |

Terms never gate safety information, and English is always available.

## 5. Art and audio needs

**Art (manifest slots, procedural fallback, `status: reference`):** terraced valley backdrop; workshop, channel board, pasture gate and dye yard stations; four fittings in fresh and weathered states; salt-water jars with electrodes; qanat cut-away; mossback (two sizes, original creature); lantern-root plant; dye swatches; dose bench with flask, filter and graduated cylinder. Architecture and dress come from photo references; no costume shorthand; no people drawn in slice 1.

**Audio:** one original instrumental loop (no sampled or imitated religious recitation); workshop, water-drip, goat-bell and bench cues. No speech recordings without named speakers and consent (ruling #111).

## 6. Ready-to-queue tasks

All: draft PR only, new logic in new files, Act 1 and old saves unchanged, 0 console/page/HTTP errors at 1440x900, 1024x768, 390x844, mutation proof.

| # | Task | Agent | Priority | Depends-on | Acceptance | Verify |
|---|---|---|---|---|---|---|
| Z1 | Region data, map node, scene shell with four stations and greetings | bikebrowser-engine-gameplay | normal | #171, #220; region slice 1 merged | node opens only with `ms_car_complete`; lead ore only as sealed sample | `node --test tests/region-persian.test.mjs`; e2e walk-through |
| Z2 | Dilution, per-mass and repeat-dose pure module + preparation bench | bikebrowser-engine-gameplay | normal | #181, #189 | reproduces every number in s3.4; compounds flagged fictional; safety line on screen | `node --test tests/dose-bench.test.mjs` |
| Z3 | Pharmacology quest | bikebrowser-engine-gameplay | normal | Z1, Z2 | six steps playable by real input; prediction saved | new e2e spec |
| Z4 | Fitting test + galvanic pairs | bikebrowser-engine-gameplay | normal | Z1, #184, #186 | traces compared; one variable at a time; anode choice saved for Build 5 | node tests + e2e spec |
| Z5 | Qanat slope model + moisture survey | bikebrowser-engine-gameplay | low | Z1, #187 | three slope outcomes; leak found from readings | node tests + e2e spec |
| Z6 | Metal-tolerance lines in Stage 2 | bikebrowser-engine-gameplay | low | Z1, #183 | labelled models; real species card cites S7 | node tests + e2e spec |
| Z7 | Dye bench with consent and credit | bikebrowser-engine-gameplay | low | Z1, Z2 | a "no" answer is respected and does not block; two batches matched | node tests + e2e spec |
| Z8 | Art kit (s5) | bikebrowser-art-3d-studio | low | Z1 layout | provenance per file; contact sheet reviewed | provenance check + art review card |
| Z9 | Loop and cues | bikebrowser-audio-voice | low | Z1 | original, loudness matched, zero 404 | audio tests |
| Z10 | Accuracy and kid-safety sweep | bikebrowser-qa-playtester | normal | Z3 to Z7 | every claim traced to s7; no real medicine dose anywhere | findings list with file:line |
| Z11 | Native-speaker review of s4 and `ku_*` / `fa_*` rows | owner to name reviewers | low | #219 | each term confirmed or replaced | signed list on the card |

## 7. Sources opened

- S1. Nasser, Tibi, Savage-Smith (2007), "Ibn Sina's Canon of Medicine: 11th century rules for assessing the effects of drugs", James Lind Library. https://www.jameslindlibrary.org/articles/ibn-sinas-canon-of-medicine-11th-century-rules-for-assessing-the-effects-of-drugs/
- S2. Wikipedia, "Qanat" (first 100,000 characters read). https://en.wikipedia.org/wiki/Qanat
- S3. Wikipedia, "Hawraman". https://en.wikipedia.org/wiki/Hawraman
- S4. Pieroni, Zahir, Amin, Sõukand (2019), Kurdish traditional foraging in Southern Iraqi Kurdistan. https://pmc.ncbi.nlm.nih.gov/articles/PMC6882212
- S5. UNESCO ICH, Traditional skills of carpet weaving in Kashan. https://ich.unesco.org/en/RL/traditional-skills-of-carpet-weaving-in-kashan-00383
- S6. Shirdam et al. (2021), "Persian Turquoise: The Ancient Treasure of Neyshabur", GIA Gems & Gemology. https://www.gia.edu/gems-gemology/fall-2021-persian-turquoise-ancient-treasure-neyshabur
- S7. Ghaderian, Hemmat, Reeves, Baker, "Accumulation of lead and zinc by plants colonizing a metal mining area in Central Iran", J. Appl. Bot. Food Qual. 81 (abstract). https://ojs.openagrar.de/index.php/JABFQ/article/view/2161
- S8. Wikipedia, "Sar-i Sang". https://en.wikipedia.org/wiki/Sar-i_Sang
- S9. Wikipedia, "Galvanic corrosion". https://en.wikipedia.org/wiki/Galvanic_corrosion
- S10. Wikipedia, "Curcumin". https://en.wikipedia.org/wiki/Curcumin

**Weaker support:** S2, S3, S8, S9, S10 are encyclopedia pages; upgrade them before game text quotes them. The UNESCO World Heritage pages for the qanat (list 1506) and Hawraman (1647) refused automated access (HTTP 403), so I have not read them.

**Left out on purpose:** early goat herding in the Zagros (Ganj Dareh) is a good biology hook, but I could not open the paper or an article about it. Add it only after someone reads the source.

## 8. Notes on existing data

- `regions.js` calls the region "the birthplace of alloys and pigments". I found no source for that; suggest removing the claim.
- `regions.js` makes lead ore a normal mineable vein. Suggest a sealed-sample presentation.
- `languageQuests.js` `zagros` entries use `fa_*` and `ku_*` words; they need the same native check.

## 9. Open decisions

#219 Kurdish variety; #220 partner characters; #221 real at-home activities; #181 workbench or Chemistry Lab; #182 depletion rule.
