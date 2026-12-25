# Six regions, one ship, one habitat

**PROPOSAL.** Andes, Arabian, Anatolia and Zagros rows come only from arc.md s5 and `regions.js`; their own packs are not written here and may change them. Every partner contribution below is a game assignment, not a claim about what a real region supplies.

## Headline pairs (owner's region table, 2026-12-25)

| Region | Language lesson | STEM concept | Fit with arc.md order |
|---|---|---|---|
| Mexico & Andes | Quechua greetings, counting | Altitude and battery efficiency | Fits after e-bike |
| Anatolia | Turkish numbers, directions | Combustion engine basics | Opens after the motorcycle, so this revisits Build 3 |
| Zagros | Kurdish/Persian phrases | Desert cooling physics | Fits after the car (cooling) |
| Arabia | Arabic greetings | Buoyancy and sailing | Opens after the boat, so this revisits Build 5 |
| Swahili Coast | Swahili phrases | Wind and monsoon patterns | Fits, and sets up plane crosswinds |
| Yunnan | Mandarin basics | Aerodynamics and flight | Opens after the plane, so this applies Build 6 |

"Revisits" rows are fine as applied tests in a new place; they should not re-teach the build from zero.

Rule from arc.md s3: each spacecraft module needs a regional contribution, a material or design choice, a test and a principle. Each partner hands back a **record** (a graph, a log, a setting), not just a material.

| Region (opens with) | Record the child brings home | Spacecraft modules | Act 3 reuse |
|---|---|---|---|
| Mexico & Andes (e-bike) | Cold-pack energy records | Power | Battery behaviour in a cold night |
| Anatolian Plateau (motorcycle) | Frame load traces and mass | Frame/hull, materials certification | Habitat structure |
| Zagros / Iranian Plateau (car) | Weathered versus fresh alloy samples | Materials certification, life-support fittings | Corrosion in alien soil and air |
| Arabian Region (boat) | Heat log | Thermal shielding and control | Heat cycles, water saving |
| East African / Swahili Coast (boat) | Drift chart; salinity and restoration survey; standardize-and-dose method | Guidance/navigation, landing approach, greenhouse payload | Salty substrate; restoration before extraction; concentration thresholds |
| Yunnan / Xishuangbanna (plane) | Sensor package trial; layered-light result; half-life and accumulation model | Power, communication, guidance, greenhouse payload, life support | Monitoring through night; layered crops; **build-up of a substance in a closed loop** |

**Propulsion** and **landing legs** have no clear regional owner above; arc.md reuses the car and motorcycle traces for landing. Assign them when the other four packs are written.

**The thread into Act 3.** The dose math becomes environmental math (arc.md: dose-response becomes environmental concentration thresholds). The medicine half-life plot is the same shape as salt or waste building up in a habitat loop: what comes in, what clears, and whether the level settles inside the window. Jamilla's first two-patch drawing becomes the two empty habitat plots. The ethics carry too: ask before taking, credit who showed you, test before release.

## Ready-to-queue

| Agent | Priority | Depends-on | Acceptance | Verify |
|---|---|---|---|---|
| bikebrowser-lead | normal | #199, the four other region briefs | Module-by-region table agreed, every one of the ten modules has a contribution and a test | doc review |
| bikebrowser-engine-gameplay | low | that table, #66 | Planner module rows name a regional record as data; no per-region code branch (s8.2) | `node --test tests/planner-records.test.mjs` |
