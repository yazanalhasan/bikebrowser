# Region design pack: Mexico & Andes (`andes`)

Quechua + Spanish, reached on the finished e-bike (Act 2, Build 2). This is the **template** for the other region packs.
Design only: no code, nothing here changes the game. Card #214.

Base: `feat/act2-region-slice1` (the Altiplano cooperative slice, `docs/act2-altiplano-slice.md`). Source of truth: `arc.md` v1.5 sections 2, 3, 3.1, 4, 5.

**Status words used below.** VERIFIED = a source opened for this pack says it (list in section 9). PROPOSAL = game design or fiction. LEAD = seen only in a search summary or not checked; do not put it in game text yet. CHECK-NATIVE = a language term a native speaker must review before it is treated as final.

## 0. Content rules for this and later packs

1. **Preparation and measurement are taught in full**, hands-on, using materials bought as food or craft supplies (purple corn, mint, hibiscus, onion skins, paprika, table salt). A grown-up handles hot water. Lab cups are for looking and measuring, not for drinking.
2. **Real, well-characterised pharmacology is taught with real numbers** as printed in drug references: compounds, mechanisms, targets, half-life, protein binding, therapeutic index, accumulation, and the real history of how a plant became a drug (salicin to aspirin, cinchona to quinine). Every number shown must carry a source from section 9 or be labelled a game value.
3. **The one exclusion:** no step-by-step home foraging, extraction or dosing protocol for a toxic or psychoactive plant that a child could follow with a real plant, and no medical advice for a real person. The same science is taught in the lab simulation (relative units, simulated samples). A "talk to a doctor or pharmacist" line sits on every pharmacology screen.
4. Observation before collecting. No tasting wild plants. No sacred or restricted knowledge. Credit the knowledge holders.
5. Owner culture ruling (board #111): no Zionist/Israeli propaganda, nothing anti-Palestinian or anti-Muslim, no stereotypes. <!-- content-lint:ok -->
6. Quechua never gates the main path.

These rules are newer than cards #183-#198, which say "no real-world dosing or preparation recipes ... unitless values". Rules 1-3 come from the owner's updates of 2026-12-25 as relayed by the lead session; the last update replaced an earlier "fictional compounds only" limit. See task A0. Card #189 ("unitless values only") needs rewording.


## Headline pair (owner, 2026-12-25)

| Language lesson | STEM concept |
|---|---|
| **Quechua greetings and counting** | **Altitude and battery efficiency** |

Every quest below serves this pair. Slice 1 already covers greetings (allillanchu, sulpayki) and the altitude/cold battery ride; this pack adds **counting** (Q0) and deepens **altitude and battery** with a measured link between the two: the child counts the pack's readings aloud in Quechua as they log them.

### Check against the Altiplano slice (what already exists, what is new)

| Owner request | In slice 1 already | Proposed |
|---|---|---|
| Region data in `regions.js` | `andes` exists (materials, unlocks, dependency `ms_ebike_complete`); no `vehicle` / `languages` / `phrases` fields; phrases live in `data/altiplano.js` and `languages.js` | Add data only if a loader needs it; do not duplicate (task A13) |
| Scene `AndesScene.js` | `AltiplanoScene` (terraces, ponds, yard) | **Reuse AltiplanoScene.** A second scene only for the Mexico leg (decision 3) |
| 3 Quechua/Spanish NPCs | None, by design: voices are signs and windows; ruling #111 keeps "no new NPCs" | **Decision 1**: keep as signs (recommended) or approve three named people |
| Altitude physics (battery range) | **Yes**: barometric power loss, cold curves, 4-leg ride, prediction bands, sleeve | Q-ALT: extension only (measure, log, explain), no rebuild |
| Quechua counting mini-game | No | **Q0 below** |
| Bike repair with local materials | No (Act 1 has repairs) | **Q1** reframed as a repair: lash a cracked rack with local grass rope |
| E-bike upgrade bench with 4 upgrades | The Build 2 bench has six slots: motor, pack voltage, chemistry, capacity, controller, wiring; the sleeve is a trade item | Present 4 as a region view: **chemistry, capacity, pack sleeve, controller**. The owner's own list of four was not in what I received; **decision 4** |
| Region complete shows Anatolia locked but visible | Completion is `isAltiplanoComplete`; map node `andes_altiplano`; no Anatolia node | Add a locked Anatolia node with hint "Needs a finished motorcycle" (`ms_motorcycle_complete`); task A14 |

### Q0. Language: counting from one to ten (new)

**Need.** The brine jars are labelled with counts of pond gates and trays. The gate sign asks the child to say how many.
**Predict.** Before a Quechua count sign appears, the child guesses how many of each item are shown.
**Test.** Count-and-match mini-game: counts 1-10 as dots, Spanish and Quechua forms shown, drag the right number sign to the tray; retries free. Link to engineering: reading cell counts and the 4 ride legs.
**Name.** Number words, place in a sequence, reading a gauge in two languages.
**Terms.** Spanish uno-diez (standard). Southern Quechua *huk, iskay, kimsa, tawa, phisqa, suqta, qanchis, pusaq, isqun, chunka*: **CHECK-NATIVE**, from memory of common Cusco-Collao spelling, **no source opened for this pack**; verify with a speaker or a Quechua dictionary before they enter data.
**Never gates** the main path (slice 1 rule); counting earns a courtesy point only.
**Art.** Tray with dots, number signs. **Audio.** None spoken (no recording without named speakers and consent, ruling #111).

## 1. Field problem

> **"Can we charge tomorrow's work without drying tomorrow's water?"**

The cooperative (slice 1) pumps brine to shallow ponds. Below the ponds lie a quinoa terrace, a wet meadow and a shallow lake where flamingos feed. The cooperative is thinking about one more pond. Before anyone decides, it wants readings. Zuzu's e-bike can reach the far stations in one day; Jamilla's field recorder can log them.

Zuzu does not decide for the community. He brings evidence back; the cooperative decides. (PROPOSAL; the water concern is real, see 7.)

## 2. Partner characters

No new named or drawn people are assumed (slice 1 and ruling #111 keep "no new NPCs").

| Voice | How it appears | Gives |
|---|---|---|
| Battery technician (role, unnamed) | Records window (exists) | Pack test cards, engineering questions |
| Seed keeper (role) | Seed shelf sign and labelled jars | Biology and ethnobotany, the consent rule |
| Pond monitor (role) | Pond gate logbook | Chemistry and ecology readings |
| Jamilla | Field recorder, journal | Fair comparisons |
| Mariam | Departure check: water and rest point | Safety framing |
| Mrs. Ramirez | Cargo and bike fit | Engineering |

Naming or drawing the three role voices is a decision card (section 10).

## 3. Order and links

| # | Quest | Builds on | Feeds the vehicle ladder |
|---|---|---|---|
| Q0 | Language: counting 1-10 | Courtesy board | Pack readings counted aloud |
| Q1 | Engineering: repair the rack with grass rope | Bridge `bridge_collapse`, UTM, e-bike Proving Run | Load traces return for the car chassis |
| Q2 | Chemistry: salt from sunlight | Build 2 model cell (#184), brine jar | Concentration maths returns in boat corrosion |
| Q3 | Biology: warm the seed bed | Stage 1 workbench, thermal rig (#186), Two Patches (#187) | Greenhouse module |
| Q4 | Pharmacology: standard strength, bark to drug | #189, `medicine_balance`, `toxic_knowledge` | Life support dosing of nutrients |
| Q5 | Ethnobotany: ask before you take | `desert_healer` safe-identification | Biological payload consent record |
| Q6 | Ecology: the shrinking shore | #188, Two Patches paired readings | Completes the field problem |

Q1 to Q3 in any order; Q4 after Q2; Q6 last. All six write one line each to the journal. The finale is a one-page report to the cooperative.

**Reuse, not new engines:** dialog state machine (`altiplanoFlow`), courtesy board and trust levels, records window, prediction bands, save-the-prediction-beside-the-result, quest steps (`dialogue` / `observe` / `quiz` / `complete`), UTM load test, thermal rig, biology workbench, ecology observation and journal. A quiz never substitutes for the run.

## 4. Quests

Numbers in all game models are PROPOSAL teaching values, not measurements.

### Q1. Engineering: repair the rack with grass rope (the local-materials repair)

**Need.** The rack bolt snapped on the rough track and the sample crate slides. There is no spare bolt; the technician points at a coil of grass rope.
**Predict.** Drag a marker: how many strands will hold the loaded crate with a margin?
**Test.** UTM pull test. Variable 1: strand count (1, 2, 4, 8). Variable 2, separately: twisted or laid side by side. Short fibres slide past each other when loose; twisting presses them together so friction shares the load. Then strap the crate and ride the washboard section; compare with the prediction. A heavier crate costs range: replay the slice 1 route model with the added mass.
**Name.** Tension, friction, load sharing, safety margin. Each build of fibre → yarn → rope repeats the idea at a bigger size.
**Hands-on card (real).** Paper strips or dry long grass: flat versus twisted, hang a cup, add coins one at a time, over a soft surface.
**Heritage hook.** Q'eswachaka bridge (7.1). The game teaches rope mechanics only, not the ceremony.
**Terms.** *cuerda* (rope), *fuerte* (strong), *ichu* (bunch grass, CHECK-NATIVE).
**Art.** Fibre, yarn, rope, bundle stages; crate on rack; fraying state. **Audio.** Creak rising with load, soft snap, retry cue.

### Q2. Chemistry: salt from sunlight

**Need.** Two ponds look alike. The monitor's labels washed off. Which is older?
**Predict.** A tray of salt water loses water in the sun. Draw what happens to the amount of salt, the amount of water and the saltiness.
**Test.** Game tray: 6 g salt in 200 mL = **30 g/L**. Evaporate to 50 mL: still 6 g, now **120 g/L**. Keep going: table salt dissolves to about 360 g/L at 25 °C (VERIFIED), so crystals should appear near 6 ÷ 360 = 0.0167 L, about **17 mL**. Then the dilution bench: make 100 mL of 30 g/L from 120 g/L stock using C1·V1 = C2·V2 → 25 mL stock + 75 mL water.
**Name.** Solute, solvent, concentration, saturation, crystallisation, conservation of mass. A pond field is a line of trays; different salts drop out at different stages (shown as colours, unnamed beyond "table salt" and "other salts"). No lithium extraction chemistry.
**Hands-on card (real).** Weigh salt and water, mark the level, leave on a sunny sill for days, record daily. No tasting.
**Terms.** *salmuera* (brine), *agua*, *sal* (slice 1); *yaku* (water, CHECK-NATIVE).
**Art.** Tray with level marks, crystals, three pond colours, measuring cylinder. **Audio.** Pour, drip, crystal tick.

### Q3. Biology: warm the seed bed

**Need.** A frost night is coming. One terrace bed has water canals beside it, one does not.
**Predict.** Which bed's seedlings look better at sunrise? Mark both.
**Test.** Thermal rig model, one variable: canal or no canal, same soil, seeds and night. Watch heat stored by day and released at night, and cold air sinking into the low channel. Then Stage 1 workbench: seed + water + warmth + light, change one at a time, germination timeline.
**Name.** Heat storage, microclimate, germination conditions. Trait: varieties differ in how much cold they tolerate (fictional trait cards), linking to `extract_dna` / `understand_expression`: a trait is written in genes and shown in conditions.
**Hands-on card (real).** Cress or bean seeds on damp paper: three cups, one variable (light, warmth or water). Count sprouts daily; draw the bar chart.
**Heritage hook.** Waru waru raised fields; quinoa (7.2, 7.3).
**Terms.** *kinwa* (quinoa), *papa* (potato), *allpa* (soil), *chiri* (cold), *semilla* (seed). Quechua CHECK-NATIVE.
**Art.** Bed cross-section with and without canal, heat arrows, sprout stages. **Audio.** Night wind, frost tinkle, sunrise cue.

### Q4. Pharmacology: the colour standard and the useful window

**Part A: prepare and standardise (real, food-safe).**
Need: two cooks' purple corn water differs in colour. How do you make the same strength twice?
Recipe card (grown-up does the hot water): 20 g dried purple corn (sold as food) + 200 mL hot water, steep 15 minutes, filter through paper, write down mass, volume, time. These are starting values to vary.
Predict which changes make it darker: more corn, longer steeping, smaller pieces, cold water.
Test one at a time. Compare against a printed colour ladder made by serial dilution: 100%, 50%, 25%, 12.5%. Make 40 mL of 25% from stock: 10 mL stock + 30 mL water. A dark batch is diluted to match the standard.
Solvent check: the purple pigment moves into water, not into cooking oil (anthocyanins are water-soluble, VERIFIED). Extension: a drop of vinegar and a pinch of baking soda in separate cups change the colour.
Name: extraction, infusion, solvent, filtrate, concentration, dilution series, standardisation.

**Part B: from bark to a measured drug (real pharmacology).**
Need: the technician's wall chart shows a bitter bark that people in the Andes used for fevers. How did a bark become a medicine you can measure?
Story (VERIFIED, S12-S13): Quechua peoples of Peru, Bolivia and Ecuador used cinchona bark; the name "quina" comes from a Quechua word usually glossed "bark of barks". Pelletier and Caventou isolated the active compound, quinine (C20H24N2O2), in 1820. Spanish-colonial and European demand destroyed trees, and in the 1800s cinchona seeds were taken out of the Andes for plantations elsewhere (credit: Manuel Incra Mamani, whose help in obtaining high-quinine seeds is recorded, and who died after being beaten by officials; S13).
Real numbers for the lab (S12): quinine's elimination half-life is 8-14 hours in adults and 6-12 in children; 70-95% is bound to plasma proteins. Quinine acts against the malaria parasite *Plasmodium falciparum* by interfering with how it handles haemoglobin; the exact mechanism is not fully settled.
Predict: draw how much of a dose is left after 1, 2 and 3 half-lives, then after a second dose arrives before the first has gone.
Test (simulated blood sample, **relative units**, game half-life 10 h picked from inside the real range): 100 → 50 → 25 → 12.5. Doses every 10 h pile up: 100, 150, 175, 187.5 and settle near 200 (twice one dose). The rule "steady state in about 4-5 half-lives" (S14) is read off the graph. Switch to a child's half-life (6-12 h) and see the plateau shift.
Compare **two real drugs** on the same axes, because aspirin is the textbook surprise: its half-life is 2-3 h at low doses but 15-30 h at large doses because the body's pathways saturate (S15). Same drug, different curve.
Name: half-life, accumulation, steady state, protein binding, saturation. Therapeutic index = LD50 ÷ ED50; the reference lists digoxin near 2:1 as the narrowest, with lithium and warfarin also narrow and needing blood-level checks (S16). A bar chart lets the child rank "wide" and "narrow" drugs by ratio; no dose in mg is asked of the child.
**Safety line on screen:** "This is a model of how drugs behave. It is not advice. Medicine choices and amounts are for a doctor or pharmacist." Aspirin card adds the reference note that aspirin is not recommended for fever in children because of Reye syndrome (S15).

**Part C: salicin to aspirin (real chemistry, on the chemistry bench).**
Story (S15, S17): willow bark remedies date back to Sumerian tablets; salicin (C13H18O7) is named for willow (*Salix*); the body or lab converts it through salicyl alcohol to salicylic acid; acetylsalicylic acid was first made by Gerhardt in 1853 and Bayer investigated it from 1897 as gentler than salicylates. Reaction card: salicylic acid + acetic anhydride makes an ester (the hydroxyl group becomes an ester group). The balancing station (#190) checks atoms. Mechanism card: aspirin adds an acetyl group to a serine in the COX enzyme and irreversibly inhibits COX-1 (modifies COX-2). A "lock, key, and a stuck lock" animation shows why the effect lasts longer than the drug stays in the blood.
Bench use stays virtual; the game gives no kitchen synthesis steps.
**Optional third compound:** artemisinin from *Artemisia annua* (Tu Youyou, 1972; 2015 Nobel; a prodrug that is converted to dihydroartemisinin, S18). Not Andean; use as a "what other plants taught medicine" card or leave to another region.
**Terms.** *hampi* (medicine, CHECK-NATIVE), *quina* (bark, origin of quinine), *mitad* (half), *medida* (measure).
**Art.** Colour ladder, filter cone, cylinders, willow and cinchona plates, half-life decay bars, steady-state staircase, molecule cards (no people). **Audio.** Drip, gauge tone, gentle step sound (no alarm).

### Q5. Ethnobotany: ask before you take

**Need.** Zuzu finds a plant that smells like mint and wants a cutting.
**Predict.** Which of these may he do now: look, draw, photograph, pick, taste?
**Test.** Observation tool: leaf arrangement, edge, smell (from a label, not by crushing), place, season. Two look-alike cards show why one feature is not enough. Then the consent sequence: greet → ask what may be recorded → ask who decides → agree how credit and benefit return → record the answer, including "no". A "no" completes the quest successfully.
**Name.** Field identification, evidence versus guess, prior informed consent, benefit sharing, attribution.
**Story cards (real, no preparation steps).** Cinchona: the Quechua name, the bark that was gathered until trees were destroyed, the 1800s seed export bans and the seeds that left the Andes anyway, and Manuel Incra Mamani, the person who helped and was punished (S13); the game asks "who is credited, and who benefited?". Muña (*Minthostachys mollis*), Andes of Peru and Bolivia; the name is Quechua; used in Andean Indigenous medicine, brewed for digestion (VERIFIED as what the cited page reports, with its own "citation needed" flag: find a stronger source before shipping). Game line: "Families and healers know when and how. We record that they know; we don't guess."
**Heritage hook.** Parque de la Papa (7.4), Nagoya Protocol (7.5).
**Terms.** *¿Puedo mirar?* (may I look?), *permiso*, *gracias*, *sulpayki* (CHECK-NATIVE).
**Art.** Plant and look-alike plates, consent card with ticks, journal credit line. **Audio.** Page turn, stamp.

### Q6. Ecology: the shrinking shore

**Need.** The lake edge is farther from last year's marker post. Is it the ponds, the weather, or both?
**Predict.** Draw the shoreline and the flamingo count for a dry year, a wet year and a new pond.
**Test.** Ride to three stations. Record water level, salt reading and bird count at the same time of day (Two Patches rule). A water-budget slider shows inflow, evaporation and pumping; change one at a time. Compare with a lake that has no ponds (a control).
**Name.** Water budget, food web, control site, correlation versus cause. The honest ending: the data narrow the answer but do not settle it from one visit.
**Report.** Zuzu picks which readings to bring and what still needs measuring. The cooperative decides.
**Terms.** *qucha* (lake, CHECK-NATIVE), *wayra* (wind), *inti* (sun).
**Art.** Shore with marker posts across years, flamingos feeding, wet meadow. **Audio.** Wind, water, birds (#195).

**Extraction rule.** Observe and record only until board #182 is ruled on. No depletion.

## 5. Language layer

Extends the slice 1 courtesy board: phrases are learned, then used where they fit; a wrong choice costs nothing; English is always available.

| Term | Meaning | Flag |
|---|---|---|
| yaku, inti, allpa, rumi, wayra, chiri, kinwa, papa | water, sun, earth, stone, wind, cold, quinoa, potato | existing `languages.js`; CHECK-NATIVE |
| allillanchu, sulpayki | greeting, thanks | slice 1, already flagged |
| qucha, hampi, ichu | lake, medicine, bunch grass | new; CHECK-NATIVE |
| cuerda, fuerte, semilla, medida, mitad, ¿Puedo mirar? | rope, strong, seed, measure, half, may I look? | standard Spanish; sound-outs CHECK-NATIVE |

For the reviewer of `languages.js`: `qu_tree` (*sach'a*) and `qu_forest` (*sacha*) share the sound-out "sah-cha" although the first has an ejective *ch'*; `qu_house` (*wasicha*) is a diminutive; `languageQuests.js` has no Spanish entries for `andes`; Quechua varies by valley, so record which variety is taught.

## 6. Later leg: Mexico

The committed region is "Mexico & Andes" and slice 1 covers only the altiplano. Candidate second leg, not designed here: **chinampa** raised beds (7.6) as a boat-build echo of Q3, and obsidian as an edge-and-fracture materials test (LEAD: no source opened). Timing is a decision card.

## 7. Heritage hooks

### 7.1 Q'eswachaka rope bridge
VERIFIED: UNESCO Representative List 2013; Quechua-speaking communities of Huinchiri, Chaupibanda, Choccayhua and Ccollana Quehue renew the bridge every year from grass, twisting fibres into ropes and braiding them into larger ones [S1]. PROPOSAL: a photo-free picture card naming the communities; no ritual content.

### 7.2 Terraces and waru waru
VERIFIED: FAO lists Andean agriculture in Peru as an agricultural heritage system; its page names terraces, ridged fields and local irrigation, and crops such as potato and quinoa domesticated over millennia [S2]. VERIFIED (encyclopaedia): waru waru raised beds with canals reduce frost harm; one study near Lake Titicaca measured mound soil about 1 °C warmer than nearby fields [S3]. Keep the game effect modest to match.

### 7.3 Quinoa
VERIFIED: amaranth family, a pseudocereal, thought to be domesticated around Lake Titicaca; genetic work suggests Mexican quinoa was domesticated separately [S4].

### 7.4 Parque de la Papa
VERIFIED (journalistic account): six Quechua communities near Pisac manage a potato landscape of over 12,000 hectares, repatriated varieties with the International Potato Center and oppose patents on their knowledge [S5]. Counts of varieties differ between sources: do not print a number.

### 7.5 Consent and benefit sharing
VERIFIED: the Nagoya Protocol covers traditional knowledge linked to genetic resources, asks for prior informed consent of Indigenous and local communities and fair benefit sharing [S6].

### 7.6 Chinampas
VERIFIED: FAO heritage system since 2017; beds framed with native willow (*ahuejote*) and filled with organic soil and lake mud [S7].

### 7.7 Flamingos and lithium water
VERIFIED: a 2022 study of five salt flats found surface water down about 30% over its period and, in the Salar de Atacama, lithium mining linked to fewer Andean and James's flamingos (not Chilean), while regional totals showed no overall decline [S8]. It names cyanobacteria as a key food. LEAD: a producer disputes the decline. Game text must say "one study found" and must not claim the cooperative's ponds are Atacama.

### 7.8 Huayrachina smelting
VERIFIED: small wind-blown furnaces, Quechua *huayra* = wind, documented historically and still in use near Porco when studied by the Porco-Potosí project [S9]. Optional picture card for wind-fed fire; no smelting steps.

### 7.9 Qhapaq Ñan
VERIFIED (encyclopaedia): Andean road system inscribed 2014, shared by six countries [S10]. Length estimates vary widely: print none.

### 7.10 Queñua forests
VERIFIED (encyclopaedia): *Polylepis* grows mostly at 3,500-5,000 m, has peeling red bark that insulates against frost, and survives in fragments under fuelwood cutting and grazing [S11]. Ecology observation species for #188.

**Do not ship without a source:** how cold reduces pack capacity in numbers (slice 1 marks its figures as game values); evaporation-pond duration; anything about obsidian.

## 8. Ready-to-queue tasks

All: branch from `origin/feat/act2-region-slice1`, new logic in new files, layouts in `public/layouts`, art through manifest slots with procedural fallback, Act 1 and old saves unchanged, draft PR only, no merge. "3 sizes" = 1440x900, 1024x768, 390x844 with 0 console/page/HTTP errors and every screenshot viewed, plus mutation proof.

| ID | Agent | Pri | Task | Depends-on | Acceptance | Verify |
|---|---|---|---|---|---|---|
| A0 | bikebrowser-lead | high | Update the kid-safety line on open cards #183-#198 to section 0 | owner update | Each open card states the new rule (#189 reworded from "unitless only"); #197 sweep does not flag food-safe recipes or sourced pharmacology numbers | board card bodies |
| A1 | engine-gameplay | normal | Shared `measure` helpers: dilution, concentration, per-mass, window, half-life, as pure functions with data files | #181 | Numbers in Q2 and Q4 reproduced; every pharmacology number carries a `source` id, test fails without one; relative-unit simulated samples tagged | `node --test tests/measure.test.mjs` (new) |
| A2 | engine-gameplay | normal | Q2 salt from sunlight station | A1, #184 | Tray and dilution bench playable by real input; prediction saved | new unit + e2e spec; 3 sizes |
| A3 | engine-gameplay | normal | Q4 colour standard, half-life and accumulation lab, salicin-to-aspirin card | A1, #189, #190 | Parts A-C finishable; real numbers match section 9 sources and are tested against a data file; "not advice" line on every pharmacology screen; no step-by-step kitchen synthesis | new unit + e2e; 3 sizes |
| A4 | engine-gameplay | normal | Q1 rope rack (UTM pull test + rack) | none | Two variables tested separately; route model takes the mass | new unit + e2e; 3 sizes |
| A5 | engine-gameplay | normal | Q3 seed bed (thermal rig + workbench) | #183, #186 | Canal effect small and from data; one variable per run | new unit + e2e; 3 sizes |
| A6 | engine-gameplay | normal | Q5 ask-before-you-take flow | #188 | "No" path completes; no collect action exists | new unit + e2e; 3 sizes |
| A7 | engine-gameplay | normal | Q6 shoreline study and report | #187, #188, A2 | Control lake shown; no depletion; report screen saves | new unit + e2e; 3 sizes |
| A8 | art-3d-studio | normal | Art for Q1, Q3, Q5, Q6 | #192 | Act 1 quality at phone size; no drawn people; reference status with provenance | contact sheet, 3x compare, art review |
| A9 | art-3d-studio | normal | Art for Q2, Q4 (lab glass, ladder, willow and cinchona plates, decay bars, molecule cards) | #191 | Gauges readable without colour; plants drawn accurately | same |
| A10 | audio-voice | low | Cues for creak, pour, crystal, gauge, stamp | #194, #195 | Loudness matched; no voice, no cultural music | loudness script; `tests/audio-files-present.test.mjs` |
| A11 | qa-playtester | normal | Child-path playtest and fact check of shipped text against section 9 | A2-A7 | Every claim on screen traces to a source or is marked game value | report with file:line and screenshots |
| A13 | engine-gameplay | low | Decide whether `regions.js` gains `vehicle` / `languages` fields; if yes add as data with a test that it matches `languages.js` | decision 3 | No duplicate phrase lists | `node --test` new test |
| A14 | engine-gameplay | normal | Q0 counting mini-game and locked Anatolia map node on region complete | A1, #171 | Counting finishable by touch; Anatolia visible, locked, hint names the motorcycle; Quechua words flagged `needsNativeReview` | new unit + e2e; 3 sizes |
| A12 | bikebrowser-lead | normal | Find native/heritage reviewers for section 5 | none | Each CHECK-NATIVE term reviewed or removed | sign-off recorded on the board |

## 9. Sources opened for this pack (2026-12-25)

- S1 UNESCO, Q'eswachaka bridge renewal: https://ich.unesco.org/en/RL/knowledge-skills-and-rituals-related-to-the-annual-renewal-of-the-q-eswachaka-bridge-00594
- S2 FAO GIAHS, Andean agriculture: https://www.fao.org/giahs/around-the-world/detail/peru-agriculture/en
- S3 Wikipedia, Waru Waru: https://en.wikipedia.org/wiki/Waru_Waru
- S4 Wikipedia, Chenopodium quinoa: https://en.wikipedia.org/wiki/Chenopodium_quinoa
- S5 Resilience, The Potato Park of Peru: https://www.resilience.org/stories/2016-08-16/the-potato-park-of-peru/
- S6 CBD, Access and benefit-sharing: https://www.cbd.int/abs/about
- S7 FAO GIAHS, chinampas: https://www.fao.org/giahs/giahs-around-the-world/mexico-chinampas-agricultural-system/en
- S8 Proc. R. Soc. B (2022), flamingos and lithium mining: https://pmc.ncbi.nlm.nih.gov/articles/PMC8905151
- S9 Historical Metallurgy, huayrachina paper (PDF): https://hmsjournal.org/index.php/home/article/download/155/151
- S10 Wikipedia, Qhapaq Ñan: https://en.wikipedia.org/wiki/Qhapaq_%C3%91an
- S11 Wikipedia, Polylepis: https://en.wikipedia.org/wiki/Polylepis
- S12 Wikipedia, Quinine: https://en.wikipedia.org/wiki/Quinine
- S13 Wikipedia, Cinchona: https://en.wikipedia.org/wiki/Cinchona
- S14 Wikipedia, Biological half-life: https://en.wikipedia.org/wiki/Biological_half-life
- S15 Wikipedia, Aspirin: https://en.wikipedia.org/wiki/Aspirin
- S16 Wikipedia, Therapeutic index: https://en.wikipedia.org/wiki/Therapeutic_index
- S17 Wikipedia, Salicin: https://en.wikipedia.org/wiki/Salicin
- S18 Wikipedia, Artemisinin: https://en.wikipedia.org/wiki/Artemisinin
- Also: Volume of distribution https://en.wikipedia.org/wiki/Volume_of_distribution ; Minthostachys mollis https://en.wikipedia.org/wiki/Minthostachys_mollis ; Sodium chloride https://en.wikipedia.org/wiki/Sodium_chloride ; Anthocyanin https://en.wikipedia.org/wiki/Anthocyanin

Wikipedia entries are good enough for a design draft; before any number ships, replace them with the primary reference (a pharmacology textbook, drug label or the paper). Therapeutic-dose amounts were not sourced and are deliberately absent.

## 10. Decisions needed (each to become a board decision card)

1. Three NPCs: name and draw the technician, seed keeper and pond monitor, or keep them as signs and windows. The owner asked for 3 Quechua/Spanish NPCs; ruling #111 keeps "no new NPCs". Recommended: signs now; named people only with owner-approved names and voices.
2. Mexico leg: design it now, or after the altiplano six ship (recommended: after).
3. New `AndesScene` or extend `AltiplanoScene` (recommended: extend).
4. Which four bench upgrades: the owner's list was not available to me; proposed chemistry, capacity, pack sleeve, controller.
5. Counting words: who reviews Quechua numbers before they enter data.

## Template for other regions

Keep headings 0-10. One question as the field problem; six quests each with Need / Predict / Test / Name / hook / terms / art / audio; a progression of real pharmacology (half-life, accumulation and therapeutic index here; dose-response and volume of distribution in Anatolia); every fact marked VERIFIED, PROPOSAL, LEAD or CHECK-NATIVE; task table with Depends-on, Acceptance, Verify.
