# arc.md — BikeBrowser+ Strategic Vision Document

## How to use this document

This is the strategic vision document for **the game module of
BikeBrowser+**. The application as a whole has four pillars (see
Context section below). This document covers the game pillar.

**For Claude Code sessions:** read this before any architectural work.
For tactical playbooks see `.claude/plans/`. For active bug
investigations see `.claude/bugs/`. For per-system design specs see
the system-specific design documents (e.g., `biology-substrate.md`
when written).

**For human design sessions:** Section 3.1 defines the seven vehicle
builds, their characters and their teaching sequences. Section 6
lists the design decisions that remain open.

**For agents proposing implementations:** the rules in Section 4
("Architectural Discipline") are non-negotiable. Any dispatch that
violates them should halt-and-surface rather than proceed.

---

## Context: BikeBrowser+ as a whole

BikeBrowser+ is an integrated educational learning environment built
for one specific 9-year-old. The application has four major pillars:

1. **Discovery** — safe, AI-reranked YouTube search with learning
   progress tracking and topic-aware recommendations. Routes through
   `services/rankingEngine.js` with weighted features (relevance,
   educational signals, complexity, entertainment penalty).

2. **Building Tools** — Project Builder (video → mission), Build
   Planner (AI-driven build specifications via aiOrchestrator),
   Saved Notes (cross-project sourcing aggregator), Shop Materials
   (price comparison across Amazon, eBay, Walmart, local stores via
   Google Places).

3. **Safe Search** — multimodal access via voice and camera for a
   pre-typing-fluent user, routing into Discovery, Building, and
   Shopping pipelines.

