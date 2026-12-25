# Region design pack: East African Savanna / Swahili Coast (`swahili`)

Status: **PROPOSAL** (docs only, board card #212). Nothing here is built, and no character, place or line of dialogue is final.

Tags used below: **[opened]** = I read the page (through a fetch tool that returns a summary of it); **[search]** = seen only in a search result, open it before shipping the claim; **[proposal]** = game design, not a fact; **[native check]** = a Swahili speaker must confirm.

## Headline: Swahili phrases + wind and monsoon patterns

(Owner's region table, 2026-12-25.)

**Language lesson** (all **[native check]**), learned at the Courtesy board and used to earn trust:

1. Greet: *hujambo* / *sijambo*; thank: *asante*.
2. Weather: *upepo* (wind), *mvua* (rain), *jua* (sun).
3. Ask the crew: "which way is the wind?" using *upepo* plus the direction words *kaskazi* (north-east season wind) and *kusi* (south-east / south-west season wind, as sailors use it).

**STEM concept:** winds that reverse with the season, and how a sailor or pilot plans around them.

**Headline quest, "Wait for the wind"** (play this first; it gates the other six):
- **Predict:** on the season dial, mark when a model dhow can sail south along the coast, and when it can come home.
- **Test:** turn the dial; the arrows reverse; try a trip in the wrong season. Then warm a model land and sea and watch which way air flows. Changed run: a crosswind leg needing a heading correction (quest 2.1).
- **Name:** monsoon; seasonal wind reversal; uneven heating of land and ocean (textbook explanation, needs a cited source before it goes on screen).
- **Facts:** ships sailed south on the winter monsoon and north when it reversed in summer **[opened]** https://orias.berkeley.edu/node/168 ; in winter the north-east monsoon blows south along Africa **[opened]** https://blogs.loc.gov/maps/2022/04/winds-of-exchange-in-the-indian-ocean/ . The names *Kaskazi* (about November-March) and *Kusi* (from about April) and their months vary by source **[search]**.
- **Mechanic:** season dial on the global map (data rows), drift-chart overlay. The same trade carried enslaved people; do not paint it as only cheerful.

**Task S0** (before S4): bikebrowser-engine-gameplay, normal, depends on S3. Acceptance: season dial and reversal play by real input; months come from data with sources. Verify: unit test plus e2e.

## 0. Where it sits

- Opens with the boat (`ms_boat_complete`), alongside the Arabian Region (arc.md s5).
- Partner contribution to the next build: a coastal survey crew shares a **drift chart**, used to plan a flight with crosswinds (arc.md s5).
- Code ids: `regions.js` `swahili`, `languages.js` `swahili_coast`. `regions.js` marks the biome `water`; arc.md says savanna. **[proposal]** Slice 1 is one coastal scene (shore, mangrove creek, boat yard). Savanna is a later slice.
- Reuses the Altiplano pattern (`altiplanoQuest.js` / `altiplanoFlow.js`): learn phrases, use them, earn trust, do the field work. Trust is derived, never stored, and English always works.

## 1. The field problem

**"The creek that feeds the boat yard."** The crew's sampling boat must reach three stations and come home. The current sets it sideways, its iron fittings are rusting, and a stretch of mangroves is thinning. Jamilla asks whether the bare mud is too salty for young trees. Dr. Maya wants readings from the same stations on each visit.

**Partners.** No new NPC (standing rule on card #111). Voices are role signs and windows, as in the Altiplano slice: *Boat yard board*, *Survey crew window*, *Nursery table*, *Courtesy board*. Returning cast: Jamilla (journal, questions), Dr. Maya (boat sampling), Old Miner Pete (metal samples). Named regional partners are a decision card (section 8).

## 2. Six quests

Every quest follows arc.md "How a lesson plays": need, prediction saved beside the result, one variable at a time, free retries, a changed run to prove it.

### 2.1 Engineering: "The chart that leans"

- **Builds on:** Build 5 boat (3 m/s through water against 2 m/s current; heading to reach a buoy). **Feeds:** Build 6 plane crosswind heading.
- **Predict:** draw where the boat ends up if it points straight across the creek.
- **Test:** drag the heading arrow; replay over the drift chart. Changed run: same arrows, now air and wind. Airspeed 10, wind 6 from the side: angle into the wind and make 8 over ground (a 3-4-5 triangle, doubled). Game numbers.
- **Name:** vector addition; heading versus track.
- **Also:** a hull card compares a rigid joint with a lashed joint under the same wave. The lashed one flexes. **Name:** compliance.
- **Mechanic:** boat lesson vectors (Build 5, not yet built); side-by-side replay like the thermal joint card #186.
- **Terms:** mashua (boat), upepo (wind), njia (path). **[native check]**

### 2.2 Biology: "Who can drink salty water?"

- **Builds on:** `boat` sampling; e-bike Two Patches fair comparison (#187); Stage 2 salinity dial (arc.md s4).
- **Predict:** which of two model seedlings grows at low, middle and high salt.
- **Test:** Stage 2 workbench, salinity only. Then change flooding time with salt held fixed.
- **Name:** salt tolerance; salt excretion versus salt exclusion.
- **Fact base:** *Avicennia marina* has salt glands, while some *Rhizophora* mostly keep salt out at the root **[search]**. At Gazi Bay, Kenya, *A. marina* forms separate landward and seaward bands with different tree shapes, and soil salinity and tree height shift along the transect **[opened]** (Dahdouh-Guebas et al. 2004, *Bull. Mar. Sci.* 74(2)). Growth curves in the game are invented; label them "model".
- **Mechanic:** biology workbench, Stage 2 (depends #183). Species and curves are data rows.
- **Terms:** chumvi (salt), mti (tree), mikoko (mangroves). **[native check]**

### 2.3 Pharmacology: "Quinine and the narrow window"

Real compounds, real numbers, inside the **lab simulation**. No foraging or dosing protocol, and no advice for a real person.

- **Builds on:** `medicine_balance`, `toxic_knowledge`, dose assay #189, Altiplano (cinchona is an Andean tree). **Continues in:** Yunnan (artemisinin).
- **Real story:** quinine comes from cinchona bark. Quechua people used the bark; it reached Europe in the 1600s; Pelletier and Caventou isolated quinine in 1820 **[opened]** https://en.wikipedia.org/wiki/Quinine . In East Africa, the German colonial institute at Amani (Usambara mountains, founded 1902) planted cinchona, and quinine was made there when a First World War blockade cut off imports **[opened]** https://en.wikipedia.org/wiki/Amani_Research_Institute . Say plainly that this was a colonial institute.
- **Facts on the card** (same Quinine page **[opened]**): C20H24N2O2; most accepted model: the parasite digests haemoglobin and quinine stops it locking away the toxic haem (not fully resolved); 70-95% protein-bound; cleared mainly by liver enzymes CYP3A4 and CYP2C19; half-life 8-14 h in adults; the gap between helpful and harmful is **narrow**; side effects (cinchonism) include ringing ears and headache, and heart rhythm can be affected. WHO no longer makes it first choice.
- **Station A, how a lab prepares it (simulation):** choose a solvent class, gentle or strong heat, filter, separate by chromatography, check the fingerprint (the `pharmacodynamics.js` stations on PR #21). Infusion, decoction and solvent choice are learned by doing in 2.4 with food.
- **Station B, concentration and standardizing:** three lab batches read 6, 8 and 12 mg/mL. The same volume holds different amounts. Compute or dilute.
- **Station C, dilution:** C1 x V1 = C2 x V2. From 40 mg/mL stock make 10 mL at 8 mg/mL: 2 mL stock plus 8 mL solvent. (Exercise values.)
- **Station D, per body mass, with real research numbers:** in 1972 purified qinghaosu cleared malaria in rodents at 50-100 mg per kg **[opened]** https://pmc.ncbi.nlm.nih.gov/articles/PMC4966551 . For a 20 g lab mouse (exercise mass) that is 1-2 mg. Why mg/kg and not mg? Label it "a mouse experiment, never a rule for a person".
- **Station E, therapeutic index:** plot help and harm curves; TI = harmful level for half / helpful level for half. Compare a wide and a narrow drug; place quinine as narrow (qualitative; a numeric TI still needs a drug reference).
- **Predict / test / name:** guess whether doubling the amount doubles the benefit; run the curve; name *dose-response*, *EC50*, *therapeutic index*.
- **Terms:** dawa (medicine), kipimo (measure, dose), homa (fever), chuja (filter). **[native check]**

**Chemistry side station, "From willow to aspirin"** (simulation, equations only, no conditions or quantities): salicin from willow is converted in the gut to salicylic acid; Hoffmann's laboratory at Bayer made acetylsalicylic acid in 1897 (who deserves credit is disputed **[search]**). Balance: `C7H6O3 + C4H6O3 -> C9H8O4 + C2H4O2` (salicylic acid + acetic anhydride -> aspirin + acetic acid). Aspirin permanently attaches an acetyl group to the COX enzyme. Screen line: "Children and teenagers must not be given aspirin unless a doctor says so: it is linked to Reye syndrome." **[opened]** https://en.wikipedia.org/wiki/Aspirin

### 2.4 Ethnobotany: "Watch first, credit always"

- **Builds on:** `desert_healer`, the foraging identification caution, the journal.
- **Real story (no preparation, no amounts):** in 1987 at Mahale, Tanzania, Michael Huffman worked with Mohamedi Seifu Kalunde, a game officer whose knowledge of local plants shaped what was noticed: an ill chimpanzee chewing the bitter pith of *Vernonia amygdalina*, which people there also knew as medicine **[search]**; the behaviour and the Huffman & Seifu 1989 report are confirmed in a 2023 Oxford thesis by E. Freymann **[opened]**. Parasite load fell in the documented case **[search]**. Scientists still debate how strong such evidence is **[opened]** (Wikipedia, Zoopharmacognosy).
- **Game:** an observation log for a fictional animal: who ate what, what happened next, what else could explain it. Then a consent card: "May I write this down? Whose name goes with it?"
- **Predict:** does the sick animal pick this plant more often than the healthy ones? **Test:** tally. **Name:** self-medication; correlation is not proof.
- **Real kitchen station (optional, with a grown-up, food only):** hibiscus (roselle) drink. Roselle calyces are steeped into drinks in several African countries and are a natural red dye **[opened]**. Compare the same spoon of dried hibiscus in cold and hot water for the same time (grown-up pours); filter; match colour against a three-step card; dilute 1 part to 1, to 3 and to 7 parts water. Then lemon juice and baking soda change the colour (a pigment indicator; do not drink the baking soda cup). Check allergies first. No health claim. Mint in oil versus water shows solvent choice by smell. Never gates progress.
- **Mechanic:** ecology observation hooks, journal, an assay-style colour card.
- **Terms:** mmea (plant), tazama (look), asante (thank you). **[native check]**

### 2.5 Chemistry: "Why the nail went orange"

- **Builds on:** Build 2 model cell #184 (ions and current), equation balancing #190. **Feeds:** boat hardware already chosen; spacecraft materials certification.
- **Predict:** order three iron samples by rust after the same virtual week: dry, fresh water, salt water.
- **Test:** one variable each run; then add a coating; then fasten two different metals together.
- **Name:** oxidation, electrolyte, galvanic corrosion. Balance `4 Fe + 3 O2 -> 2 Fe2O3` (simplified; real rust also holds water).
- **Safe real version (optional, grown-up):** plain nails in cups of water and salt water, observed, never tasted.
- **Heritage tie:** the *mtepe* was a sewn boat of this coast, its planks held by wooden pegs and coconut-fibre cord, built to flex **[opened]** (Wikipedia, Mtepe). **Do not** claim it was designed to avoid rust; I found no source for that. Ask it as a question: which parts of each boat can rust?
- **Terms:** chuma (iron), kutu (rust), chumvi. **[native check]**

### 2.6 Ecology: "The thinning creek"

- **Builds on:** Two Patches (#187), 2.2 salinity, `food_chain_tracker`.
- **Predict:** will replanting the bare mud work? **Test:** survey plots along a transect (salt, flooding, seedlings alive), replant with matched species, revisit. **Name:** zonation; restoration; community stewardship.
- **Real story:** Mikoko Pamoja at Gazi Bay is a community mangrove carbon project that protects and replants forest, with research links to KMFRI **[search]** (UNEP).
- **Mechanic:** ecology substrate, per-region table. Observation and regrowth only until card #182 is decided.
- **Terms:** pwani (coast), samaki (fish), mikoko. **[native check]**

## 3. Heritage hooks

| Hook | Verified | Proposal / caution | Source |
|---|---|---|---|
| Lamu Old Town | UNESCO World Heritage Site since 2001; described by UNESCO as the oldest and best-preserved Swahili settlement in East Africa; boat building is among local crafts; mangroves supplied building poles | Skyline as backdrop; no real house or person. Its historical economy included the slave trade: do not paint the past as only cheerful; no depiction in this slice | [opened] https://en.wikipedia.org/wiki/Lamu_Old_Town ; [search] https://whc.unesco.org/en/list/1055 |
| Kilwa Kisiwani | Major Swahili trading city; gold and ivory exports; buildings of coral stone; monsoon wind reversals shaped trade | A wind-season dial on the map. Never suggest harvesting coral | [opened] https://en.wikipedia.org/wiki/Kilwa_Kisiwani |
| Mtepe sewn boat | Pegs and coir, flexible hull; a 2003 replica is in Stone Town | End dates disagree between sources; do not state one | [opened] https://en.wikipedia.org/wiki/Mtepe ; [search] https://link.springer.com/article/10.1007/s10437-024-09577-6 |
| Haya ironworking (north-west Tanzania, inland, **not** the coast) | Long iron-smelting history; Schmidt and Avery proposed preheated-air furnaces; David Killick challenged this | Present as a live scientific argument, never "Africans made steel first". Do not merge Haya and Swahili identities. No sacred site shown | [opened] https://en.wikipedia.org/wiki/Haya_people ; [opened] wider review (abstract only, not Haya-specific): Miller & Van der Merwe 1994, https://www.cambridge.org/core/journals/journal-of-african-history/article/abs/early-metal-working-in-subsaharan-africa-a-review-of-recent-research/64A702CBB43803F07F9E9276D547B962 ; [search] Rehder's critique https://core.tdar.org/document/418546 |
| Tanzanite | GIA: single source, the Merelani Hills; first crystal reportedly found 1967 by Ali Juuyawatu | Pleochroism card: turn the model crystal. Accounts of the discovery differ; say "reportedly" | [opened] https://www.gia.edu/tanzanite |
| Mijikenda Kayas | Sacred forests; traditions on UNESCO's Urgent Safeguarding list (2009) | **Excluded** from the game: sacred | [opened] https://ich.unesco.org/en/RL/traditions-and-practices-associated-with-the-kayas-in-the-sacred-forests-of-the-mijikenda-00313 |

## 4. Language notes (all **[native check]**)

Existing `data/languages.js` rows to reuse: maji, mti, chuma, upepo, joto, jua, njia, asante, jenga, tengeneza. New terms proposed: mashua, chumvi, mikoko, dawa, kipimo, chuja, mmea, tazama, kutu, pwani, samaki.

Flags on existing rows (report, do not silently edit):
- `sw_hello` teaches *jambo*. *Hujambo?* ("how are you", plural *hamjambo*) is a standard greeting **[opened]** https://en.wiktionary.org/wiki/hujambo ; the usual reply *sijambo* needs confirmation. Ask which to teach.
- `sw_earth` sound-out "ar-dee": *dh* is normally the sound in English "this".
- `sw_meat` glosses *nyama* as "animal / meat"; "animal" is normally *mnyama*.

## 5. Art

Coastal creek at high and low tide (same framing); boat yard with a lashed-plank model and a modern hull; mangrove seedlings, two species, three health states; salinity probe; drift-chart overlay; three nail samples; colour card and jar set; lab flask set, cinchona branch, lab mouse (healthy, cartoon-free); chimpanzee log drawn respectfully, no costumes; tanzanite turntable. Manifest slots with procedural fallback; provenance for every file; art status `reference` until curated.

## 6. Audio

One original instrumental coastal loop (no quotation of real songs or religious recitation); water, hull creak, wind shift, probe beep, jar pour. No synthetic Swahili speech; recordings only with a named, consenting speaker.

## 7. Ready-to-queue tasks

Card numbers are dependencies on the board; `P*` refers to this list.

| # | Agent | Priority | Depends-on | Acceptance | Verify |
|---|---|---|---|---|---|
| S1 | bikebrowser-engine-gameplay | normal | none | `data/swahili.js`: phrases with `needsNativeReview`, facts with source URLs; pure data | `node --test tests/swahili-data.test.mjs` |
| S2 | bikebrowser-engine-gameplay | normal | none | Dose math (concentration, C1V1, per-mass, standardize, therapeutic index) as pure functions; every real number in data carries a source URL, exercise values are marked | `node --test tests/dose-math.test.mjs` |
| S3 | bikebrowser-engine-gameplay | normal | S1, #107, boat tier (#199 brief) | Coastal scene, map node locked until boat proven, courtesy board and trust | e2e by real input at 1440x900, 1024x768, 390x844; 0 errors |
| S4 | bikebrowser-engine-gameplay | normal | S3, boat tier | Drift-chart lesson; prediction saved; result reusable by the plane build | unit test on vectors; e2e |
| S5 | bikebrowser-engine-gameplay | normal | S3, #183 | Salinity and zonation quests (2.2, 2.6) | unit + e2e |
| S6 | bikebrowser-engine-gameplay | normal | S2, S3, #181, #189 | Stations A-E | unit + e2e; screenshots of the safety line |
| S7 | bikebrowser-engine-gameplay | low | S3, #190 | Corrosion lesson and equation | atom-conservation test; e2e |
| S8 | bikebrowser-engine-gameplay | low | S3, decision D-kitchen | Observation log, consent card, optional kitchen card that never gates | e2e; progress completes with the card skipped |
| S9 | bikebrowser-art-3d-studio | low | S1 | Section 5 assets | art gates; art-director review |
| S10 | bikebrowser-audio-voice | low | S1 | Section 6 loop and cues with provenance | loudness check as in #168 |
| S11 | bikebrowser-qa-playtester | normal | S4-S8 | Accuracy and kid-safety sweep; native-review list sent to lead | findings with file:line |

## 8. Open decisions

- **D-partners:** named regional partners, or role signs only? Recommendation: role signs for slice 1.
- **D-kitchen:** may the game suggest real food-safe activities? Recommendation: yes, optional, grown-up, never gating.
- **D-units:** cards #189 and others still say "unitless values only"; the later owner instruction (2026-12-25) allows real textbook numbers in the simulation. Lead to update those cards.
- **D-sacred:** how to treat sacred places. Recommendation: exclude.
- Human check still needed: the whole cultural frame by someone from the coast.
