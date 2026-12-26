# #779 Story edit, pass 1: Act 1 dialogue at f1d6790cbf29

Verdict on the game's text: **CHANGES REQUESTED** (7 blocking). Reader: bikebrowser-story-editor, read-only.
Checked and extended by bikebrowser-npc-story (see "Additions"). No game text was changed here; the rewrites are card #806.
Paths are under `src/renderer/game/`. "Q:" = `data/quests.js`.
Act 1 = the quests behind the gates in `systems/act1Progress.js`, plus the material quests, garage, street and lab lines.

## Blocking

| # | Where | Problem | Fix or rewrite |
|---|---|---|---|
| B1 | Q:132, 1100, 1328, 1355, 1396, 1604 | Words run together on screen: `wheel.When`, `working.Strain`, `bonds.Materials`, `rates.(2)`, `propertiesneither`, `environment.Reflective` | Add the missing space. Open card #413 covers this; do it once, with a test over the joined text |
| B2 | scenes/ZuzuGarageScene.js:745-747 | Names a quest "The Broken Bridge". It is "The Bridge That Broke" (Q:1078) | "Mrs. Ramirez's heat job opens after \"The Bridge That Broke\". Talk to her on Home Street." (reads right whether or not the player has finished it) |
| B3 | Q:1296 | "Mining unlocked" is wrong. The mine opens after the flat tire with 15 reputation (`data/worldMapData.js` copper_mine), and this quest already sent the child there | "You got a pickaxe! Try it on the rocks." |
| B4 | Q:294 | "Look for javelina or rabbits", but the step only accepts `javelina` (Q:295) | "Look for javelina near the mesquite trees." |
| B5 | Q:389, 391 | The answer labels give the quiz away: "(not for drinking)", "(risky, causes cramps)" | "Creosote leaves" / "Prickly pear fruit" / "Barrel cactus pulp" |
| B6 | Q:1204, 1210 | "I'll apply increasing load" and "Watch Mr. Chen run load tests", but the lab tells the child to pick a material and press START TEST | 1204: "Pick a sample and press START TEST. The machine pulls until it breaks." 1210: "Test all three materials. Watch where each one breaks." |
| B7 | Q:437 | 383 characters, 6 sentences. It fills about 45% of a phone screen, and the point comes last | "This is ephedra, or Mormon tea. An Asian cousin makes ephedrine. This one has little or none. Look-alikes can differ! Dose still matters." (keep the last sentence: the quiz at Q:457 tests it) |

## Weak lines (not blocking), in play order

Splitting a line into new steps would shift saved `stepIndex` values, so these rewrites shorten in place. Every rewrite here is 140 characters and 15 words a sentence or fewer; many run past the 2 sentences `dialogue_readability.mjs` allows, because short sentences read more easily.