4. **The Game** (this document's focus) — Phaser 2D educational
   adventure with the desert-to-space arc described below. Currently
   intentionally siloed from the browser pillars, sharing only
   AppLayout, AI provider routing, and Electron IPC plumbing.

**Cross-pillar opportunities exist but are deliberately out of scope
for this document.** Examples worth eventual consideration: Build
Planner real-bike specifications informing in-game spacecraft
modules; learningStore (browser) and saveSystem (game) cross-
pollination so videos watched outside the game count toward in-game
knowledge; voice/camera input from Safe Search routing into in-game
quest interactions for a pre-literacy player.

These are flagged here so future architectural decisions about the
game don't accidentally foreclose them. Any feature that would
prevent eventual cross-pillar integration should halt-and-surface.

The user this is built for engages with all four pillars. The game
is curriculum content, not a side feature. Bugs in the game module
matter at the same severity as bugs in any other learning surface.

---

## 1. North Star

In BikeBrowser+, Zuzu starts in a Sonoran Desert garage with a bike
and two neighbors who need help. As he explores six more regions of
Earth, each with its own cultures, languages and resources, he builds
seven vehicles in order.

**Bike → E-bike → Motorcycle → Car → Boat → Plane → Spacecraft**

The engineering lessons travel with him. On an alien world he uses
them to sustain life and build a working ecosystem.

The game teaches systems thinking by letting the same core toolkit
scale upward: a broken bridge becomes structural engineering, a
material test becomes spacecraft safety, a foraged desert plant
becomes pharmacology and ecology, and a local language lesson
becomes a mechanism for accessing culture, trade, trust, and
scientific knowledge.

---

## 2. Core Premise

The core educational thesis is that children learn complex science
best when abstract systems are introduced first as useful tools in
a concrete world, then reused at increasing complexity.

The player should not learn "materials science" as a lecture. They
should need a stronger bridge, test wood, aluminum, steel,
composite, and alien materials, watch failures happen, improve the
design, and gradually understand stress, strain, stiffness,
brittleness, density, fatigue, heat tolerance, corrosion, and cost.
This is the **Universal Testing Machine pattern** — take a real
scientific or engineering instrument, simplify it into a visually
understandable game mechanic, and let the child discover the
principle by using it to solve an actual problem. **Every other
system in the game should follow this pattern.**

The desert-to-space arc works because each environment raises the
constraints. The Sonoran Desert is local, understandable, and
resource-constrained — bike, forage, repair, build, talk to
neighbors. Other Earth regions expand the resource map and the
cultural map: tin, iron, rare earths, medicinal plants, geothermal
energy, biological diversity, and six concrete language traditions.
Space then removes Earth's assumptions: no breathable air, no
familiar plants, no Earth-like soil. The same toolkit becomes more
rigorous because it has to.

The intended learner is a curious child, roughly upper-elementary
to middle-school, but the design should not be childish. It should
feel like a serious adventure game with playful characters,
readable systems, and escalating complexity. Adults should be able
to appreciate the simulation logic.

The embedded values are:

- Respect for real science without overwhelming the player.
- Learning by doing rather than memorizing.
- Cultural authenticity rather than superficial decoration.
- Ecology and stewardship rather than extraction-only gameplay.
- Dose-response thinking in medicine and chemistry.
- Engineering failure as feedback, not punishment.
- Language as access to relationships and knowledge, not a
  vocabulary quiz.
- Progression from repair → construction → experimentation →
  design → simulation → creation.

**Cultural representation rule:** decisions about specific
indigenous, religious, or marginalized cultural content require
explicit human design input. No agent should generate such content
without a human-authored design brief specific to that culture and
context. The Quechua, Arabic, Turkish, Kurdish/Persian, Swahili,
and Mandarin language tracks are committed canon (see Section 5),
but the *content* placed in those cultural contexts requires
deliberate human design.

---

## 3. The Three Acts

### Act 1 — Sonoran Desert / Bike School / Local Systems

**Setting:** the Sonoran Desert, inspired by the Phoenix/Tempe/
Scottsdale region of Arizona. Visual identity: desert washes,
saguaros, palo verde, mesquite, creosote, dry riverbeds, rocky
hills, neighborhood streets, garages, bike paths, small workshops,
local stores, and a broken bridge connecting two neighborhoods.
The starting world is local and grounded. The player is a kid with
a bike, a garage workbench, local mentors, neighbors, and
increasingly sophisticated tools.

**Player goal:** repair, upgrade, and use a bike to explore the
local desert/neighborhood world, reconnect separated areas, help
NPCs, and unlock the first major engineering pathway. The broken
bridge is the early structural challenge — emotionally
understandable, physically visible, mechanically expandable.

**What the player learns:**

- Basic bike mechanics: wheels, brakes, gears, chain, frame, tires,
  suspension, torque, friction.
- Desert ecology: heat, water, shade, native plants, animal
  habitats, washes, monsoon logic.
- Foraging and identification: useful plants, unsafe plants,
  ecological limits, harvest ethics.
- Basic chemistry: mixing, extraction, solubility, concentration,
  pH, heat, drying, crystallization.
- Dose-response thinking: beneficial vs harmful quantities,
  medicine vs poison, safe handling.
- Materials basics: wood, stone, metal, rubber, plastic,
  glass/silica, copper, turquoise.
- Construction basics: beams, supports, triangles, load, balance,
  bridge stability.
- Navigation and discovery: fog-of-war style map revealing
  explored areas.
- Community systems: NPC trust, local quests, trading, cultural
  access.

**Languages introduced in Act 1.** English is the primary UI language.
Mariam, a neighbor from a mixed Levantine family, introduces Modern
Standard Arabic through familiar needs such as water and bike repair.
Jamilla belongs to a separate household. She can repeat Arabic terms
Mariam has already taught. Spanish appears in the neighborhood
through approved speakers, with no Spanish lines assigned to Jamilla.

**Systems introduced:** bike movement and upgrade, garage/
workbench, inventory and foraging, basic materials lab, UTM rig,
thermal rig, construction system (bridge-focused), quest engine
and NPC dialogue, region discovery / fog-of-war map, language
interaction layer.

**What carries forward:** bike + upgrade history; garage as
conceptual home base; materials testing paradigm; tools-can-be-
reused-in-new-environments principle; bridge construction logic;
plant/chemistry/dose-response knowledge; NPC relationships;
language layer; map discovery mechanics.

**Act 1 completion.** Build 1 belongs to Act 1. Preserve the existing
neighborhood goals in `systems/act1Progress.js` — both bike repairs,
the bridge, a material test, desert ecology, dose-response and
neighbor trust. Together they open `regional_travel` (Road Beyond
the Desert). Keep the first e-bike experiments local. Finishing the
e-bike is the first engineering goal of Act 2. It does not delay
the neighborhood milestone.

### Act 2 — Earth Expansion / Global Resources / Spacecraft Engineering

**v1.5 clarification:** in Act 2 the spacecraft is the **capstone**,
built at the very end of Act 2 after the full Vehicle Engineering
Progression Ladder; "Spacecraft Engineering" in this heading names
that capstone, not the starting point or the whole content of Act 2
(see "Act 2 Vehicle Engineering Progression Ladder (v1.5)" below).

**Setting:** an explicitly geographic 2D map covering six committed
regions plus the Sonoran starting region. The player learns that
no advanced machine comes from one place. Spacecraft require
distributed resources, specialized knowledge, different cultures,
and different environments.

**The seven committed regions** (per `data/regions.js` and
`data/languages.js`):

| Region | Biome | Language(s) | Signature resources |
|---|---|---|---|
| Sonoran Desert (starting region) | desert | English, Spanish, Arabic | copper, turquoise, silica, quartz |
| Mexico & Andes | highland | Quechua + Spanish | silver, lithium brine, obsidian, copper, gold |
| Arabian Region | desert | Arabic (Levantine + Classical) | gold, copper, rock salt, phosphate, frankincense resin |
| Anatolian Plateau | steppe | Turkish | iron, copper, boron, marble |
| Zagros / Iranian Plateau | mountain steppe | Kurdish + Persian | copper, zinc, lead, turquoise, lapis lazuli |
| East African Savanna / Swahili Coast | savanna | Swahili | iron, gold, tanzanite, garnet |
| Yunnan / Xishuangbanna | subtropical highland | Mandarin | iron, tungsten, rare earths, jade, coal |

**Note:** `data/regions.js` includes additional regions
(Pakistan, Malay Archipelago) for future expansion. These are
canon-eligible but not part of the committed Act 2 design until
their language/cultural content is authored by a human.

**Player goal.** Complete Builds 2–7 in §3.1. Each vehicle lets
Zuzu reach a place or carry out a measurement that was previously
out of reach. The final build draws on regional partnerships and
the six earlier vehicles. Its work divides into ten areas.

- Frame/hull
- Thermal shielding
- Propulsion
- Power
- Guidance/navigation
- Life support
- Communication
- Landing system
- Biological payload or greenhouse module
- Materials certification

Each module needs a regional contribution, a material or design
choice, a test and a scientific principle the player applies.
Partners can contribute to several modules. Use the language layer
to exchange diagrams, sample labels and results (see §5).

**What the player learns:**

- Metallurgy: ore → metal → alloy → tested component.
- Steel composition: iron + controlled carbon; optional Cr/Ni/Mn/Mo
  for specialized properties.
- Electrical systems: copper wiring, batteries, motors, sensors.
- Thermal engineering: insulation, conduction, radiation, heat
  shields.
- Chemistry: refining, smelting, oxidation/reduction, corrosion.
- Mechanical design: load paths, redundancy, fatigue, safety
  factors.
- Ecology and resource ethics: extraction has consequences.
- Geography: resources are unevenly distributed.
- Language: technical knowledge is embedded in cultures and
  communities.
- Project management: complex machines are built from
  interdependent subsystems.

**Systems introduced or expanded:** construction system scales
bridge → vehicle modules → launch structures; UTM scales to
aerospace-grade components; thermal rig scales to re-entry/space
extremes; chemistry lab scales to refining/alloys/fuels/polymers;
**biology workbench appears in its first serious form** (recipe
biology in Act 1, parametric biology unlocking here); quest engine
supports multi-region quest chains; language layer gates trust,
trade, recipes, and advanced knowledge; map becomes a global
resource map; inventory becomes supply-chain aware.

**What carries forward:** tested material database; learned
recipes/alloys/engineering rules; multilingual relationships;
spacecraft modules and design choices; biological samples/seeds/
microbes; ethical decisions about extraction and ecology; the
test-before-trust principle.

**What ends or becomes less central:** local bike repair recedes;
individual resource gathering becomes more abstract once the
principle is understood; simple bridges no longer the main
challenge — bridge logic becomes part of larger structural systems.

**Act 2 completion.** All seven vehicles have passed their proving
runs. Regional partners have contributed to the ship, the crew has
chosen a biological payload and each module has passed its own test.
The integrated orbital rehearsal and simulated landing in Build 7
establish readiness to leave Earth.

#### Act 2 Vehicle Engineering Progression Ladder (v1.5)

**Owner ruling — Dr. Yazan Al-Hasan, December 24, 2026.** Act 2
follows one sequential **Vehicle Engineering Progression Ladder**:

**bike (Act 1) → e-bike → motorcycle → car → boat → plane →
spacecraft**

The bike is repaired and upgraded in Act 1 and is the first rung.
Act 2 then climbs the ladder in strict order — e-bike, motorcycle,
car, boat, plane — and ends with the **spacecraft**, which is the
**capstone of Act 2, built at the very end of Act 2**, and is the
vehicle that carries the player from Act 2 into Act 3. Spacecraft
engineering is therefore the *end* of Act 2, not its starting point
or its whole content. The Act 2 modules listed above (frame/hull,
thermal shielding, propulsion, power, guidance/navigation, life
support, communication, landing system, biological payload or
greenhouse module, materials certification) remain the spacecraft
capstone's modular subsystems.

**Each tier builds on the engineering discipline of the tier before
it:**

| Tier | Act | New engineering discipline built on the prior tier | Travel it unlocks |
|---|---|---|---|
| bike | Act 1 | Wheels, brakes, gears, chain, frame, tires; local repair and upgrade | Local Sonoran Desert / neighborhood exploration; the wider map at Act 1 completion |
| e-bike | Act 2 | Batteries and electric motors | Motor-assisted travel beyond Act 1 range |
| motorcycle | Act 2 | Drivetrain and suspension | Faster, rougher overland routes between regions |
| car | Act 2 | Chassis, cooling, and range | Longer-range overland travel with payload |
| boat | Act 2 | Buoyancy and marine corrosion | Travel across water to coastal and island-reachable regions |
| plane | Act 2 | Aerodynamics and lightweight alloys | Flight over long distances and terrain barriers |
| spacecraft | Act 2 capstone (end of Act 2) | Aerospace thermal protection, propulsion, and life support | Leaving Earth for Act 3 |

Each completed tier **physically unlocks how Zuzu travels** to
further Earth regions on the Act 2 global map: a region that is out
of reach on the current tier becomes reachable once the tier whose
travel capability it needs is engineered, tested, and certified.
The tier → region mapping is recorded in Section 5, "What each
build makes possible" (Dr. Yazan Al-Hasan, `main` `63b95522`):
the e-bike (`ms_ebike_complete`) opens Mexico & Andes, so the first
Act 2 rung and the first Act 2 region line up. That table also
notes that regional access can include a partner workshop or
arranged transit, and it keeps map discovery, trust, and language
progress separate from access to a resource.

**Portable multi-tier Vehicle Engineering Planner (v1.5).** The
planner / lab UI used to design, build, test, and certify vehicles
is **one portable, multi-tier Vehicle Engineering Planner** that
serves **every** vehicle tier in ladder order, parameterized by
tier data (modules, materials, tests, certification results). It is
not a spacecraft-only planner, and spacecraft-tier content is held
until the late-Act-2 capstone. Per §8.2 there are **zero
act-specific or tier-specific carve-outs**: no "for spacecraft only"
branch and no per-tier fork of the planner. New tiers are data
additions, and per the Portability Principle the planner is a
player-owned tool that scenes host.

**Regional travel in Act 2 (Section 6 resolution, v1.5).** The
player **travels into full playable regional scenes** and also
**operates from global map nodes**. Regions are not map-only
abstractions: each reachable Act 2 region is a full playable scene,
reached and selected through the global map.

**First Act 2 region: Mexico & Andes (v1.5).** Mexico & Andes is the
first Act 2 region, and its scenes are the next regional scenes to
build. It stays
**explicitly gated on an approved human cultural brief**: per the §2
cultural representation rule, no Mexico, Andes, Quechua, or other
culture-specific content may be generated or shipped without a
human-authored design brief specific to that culture and context.
Until that brief is approved, Act 2 work for Mexico & Andes is
limited to region-neutral engineering, science, navigation, and
plumbing. Pakistan and Malay Archipelago remain canon-eligible but
blocked from committed gameplay until their language/cultural
content is authored by a human.

**Act 2 biology quests unlocked (v1.5).** Per Dr. Yazan Al-Hasan's
explicit approval on December 24, 2026, the four biology quests
previously shown as "Coming in Act 2" — `extract_dna`,
`understand_expression`, `engineer_bacteria`, and
`bio_battery_integration` — are **unlocked for Act 2**: they become
playable once Act 2 is reached, wiring into Stage 2 parametric
biology. They stay unavailable during Act 1, and **Act 1 behavior is
unchanged**. This supersedes the November 29, 2026 "Coming in Act 2"
lock for Act 2 only. The unlock does not relax any culture gate:
these quests are universal biology/science mechanics with zero
culture-specific content.

**Canonical progression backbone — repo reconciliation (v1.5).**
The ladder above is the design statement of a progression backbone
that **already exists in the repository**. That backbone is the
single source of truth for phases, tiers, and eras. Agents and
implementations **must not create a parallel or duplicate tier
schema**, era list, phase table, or ladder definition; Act 2 vehicle
work extends these existing files and reads tier identity from them.

| Phase | `PHASE_NAMES` (`milestones.js`) | Ladder tier | Era reward id | Completion milestone |
|---|---|---|---|---|
| 1 | Bicycle | bike (Act 1) | `era_1_bikes` | `ms_neighborhood_hero` |
| 2 | E-Bike | e-bike | `era_3_ebikes` | `ms_ebike_complete` |
| 3 | Motorcycle | motorcycle | `era_4_motorcycles` | `ms_motorcycle_complete` |
| 4 | Car | car | `era_5_cars` | `ms_car_complete` |
| 5 | Boat | boat | `era_2_boats` | `ms_boat_complete` |
| 6 | Flight | plane | `era_6_planes` | `ms_plane_complete` |
| 7 | Space | spacecraft (Act 2 capstone) | `era_7_space` | `ms_spacecraft_complete` |
| 8 | Chemistry | (post-ladder science phase) | — | — |
| 9 | Biology | (post-ladder science phase) | — | — |
| 10 | Planetary Engineering | (post-ladder endgame phase) | — | — |

The numeric prefixes inside the era ids are historical labels, not
the order: `era_2_boats` belongs to Phase 5 and `era_3_ebikes` to
Phase 2. Phase order, not era-id numbering, defines the ladder.

Backbone files (verified against the repository):

- `src/renderer/game/data/milestones.js` — canonical milestone tree;
  exports `PHASE_NAMES` (1 Bicycle, 2 E-Bike, 3 Motorcycle, 4 Car,
  5 Boat, 6 Flight, 7 Space, 8 Chemistry, 9 Biology, 10 Planetary
  Engineering), and each milestone carries `phase`, `dependencies`,
  `conditions`, and `rewards` (including `era` rewards).
- `src/renderer/game/systems/milestoneEngine.js` — evaluates
  milestones, resolves dependencies, applies rewards, and tracks
  `currentPhase` (the highest phase with a completed milestone).
- `src/renderer/game/data/progression.js` — era/chapter records
  (`ERAS`, `ERA_MAP`, `getCurrentEra`, `getNextEra`, `SKILLS`). It is
  subordinate to `milestones.js` and must match its phase order.
- `src/renderer/game/data/ebikeParts.js` — e-bike tier parts
  (`EBIKE_PARTS`, `EBIKE_RULES`, `MOTOR_VARIANTS`; battery →
  controller → motor graph), used by `systems/ebikeSystem.js`.
- `src/renderer/game/data/batteryParts.js` — battery cells, series/
  parallel configurations, and BMS specs, used by
  `systems/batterySystem.js`.
- `src/renderer/game/data/factories.js` — friend factories that feed
  bike repair, battery construction, and e-bike assembly, with
  biology specializations (`FACTORY_BIOLOGY`), used by
  `systems/factorySystem.js`.
- `src/renderer/game/data/discoveryUnlocks.js` — world-location to
  quest unlocks, including `salt_river` → `boat_puzzle`.

**Portable multi-tier Vehicle Engineering Planner wiring (v1.5).**
The planner (Section 4) is wired directly into this backbone: tier
identity and order come from `milestones.js` `PHASE_NAMES` and
milestone phases; tier completion and certification state come from
`milestoneEngine.js`; era records come from `progression.js` once
aligned; e-bike tier modules and materials come from `ebikeParts.js`
and `batteryParts.js`; production inputs come from `factories.js`.
The planner parameterizes one UI over these data sources and defines
no tier list of its own.

**Known `progression.js` inconsistencies (to be fixed in Work Board
Card #66, Draft PR #39).** In `progression.js`, the `ERAS` array
lists `era_2_boats` second, before `era_3_ebikes`, and
`era_3_ebikes` has `unlockReq` `{ era: 'era_2_boats' }`, so boats
come before e-bikes — contradicting `milestones.js` (E-Bike Phase 2,
Boat Phase 5) and this ladder. `era_6_planes` and `era_7_space` also
omit `boat` from their `vehicles` lists. In addition, the era and
skill records carry raw emoji `icon` fields. Card #66 aligns
`progression.js` to `milestones.js` (E-Bike Phase 2, Boat Phase 5)
and cleans up the emoji `icon` fields. No module currently imports
`progression.js`, so the conflict is latent. Until Card #66 lands,
`milestones.js` phase order is authoritative.

**Known backbone nuances (recorded, not changed here).** The phase
*numbers* in `milestones.js` follow the ladder, but the dependency
graph does not fully enforce strict order: Phase 5 `ms_buoyancy`
depends only on the Phase 1 `ms_neighborhood_hero` and on quest
`boat_puzzle` (the Act 1 raft quest "The Floating Challenge"), so
boat-phase milestones can complete early. The Act 1 raft/buoyancy
play is a precursor, not the Act 2 boat tier. Phase 2 e-bike
milestones depend on two of the four Act 2 biology quests:
`ms_motor_integration` requires `engineer_bacteria`, and
`ms_ebike_complete` requires `bio_battery_integration`. This links
the e-bike tier to the Act 2 biology unlock recorded above. Any
change to these dependencies is separate code work under the usual
gates, not part of this document.

**Competing progression vocabularies (repo gap audit, v1.5).**
Besides `milestones.js` and `progression.js`, two more progression
vocabularies exist and are subordinate to `milestones.js`:

- `src/renderer/game/systems/saveSystem.js` stores
  `chapter: 'bike_phase'` (comment: `'bike_phase' | 'battery_phase'
  | 'ebike_phase'`). This is a save-field label for early Act 1/2
  progress, not a tier order.
- `src/renderer/game/data/questBoard.js` groups quests into five
  quest tiers (T1 SURVIVAL through T5 MASTERY) and names
  `bio_battery_integration` as `CAPSTONE_QUEST_ID`. These are quest
  difficulty tiers, not vehicle tiers.

Neither may be treated as a vehicle ladder. Where they disagree
with `milestones.js`, `milestones.js` phase order wins.

**Reuse existing Act 2 engineering code (repo gap audit, v1.5).**
The repository already contains built engineering systems and data.
Act 2 vehicle, chemistry, materials, factory, and lab work must
extend and wire these instead of rebuilding them or adding a
parallel data model:

- `src/renderer/game/systems/ebikeSystem.js` and
  `src/renderer/game/systems/batterySystem.js` — e-bike and battery
  assembly logic.
- `src/renderer/game/data/ebikeParts.js` and
  `src/renderer/game/data/batteryParts.js` — e-bike and battery
  part data.
- `src/renderer/game/systems/systemGraph.js` — component graph
  shared by builds.
- `src/renderer/game/systems/simulationEngine.js` — validates
  builds and returns scored results with explanations.
- `src/renderer/game/systems/batteryChemistry.js`,
  `src/renderer/game/systems/chemistrySystem.js`, and
  `src/renderer/game/data/plantChemistry.js` — chemistry stack.
- `src/renderer/game/systems/miningSystem.js` — mining.
- `src/renderer/game/systems/materials/compositeEngine.js` —
  composite materials.
- `src/renderer/game/systems/factorySystem.js` and
  `src/renderer/game/data/factories.js` — friend factories.
- `src/renderer/game/scenes/LabRigBase.js` — reusable lab rig base
  used by `MaterialLabScene` and `ThermalRigScene`, suitable to
  host planner and lab screens.
- `src/renderer/game/systems/knowledgeState/index.js` — the
  Seen / Interacted / Understood knowledge-state implementation.

The portable multi-tier Vehicle Engineering Planner is built on
these modules (plus the `milestones.js` backbone), not on a new
planner data model. Several of these modules currently have few or
no runtime importers; wiring them is implementation work under the
usual gates.

**Canonical versus legacy stacks (repo gap audit, v1.5).** Three
domains have both an older module and a newer substrate:

- Knowledge: legacy `systems/knowledgeSystem.js` (with
  `data/knowledgeConcepts.js`) is still used by `GameContainer.jsx`;
  the substrate `systems/knowledgeState/index.js` is imported by
  `systems/interactionManager.js`. The substrate is the canonical
  knowledge-state model; migration of remaining callers is separate
  code work.
- Biology: the substrate `systems/biology/` (Stage 1 recipe engine
  and state) is canonical for the biology workbench; legacy
  `systems/biologySystem.js`, `systems/geneticEngineering.js`, and
  `data/biology.js` have no runtime importers. Which module the four
  Act 2 biology quests call is decided when those hooks are wired,
  without creating a third biology stack.
- Ecology: the substrate `systems/ecology/` (`EcologyEntity`) is
  canonical; legacy `systems/ecologyEngine.js` is still imported by
  older systems and is migrated separately.

**Kid-safe.** Every ladder tier, the planner, and the biology
quests remain kid-safe: engineering failure is feedback, not
punishment, and no tier introduces combat, crash injury, or
grimdark risk.

### Act 3 — Alien Planet / Terraforming / Life Engineering

**Setting:** an alien planet or moon. Unfamiliar but not random.
Coherent ecology/physics: unusual atmosphere, different gravity,
unfamiliar minerals, strange light cycles, non-Earth soil
chemistry, unknown water availability, possibly native microbial
or prebiotic systems.

**Player goal:** establish a sustainable living system on an alien
world. Not "build a base." A viable ecological loop:

- Shelter
- Energy
- Water
- Air
- Soil/substrate
- Microbes
- Plants
- Waste recycling
- Food
- Environmental monitoring
- Ethical limits on engineered life

**What the player learns:**

- Closed-loop ecology
- Terraforming constraints
- Atmosphere composition
- Soil chemistry and nutrient cycles
- Microbial ecology
- Plant adaptation
- Genetic/biological engineering at age-appropriate level
- Feedback loops and unintended consequences
- Simulation before deployment
- Risk, containment, reversibility, and stewardship

**Systems introduced or expanded:** UTM tests alien materials;
thermal rig tests alien heat/cold cycles; construction system
builds habitats, domes, bridges, towers, greenhouses; chemistry
lab analyzes alien soil/atmosphere; **biology workbench reaches
its simulation form** (see Section 4 — Biology Workbench);
language system may extend into alien semiotics or maintain
human multilingual continuity (decision pending — see Section 6);
map discovery becomes planetary exploration; quest engine becomes
settlement/ecosystem milestones.

**What carries forward:** desert heat knowledge → thermal extremes;
bridge construction → habitat construction; foraging → ecological
sampling; dose-response → environmental concentration thresholds;
language learning → decoding unfamiliar communication; material
testing → survival-critical; chemistry → atmosphere/soil
engineering. The car's suspension trials inform rover design, and
the spacecraft's power and life-support records become the first
habitat benchmarks.

**What ends or becomes less central:** Earth geography becomes
background. Simple material collection gives way to modeling and
testing.

**Completion criteria:** Act 3 ends with the creation of a stable,
monitored, sustainable ecological system. Not "defeat a boss."
Possible criteria: habitat survives multiple alien day/night
cycles; greenhouse maintains stable air/water/nutrient loops;
designed microbe/plant system improves the environment without
runaway harm; player restores or creates a small biome; player
demonstrates stewardship — sustainable balance over maximum growth.

---

### 3.1 The seven engineering builds

**Bike → E-bike → Motorcycle → Car → Boat → Plane → Spacecraft**

This is the required order in which Zuzu earns the seven finished
builds. He can investigate a machine long before he can build it.
Fixing a neighbor's e-bike, floating a raft and trying a wing in the
wind tunnel are all fair game early. Each finished vehicle stays
available. A bicycle can still get down a narrow path where a car
would flatten the plants Jamilla wants to study.

**The first field trip.** From the near bank,
Zuzu and his older sister Jamilla spot two patches of ground on
opposite sides of the broken bridge. The plants on one side are thriving.
On the other, the ground is bare. Jamilla draws both patches and
leaves a blank under each for a reading. Is it shade? Water? How
could they tell if they took readings hours apart? She wants a fair
comparison. Zuzu wants to get them there and back.

The little field recorder they strap to the bike becomes the first
piece of a traveling science kit. Its job grows from logging a pair
of temperatures to watching over a greenhouse in space. Keep the
first drawing in the journal. By launch day, Zuzu will be the one
asking what, exactly, a sensor measured.

**How to read this section.** The build order is fixed. The field
story, scenes, dialogue prompts and trials below are design briefs
for future play. They extend the established cast in
`data/npcProfiles.js`, `data/companions.js` and `data/quests.js`.
Two proposed recurring characters, Kit and Jo, fill specialist roles
from Act 2 onward. Neither has an existing NPC profile. Regional
partners contribute to the work under the cultural rule in §2.

#### How a lesson plays

- **Start with a need.** A character shows the problem in the world.
  Give Zuzu a reason to care before naming the principle.
- **Make a prediction.** Let the player mark where a wheel will stop,
  place a waterline or sketch a flight path with a finger. Save the
  prediction beside the result. A wrong guess costs nothing.
- **Build and compare.** Let the child fit the working parts. Begin
  with one adjustable variable and hold the others steady. Replay
  two runs side by side, then give the effect its engineering name.
  Optional numbers and equations should describe the animation.
- **Let the evidence teach.** On a failed run, pause at the first
  visible symptom. A mentor points to a clue, then offers a comparison
  if asked. Keep good parts and allow unlimited local retries. Fade
  the hints as Zuzu takes over the investigation.
- **Prove it on a changed run.** Alter the cargo, terrain or weather.
  The player earns the build by adapting the machine and meeting the
  visible mission limits. Accept different working designs. Show who
  benefits, save the successful setup and return its data in a later
  lesson. Coins, dialogue and quiz scores cannot substitute for the run.

Use short, replayable speech with matching captions, diagrams and
shape-coded gauges. Let the child point, drag, replay or demonstrate
an answer without typing, reading aloud or racing a clock. Separate
each experiment into a short, resumable turn. For powered vehicles,
use virtual rigs, models, remote trials or adult-operated field runs.
Zuzu makes the engineering decisions.

#### Build 1 — Bike · Two repairs and a ride across the wash

**People and purpose.** Mrs. Ramirez, an experienced cyclist, hands
Zuzu a tire that goes soft again every time she pumps it up.
Mr. Chen, a retired engineer, turns his pedals and the chain jumps
off. Let the player help either neighbor first. Mrs. Ramirez puts
tools in Zuzu's hands. Mr. Chen draws a line where he thinks the
chain ought to run and asks Zuzu to check it.

1. **Pressure and sealing.** In `flat_tire_repair`, spin the wheel
   to find the nail, match it to the leaking spot on the tube and
   patch the leak. Compare the pressure traces after the same number
   of pump strokes. A pump can hide a leak for a moment. The wait
   after pumping reveals whether the repair holds.
2. **Drive, gears and torque.** In `chain_repair`, sight along the
   rear cogs, align the derailleur and turn the crank slowly. A
   sideways kink predicts another slip. On the stand, mark one tooth
   on each sprocket. A 32-tooth front ring driving a 16-tooth rear
   cog turns the rear wheel twice per crank turn. Swap to 32 teeth
   at the rear. The wheel turns once, but gets more turning force
   for the same pedal effort. Try both on a hill.
3. **Assembly, grip and stopping.** Back home, fit wheels, drivetrain,
   brakes and recorder rack to Zuzu's frame. Spin each wheel to spot
   brake rub. At the same starting speed, mark the stopping point
   on pavement and loose gravel. Watch for a locked wheel sliding
   while the bike keeps moving. Move the braking marker and retry.

**Proving ride.** Add Jamilla's kit. Choose a gear that gets the
loaded bike up the ramp and stop inside the marked bay on a different
surface. Keep the neighbors' repairs and this ride distinct. Zuzu
has now built and tested his own bike.

**The bridge between builds.** Mr. Chen's `bridge_collapse` still
reconnects the neighborhoods. Weigh two beam samples, load them in
the Universal Testing Machine (UTM) and unload them. Which one
springs back? Watch a rectangular frame lean
sideways, add a diagonal to form two triangles and repeat the load
test. Trace how the brace carries force to the supports. Save the
load trace for the car chassis. On the far side, the siblings arrive too late for
their second morning reading. Could the pedals get some help?

#### Build 2 — E-bike · Enough charge to come home

**People and purpose.** Jamilla wants readings from both patches
in the same morning. Mariam, the neighbor who first teaches Zuzu
Arabic, checks that they have water and helps mark the shaded rest
point. Mrs. Ramirez brings the warped controller case from *When
Heat Wins*. Her question is simple. “It worked in the garage.
What changed out here?”

1. **From chemistry to current.** Bring Jamilla's comparison from
   `bio_battery_integration` to a model cell. Swap the electrolyte
   while keeping the electrodes and load fixed. Watch ions move
   inside and the current meter respond when the outside loop closes.
   Try a gap in the wire. Old Miner Pete's copper sample gives Zuzu
   a conductor to compare with an insulator. The demonstration cell
   runs a small test load. The bike gets a separate rated pack.
2. **Motor and control.** Fit the pack, pedal sensor, controller
   and motor to the bike. Follow the signal from a moving pedal to
   the controller and the power from the pack to the motor. Disconnect
   the sensor in the model. A full gauge and a silent motor give
   different clues from an empty pack. Restore assist and verify the
   pedals still drive the wheel with assist off.
3. **Power, energy and heat.** Replay the same hill at two assist
   levels. Show power in watts as the rate of spending energy and
   watt-hours as the amount left. In a constant-load example,
   100 W for half an hour uses 50 Wh. Compare the controller's
   temperature traces. At the thermal rig, heat two joined materials
   and watch unequal expansion strain the joint. Try a mount that
   allows movement and repeat the hot run.

**Proving ride.** Move the return leg uphill. Plan assist by segment
and finish both readings with charge in reserve and the controller
inside its temperature limit. Let the player mark where the two
runs first diverged. Both patches read the same temperature that
morning. Jamilla adds a soil moisture sensor to the kit. On a
rougher climb the wheel spins fast while the bike barely moves.
Mr. Chen circles the two speeds on the printout.

#### Build 3 — Motorcycle · The wheel that outran the bike

**People and purpose.** Ranger Nita finds a gap in the survey record
on a rocky service trail. She shows tracks where a tire scattered
gravel and asks which route would leave the plants alone. **Kit**,
an adult test rider and mechanic, volunteers for the field trial.
Kit describes what the machine felt like and withholds the diagnosis.
Zuzu has the instruments.

1. **Heat into rotation.** Assemble a cutaway four-stroke engine.
   Scrub through intake, compression, power and exhaust. Follow the
   expanding gas pushing the piston and the connecting rod turning
   the crank. Color the energy that reaches the shaft and the heat
   leaving through the engine and exhaust. Pause cooling in the model
   to see why even a turning engine can fail the test.
2. **Clutch and torque.** Fit the clutch, gearbox, chain and rear
   sprocket. Spin the engine with the clutch open. Close it under
   load in a tall gear and watch engine speed collapse. Try a lower
   gear for more wheel torque. Bring back the bicycle tooth marks so
   the player can predict the change before running it.
3. **Traction and suspension.** Compare speed inferred from wheel
   turns with the distance traveled each second past trail markers.
   Too much drive on gravel spins the tire. On bumps,
   freeze the replay when the tire leaves the ground. Compare a
   spring alone with a spring and damper. One stores and returns
   energy, the other settles repeated bouncing. Change one setting
   at a time to distinguish loss of grip from loss of contact.

**Proving run.** Nita marks a second incline and a protected patch.
Choose a permitted path, cross the ridge without sustained slip or
overheating and return a continuous trace. The record shows that the
bare patch dries out first, even in shade.
Kit brings back a request for three more instruments. Their combined
mass exceeds the bike's rack limit. Zuzu needs a different chassis.

#### Build 4 — Car · The cargo tells a different story

**People and purpose.** Kit reports a smooth trip in the test car.
Jamilla opens the recorder case and finds a jagged line where the
temperature should be steady. Is the ground getting hotter, or did
a bump shake a sensor loose? Old Miner Pete brings two frame samples
of equal length. He bets Zuzu can tell which one bent permanently
without knowing what either is made of.

1. **Structure and suspension.** Reuse the bridge test. Apply the
   same force to two sections of different area to show stress
   (force per area). Compare stretch as a fraction of original
   length to show strain. Unload and look for a permanent bend.
   Build a chassis around the cargo, fit springs and dampers, then
   replay the bump with the recorder beside a fixed reference.
   Secure the sensor and retest before blaming the suspension.
2. **Steering and differential.** Connect the drive unit, axles and
   steering links. Paint a stripe on each tire and trace a tight
   turn from above. The outer wheel travels farther. Lock the driven
   wheels together to see tire scrub, then fit a differential so
   they can turn at different speeds. Adjust the front wheels so
   the inner one steers through the tighter angle.
3. **Brake heat and air resistance.** Fit brakes and repeat the same
   descent empty and loaded. Watch kinetic energy become heat. Give
   the brakes less time to cool between stops and compare the next
   stop. In the wind tunnel, change only the body shape. Read the
   drag gauge at the same airspeed, then check that the new shell
   still lets cooling air through.

**Proving run.** Move the heavy case to a different bay. Complete a
bumpy bend and repeated stops with stable sensor readings, wheels in
contact and brakes within their heat limit. Kit asks Zuzu to point
out the first bump on both recordings. The car gets the whole team
and its gear to the dock. Dr. Maya's next reading is offshore.

#### Build 5 — Boat · The return trip is upstream

**People and purpose.** Mr. Chen brings back the sketch from *The
Floating Challenge* (`boat_puzzle`). His raft carried supplies across
the lake. Dr. Maya, the river biologist, needs a craft that can hold
a sampling position and bring the instruments back against a current.
She points to a fish facing upstream. “Which way is it moving past
that rock?”

1. **Displacement and buoyancy.** Press the same mass of model metal
   into a compact lump and a hollow hull. Collect the displaced
   water in a transparent tank. At rest afloat, the displaced water
   weighs as much as the loaded boat. Add cargo one piece at a time
   and mark how much hull remains above water. The metal stayed the
   same. The shape changed how much water it could push aside before
   flooding.
2. **Balance and stability.** Keep total mass fixed. Slide the heavy
   case to one side, then raise it above the deck. Apply the same
   small wave after each change. Compare steady lean with the ability
   to return upright. Try a wider hull and lower stowage. Tow the
   candidates at the same speed and compare drag before choosing.
3. **Propulsion and navigation.** Fit the drive, propeller and rudder.
   Show water moving astern as the boat gains forward speed. Repeat
   Maya's fish experiment with shore markers. At 3 m/s upstream
   through water flowing 2 m/s downstream, the boat gains just
   1 m/s upstream over land. Switch to a crosscurrent and draw the
   heading needed to reach a buoy without drifting past it.

**Proving voyage.** Shift the load after the first stop and change
the current. Hold position inside the sampling circle, keep the deck
clear of water and return under power with a reserve. Maya can now
compare readings along the channel. On the map, two stretches of
water look connected, but a ridge blocks the view. Jamilla draws a
question mark over the missing stretch.

#### Build 6 — Plane · A map with a missing strip

**People and purpose.** **Jo**, an adult survey pilot who saves
every imperfect map, lays two aerial photographs on the table.
There is a blank strip between them. Jo thinks the camera missed a
frame. Zuzu can test that idea against the ground track. Nita marks
the area to survey and a nesting area to avoid.

1. **Lift, weight, thrust and drag.** Fit a wing to the car's wind
   tunnel rig. Show all four forces on the assembled plane. Hold
   airspeed and wing angle steady while changing wing area, then
   lock the wing and vary airspeed. Read lift against the loaded
   weight. Increase the angle to the airflow until the flow
   separates and lift drops. Replay the stall in slow motion.
   Choose a propulsion unit that can balance drag in steady level
   flight with power left for the climb.
2. **Balance and control.** Fit the camera and move it along the
   fuselage. Watch the balance mark move relative to the allowed
   range. Use the elevator to pitch, ailerons to roll and rudder to
   yaw, one at a time. Bank the model and see the lift arrow tilt.
   Recover level flight, then coordinate the controls in a turn.
3. **Navigation.** Replace the boat's current arrow with wind.
   Compare the direction the nose points with the path over the
   ground. Overlay the camera footprint on that path. A crosswind
   can open a gap even when every exposure fires. If the camera
   works, which heading will close it?

**Proving flight.** Jo changes the wind and camera weight in the
simulator. Rebalance, take off, cover the missing strip with
overlapping images, avoid the nesting area and land inside the
marked zone. Jo pins the completed map beside Jamilla's sketch.
A faint side channel curves toward the thriving patch. The player
lays the moisture readings over the image and chooses a third
sampling point to test the idea that water follows the old channel.
Jamilla circles the next question. Can they keep a patch alive
somewhere with no channel at all?

At the observatory, try the same wing and propeller with the air
dial turned down to zero. Lift and propeller thrust disappear.

#### Build 7 — Spacecraft · The garden goes dark every orbit

**People and purpose.** Jamilla wants to know whether the plants
can make it through the dark part of an orbit. Dr. Maya asks for a
full light-and-dark record before trusting the greenhouse. Jo
takes the navigation console. Mr. Chen sends back his first chain
drawing, with the last arrow left blank. This time Zuzu draws the
connections, assigns the power budget and decides whether to launch.

Give each module a bench trial, then connect it to the others.
A passing part can still fail as part of the ship.

1. **Frame, hull and materials certification.** Assemble the truss
   and pressure shell around the payload. Follow the load through
   each joint, run UTM samples against the mission load with a
   margin and pressure-test the model hull. Save the mass and test
   result with the chosen part. A stronger, heavier brace spends
   mass the propulsion team must move.
2. **Propulsion and efficiency.** In the vacuum simulator compare
   the stationary craft's spinning propeller with a rocket ejecting
   mass backward. The ship moves forward as exhaust carries momentum
   backward. Compare two sealed engine modules using the same mass
   of propellant. Trace thrust over time and compare the total push
   (impulse) each delivers. Use abstract propellant cards.
3. **Guidance, navigation and communication.** From the same height,
   draw the paths for a slow, medium and fast sideways launch.
   Overlay the curved planet. An orbit keeps falling around it.
   Choose a path clear of the surface, aim the antenna at a relay
   and buffer readings during a signal gap. A missing transmission
   and a dead sensor have different traces when contact returns.
4. **Power, thermal control and shielding.** Connect panels, storage,
   instruments and heaters. Reuse the e-bike energy gauge. Slide
   the ship into shadow and watch generation fall while the loads
   keep drawing power. Compare insulation that slows heat transfer
   with a radiator that sheds heat. Test a separate shield against
   a simulated atmospheric entry heat pulse.
5. **Life support and greenhouse payload.** Fit the air and water
   loops and Jamilla's recorder. Step through light and shadow.
   Track temperature, water, oxygen and carbon dioxide against the
   mission bands. Dim the lamps to save energy and check which
   readings change later. Keep essential life support powered.
   Compare two schedules over a whole cycle before choosing one.
6. **Landing system.** Bring back Kit's suspension traces. Drop the
   loaded lander in a simulator, vary leg travel and stance, then
   change gravity and slope. Watch for a hard stop or a tipped
   payload. Retest the final mass after any module swap.

**Proving mission.** With the complete craft, run a longer shadow
and a relay outage. The player must reach a stable simulated orbit,
keep the greenhouse and life support within limits, recover the
missing record and demonstrate a safe landing in the descent test.
If the heater cuts out, trace the first dip in the power graph,
revise that subsystem and replay the affected tests. A failed trial
never destroys the ship.

**Into Act 3.** Once the joint rehearsal passes, the team clears the
mission for departure. On the new world Jamilla opens her first
sketch beside two empty habitat plots. This time she hands Zuzu
the pencil. The player chooses what to measure, what to keep the
same and what to change in the habitat simulator before committing
resources on the surface. The spacecraft got them here. A sustained
living system is still the goal.

---

## 4. Carry-Forward Systems

### Architectural Discipline

These rules apply to every system in this section. They are
non-negotiable. Agents modifying carry-forward systems should
halt-and-surface rather than violate them.

- **Carry-forward systems** live in `src/renderer/game/systems/`
  with **no scene imports**. Systems do not know what scene they
  are mounted in.
- **Scene-specific content** lives in `src/renderer/game/scenes/`
  and may import from `systems/` and `data/`. Scenes never modify
  system internals.
- **Data definitions** live in `src/renderer/game/data/` and may be
  imported by both scenes and systems. Data is canonical; behavior
  derives from data, not vice versa.
- **Layout positions** live in `public/layouts/` and are loaded at
  runtime by `loadLayout()`. They are not imported.
- **Quest definitions** live in `data/quests.js`. Quest steps refer
  to systems and data, not to scenes by hard-coded reference.

**Note on current state (2026-04-27):** the quest engine has known
violations of this discipline — observe-step gating is not
implemented and observation emissions are hard-coded into specific
scenes (see `.claude/bugs/2026-04-27-quest-engine-and-traversal.md`).
Future quest work must move toward this discipline, not away from it.

### Vehicle builds and field trials

The briefs in §3.1 describe the intended play. Use the existing
quest, construction, testing and milestone systems to implement them.
The garage journal keeps the player's prediction, chosen configuration,
test conditions and result together. A later lesson can replay the
earlier run with one variable changed. If the player missed an optional
side quest, offer its comparison on the bench.

**World-model integration (§8.1).** Read biome, terrain and the
relevant local conditions for each test. A traction trial needs its
surface, a boat needs current and a wing needs airflow. Record test
evidence through the existing observation and quest systems. Use
milestones for completed builds and the discovery system for places
actually visited. Seeing an instrument, using it and applying the
lesson under changed conditions supply distinct evidence for Seen,
Interacted and Understood, subject to §8.5. Keep a single record of
each accomplishment. The same load, power and environmental tests
serve the neighborhood, regional vehicles and the habitat.

**Repository alignment still needed.** The phase headings in
`data/milestones.js` already give the seven builds in order. The
current game does not enforce all the trials or their order.

- `data/progression.js` places planned boats second. Preserve saved
  era IDs such as `era_2_boats` when aligning the display order,
  prerequisites and next-era lookup with §3.1.
- Keep early buoyancy and wing experiments available. Require the
  completed car for full boat credit and the completed boat for full
  plane credit. Existing dependencies let buoyancy start from
  `ms_neighborhood_hero` and wing construction from `ms_car_complete`.
  Neither chain by itself proves the preceding vehicle was built.
- Keep prior repairs, knowledge, reputation and quest rewards. Add
  evidence from the proving runs to completion checks. In particular,
  an early raft crossing cannot award a powered boat, and passing a
  reputation threshold cannot demonstrate orbital flight.

### Construction System

Today: drag/drop bridge pieces, evaluate stability, validate load
paths.

Scales to: bike ramps, water channels, towers, spacecraft frame,
launch supports, habitat modules, alien greenhouse structures.

Discipline: separate construction logic from scene art. Bridge,
spacecraft truss, and habitat frame all use the same underlying
concepts: connection points, material properties, load paths,
supports, failure conditions, validation.

### Materials Lab / UTM Rig

Today: place a sample, see how it behaves under tension/compression/
load. Real engineering as playable learning. **This is the
canonical reference pattern for every other instrument-based
system in the game.**

Scales to: bike frame materials, steel alloy testing, heat shield
testing, spacecraft hull certification, alien material testing.

Discipline: material properties live in data, not hard-coded per
quest. Material schema includes density, tensile strength,
compressive strength, elasticity, brittleness, thermal expansion,
conductivity, corrosion resistance, cost/availability.

### Thermal Rig

Today: heat effects in the desert — expansion, melting, insulation,
cooling, heat damage.

Scales to: tire/brake performance, electronics cooling, re-entry
shielding, cryogenic environments, alien day/night extremes,
greenhouse thermal regulation.

Discipline: heat is a general property interaction system, not a
one-off hazard.

### Chemistry Lab

Today: plants, minerals, solvents, dyes, medicinal extracts,
simple reactions.

Scales to: plant extraction, dose-response medicine, smelting/
refining, alloy creation, battery chemistry, fuel/propellant
concepts, soil and atmosphere analysis, terraforming chemistry.

Discipline: every recipe teaches a principle. Avoid recipe-list
gameplay.

### Biology Workbench

Not yet built. Will become one of the most important systems.
**Designed using the UTM pattern: a real scientific instrument
(or rather, a progression of instruments) simplified into a
visually understandable game mechanic that the child uses to
solve actual problems.**

**Design document:** see
`src/renderer/game/systems/biology/biology-substrate.md` for the full
three-stage data model, public API, event model, ecology-bridge
contract, and open questions (Stage 2 unlock trigger, engineered-
organism consequence model, Stage 3 tick rate, etc.). Paired with the
ecology substrate above; the two share a Species concept.

Detailed system specification: see
`src/renderer/game/systems/biology/biology-substrate.md`.

The biology workbench is a single system that progresses through
three modes. Each mode is more powerful and more abstract than
the last. Each mode is unlocked by demonstrating competence in
the previous one. The player does not switch tools — the tool
deepens.

#### Stage 1 — Recipe Biology (introduced Act 1, dominant Act 1–early Act 2)

The UTM analog: place known inputs, observe known outputs.

The player combines:

- Seed + water + light + soil → plant growth.
- Microbe + nutrient + temperature → bacterial culture.
- Plant extract + solvent + dose → tincture.

The workbench shows the inputs as discrete items dropped into
named slots, runs a visible process (germination timeline,
fermentation curve, extraction yield), and produces a tagged
output. Failure modes are visible: too dry, too cold, wrong
solvent, bad ratio.

Teaches: living systems require conditions. Inputs matter.
Some combinations work; most don't.

#### Stage 2 — Parametric Biology (unlocked Act 2, dominant Act 2)

The UTM analog: same instrument, but now the dials are exposed.

The player adjusts variables on the same workbench:

- Temperature, pH, salinity
- Water availability, light wavelength/intensity
- Nutrient concentration, oxygen/CO₂ balance
- Growth rate vs resilience tradeoff

The workbench renders a parameter space. The player runs trials
to find optimal conditions for a given organism, or discovers
that two desirable traits trade off against each other. Failure
modes become more nuanced: an organism survives but doesn't
thrive; a culture grows but is unstable; a plant adapts to one
parameter but becomes vulnerable in another.

Teaches: biology is parameter-sensitive, not magical. Trade-offs
are real. Optimization in one dimension may break another.

**Unlock trigger** (open question — see Section 6): likely
quest-gated by demonstrating a successful Stage 1 recipe under
varied conditions, then unlocked narratively when the player needs
parametric work for a spacecraft life-support module or
greenhouse. The decision affects when this stage's UI surfaces.

**v1.5 (Dec 24, 2026):** the four Act 2 biology quests
(`extract_dna`, `understand_expression`, `engineer_bacteria`,
`bio_battery_integration`) are unlocked for Act 2 and hook into
Stage 2; they remain unavailable in Act 1 (see Section 3, Act 2
Vehicle Engineering Progression Ladder).

#### Stage 3 — Simulation Biology (unlocked Act 3, dominant Act 3)

The UTM analog: same instrument, but now you can run an entire
ecosystem in silico before deploying it.

The player tests organisms or ecosystems in a simulator before
release:

- Does the organism survive?
- Does it overgrow?
- Does it collapse?
- Does it poison the soil?
- Does it consume too much water?
- Does it destabilize oxygen/CO₂?
- Does it help another species survive?
- Can it be contained or reversed?

The workbench renders a small ecosystem — soil chemistry,
atmosphere, temperature, water cycle, native organisms (if any) —
and lets the player drop in candidate organisms (designed in
Stage 2) and observe outcomes over simulated time. The simulator
should run faster than real time, but slowly enough that the
player sees the dynamics, not just the final state.

Teaches: ecological consequence. Systems thinking at its highest
form in the game. Stewardship — not just "can I do this" but
"should I."

**Engineered-organism consequence model** (deferred — see
Section 6): whether failures in Stage 3 propagate to the live game
world (an organism escapes simulation and damages the player's
habitat) is a Real Game Mechanic decision that should be made
deliberately, not as a side effect of implementation.

### Discipline for the biology workbench

- Single workbench, three modes. Not three workbenches.
- Mode unlock is narrative/quest-gated, not branch-selected. The
  player progresses; they don't choose.
- Living-system parameters live in data. New organisms, new soils,
  new alien biomes are data additions, not code changes.
- Every mode supports observable failure. Failures must be
  diagnosable, not just "you lose."
- Ethics is gameplay, not lecture. Stage 3 should *demonstrate*
  consequences, not explain them in dialogue.
- The workbench is **portable** — when the player travels to space
  and to the alien planet, they take the workbench with them. This
  is a system the player owns, not a location they visit. Design
  the data model so "where this lives" is a runtime question, not
  a hardcoded scene reference.

### Ecology Substrate (EcologyEntity)

Carry-forward system at `src/renderer/game/systems/ecology/`. Owns
living things in the world — plants, animals, microbes — as
scene-independent typed instances with species ids, observation hooks,
foraging hooks, and relational tags sourced from `data/ecology.js`
(canonical: PLANT_ECOLOGY, PREDATOR_CHAINS, BIOMES, TIME_BEHAVIOR).
Per the Portability Principle below: scenes mount EcologyEntity at a
mount point, but the entity's state (and the procedural population
layer in Phase 6) is owned by save, not by scene.

Today: `data/ecology.js` defines plant↔animal relationships; the legacy
`populateWorld` in `ecologyEngine.js` consumes them in NeighborhoodScene
only. The substrate ports this into a portable carry-forward system per
the audit at
`.claude/bugs/2026-04-27-ecology-substrate-vs-static-layout-audit.md`
(Path B selected).

Scales to: Act 1 desert ecology (food-chain discovery, predator/prey
observation), Act 2 regional ecology (extraction-has-consequences,
seven Earth regions, depletion dynamics), Act 3 closed-loop ecology
(Stage-3 simulation biology consumes EcologyEntity as its progenitor;
alien species register through the same FLORA/FAUNA/PLANT_ECOLOGY
pattern with no act-specific carve-outs per §8.2).

Discipline: ecology relationships live in data, not hard-coded per
scene. Species registration is data-additive, not code-additive. No
scene imports inside the system module. No biome-string fragmentation
per §8.6 — use `getBiomeAt()`. Visual tokens come from data so the
licensed-asset import dispatch can swap tokens without code changes.

**Primitive declarations (per §8.1):**

- **Environmental primitives consulted:** biome (via `getBiomeAt()`),
  terrain (per §8.4), time-of-day (via `TIME_BEHAVIOR`).
- **Progression primitives updated:** observations (`state.observations`
  receives speciesId on observation); knowledge state when
  `knowledge-state-substrate.md` lands (deferred per §8.5; do not
  consume before).
- **Act 1 → Act 3 scaling:** Act 1 = single region; Act 2 = per-region
  ecology tables and depletion; Act 3 = same schema feeds Stage-3
  simulation biology.

See `src/renderer/game/systems/ecology/ecology-substrate.md` for the
full design document, public API, event model, save state, and open
questions. Paired with `src/renderer/game/systems/biology/biology-substrate.md`
in the same commit (the two systems share a Species concept and a
relational data model).

Detailed system specification: see
`src/renderer/game/systems/ecology/ecology-substrate.md`.

### Foraging / Inventory System

Today: collect plants, minerals, parts, useful materials.

Scales to: regional resource gathering, scientific sampling, trade
goods, space mission payload, alien sample analysis.

Discipline: inventory distinguishes raw materials, tested
materials, crafted parts, biological samples, knowledge unlocks.
These are distinct types with distinct interactions.

### Quest Engine

Today: organizes learning into goals. Supports local quests, multi-
step engineering quests, region unlock quests, NPC trust quests,
act-level milestones.

Scales to the seven linked build trials in §3.1, spacecraft module
tests, terraforming milestones and multi-region cooperation.

Discipline: quests refer to systems and data, not hard-coded scene
interactions. Observation gating must be implemented and respected
(currently broken — pending fix per
`.claude/bugs/2026-04-27-quest-engine-and-traversal.md`).

### Knowledge State System

Carry-forward progression primitive at
`src/renderer/game/systems/knowledgeState/`. Owns the three-state
Seen / Interacted / Understood model named in §8.5 across every
domain in the game — species, recipes, materials, languages, NPCs,
landmarks, scientific concepts, engineering principles, cultural
knowledge. Layers on top of `state.observations` and
`state.completedQuests` rather than replacing them; existing quest
gating continues to work, with `requiredKnowledge` available as an
opt-in step gate for new quest authoring.

Today: design document landed; substrate not yet implemented. The
existing `knowledgeSystem.js` + `data/knowledgeConcepts.js`
concept-unlock pair is the seed the substrate generalizes.

Scales to: Act 1 single-region domain coverage, Act 2 region-scoped
language and cultural entries (under the §2 cultural representation
rule), Act 3 alien-domain entries and Stage-3 simulation gating.

Discipline: knowledge state and discovery state are explicitly
distinct per §8.5; conflating them is a halt-and-surface trigger.
Single state authority (the substrate is the only writer of
`state.knowledge`); all entries are data-driven; cultural entries
require a human-authored design brief.

Detailed system specification: see
`src/renderer/game/systems/knowledgeState/knowledge-state-substrate.md`.

### Layout Editor

Developer-facing, not player-facing. Helps improve scenes visually
while preserving the Claude → Phaser → Claude workflow.

Discipline: the editor creates structured data. Opaque visual
edits that cannot be represented as data are forbidden.

### Audio / Character Speech System

Supports TTS-style character speech for accessibility, language
learning, and younger players.

Scales to: NPC spoken dialogue, bilingual lines, vocabulary
reinforcement, character personality, audio cues in puzzles, alien
sound design.

Discipline: spoken lines are generated from dialogue data, not
embedded in scene code. Per-language voice routing is configured
in `audioLanguageSystem.js`.

### Portability Principle

Carry-forward systems should be designed as **player-owned tools
that scenes host**, not as scene-attached content. The construction
system, the materials lab, the thermal rig, the chemistry lab, the
biology workbench, and the foraging/inventory system all eventually
travel with the player to space and to the alien planet.

This means: scene code mounts a system, but the system's state and
behavior do not depend on which scene mounted it. A bridge built
in Act 1 and a habitat built in Act 3 use the same construction
system. A material test on Earth copper and a material test on
alien obsidian use the same UTM rig.

Implementation discipline: separate system-state (what the player
owns) from scene-attachment (where they currently are). When a
proposed feature couples a system tightly to a specific scene, that
feature should halt-and-surface rather than ship.

### Vehicle Engineering Planner (v1.5)

Carry-forward, portable, **multi-tier** planner / lab system for the
Act 2 Vehicle Engineering Progression Ladder (Section 3): bike →
e-bike → motorcycle → car → boat → plane → spacecraft. One planner
serves every tier in ladder order; the tier is a data parameter, not
a separate system or scene-specific UI.

Scales to: bike upgrades (Act 1), e-bike batteries/motors,
motorcycle drivetrain/suspension, car chassis/cooling/range, boat
buoyancy/marine corrosion, plane aerodynamics/lightweight alloys,
and the spacecraft capstone (aerospace thermal protection,
propulsion, life support, and the modular subsystems and materials
certification in Section 3) at the end of Act 2.

Discipline: follow the UTM pattern. Tier definitions, modules,
material requirements, tests, and certification rules live in data.
No "for spacecraft only" or other act-/tier-specific branch
(§8.2). Scene code may mount the planner, but planner state belongs
to the player (Portability Principle). Spacecraft-tier content stays
gated until the late-Act-2 capstone. Art uses manifest/registry
slots (`hasArt`/`addArt`). The planner reads tiers only from the
canonical backbone in Section 3 (`milestones.js`, `progression.js`,
`milestoneEngine.js`, `ebikeParts.js`, `batteryParts.js`,
`factories.js`) and defines no parallel tier schema.

**Primitive declarations (per §8.1):**

- **Environmental primitives consulted:** biome and terrain of the
  hosting scene, read through the existing world-model queries (for
  example `getBiomeAt()`), never through a planner-owned copy.
- **Progression primitives updated:** milestone completion, phase
  progress (`currentPhase`), and unlock/era rewards owned by
  `milestones.js` and `milestoneEngine.js`; the planner keeps no
  separate progression record.
- **Act 1 → Act 3 scaling:** one planner serves bike upgrades in
  Act 1, every Act 2 ladder tier through the spacecraft capstone at
  the end of Act 2, and later carry-forward engineering, with the
  tier as a data parameter and no act-specific or tier-specific
  branch (§8.2).

---

## 5. Language & Geography Layer

Language and geography are gameplay systems, not flavor.

The world begins in Arizona, expands into other Earth regions,
and eventually leaves Earth. Each region has a biome, a resource
identity, a cultural identity, a language layer, and an
engineering reason to visit.

Regions are unlocked through a combination of:

- Quest completion
- Engineering readiness
- NPC trust
- Language/cultural access
- Transportation upgrades
- Map discovery

### What each build makes possible

The Earth regions follow the resource dependencies in `data/regions.js`.
The orbit row follows `data/milestones.js`. The partner assignments
are examples. Every first build must be possible with the resources
already available. Regional access can include
a partner workshop or arranged transit. Keep map discovery, trust
and language progress separate from access to a resource.

| Completed build | Access | What Zuzu and a partner do next |
|---|---|---|
| Bike · `ms_neighborhood_hero` and `ms_motion_basics` are related milestones | Sonoran Desert, available from the start | Compare Arizona copper with an insulator for the e-bike. Use a locally supplied pack for the first ride. |
| E-bike · `ms_ebike_complete` | Mexico & Andes | A battery technician shares two pack test records. Compare energy per unit mass for a longer hill route. Andean lithium supports later upgrades. |
| Motorcycle · `ms_motorcycle_complete` | Anatolian Plateau | A metalworker sends two frame sections. Compare their load traces and mass before choosing the car chassis. |
| Car · `ms_car_complete` | Zagros / Iranian Plateau | A workshop partner supplies alloy samples. Compare weathered fittings against fresh ones before choosing the boat hardware. |
| Boat · `ms_boat_complete` | Arabian Region and East African Savanna / Swahili Coast | One survey crew shares a heat log, another a coastal drift chart. Use both to plan a flight with cooling limits and crosswinds. |
| Plane · `ms_plane_complete` | Yunnan / Xishuangbanna | An electronics team helps compare two sensor packages for accuracy and power draw during the spacecraft's shadow trial. |
| Spacecraft · `ms_spacecraft_complete` | Orbit and the transition to Act 3 | Replay the orbital greenhouse record as a baseline for habitat trials under unfamiliar conditions. |

Give the partner a question and a reason to want the result back.
For example, match an approved material term on a sample tag to the
correct test record, then return the annotated graph so both workshops
can use it. Author names, dialogue and cultural details under §2.
These routes describe future play.

### Language as gameplay

- NPCs trust the player more when they learn greetings and
  respectful phrases.
- Shops offer better prices or rare items after language/culture
  quests.
- Technical recipes may require region-specific terms.
- Songs, stories, signs, diagrams, labels, and oral explanations
  are learning surfaces.
- Language learning is integrated into gameplay, not separated
  into flashcards.

### The committed seven-region/six-language coupling

Per `data/regions.js` and `data/languages.js`:

1. **Sonoran Desert / Arizona** — desert biome — English, Spanish,
   Arabic. Mariam introduces Modern Standard Arabic in Act 1 (§3).
   Spanish appears in approved neighborhood interactions. Concepts
   include desert ecology, copper, silica, bike repair, bridge
   construction and heat survival.

2. **Mexico & Andes** — highland biome — Quechua + Spanish.
   Concepts: silver, lithium brine, obsidian, high-altitude ecology,
   mountain agriculture, pre-Columbian engineering traditions
   (handled per the cultural representation rule in Section 2).

3. **Arabian Region** — desert biome — Arabic (Levantine + Classical).
   Concepts: gold, rock salt, phosphate, frankincense resin, oasis
   ecology, classical chemistry/alchemy heritage, navigation traditions.

4. **Anatolian Plateau** — steppe biome — Turkish. Concepts: iron,
   copper, boron, marble, steppe ecology, classical metallurgy.

5. **Zagros / Iranian Plateau** — mountain steppe biome — Kurdish +
   Persian. Concepts: copper, zinc, lead, turquoise, lapis lazuli,
   highland ecology, gemstone chemistry.

6. **East African Savanna / Swahili Coast** — savanna biome —
   Swahili. Concepts: iron, gold, tanzanite, garnet, savanna
   ecology, coastal trade traditions, ironworking heritage.

7. **Yunnan / Xishuangbanna** — subtropical highland biome —
   Mandarin. Concepts: iron, tungsten, rare earths, jade, coal,
   subtropical ecology, traditional medicine, complex highland
   geography.

(Regions 1–7 are committed. `data/regions.js` lists Pakistan and
Malay Archipelago as future expansion possibilities; these are
canon-eligible but require human-authored cultural content before
inclusion in committed gameplay.)

**Act 2 travel and region order (v1.5):** regions become reachable
as Zuzu climbs the Act 2 Vehicle Engineering Progression Ladder
(Section 3), and the player travels into full playable regional
scenes operated from global map nodes. **Mexico & Andes** is the
first Act 2 region, gated on an approved human cultural brief under
the §2 cultural representation rule.

**Canonical Region ID table (repo gap audit, v1.5).** The three
region registries use different ids for the same regions. This
table records the mapping; it does not rename any id. Until code
alignment lands, `regions.js` ids are the canonical region ids,
and the other columns are aliases that must be mapped explicitly,
never guessed.

| Region (Section 3) | `data/regions.js` (canonical) | `data/languages.js` | `data/worldMapData.js` | Status |
|---|---|---|---|---|
| Sonoran Desert (starting region) | `arizona` | (not listed) | `arizona_desert`, `mountain_range` | committed |
| Mexico & Andes | `andes` | `andes` | `wider_earth` (single gate) | committed; first Act 2 region; gated on an approved human cultural brief |
| Arabian Region | `arabian` | `levant` | — | committed |
| Anatolian Plateau | `turkish` | `anatolia` | — | committed |
| Zagros / Iranian Plateau | `persian` | `zagros` | — | committed |
| East African Savanna / Swahili Coast | `swahili` | `swahili_coast` | — | committed |
| Yunnan / Xishuangbanna | `chinese` | `yunnan` | — | committed |
| Pakistan | `pakistan` | (omitted) | (omitted) | **quarantined**: blocked without an approved human cultural brief |
| Malay Archipelago | `malay` | (omitted) | (omitted) | **quarantined**: blocked without an approved human cultural brief |

`pakistan` and `malay` stay quarantined: they must not be exposed
through Act 2 unlocks, map nodes, discovery unlocks, or mining
tables until a human-authored cultural brief is approved. Known
data mismatches, recorded and not changed here: `regions.js` marks
`chinese` and `malay` as `BIOME.UNKNOWN` and `swahili` as
`BIOME.WATER`, while Section 3 lists Yunnan as subtropical highland
and the Swahili Coast as savanna; `data/languageQuests.js` carries
Quechua (`qu_*`) entries for `andes` but no Spanish entries, while
Section 3 lists Quechua + Spanish. Existing regional language data
in `languages.js` and `languageQuests.js` has no recorded human
cultural brief, so it stays gated by the §2 cultural rule.

### Act 3 language decision (pending)

Two coherent options:

- **Option A — Alien Semiotics:** the alien planet has its own
  symbolic/environmental language. The player decodes patterns in
  light, chemistry, terrain, microbial growth, or AI signals. Fits
  the "language as system" theme. More ambitious. Requires the
  audio/dialogue/language systems to support non-text symbolic
  communication.

- **Option B — Human Multilingual Continuity:** the alien planet is
  explored by a multilingual human/AI crew, and Earth languages
  continue to matter for teamwork, memory, culture, and mission
  logs. Simpler. The existing language system carries forward
  unchanged.

This decision affects how the language and dialogue systems are
architected *now*, not in Act 3. Flagged as a high-priority
decision in Section 6.

---

## 6. Open Design Questions

These are not blockers. They are honest unknowns that should guide
future design sessions. Bigger this section, more honest the
document.

### Architectural / High Priority

- **Act 3 language decision** (Option A vs B). Affects language
  system architecture *now*, not later.
- **Biology workbench Stage 2 unlock trigger.** Quest-gated?
  Act-gated? Skill-demonstration? Affects whether Stage 1 design
  needs to anticipate Stage 2 surfacing.
  Status: Refined in biology-substrate.md §15.1 (still open;
  proposed default: quest-gated, narratively appearing at Act 2
  transition when parametric work is needed for a spacecraft
  life-support module or greenhouse — blocks Stage 2
  implementation, not Stage 1).
- **Engineered-organism consequence model.** If consequences
  propagate beyond the simulator (escape, displacement, ecosystem
  damage), this needs simulation-tick architecture in the engine.
  Decision deferred but should be made before Stage 3 design.
  Status: Refined in biology-substrate.md §9 (still open; three
  models surfaced — Model A pure simulator, Model B soft
  consequence, Model C hard in-world propagation; recommended
  default Model A for Phase 3 implementation; flag for user
  decision before Stage 3 is built).
- **Portability mechanism for carry-forward systems.** Is "take
  the workbench with you" a literal inventory item? A permanent
  unlock? Part of the ship? Affects how every carry-forward system
  is architected from Act 1 onward.
  Status: Refined in biology-substrate.md §7 and §15.7 (still
  open; proposed default: permanent unlock that travels implicitly
  once narratively introduced — affects scene-mount UX, not
  substrate architecture).
- **Knowledge State System data model.** Three-state Seen /
  Interacted / Understood per §8.5. How are entries shaped, what
  domains are covered, how does the substrate coexist with
  `state.observations` and `state.completedQuests`?
  Status: Refined in knowledge-state-substrate.md §3 (entry model)
  and §13 (10 sub-questions still open — replace-vs-layer,
  granularity, mastery score, forgetting, wrong/corrected
  knowledge, region scoping, per-domain vs unified data, Stage 3
  engineered-organism entries, cultural representation encoding,
  cross-cutting bridges). Substrate document landed; §8.5 gating
  clause discharges only when implementation ships.

### Act Structure

- How much field time does Zuzu spend in each of the six partner
  regions compared with the home garage?
- Does the player physically travel to each region, or access some
  through map/mission nodes?
  Status (v1.5, Dr. Yazan, Dec 24, 2026): RESOLVED — both. The
  player travels into full playable regional scenes and operates
  from global map nodes.
- Is the spacecraft built in one central garage/hangar, or
  assembled across multiple regions?
- Which spacecraft module teams can Zuzu work with in parallel
  before the integrated flight rehearsal?
- Does Act 3 involve one alien planet, multiple planets, or one
  planet with multiple biomes?
- Is Act 3 mostly quest-driven, sandbox, or hybrid?
- **Act-to-act transition mechanics:** narrative cutscene? Natural
  expansion? Mentor-told? "Act 2" screen?

### Biology Workbench

- Does biology start in Act 1 with plants/medicine, Act 2 with
  greenhouse/life support, or both?
  Status: Refined in biology-substrate.md §2 (Stage 1 Recipe
  Biology introduced Act 1 with plants/medicine; Stage 2
  Parametric Biology unlocks Act 2 with greenhouse/life-support
  framing).
- How much genetic engineering is appropriate for the target age?
  Status: Refined in biology-substrate.md §15.5 (proposed default:
  5 visible parameter dimensions at first Stage 2 unlock,
  4 advanced dimensions through progression; "realistic genetic
  engineering simulation" remains explicitly out-of-scope per §14
  and arc.md §7).
- Do engineered organisms have consequences immediately, or only
  in Act 3?
  Status: Refined in biology-substrate.md §9 (Stage 3-only by
  design; Phase-3 default Model A is in-silico-only;
  cross-references the high-priority "Engineered-organism
  consequence model" question above).
- Can the player accidentally damage an ecosystem? If yes, is the
  consequence reversible?
  Status: Refined in biology-substrate.md §9 (Model C "hard
  consequence" requires reversibility tooling per arc.md §3 Act 3
  "risk, containment, reversibility"; still open).
- How to teach ethics without becoming preachy?
  Status: Refined in biology-substrate.md §10 ("Ethics is
  gameplay, not lecture" — Stage 3 simulator demonstrates
  consequences via graphed time-series; failure-as-curriculum;
  NPC dialog acknowledges outcomes but does not deliver morals).

### Material Science

- How detailed should material properties be?
- Should UTM testing show real stress-strain curves or simplified
  visual bars?
- Should fatigue testing be introduced?
- Should corrosion be a property?
- Should cost/availability matter?
- Should materials have cultural/trade value separate from
  engineering value?
- How are alien materials tested without overwhelming the player?

### Bridge / Construction

- Which later bridge projects warrant a full construction scene
  beyond reusing load tests in the car and spacecraft?
- Should the player manually place beams and supports?
- Should the bridge fail visibly if poorly designed?
- Should the system validate using simplified physics or rule-
  based checks?
- Should different biomes require different bridge logic — heat,
  ice, wind, corrosion, low gravity?

### Geography

- How does fog-of-war/discovery work on the global map?
- Does each region require language proficiency to enter?
- Which partner routes use arranged transit, and which does Zuzu
  open by demonstrating a vehicle on a local route?

### Language

- How much vocabulary is enough to unlock a region?
- Is language mastery required or optional?
- Does pronunciation matter if speech recognition is not available?
- Does TTS speak each language?
- Are translations always visible, or unlocked gradually?
- After Mariam introduces Arabic in Act 1, how much freedom should
  the player have to choose the order of later language encounters?

### Spacecraft

- What type of spacecraft: rocket, spaceplane, modular capsule, or
  fictional educational craft?
- How realistic should propulsion be?
- Which properties should the simulated propellant cards display?
- How should the player review linked module tests when a design
  change affects more than one subsystem?
- Which visual details of Zuzu's first bike should reappear on the
  craft alongside the recorder and the chain diagram?

### Educational Weird-Zones

These topics fit the design philosophy but are not yet integrated:

- **Möbius cave:** topology, orientation, non-intuitive geometry.
- **Non-Newtonian zone:** viscosity, shear-thickening fluids,
  strange movement.
- **Invisible map / discovery fog:** observation, mapping,
  inference.
- **Sound/frequency mechanics:** resonance, waveforms,
  communication.
- **GPS map without terrain:** terrain-aware mapping as a design
  requirement.
- **Civilizations-style discovery:** are unexplored regions
  visually hidden, blurred, or symbolically unknown?

**Rule:** use the UTM approach for all of these. Do not add the
topic as trivia. Turn it into a tool, puzzle, test rig, or
environmental mechanic that solves a real gameplay problem. If a
proposed weird-zone cannot be expressed as such a mechanic, it
shouldn't ship.

---

## 7. Out of Scope

These are intentionally out of scope unless explicitly re-opened.

- Cross-pillar feature work between the game and the
  Discovery/Building/Safe-Search pillars without explicit
  human-authored design briefs (see Context section).
- Multiplayer or online co-op.
- Combat as a primary mechanic.
- Boss fights as the main progression model.
- Microtransactions.
- Gambling mechanics.
- Real-time twitch difficulty as the main challenge.
- Fully realistic orbital mechanics.
- Fully realistic genetic engineering simulation.
- Procedural generation as the primary world-building method.
- Adult grimdark survival tone.
- Extractive colonial "conquer the planet" framing.
- Language as isolated flashcards only.
- One-off educational minigames that do not connect to the core
  systems.
- Scene-specific hacks that prevent Claude ↔ Phaser ↔ Claude
  iteration.
- Opaque visual edits that cannot be represented as structured
  data.
- Cultural content (indigenous, religious, marginalized) generated
  without a human-authored design brief.

---

## 8. World Model Alignment Layer

The carry-forward systems described in Section 4 (Construction, UTM,
Thermal Rig, Chemistry Lab, Inventory, Quest Engine) operate over a
shared world model. As more systems land — terrain, biomes, discovery
state, landmarks, knowledge state — the binding between systems and
world becomes load-bearing. The rules below are non-negotiable: agents
that violate them must halt-and-surface rather than improvise.

### 8.1 Primitive declarations on every carry-forward system

Future dispatch prompts that create or modify a carry-forward system
must explicitly declare:

- Which environmental primitives the system consults (biome, terrain).
- Which progression primitives the system updates (discovery state,
  knowledge state, landmarks).
- How the system scales Act 1 → Act 3 without diverging across acts.

Agents that don't declare these halt-and-surface, not improvise.

### 8.2 No act-specific carve-outs

A "for Act 3 only" branch in a portable system is an explicit
halt-and-surface trigger. The acts are layers of capability over one
continuous world, not separate games.

### 8.3 No biomes or landmarks without an educational domain

Visual-variety-only additions halt-and-surface. Each biome carries a
primary curriculum domain (desert → heat / water / silica; savanna →
ecology / ironworking; subtropical highland → traditional medicine +
rare earths; etc.). Each landmark anchors a system or concept (broken
bridge → structural engineering; mine → metallurgy; greenhouse →
biology workbench; observatory → spaceflight).

### 8.4 Terrain is a constraint engine, not decoration

Future construction / movement / foraging / UTM agents must consult
terrain (sand → unstable foundations; rock → strong anchors; ice →
brittle; volcanic → thermal damage). Terrain-blind systems
halt-and-surface.

### 8.5 Knowledge State System is unbuilt and gated

A three-state model — Seen / Interacted / Understood — is to be
declared in a future `knowledge-state-substrate.md` design document.
NO system may consume knowledge-state queries before that design doc
lands. If a quest / crafting / dialog agent needs "does the player
understand X?" the dispatch must halt-and-surface for the design-doc
work first.

**Status (2026-04-28):** the design document has landed at
`src/renderer/game/systems/knowledgeState/knowledge-state-substrate.md`.
See its §6 (world-model primitive integration) for the bridge contract
between discovery state (geographic) and knowledge state (conceptual),
and §8 (bridge contracts) for ecology, biology, quest engine, and
materials lab integration. The §8.5 gating clause itself remains in
force until implementation ships — substrate exists, no system yet
consumes its query API.

**Reconciliation note (v1.5, repo gap audit):** the implementation
`src/renderer/game/systems/knowledgeState/index.js` **is already
built** in the repository. It provides the Seen / Interacted /
Understood model (`markKnowledge`, `knowledgeLevel`,
`hasKnowledge`) and a `requiresDesignBrief` guard for `cultural:`
knowledge ids, and `systems/interactionManager.js` imports it. The
statement above that "no system yet consumes its query API" is
therefore out of date for that caller; the legacy
`systems/knowledgeSystem.js` is still used by `GameContainer.jsx`.
The wording above is kept verbatim; this note only records the
current repository state.

Discovery state (geographic) and knowledge state (conceptual) are
explicitly distinct data models with distinct query APIs — conflating
them is a halt-and-surface trigger.

### 8.6 Primitive fragmentation is CRITICAL, not MEDIUM

Reviewers checking scope should treat any bypass of world-model
primitives as a CRITICAL violation. Systems that fragment primitives
(reading biome from a hardcoded fallback string instead of the
classifier; storing a parallel discovery set; adding a landmark by
free-floating sprite scatter) are added to Section 7's out-of-scope
list.

### Audit implication for already-shipped systems

The carry-forward systems already shipped likely don't yet declare
their primitive interactions explicitly. This is a known gap, not a
regression — future modifications to those systems should add the
declaration as part of the work, not as a separate audit sweep.

### System integration declarations in shipped substrates

The three substrate design documents shipped to date each declare
their primitive integration explicitly per §8.1, satisfying the rule
above for the systems they cover:

- `src/renderer/game/systems/ecology/ecology-substrate.md` §6.
- `src/renderer/game/systems/biology/biology-substrate.md` §6.
- `src/renderer/game/systems/knowledgeState/knowledge-state-substrate.md` §6.

Future carry-forward substrate documents must include an equivalent
"World-model primitive integration" section.

---

## Document History

- v1.0 — 2026-04-27 — initial draft
- v1.1 — 2026-04-27 — committed regions/languages reconciled with
  shipped data; biology workbench section expanded using UTM
  pattern; cultural representation rule promoted; architectural
  discipline subsection added; meta sections (How to Use, Document
  History) added.
- v1.2 — 2026-04-27 — BikeBrowser+ four-pillar Context section
  added at top; cross-pillar opportunities documented as out-of-
  scope-for-now; portability principle added to carry-forward
  systems with workbench portability noted explicitly; portability
  mechanism added to high-priority open questions; cross-pillar
  scope rule added to Section 7.
- v1.3 — 2026-04-27 — Section 8 World Model Alignment Layer added,
  promoted from orchestrator memory; primitive declarations + no
  act-specific carve-outs + no biomes/landmarks without educational
  domain + terrain-as-constraint + Knowledge State System gated +
  primitive fragmentation = CRITICAL all formalized in the document.
- v1.4 — 2026-04-28 — three substrate design documents now shipped
  and referenced: `ecology-substrate.md` (commit 784e180),
  `biology-substrate.md` (commit 784e180), and
  `knowledge-state-substrate.md` (commit 9bc7f5f). Section 4 gains
  a Knowledge State System subsection and explicit
  "Detailed system specification" pointers on Ecology Substrate
  and Biology Workbench; Section 6 marks open questions refined by
  the substrates with status lines (Stage 2 unlock trigger,
  engineered-organism consequence model, portability mechanism,
  Knowledge State System data model, plus five Biology Workbench
  sub-questions); Section 8.5 records that the knowledge-state
  design doc has landed and references its §6 bridge contract; a
  closing "System integration declarations in shipped substrates"
  note in Section 8 records that the three substrates each declare
  their primitive integration per §8.1. Existing arc.md prose is
  preserved verbatim except for these additive references and
  status markers.
- v1.5 — 2026-12-24 — Added the seven vehicle builds in §3.1,
  with character roles, hands-on experiments and proving runs.
  Aligned the acts, regional work and open questions with that
  order. Recorded remaining game-data differences in §4.
- v1.5 — 2026-12-24 — codifies Dr. Yazan Al-Hasan's December 24,
  2026 Act 2 ruling. Section 3 gains the "Act 2 Vehicle Engineering
  Progression Ladder" subsection: bike (Act 1) → e-bike →
  motorcycle → car → boat → plane → spacecraft, with the spacecraft
  as the capstone at the very end of Act 2 leading into Act 3; each
  tier's engineering discipline and how it unlocks travel to further
  Earth regions; the portable multi-tier Vehicle Engineering Planner
  serving every tier in order with zero act-specific carve-outs
  (§8.2); regional travel into full playable regional scenes plus
  global map nodes; Mexico & Andes as the first Act 2 region, gated
  on an approved human cultural brief (Pakistan and Malay
  Archipelago remain blocked without one); and the unlock of the
  four Act 2 biology quests (`extract_dna`,
  `understand_expression`, `engineer_bacteria`,
  `bio_battery_integration`) in Act 2 with Act 1 unchanged.
  Section 4 gains a "Vehicle Engineering Planner" subsection and a
  v1.5 note on the Stage 2 biology unlock; Section 5 records the
  Act 2 travel and region order; Section 6 marks three Act
  Structure/Geography questions resolved. Existing arc.md prose,
  including §2, §4 Architectural Discipline, §7, and §8, is
  preserved verbatim except for these additive references and
  status markers.
  Reconciliation addendum (same date): the ladder is mapped 1:1 to
  the existing backbone in `src/renderer/game/data/milestones.js`
  (`PHASE_NAMES` Phases 1–10), with `progression.js`,
  `ebikeParts.js`, `batteryParts.js`, `factories.js`,
  `discoveryUnlocks.js`, and
  `src/renderer/game/systems/milestoneEngine.js` named as the single
  source of truth; parallel or duplicate tier schemas are forbidden.
  The `progression.js` ordering inconsistency (`era_2_boats` before
  `era_3_ebikes`) and its raw emoji `icon` fields are recorded for
  fix in Work Board Card #66 (Draft PR #39). Review notes folded in:
  a §8.1 primitive declaration for the planner, the Act 2 heading
  clarification that the spacecraft is the Act 2 capstone, the
  Mexico & Andes grammar fix, and the open tier-to-region
  reachability note for Mexico & Andes.  Repo gap audit addendum (same date, merged with `main`
  `63b95522`, Dr. Yazan Al-Hasan's seven engineering builds): the
  tier-to-region note now points to Section 5 "What each build
  makes possible" (e-bike opens Mexico & Andes). Records the
  competing progression vocabularies in `saveSystem.js` (`chapter`)
  and `questBoard.js` (quest tiers) as subordinate to
  `milestones.js`; lists the already-built Act 2 engineering
  modules to reuse; designates canonical versus legacy knowledge,
  biology, and ecology stacks; adds a canonical Region ID table
  across `regions.js`, `languages.js`, and `worldMapData.js` that
  quarantines `pakistan` and `malay`; and adds a §8.5
  reconciliation note that `systems/knowledgeState/index.js` is
  already built. Section 6 conflict points were resolved in favor
  of the `main` wording.
