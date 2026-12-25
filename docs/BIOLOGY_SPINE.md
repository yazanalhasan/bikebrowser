# Biology spine: neighborhood to space (card #281)

Mapping note, 2026-12-25. Docs only: no game code or game text changes here. Card and branch states were read from the board and local git on that date.

The spine is a minimum (ruling #276). Nothing below removes or replaces existing biology work.

## 1. Stage map

Each stage has two surfaces: a **lab bench** (Jamilla's lab, `LAB-*` cards) and a **region lesson** (`BIO-*` cards). Pack quests are the field quests in `docs/regions/*.md` on the pack branches.

| Stage, region | Theme | Lab bench | Region lesson | Pack quest (kept as well) | Engineering pair | Gene module |
|---|---|---|---|---|---|---|
| 0 Neighborhood | needs of life, balance | #617, built | #463 | none; Act 1 `desert_healer`, `medicine_balance` stay | bike tire pressure (lab card) | chassis choice, no module |
| 1 Andes | energy in extreme conditions | #619, built | #464 | Andes Q3 "warm the seed bed" | altitude vs battery, #259 | `slow_burner`, `repair_crew` |
| 2 Anatolia | protecting proteins from heat | #620, built | #468, blocked | T3 "where wheat was first tamed" | engine heat, #466 | `fold_keeper` |
| 3 Zagros | osmotic balance | #621, built | #476, blocked | 3.3 "who can live on the spoil heap?" | coolant curve, #474 | `salt_shield` |
| 4 Arabia | transport across membranes | #622, built | #484, blocked | 3.3 "a tree that drinks the sea" | sail and buoyancy, #482 | `gate_pumps` |
| 5 Swahili coast | symbiosis, networks | #623, built | #492, blocked | 2.2 "who can drink salty water?" | reef boat, #490 | `reef_partner` |
| 6 Yunnan | photosynthesis, low pressure | #624, built | #500, blocked | 2.2 "life in the second storey" | thin air and lift, #498 | `thin_air_leaf`, `sun_pigment` |
| 7 Space | design life | #625, blocked (opens the capstone bench) | #378 and capstone cards #369-#380 | `capstone-and-act3.md` | ship plus life support, #377, #603 | all, plus antioxidant (#652) |

"Built" means a commit exists on an unmerged branch (`feat/bio-lab`, `feat/bio-lab-modules`, `feat/bio-lab-4-6`) and the card is waiting for QA.

The stage 2-6 region lessons (#468, #476, #484, #492, #500) are held until #268 passes.

Lesson data and sources for stages 0-6: #515. Lab fact check and card text: #618.

### Existing work outside the spine (unchanged)

| Work | Card | Relation |
|---|---|---|
| PR #47's four Stage 2 quests (`extract_dna`, `understand_expression`, `engineer_bacteria`, `bio_battery_integration`) | #183, #193 | Act 2 workbench quests; e-bike milestones need two of them. Not tied to one spine region. |
| Dose-response assay | #189 | Pharmacology pillar. |
| Husbandry arm | #292, #297-#335 | Jamilla's animal arm; feeds stage 7 through #335 and #376. |
| Biology substrate (one workbench, three modes) | `biology-substrate.md` | Stage 7 is the Stage 3 (simulation) mode. |

## 2. Lead calls made here (routine under #368)

1. **One rig per stage.** `BIO-0`/`BIO-1` as written describe the same sliders as `LAB-0`/`LAB-1`. The region lesson reuses the lab rig model (`systems/lab/labBench.js`) and adds the field side: entry from the region, shared measurement, progress record, module unlock. It does not build a second rig.
2. **Keep both on every pack-quest clash.** Each pack quest asks a different question from its spine stage (for example wheat heredity vs heat and proteins), so no decision card is needed.
3. **Add what the spine has and the built benches lack:** an air slider and the plant backpack (stage 0, #463), a heat-shock helper the child can add (stage 2, #468), compatible solutes the child can add (stage 3, #476).
4. **Lab unlock ids have no writer.** `labModules.js` unlocks benches on `andes_biology` ... `yunnan_biology`, which are not quests. The region lesson writes that id (#650).
5. **Stage 7 fits the capstone ruling.** It is the capstone of #283 (which answers #240), run as a conceptual selection simulation. #284 (later than #281) allows real methods at learner depth. The eight capstone modules win over the lab spec's five.
6. **Pharmacology** stays in its own pillar with real, sourced numbers. Only home foraging, extraction and dosing protocols for toxic or psychoactive plants are kept out.

## 3. Data structure and merge points

| Need | Card |
|---|---|
| `biologyProgress` record (theme, sliders, metric, concept, region, gene-module ids) | #650 |
| Gene-module ids (one vocabulary) | #371 |
| Merge point: Andes altitude data to microbe energy | #464 with #259 |
| Merge points: Anatolia, Zagros, Arabia, Swahili, Yunnan | #651 |
| Merge point: Space, ship plus life support | #377, #603 |
| Merge point: stage 0 | none carded; #651 covers other regions, and bike tire pressure is the lab card's comparison |

Some pairs are analogies only: oil vs heat-shock proteins, coolant vs salt, and sail vs membrane do not share a mechanism (LAB-F S2-7, S3-6, S4-6). No screen text may claim one; #651 records this.

Order: stage 0 first (bench built, lesson #463), Andes as the shared-data template (#464), space last.

## 4. VERIFY claims

A claim is **unsourced until someone opens a source**. DeepSeek's "verified" labels do not count. Unsourced claims and unsourced numbers stay out of game text.

`LAB-F` = `docs/bio-lab/FACTS.md` (commit 1b5ac6ef). `SHIP-F` = `docs/spaceship/FACTS.md` (commit 9db005d4). Both are unmerged; their rows were **not reopened** for this note.

| Claim | Status | Source opened | For game text |
|---|---|---|---|
| Red lettuce at 66 and 33 kPa: anthocyanin +41.3% and +190.8% | Sourced, one study. Reopened for this note (abstract page) | [Yi and Park 2026](https://www.techscience.com/phyton/v95n1/65798) | No figures. He et al. 2013 ties the extra pigment to low oxygen, not low pressure (LAB-F S6-4). Say "thin air". |
| Tardigrade tolerance | Sourced, summary level: survives drying and space exposure; special proteins help | LAB-F S7-1, S7-2; SHIP-F B16 | Number-free. Trehalose as the explanation is corrected (SHIP-F B17). Antioxidant defense **unsourced**. |
| ISS bacteria adaptations | Sourced only as "13 strains of one species changed" | SHIP-F B18 | Not for kid text (drug-resistant germs). Mechanisms (channels, DNA repair, mobile genes) **unsourced**. |
| Yeast under Mars-like perchlorate | Sourced: survived perchlorate and shock waves in a lab test | SHIP-F B19 | Say "in a lab test", not "on Mars". |
| Coral and zooxanthellae | Sourced: shared food, bleaching, starvation risk | LAB-F S5-1 to S5-4; SHIP-F B10, B11 | "Up to 90 percent" is of the food the algae make. A "2 degree" bleaching threshold is **unsourced**. |
| *Syntrichia caninervis* as a pioneer species | Sourced as the authors' proposal. Opened for this note: press release, not the paper | [EurekAlert 1049741](https://www.eurekalert.org/news-releases/1049741) (paper: Li et al., *The Innovation*, 2024) | "Scientists are testing this moss." Lab tests only; never grown on Mars or in space. |
| Water activity limits life | Sourced: the study suggests a common lower limit across the three domains. Opened for this note | [Stevenson et al. 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4438321/) | "Life needs enough free water." No numbers. The Mars extension is **unsourced**. |
| Warburgia overharvesting (stage 5 network lesson) | **Unsourced** (LAB-F S5-7) | none | Out until opened. |

## 5. Open decisions

| Card | Question | Effect on the spine |
|---|---|---|
| #181 (Dr. Yazan) | One workbench, or a separate Chemistry Lab? | Affects #189 and #190. The spine cards do not wait on it. |

#240 still shows as waiting on the board, but its own note records that #283 answered it.