| Where | Problem | Rewrite |
|---|---|---|
| scenes/ZuzuGarageScene.js:1011 | First line of the game is five blocks of introduction. "Press E" shows on phones. (The "Go Outside" doorway shows once the box is closed; on 1440x900 its label did not) | "My garage! My bike's on the rack. Go out the bottom door. Someone out there needs a fixer." (on-screen control hint separately, per device) |
| Q:42 | Mrs. Ramirez gives button instructions, and says "again" | "Look! A little nail is stuck in the tire. Tap the tire and let's see inside." |
| Q:89, 170 | "You earned: ..." inside her or his speech; check it against the reward popup for a repeat | End on the thank-you: "Every mechanic needs a pump." |
| Q:111 | "young mechanic" sounds like any adult | "Zuzu! My chain jumped off. I have a theory. Want to test it?" |
| Q:132 | A lecture that opens with "Quick tip"; 25-word last sentence | "Why did it jump? Pedals pull the chain. The chain spins the back wheel. A bent part throws it off." |
| Q:252 | Three speakers in one notebook bubble; Mrs. Ramirez's quote has no name | "Mrs. Ramirez's arm feels better! Jamilla grins: \"Bike mechanic AND desert healer.\"" |
| Q:302 | 17-word sentence that repeats Q:289 | "Coyotes eat javelinas. Take one link away, and what happens to the rest?" |
| Q:307 | "then???" reads badly, and aloud | "Mesquite feeds javelina. Who eats javelina?" |
| Q:325, 398 | "Jamilla is impressed / nods" plus "You learned:" tells instead of shows | Let Jamilla say it herself, one line. 325: "You found the whole chain! Even I missed the coyote once." |
| Q:475 | Credits this ephedra with "a little lift", which contradicts Q:437 | "Jamilla says: \"Look-alikes can differ. Even gentle plants need a small dose. Know both sides.\"" |
| Q:429 | 17 words, homework voice | "Find ephedra, also called Mormon tea. Is it like creosote?" |
| Q:1120 | Quote marks inside Chen's own bubble (also Q:1161, 1203). "Steel scraps" in the garage is really a bracket on the workbench (Q:1146) | "Engineers don't guess. We test! Get copper from the mine, mesquite wood, and steel from your workbench." |
| Q:1100 | Three new terms at once | "Stress is force ÷ area. Strain is stretch. A little: it springs back. Past its yield strength, it stays bent. Then, snap!" (keep "yield strength": the quiz at Q:1107 asks about it) |
| Q:1251 | A table read aloud, 283 characters | "Steel: 75% strong, 7.85 g/cm3.\nCopper: 42%, 8.96.\nMesquite: 17%, 0.85.\nWhich gives the most strength for its weight?" |
| Q:1311 vs 1321 | Description says your e-bike motor overheats; the dialogue says her controller stopped | "Mrs. Ramirez's e-bike controller overheats in the desert sun." |
| Q:1328 | 258 characters, lecture in the asker's mouth | "Heat makes things grow, but not all at the same speed. Plastic grows faster than steel bolts. So the joint cracks!" |
| Q:1355 | She asked "Why?" and now recites four numbered solutions | "Match materials or block the heat. Let joints move, or use parts that take more heat." |
| Q:1387 | 203 characters | "Carbon fiber is stronger than steel and 5× lighter. It's fibers held in glue. Let's make a desert one!" |
| Q:1396 | 232 characters, textbook voice | "Glass fiber is strong but snaps. Resin bends but is weak. The fiber carries the load. The resin holds it together and spreads the stress." (the quiz answer at Q:1429) |
| Q:1442, 1367, 1295, 1651 | "You learned:" lists repeat the lesson just given | Drop them from speech; the notebook can keep them |
| Q:1604 | 354 characters; antimicrobial coatings are not used in the quest | "A coating is a shield. It bounces heat and sheds water. Leave no gaps, or damage gets in there! Mix creosote leaves and jojoba seeds." |
| Q:1628 | 28-word sentence | "Go to your garage workbench. Mix creosote and jojoba. Then coat the bike parts." |
| scenes/ZuzuGarageScene.js:475 | About 30 words of directions in one sentence | "Go south to Desert Edge. Creosote: north-west and south-east. Jojoba: east of the trail." |

## What works; keep it
- The offer "Can you help me fix my flat tire?" is short, personal, and a real choice.
- Mariam: concrete, warm, family and place in three short sentences. The best voice in the game. Her wording is owner-approved; do not rewrite it.
- Q:34, the flat-tire opening: a mystery in her own words.
- Q:208 "Smell that?" and "a little, never a lot": a sense, a wonder, a rule.
- Q:1092, the flooded wash: real stakes and a number to design for.
- Q:1292 "not the strongest material, the RIGHT one": the best line of Act 1.
- `data/explainers/flatTireExplainer.js`: short instructions a dyslexic child can follow.
- "Zuzu's notebook" for objectives, so neighbors do not talk about themselves.

