# Owner region table and Andes template: cross-reference (card #225)

Checked 2026-12-25 against `origin/feat/act2-region-slice1` (`df4dc436`), the region packs on their branches, and the Software Builds board. Board states change; the board is the source of truth.

## Owner's six-row table

Each pack below has the headline pair in it. None of the packs is merged into `main`.

| Region | Language lesson | STEM concept | Pack (branch) | Data card |
|---|---|---|---|---|
| Mexico/Andes | Quechua greetings, counting | Altitude and battery efficiency | `docs/regions/andes.md` (`docs/region-pack-andes`) | #246 |
| Anatolia | Turkish numbers, directions | Combustion engine basics | `turkish.md` (`docs/region-pack-turkish`) | #247 |
| Zagros | Kurdish/Persian phrases | Desert cooling physics | `persian.md` (`docs/region-pack-persian`) | #248 |
| Arabia | Arabic greetings | Buoyancy and sailing | `arabian.md` (`docs/region-pack-arabian`) | #249 |
| Swahili Coast | Swahili phrases | Wind and monsoon patterns | `swahili.md` (`docs/region-packs-swahili-chinese`) | #250 |
| Yunnan | Mandarin basics | Aerodynamics and flight | `chinese.md` (`docs/region-packs-swahili-chinese`) | #251 |

#247-#251 carry data only and stay blocked until the Andes QA card #268 passes. #264 defines their language mini-games. No scene for these five regions is to be built yet.

## Andes template: the owner's build items

"Slice 1" is what `df4dc436` already has. The gap cards are not built yet unless stated.

| Owner item | Slice 1 has | Gap cards: engine | Art / audio |
|---|---|---|---|
| 1. Region data (geography, languages, vehicle) | `andes` row in `data/regions.js` (materials, unlocks); phrases in `data/altiplano.js`. No vehicle or languages fields | #245, #246, #255, #256 | none needed |
| 2. Andes scene (mountain, terraced hills) | `AltiplanoScene`, extended, not replaced (ruling #368) | #257, **#423** (wire art) | #270 (PR #102) |
| 3. Three NPCs, Quechua/Spanish | Signs and windows only, no named NPC | #258 (waits on decision #226) | none |
| 4a. Quest: altitude physics, battery range | Cold-pack ride with prediction | #259 (question on top of the ride) | none |
| 4b. Quest: Quechua counting | none | #260 | **#424**, #272 (match chime) |
| 4c. Quest: bike repair with local materials | none in this region | #261 | **#424** |
| 5. E-bike bench with 4 upgrades | Build 2 bench, none of the four | #262, into the existing bench (ruling #368); **#423** | #271 (PR #103), #272 (install click) |
| 6. Region complete, Anatolia locked but visible | `isAltiplanoComplete`; no Anatolia node | #252, #253, #254, #263, #304, #390 (both-arms rule) | #272 (stinger) |

The card text calls these "5 build items"; the prompt lists six things (data counted here as item 1). All six are covered.

Audio wiring for #272 is on #407. QA: #267 (test script), #268 (playthrough), #269 (save, mobile, regression).

## Cards #183-#199

These are the science-quest and brief cards. #188 (Altiplano species) and #190 add to the region but do not satisfy any item above. #199 (Builds 3-7 briefs) overlaps the Anatolia pack; #247 says to link, not duplicate.

## Out of date in the Andes pack

`andes.md` was written before the owner's upgrade list and ruling #368 reached it. Its section 10 and its table propose chemistry, capacity, pack sleeve and controller as the four upgrades. The owner's four are **suspension, cargo rack, altitude battery, spoke reinforcement**; cards #262 and #271 are the ones to follow. Its "Needs a finished motorcycle" lock hint is a hint only; the completion rule comes from #390.

## Still open for Dr. Yazan

| Decision | Holds |
|---|---|
| #226 named partners or role signs (also asked in #233) | #258, and through it the #268 playthrough; #247, #250 |
| #171 which regions the global map keeps | #254, #263 |

Quechua number words are unverified in every source used so far (`CHECK-NATIVE`); #260 keeps them flagged for native review.
