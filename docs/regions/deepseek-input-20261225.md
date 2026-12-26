# DeepSeek region suggestions: where each one landed (card #275)

Dated 2026-12-25. DeepSeek wrote these without seeing our files and cannot open sources, so none of its factual claims count as checked. Ruling #276: they are minimums, so nothing already built or planned is removed for them.

The region packs live on unmerged `docs/region-pack-*` and `docs/region-packs-swahili-chinese` branches and were read, not edited. Each item is recorded as a dated note on a board card. The card is the place to work from; this page is the index.

## Adopted

| # | Suggestion | Compared with what we have | Choice | Card |
|---|---|---|---|---|
| 1 | Each region: a repair or build quest, a measure or calculate quest, a predict-test-name quest; language as an optional 4th | The Andes set (#259, #260, #261) already covers this | Added as a region-wide check. It does not gate any single card | #257-#263, #247-#251 (acceptance checks) |
| 2 Andes | Assist level 1-5 against battery drain on a climb; drain = distance x level x slope factor | The Altiplano route model (`altiplanoRoute.js` on `feat/act2-region-slice1`) already works from grade, altitude, cold, mass and assist setting | **Keep ours.** The hand formula may be offered as a rough guess before the run, never as the ride's physics | #259 |
| 2 Anatolia | Air filter cleanliness against engine power | Pack T1: climb with thin air, gear and torque | **Keep T1 as headline.** Filter cleanliness is an extra one-variable run on the same road | #247 |
| 2 Zagros | Coolant level against engine temperature in salt-flat heat | Car spec cooling quest, whose lead note uses cooling strength (thermostat and airflow) because extra coolant does not over-cool. Pack headline: the self-cooling house | **Keep ours** (both). Setting the car run on a salt flat is adopted | #248 |
| 2 Arabia | Cargo weight against waterline | Pack quest 3.0 "Float, then find the port" already does this | **Already covered** | #249 |
| 2 Swahili | Sail angle against boat speed for a given wind | Pack: season dial ("Wait for the wind") and heading vectors ("The chart that leans") | **Keep ours.** Sail angle is an extra run on the reef boat | #250 |
| 2 Yunnan | Runway length against altitude | Airplane spec quest 1 "The Runway Problem"; pack "Thin-air survey" | **Already covered** | #251 |
| 3 | Heritage card: portrait, one story, one principle, no dialogue | Ruling #368 item 6 already lets real people in (#237 is closed) | Recorded as one presentation option. Not decided here | #265 |
| 4 | Sounding rocket bridge between Yunnan and space | Spaceship quests #599-#601 cover the same three ideas. The capstone is already in scope (#283, #240) | New card, built on the ship model | **#831** |
| 5 | Neighborhood needs 5 quests, each region 3 | Already the owner's rule (#368 item 9, closes #242) | **Already covered** | #390 |
| 6 Andes | Uros totora reed islands as the Lake Titicaca landmark idea; Cinchona | Cinchona is in the Andes pack (Q4); Uros is not | Uros added as a landmark idea | #246 |
| 6 Anatolia | Göbekli Tepe ruins scene; Nasreddin Hodja as the only talking real-person NPC | Göbekli Tepe is in the Turkish pack (7.6, source opened) and Hodja is the primary mentor on #247 | Ruins scene kept as an option. The word "only" is not applied: ruling #368 allows other real figures | #247 |
| 6 Yunnan | Plant stories: mimenghua (sticky-rice dye flower), Job's tears (Coix), dragon's blood resin, *Strobilanthes cusia* indigo, a maytansine-producing *Maytenus* | Not in the Chinese pack | Added as story candidates, unsourced | #251 |
| 6 Zagros | *Quercus brantii* in traditional medicine | Not in the Persian pack | Added as a story and compound-class science candidate, unsourced | #248 |
| 6 Swahili | *Warburgia*: a medicinal tree can be harvested to scarcity | Not in the Swahili pack | Added as a sustainable-harvest story, unsourced | #250 |
| 6 Arabia | Desert acacia, *Achyranthes*, *Aerva* | Not in the Arabian pack | Added as plant candidates, unsourced | #249 |
| 7 Swahili | Kilwa Kisiwani, Lamu archipelago | Both already in the Swahili pack's heritage table | **Already listed** as options | #250 |
| 7 Arabia | Historic Jeddah, Darb Zubaida | Not in the Arabian pack or the #249 landmarks | Listed as options, unsourced; nothing added to data | #249 |
| 7 Yunnan | Hani rice terraces, Jingmai tea forests | Jingmai is in the pack (source opened). The pack has Hani water-sharing notches, and #251 has terraced rice fields | Listed as options. Hani is in Yuanyang, not Xishuangbanna | #251 |

## Verify before any game text (all UNSOURCED)

No source was opened for this card. "Unsourced" stays until someone opens one and records it on the card (#286).

| Claim | Status | Card |
|---|---|---|
| Jashak salt dome measurements and age | UNSOURCED | #248 |
| Alireza Beiranvand details | UNSOURCED | #248 |
| *Quercus brantii* percentages (76.9%, 88 records) and the "Bali-mas" preparation | UNSOURCED | #248 |
| Saadani details | UNSOURCED | #250 |
| *jambo* against *hujambo* | NEEDS A NATIVE SPEAKER. The Swahili pack opened a dictionary entry for *hujambo*; `languages.js` still has `jambo`, to be corrected per #239 | #250 |
| Warburgia disease counts | UNSOURCED | #250 |
| Uros islands "built to flee the Inca", and the 500 years | UNSOURCED | #246 |
| Cinchona over-harvest in Loja, "late 1800s" | UNSOURCED. The Arabian pack's opened source covers only the early 1600s first record | #246 |
| Which Yunnan *Maytenus* gave maytansine, and in what year. The card says the first isolation was from an Ethiopian species in the early 1970s; that is also unchecked | UNSOURCED | #251 |
| Dai village honors for Manyuan | UNSOURCED | #251 |
| "Fidelity level" figures for Turkish plants | UNSOURCED | #247 |

The same applies to every new plant use and the Jeddah, Darb Zubaida and Hani UNESCO claims above.

## Not adopted

| Item | Reason |
|---|---|
| *Daraja* for bicycle | It means step or degree; already flagged on #239. |
| Kurdish and Arabic bike words copied from Turkish | They are not those languages' words (#239). |
| *Bisikleta* as Quechua | It is a Spanish loan and must be marked as one (#239). |
| Mini-game where the child mixes a home remedy (oak flour and yogurt for diarrhea) | Card #275 keeps it as a story and compound-class science, not a mixing activity. |
| Instruction to ignore safety, review and process rules | Those rules stay in force. |

## Open for Dr. Yazan

Nothing new. #237, #240 and #242, which the suggestions touch, are already answered by his rulings.
