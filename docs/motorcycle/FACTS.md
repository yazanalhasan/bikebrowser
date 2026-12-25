# Motorcycle fact check (card #578 MOTO-1)

Checked 2026-12-25. Covers the owner spec (`MOTORCYCLE-SPEC-20261225.md`, lead notes override) and `DIALOGUE.md`.

## Status words

- **CHECKED:** I opened the linked page and it says this.
- **PARTLY:** an opened page supports part of it, or the only support is a search summary. The note says which.
- **NOT VERIFIED:** no source found or opened. Do not show it to the child as fact.
- **WRONG:** a source or basic mechanics goes against the spec's wording. Use the fix.

Several sources are magazines or Wikipedia. That is fine for game wording. Replace with a textbook source if a number is ever shown.

## Sources opened

| Id | Source |
|---|---|
| S1 | Cycle World, Kevin Cameron, [Motorcycle Agility and Rotating Masses](https://www.cycleworld.com/story/blogs/ask-kevin/motorcycle-agility-and-rotating-masses/) |
| S2 | Cycle World, [Understanding a Motorcycle's Rake and Trail](https://www.cycleworld.com/2015/05/22/cycle-world-tips-and-tricks-understanding-motorcycle-rake-and-trail) |
| S3 | Motorcycle.com, [What The Heck Is Rake and Trail?](https://www.motorcycle.com/features/what-the-heck-is-rake-and-trail.html) |
| S4 | Wikipedia, [Bicycle and motorcycle dynamics](https://en.wikipedia.org/wiki/Bicycle_and_motorcycle_dynamics) |
| S5 | Wikipedia, [Countersteering](https://en.wikipedia.org/wiki/Countersteering) |
| S6 | RevZilla, [Motorcycle clutch function explained](https://www.revzilla.com/common-tread/motorcycle-clutch-function-explained) |
| S7 | Wikipedia, [Motorcycle transmission](https://en.wikipedia.org/wiki/Motorcycle_transmission) |
| S8 | Wikipedia, [Engine balance](https://en.wikipedia.org/wiki/Engine_balance) |
| S9 | Wikipedia, [Balance shaft](https://en.wikipedia.org/wiki/Balance_shaft) |
| S10 | Patent [US4628876](https://patents.google.com/patent/US4628876A), engine balancing system |
| S11 | Patent [US4572025](https://patents.google.com/patent/US4572025), balancing system |
| S12 | Cycle World, Cameron, [De-confusing Chassis Squat](https://www.cycleworld.com/blogs/ask-kevin/chassis-squat-explained-motogp) |
| S13 | Cycle World, [How Motorcycle Swingarm Adjustments Impact Traction](https://www.cycleworld.com/sport-rider/how-motorcycle-swingarm-adjustments-impact-traction) |
| S14 | Cycle World, [How Does Suspension Squat Affect Motorcycle Handling?](https://cycleworld.com/how-does-suspension-squat-affect-motorcycle-handling) |
| S15 | Alabama Extension, [Managing Milk Production for Dairy Sheep and Goats](https://www.aces.edu/blog/topics/animals-urban/managing-milk-production-for-dairy-sheep-and-goats/) |
| S16 | Texas A&M, [Avoiding Rumen Acidosis](https://vetmed.tamu.edu/news/pet-talk/grain-overload) |

## A. Steering

| # | Claim | Status | Source and note |
|---|---|---|---|
| A1 | Rake is how far the steering axis tilts back from upright. | CHECKED | S1, S2 |
| A2 | Trail is the gap on the ground between the steering axis line and the front tire's contact. | CHECKED | S1, S2 |
| A3 | Rake table: road racing 23.5-25.5°, sport bike about 24°, older bikes 27-28°, touring 30°. | CHECKED | S1 is the original table the spec asked for. S2 gives different typical values (sport 25, touring 29, cruiser 32), so figures vary by source. Lead note 5 kept them unprinted until confirmed. They are now confirmed, but the dialogue still shows none. |
| A4 | Dirt track wheelbase about 54 inches; touring up to 65 inches. | CHECKED | S1 |
| A5 | More rake and longer wheelbase: steadier, slower to turn. Less: quicker, can feel nervous. | CHECKED | S1, S3, S4 ("trade-off between maneuverability and stability") |
| A6 | Changing rake also changes trail. | CHECKED | S2, S3. A one-slider game hides this. That is a simplification, not an error. |
| A7 | "Stability and agility are zero-sum; you can only pick one." | WRONG | S1 and S3 describe degrees and middle designs. Use lead note 3: "more steady means slower to turn". |
| A8 | "...on telescopic fork systems." | NOT VERIFIED | Not in the dialogue. |
| A9 | 1950s-70s teams sawed off the steering head, changed rake and welded it back. | CHECKED | S1 ("quite common"). Do not suggest a child do this. |

## B. Clutch, gears, balance

| # | Claim | Status | Source and note |
|---|---|---|---|
| B1 | A clutch has friction plates and steel plates, taking turns, squeezed by springs and a pressure plate. Pulling the lever moves the pressure plate away. | CHECKED | S6. The spec calls them "input-side and output-side rotating plates", which matches. |
| B2 | The clutch is only on or off. | WRONG | S6: the lever sets how much it can slip, and the "friction zone" feeds power smoothly. Use lead note 2. Letting go all at once from a stop, with little gas, stalls the engine: S6 supports smooth engagement; the stall itself is standard rider training and was only seen in search summaries (PARTLY). |
| B3 | Gearboxes usually have five or six gears on two shafts. | CHECKED | S7. The words "main shaft and countershaft" are PARTLY (S7 says "both shafts"). Gears are not in the dialogue. |
| B4 | Heavier balancer weight means less shake. | WRONG | A balance weight cancels a force only when its size and timing match (S8, S9: matched, phased weights). S8 also shows extra balance weight causing a new force (the steam locomotive example). The model needs a best middle value. The child's "too big can shake again" rests on that mechanics reasoning, not on a motorcycle test. |
| B5 | A primary balancer turns at crankshaft speed, the opposite way. | CHECKED | S10 |
| B6 | A secondary balancer turns at twice crankshaft speed. | CHECKED | S8, S9 |
| B7 | "Typically two balance shafts, one on each side." | NOT VERIFIED | Engines differ: S10 uses one; S11 uses two. Not in the dialogue. |
| B8 | The spec's "couple" sentence (weights near shaft ends, turning the same way, cancel it). | NOT VERIFIED | The wording is unclear. Do not use. |
| B9 | Balancers add weight. | CHECKED | S11: the gears and chains "add weight and cost". |
| B10 | Moving engine parts cause the shake. | CHECKED | S8 |
| B11 | Balancing does not remove every shake. | PARTLY | S8 lists several kinds of vibration, including one that cannot be balanced, only damped. |

## C. Chain and rear suspension

| # | Claim | Status | Source and note |
|---|---|---|---|
| C1 | Speeding up moves weight to the rear and tends to squat it. | CHECKED | S13, S14 |
| C2 | "Chain pull either squats or lifts the rear"; chain pull compresses the suspension. | WRONG | S13: chain pull always creates an anti-squat tendency. Weight transfer causes squat. Use: "the chain can help hold the back up; the hinge sets how much". |
| C3 | Pivot height changes the anti-squat. Neither extreme is best. | CHECKED | S13, S14. S13: too much squat unloads the front; stay in the zone. Above 100% anti-squat the back rises under power. |
| C4 | Too much anti-squat makes the rear stiff and costs grip (lead note 4; `chain.test_high`). | PARTLY | Rising under power is in S13. Loss of rear grip was not found in an opened motorcycle source. Keep "can", or cite one before release. |
| C5 | Low pivot: the back sinks and the front gets light. | CHECKED | S12 (a lowered, near-level swingarm squatted and ran wide), S14. Geometry differs between bikes; "low" and "high" are game values. |
| C6 | "Both chain runs should be about parallel to the swingarm." | WRONG | S14: the force that fights squat comes from the chain being at an angle to the swingarm. |
| C7 | The spec's sentences about removing the "couple" on traction recovery or slip. | NOT VERIFIED | Unclear wording. Do not use. |

## D. Countersteering

| # | Claim | Status | Source and note |
|---|---|---|---|
| D1 | Push the left grip: the front wheel briefly points right, the bike leans left, then turns left. | CHECKED | S5 |
| D2 | It leans mainly because steering moves the tire contact out from under the weight. | CHECKED | S4, S5, S1 |
| D3 | It is caused by gyroscopic precession (spec). | WRONG | S5's example: the gyroscope part is about 12% of the contact patch part. It helps, mostly in quick moves. Do not say "gyroscopes" (lead note 1). |
| D4 | It applies above about walking pace (lead note 1). | PARTLY | S5: it is still needed at low speed but too small to notice. The dialogue says "at speed" and never says it does not happen when slow. |
| D5 | It is the fastest way to swerve. | PARTLY | S5 says "most efficient". "Shortest" is NOT VERIFIED. Not in the dialogue. |
| D6 | "At highway speeds" (spec). | WRONG | Too narrow. S5 covers bicycles and all speeds. |

## E. Jamilla's flock

| # | Claim | Status | Source and note |
|---|---|---|---|
| E1 | Food affects how much milk a goat or ewe gives. | CHECKED | S15 |
| E2 | Breed and age also affect it, so each animal has its own limit. | PARTLY | S15 lists breed and age. "Each body has a limit" is a plain reading of that, not a quoted sentence. |
| E3 | Extra grain gives smaller and smaller gains, then none. | PARTLY | Search summary of a dairy **cattle** grazing trial ([CSIRO](https://publish.csiro.au/an/EA00076), page did not open). S15 says late-season extra grain may add fat and lower milk. |
| E4 | Too much grain, or a sudden change, upsets the rumen and can be dangerous. Add it slowly. | CHECKED | S16 |
| E5 | Too little food means less milk. | CHECKED | S15 (energy needs and negative energy balance) |
| E6 | "Feed input vs output ceiling" is a good parallel to rake. | Design choice | Not a science claim. |

No feed amounts are shown. The game's meter values are invented.

## F. Spec statements that are not game facts

- "Clutch, balancer and chain mechanisms are supported by patent documents": PARTLY. S10 and S11 support balancers. No clutch or chain patent was opened; S6, S13 and S14 support those instead.
- The links to the e-bike and car segments are design notes and were not checked.

## Changes from the spec for the engine build (#579)

These follow the lead notes and card #579 ("each has a sweet spot or real cost"), so none waits on an owner decision.

1. Balancer: shake is lowest at a middle weight and rises on both sides (B4).
2. Chain: the chain helps hold the back up and the hinge sets how much (C2). Lead note 4 keeps the middle sweet spot.
