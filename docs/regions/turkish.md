# Region design pack: Anatolian Plateau (`turkish`)

Turkish, reached on the finished **motorcycle** (Act 2, Build 3). Follows the template in `docs/regions/andes.md` (card #214). Design only: no code. Card #215. Note for card #199's author: this pack covers the Anatolian region; link it instead of redoing it.

Base: `feat/act2-region-slice1`. Sources: `arc.md` v1.5 sections 2, 3, 3.1 (Build 3-4), 4, 5; `data/regions.js` id `turkish` (iron, copper, boron, marble; dependency `ms_motorcycle_complete`; biome tagged GRASSLAND while `languages.js` id `anatolia` says steppe); `languages.js` `tr_*` terms; `languageQuests.js` `tr_find_water`, `tr_gather_materials`, `tr_trade`.

Status words: VERIFIED (source opened, section 9), PROPOSAL, LEAD (search summary only; not for game text), CHECK-NATIVE (needs a native speaker). Content rules are section 0 of the Andes pack and apply unchanged: real well-characterised pharmacology with sourced numbers; no step-by-step home foraging/extraction/dosing of toxic or psychoactive plants; no medical advice; ruling #111 culture policy; no new NPCs; no stereotypes.

## Headline pair (owner, 2026-12-25)

| Language lesson | STEM concept |
|---|---|
| **Turkish numbers and directions** | **Combustion engine basics** |

Build 3 already teaches the four-stroke cycle, clutch, gearing, traction and suspension. The region gives it a place: a metalworker's frame sections, a mountain road, and a count-and-direction language game the child uses to read a route.

## 1. Field problem and links

> **"Two frames weigh the same in the hand. Which one will carry the instruments home?"**

Arc.md sections 3.1 and 5: Kit's request exceeds the motorcycle's rack limit; a metalworker sends two frame sections; the child compares load traces and mass before choosing the car chassis (Build 4). In this pack the sections arrive with a route card in Turkish: numbers for distances, directions for turns. The child leads the return trip on the motorcycle with a printed card.

No named partner: slice 1's approach (signs, a records window, a workshop counter) is reused. Naming or drawing people is decision 1.

| Voice | Appears as | Gives |
|---|---|---|
| Metalworker (role) | Workshop counter and tag cards | Frame sections, load traces |
| Route board | Sign with numbers and arrows | Counting, directions |
| Tea house (role) | Counter, a samovar-style picture card | Infusion, hospitality, trust |
| Pond or lake warden (role) | Logbook | Ecology readings |
| Jamilla, Kit, Mariam | Existing cast | Fair tests, field trial, safety |

## 2. Quests

All numbers are PROPOSAL teaching values unless marked VERIFIED. Each: Need, Predict, Test, Name, hands-on card, hook, terms, art, audio.

| # | Quest | Builds on | Hands forward |
|---|---|---|---|
| T0 | Language: numbers 1-10 and directions | Courtesy board | Route card for T1 and T6 |
| T1 | Engineering: heat to motion on the mountain road | Build 3 engine, clutch, traction | Load traces to the car chassis |
| T2 | Chemistry: fuel, air and rust | Build 2 model cell, balancing station #190 | Corrosion returns in the boat build |
| T3 | Biology: where wheat was first tamed | Stage 1/2 workbench, heredity quests | Plant payload for the greenhouse |
| T4 | Pharmacology: how far a drug spreads | `medicine_balance`, Andes Q4 | Life-support nutrient dosing |
| T5 | Ethnobotany: the orchid tuber question | Andes Q5 consent flow | Credit and conservation habits |
| T6 | Ecology: the salt lake in a dry year | Andes Q6, Two Patches | Closes the field problem |

T0 first; T1-T3 any order; T4 after T2; T6 last. Reuse: dialog state machine, courtesy board and trust, records window, prediction bands, UTM, thermal rig, workbench, ecology observations and journal. A quiz never replaces the run.

### T0. Language: numbers and directions

**Need.** The route board shows "3" and an arrow; the workshop card lists "5 km, then left."
**Predict.** Guess the order of three signs before the words are shown.
**Test.** Match mini-game: dots to number words, then arrows to direction words on a map; the child steers a marker along a printed route by tapping each instruction; retries free.
**Terms (CHECK-NATIVE, no source opened):** bir, iki, üç, dört, beş, altı, yedi, sekiz, dokuz, on; sağ (right), sol (left), düz (straight), ileri (forward), geri (back), dur (stop), burada (here). Existing `languages.js`: merhaba, teşekkürler, su, ateş, taş, demir, odun, toprak, yol, yemek, büyük, küçük. Note Turkish has dotted and dotless i; keep the spelling exactly. Courtesy only, never gates.
**Art.** Number signs, arrow board. **Audio.** None spoken.

### T1. Engineering: heat to motion on the mountain road

**Need.** Kit's trial bike stalls on a long climb; the cutaway engine is on the counter.
**Predict.** Mark on the road where the engine will lose speed in third gear and where in second.
**Test.** Reuse the four-stroke cutaway and the torque swap from Build 3. New variable: altitude. Thin air carries less oxygen per breath, so fewer fuel units burn per stroke (explained with counted air packets; no efficiency number is asserted). Compare two frame sections from the metalworker on the UTM: same length, different mass, different permanent bend (bridge-test pattern). Choose the frame, climb the road, return a trace.
**Name.** Intake-compression-power-exhaust, fuel and oxygen, torque versus gear, stress and permanent bend, strength per mass.
**Hands-on card.** Balloon and syringe: push air in a sealed syringe and feel it push back (compression); a rubber-band-powered cart to compare energy stored and released.
**Hook.** Marble and iron as structural materials (7.4, 7.5).
**Terms.** motor, vites (gear), yol, dağ (mountain, CHECK-NATIVE).
**Art.** Frame sections with tags, mountain road, stall marker. **Audio.** Engine labour rising, relief at the crest.

### T2. Chemistry: fuel, air and rust

**Need.** The old workshop has a rusted bracket beside a clean one.
**Predict.** Does the bracket gain mass or lose mass while it rusts?
**Test.** Balancing station (#190): burning methane CH4 + 2 O2 -> CO2 + 2 H2O and iron rusting 4 Fe + 3 O2 -> 2 Fe2O3, tapped until every atom count matches. Mass tray shows a sealed rusting sample gaining mass (it takes in oxygen). Real counts, textbook-standard equations.
**Name.** Oxidation, combustion, conservation of atoms, why steel needs a coating or care.
**Hands-on card.** Steel wool, a damp cloth, a dry cloth; weigh at the start and after several days, outside the food area.
**Hook.** Iron and copper working in Anatolia (7.3, 7.6).
**Terms.** demir (iron), ateş (fire), toprak. **Art.** Balance, rust stages, flame. **Audio.** Flicker, tap.

### T3. Biology: where wheat was first tamed

**Need.** Jamilla's seed tray has two lines of wild einkorn and one cultivated line; the cooperative wants to know which is closest.
**Predict.** Sort three seed cards by "most like the farm line."
**Test.** A pattern-matching puzzle with fictional marker strips (not a real genome): the child compares band patterns and finds the wild line closest to the cultivated line. Then a Stage 1 workbench grow comparison under the same water and light.
**Name.** Domestication, selection, shared markers as evidence, heredity.
**Hook.** Wild einkorn from the Karacadağ mountains of south-eastern Turkey (7.1).
**Terms.** buğday (wheat, CHECK-NATIVE), tohum (seed, CHECK-NATIVE).
**Art.** Seed heads, pattern strips. **Audio.** Wind in grass.

### T4. Pharmacology: how far a drug spreads

**Need.** The pharmacy sign shows a very old name: Dioscorides. Why are some drugs found only in blood and others spread through the whole body?
**Story (VERIFIED, S8):** Dioscorides was born around 40 AD in Anazarbus, Cilicia (Asia Minor, now Turkey); his five-volume *De materia medica*, covering about 600 plants, was widely read for over 1,500 years, and some plant identities in it are still uncertain.
**Real numbers (S9):** volume of distribution Vd = dose / starting blood concentration. For a 70 kg adult: warfarin about 8 L (stays mostly in blood, bound to protein), theophylline and ethanol about 30 L (spread through body water), chloroquine about 15,000 L (a calculation, not a real volume: it collects in body fat). Blood volume is about 5-6 L.
**Predict.** Rank five drug cards from "stays in blood" to "spreads everywhere."
**Test.** Water-tank model: add dye (relative units) to a small blood tank connected to a large body-water tank and a fat sponge. Watch how fast the blood concentration falls as Vd grows. Dose-response: a sigmoid curve with ED50 marked; therapeutic index = LD50 / ED50 (S10: digoxin near 2:1 is the textbook narrow example; lithium and warfarin also need level checks).
**Name.** Distribution, protein binding, Vd, ED50, therapeutic index, why some drugs need blood tests.
**Hands-on card (food-safe).** Brew black tea at two strengths, filter, make a dilution series, compare colour to a ladder; then dilute by half twice and predict the colour of the third.
**Hook.** Turkish tea culture (7.2). The recipe itself is ordinary tea; the lesson is standardising strength.
**Safety line:** "This is a model. Medicine choices and amounts are for a doctor or pharmacist."
**Terms.** ilaç (medicine, CHECK-NATIVE), yarım (half), çay (tea).
**Art.** Tank-and-sponge model, sigmoid chart, tea ladder, Dioscorides plate. **Audio.** Drip, tone.

### T5. Ethnobotany: the orchid tuber question

**Need.** A seller offers a hot milk drink called *salep* made from the dried tuber of wild orchids.
**Predict.** Which kinds of harvest let the plant live: leaves, seeds, tubers?
**Test.** Observation cards of orchid and look-alike; a harvest simulator where taking leaves, seeds or tubers changes next year's counts. A tuber harvest removes the plant. The child reads the field study's numbers (S11) and decides what to record and what to ask.
**Name.** Sustainable harvest, destructive harvest, wild versus cultivated supply, consent and trade rules.
**Story (VERIFIED, S11):** a study of Turkish graveyards found harvesting in 14 of 311 graveyards with tuberous orchids (530 plants of 17 species), populations usually not wholly destroyed, and concluded that tuber collection there "is probably not the most important threat." LEAD (search summary only): national harvest estimates, CITES Appendix II listing, and a 2026 molecular study of overharvest; verify before use.
**Rule.** The game gives no digging or cooking instructions. It teaches how to ask, what to record and why the source matters.
**Terms.** salep, orkide, izin (permission, CHECK-NATIVE). **Art.** Orchid plates, count bars. **Audio.** Page turn.

### T6. Ecology: the salt lake in a dry year

**Need.** The warden's logbook shows fewer breeding flamingos than last season.
**Predict.** Draw the flamingo count for a wet, an average and a dry year.
**Test.** Ride to three stations; record water edge, salt crust and counts. Water-budget slider (rain, evaporation, irrigation, pumping), one variable at a time, with a control lake.
**Name.** Water budget, breeding success, correlation versus cause. The honest ending: causes are disputed.
**Story (VERIFIED, S12):** one report says roughly 5,600-6,000 adult flamingos were recorded the previous year at Lake Tuz and about 2,000 the next, attributes it mainly to severe drought and heat, and says the lake is extremely saline; officials deny mass deaths and say many birds moved to other sites. LEAD: conservation groups blame irrigation and groundwater use; a later recovery report.
**Extraction rule.** Observe and record only until board #182 is ruled on.
**Terms.** göl (lake), tuz (salt), kuş (bird): CHECK-NATIVE. **Audio.** Wind, water, birds.

## 3. Heritage hooks

7.1 **Einkorn at Karacadağ.** VERIFIED (S1): Heun and colleagues' 1997 DNA fingerprinting study found wild einkorn from the Karacadağ mountains distinct from other wild types and a likely ancestor of the domestic variety.
7.2 **Çay culture.** VERIFIED (S2): UNESCO list 2022, nominated jointly with Azerbaijan; black tea served hot in pear-shaped glasses, a symbol of hospitality and social ties.
7.3 **Metals.** VERIFIED (Wikipedia on Çayönü, S3): a 2026-reported find of a copper and malachite workshop around 6900-6800 BCE. LEAD: "native copper" claims and the Hittite iron story; a search found the meteoritic-iron question for Anatolian iron objects still debated; do not state who first smelted iron.
7.4 **Boron.** VERIFIED as reported (S4, Wikipedia): Turkey holds the largest known deposits (72% of known deposits). LEAD: USGS figures could not be opened (403). Plant link VERIFIED (S5): the range between boron toxicity and deficiency is narrow and varies by species, which gives a real dose-response lesson with a mineral.
7.5 **Marble.** VERIFIED (S6): Proconnesian marble from Marmara Island supplied the Roman Empire and was used extensively in the Hagia Sophia; marble is still the island's main export.
7.6 **Neolithic sites.** Göbekli Tepe: inscribed UNESCO 2018, built about 9500-8000 BCE (S7). Çatalhöyük: inscribed 2012 (LEAD: search only). Cappadocia: inscribed 1985 (LEAD: search only).
7.7 **Dioscorides.** VERIFIED (S8).

## 4. Language layer and reviews

Existing `tr_*` terms stay. New terms in T0-T6 are all CHECK-NATIVE. Arabic and Kurdish speakers live in Türkiye too; keep Turkish as the region's single language per `data/languages.js` and do not assume or label anyone's ethnicity. No Turkish audio without named speakers and consent. `regions.js` biome mismatch (GRASSLAND versus steppe) is recorded, not changed.

## 5. Ready-to-queue tasks

All: branch from `origin/feat/act2-region-slice1`, new logic in new files, layouts in `public/layouts`, art by manifest slots with procedural fallback, Act 1 and saves unchanged, draft PR only, no merge. "3 sizes" = 1440x900, 1024x768, 390x844, 0 errors, every screenshot viewed, mutation proof. Shared `measure` helpers are Andes task A1.

| ID | Agent | Pri | Task | Depends-on | Acceptance | Verify |
|---|---|---|---|---|---|---|
| T-A | engine-gameplay | normal | Anatolian scene and map node (locked until `ms_motorcycle_complete`), slice-1 patterns | Build 3 merged, #171 | Node locked with a hint; scene loads; no new NPC | e2e; 3 sizes |
| T-B | engine-gameplay | normal | T0 numbers and directions game | T-A | Finishable by touch; words flagged | unit + e2e |
| T-C | engine-gameplay | normal | T1 frame comparison and altitude climb | T-A, Andes A4 | Two frames tested separately; trace saved for the car | unit + e2e |
| T-D | engine-gameplay | normal | T2 balancing equations (methane, rust) | #190 | Atom test passes; mass tray gains mass | unit + e2e |
| T-E | engine-gameplay | normal | T3 pattern puzzle and workbench comparison | #183 | Fictional markers; no real genome claims | unit + e2e |
| T-F | engine-gameplay | normal | T4 Vd tank, sigmoid, tea ladder | Andes A1, #189 | Every number carries a source id; "not advice" line | unit + e2e |
| T-G | engine-gameplay | normal | T5 harvest simulator and observation cards | T-A | Tuber harvest removes plant; no instructions | unit + e2e |
| T-H | engine-gameplay | normal | T6 lake study | Andes A7 | Control lake; no depletion | unit + e2e |
| T-I | art-3d-studio | normal | Art for T0-T6 | T-A | Act 1 quality; no drawn people; reference status | contact sheet; art review |
| T-J | audio-voice | low | Cues and ambience (no voice, no cultural music) | none | Loudness matched | script; audio test |
| T-K | qa-playtester | normal | Child-path playtest and fact check | T-B to T-H | Each claim traces to section 6 or is marked a game value | report |
| T-L | bikebrowser-lead | normal | Reviewers for Turkish terms | none | Each term reviewed or removed | board sign-off |
| T-M | bikebrowser-lead | low | Replace Wikipedia sources with primary ones before text ships | none | Source table updated | PR diff |

## 6. Sources opened for this pack (2026-12-25)

- S1 Archaeology magazine, einkorn: https://archive.archaeology.org/9801/newsbriefs/einkorn.html
- S2 UNESCO, Culture of Çay: https://ich.unesco.org/en/RL/turkish-tea-culture-cay-a-symbol-of-identity-hospitality-and-social-interaction-01685
- S3 Wikipedia, Çayönü: https://en.wikipedia.org/wiki/%C3%87ay%C3%B6n%C3%BC
- S4 Wikipedia, Boron: https://en.wikipedia.org/wiki/Boron
- S5 UC ANR boron note: https://ucanr.edu/site/water-resources-management/article/water-quality-technical-note-boron-b
- S6 Wikipedia, Marmara Island: https://en.wikipedia.org/wiki/Marmara_Island
- S7 Wikipedia, Göbekli Tepe: https://en.wikipedia.org/wiki/G%C3%B6bekli_Tepe
- S8 Wikipedia, Pedanius Dioscorides: https://en.wikipedia.org/wiki/Pedanius_Dioscorides
- S9 Wikipedia, Volume of distribution: https://en.wikipedia.org/wiki/Volume_of_distribution
- S10 Wikipedia, Therapeutic index: https://en.wikipedia.org/wiki/Therapeutic_index
- S11 Molnár et al. 2017, graveyards and orchids: https://pmc.ncbi.nlm.nih.gov/articles/PMC5743569/
- S12 Hürriyet Daily News, Lake Tuz flamingos: https://www.hurriyetdailynews.com/drought-shrinks-flamingo-numbers-in-lake-tuz-210926

Fetch failures (not used): USGS boron summary (403), UNESCO Qhapaq/Xochimilco pages (403), Dioscorides at Virginia and a Kiel iron page (not reachable). Search-summary-only items are marked LEAD.

## 7. Decisions needed

1. Name or draw the metalworker, tea-house keeper and warden, or keep as signs (recommended: signs).
2. Whether Anatolia also needs a modern-life leg (a city) or stays plateau only.
3. Whether to add a sourced opium-poppy / morphine card; the region has licit poppy farming but nothing was opened for this pack, so the card is excluded until a source is.
4. Which third frame material to compare (marble, iron, or both).
