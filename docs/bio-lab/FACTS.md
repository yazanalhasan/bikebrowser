# Biology lab: science facts (card LAB-F)

Checked 2026-12-25. Docs only. Companion file: [TEXT.md](TEXT.md).

**Scope.** Every science claim in `LAB-SCENES-SPEC-20261225.md` (its lead notes override its body) and every science claim in TEXT.md.

**Verdicts.**

- **VERIFIED**: the page or paper was downloaded on 2026-12-25 and supports the claim.
- **CARRIED**: verified in the spaceship fact check (card #369, `docs/spaceship/FACTS.md`, commit 9db005d4 on `docs/ship-dialogue`). Not reopened here.
- **CORRECTED**: a source was opened and the claim as written is wrong or too strong.
- **UNVERIFIED**: no opened source supports it. It is kept out of screen text unless the row says otherwise.
- **COMMON**: everyday engineering with no source opened. Used only in a garage card, with no figure.
- **GAME**: a game rule, not a claim about the real world.

A Wikipedia page is a summary. It supports a simple kid line, not a quoted figure.

## Stage 0: basic needs

| ID | Claim | Verdict | Source and support |
|---|---|---|---|
| S0-1 | Plants make food from carbon dioxide and water using light. | VERIFIED | [Wikipedia, photosynthesis](https://en.wikipedia.org/wiki/Photosynthesis): "synthesize food directly from carbon dioxide and water using energy from light" |
| S0-2 | Plants also need oxygen, including at the roots. | VERIFIED | [Wikipedia, waterlogging](https://en.wikipedia.org/wiki/Waterlogging_(agriculture)): "All plants, including crops, require air (specifically, oxygen) to respire" |
| S0-3 | Plants need mineral nutrients from what they grow in (N, P, K and others, plus micronutrients). | VERIFIED | [Wikipedia, plant nutrition](https://en.wikipedia.org/wiki/Plant_nutrition). Kid text says "plant food". |
| S0-4 | Too much water starves roots of oxygen and damages them. | VERIFIED | [University of Maryland Extension, overwatering](https://extension.umd.edu/resource/overwatered-indoor-plants): "Excess water reduces oxygen in the soil, which damages fine roots" |
| S0-5 | Too little water stops nutrient transport (spec). | UNVERIFIED | Not checked. TEXT says only "too little hurts". |
| S0-6 | Too much fertilizer salt can harm a plant. | VERIFIED | [University of Maryland Extension, salt deposits](https://extension.umd.edu/resource/mineral-and-fertilizer-salt-deposits-indoor-plants): salt deposits cause "desiccation or \"burning\" of tissues" |
| S0-7 | Too much light can lower a plant's photosynthesis. | VERIFIED | [Wikipedia, photoinhibition](https://en.wikipedia.org/wiki/Photoinhibition): "light-induced reduction in the photosynthetic capacity" |
| S0-8 | The health bar "rises, then falls" as water goes up. | GAME | Shape of the model, supported in direction by S0-4. |
| S0-9 | Bike tire: very low pressure makes riding harder; very high pressure makes it bumpy. | VERIFIED | [Wikipedia, bicycle tire](https://en.wikipedia.org/wiki/Bicycle_tire): low pressure "leads to increased rolling resistance"; high pressure costs energy in "vibrations to the bike" |

## Stage 1: Andes

| ID | Claim | Verdict | Source and support |
|---|---|---|---|
| S1-1 | High up, each breath holds less oxygen because the air pressure is lower. | VERIFIED | [Wikipedia, high altitude](https://en.wikipedia.org/wiki/Effects_of_high_altitude_on_humans): effects come from "reduced partial pressure of oxygen" |
| S1-2 | UV light is stronger at altitude. | VERIFIED | [WHO, ultraviolet radiation](https://www.who.int/news-room/fact-sheets/detail/ultraviolet-radiation): "UVR levels increase with altitude as the air is thinner" |
| S1-3 | "Halve the oxygen and the microbe's survival drops." | CORRECTED | Not true of all microbes. [Wikipedia, anaerobic organism](https://en.wikipedia.org/wiki/Anaerobic_organism): some do not need oxygen and some are harmed by it. TEXT says "our model microbe needs oxygen". The curve is GAME. |
| S1-4 | Cold-loving microbes keep their cell membranes fluid with special fats. | VERIFIED | [Wikipedia, psychrophile](https://en.wikipedia.org/wiki/Psychrophile): "adapt lipid membrane structures that have a high content of short, unsaturated fatty acids" |
| S1-5 | Extreme microbes use heat-shock and cold-shock proteins, compatible solutes, membrane changes and DNA repair. | VERIFIED in parts | S1-4, S2-2, S3-3, S7-3; [Wikipedia, cold shock response](https://en.wikipedia.org/wiki/Cold_shock_response). No single microbe needs to use all of them. |
| S1-6 | Llama blood takes up oxygen more strongly than human blood. | VERIFIED (abstract) | [Braunitzer et al. 1978, PubMed 669574](https://pubmed.ncbi.nlm.nih.gov/669574/): "explains ... the increased oxygen affinity of the llama hemoglobin, and consequently, the high-altitude respiration of the llama" |
| S1-7 | A gas engine makes less power in thin air. | VERIFIED | [Wikipedia, density altitude](https://en.wikipedia.org/wiki/Density_altitude): "reduced power production". |
| S1-8 | A turbocharger pushes more air into an engine to make more power. | VERIFIED | [Wikipedia, turbocharger](https://en.wikipedia.org/wiki/Turbocharger): "forcing more air into the engine in order to produce more power" |
| S1-9 | "The microbe carries its energy at altitude. Same thin air." (spec notebook line) | CORRECTED | The sourced microbe trick (S1-4) is about cold, not thin air. TEXT says "High mountains, different tricks". |

## Stage 2: Anatolia

| ID | Claim | Verdict | Source and support |
|---|---|---|---|
| S2-1 | Heat can make proteins lose their folded shape (denature). | VERIFIED | [Wikipedia, denaturation](https://en.wikipedia.org/wiki/Denaturation_(biochemistry)): proteins are "easily affected by heat"; cooked egg white is the usual example |
| S2-2 | Heat-shock proteins help refold heat-damaged proteins and help new ones fold. | VERIFIED | [Wikipedia, heat shock protein](https://en.wikipedia.org/wiki/Heat_shock_protein): "often function as chaperones in the refolding of proteins damaged by heat stress" |
| S2-3 | Cells make more of these helpers under heat stress. | VERIFIED | S2-2 page (upregulation in stress) |
| S2-4 | Helpers cannot save every protein; some damage does not reverse. | VERIFIED | S2-1 page: "Denaturation can also be irreversible." |
| S2-5 | Motor oil carries heat away from moving parts. | VERIFIED | [Wikipedia, motor oil](https://en.wikipedia.org/wiki/Motor_oil): "cools the engine by carrying heat away from moving parts" |
| S2-6 | "A 10 degree rise unfolds the protein." (spec predict) | CORRECTED | It depends on the protein and the starting warmth. TEXT says "much hotter". |
| S2-7 | "Oil protects from heat; heat-shock proteins protect from heat. Same problem." (spec notebook) | CORRECTED | They work in different ways (S2-5 moves heat, S2-2 repairs shape). TEXT says so. |

## Stage 3: Zagros

| ID | Claim | Verdict | Source and support |
|---|---|---|---|
| S3-1 | Water moves across a membrane toward the side with more dissolved stuff. | VERIFIED | [Wikipedia, osmosis](https://en.wikipedia.org/wiki/Osmosis): net movement to the "region of higher solute concentration" |
| S3-2 | A cell in very salty water loses water and shrinks. | VERIFIED | [Wikipedia, plasmolysis](https://en.wikipedia.org/wiki/Plasmolysis): "cells lose water in a hypertonic solution" |
| S3-3 | Cells hold water using compatible solutes such as glycerol and trehalose. | CARRIED | [PMC120784](https://pmc.ncbi.nlm.nih.gov/articles/PMC120784/) (yeast). Some microbes take in potassium instead: UNVERIFIED here, not on screen. |
| S3-4 | A camel's hump stores fat, not water. | VERIFIED | [Wikipedia, camel](https://en.wikipedia.org/wiki/Camel): "humps in fact are reservoirs of fatty tissue ... not water" |
| S3-5 | Reverse osmosis uses pressure to push water through a membrane and leave salt behind. | VERIFIED | [Wikipedia, reverse osmosis](https://en.wikipedia.org/wiki/Reverse_osmosis): "applies pressure to overcome osmotic pressure" |
| S3-6 | "The car needs coolant; the cell needs solutes. Same heat." (spec notebook) | CORRECTED (lead note 3) | The cell's problem in this stage is salt, not heat. |
| S3-7 | Low water activity limits life, on Earth and maybe on Mars. | UNVERIFIED | Not checked; not on screen. |

## Stage 4: Arabia

| ID | Claim | Verdict | Source and support |
|---|---|---|---|
| S4-1 | Simple diffusion speeds up in step with the concentration difference. | VERIFIED | [Wikipedia, Fick's laws](https://en.wikipedia.org/wiki/Fick%27s_laws_of_diffusion): flux is "directly proportional to the particle's concentration gradient" |
| S4-2 | Transport through membrane proteins levels off when the proteins are all busy. | VERIFIED, with a catch | [OpenStax Biology 2e, 5.2](https://openstax.org/books/biology-2e/pages/5-2-passive-transport): when all proteins are bound "they are saturated and the rate of transport is at its maximum". Saturation is clearest for carrier proteins; open channels level off only at very high concentrations. "Helper doors" covers both in kid text (lead note 2). |
| S4-3 | Membrane proteins move things into and out of cells; moving against the gradient costs energy. | CARRIED (proteins) / VERIFIED (energy) | [Wikipedia, membrane transport protein](https://en.wikipedia.org/wiki/Membrane_transport_protein); OpenStax page above (diffusion "expends no energy") |
| S4-4 | Wind is air moving from higher toward lower pressure. | VERIFIED (summary) | [Wikipedia, wind](https://en.wikipedia.org/wiki/Wind): "Wind is caused by differences in atmospheric pressure". Earth's spin bends the path of large winds, so the card says "pushes ... toward". |
| S4-5 | "Concentration difference doubles, speed doubles." | CORRECTED | True for simple diffusion only. The predict runs with helper doors closed. |
| S4-6 | "The dhow and the cell both go with the gradient or spend energy to go against it." (spec notebook) | CORRECTED | A sailboat can work its way upwind without an engine, so the parallel is wrong. TEXT keeps only "wind is air moving from high to low pressure". |
| S4-7 | Extreme microbes change their membrane fats. | VERIFIED for cold | S1-4 |

## Stage 5: Swahili Coast

| ID | Claim | Verdict | Source and support |
|---|---|---|---|
| S5-1 | Algae (zooxanthellae) live in coral and share food with it. | VERIFIED | [NOAA, zooxanthellae](https://oceanservice.noaa.gov/education/tutorial_corals/coral02_zooxanthellae.html) |
| S5-2 | Stressed coral expels the algae and turns white; warmth, light and pollution are stresses. | VERIFIED | [NOAA, coral bleaching](https://oceanservice.noaa.gov/facts/coral_bleach.html): "changes in conditions such as temperature, light, or nutrients" |
| S5-3 | A bleached coral is not dead; long stress can kill it. | VERIFIED | S5-2 page: "When a coral bleaches, it is not dead." |
| S5-4 | The algae give coral much of its color. | VERIFIED | S5-1 page |
| S5-5 | "A 2 degree rise bleaches coral." (spec predict) | UNVERIFIED as a threshold | No threshold page opened. TEXT says "warmer than usual ... for weeks"; the "weeks" is GAME pacing. |
| S5-6 | A sail catches wind and the mast holds it up. | COMMON | No source. |
| S5-7 | Overharvesting of Warburgia in East Africa. | UNVERIFIED | Not checked; not on screen. |
| S5-8 | Many extreme microbes depend on partners. | UNVERIFIED | Not checked; not on screen. |

## Stage 6: Yunnan

| ID | Claim | Verdict | Source and support |
|---|---|---|---|
| S6-1 | Red lettuce at 66 and 33 kPa had shorter leaves and less leaf area. | VERIFIED (full text) | [Yi and Park 2026, Phyton 95(1)](https://www.techscience.com/phyton/v95n1/65798), [PDF](https://www.techscience.com/phyton/v95n1/65798/TSP_Phyton-95-73450.pdf). Three weeks, one cultivar, n = 4. |
| S6-2 | Anthocyanin rose 41.3% at 66 kPa and 190.8% at 33 kPa. | VERIFIED as that one study's result | Same paper. Never on screen (lead note 1). |
| S6-3 | "Low pressure slows growth." | CORRECTED | Three limits. (a) In the same paper fresh weight fell but **dry weight tended to rise**. (b) The chambers kept the CO2 mass equal but did not hold oxygen; the authors point to low oxygen as a likely cause. (c) [He et al. 2013](https://www.ps.ueb.cas.cz/pdfs/phs/2013/03/17.pdf), lettuce at 25 kPa: hypobaria did not affect photosynthesis or biomass, while low oxygen lowered both. TEXT says "thin air", "this lettuce" and "smaller leaves". |
| S6-4 | "Low pressure makes lettuce redder." | CORRECTED (lead note 1) | He et al. 2013: the extra anthocyanin came with low oxygen. Say "thin air". |
| S6-5 | Anthocyanin is one of the plant's protective compounds. | VERIFIED | He et al. 2013 calls them "protective phytochemicals, including ... anthocyanins". Kid text: "red stuff that helps protect it". |
| S6-6 | A plane speeds up more slowly on takeoff in thin air, so it may need more runway. | VERIFIED (first half); runway is an inference | [Wikipedia, density altitude](https://en.wikipedia.org/wiki/Density_altitude): "will accelerate more slowly on takeoff". TEXT says "may need". |
| S6-7 | Chlorophyll rose at low pressure. | VERIFIED as that one study's result | Yi and Park 2026. Not on screen. |

## Stage 7: Space (no screen text here; the capstone bench owns it)

| ID | Claim | Verdict | Source and support |
|---|---|---|---|
| S7-1 | Tardigrades survive drying, strong radiation, outer space and great cold, partly in a dried "tun" state. | VERIFIED (summary) | [Wikipedia, tardigrade](https://en.wikipedia.org/wiki/Tardigrade): "They have survived exposure to outer space." Survival is for limited times, not for any dose. |
| S7-2 | Tardigrade proteins help protect DNA and help with drying. | VERIFIED (summary) | Same page (Dsup, CAHS); desiccation also CARRIED from [Wikipedia, tardigrade specific proteins](https://en.wikipedia.org/wiki/Tardigrade_specific_proteins) |
| S7-3 | Some bacteria repair radiation-damaged DNA unusually well. | CARRIED | [PMC6300522](https://pmc.ncbi.nlm.nih.gov/articles/PMC6300522) |
| S7-4 | Tardigrade antioxidant defense; DNA repair genes rise sharply after radiation. | UNVERIFIED | Not found on the pages opened. |
| S7-5 | Space Station bacteria changed compared with Earth relatives. | CARRIED (one species, 13 strains) | [NASA Ames](https://www.nasa.gov/centers-and-facilities/ames/ames-science/ames-space-biosciences/multi-drug-resistant-bacteria-found-on-iss-mutating-to-become-functionally-distinct/). These are drug-resistant germs; keep out of kid text. |
| S7-6 | ISS bacteria use mechanosensitive channels, more DNA repair and mobile genes to cope with space. | UNVERIFIED | S7-5 does not support these mechanisms. The spec says they are supported; no source was opened for them. |
| S7-7 | Yeast survives shock waves and perchlorate, and forms RNA-protein condensates (P-bodies) when stressed. | VERIFIED (lab test) | [PMC12526142](https://pmc.ncbi.nlm.nih.gov/articles/PMC12526142). "Emergency shelters" is a picture, not a quoted result. |
| S7-8 | CRISPR, genome recoding and pathway engineering are synthetic biology tools. | UNVERIFIED | Not checked; not on screen. |
| S7-9 | *Syntrichia caninervis* could be a pioneer plant for other worlds. | UNVERIFIED | A proposal at most; not checked; not on screen. |
| S7-10 | Mars soil has perchlorate. | CARRIED | [Wikipedia, Phoenix](https://en.wikipedia.org/wiki/Phoenix_(spacecraft)) |
| S7-11 | One gene module alone is not enough to survive. | GAME | Capstone model rule, not a real-world finding. |

## Open

**For Dr. Yazan:** nothing. No clinical logic is involved.

**For the lead:**

1. The spec's five Stage 7 modules differ from the capstone's eight (`docs/SPACE_CAPSTONE.md`, `docs/space-capstone` branch). Lead note 4 says station 7 opens the capstone bench, so the capstone list should win.
2. Stage 4 helper doors: see S4-2. Carrier proteins and channels do not level off equally.
3. Stage 6: the predict asks about leaf size, not growth speed (S6-3).
4. Rulings #393 and #394 (local names with opened sources and a native-speaker check): TEXT.md adds no local names. A later glossary card could add them.

**Still UNVERIFIED:** S0-5, S3-7, S5-5, S5-7, S5-8, S7-4, S7-6, S7-8, S7-9, and the potassium note in S3-3.
