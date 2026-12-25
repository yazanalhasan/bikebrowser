# Dialogue and characters (card #524, DLG-0)

Owner of this file: `bikebrowser-npc-story`. Docs only. Inventory taken at `df4dc436`.
Paths below are under `src/renderer/game/` unless they start with another folder.

## 1. How a line gets spoken

There are no recorded voice files. Every voice is the browser's text to speech.

| Path | What it reads | Used in the game? |
|---|---|---|
| `GameContainer.jsx:1280-1305` | the dialog box (`dialogEvent`), with "Option N:" added for choices | yes, main path |
| `GameContainer.jsx:885-892` | the Physics Challenge popup and its choices | yes |
| `GameContainer.jsx:2236` (🔊) | the last text that was spoken (`services/npcSpeech.js:272`) | yes |
| `accessibility/speechEngine.js:8` | letters and words | learning pages only, not the game |
| `systems/audioLanguageSystem.js:62` | vocabulary syllables | no importer found |
| `systems/languageCoachAssistant.js:294` | `speakTerm`, `speakTermSlow` | no importer found |

Also not reached: `data/dialogueTemplates.js` (no importer), `data/npcDialogueTemplates.js` (only through `services/npcAiClient.js`, of which the game imports only `clearDialogueCache`).

Speech settings: on by default, auto-speak on. A dialog with choices is read even when auto-speak is off (`GameContainer.jsx:1297`). The same text twice in a row is not read again (`GameContainer.jsx:1291`).

Not spoken at all: toasts, signs and labels drawn in the canvas, and the battery and e-bike bench screens (they only clear the dialog: `scenes/BatteryPackScene.js:91`, `scenes/EbikeBenchScene.js:83`).

## 2. Character sheets

"Voice now" is what the code does today. "Voice wanted" is the writing and casting intent for engine and audio; it is not built.

### Narrator ("Zuzu's notebook")
- Code name: `NARRATOR`, `systems/questDialog.js:19`.
- Who: Zuzu's own notebook. It holds objectives, locked-door notes and wrap-ups that would sound wrong from a person.
- Says: what to do next, where to go, why something is locked, what happened.
- Never: speaks as a neighbor, praises in the first person, or welcomes.
- Style: short, present tense, one instruction at a time.
- Voice now: system default (same as Zuzu). Voice wanted: the same voice, a little slower, so it reads as notes.

### Zuzu (engineering)
- Who: the player. A boy who loves fixing bikes; Jamilla is his older sister.
- Arc: bike, e-bike, then bigger vehicles (`arc.md` section 3.1).
- Speaks as `Zuzu` (observations, reactions) and `Zuzu (thinking)` (quiz questions).
- Style: first person, curious, concrete. Names the thing, then the idea ("The tire lever slips under the bead").
- Never: lectures, or explains something he has not yet seen in play.
- Voice now: system default (`services/npcSpeech.js:81`, owner requirement).

### Jamilla (husbandry and biology)
- Profile `data/npcProfiles.js`, lines `data/companions.js:66`.
- Who: Zuzu's older sister. She walks with him, gives the plant and living-world quests, and will lead the husbandry arm.
- Style: bright, big-sister, short clear sentences. Shows the living thing first, says one thing, lets him try.
- Language: English plus only the Arabic words Mariam has already taught. No Spanish.
- Never: introduces a new Arabic word, states an age or last name, or speaks for the parents.
- Voice now: system default. The profile asks for rate 1.0, pitch 1.2, female; none of that is applied.

### Mrs. Ramirez
- Neighbor and experienced cyclist. Warm, patient, like a kind aunt. Practical and hands-on.
- Quests: flat tire, the heat failure, the desert coating; runs the thermal lab.
- Patient in Jamilla's quests Desert Healer and Desert Infection.
- Voice now: female if the system has one, default rate and pitch.

### Mr. Chen
- Retired engineer. Thoughtful; asks "why"; quiet pride ("I knew you could figure it out").
- Quests: chain, bridge, lake raft, engine cleaning, composite, living fluid and others.
- Runs the Materials Lab. Voice now: male if the system has one.

### Mariam
- First-generation American, born on this street, mixed Levantine family. First to speak Arabic with Zuzu (Modern Standard in Act 1).
- One idea per line, a little teasing, never lecturing. Offers two neighborhood Spanish words as street words, not her family's language.
- Her approved lines are fixed wording: `systems/languageLayer.js:55-100`. Do not rewrite them without owner approval.
- Voice now: system default.

### Other desert neighbors

| Name | Role and style | Where | Voice now |
|---|---|---|---|
| Ranger Nita | naturalist; observation first, "good eye" | Foraging Grounds | system default (mapping misses her) |
| Old Miner Pete | gruff but kind, shows by doing | Copper Mine | system default (mapping misses him) |
| Dr. Maya | river biologist; precise, evidence first | Salt River | system default (mapping misses her) |

