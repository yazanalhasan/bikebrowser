# Car build fact check (card #511, car part)

Checked 2026-12-25 by `bikebrowser-npc-story`. Docs only. Rulings #286 and #284 apply: a real-world fact needs an opened source.
Lines are in [DIALOGUE.md](DIALOGUE.md).

**Verdicts**

- **VERIFIED:** a page I fetched supports it.
- **CORRECTED:** the spec wording is wrong or too broad; the fixed wording is given.
- **DERIVED:** follows by arithmetic from a verified rule.
- **UNVERIFIED:** no fetched page supports it. It is kept out of spoken facts, or is only a game rule.
- **GAME VALUE:** invented for play.

**Method and limits:** pages were fetched as raw text and searched by keyword; only the matched passages were read.
Search-result summaries do not count as evidence. Many sources are Wikipedia; a curriculum review with stronger
sources (textbooks, maker manuals) has not been done.

## Sources opened

| Key | Page |
|---|---|
| RAD | https://en.wikipedia.org/wiki/Radiator_(engine_cooling) |
| MOPAR | https://vehicleinfo.mopar.com/assets/publications/en-us/Ram/2022/2500_3500/om_html/GUID-3A6BBE78-770E-4E06-82C7-37CB48EB2E41.html |
| DIL | https://en.wikipedia.org/wiki/Crankcase_dilution |
| WT | https://en.wikipedia.org/wiki/Weight_transfer |
| BAL | https://en.wikipedia.org/wiki/Brake_balance |
| EBD | https://en.wikipedia.org/wiki/Electronic_brakeforce_distribution |
| DRUM | https://en.wikipedia.org/wiki/Drum_brake |
| DISC | https://en.wikipedia.org/wiki/Disc_brake |
| IDEAL | https://theautopian.com/an-engineer-describes-the-ideal-brake-curve-and-why-cars-have-such-vastly-different-brake-sizes |
| SUSP | https://en.wikipedia.org/wiki/Car_suspension |
| SHOCK | https://en.wikipedia.org/wiki/Shock_absorber |
| WASH | https://en.wikipedia.org/wiki/Washboarding |
| CRUMPLE | https://en.wikipedia.org/wiki/Crumple_zone |
| JOULE | https://en.wikipedia.org/wiki/Joule_heating |
| GRID | https://en.wikipedia.org/wiki/Electric_power_transmission |
| ENG800 | https://www.engineering.com/high-voltage-vehicles-why-800-volt-evs-are-on-the-rise/ |
| JAL800 | https://www.jalopnik.com/2029910/ev-differences-400-800-volt/ |
| HV | https://en.wikipedia.org/wiki/High_voltage |
| DRAG | https://en.wikipedia.org/wiki/Automobile_drag_coefficient |
| KAMM | https://en.wikipedia.org/wiki/Kammback |
| CAMEL | https://en.wikipedia.org/wiki/Camel |
| PACK | https://en.wikipedia.org/wiki/Pack_animal |
| SHEEP | https://en.wikipedia.org/wiki/Sheep |
| PSU | https://extension.psu.edu/animals-and-livestock/sheep/nutrition-and-feeding |
| JASHAK | https://en.wikipedia.org/wiki/Jashak_salt_dome |
| KAVIR | https://en.wikipedia.org/wiki/Dasht-e_Kavir |
| BISH | https://en.wikipedia.org/wiki/Bishapur |

