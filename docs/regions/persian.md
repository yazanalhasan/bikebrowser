# Region design pack: Zagros / Iranian Plateau (`persian`)

Curriculum design, docs only. Board card #216. Nothing here is built, merged or approved.

- **Ladder place:** opens after the car (`ms_car_complete`, `data/regions.js`). The work here prepares the **boat** (Build 5).
- **Languages:** Kurdish and Persian. `data/languages.js` files them under `zagros`; the canonical region id is `persian` (arc.md s5 id table).
- **Signature resources (`regions.js`):** copper, zinc, lead, turquoise, lapis lazuli. Its `unlocks` are `alloy_system` and `pigment_chemistry`.
- **Rules applied:** ruling #111; kid-safe; owner update on card #216 (teach preparation and dosing in depth; fictional compounds for anything medicinal; food-safe materials for real preparation).

## Owner headline pair
**Kurdish/Persian phrases + desert cooling physics.** Language lesson: greet and ask for help in Kurdish and Persian (s4). STEM concept: how a building and a box shed heat without a machine. **Tied quest: 3.0 "A house that cools itself"**, which uses the greeting chain at the workshop and the cooling bench together. Every other quest below supports the boat build and the car-to-boat handover.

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

### 3.0 Headline quest: "A house that cools itself" (cooling physics)
- **Language step:** the workshop window answers only after a greeting and a thanks from the s4 table (silav / spas, or salaam / mamnoon). English is always available and loses nothing.
- **Need:** the workshop's shop floor and the e-bike controller case both overheat at noon; no power for a fan.
- **Predict:** mark on a cutaway house which opening lets hot air out, and where the coolest room is.
- **Test:** one dial at a time on the thermal rig: tower open to wind, tower with no wind, night versus noon, water at the intake, a room routed over cool ground. Compare temperature traces.
- **Name:** pressure difference, rising warm air (stack effect), night flushing, evaporative cooling, ground as a heat store.
- **Heritage hook:** VERIFIED (S11): a windcatcher (Persian *badgir*) cools a building by wind pressure and rising warm air, by night flushing, by routing air over cool underground spaces such as qanats, and by water at the intake in dry climates. S11 is an encyclopedia page; find a building-physics or UNESCO source before game text quotes it. Do not say qanats cool every windcatcher: S11 says air *can* be routed over them.
- **Changed run:** same house in a humid coast town: evaporation helps less (predict first).
- **Reuse:** `ThermalRigScene`, `thermalRigEngine.js`, `LabRigBase.js`.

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

### 3.4 Pharmacology: "From willow to aspirin, and why the clock slows"
Real compound, real mechanism, real history, taught in the lab simulation. Nothing here is a protocol a child could follow with a real plant, and the bench carries the line: "This is how scientists study a drug. For real medicine, a doctor or pharmacist decides."

