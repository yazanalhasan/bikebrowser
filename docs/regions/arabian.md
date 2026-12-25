# Region design pack: Arabian Region (`arabian`)

Curriculum design, docs only. Board card #217. Nothing here is built, merged or approved.

- **Ladder place:** opens after the boat (`ms_boat_complete`, `data/regions.js`). The work here prepares the **plane** (Build 6).
- **Languages:** Arabic; arc.md s5 says Levantine + Classical, the current data is Modern Standard (decision #218). `data/languages.js` uses the region id `levant`; the canonical id is `arabian`.
- **Signature resources (`regions.js`):** gold, copper, rock salt, phosphate, frankincense resin. `unlocks`: `alchemy_system`, `agriculture_system`.
- **Rules applied:** ruling #111; kid-safe; owner update (teach preparation and dosing in depth; fictional compounds for anything medicinal; food-safe materials for real preparation).

Tags: **VERIFIED** = stated by a source I opened (list at the end). **PROPOSAL** = invented here. **NATIVE CHECK** = a speaker must confirm before it ships as authoritative.

## 1. The field problem

The boat ties up on a hot coast. An oasis-and-coast survey team wants to fly a recorder inland, but its sensor box overheats on the ground and drifts in crosswind. The market sells a **made-up** plant liquid (*bellamar*) under one label in jars that do not behave alike, and the grove of resin trees up the valley is yielding less.

The region's question: **is it what the label says, and will it stay that way?** Heat, salt, liquid strength, living trees.

**Carried forward:** boat salt and corrosion work (Zagros pack, Build 5), heat traces (Build 2 controller, thermal rig), drag and cooling trade-off (Build 4), crosswind heading (Build 5 current arrow), dilution and dosing bench (`persian.md` task Z2).

**Carried onward:** a light, cooled sensor box, a heading method and a heat log for Build 6 (arc.md s5: "cooling limits and crosswinds").

## 2. Partner characters (PROPOSAL; roles only, see decision #220)

Speakers are places, as in the Altiplano slice; no new named NPC.

| Role | Station | Wants back |
|---|---|---|
| Survey crew | pilot's chart table | the heat log and a heading that holds in crosswind |
| Date growers | oasis shade | a fair water turn and a record of what they taught |
| Resin harvesters' cooperative | grove gate | which trees need rest, with the evidence |
| Market testing bench | scales window | a way to check any jar |

## 3. Six quests

Each runs **predict → test → name**; predictions are saved, wrong guesses cost nothing, no quiz replaces the run.

### 3.1 Engineering: "Cool the box without adding weight"
- **Need:** the sensor box passes its limit on the ramp.
- **Predict:** which design is coolest at noon: closed, painted pale, vented scoop, or scoop plus damp mesh? Mark the heat trace.
- **Test:** thermal rig with wind and humidity as separate dials. One change per run. Each option shows its added grams.
- **Name:** radiation, convection, evaporative cooling; evaporation helps less in humid coastal air.
- **Changed run:** same box inland (dry, gusty), then a crosswind leg: pick a heading that keeps the track over the line.
- **Navigation card:** VERIFIED (S2): Ahmad ibn Majid, born in Oman about 1432, wrote a navigation manual in 1490; the **kamal**, a small wooden rectangle on a knotted cord, measured the Pole Star's height to find a latitude. The player makes a virtual kamal and checks it at two ports. Do not say he guided Vasco da Gama.
- **Heritage hook:** VERIFIED (S3): a windcatcher drives air through a building by wind pressure or rising warm air, and water at the intake adds cooling in dry climates. S3 describes it under its Persian name, *badgir*; an Arabic term and a Gulf example still need a source.
- **Reuse:** `ThermalRigScene`, `thermalRigEngine.js`, Build 5 vector drawing.

### 3.2 Chemistry: "Getting one thing out of another"
- **Need:** the crew has salt water and rose petals, and wants fresh water and scented water.
- **Predict:** what stays behind in the dish, and what arrives in the second jar?
- **Test (virtual bench, food-safe materials):** dissolve rock salt, filter the grit, evaporate and watch crystals; then distil: heat, vapour, cool, collect. Compare steeping rose petals with distilling them.
- **Name:** solution, filtration, evaporation, condensation, distillation.
- **Heritage hook:** VERIFIED (S4): UNESCO listed the cultural practices around **Taif roses** (Saudi Arabia, 2024): families pick roses early in the morning and distil rosewater and oil used in cosmetics, folk remedies and cooking, and children learn by helping. The game reports the use; it makes no health claim.
- **Optional real-world card** (decision #221): with a grown-up, steep food-grade dried rose petals, or grow salt crystals. Distillation stays on the virtual bench.
- **Link:** salt crust is what attacked the boat fittings; phosphate rock is a sealed sample card here, with no processing.

### 3.3 Biology: "A tree that drinks the sea"
- **Need:** the mangroves beside the jetty stand in salt water. How?
- **Predict:** choose the salinity where seedlings grow best, and where salt ends up.
- **Test:** Stage 2 parametric workbench: salinity dial, leaf view showing salt crystals, roots and leaves compared. Curve is a **simplified model**.
- **Name:** salt glands, active transport, a tolerance range (more is not better, less is not always best).
- **Fact base:** VERIFIED (S5): in a seedling study of *Avicennia marina*, growth was better at 200 mM salt, fell above 400 mM, and glands on the upper leaf surface pushed salt out. The study was run in China; cite it as a study of the species, not of this coast.
- **Reuse:** `systems/biology/` Stage 2 (#183), ecology species record.

### 3.4 Pharmacology: "Same label, different jar; same schedule, different patient"
*Bellamar*, the *dune-bell* plant and the *sandhopper* animals are **made up**, and the screen says so. Math and units are real. Fixed line on the bench: "For real medicine, a grown-up with a pharmacist or doctor decides how much."

**Step 1, standards.** Halve a 8 mg/mL stock three times: 4, 2, 1 mg/mL. Predict the colour meter for each. Readings: 4 → 0.8, 2 → 0.4, 1 → 0.2. The player draws the calibration line.

**Step 2, unknown jars.** All are labelled 2 mg/mL.

| Jar | Meter | Pattern strip | Verdict |
|---|---|---|---|
| A | 0.4 | matches | 2 mg/mL, as labelled |
| B | 0.3 | matches | 1.5 mg/mL, too weak |
| C | 0.4 | does not match | right colour strength, wrong plant |

Jar C is the lesson: **identity and strength are separate tests.**

**Step 3, correct a weak jar.** For 20 mg: 10 mL of jar A, or 13.3 mL of jar B.

**Step 4, dose by body mass.** 2 mg per kg for a 10 kg animal = 20 mg = 10 mL of standard stock. Model volume 0.5 L per kg = 5 L, so one dose gives 4 mg/L. Helps at 3 or more, harms at 10 or more.

**Step 5, two patients, one schedule.** Young sandhopper: half-life 6 h. Old sandhopper: 12 h (it clears the compound more slowly). Predict both curves for a dose every 6 h.

| Animal, interval | Peaks (mg/L) | Result |
|---|---|---|
| young, 6 h | 4, 6, 7, 7.5 (limit 8) | useful |
| old, 6 h | 4, 6.83, 8.83, **10.24** | harm on the fourth dose |
| old, 12 h | 4, 6, 7, 7.5 (limit 8) | useful again |

**Step 6, changed run.** A 15 kg old animal and only jar B: 30 mg = 20 mL, every 12 h.

**Name:** calibration curve, quality control, adulteration, clearance, accumulation, adjusting the interval.
**Real history:** VERIFIED (S6): the US National Library of Medicine describes Arabic writers compiling **synonym lists** of drug names in different languages, to match plants in Greek books with local species, and Ibn al-Baytar (died 1248) writing an alphabetical guide of over 1,400 medicaments. This is why the quest checks *which plant* before *how strong*.
**Reuse:** dilution and repeat-dose module from the Zagros pack (Z2), Q7 curves (#189).

### 3.5 Ethnobotany: "What the grower knows"
- **Need:** the survey team wants to record how the oasis garden works.
- **Predict:** which part of the palm makes rope, shade or food; which of two look-alike model plants is the one the grower means.
- **Test:** ask permission, observe, sketch, compare leaf, trunk and fruit features, and check with the grower. A guessed name stays marked "unconfirmed".
- **Real preparation (food-safe):** mint water on the virtual bench: change leaf mass, water warmth or time, compare colour strength, then dilute the stronger cup to match the weaker (C1V1 = C2V2 on a colour scale). Predict first.
- **Name:** identification features, extraction, standardizing, consent, credit.
- **Heritage hook:** VERIFIED (S7): "Date palm, knowledge, skills, traditions and practices" is on UNESCO's intangible heritage list (2022), shared by 15 states from Mauritania to Iraq and including Palestine; it covers cultivation, crafts from leaves and fibres, rituals, poetry and food.
- **Limits:** no sacred or restricted knowledge; the grower may decline; no wild plant is tasted.

### 3.6 Ecology: "Which trees need to rest?"
- **Need:** some resin trees give less and set fewer seedlings.
- **Predict:** mark which of three plots will recover.
- **Test:** survey plots: count marks on trunks, leaves, seedlings, grazing. Compare a fenced, a heavily tapped and a rested plot across seasons. Observe only until decision #182.
- **Name:** regeneration, sustainable harvest, more than one cause.
- **Fact base:** VERIFIED (S8): *Boswellia sacra* grows in Oman, Yemen, Somalia and Ethiopia; resin comes from small cuts and dries in air; the IUCN lists it Near Threatened from a **1998** assessment. Say the date. Plot outcomes are **model data**, not a claim about real groves. No tapping instructions beyond "a small cut by a trained harvester".
- **Home link:** VERIFIED (S9): the Arabian oryx was declared extinct in the wild in 1972; the Phoenix Zoo, back in the player's own desert, kept the "World Herd", and oryx returned to Oman in 1981 (the Zoo's date; other accounts differ slightly). Journal card: "What can a herd far away do?"

## 4. Language terms

All **NATIVE CHECK**, and all wait on decision #218 for variety. Rows marked new are not in `languages.js`.

| Meaning | Modern Standard | Levantine variant | Used for |
|---|---|---|---|
| hello | مرحبا marhaba | — | any station |
| thank you | شكرا shukran | يسلمو yislamu (new) | closing |
| water | ماء maa' | مي may (new) | oasis, bench |
| shade | ظل zill | — | heat safety |
| wind | ريح riih | — | chart table |
| north wind (Gulf) | شمال shamal (new) | — | chart table |
| salt | ملح milh | — | chemistry |
| rose | ورد ward (new) | — | distilling |
| palm tree | نخلة nakhla (new) | — | oasis |
| frankincense | لبان luban (new) | — | grove |
| water channel | فلج falaj (new, Omani use) | — | water turn |
| dose | جرعة jur'a (new) | — | bench |

**Classical** appears on one manuscript card (a navigation manual's title, *Kitab al-Fawa'id*, S2), after a reader confirms the form. No Qur'anic or devotional text is used as vocabulary or decoration.

**Heritage card for the water turn:** VERIFIED (S10): the **aflaj** of Oman carry water by gravity and divide it among users; UNESCO listed five of them in 2006.

## 5. Art and audio needs

**Art (manifest slots, procedural fallback, `status: reference`):** coast, jetty, mangroves and inland oasis; chart table, scales window, grove gate; sensor box with four cooling options; distillation and crystal bench in cross-section; dune-bell plant and sandhoppers (original designs); date palm parts; *Boswellia* drawn from botanical reference; kamal. Draw a working contemporary place: no camel-and-turban shorthand, no mosque as a region icon, no people in slice 1.

**Audio:** one original instrumental loop (no call to prayer, recitation or imitation of them); surf, wind gust, drip, scale and bench cues. No voice recordings without named speakers and consent.

## 6. Ready-to-queue tasks

All: draft PR only, new logic in new files, Act 1 and old saves unchanged, 0 console/page/HTTP errors at 1440x900, 1024x768, 390x844, mutation proof.

| # | Task | Agent | Priority | Depends-on | Acceptance | Verify |
|---|---|---|---|---|---|---|
| A1 | Region data, map node, scene shell, stations | bikebrowser-engine-gameplay | normal | #171, #220; region slice 1 merged | node opens only with `ms_boat_complete` | `node --test tests/region-arabian.test.mjs`; e2e walk-through |
| A2 | Jar testing + two-patient dosing quest | bikebrowser-engine-gameplay | normal | A1, persian Z2, #189 | reproduces every number in s3.4; fictional flag and safety line shown | node tests + e2e spec |
| A3 | Cooling box on thermal rig + crosswind leg + kamal | bikebrowser-engine-gameplay | normal | A1, #186 | one variable per run; heat log saved for Build 6 | node tests + e2e spec |
| A4 | Salt, crystals and distillation bench | bikebrowser-engine-gameplay | low | A1, #181, #184 | food-safe materials only; no health claim | node tests + e2e spec |
| A5 | Mangrove salinity in Stage 2 | bikebrowser-engine-gameplay | low | A1, #183 | labelled model; study cited | node tests + e2e spec |
| A6 | Oasis observation, consent, mint bench | bikebrowser-engine-gameplay | low | A1, persian Z2 | "unconfirmed" state works; declining blocks nothing | node tests + e2e spec |
| A7 | Grove survey | bikebrowser-engine-gameplay | low | A1, #188, #182 | observation only until decided; 1998 date shown | node tests + e2e spec |
| A8 | Art kit (s5) | bikebrowser-art-3d-studio | low | A1 layout | provenance per file; art review | provenance check + review card |
| A9 | Loop and cues | bikebrowser-audio-voice | low | A1 | original, loudness matched, zero 404 | audio tests |
| A10 | Accuracy, stereotype and kid-safety sweep | bikebrowser-qa-playtester | normal | A2 to A7 | claims traced to s7; no real medicine dose | findings list with file:line |
| A11 | Native-speaker review of s4 and `ar_*` rows | owner to name reviewers | low | #218 | each term confirmed or replaced | signed list on the card |

## 7. Sources opened

- S2. "The Navigator Ahmad ibn Majid", AramcoWorld, July/August 2005. https://archive.aramcoworld.com/issue/200504/the.navigator.ahmad.ibn.majid.htm
- S3. Wikipedia, "Windcatcher" (first 100,000 characters read). https://en.wikipedia.org/wiki/Windcatcher
- S4. UNESCO ICH, Cultural practices related to Taif roses. https://ich.unesco.org/en/RL/cultural-practices-related-to-taif-roses-02089
- S5. "Leaf sodium homeostasis controlled by salt gland is associated with salt tolerance in mangrove plant *Avicennia marina*", Tree Physiology 43(5), 2023 (abstract). https://academic.oup.com/treephys/article/43/5/817/6972260
- S6. US National Library of Medicine, Islamic Medical Manuscripts, pharmaceutics. https://www.nlm.nih.gov/hmd/arabic/pharmaceutics1.html
- S7. UNESCO ICH, Date palm, knowledge, skills, traditions and practices. https://ich.unesco.org/en/RL/01509
- S8. Wikipedia, "Boswellia sacra". https://en.wikipedia.org/wiki/Boswellia_sacra
- S9. Phoenix Zoo, "Saving Species: Arabian Oryx". https://www.phoenixzoo.org/blog/zoo-news/saving-species-arabian-oryx/
- S10. Wikipedia, "Aflaj Irrigation Systems of Oman" (the page carries a tag saying part may be machine-generated). https://en.wikipedia.org/wiki/Aflaj_Irrigation_Systems_of_Oman

(There is no S1 in this pack.)

**Weaker support:** S3, S8, S10 are encyclopedia pages; upgrade before game text quotes them. A 2025 conservation assessment of *B. sacra* in Oman appeared in search results, but I could not open it, so nothing here rests on it; someone should read it before the grove quest is written.

## 8. Notes on existing data

- `languages.js` labels the Arabic region "Arabian Desert – Levant"; the Peninsula is not the Levant.
- `languageQuests.js` Arabic lines such as `حرارة شمس`, `تعال ماء` and `ظل هنا` read as word-by-word strings. A speaker should rewrite them (A11).
- `regions.js` uses a mosque emoji as the region icon; suggest a neutral palm or compass through the art manifest.

## 9. Open decisions

#218 Arabic variety; #220 partner characters; #221 real at-home activities; #222 naming the Gulf; #181 workbench or Chemistry Lab; #182 depletion rule.