Earlier checks reused: `docs/husbandry/facts/camel.md` (branch `docs/husbandry-facts-camel`, card #325).
Sheep and goat history is in `docs/husbandry/facts/sheep-goat.md` (card #321); no car line uses it.

## Cooling

| # | Claim | Verdict | Support |
|---|---|---|---|
| C1 | A thermostat keeps the engine near its best temperature by sending more or less coolant to the radiator | VERIFIED | RAD: the thermostat controls coolant flow "so that the engine continues to operate at optimum temperature". |
| C2 | Extra coolant in the tank makes the engine run cold (spec) | CORRECTED | Temperature is set by the thermostat (RAD). The slider is "cooling strength", per the lead note. |
| C3 | Running too cold is harmful: incomplete burning, fuel gets into the oil, wear | VERIFIED | MOPAR: continual operation below the normal range "can be harmful to the engine"; unburned fuel reaches the crankcase, "diluting the lubricating oil and causing rapid wear". DIL: in a cold or over-cooled engine "the fuel oil will condense". |
| C4 | Fuel condenses on cold cylinder walls | VERIFIED | DIL: condensation of fuel can occur "on the cooler parts of the cylinders". |
| C5 | Overcooling makes oil thicker (spec) | UNVERIFIED | No fetched passage states it for this case. Not spoken. |
| C6 | Thermostat opens at 70 °C, fully at 80-85 °C; fan starts at 95 °C (spec) | UNVERIFIED | No authoritative page opened for these figures, and they differ between cars. Do not show them as facts. Use game values. |
| C7 | A car climbing a hot hill works its cooling hard | VERIFIED | RAD: when "driving slowly up a steep hill whilst heavily laden on a hot day", the thermostat approaches fully open. |
| C8 | Engine coolant is under pressure; a hot cap is dangerous | VERIFIED in part | RAD: coolant is kept "at higher-than-atmospheric pressure to increase its boiling point". The burn warning is a safety rule drawn from this; no burn statistic was checked. |

## Braking

| # | Claim | Verdict | Support |
|---|---|---|---|
| B1 | Braking moves load toward the front | VERIFIED | WT: "under braking, weight transfer toward the front of the car can occur"; the nose dives. |
| B2 | Front brakes do more work, not all | VERIFIED | BAL: road cars typically 60-80% front bias. DRUM: front wheels "receive the majority of braking force". |
| B3 | Too much rear braking risks a spin (oversteer) | VERIFIED | BAL: oversteer is more likely with rearward bias. EBD: less pressure to the rear so it does not "lock up and cause a skid". |
| B4 | Locked front wheels mean you cannot steer | VERIFIED | EBD: preventing lock-up "helps maintain steering control". |
| B5 | ABS stops wheels locking | VERIFIED | EBD page: ABS releases pressure "to prevent lock-up". |
| B6 | Ideal brake distribution follows a parabola (spec) | UNVERIFIED as stated | IDEAL confirms engineers draw an "Ideal Brake Curve"; the passages read do not call it a parabola. Not spoken. |
| B7 | Ideal is all four wheels reaching the limit together | CORRECTED | Fine as a game target. Real cars hold the rear back so it does not lock first (EBD), so dialogue says "the back still helps", not "exactly together". |
| B8 | Disc brakes have no self-energizing effect; drums do and are harder to control (spec) | VERIFIED | DRUM: self-energizing "does make it harder for the driver to modulate". DISC: no self-servo action. Not spoken. |

## Suspension

| # | Claim | Verdict | Support |
|---|---|---|---|
| S1 | Ride comfort and handling work against each other | VERIFIED | SUSP: road holding/handling and ride quality "are at odds with each other". |
| S2 | Soft springs suit comfort; racing cars use stiff springs and ride bumpy | VERIFIED | SUSP: luxury cars have "soft springs"; a race car with heavy springs is "uncomfortably bumpy". |
| S3 | Dampers turn bounce energy into heat | VERIFIED | SHOCK: converts kinetic energy "typically heat" and damps spring oscillation. |
| S4 | A tire that leaves the road cannot grip; washboard roads can cost control | VERIFIED in part | WASH: hazardous for vehicles "too fast to maintain traction and control". That too-stiff springs make this car's tires hop is a GAME rule. |
| S5 | Active suspension can add energy (spec) | UNVERIFIED | Not checked. Not spoken. |
| S6 | "Soft rides nice, hard turns nice" | CORRECTED | Stiffer is not always better, above all on bumps. Dialogue says "firm", and the best band is in the middle. |

## Body strength

| # | Claim | Verdict | Support |
|---|---|---|---|
| K1 | A crumple zone deforms to make the stop take longer, lowering the average force | VERIFIED | CRUMPLE: average force "is inversely related to the time over which it is applied". |
| K2 | Soft ends and a rigid passenger cell, both in one car | VERIFIED | CRUMPLE: "the rigid non-deforming passenger compartment and the crumple zones in the front and the rear". |
| K3 | Stiffness `GJ` (torsion) explains this (spec) | CORRECTED | Removed per the lead note. Twisting stiffness is a different subject. |
| K4 | One "soft to hard" slider teaches it (spec) | CORRECTED | Two controls, per the lead note. |
| K5 | "Soft absorbs, hard protects" | VERIFIED as a simplification | From K1 and K2. Real structures are designed to crush in a controlled way; "soft" does not mean flimsy. |
| K6 | A lighter, stiffer body is faster (spec setting) | UNVERIFIED | Not spoken. |

## Battery voltage

Power = voltage × current. Wire heat = current² × wire resistance.

| # | Claim | Verdict | Support |
|---|---|---|---|
| V1 | Resistive heat goes with current squared | VERIFIED | JOULE: heat is the product of resistance "and the square of the current". |
| V2 | Same power, double voltage: half the current, one quarter the wire heat | VERIFIED | GRID: halving current "lowers the energy lost to conductor resistance by a factor of four". ENG800 and JAL800: half the current for the same charging speed. |
| V3 | "Double the voltage, quarter the heat loss" with no condition (spec) | CORRECTED | True only at the same power and the same wire. At the same current, power doubles and wire heat stays the same (DERIVED). |
| V4 | The whole car's heat falls to a quarter | CORRECTED | Say "wire heat". Rearranging the same cells into a higher-voltage pack also raises pack resistance, so heat inside the cells does not drop the same way (DERIVED: current halves, series resistance rises about four times). |
| V5 | 800 V costs more and needs redesigned, better-insulated parts | VERIFIED | JAL800: "there is one great downside to the 800-volt designs, and that's cost". ENG800: needs redesigned circuits for insulation; "equipment costs tend to be higher". |
| V6 | 800 V parts are harder to find | UNVERIFIED in that wording | A search summary only said 400 V parts have more suppliers. The line `car.q5.cost` is a game statement; change to "cost more" if the curriculum owner wants facts only. |
| V7 | One bad cell matters more in an 800 V pack (spec: stricter cell quality) | UNVERIFIED | A higher-voltage pack needs more cells in series, but no opened page supports the failure claim. `car.q5.cells` is a game rule pending a source. |
| V8 | Fast charging at 800 V needs a charger that can do it | VERIFIED | ENG800: full advantage needs "more powerful charging stations". |
| V9 | High voltage can give a dangerous shock | VERIFIED | HV: voltages over about 50 volts can usually drive dangerous current through a person. "Deadly" is within this. |
| V10 | Wire heat 100 and 25; all prices | GAME VALUE | The 4:1 ratio is real under V2; the numbers are not measurements. Real losses are not this clean. |

## Aerodynamics (spec system, no quest)

| # | Claim | Verdict | Support |
|---|---|---|---|
| A1 | Drag grows with the square of speed; shape and front area matter | VERIFIED | DRAG: "Aerodynamic drag increases with the square of speed"; "frontal area ... and the drag coefficient". |
| A2 | Low-drag shape trades against room and practicality | VERIFIED | KAMM: a compromise between "everyday utility" and drag coefficient. |
| A3 | "The wind doesn't care about your cargo" | GAME VALUE | A character line, not a fact. Not used yet. |

## Camel and sheep

| # | Claim | Verdict | Support |
|---|---|---|---|
| H1 | The hump stores fat, not water | VERIFIED | CAMEL: humps are "reservoirs of fatty tissue ... not water". |
| H2 | A camel stores water in a tank it can be topped up to (spec "water storage") | CORRECTED | Lines speak of thirst tolerance. CAMEL: drunk water is held in the bloodstream. |
| H3 | Camels go a long time without water, with limits | VERIFIED | CAMEL: can drink as seldom as once in 10 days and lose up to 30% of body mass; card #325: "days to weeks". |
| H4 | A camel carries a load | VERIFIED | PACK: lists camels; maximum load "roughly 300 kg". Not spoken. |
| H5 | Camel loads should be even on both sides | UNVERIFIED | No camel-specific page opened (one refused the fetch). `car.q2.parallel` is Jamilla's own habit, not a fact claim. |
| H6 | Poor pasture means a sheep grows less | VERIFIED | SHEEP: "Mature weight varies with breed and nutrition". PSU: supplements may be needed when pastures lack energy and protein. |
| H7 | A camel's legs carry; the hump saves food energy | VERIFIED in part | Fat reserve: CAMEL. That legs bear the load is plain anatomy; no page was checked. |
| H8 | A bigger animal carries more but needs more care (voltage parallel) | UNVERIFIED | Worded with "may" as Jamilla's advice. Weak parallel; see open items. |

## Setting

| # | Claim | Verdict | Support |
|---|---|---|---|
| Z1 | The Zagros has salt domes, including Jashak | VERIFIED | JASHAK: "lies in the Zagros Mountains in southwestern Iran". |
| Z2 | "Zagros salt desert" (spec) | CORRECTED | The Great Salt Desert (Dasht-e Kavir) lies "in the middle of the Iranian Plateau" (KAVIR), not in the Zagros. Dialogue says "hot, salty country". |
| Z3 | Bishapur is by a river | VERIFIED | BISH: next to the Shapur River. No car line uses it. |
| Z4 | Camels and sheep share this car scene | GAME VALUE | Whether camel herding belongs in this exact area was not checked. |
| Z5 | The student racing team saying, "a design that cannot be built in time equals no design" (spec) | UNVERIFIED | No source. Not attributed to anyone; Zuzu says the idea in Zuzu's own words. |
| Z6 | The dream frame needs a giant oven | GAME VALUE | A story device, not a claim about all light materials. |
