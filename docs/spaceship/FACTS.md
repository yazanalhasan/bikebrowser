# Spaceship and capstone: science facts (card #369)

Checked 2026-12-25. Docs only.

**Scope.** Every science claim in two documents:

- **[S]** `SPACESHIP-SPEC-20261225.md` (the lead notes at its end override its body)
- **[C]** `docs/SPACE_CAPSTONE.md` on branch `docs/space-capstone`

plus the claim list on card #369. Card #369 names `docs/space/facts/space-capstone.md` as its output; this file is under `docs/spaceship/` because this run could write only there.

**Verdicts.**

- **VERIFIED**: the page was downloaded on 2026-12-25 and the quoted words are on it.
- **CORRECTED**: a source was opened and the claim as written is wrong or too strong.
- **UNVERIFIED**: no opened source supports it. Keep it out of game text.

A "Wikipedia" source is a summary. It is good enough to write a number-free kid line, not to quote a figure as settled.

Invented worlds, modules, microbes, story and game units are not claims (ruling #286) and are not listed.

## 1. Flight and engines

| # | Claim | In | Verdict | Source | Supporting line |
|---|---|---|---|---|---|
| F1 | In space there is no air to push on. A rocket moves by throwing mass out the back. | S | VERIFIED | [NASA Glenn, rocket thrust](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/rocket-thrust/) | "That’s why a rocket will work in space, where there is no surrounding air, and a gas turbine or propeller will not work." |
| F2 | A rocket carries its own oxidizer. A jet takes oxygen from the air. | S | VERIFIED | [NASA Glenn, liquid rocket](https://www.grc.nasa.gov/www/k-12/airplane/lrockth.html) | "Since the oxidizer is carried on board the rocket, rockets can generate thrust in a vacuum where there is no other source of oxygen." |
| F3 | A jet has an intake and a nozzle. A rocket has only a nozzle. | S | VERIFIED (inferred from two pages) | [NASA, how jet engines work](https://www.grc.nasa.gov/www/k-12/UEET/StudentSite/engines.html); F2 page | "The engine sucks air in at the front with a fan." The rocket page shows propellant pumped from tanks, with no intake. |
| F4 | A plane uses air to make lift. | S | VERIFIED | [NASA Glenn, lift](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/what-is-lift/) | "Lift is a mechanical aerodynamic force produced by the motion of the airplane through the air." |
| F5 | A boat floats because water pushes up. | S | VERIFIED | [NASA Glenn, buoyancy](https://www.grc.nasa.gov/www/k-12/WindTunnel/Activities/buoy_Archimedes.html) | "Archimedes Principle states that the buoyant force on a submerged object is equal to the weight of the fluid that is displaced by the object." |
| F6 | A car pushes on the ground using friction. | S | UNVERIFIED (no page opened) | none | Standard physics; not needed on screen. |
| F7 | Rocket equation: change in speed depends on exhaust speed and on full mass divided by empty mass. | S | VERIFIED (never on screen: no formulas) | [NASA Glenn, ideal rocket equation](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/ideal-rocket-equation/) | "This equation is called the ideal rocket equation." |
| F8 | "More fuel = heavier = slower acceleration. Fuel drags you down." | S | **CORRECTED** (lead note 1) | F7 page | More propellant raises the full-to-empty mass ratio, so the final speed goes **up**. The start is slower. The game must show both. "Up to a limit": a rocket heavier than its thrust does not lift off. |
| F9 | Most of a rocket going to orbit is propellant. | S | VERIFIED | F7 page | "From the ideal rocket equation, 90% of the weight of a rocket going to orbit is propellant weight." |
| F10 | One stage alone is impractical for reaching orbit. | S | VERIFIED, softened: very hard, not proven impossible | [Wikipedia, single-stage-to-orbit](https://en.wikipedia.org/wiki/Single-stage-to-orbit) | "To date, no Earth-launched SSTO launch vehicles have ever been flown" and "reusable SSTO vehicles are typically an impractical choice" |
| F11 | Rockets drop empty parts so the rest is lighter. | S | VERIFIED | [NASA, booster staging](https://www.nasa.gov/aeronautics/aeronautics-stem/bga/booster-staging-interactive/) | "In order to lighten the weight of the vehicle to achieve orbital velocity, most launchers discard a portion of the vehicle in a process called staging." |
| F12 | Three stages is best. | S | **CORRECTED** (lead note 3) | [Wikipedia, multistage rocket](https://en.wikipedia.org/wiki/Multistage_rocket) | "each staging event is a possible point of launch failure, due to separation failure, ignition failure, or stage collision." |
| F13 | Three-stage figures: 200 s, 2.8, 4.5, 7.9 km/s. | S | UNVERIFIED; do not print (lead note 3) | none | |
| F14 | Low orbit speed is about 7.8 km/s, about 17,500 mph. | S | VERIFIED as "about 17,000 mph" (the spec's 7.9 km/s is high) | [Wikipedia, low Earth orbit](https://en.wikipedia.org/wiki/Low_Earth_orbit) | "about 7.8 km/s (4.8 mi/s), which translates to 28,000 km/h (17,000 mph)." |
| F15 | A rocket burns best at one mix of fuel and oxidizer. Too much oxidizer is not better. | lead note 2 | VERIFIED, with a catch | [Wikipedia, rocket propellant](https://en.wikipedia.org/wiki/Rocket_propellant) | "most rockets run fuel-rich mixtures, which result in lower theoretical exhaust velocities." The best engineering mix is not the mix with the most energy. Say "best mix", not "perfect burn". |
| F16 | With little oxidizer the push drops; "at high oxidizer, thrust returns". | S | **CORRECTED** (lead note 2) | F15 page | Push rises to a best mix, then falls. |
| F17 | Oxidizer is the rocket's "nose ring": without it the system loses control. | S | **CORRECTED** (lead note 2) | F2 page | Oxidizer lets fuel burn. It does not steer. |

## 2. Coming home

| # | Claim | In | Verdict | Source | Supporting line |
|---|---|---|---|---|---|
| H1 | Coming back from orbit, the ship meets air at about 17,500 mph. | S | VERIFIED as "about 7.8 km/s (17,000 mph)" | [Wikipedia, atmospheric entry](https://en.wikipedia.org/wiki/Atmospheric_entry) | "entry from low Earth orbit where entry velocity is approximately 7.8 km/s (28,000 km/h; 17,000 mph)." |
| H2 | Mach near 25. | S | UNVERIFIED | none | |
| H3 | The air gets so hot its molecules break apart. | S | VERIFIED | H1 page | "When air is processed by a shock wave, it is superheated by compression and chemically dissociates through many different reactions." |
| H4 | A blunt shape keeps heat away from the craft. | S | VERIFIED | H1 page | "If the reentry vehicle is made blunt, air cannot \"get out of the way\" quickly enough, and acts as an air cushion to push the shock wave and heated shock layer forward" |
| H5 | An ablative shield protects by wearing away. | S | VERIFIED | [NASA Ames, Orion heat shield](https://www.nasa.gov/feature/ames/after-15-years-1000-tests-orion-s-heat-shield-ready-to-take-the-heat) | "An ablator burns off in a controlled fashion, transferring heat away from the spacecraft." |
| H6 | Ablative shields are "ceramic material". | S | **CORRECTED** | [Wikipedia, AVCOAT](https://en.wikipedia.org/wiki/AVCOAT) | Apollo's shield: "It is composed of silica fibers in an epoxy novolac resin." |
| H7 | Apollo used an ablative shield. | S | VERIFIED | H6 page | "The original AVCOAT was used for the Apollo Command Module heat shield." |
| H8 | Soyuz uses an ablative shield. | S | VERIFIED (summary) | [Wikipedia, Soyuz spacecraft](https://en.wikipedia.org/wiki/Soyuz_(spacecraft)) | "21mm to 28mm thick ablator (glass-phenolic composite)" |
| H9 | Shenzhou uses an ablative shield. | S | UNVERIFIED | none | The Shenzhou page opened does not say it. |
| H10 | The Space Shuttle used silica tiles and reinforced carbon-carbon. These were reusable, not ablative. | S, lead note 4 | VERIFIED | [Wikipedia, Shuttle thermal protection](https://en.wikipedia.org/wiki/Space_Shuttle_thermal_protection_system) | "Previous spacecraft generally used ablative heat shields which burned off during reentry and so could not be reused." / "By contrast, the reusable shuttle required a reusable thermal protection system." |
| H11 | "The shield doesn't not burn, it burns slowly." | S | **CORRECTED**: true of ablative shields only | H5, H10 pages | Say "This kind of shield wears away." Never say every shield burns. |

## 3. Life support

| # | Claim | In | Verdict | Source | Supporting line |
|---|---|---|---|---|---|
| L1 | ESA's MELiSSA uses *Limnospira indica* to make oxygen and food. | S | VERIFIED (tested; not yet in routine use) | [DLR, 2025 experiment report](https://www.dlr.de/en/rb/latest/news/2025/successful-realisation-of-the-arthrospira-c-experiment-at-the-musc) | "Limnospira indica not only successfully produces oxygen in this continuous set-up but can also serve as a food source in closed systems" |
| L2 | MELiSSA aims at a closed loop that turns waste into oxygen, water and food. | S | VERIFIED (summary) | [Wikipedia, MELiSSA](https://en.wikipedia.org/wiki/MELiSSA) | "to ideally create an artificially closed ecosystem to autonomously recycle the wastes to oxygen, water and food with only the input of energy" |
| L3 | The Space Station recovers most of its water. | S | VERIFIED | [NASA, water recovery milestone](https://www.nasa.gov/missions/station/iss-research/nasa-achieves-water-recovery-milestone-on-international-space-station/) | "we can reach total water recovery of 98%, thanks to the brine processor." |
| L4 | The Station remakes some of its air. | S | VERIFIED (demonstrator) | [ESA, Advanced Closed Loop System](https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/Research/Advanced_Closed_Loop_System) | "The new system recycles half of the carbon dioxide" |
| L5 | A fully closed loop has not been achieved in space. | S, lead note 5 | VERIFIED | [ESA, life support](https://www.esa.int/sv/articles/life-support) | "the system still needs regular refills and fresh filters." |
| L6 | Closing the loop costs mass and power. | lead note 5 | VERIFIED | [NASA, Swickrath et al.](https://ntrs.nasa.gov/api/citations/20110008543/downloads/20110008543.pdf) | "Greater air and water loop closure reduce consumables mass at the expense of increased nonconsumables mass and power requirements." |
| L7 | "Everything must recycle: there is no resupply ship." | S | **CORRECTED** as a real-world rule; fine as this mission's rule | L6 page | "the optimal level of loop closure is heavily dependent upon mission requirements such as duration" |
| L8 | Long missions need living (bioregenerative) life support. | S | UNVERIFIED as "need"; it is one approach being studied | [Wikipedia, bioregenerative life support](https://en.wikipedia.org/wiki/Bioregenerative_life_support_system) | The page describes such systems; it does not show they are required. |

## 4. Mars, the launch window, the monsoon

| # | Claim | In | Verdict | Source | Supporting line |
|---|---|---|---|---|---|
| M1 | A good launch window to Mars comes about every 26 months. | S | VERIFIED | [NASA, Mars exploration timeline](https://science.nasa.gov/planetary-science/programs/mars-exploration/mission-timeline/) | "about once every 26 months they are aligned in a way that allows the most energy-efficient trip to Mars." |
| M2 | The flight takes about 9 months. | S | **CORRECTED**: it depends on the path | [Wikipedia, human mission to Mars](https://en.wikipedia.org/wiki/Human_mission_to_Mars) | "uses low-energy transfers of about six months each way" |
| M3 | Then wait about one year for the trip home. | S | **CORRECTED** | M2 page | "with a stay of roughly 500 days (16 mo) at Mars while waiting for the return window, for a total of about 1,000 days." |
| M4 | A mission takes 2.5 to 3 years. | S | VERIFIED as "about 1,000 days" for one mission type; shorter plans exist | M2 page | "Shorter Mars mission plans have round-trip flight times of 400 to 450 days" |
| M5 | A wrong launch date means you miss Mars. | S | UNVERIFIED as absolute | M2 page | Other dates need "significantly higher energy". Say "you cannot reach it with this ship". |
| M6 | Ships sailed with monsoon winds that switch direction with the season. | S | VERIFIED | [UC Berkeley ORIAS](https://orias.berkeley.edu/node/168) | "Ships could travel during the winter months south with the monsoon winds. Then in the summer the winds reverse direction and ships could easily travel north." |
| M7 | Miss the monsoon and wait six months. | S | UNVERIFIED (number) | none | Say "wait until the wind turns". |

Lead note 6 keeps the launch-window figures off screen until sourced. M1 is now sourced. M2 and M3 are wrong as written. The dialogue uses no numbers; the lead may turn M1 on.

## 5. Capstone: worlds (SPACE_CAPSTONE.md sections 3 and 11)

| # | Claim | In | Verdict | Source | Supporting line |
|---|---|---|---|---|---|
| W1 | Mars surface pressure 6.36 mb, 4.0 to 8.7 by season. | C | VERIFIED | [NASA Mars fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html) | "Surface pressure: 6.36 mb at mean radius (variable from 4.0 to 8.7 mb depending on season)" |
| W2 | Mars average temperature about -59 C. | C | VERIFIED | W1 page | "Average temperature: ~214 K (-59 C)" |
| W3 | Mars air is 95.1% carbon dioxide. | C | VERIFIED | W1 page | "Carbon Dioxide (CO2) - 95.1%" |
| W4 | Mars gravity 3.73 m/s2; day 24.66 hours. | C | VERIFIED | W1 page | Table rows "Surface gravity (mean) (m/s2) 3.73" and "Length of day (hrs) 24.6597" |
| W5 | Strong evidence for a salty ocean under Europa's ice. | C | VERIFIED | [NASA Science, Europa Clipper](https://science.nasa.gov/mission/europa-clipper/) | "There is strong evidence Jupiter's moon Europa has a saltwater ocean" |
| W6 | Europa Clipper launched 14 October 2024. | C | VERIFIED | W5 page | "LaunchED Oct." and "14, 2024, on a journey to explore Europa". The JPL link in [C] answered 403 to this check; use this one. |
| W7 | Europa's surface has strong radiation. | #369 | VERIFIED (summary) | [Wikipedia, Europa](https://en.wikipedia.org/wiki/Europa_(moon)) | "equivalent to a daily dose of about 5.4 Sv (540 rem)" |
| W8 | Phoenix found perchlorate in Mars soil. | #369 | VERIFIED (summary) | [Wikipedia, Phoenix](https://en.wikipedia.org/wiki/Phoenix_(spacecraft)) | "The presence of almost 0.5% perchlorates in the soil was an unexpected finding" |
| W9 | A Mars "special region" is where Earth life could probably multiply. | C | VERIFIED | [COSPAR policy, July 2024](https://cosparhq.cnes.fr/assets/uploads/2024/07/PP-Policy_SRT_220-July-2024.pdf) | "A Special Region is defined as a region within which terrestrial organisms are likely to replicate." |

## 6. Capstone: biology

| # | Claim | In | Verdict | Source | Supporting line |
|---|---|---|---|---|---|
| B1 | Twelve *E. coli* populations started in 1988; about 6.7 generations a day. | C | VERIFIED | [PMC5607360](https://pmc.ncbi.nlm.nih.gov/articles/PMC5607360) | "Twelve populations were started the same ancestral strain of Escherichia coli in 1988." / "allows log2 100≈6.7 generations each day." |
| B2 | Their fitness gains slow but keep coming. | C | VERIFIED | B1 page | "Their rate of improvement slows over time, as it becomes more difficult to achieve further gains" |
| B3 | Frances Arnold won a 2018 Nobel Prize for directed evolution of enzymes. | C | VERIFIED (was UNVERIFIED in [C]) | [Caltech news](https://www.caltech.edu/about/news/frances-arnold-wins-2018-nobel-prize-chemistry-83926) | "has won the 2018 Nobel Prize in Chemistry for \"the directed evolution of enzymes,\"" |
| B4 | *D. radiodurans* survives about 5,000 Gy. About 5 to 10 Gy can kill a person. | C | VERIFIED | [PMC6300522](https://pmc.ncbi.nlm.nih.gov/articles/PMC6300522) | "show no loss of viability after exposure to IR doses up to 5 kGy." / "5–10 Gy are lethal to most vertebrates, including humans" |
| B5 | It keeps several copies of its DNA, which helps repair. | C | VERIFIED (summary) | [Wikipedia, D. radiodurans](https://en.wikipedia.org/wiki/Deinococcus_radiodurans) | "accomplishes its resistance to radiation by having multiple copies of its genome." |
| B6 | Some life grows in the cold. | C (module idea) | VERIFIED (summary) | [Wikipedia, psychrophile](https://en.wikipedia.org/wiki/Psychrophile) | "extremophilic organisms that are capable of growth and reproduction in low temperatures" |
| B7 | Helper proteins (heat-shock proteins) help other proteins fold or refold after heat. | C, #369 | VERIFIED (summary) | [Wikipedia, heat shock protein](https://en.wikipedia.org/wiki/Heat_shock_protein) | "Heat shock proteins often function as chaperones in the refolding of proteins damaged by heat stress." |
| B8 | Cells hold on to water in salty places with safe small molecules. Yeast uses glycerol. | C, #369 | VERIFIED | [PMC120784](https://pmc.ncbi.nlm.nih.gov/articles/PMC120784/) | "glycerol and trehalose, low-molecular-weight compounds serving as compatible solutes to adjust intracellular water activity and to protect biomolecules from denaturation" / "Accumulation of the osmolyte glycerol ... is of central importance." |
| B9 | Proteins in cell walls (membranes) move things in and out. | C | VERIFIED (summary) | [Wikipedia, membrane transport protein](https://en.wikipedia.org/wiki/Membrane_transport_protein) | "involved in the movement of ions, small molecules, and macromolecules ... across a biological membrane." |
| B10 | Coral and its algae partners feed each other. | #369 | VERIFIED | [NOAA Ocean Service](https://oceanservice.noaa.gov/education/tutorial_corals/coral02_zooxanthellae.html) | "as much as 90 percent of the organic material photosynthetically produced by the zooxanthellae is transferred to the host coral tissue." The figure is a maximum, and it is of the food the algae make, not "of the coral's energy". |
| B11 | If the coral loses its partners too long, it can starve. | C (partner risk) | VERIFIED | B10 page | "coral bleaching can result in the coral's eventual starvation and death." |
| B12 | Plants can keep making food at low total air pressure. | C, #369 | VERIFIED for lettuce at 25 kPa | [He et al. 2013, Photosynthetica](https://www.ps.ueb.cas.cz/pdfs/phs/2013/03/17.pdf) | "Net photosynthetic rate (PN) was not affected by total pressure." Low **oxygen** for 10 days did reduce it. Thin air is not automatically harder for a leaf. |
| B13 | Low pressure makes red lettuce redder (anthocyanin). | #369 | **CORRECTED** | B12 page | In that study the rise came with low oxygen: "hypobaric-grown lettuce plants (25 kPa ≈ 25% of normal pressure) exposed to hypoxia (6 kPa pO2 ≈ 29% of normal pO2) during the final 3 d ... had ... increased synthesis of anthocyananins" (source's spelling). |
| B14 | Some pigments protect cells from light damage, and pigments absorb some light. | C | VERIFIED (summary) | [Wikipedia, carotenoid](https://en.wikipedia.org/wiki/Carotenoid) | "they absorb light energy for use in photosynthesis, and they provide photoprotection" |
| B15 | A pigment shields against **radiation** such as X-rays or space radiation. | C (`sun_pigment`) | UNVERIFIED | none | B14 is about light. Keep the module invented ("imagine"). |
| B16 | Tardigrades survive drying with special proteins. | #369 | VERIFIED (summary) | [Wikipedia, tardigrade specific proteins](https://en.wikipedia.org/wiki/Tardigrade_specific_proteins) | "These proteins help tardigrades survive desiccation" |
| B17 | Tardigrades survive drying because of trehalose sugar. | #369 | **CORRECTED** | B16 page | "the levels are insufficient to provide protection from extreme conditions." |
| B18 | Bacteria on the Space Station changed compared with Earth relatives. | #369 | VERIFIED (13 strains of one species) | [NASA Ames](https://www.nasa.gov/centers-and-facilities/ames/ames-science/ames-space-biosciences/multi-drug-resistant-bacteria-found-on-iss-mutating-to-become-functionally-distinct/) | "under stress, the ISS isolated strains were mutated and became genetically and functionally distinct compared to their Earth counterparts." Not kid text: these are drug-resistant germs. |
| B19 | Yeast can live through perchlorate and shock waves. | #369 | VERIFIED (lab test, 100 mM sodium perchlorate) | [PMC12526142](https://pmc.ncbi.nlm.nih.gov/articles/PMC12526142) | "We observe that yeast survive shock waves and perchlorate treatment—two stressors relevant to Mars." |

## 7. Capstone: protecting other worlds

| # | Claim | In | Verdict | Source | Supporting line |
|---|---|---|---|---|---|
| P1 | The Outer Space Treaty, Article IX, asks states to avoid harmful contamination, both ways. | C | VERIFIED (treaty text) | [UNOOSA, Outer Space Treaty](https://www.unoosa.org/oosa/en/ourwork/spacelaw/treaties/outerspacetreaty.html) | "so as to avoid their harmful contamination and also adverse changes in the environment of the Earth resulting from the introduction of extraterrestrial matter" |
| P2 | COSPAR sorts missions into Categories I to V. | C | VERIFIED | W9 policy | "Category I missions comprise all types of missions to a target body which is not of direct interest" ... "Category V missions comprise all Earth-return missions". The July 2024 edition was opened; search results suggest a later one exists. |
| P3 | Article IX's principles are customary international law. | C | UNVERIFIED (not re-checked) | none | Not for game text. |

## 8. Real-world checks on names and settings

- A launch site in Yunnan is game story. No source says a real one exists, and no line should claim it.
- A microbe community living on another planet is invented. Say "imagine".

## 9. Allowed game text

Only these may be shown as real. Keep the wording this simple; add no numbers.

1. There is no air in space to push against. A rocket throws stuff out the back. (F1)
2. A rocket brings its own oxidizer. A jet uses air. (F2)
3. A rocket burns best with the right mix. (F15)
4. More fuel means a slower start and, up to a point, a higher top speed. (F7, F8)
5. Rockets drop empty parts to get lighter. (F11)
6. Every stage is one more thing that can go wrong. (F12)
7. Coming home, the ship hits the air very fast and gets very hot. (H1, H3)
8. Some heat shields wear away on purpose. The Space Shuttle's tiles did not. (H5, H10)
9. The Space Station reuses most of its water. No spaceship recycles everything yet. (L3, L5)
10. More recycling needs more machines and power. (L6)
11. Mars is easier to reach at some times than others. (M1, M5)
12. Sailors waited for the monsoon wind to turn. (M6)
13. Scientists protect other worlds from Earth germs, and Earth from space stuff. (P1)
14. Scientists watch bacteria change over many generations. (B1, B2)
15. Some tiny living things can fix their DNA very well. (B4, B5)
16. Coral and tiny algae share food. (B10)
17. Cells have helpers for heat, ways to hold water in salt, and tiny pumps. (B7, B8, B9)

## 10. Open

- **For the lead:** turn on "about every 26 months" (M1)? The script is number-free until then.
- **For the lead:** [C]'s `sun_pigment` says "radiation". B14 supports light only.
- **Still UNVERIFIED:** F6, F13, H2, H9, L8, M5, M7, B15, P3.
- **Reopen with a primary source before quoting any figure:** rows marked "summary".