## Character voices
- **Zuzu:** clear when reacting ("The tire lever slips under the bead"). In the welcome they sound like a tour guide. Give Zuzu more guesses and mistakes.
- **Jamilla:** warm at the start of a quest, then turns into an encyclopedia (Q:437). Should show, say one thing, and tease a little, as a big sister would.
- **Mrs. Ramirez:** kind aunt in the bike lines; a materials textbook in heat and coating (Q:1355, 1604). She should describe what she saw and let Zuzu work out why.
- **Mr. Chen:** the profile says he asks "why"; in the scripts he mostly states. Turn one fact per quest into a question.
- **Narrator:** short and useful for errands; wrap-ups carry other people's quotes (Q:252).
- **Mariam:** distinct. Leave her as she is.
- **Across the cast:** hardly any jokes, and most quests end the same way (praise, then "You learned:").

## Additions (bikebrowser-npc-story, same SHA)

### More weak lines (not blocking)
| Where | Problem | Rewrite |
|---|---|---|
| scenes/CopperMineScene.js:301-302 | Old Miner Pete says "young explorer", the same any-adult greeting as Q:111 | "Howdy, Zuzu! There's still good copper in these walls. Want to learn how to find it?" |
| scenes/DesertForagingScene.js:191-193 | Ranger Nita opens with a venue welcome, then a "challenge" | "Hi, I'm Ranger Nita. Some plants out here make strong rope. Want to find them?" |
| scenes/MaterialLabScene.js:801-805 | Four sentences plus "UTM", a term the child does not need. A tall bubble on a phone | "This machine pulls a sample until it breaks. Pick one and press START TEST. Which would hold a bridge?" |

Voices: Ranger Nita and Old Miner Pete have no distinct voice yet. Give Nita short field observations and Pete mining talk and a joke.

### B1 is wider than Act 1
The same missing space is at Q:517, 612, 654, 750, 787, 911 and 1501 (all match card #413's list or sit beside it), in the quest description at Q:560 ("Protein.Understand"), at Q:1472-1473 ("waterto", boat quest), and at Q:1500 ("gravityaway", two words with no period). A test over joined strings should cover descriptions too, and a punctuation pattern alone will miss "gravityaway".

### Read in the running game (the gap noted under "Evidence and limits")
- Built f1d6790c and captured Home Street, Desert Foraging, Copper Mine, Materials Lab and Dry Wash at 1440x900, 1024x768 and 390x844. I viewed the contact sheets.
- E opened Mrs. Ramirez on desktop with a 200 ms key hold beside her. The earlier scripted miss did not reproduce.
- The desert, mine, lab and dry wash quest lines display in the dialog box without clipping. They were placed there by script, not reached by play, and show the speaker as "quest".
- Still not done: a full play-through, and listening to the voice audio.

## Evidence and limits
- 45 screenshots, 1440x900, 1024x768, 390x844: `cap/` and `cap/INDEX.md`, viewed as 4-up sheets `sheet_*.png`. These were in a temporary folder and are not in the repo. Console, page, HTTP and failed-request errors: 0 at all three sizes. Worktree unchanged.
- Garage welcome and the Ramirez opening (tablet, phone) are real walk-up/key/tap play; the player was moved beside her by script. Longer bubbles were injected into the real dialog box. On tablet and phone they sit over the tire explainer because of that injection; that overlap is not a game defect.
- On desktop, E did not open Ramirez in the scripted run. Not investigated; not counted.
- Phone: the quest tracker truncates "Fix Mrs. Ramirez's ...".
- Audio was not listened to. Desert, mine, lab and dry wash lines were read in source, not in scene.
- `dialogue_readability.mjs`: 192 of 1002 strings over a limit, but 128 are in `dialogueTemplates.js` and `npcDialogueTemplates.js`, which I found no live caller for (`getNpcDialogue` is never imported). It also checks each string piece separately, so it misses long joined lines in quests.js.
- Not covered: biology arc, lake, engine and other non-gate quests.