### Andes (Altiplano) speakers

There is **no named person** in the Andes slice (`data/altiplano.js:11-14`): `arc.md` defines none. The speakers are signs and windows, all read in the default voice.

| Speaker | What it is | Tone | Lines |
|---|---|---|---|
| Region guide post | arrival information | plain, factual | `data/altiplano.js:221`, `systems/altiplanoFlow.js:64` |
| Courtesy board | teaches Spanish and Quechua phrases | respectful, gives sound and meaning | `systems/altiplanoFlow.js:71-100` |
| Cooperative gate, Weigh house, Records window | polite-phrase moments and test records | patient, never scolds | `systems/altiplanoFlow.js:101-204` |
| Cooperative | answers after a phrase | welcoming | `systems/altiplanoFlow.js:129` |
| Trade counter | battery sleeve sale or loan | friendly, fair | `systems/altiplanoFlow.js:205` |
| Route board, Your e-bike | ride planning and results | numbers first | `systems/altiplanoFlow.js:230-326` |
| Brine pond, Silver Ore, Quinoa | resources | careful, take a little | `systems/altiplanoFlow.js:327-352` |

Named Andes guides are planned separately (cards #258, #509). Quechua lines stay flagged `needsNativeReview` until a speaker checks them.

Small system speakers: `Lab` and `Lab Notes` (lab rigs), `Guide` (explainer fallback).

## 3. Inventory: who says what, where, how often

"Each press" means every time the child uses that person or thing.

### Once

| Line | Where | How often |
|---|---|---|
| Garage welcome (Zuzu) | `scenes/ZuzuGarageScene.js:1009` | once per save (`systems/garageWelcome.js`) |
| Materials Lab welcome (Mr. Chen) | `scenes/MaterialLabScene.js:800` | once per save (`scenes/LabRigBase.js:1431`) |
| Thermal lab welcome (Mrs. Ramirez) | `scenes/ThermalRigScene.js:383` | once per save |
| End of Act 1 (Zuzu) | `GameContainer.jsx:699` | once, kept across scene changes |
| New place discovered (Zuzu) | `scenes/WorldMapScene.js:1620` | once per place |
| Hazard protected / first hit (Narrator) | `systems/obstacleSystem.js:200`, `:222` | once per page load, not per save |

### Street (`scenes/StreetBlockScene.js`)

| Speaker | Line(s) | At | How often |
|---|---|---|---|
| Mariam | word card, English line or street word | 897 | each press, in a fixed round |
| Neighbor | quest offer | 976, 1048 (`systems/questDialog.js:265`) | each press until accepted; a declined switch is not re-asked |
| Neighbor | "Take your time..." / "I don't have anything new" | 990 | each press while another quest runs |
| Neighbor | "Back to it, then." + step | 1009 | on resume |
| Neighbor | three idle lines | 1031-1038 | each press; changes only when a quest is completed |
| Zuzu | Mrs. Ramirez's bike states | 1076-1205 | each press |
| Mr. Chen / Zuzu | chain job and motor cleaning | 1222-1335 | per repair step |
| Zuzu | "Bike GPS is off..." | 376 | each press on that quest step |

### Jamilla (`scenes/LocalSceneBase.js:353-424`)

| Line | At | How often |
|---|---|---|
| greeting and three word lines | `data/companions.js:71-90` | each press; word lines only after practice |
| "We're working on <quest> right now, Zuzu." + hint | `data/companions.js:149` | each press while another quest runs |
| "Nice job finishing <quest>..." | `data/companions.js:167` | each press between quests |
| quest offer, step, "Back to it, then." | `scenes/LocalSceneBase.js:373-414` | each press; an offer is not repeated on the very next press |

### Side-quest givers

| Speaker | Offer and all-done lines | How often |
|---|---|---|
| Ranger Nita | `scenes/DesertForagingScene.js:185-202` | each press; the welcome repeats until accepted |
| Old Miner Pete | `scenes/CopperMineScene.js:295-311` | same |
| Dr. Maya | `scenes/SaltRiverScene.js:265-280` | same |

Challenge boxes (Narrator, `scenes/BaseSubScene.js:379-475`): Copper Mine `:215,:232,:249`; Foraging `:133,:150,:167`; Salt River `:213,:230,:247`. Read on each press; solved ones give "You already worked this one out".

### Labs

| Speaker | Line | At |
|---|---|---|
| Mr. Chen | per-test progress, all-three result | `scenes/MaterialLabScene.js:778-799` |
| Lab Notes | density note | `scenes/MaterialLabScene.js:1225` |
| Mrs. Ramirez | progress and completion | `scenes/ThermalRigScene.js:362-382` |
| Narrator | lab doors: missing samples / locked | `scenes/ZuzuGarageScene.js:692`, `:742` |

### Dry Wash and Lake Edge

| Speaker | Line | At | How often |
|---|---|---|---|
| Mr. Chen | basin, bridge and material talk | `scenes/DryWashScene.js:1521-1580` | each press, by quest state |
| Mr. Chen | bridge holds / fails | `data/blueprints/bridgeBlueprint.js:73`, `scenes/DryWashScene.js:1357` | each build |
| Zuzu | Living Basin observations | `scenes/DryWashScene.js:540-610` | each press / each discovery |
| Zuzu / Mr. Chen | raft dock, memory water | `scenes/LakeEdgeScene.js:161-245` | each press on that step |

### Looking at things (Zuzu, each press)

| Scene | Lines at |
|---|---|
| Garage | workbench `ZuzuGarageScene.js:406-636`, bike `:841`, notebook `:873` |
| Community Pool | `CommunityPoolScene.js:129`, `:167`, lesson `:145` |
| Desert Trail | `DesertTrailScene.js:132`, `:147`, `:162` |
| Dog Park | `DogParkScene.js:213`, lessons `:228`, `:250` |
| Sports Fields | `SportsFieldsScene.js:135`, `:161` |
| Mountain | `MountainScene.js:188-230`, lesson `:155` |
| Lake Edge | seashell `LakeEdgeScene.js:294`, lessons `:250`, `:272` |
| Copper Mine | sample note `CopperMineScene.js:283` |
| Any foraging scene | `systems/foragingScenery.js:314`, `:340` |
| Tools, crafting, language practice | `systems/interactionManager.js:113-200` |
| World map | travel `WorldMapScene.js:1438`, `:1449`; lock hint `:1511` |
| Locked area | `systems/sceneTransition.js:40` |

(All paths in this table are under `scenes/` unless shown.)

### Obstacles (Narrator)

Messages are in `data/obstacles.js:52-341`; shown by `systems/obstacleSystem.js:200-370`. Gate and puzzle messages play on each press. The dirty-water puzzle has a teacher's own lines (`data/obstacles.js:206-222`).

### Quiz and feedback

A current quiz step is opened by four writers: `GameContainer.jsx:1039`, `scenes/LocalSceneBase.js:558` and `:720`, and the garage workbench (`scenes/ZuzuGarageScene.js:406`, `:502`). It is read once per appearance and again after each scene change until answered. "Correct!" and "Not quite" feedback and hints are shown but not read.

Main-quest and side-quest step lines are in the appendix.

## 4. Repeats, overlaps and speech faults

Cards: D1 #529, D2 #530, D3 #531, D4 #532, D5 #533. "Seen" = observed in the running game. "Read" = from the code, not run.

| # | Problem | Evidence | Proof |
|---|---|---|---|
| D1 (#529) | Speech continues after **Continue** closes a dialog, after a scene change and after Exit. Only **Close**, New Game, the voice-off button and the physics popup cancel it. | `GameContainer.jsx:1262-1266`, `:1269-1276`; `scenes/LocalSceneBase.js:481`; `GameContainer.jsx:907-915`, `:2198` | Continue: seen. Scene change and Exit: read |
| D2 (#530) | Named characters get the default voice (Mariam, Jamilla, Pete, Nita, Maya); no profile rate or pitch is ever used. The "male" name hint also matches "female". | `services/npcSpeech.js:80-87`, `:105-112`; `GameContainer.jsx:264-276`, `:1294-1303` | read |
| D3 (#531) | Wrong-answer feedback, hints and "Correct!" are never read aloud. A retry has the same text, so nothing is read. | `GameContainer.jsx:1285-1291`; `scenes/LocalSceneBase.js:208-211`, `:279` | read |
| D4 (#532) | The 🔊 button reads the last *spoken* line, not the line on screen (auto-speak off, or a repeated line). | `services/npcSpeech.js:272-278`; `GameContainer.jsx:2236` | read |
| D5 (#533) | The chain-repair result line is replaced after 650 ms, cutting off text and voice. | `scenes/StreetBlockScene.js:1329-1339` | read |

Smaller repeats, no card (writing changes for a later slice):
- Side-quest welcomes ("Welcome to the Sonoran Foraging Grounds! I'm Ranger Nita...", "Hi there! I'm Dr. Maya...") replay on every press until the quest is accepted.
- The Living Basin "Found it!" sentence is written twice: `scenes/DryWashScene.js:550` and `:580`.
- Mariam's word cards say the word twice in a row ("Marhaba" then "Marhaba means hello"), and the Arabic script is sent to an English voice (`scenes/StreetBlockScene.js:870-876`). Needs a listening check.
- Idle and "take your time" lines repeat word for word.

### The garage welcome the owner still hears

Every way it can be heard:

1. First garage visit on a save: `scenes/ZuzuGarageScene.js:1004-1014`. Intended.
2. **Still playing after Continue** (D1). The welcome is the longest opening line, so it carries on while the child walks out. This is the most likely cause.
3. Still playing after leaving the game with Exit (D1).
4. The 🔊 button, if nothing else has been spoken since (D4).
5. A new adventure, or cleared browser storage: a new save is welcomed again. Intended.
6. A save that lost `hasSeenOnboarding`, after a page reload. The in-memory guard lasts only for one page load. No path that drops the flag was found.

Which of these the owner hears is not confirmed. A retest after D1 is fixed will tell.

## 5. Writing rules for new lines

- Text for a 9-year-old: one idea per line, plain words.
- Say a welcome once. A repeat press gets a shorter line.
- One speaker at a time; never start a new line before the child can read the last.
- Culture policy #111 and rulings #391-#394: local names, no colonial or racist framing.
- Real people need an opened source and a why-note (#368 item 6). `toxic_knowledge` names Paracelsus (`data/quests.js:978`); its source note is still to be written.

## Appendix: quest step lines (generated)

"Giver" means the quest giver speaks if standing there and not named in the text; otherwise the notebook. Frequency: shown when the step is reached and again on each press of the giver. Quiz steps reopen until answered. `explainer` steps open an overlay and are not read.

### Main quests (`data/quests.js`)

**Fix Mrs. Ramirez's Flat Tire** (`flat_tire_repair`, giver `mrs_ramirez`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 31 | talk | dialogue | Giver | Oh hi Zuzu! My bike tire went completely flat overnight. I don't know what happened — c... |
| 38 | inspect | inspect | Giver | Look closely at the tire. You can see a small nail stuck in it! That's what caused the ... |
| 45 | reading | explainer | (overlay) | Let's look closely at the tire and fix it together. |
| 57 | use_lever | use_item | Giver | Use the tire lever to carefully remove the tire from the rim. |
| 64 | quiz | quiz | Zuzu (thinking) | Before we patch the tube, quiz time! Why does a tire go flat? |
| 76 | use_patch | use_item | Giver | Great job! Now use the patch kit to seal the hole in the inner tube. |
| 83 | complete | complete | Giver | The tire is fixed! Mrs. Ramirez is so happy. "Thank you so much, Zuzu! You're a real bi... |

**Fix Mr. Chen's Slipped Chain** (`chain_repair`, giver `mr_chen`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 108 | talk | dialogue | Giver | Hey there, young mechanic! My bike chain jumped right off while I was riding. Think you... |
| 121 | inspect | inspect | Giver | Look at the chain. It's dangling loose off the chainring. The derailleur looks bent sli... |
| 129 | reading | dialogue | Giver | Quick tip: A bike chain connects the pedals to the rear wheel.When you pedal, the chain... |
| 138 | use_wrench | use_item | Giver | Use your wrench to carefully straighten the derailleur back into alignment. |
| 145 | quiz | quiz | Zuzu (thinking) | Quick question before we finish! What does the chain do on a bicycle? |
| 157 | use_lube | use_item | Giver | Great! Now apply some chain lube to keep the chain running smoothly. |
| 164 | complete | complete | Giver | The chain is back on and running perfectly! "Wonderful work! You really know your way a... |

**Desert Healer** (`desert_healer`, giver `jamilla`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 192 | talk_healer | dialogue | Giver | Zuzu, Mrs. Ramirez scraped her arm on a spoke. I know a plant that can help: creosote. ... |
| 198 | find_creosote | forage | Giver | Find a creosote bush in the desert and harvest some leaves. |
| 205 | learn_creosote | dialogue | Giver | Smell that? That's creosote. Some of these bushes are thousands of years old! The stick... |
| 211 | find_agave | forage | Giver | Now we need agave fiber to make a proper bandage. |
| 219 | craft_salve | craft | Giver | Combine the creosote leaves and agave fiber to craft a Healing Salve! |
| 226 | use_salve | use_item | Giver | Apply the healing salve to help Mrs. Ramirez's arm. |
| 237 | quiz_healer | quiz | Zuzu (thinking) | What risk comes with using too much creosote? |
| 247 | complete_healer | complete | Giver | Mrs. Ramirez's arm feels much better! "Thank you, both of you. Here, take some Zuzubuck... |

**Follow the Food Chain** (`food_chain_tracker`, giver `jamilla`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 273 | talk_tracker | dialogue | Giver | Zuzu, have you noticed all the animals around here? They're connected to the plants, li... |
| 279 | find_mesquite | observe | Giver | Find a mesquite tree and observe what animals are nearby. |
| 286 | learn_mesquite_ecology | dialogue | Giver | Mesquite pods feed javelinas, rabbits, and quail. And where the plant-eaters gather, th... |
| 292 | observe_prey | observe | Giver | Look for javelina or rabbits near the mesquite trees. |
| 299 | learn_predator | dialogue | Giver | Javelinas are prey for coyotes. Every animal out here is a link: plants feed the plant-... |
| 305 | quiz_chain | quiz | Zuzu (thinking) | In the desert food chain: mesquite, then javelina, then??? What comes next? |
| 315 | harvest_mesquite | forage | Giver | Harvest some mesquite pods — they're edible for humans too! |
| 322 | complete_tracker | complete | Giver | Jamilla is impressed with how you tracked it! "You followed the food chain from plant t... |

**Desert Survival Basics** (`desert_survival`, giver `jamilla`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 346 | talk_survival | dialogue | Giver | Zuzu, the desert is beautiful, but it can be dangerous. Do you know how to get water an... |
| 352 | find_prickly_pear | forage | Giver | Find and harvest prickly pear fruit — it's full of water and sugar. |
| 359 | learn_hydration | dialogue | Giver | Prickly pear fruit is full of water and natural sugar. People who live in the desert ha... |
| 365 | find_barrel | forage | Giver | Find a barrel cactus and carefully extract some pulp. |
| 372 | learn_risk | dialogue | Giver | Barrel cactus pulp has some moisture, but it's sour and it can give you stomach cramps.... |
| 378 | craft_jelly | craft | Giver | Craft Cactus Water Jelly from prickly pear and barrel cactus. |
| 385 | quiz_survival | quiz | Zuzu (thinking) | Which desert plant is the SAFEST source of hydration? |
| 395 | complete_survival | complete | Giver | You now know desert survival basics! Jamilla nods: "Knowing which plants help and which... |

**Balance the Medicine** (`medicine_balance`, giver `jamilla`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 420 | talk_balance | dialogue | Giver | Zuzu, remember how creosote can help but also hurt? Lots of desert plants are like that... |
| 426 | find_ephedra | forage | Giver | Find ephedra, also called Mormon tea, and compare it with what you already know about d... |
| 434 | learn_ephedra | dialogue | Giver | Ephedra in this desert is sometimes called Mormon tea. People have brewed the stems for... |
| 440 | craft_tea | craft | Giver | Brew Mormon Tea from the ephedra stems. |
| 447 | find_lavender | forage | Giver | Now find desert lavender — a calming counterbalance. |
| 454 | craft_calm | craft | Giver | Brew a Lavender Focus Tea — the gentle opposite of Mormon tea. |
| 462 | quiz_balance | quiz | Zuzu (thinking) | What's the most important principle of plant medicine? |
| 472 | complete_balance | complete | Giver | You understand the balance of desert medicine! Jamilla says: "A little lift AND calming... |

**The Blueprint of Life** (`extract_dna`, giver `jamilla`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 499 | talk_dna | dialogue | Giver | Zuzu, every living thing has a blueprint inside it — DNA. We've been using plants for t... |
| 507 | collect_sample | forage | Giver | Collect a tissue sample from an agave plant. |
| 514 | learn_dna | dialogue | Giver | DNA is a double-stranded molecule shaped like a twisted ladder.Each "rung" is a pair of... |
| 522 | extract_dna_step | observe | Giver | Extract DNA from your sample. Work quickly — biological molecules degrade! |
| 529 | quiz_dna | quiz | Zuzu (thinking) | What does DNA store? |
| 539 | complete_dna | complete | Giver | You extracted DNA from a living plant! "Now you can read nature's source code. Every ge... |

**From Code to Machine** (`understand_expression`, giver `jamilla`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 567 | talk_expression | dialogue | Giver | Now that you have DNA, let's see how cells read it. The cell copies DNA into RNA (trans... |
| 575 | extract_rna_step | observe | Giver | Extract RNA from a fresh sample. RNA degrades fast — hurry! |
| 582 | learn_rna | dialogue | Giver | RNA is the messenger. It carries a copy of one gene's instructionsfrom the DNA to the r... |
| 591 | simulate_expression | observe | Giver | Run a gene expression simulation: pick a gene and watch DNA, then RNA, then Protein. |
| 598 | quiz_expression | quiz | Zuzu (thinking) | What is the correct order of gene expression? |
| 608 | complete_expression | complete | Giver | You simulated gene expression! "DNA, then RNA, then Protein. That's the central dogma o... |

**Engineer a Living Factory** (`engineer_bacteria`, giver `jamilla`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 636 | talk_engineering | dialogue | Giver | Zuzu, what if we could make bacteria produce the chemicals we need for batteries? Inste... |
| 644 | collect_bacteria | forage | Giver | Collect desert soil bacteria. They grow fast and are easy to engineer. |
| 651 | learn_engineering | dialogue | Giver | Genetic engineering: cut DNA at a precise location and paste in a new gene.The host org... |
| 660 | insert_gene | observe | Giver | Create a DNA construct and insert the acid production gene into bacteria. |
| 667 | run_production | observe | Giver | Run a production cycle and see what your engineered bacteria produce! |
| 674 | quiz_engineering | quiz | Zuzu (thinking) | Why are bacteria good for genetic engineering? |
| 684 | complete_engineering | complete | Giver | You engineered living bacteria! "You just created a biological factory. These bacteria ... |

**Biology Meets Engineering** (`bio_battery_integration`, giver `jamilla`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 712 | talk_integration | dialogue | Giver | Zuzu, your engineered organisms are producing chemicals. Let's feed those bio-outputs i... |
| 720 | produce_bio_electrolyte | observe | Giver | Use bio-produced ionic compounds to create an enhanced electrolyte. |
| 727 | learn_integration | dialogue | Giver | Engineered bacteria with ion transport genes produce proteinsthat create channels for i... |
| 736 | quiz_integration | quiz | Zuzu (thinking) | How does biology improve battery performance? |
| 746 | complete_integration | complete | Giver | You connected biology to engineering! "Plants, then biology, then chemistry, then batte... |

**The Living Basin** (`the_living_fluid`, giver `mr_chen`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 776 | talk_fluid | dialogue | Giver | Zuzu, near the bridge we built in the Dry Wash, there's a strange patch where the groun... |
| 784 | learn_fluid | dialogue | Giver | Non-Newtonian fluids change viscosity based on force.Oobleck (cornstarch + water) becom... |
| 793 | find_basin | observe | Giver | Go back to the Dry Wash bridge area and find the shimmering non-Newtonian basin in the ... |
| 800 | cross_basin | observe | Giver | Move quickly across the living basin! Slow down and you'll sink. |
| 807 | quiz_fluid | quiz | Zuzu (thinking) | Why does the ground become solid when you sprint across it? |
| 817 | complete_fluid | complete | Giver | You crossed the Living Basin! "Shear-thickening fluids resist deformation under force. ... |

**Desert Infection** (`desert_infection`, giver `jamilla`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 839 | talk_infection | dialogue | Giver | Zuzu, Mrs. Ramirez isn't feeling well. She ate some berries she found on the ground, an... |
| 845 | learn_contamination | dialogue | Giver | Here's what happened. Tiny germs called bacteria grow on food. Food that is on the grou... |
| 851 | find_antimicrobial | forage | Giver | Find a plant with strong antimicrobial properties to treat the infection. |
| 858 | quiz_contamination | quiz | Zuzu (thinking) | What factor does NOT increase food contamination? |
| 868 | treat_infection | use_item | Giver | Apply creosote's antimicrobial compounds to treat the infection. |
| 879 | complete_infection | complete | Giver | Mrs. Ramirez is feeling better! Jamilla explains: "The creosote fought the bacteria. Bu... |

**The One-Sided Forest** (`one_sided_forest`, giver `mr_chen`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 900 | talk_topology | dialogue | Giver | Zuzu, there's a cave system in the mountain where the passages loop back on themselves ... |
| 908 | learn_topology | dialogue | Giver | A Möbius strip is a surface with only ONE side.Take a strip of paper, twist one end 180... |
| 917 | enter_cave | observe | Giver | Enter the Möbius Cave zone in the mountain area. |
| 924 | navigate_loop | observe | Giver | Walk through the cave and experience the spatial inversion. |
| 931 | quiz_topology | quiz | Zuzu (thinking) | What makes a Möbius strip special? |
| 941 | complete_topology | complete | Giver | You navigated the Möbius Cave! "Topology studies shapes and how they connect — not size... |

**Toxic Knowledge** (`toxic_knowledge`, giver `jamilla`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 964 | talk_dose | dialogue | Giver | Zuzu, I've been reading about desert medicine. Everything has a right amount: too littl... |
| 970 | forage_ephedra | forage | Giver | Find ephedra, also called Mormon tea. Notice how a related plant can be a different med... |
| 978 | learn_dose | dialogue | Giver | A doctor named Paracelsus said it about five hundred years ago: "The dose makes the poi... |
| 984 | quiz_dose | quiz | Zuzu (thinking) | What is the "therapeutic window"? |
| 994 | learn_overdose | dialogue | Giver | Think about any tea made from a plant. One cup can be pleasant. Far too much of almost ... |
| 1000 | complete_dose | complete | Giver | You understand how the amount changes everything! Jamilla says: "A little does a little... |

**The Invisible Map** (`invisible_map`, giver `mr_chen`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 1020 | talk_memory | dialogue | Giver | Zuzu, what if your phone died in the desert? No GPS route, no quest arrow, no map short... |
| 1028 | learn_memory | dialogue | Giver | "Digital amnesia" is when we forget things because we relyon devices to remember for us... |
| 1037 | enter_dead_zone | observe | Giver | Start the memory challenge at the Bike GPS on the east side of the street. |
| 1044 | find_water_blind | observe | Giver | Now navigate to a water source from memory. The lake dock is a good target. |
| 1051 | quiz_memory | quiz | Zuzu (thinking) | What is "digital amnesia"? |
| 1061 | complete_memory | complete | Giver | You navigated the desert from memory! "Your brain built a map from exploration — mesqui... |

**The Bridge That Broke** (`bridge_collapse`, giver `mr_chen`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 1089 | talk_bridge | dialogue | Giver | Zuzu, there's a dry wash that floods during monsoon. We need a bridge strong enough to ... |
| 1097 | learn_stress | dialogue | Giver | Stress = Force ÷ Area. It tells you how hard the material is working.Strain = how much ... |
| 1105 | quiz_stress | quiz | Zuzu (thinking) | What happens when force exceeds a material's yield strength? |
| 1117 | collect_instruction | dialogue | Giver | "A real engineer doesn't guess — they test. Go collect three different materials so we ... |
| 1126 | forage_wood | forage | Giver | Collect mesquite wood — a dense desert hardwood. Find it near mesquite trees. |
| 1133 | collect_copper | forage | Giver | Mine copper ore from an exposed rock face. Arizona is copper country! |
| 1140 | collect_steel | use_item | Giver | Go into Zuzu's Garage and tap the workbench. A steel bracket is lying on it. |
| 1158 | weigh_instruction | dialogue | Giver | "Good — three materials collected. Now let's weigh them. Weight matters for a bridge — ... |
| 1171 | weigh_samples | observe | Giver | Weigh all three samples on the lab scale. |
| 1179 | quiz_weight | quiz | Zuzu (thinking) | You weighed each sample. {massTable} Which is lightest per cm³? |
| 1200 | strength_intro | dialogue | Giver | "Light is good, but only if it's also strong enough. Let's test each material's strengt... |
| 1208 | test_material | observe | Giver | Watch Mr. Chen run load tests on all three materials. Note when each one fails. |
| 1216 | quiz_strength | quiz | Zuzu (thinking) | Load test results: {strengthTable} Which holds up best? |
| 1248 | tradeoff_lesson | dialogue | Giver | Here's the engineer's dilemma: Steel: strongest (75%) but very heavy (7.85 g/cm3) Mesqu... |
| 1258 | quiz_choice | quiz | Zuzu (thinking) | Your bridge must hold 100 kg but span 2 meters. A heavy bridge needs stronger supports.... |
| 1278 | build_bridge | observe | Giver | Build the bridge with your chosen material and test it with a loaded bike! Use the Bike... |
| 1288 | complete_bridge | complete | Giver | The mesquite bridge holds! "You didn't pick the strongest material — you picked the RIG... |

**When Heat Wins** (`heat_failure`, giver `mrs_ramirez`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 1318 | talk_heat | dialogue | Giver | Zuzu! My e-bike controller stopped working after riding in 110°F heat. The plastic casi... |
| 1325 | learn_thermal | dialogue | Giver | Heat gives atoms energy to vibrate. More vibration = weaker bonds.Materials expand when... |
| 1334 | quiz_thermal | quiz | Zuzu (thinking) | Why do joints fail when two different materials are heated together? |
| 1344 | observe_expansion | observe | Giver | Visit the thermal lab and run the heating test on all three rods. Watch how each materi... |
| 1352 | learn_solution | dialogue | Giver | Solutions: (1) Use materials with similar expansion rates.(2) Add thermal insulation be... |
| 1361 | complete_heat | complete | Giver | You understand thermal material failure! "In the desert, heat isn't just uncomfortable ... |

**The Perfect Composite** (`perfect_composite`, giver `mr_chen`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 1384 | talk_composite | dialogue | Giver | Zuzu, have you heard of carbon fiber? It's stronger than steel but 5× lighter. The secr... |
| 1393 | learn_composite | dialogue | Giver | A composite combines two materials to get propertiesneither has alone. Fiberglass = gla... |
| 1402 | gather_fiber | forage | Giver | Harvest agave fiber — the "strong, stiff" component. |
| 1409 | gather_resin | forage | Giver | Harvest creosote resin — the "flexible, binding" component. |
| 1416 | combine_materials | observe | Giver | Go to Zuzu's garage and use the left-side workbench to combine agave fiber + creosote r... |
| 1425 | quiz_composite | quiz | Zuzu (thinking) | Why is a fiber + resin composite stronger than either material alone? |
| 1435 | complete_composite | complete | Giver | You created a plant-based composite! "Fiber + resin = the same principle as carbon fibe... |

**The Floating Challenge** (`boat_puzzle`, giver `mr_chen`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 1461 | talk_boat | dialogue | Giver | Zuzu, I need to get supplies across the lake. We need to build a raft — but not everyth... |
| 1469 | learn_buoyancy | dialogue | Giver | Archimedes' Principle: an object floats if it displaces enough waterto equal its own we... |
| 1478 | quiz_buoyancy | quiz | Zuzu (thinking) | Why does wood float but steel sinks? |
| 1488 | test_raft | observe | Giver | Go to the Lake Edge dock and test your raft design at the end of the pier. Make sure it... |
| 1497 | learn_stability | dialogue | Giver | Stability: even if a boat floats, uneven cargo shifts the center of gravityaway from th... |
| 1505 | complete_boat | complete | Giver | Your raft crossed the lake! "Density, displacement, and stability — three concepts that... |

**The Clogged Engine** (`engine_cleaning`, giver `mr_chen`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 1527 | talk_clean | dialogue | Giver | My e-bike motor is running rough — oily buildup on the windings. Water alone won't remo... |
| 1535 | learn_surfactant | dialogue | Giver | Surfactants are molecules with two personalities: one end loves water,the other loves o... |
| 1544 | gather_yucca | forage | Giver | Harvest yucca root — a natural source of saponins (surfactants). |
| 1551 | quiz_surfactant | quiz | Zuzu (thinking) | How do surfactants remove oil from surfaces? |
| 1561 | clean_motor | observe | Giver | Go to Mr. Chen's bike on the street and apply the yucca surfactant to the motor. |
| 1568 | complete_clean | complete | Giver | The motor runs smooth again! "Interfacial chemistry — the science of boundaries between... |

**Surviving the Desert Sun** (`desert_coating`, giver `mrs_ramirez`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 1591 | talk_coating | dialogue | Giver | Zuzu, the desert sun is destroying my bike's plastic parts. They're cracking and fading... |
| 1601 | learn_coating | dialogue | Giver | Coatings protect by creating a barrier between a material and its environment.Reflectiv... |
| 1611 | gather_resin | forage | Giver | Harvest creosote leaves — their resin is the sealing ingredient for heat and UV protect... |
| 1618 | gather_wax | forage | Giver | Harvest jojoba seeds — their wax is the moisture-barrier ingredient. |
| 1625 | apply_coating | observe | Giver | Now make the heat protection: go to Zuzu's garage workbench and mix creosote resin + jo... |
| 1634 | quiz_coating | quiz | Zuzu (thinking) | Why does even a small gap in coating coverage cause problems? |
| 1644 | complete_coating | complete | Giver | The bike is protected! "A coating doesn't add strength — it adds protection. Like sunsc... |

### Side quests (`systems/sideQuestSystem.js`, speaker Zuzu, shown per step)

**Desert Fibers** (`collect_desert_fibers`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 33 | gather_yucca | forage | Zuzu | Find and harvest yucca fibers. |
| 34 | gather_agave | forage | Zuzu | Find and harvest agave fibers. |
| 35 | gather_jojoba | forage | Zuzu | Collect jojoba plant material. |
| 36 | done | complete | Zuzu | You gathered rare desert fibers! These can be used in crafting. |

**Water Wise** (`water_management_101`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 53 | check_supply | dialogue | Zuzu | Check your water bottle. How much do you have? |
| 54 | calculate | quiz | Zuzu | If you have 2 liters and drink 250ml per hour, how many hours can you last? |
| 63 | done | complete | Zuzu | Water management is survival skill #1 in the desert. |

**Copper Prospector** (`collect_copper_samples`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 77 | find_surface | forage | Zuzu | Collect surface copper ore from the mine entrance. |
| 78 | find_deep | forage | Zuzu | Mine deeper copper from the main shaft. |
| 79 | test_conductivity | quiz | Zuzu | Copper conducts electricity well because its electrons move freely. Which material cond... |
| 89 | done | complete | Zuzu | Your copper samples can be refined into wiring for battery systems! |

**Structural Inspector** (`mine_stability_check`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 106 | inspect_beam | inspect | Zuzu | Examine the wooden support beam. Does it look safe? |
| 107 | calculate_load | quiz | Zuzu | A support beam holds 500 kg. The rock above weighs 450 kg. What percentage of capacity ... |
| 117 | done | complete | Zuzu | Understanding load capacity keeps miners (and bikers) safe. |

**Ecosystem Survey** (`river_ecosystem_survey`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 131 | observe_fish | observe | Zuzu | Watch the fish in the shallow pool. What patterns do you see? |
| 132 | collect_algae | forage | Zuzu | Collect an algae sample from the riverbank. |
| 133 | water_quiz | quiz | Zuzu | If the river flows at 3 meters per second and the fish swims upstream at 1 meter per se... |
| 149 | done | complete | Zuzu | Your biological samples could help with crafting organic compounds! |

**Flow Controller** (`balance_the_flow`)

| Line | Step | Type | Speaker | Opening words |
|---|---|---|---|---|
| 166 | inspect_channels | inspect | Zuzu | Look at the three irrigation channels. One is blocked. |
| 167 | ratio_quiz | quiz | Zuzu | Channel A gets 2/5 of the water, Channel B gets 1/5. What fraction goes to Channel C? |
| 177 | done | complete | Zuzu | Balanced water distribution keeps the ecosystem healthy. |

