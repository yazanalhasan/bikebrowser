# Build order: world expansion (WX), husbandry (HUS) and space capstone (CAP) cards

Card #266 (WX-E14). Branch `docs/world-build-order`. Docs only. Snapshot of the board on 2026-12-25; the board is the source of truth, this file is the reading guide. Rulings: #276 (suggestions are minimums, nothing built or planned is cut), #283 (space capstone in scope), #111, #226.

## 1. Reading this document

- **Card ids are real board ids.** `WX-E*`, `WX-QA*`, `WX-A*`, `WX-U*` = #245-#272 (spec mapping: #273). `HUS-*` = #297-#357 (umbrella #292, mapping #358). `CAP-*` = #369-#387 (umbrella #283, design pack `docs/SPACE_CAPSTONE.md`).
- A card is dispatchable only when every id in its `Depends-on` is `done` or `approved` (BOARD_PROTOCOL). Decision cards (lane `decision`, owner Dr. Yazan) are **gates**: they are listed, never decided by an agent.
- **Wave** = 1 + the highest wave among in-scope dependencies. Cards in one wave can run in parallel (one writer per worktree/branch, RULEBOOK s7).
- **Data-only until Andes is proven.** Regions other than the Andes template ship as **data only** (cards #247-#251, #264) and stay `blocked` until #244 is answered and the Andes playtest #268 passes. No new scenes, no new NPCs, no per-region code branch (arc.md 8.2). Existing work (region packs PR #64-#68, quest cards #183-#199, the Altiplano slice, the vehicle ladder) is kept (#276).

## 2. Recommended order (card #266)

`E1 > E2 > E9a/E9b > E12 > E13a > E8a-g > QA1 > E3-E7/E13b > E10`

= #245 > #246 > #252/#253 > #255 > #256 > #257-#263 > #268 > #247-#251 and #264 > #254.
The five region data cards (#247-#251) and #264 stay blocked until #244. The selector #254 comes last because it needs all regions visible. QA2 #269 follows #253, #254, #256. Docs cards #265, #266, #267 have no dependencies and can go first.

Husbandry (parallel arm): data #297 > sim #298 > bench #299 > host #300 (needs #183) > lab benches #305-#309 and flagship template #303 (needs #246, #257, #259, #302) > culture cards and other flagships. Region-complete wiring #304 waits for the owner's answer on #296.
Capstone: facts #369 and data #370/#371 first (they need only #297) > sim #372 > score #373 > bench #378 > protection #379 > flow #380 (also waits on #240). Art and audio start as soon as their data card lands.

## 3. Owner decisions that gate cards (not decided here)

| Decision | Gates | Status at snapshot |
|---|---|---|
| #226 DEC regions: named regional partner characters, or role signs only? | #246, #247, #250, #258 | waiting (dr-yazan) |
| #227 DEC regions: sacred places (Kaya forests, Dai holy hills) and jade in Yunnan | #251 | waiting (dr-yazan) |
| #235 DEC world spec: which region ids does the code use? | #245, #247, #248, #249, #250, #251 | waiting (dr-yazan) |
| #236 DEC world spec: extend AltiplanoScene or add AndesScene.js? | #246, #257, #258, #270 | waiting (dr-yazan) |
| #237 DEC world spec: real living people as NPCs (Beiranvand, Bai Yongkang)? | #248, #251 | waiting (dr-yazan) |
| #238 DEC world spec: Bwana Heri (resisted colonists) vs the no-war-content rule | #250 | waiting (dr-yazan) |
| #239 DEC world spec: language data errors to correct before they ship | #246, #247, #248, #249, #250, #251, #256, #260 | waiting (dr-yazan) |
| #240 DEC world spec: 'yunnan unlocks space_program' vs the arc | #245, #251, #255, #380 | waiting (dr-yazan) |
| #241 DEC world spec: two boat vehicles (dhow, reef boat) vs one arc boat tier | #249, #250, #255 | waiting (dr-yazan) |
| #242 DEC world spec: what unlocks a region (spec) vs milestones and the global map (repo) | #252, #254, #257, #263 | waiting (dr-yazan) |
| #243 DEC world spec: how the 4 Andes upgrades relate to the Build 2 bench | #262, #271 | waiting (dr-yazan) |
| #244 DEC world spec: what counts as 'the Andes template is proven'? | #247, #248, #249, #250, #251, #264 | waiting (dr-yazan) |
| #296 DEC husbandry: does a region complete with the engineering arm only, or need Jamilla's arm | #304, #356 | waiting (dr-yazan) |

## 4. Existing cards the graph leans on (outside WX/HUS/CAP)

| Card | Kind | Cards that wait on it |
|---|---|---|
| #66 Act 2 Wave 1 (E2): Multi-tier Vehicle Engineering Planner & materials certificat (in_progress) | existing card or open decision | #377 |
| #115 Act 2 Build 2: playable E-bike bench (integration of PR #53 gameplay + PR #52 ar (in_progress) | existing card or open decision | #259 |
| #152 QA-M2 e-bike: give the child's built pack a passable Proving Run or say why not (waiting) | existing card or open decision | #259, #262 |
| #171 DEC PR #43: keep only the arc.md regions on the global map? (waiting) | existing card or open decision | #254, #263 |
| #183 BB-Q1 biology: integrate the PR #47 workbench so the 4 Stage 2 quests finish (open) | existing card or open decision | #300, #374 |
| #195 BB-AU ecology: original altiplano and two-patches ambience (waiting) | existing card or open decision | #272, #347, #384 |
| #199 BB-DOC briefs for Builds 3-7 and their regions (no code) (open) | existing card or open decision | #247 |
| #215 BB-CUR region design pack 2: Anatolian Plateau (turkish) (waiting) | existing card or open decision | #247 |
| #216 BB-DOC region design pack: Zagros / Iranian Plateau (id persian, after the car) (waiting) | existing card or open decision | #248 |
| #217 BB-DOC region design pack: Arabian Region (id arabian, after the boat) (waiting) | existing card or open decision | #249 |
| #218 DEC Arabian region: which Arabic (Modern Standard, Levantine, Classical, Gulf/Om (waiting) | existing card or open decision | #249 |
| #219 DEC Zagros: which Kurdish (Kurmanji in data, or Sorani / Hawrami)? (waiting) | existing card or open decision | #248 |
| #222 DEC naming: how should the Gulf be written in game text? (waiting) | existing card or open decision | #249 |
| #281 BB-BIO: fold DeepSeek's biology spine (neighborhood to space) into the biology p (open) | existing card or open decision | #335 |

## 5. Execution order by wave

### Wave 1

| Card | Agent | Status | Waits for (Depends-on) |
|---|---|---|---|
| #245 WX-E1 regions: add REGION_ORDER, getRegion, getNextRegion and region schema | bikebrowser-engine-gameplay | open | #235, #240 |
| #265 WX-E11 docs: write docs/CONTENT_GUIDELINES.md (landmarks and real figures) | bikebrowser-lead | in_progress | none |
| #266 WX-E14 docs: write docs/BUILD_ORDER.md (dependency graph of the WX cards) | bikebrowser-lead | in_progress | none |
| #267 WX-E15 docs: write docs/TESTING.md (per-card checks and the Andes playtest script) | bikebrowser-qa-playtester | open | none |
| #297 HUS-D1 data: add husbandryProgress.js (species, lesson, slider, concept, meeting poin... | bikebrowser-qa-playtester | waiting | none |
| #302 HUS-V Andean llama domestication and vertical trade: verify claims before any game text | bikebrowser-lead | open | none |
| #307 HUS-V lab strain origins: verify claims before any game text | bikebrowser-lead | in_progress | none |
| #310 HUS-V dog claims (wool dogs, Tibetan genes, Swahili red dogs): verify claims before a... | bikebrowser-lead | in_progress | none |
| #312 HUS-V silver fox stock origin: verify claims before any game text | bikebrowser-lead | in_progress | none |
| #314 HUS-V horse dating and the Arabian-origin claim: verify claims before any game text | bikebrowser-lead | in_progress | none |
| #316 HUS-V cattle and zebu dating: verify claims before any game text | bikebrowser-lead | waiting | none |
| #318 HUS-V cat domestication evidence: verify claims before any game text | bikebrowser-lead | waiting | none |
| #321 HUS-V sheep and goat early herding (beyond #292's list): verify claims before any gam... | bikebrowser-lead | waiting | none |
| #322 HUS-V Kulluoba herd data: verify claims before any game text | bikebrowser-lead | in_progress | none |
| #325 HUS-V camel endurance and 'a thousand names': verify claims before any game text | bikebrowser-lead | open | none |
| #332 HUS-V Dai elephant records and Yunnan animals: verify claims before any game text | bikebrowser-lead | open | none |
| #369 CAP-F facts: verify the space-capstone science claims before any game text | bikebrowser-lead | open | none |
| #370 CAP-D1 data: add targetWorlds.js (4 target worlds with conditions and real anchors) | bikebrowser-engine-gameplay | open | none |
| #387 CAP-0 space capstone: design pack docs/SPACE_CAPSTONE.md (worlds, selection loop, sco... | bikebrowser-lead | in_progress | none |

### Wave 2

| Card | Agent | Status | Waits for (Depends-on) |
|---|---|---|---|
| #246 WX-E2 andes: add Mexico & Andes spine data (vehicle, phrases, landmarks, guides) | bikebrowser-engine-gameplay | open | #245, #239, #236, #226 |
| #252 WX-E9a progression: add regionSystem.js (unlock, complete, visited landmarks) | bikebrowser-engine-gameplay | open | #245, #242 |
| #298 HUS-D2 sim: add selectionSim.js, pure trade-off breeding model (slider to trait shift... | bikebrowser-qa-playtester | waiting | #297 |
| #336 HUS-A lab organisms: sprites for fruit fly, zebrafish, lab mouse, lab rat | bikebrowser-art-3d-studio | in_progress | #297 |
| #337 HUS-A canids: sprites for dog culture variants (sled, wool, mastiff style), silver fo... | bikebrowser-art-3d-studio | in_progress | #297 |
| #338 HUS-A horses: sprites for horse builds (light, draft) and the Arabian horse | bikebrowser-art-3d-studio | open | #297 |
| #339 HUS-A bovids: sprites for cattle, zebu and water buffalo | bikebrowser-art-3d-studio | open | #297 |
| #340 HUS-A sheep-goats: sprites for sheep and goats | bikebrowser-art-3d-studio | open | #297 |
| #341 HUS-A camelids and camels: sprites for llama, alpaca, dromedary camel | bikebrowser-art-3d-studio | open | #297 |
| #342 HUS-A small animals: sprites for cat and guinea pig | bikebrowser-art-3d-studio | open | #297 |
| #343 HUS-A elephant: sprites for Asian elephant (heritage and conservation) | bikebrowser-art-3d-studio | open | #297 |
| #345 HUS-U lab: bench cues (predict, slide tick, generation advance, concept named) | bikebrowser-audio-voice | open | #297 |
| #346 HUS-U culture: soft animal cues (dog, cat, horse, cattle, fox) | bikebrowser-audio-voice | open | #297 |
| #347 HUS-U andes: llama/alpaca hum and herd ambience layer | bikebrowser-audio-voice | open | #297, #195 |
| #348 HUS-U anatolia: pasture ambience with sheep and goat bells | bikebrowser-audio-voice | open | #297 |
| #349 HUS-U zagros: camp and camel ambience | bikebrowser-audio-voice | open | #297 |
| #350 HUS-U arabia: coast and camel/horse ambience | bikebrowser-audio-voice | open | #297 |
| #351 HUS-U swahili: coast herd and working-dog ambience | bikebrowser-audio-voice | open | #297 |
| #352 HUS-U yunnan: elephant rumble, buffalo and forest ambience | bikebrowser-audio-voice | open | #297 |
| #371 CAP-D2 data: add geneModules.js (8 modules, one lesson per region, shared vocabulary) | bikebrowser-engine-gameplay | open | #297 |
| #381 CAP-A1 art: four target-world cards and backdrops (Ember Basin, Saltglass, Tidewarm, ... | bikebrowser-art-3d-studio | open | #370 |
| #384 CAP-U2 audio: four world ambiences (Ember Basin wind, Saltglass hum, Tidewarm, Glass ... | bikebrowser-audio-voice | open | #370, #195 |

### Wave 3

| Card | Agent | Status | Waits for (Depends-on) |
|---|---|---|---|
| #247 WX-E3 turkish: add Anatolian Plateau spine data (motorcycle, Turkish phrases, landmarks) | bikebrowser-engine-gameplay | blocked | #246, #244, #239, #235, #226, #199, #215 |
| #248 WX-E4 persian: add Zagros/Iranian Plateau spine data (car, Kurdish/Persian phrases) | bikebrowser-engine-gameplay | blocked | #246, #244, #239, #237, #235, #219, #216 |
| #249 WX-E5 arabian: add Arabian Region spine data (coastal_dhow, Arabic phrases) | bikebrowser-engine-gameplay | blocked | #246, #244, #239, #241, #235, #218, #222, #217 |
| #250 WX-E6 swahili: add East Africa/Swahili Coast spine data (reef_boat, Swahili phrases) | bikebrowser-engine-gameplay | blocked | #246, #244, #239, #241, #238, #235, #226 |
| #251 WX-E7 chinese: add Yunnan/Xishuangbanna spine data (plane, Mandarin phrases) | bikebrowser-engine-gameplay | blocked | #246, #244, #239, #237, #240, #235, #227 |
| #253 WX-E9b save: bump save schema (v8 to v9) for region state with migration | bikebrowser-engine-gameplay | open | #252 |
| #254 WX-E10 ui: RegionSelector overlay (all regions, locked-but-visible) | bikebrowser-engine-gameplay | open | #245, #252, #246, #242, #171 |
| #255 WX-E12 vehicle: add vehicleSystem.js (spine, upgrades per vehicle, stats) | bikebrowser-engine-gameplay | open | #245, #246, #241, #240 |
| #256 WX-E13a language: add languageSystem.js (getPhrase, getGreeting) over region data | bikebrowser-engine-gameplay | open | #245, #246, #239 |
| #257 WX-E8a andes: add Machu Picchu, Qhapaq Nan and Titicaca zones to the Altiplano scene | bikebrowser-engine-gameplay | open | #246, #236, #242, #252 |
| #259 WX-E8c andes: kid-level altitude/battery question on top of the existing cold-pack ride | bikebrowser-engine-gameplay | open | #246, #152, #115 |
| #299 HUS-D3 ui: add TradeoffBench.jsx, the shared slider-predict-test-name bench for any s... | bikebrowser-engine-gameplay | open | #297, #298 |
| #335 HUS-S1 space: tie selection to the stage-7 directed-evolution capstone (designLife ad... | bikebrowser-engine-gameplay | open | #281, #297, #298 |
| #372 CAP-S1 sim: add designLifeSim.js (directed-evolution selection loop with trade-offs) | bikebrowser-engine-gameplay | open | #370, #371, #298 |
| #374 CAP-S3 data: region lessons unlock gene modules (unlock rules as data) | bikebrowser-engine-gameplay | open | #371, #252, #183 |

### Wave 4

| Card | Agent | Status | Waits for (Depends-on) |
|---|---|---|---|
| #258 WX-E8b andes: three guide voices with region phrases (greeting, thanks, help) | bikebrowser-engine-gameplay | open | #246, #256, #226, #236 |
| #260 WX-E8d andes: Quechua counting match mini-game (1-10) | bikebrowser-engine-gameplay | open | #256, #246, #239 |
| #261 WX-E8e andes: bike repair with local materials (rope/wool rack repair) | bikebrowser-engine-gameplay | open | #246, #257 |
| #262 WX-E8f andes: e-bike upgrade bench showing the 4 region upgrades | bikebrowser-engine-gameplay | open | #255, #246, #243, #152 |
| #269 [PLAYTEST] WX-QA2 save/refresh, mobile and neighborhood regression for the world spine | bikebrowser-qa-playtester | open | #253, #254, #256, #267 |
| #270 WX-A1 art: Andes landmark zone backdrops (Machu Picchu terraces, Qhapaq Nan, Titicaca) | bikebrowser-art-3d-studio | open | #236, #257 |
| #300 HUS-D4 ui: add Jamilla's husbandry bench entry to the biology workbench (host + quest... | bikebrowser-engine-gameplay | open | #299, #183 |
| #301 HUS-D5 save: persist husbandry progress in the save schema (coordinate with #253 v9) | bikebrowser-engine-gameplay | open | #297, #253 |
| #344 HUS-A bench UI: Jamilla-side breeding bench art (trait bars, population dots, generat... | bikebrowser-art-3d-studio | open | #299 |
| #373 CAP-S2 sim: add capstoneScore.js (five-part score and the planetary-protection checks) | bikebrowser-engine-gameplay | open | #372 |
| #376 CAP-E2 adapter: map husbandry concepts onto gene-module knobs (finishes #335) | bikebrowser-engine-gameplay | open | #335, #371 |
| #383 CAP-U1 audio: bench cues (generation tick, selection sieve, collapse, seal) | bikebrowser-audio-voice | open | #372, #345 |

### Wave 5

| Card | Agent | Status | Waits for (Depends-on) |
|---|---|---|---|
| #263 WX-E8g andes: region-complete trigger and locked-but-visible next region | bikebrowser-engine-gameplay | open | #259, #260, #261, #252, #253, #242, #171 |
| #264 WX-E13b language: define one mini-game per non-Andes region (data only) | bikebrowser-engine-gameplay | blocked | #260, #256, #244, #247, #248, #249, #250, #251 |
| #271 WX-A2 art: icons for the 4 Andes e-bike upgrades and the bench | bikebrowser-art-3d-studio | open | #243, #262 |
| #303 HUS-F andes: llama and alpaca flagship quest | bikebrowser-engine-gameplay | open | #297, #298, #299, #300, #301, #246, #257, #259, #302 |
| #305 HUS-L1 lab: fruit fly bench (temperature vs generation time) | bikebrowser-engine-gameplay | open | #297, #298, #299, #300 |
| #306 HUS-L2 lab: zebrafish bench (water temperature vs development window) | bikebrowser-engine-gameplay | open | #297, #298, #299, #300 |
| #308 HUS-L3 lab: lab mouse bench (inbreeding generations vs genetic uniformity) | bikebrowser-engine-gameplay | open | #297, #298, #299, #300, #307 |
| #309 HUS-L4 lab: lab rat bench (number of wild founders vs diversity) | bikebrowser-engine-gameplay | open | #297, #298, #299, #300, #307 |
| #375 CAP-V save: persist capstone state (unlocked modules, best runs, protection log) | bikebrowser-engine-gameplay | open | #372, #253, #301 |
| #377 CAP-E1 engineering: greenhouse loadout budget from the spacecraft planner (ship plus ... | bikebrowser-engine-gameplay | open | #373, #66, #335 |
| #378 CAP-B1 ui: DesignLifeBench.jsx (read the world, pick modules, run generations) | bikebrowser-engine-gameplay | open | #372, #373, #299, #300 |
| #382 CAP-A2 art: gene-module icons (8), containment seal and generation-strip pieces | bikebrowser-art-3d-studio | open | #371, #344 |

### Wave 6

| Card | Agent | Status | Waits for (Depends-on) |
|---|---|---|---|
| #268 [PLAYTEST] WX-QA1 Andes template full playthrough, three viewports | bikebrowser-qa-playtester | open | #257, #258, #259, #260, #261, #262, #263, #253, #255, #256, #267 |
| #272 WX-U1 audio: cues for upgrade install, counting match and region complete | bikebrowser-audio-voice | open | #260, #262, #263, #195 |
| #304 HUS-D7 region: wire 'region complete needs both arms' (blocked on the owner decision) | bikebrowser-engine-gameplay | open | #296, #301, #252, #263, #303 |
| #311 HUS-C1 culture: dog card (selection pressure vs trait shift across cultures) | bikebrowser-engine-gameplay | open | #297, #298, #299, #300, #303, #310 |
| #313 HUS-C2 culture: silver fox card (selection intensity vs tameness, control group) | bikebrowser-engine-gameplay | open | #297, #298, #299, #300, #303, #312 |
| #315 HUS-C3 culture: horse card (domestication as a continuum; body form vs task) | bikebrowser-engine-gameplay | open | #297, #298, #299, #300, #303, #314 |
| #317 HUS-C4 culture: cattle card (traction vs milking trade-off) | bikebrowser-engine-gameplay | open | #297, #298, #299, #300, #303, #316 |
| #319 HUS-C5 culture: cat card (commensalism: mouse density vs cat staying time) | bikebrowser-engine-gameplay | open | #297, #298, #299, #300, #303, #318 |
| #320 HUS-F andes: guinea pig flagship quest | bikebrowser-engine-gameplay | open | #303, #302 |
| #323 HUS-F turkish: sheep and goats flagship quest | bikebrowser-engine-gameplay | open | #303, #247, #321, #322 |
| #326 HUS-F persian: camel flagship quest | bikebrowser-engine-gameplay | open | #303, #248, #325 |
| #328 HUS-F arabian: camel flagship quest | bikebrowser-engine-gameplay | open | #303, #249, #325 |
| #330 HUS-F swahili: cattle, sheep and goats flagship quest | bikebrowser-engine-gameplay | open | #303, #250 |
| #333 HUS-F chinese: Asian elephant (heritage and conservation) flagship quest | bikebrowser-engine-gameplay | open | #303, #251, #332 |
| #353 [PLAYTEST] HUS Layer 1: four lab benches end to end | bikebrowser-qa-playtester | open | #305, #306, #308, #309, #336, #344, #345 |
| #379 CAP-B2 ui: planetary-protection check panel (clean-room step before launch) | bikebrowser-engine-gameplay | open | #373, #378 |

### Wave 7

| Card | Agent | Status | Waits for (Depends-on) |
|---|---|---|---|
| #324 HUS-F turkish: cattle flagship quest | bikebrowser-engine-gameplay | open | #303, #247, #317, #322 |
| #327 HUS-F persian: sheep flagship quest | bikebrowser-engine-gameplay | open | #326, #321 |
| #329 HUS-F arabian: Arabian horse flagship quest | bikebrowser-engine-gameplay | open | #328, #315, #314 |
| #331 HUS-F swahili: working dogs flagship quest | bikebrowser-engine-gameplay | open | #330, #310 |
| #334 HUS-F chinese: water buffalo (control point) flagship quest | bikebrowser-engine-gameplay | open | #333, #332 |
| #354 [PLAYTEST] HUS Layer 2: five culture cards end to end | bikebrowser-qa-playtester | open | #311, #313, #315, #317, #319, #337, #338, #339, #342, #346 |
| #356 [PLAYTEST] HUS both-arms region-complete flow | bikebrowser-qa-playtester | open | #304, #296, #303, #268 |
| #380 CAP-G flow: capstone reached from the finished spacecraft (select world, prepare, fly... | bikebrowser-engine-gameplay | open | #378, #379, #375, #377, #240 |
| #386 [PLAYTEST] CAP-Q2 science accuracy and kid-appropriateness sweep for the capstone | bikebrowser-qa-playtester | open | #369, #378, #379 |

### Wave 8

| Card | Agent | Status | Waits for (Depends-on) |
|---|---|---|---|
| #355 [PLAYTEST] HUS Layer 3: regional flagship quests, one pass per region | bikebrowser-qa-playtester | open | #303, #320, #323, #324, #326, #327, #328, #329, #330, #331, #333, #334, #341, #340, #343, #347 |
| #357 [PLAYTEST] HUS kid-appropriateness and accuracy sweep (humane framing, herd bars, ele... | bikebrowser-qa-playtester | open | #305, #306, #308, #309, #311, #313, #315, #317, #319, #303, #323, #326, #328, #330, #333, #334 |
| #385 [PLAYTEST] CAP-Q1 capstone loop end to end, all four worlds, three viewports | bikebrowser-qa-playtester | open | #380, #381, #382, #383, #384 |

## 6. Dependency graph

In-scope cards only (decision gates and existing cards omitted; see sections 3 and 4). Arrow = "must be done before".

```mermaid
graph LR
  n245["#245 WX-E1 regions: add REGION_ORDER, getRegion, ge"]
  n246["#246 WX-E2 andes: add Mexico & Andes spine data (ve"]
  n247["#247 WX-E3 turkish: add Anatolian Plateau spine dat"]
  n248["#248 WX-E4 persian: add Zagros/Iranian Plateau spin"]
  n249["#249 WX-E5 arabian: add Arabian Region spine data ("]
  n250["#250 WX-E6 swahili: add East Africa/Swahili Coast s"]
  n251["#251 WX-E7 chinese: add Yunnan/Xishuangbanna spine "]
  n252["#252 WX-E9a progression: add regionSystem.js (unloc"]
  n253["#253 WX-E9b save: bump save schema (v8 to v9) for r"]
  n254["#254 WX-E10 ui: RegionSelector overlay (all regions"]
  n255["#255 WX-E12 vehicle: add vehicleSystem.js (spine, u"]
  n256["#256 WX-E13a language: add languageSystem.js (getPh"]
  n257["#257 WX-E8a andes: add Machu Picchu, Qhapaq Nan and"]
  n258["#258 WX-E8b andes: three guide voices with region p"]
  n259["#259 WX-E8c andes: kid-level altitude/battery quest"]
  n260["#260 WX-E8d andes: Quechua counting match mini-game"]
  n261["#261 WX-E8e andes: bike repair with local materials"]
  n262["#262 WX-E8f andes: e-bike upgrade bench showing the"]
  n263["#263 WX-E8g andes: region-complete trigger and lock"]
  n264["#264 WX-E13b language: define one mini-game per non"]
  n265["#265 WX-E11 docs: write docs/CONTENT_GUIDELINES.md "]
  n266["#266 WX-E14 docs: write docs/BUILD_ORDER.md (depend"]
  n267["#267 WX-E15 docs: write docs/TESTING.md (per-card c"]
  n268["#268 PLAYTEST WX-QA1 Andes template full playthroug"]
  n269["#269 PLAYTEST WX-QA2 save/refresh, mobile and neigh"]
  n270["#270 WX-A1 art: Andes landmark zone backdrops (Mach"]
  n271["#271 WX-A2 art: icons for the 4 Andes e-bike upgrad"]
  n272["#272 WX-U1 audio: cues for upgrade install, countin"]
  n297["#297 HUS-D1 data: add husbandryProgress.js (species"]
  n298["#298 HUS-D2 sim: add selectionSim.js, pure trade-of"]
  n299["#299 HUS-D3 ui: add TradeoffBench.jsx, the shared s"]
  n300["#300 HUS-D4 ui: add Jamilla's husbandry bench entry"]
  n301["#301 HUS-D5 save: persist husbandry progress in the"]
  n302["#302 HUS-V Andean llama domestication and vertical "]
  n303["#303 HUS-F andes: llama and alpaca flagship quest"]
  n304["#304 HUS-D7 region: wire 'region complete needs bot"]
  n305["#305 HUS-L1 lab: fruit fly bench (temperature vs ge"]
  n306["#306 HUS-L2 lab: zebrafish bench (water temperature"]
  n307["#307 HUS-V lab strain origins: verify claims before"]
  n308["#308 HUS-L3 lab: lab mouse bench (inbreeding genera"]
  n309["#309 HUS-L4 lab: lab rat bench (number of wild foun"]
  n310["#310 HUS-V dog claims (wool dogs, Tibetan genes, Sw"]
  n311["#311 HUS-C1 culture: dog card (selection pressure v"]
  n312["#312 HUS-V silver fox stock origin: verify claims b"]
  n313["#313 HUS-C2 culture: silver fox card (selection int"]
  n314["#314 HUS-V horse dating and the Arabian-origin clai"]
  n315["#315 HUS-C3 culture: horse card (domestication as a"]
  n316["#316 HUS-V cattle and zebu dating: verify claims be"]
  n317["#317 HUS-C4 culture: cattle card (traction vs milki"]
  n318["#318 HUS-V cat domestication evidence: verify claim"]
  n319["#319 HUS-C5 culture: cat card (commensalism: mouse "]
  n320["#320 HUS-F andes: guinea pig flagship quest"]
  n321["#321 HUS-V sheep and goat early herding (beyond #29"]
  n322["#322 HUS-V Kulluoba herd data: verify claims before"]
  n323["#323 HUS-F turkish: sheep and goats flagship quest"]
  n324["#324 HUS-F turkish: cattle flagship quest"]
  n325["#325 HUS-V camel endurance and 'a thousand names': "]
  n326["#326 HUS-F persian: camel flagship quest"]
  n327["#327 HUS-F persian: sheep flagship quest"]
  n328["#328 HUS-F arabian: camel flagship quest"]
  n329["#329 HUS-F arabian: Arabian horse flagship quest"]
  n330["#330 HUS-F swahili: cattle, sheep and goats flagshi"]
  n331["#331 HUS-F swahili: working dogs flagship quest"]
  n332["#332 HUS-V Dai elephant records and Yunnan animals:"]
  n333["#333 HUS-F chinese: Asian elephant (heritage and co"]
  n334["#334 HUS-F chinese: water buffalo (control point) f"]
  n335["#335 HUS-S1 space: tie selection to the stage-7 dir"]
  n336["#336 HUS-A lab organisms: sprites for fruit fly, ze"]
  n337["#337 HUS-A canids: sprites for dog culture variants"]
  n338["#338 HUS-A horses: sprites for horse builds (light,"]
  n339["#339 HUS-A bovids: sprites for cattle, zebu and wat"]
  n340["#340 HUS-A sheep-goats: sprites for sheep and goats"]
  n341["#341 HUS-A camelids and camels: sprites for llama, "]
  n342["#342 HUS-A small animals: sprites for cat and guine"]
  n343["#343 HUS-A elephant: sprites for Asian elephant (he"]
  n344["#344 HUS-A bench UI: Jamilla-side breeding bench ar"]
  n345["#345 HUS-U lab: bench cues (predict, slide tick, ge"]
  n346["#346 HUS-U culture: soft animal cues (dog, cat, hor"]
  n347["#347 HUS-U andes: llama/alpaca hum and herd ambienc"]
  n348["#348 HUS-U anatolia: pasture ambience with sheep an"]
  n349["#349 HUS-U zagros: camp and camel ambience"]
  n350["#350 HUS-U arabia: coast and camel/horse ambience"]
  n351["#351 HUS-U swahili: coast herd and working-dog ambi"]
  n352["#352 HUS-U yunnan: elephant rumble, buffalo and for"]
  n353["#353 PLAYTEST HUS Layer 1: four lab benches end to "]
  n354["#354 PLAYTEST HUS Layer 2: five culture cards end t"]
  n355["#355 PLAYTEST HUS Layer 3: regional flagship quests"]
  n356["#356 PLAYTEST HUS both-arms region-complete flow"]
  n357["#357 PLAYTEST HUS kid-appropriateness and accuracy "]
  n369["#369 CAP-F facts: verify the space-capstone science"]
  n370["#370 CAP-D1 data: add targetWorlds.js (4 target wor"]
  n371["#371 CAP-D2 data: add geneModules.js (8 modules, on"]
  n372["#372 CAP-S1 sim: add designLifeSim.js (directed-evo"]
  n373["#373 CAP-S2 sim: add capstoneScore.js (five-part sc"]
  n374["#374 CAP-S3 data: region lessons unlock gene module"]
  n375["#375 CAP-V save: persist capstone state (unlocked m"]
  n376["#376 CAP-E2 adapter: map husbandry concepts onto ge"]
  n377["#377 CAP-E1 engineering: greenhouse loadout budget "]
  n378["#378 CAP-B1 ui: DesignLifeBench.jsx (read the world"]
  n379["#379 CAP-B2 ui: planetary-protection check panel (c"]
  n380["#380 CAP-G flow: capstone reached from the finished"]
  n381["#381 CAP-A1 art: four target-world cards and backdr"]
  n382["#382 CAP-A2 art: gene-module icons (8), containment"]
  n383["#383 CAP-U1 audio: bench cues (generation tick, sel"]
  n384["#384 CAP-U2 audio: four world ambiences (Ember Basi"]
  n385["#385 PLAYTEST CAP-Q1 capstone loop end to end, all "]
  n386["#386 PLAYTEST CAP-Q2 science accuracy and kid-appro"]
  n387["#387 CAP-0 space capstone: design pack docs/SPACE_C"]
  n245 --> n246
  n246 --> n247
  n246 --> n248
  n246 --> n249
  n246 --> n250
  n246 --> n251
  n245 --> n252
  n252 --> n253
  n245 --> n254
  n252 --> n254
  n246 --> n254
  n245 --> n255
  n246 --> n255
  n245 --> n256
  n246 --> n256
  n246 --> n257
  n252 --> n257
  n246 --> n258
  n256 --> n258
  n246 --> n259
  n256 --> n260
  n246 --> n260
  n246 --> n261
  n257 --> n261
  n255 --> n262
  n246 --> n262
  n259 --> n263
  n260 --> n263
  n261 --> n263
  n252 --> n263
  n253 --> n263
  n260 --> n264
  n256 --> n264
  n247 --> n264
  n248 --> n264
  n249 --> n264
  n250 --> n264
  n251 --> n264
  n257 --> n268
  n258 --> n268
  n259 --> n268
  n260 --> n268
  n261 --> n268
  n262 --> n268
  n263 --> n268
  n253 --> n268
  n255 --> n268
  n256 --> n268
  n267 --> n268
  n253 --> n269
  n254 --> n269
  n256 --> n269
  n267 --> n269
  n257 --> n270
  n262 --> n271
  n260 --> n272
  n262 --> n272
  n263 --> n272
  n297 --> n298
  n297 --> n299
  n298 --> n299
  n299 --> n300
  n297 --> n301
  n253 --> n301
  n297 --> n303
  n298 --> n303
  n299 --> n303
  n300 --> n303
  n301 --> n303
  n246 --> n303
  n257 --> n303
  n259 --> n303
  n302 --> n303
  n301 --> n304
  n252 --> n304
  n263 --> n304
  n303 --> n304
  n297 --> n305
  n298 --> n305
  n299 --> n305
  n300 --> n305
  n297 --> n306
  n298 --> n306
  n299 --> n306
  n300 --> n306
  n297 --> n308
  n298 --> n308
  n299 --> n308
  n300 --> n308
  n307 --> n308
  n297 --> n309
  n298 --> n309
  n299 --> n309
  n300 --> n309
  n307 --> n309
  n297 --> n311
  n298 --> n311
  n299 --> n311
  n300 --> n311
  n303 --> n311
  n310 --> n311
  n297 --> n313
  n298 --> n313
  n299 --> n313
  n300 --> n313
  n303 --> n313
  n312 --> n313
  n297 --> n315
  n298 --> n315
  n299 --> n315
  n300 --> n315
  n303 --> n315
  n314 --> n315
  n297 --> n317
  n298 --> n317
  n299 --> n317
  n300 --> n317
  n303 --> n317
  n316 --> n317
  n297 --> n319
  n298 --> n319
  n299 --> n319
  n300 --> n319
  n303 --> n319
  n318 --> n319
  n303 --> n320
  n302 --> n320
  n303 --> n323
  n247 --> n323
  n321 --> n323
  n322 --> n323
  n303 --> n324
  n247 --> n324
  n317 --> n324
  n322 --> n324
  n303 --> n326
  n248 --> n326
  n325 --> n326
  n326 --> n327
  n321 --> n327
  n303 --> n328
  n249 --> n328
  n325 --> n328
  n328 --> n329
  n315 --> n329
  n314 --> n329
  n303 --> n330
  n250 --> n330
  n330 --> n331
  n310 --> n331
  n303 --> n333
  n251 --> n333
  n332 --> n333
  n333 --> n334
  n332 --> n334
  n297 --> n335
  n298 --> n335
  n297 --> n336
  n297 --> n337
  n297 --> n338
  n297 --> n339
  n297 --> n340
  n297 --> n341
  n297 --> n342
  n297 --> n343
  n299 --> n344
  n297 --> n345
  n297 --> n346
  n297 --> n347
  n297 --> n348
  n297 --> n349
  n297 --> n350
  n297 --> n351
  n297 --> n352
  n305 --> n353
  n306 --> n353
  n308 --> n353
  n309 --> n353
  n336 --> n353
  n344 --> n353
  n345 --> n353
  n311 --> n354
  n313 --> n354
  n315 --> n354
  n317 --> n354
  n319 --> n354
  n337 --> n354
  n338 --> n354
  n339 --> n354
  n342 --> n354
  n346 --> n354
  n303 --> n355
  n320 --> n355
  n323 --> n355
  n324 --> n355
  n326 --> n355
  n327 --> n355
  n328 --> n355
  n329 --> n355
  n330 --> n355
  n331 --> n355
  n333 --> n355
  n334 --> n355
  n341 --> n355
  n340 --> n355
  n343 --> n355
  n347 --> n355
  n304 --> n356
  n303 --> n356
  n268 --> n356
  n305 --> n357
  n306 --> n357
  n308 --> n357
  n309 --> n357
  n311 --> n357
  n313 --> n357
  n315 --> n357
  n317 --> n357
  n319 --> n357
  n303 --> n357
  n323 --> n357
  n326 --> n357
  n328 --> n357
  n330 --> n357
  n333 --> n357
  n334 --> n357
  n297 --> n371
  n370 --> n372
  n371 --> n372
  n298 --> n372
  n372 --> n373
  n371 --> n374
  n252 --> n374
  n372 --> n375
  n253 --> n375
  n301 --> n375
  n335 --> n376
  n371 --> n376
  n373 --> n377
  n335 --> n377
  n372 --> n378
  n373 --> n378
  n299 --> n378
  n300 --> n378
  n373 --> n379
  n378 --> n379
  n378 --> n380
  n379 --> n380
  n375 --> n380
  n377 --> n380
  n370 --> n381
  n371 --> n382
  n344 --> n382
  n372 --> n383
  n345 --> n383
  n370 --> n384
  n380 --> n385
  n381 --> n385
  n382 --> n385
  n383 --> n385
  n384 --> n385
  n369 --> n386
  n378 --> n386
  n379 --> n386
```

## 7. Per-card dependency list (every board `Depends-on`, verbatim)

| Card | Depends-on |
|---|---|
| #245 | #235, #240 |
| #246 | #245, #239, #236, #226 |
| #247 | #246, #244, #239, #235, #226, #199, #215 |
| #248 | #246, #244, #239, #237, #235, #219, #216 |
| #249 | #246, #244, #239, #241, #235, #218, #222, #217 |
| #250 | #246, #244, #239, #241, #238, #235, #226 |
| #251 | #246, #244, #239, #237, #240, #235, #227 |
| #252 | #245, #242 |
| #253 | #252 |
| #254 | #245, #252, #246, #242, #171 |
| #255 | #245, #246, #241, #240 |
| #256 | #245, #246, #239 |
| #257 | #246, #236, #242, #252 |
| #258 | #246, #256, #226, #236 |
| #259 | #246, #152, #115 |
| #260 | #256, #246, #239 |
| #261 | #246, #257 |
| #262 | #255, #246, #243, #152 |
| #263 | #259, #260, #261, #252, #253, #242, #171 |
| #264 | #260, #256, #244, #247, #248, #249, #250, #251 |
| #265 | none |
| #266 | none |
| #267 | none |
| #268 | #257, #258, #259, #260, #261, #262, #263, #253, #255, #256, #267 |
| #269 | #253, #254, #256, #267 |
| #270 | #236, #257 |
| #271 | #243, #262 |
| #272 | #260, #262, #263, #195 |
| #297 | none |
| #298 | #297 |
| #299 | #297, #298 |
| #300 | #299, #183 |
| #301 | #297, #253 |
| #302 | none |
| #303 | #297, #298, #299, #300, #301, #246, #257, #259, #302 |
| #304 | #296, #301, #252, #263, #303 |
| #305 | #297, #298, #299, #300 |
| #306 | #297, #298, #299, #300 |
| #307 | none |
| #308 | #297, #298, #299, #300, #307 |
| #309 | #297, #298, #299, #300, #307 |
| #310 | none |
| #311 | #297, #298, #299, #300, #303, #310 |
| #312 | none |
| #313 | #297, #298, #299, #300, #303, #312 |
| #314 | none |
| #315 | #297, #298, #299, #300, #303, #314 |
| #316 | none |
| #317 | #297, #298, #299, #300, #303, #316 |
| #318 | none |
| #319 | #297, #298, #299, #300, #303, #318 |
| #320 | #303, #302 |
| #321 | none |
| #322 | none |
| #323 | #303, #247, #321, #322 |
| #324 | #303, #247, #317, #322 |
| #325 | none |
| #326 | #303, #248, #325 |
| #327 | #326, #321 |
| #328 | #303, #249, #325 |
| #329 | #328, #315, #314 |
| #330 | #303, #250 |
| #331 | #330, #310 |
| #332 | none |
| #333 | #303, #251, #332 |
| #334 | #333, #332 |
| #335 | #281, #297, #298 |
| #336 | #297 |
| #337 | #297 |
| #338 | #297 |
| #339 | #297 |
| #340 | #297 |
| #341 | #297 |
| #342 | #297 |
| #343 | #297 |
| #344 | #299 |
| #345 | #297 |
| #346 | #297 |
| #347 | #297, #195 |
| #348 | #297 |
| #349 | #297 |
| #350 | #297 |
| #351 | #297 |
| #352 | #297 |
| #353 | #305, #306, #308, #309, #336, #344, #345 |
| #354 | #311, #313, #315, #317, #319, #337, #338, #339, #342, #346 |
| #355 | #303, #320, #323, #324, #326, #327, #328, #329, #330, #331, #333, #334, #341, #340, #343, #347 |
| #356 | #304, #296, #303, #268 |
| #357 | #305, #306, #308, #309, #311, #313, #315, #317, #319, #303, #323, #326, #328, #330, #333, #334 |
| #369 | none |
| #370 | none |
| #371 | #297 |
| #372 | #370, #371, #298 |
| #373 | #372 |
| #374 | #371, #252, #183 |
| #375 | #372, #253, #301 |
| #376 | #335, #371 |
| #377 | #373, #66, #335 |
| #378 | #372, #373, #299, #300 |
| #379 | #373, #378 |
| #380 | #378, #379, #375, #377, #240 |
| #381 | #370 |
| #382 | #371, #344 |
| #383 | #372, #345 |
| #384 | #370, #195 |
| #385 | #380, #381, #382, #383, #384 |
| #386 | #369, #378, #379 |
| #387 | none |

## 8. Keeping this current

When the board changes, regenerate sections 5-7 from the board (`Depends-on` lines) rather than editing by hand; the lead owns this file. A new card with a `Depends-on` line must appear in section 7 in the same cycle (digest check: `scripts/board_digest.py`).