**Step 1, the chemistry of the change.** Salicin (from willow) is converted in the body to salicylic acid; salicylic acid upset stomachs, so chemists added an acetyl group to the hydroxyl, making acetylsalicylic acid, which turns back into salicylic acid in the body. The player predicts, then adds or removes the acetyl group on a ball-and-stick model and watches which group changes. Reuse: Q8 atom-counting (#190).
- VERIFIED (S12, Science History Institute): Büchner isolated salicin from willow in 1828 and Leroux a pure crystalline form in 1829; Bayer registered the name Aspirin on 6 March 1899; high doses of salicylic acid often caused stomach irritation; Hoffmann modified the hydroxyl group and the new form converted back to salicylic acid in the body. Credit for the discovery is disputed in that article (Hoffmann, Eichengrun, Dreser), so the game shows "the Bayer team", not one hero.
- VERIFIED (S12): willow remedies are recorded from Sumerian tablets about 4,000 years ago and by Hippocrates and Dioscorides.
- UNSOURCED: that salicin is converted to salicylic acid in the body is standard, but I did not open a source for the conversion. Needs one.

**Step 2, the target.** Aspirin acetylates a serine in the channel leading to the active site of the enzyme cyclooxygenase (Ser-530 in COX-1, per S13). The player drags the acetyl group onto the serine and watches the channel close. Ibuprofen can block that acetylation because it also occupies the channel (S13).

**Step 3, why one tablet lasts days.** Platelets have no nucleus, so their function stays inhibited for the rest of their roughly 8 to 10 day life (S13). Predict how long the effect lasts after a short-lived drug, then run a 10-day platelet-renewal strip with the model.

**Step 4, the clock that slows.** VERIFIED (S14, unil.ch teaching page; operator not named on the page): aspirin half-life about 0.25 h; salicylate about 2 h, rising to about 30 h with dose, because the main liver pathway saturates; at low dose about 90% goes through that pathway; clearance can fall from 3.6 to 0.6 L/h. The player predicts what a repeated dose does to the level, then runs a **model** whose clearance drops as the level rises (bounds taken from S14) and sees the level climb faster than a fixed-half-life drug would. Name: half-life, clearance, saturation, nonlinear accumulation.
- The model is a game simplification and is labelled so. Dose sizes and blood-level thresholds are UNSOURCED here and are not shown; add them only from a drug label or WHO/NLM reference that is opened and cited.

**Step 5, the arithmetic of dose.** Dilution (C1V1 = C2V2), dose per body mass and a therapeutic window curve run on a neutral lab compound ("Compound X, training numbers") so the arithmetic does not borrow unsourced real doses. Earlier worked numbers (extraction yields, a 2 mg/kg example, 4-hour half-life schedule) are kept only as that neutral exercise: peaks 4, 6.83, 8.83, 10.24 mg/L on a 2-hourly schedule crossing a 10 mg/L harm line. Reuse: Q7 assay curves (#189).

**Step 6, the old checklist.** VERIFIED (S1): Ibn Sina's *Canon of Medicine* test rules (one condition at a time, lowest dose first and increase gradually, allow for time of action, expect a consistent effect). The player ticks which rule each of their trials followed.

**Changed run:** a second, different "patient model" with a slower clearance: predict what changes in the schedule.
**Reuse:** `pharmacodynamics.js` if #181 approves; new pure module for dilution and repeat dosing.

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
| Z2 | Dilution, per-mass, repeat-dose and saturating-clearance pure module + bench (aspirin chemistry and COX steps in s3.4) | bikebrowser-engine-gameplay | normal | #181, #189 | reproduces every number in s3.4; compounds flagged fictional; safety line on screen | `node --test tests/dose-bench.test.mjs` |
| Z3 | Pharmacology quest (s3.4) | bikebrowser-engine-gameplay | normal | Z1, Z2 | six steps playable by real input; prediction saved; no real dose or blood-level numbers on screen | new e2e spec |
| Z0 | Headline quest 3.0 cooling house + greeting gate | bikebrowser-engine-gameplay | normal | Z1 | greeting needed, English always available; one dial per run | node tests + e2e spec |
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
- S11. Wikipedia, "Windcatcher" (first 100,000 characters). https://en.wikipedia.org/wiki/Windcatcher
- S12. Science History Institute, "Aspirin" (Distillations). https://www.sciencehistory.org/stories/magazine/aspirin/
- S13. Ouellet, Riendeau, Percival (2001), PNAS, "A high level of cyclooxygenase-2 inhibitor selectivity is associated with a reduced interference of platelet cyclooxygenase-1 inactivation by aspirin". https://pmc.ncbi.nlm.nih.gov/articles/PMC64725/
- S14. "Aspirin pharmacokinetic parameters", unil.ch pharmacology teaching page. https://sepia2.unil.ch/pharmacology/?p=209

**Weaker support:** S2, S3, S8, S9, S10 are encyclopedia pages; upgrade them before game text quotes them. The UNESCO World Heritage pages for the qanat (list 1506) and Hawraman (1647) refused automated access (HTTP 403), so I have not read them.

**Blocked or unopened, so unsourced:** the Nobel Prize page and an open-text page on artemisinin returned 403; search snippets said the artemisinin story involves Ge Hong's text, a heat problem and low-temperature ether extraction, but I did not open a source, so it is not claimed here. Real dose sizes and blood-level ranges are unsourced and omitted.

**Left out on purpose:** early goat herding in the Zagros (Ganj Dareh) is a good biology hook, but I could not open the paper or an article about it. Add it only after someone reads the source.

## 8. Notes on existing data

- `regions.js` calls the region "the birthplace of alloys and pigments". I found no source for that; suggest removing the claim.
- `regions.js` makes lead ore a normal mineable vein. Suggest a sealed-sample presentation.
- `languageQuests.js` `zagros` entries use `fa_*` and `ku_*` words; they need the same native check.

## 9. Open decisions

#219 Kurdish variety; #220 partner characters; #221 real at-home activities; #181 workbench or Chemistry Lab; #182 depletion rule.
