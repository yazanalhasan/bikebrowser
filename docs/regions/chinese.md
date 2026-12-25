# Region design pack: Yunnan / Xishuangbanna (`chinese`, Mandarin)

Status: **PROPOSAL** (docs only, board card #213). Nothing here is built, and no character, place or line of dialogue is final.

Tags: **[opened]** = I read the page (through a fetch tool that returns a summary of it); **[search]** = seen only in a search result, open it before shipping the claim; **[proposal]** = game design, not a fact; **[native check]** = a Mandarin speaker must confirm.

## Headline: Mandarin basics + aerodynamics and flight

(Owner's region table, 2026-12-25.)

**Language lesson** (all **[native check]**):

1. 你好 nǐ hǎo (hello), 谢谢 xièxie (thank you), 请 qǐng (please).
2. Counting 一 yī, 二 èr, 三 sān, 四 sì, 五 wǔ; tone practice with tone-shape cards.
3. Flight words: 风 fēng (wind), 飞机 fēijī (aeroplane), 翅膀 chìbǎng (wing), 高 gāo (high). Use them to read the survey request.

**STEM concept:** lift depends on air density, speed, wing area and shape. The child has just built the plane (Build 6); here it has to work over high ground with a payload.

**Headline quest, "Thin-air survey"** (play first; it delivers the sensors used below):
- **Predict:** at a high field, will the same plane need more, less or the same take-off speed?
- **Test:** change one thing at a time: air density, speed, wing area, payload. Changed run: add the sensor package and a crosswind.
- **Name:** lift = lift coefficient x (density x speed^2 / 2) x wing area **[opened]** https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/lift-equation/ . From that equation: with density at 0.8 of the reference (exercise value), the same lift needs about 12% more speed.
- **Mechanic:** Build 6 wind-tunnel rig (not yet built) with a density dial; replay side by side.

**Task Y0** (before Y4): bikebrowser-engine-gameplay, normal, depends on Y3 and the plane tier. Acceptance: density, speed, area and mass each change lift as the equation says. Verify: `node --test tests/lift.test.mjs` plus e2e.

## 0. Where it sits

- Opens with the plane (`ms_plane_complete`); last region before the spacecraft capstone.
- Partner contribution: an electronics team helps compare two **sensor packages** for accuracy and power draw in the spacecraft's shadow trial (arc.md s5).
- Code ids: `regions.js` `chinese`, `languages.js` `yunnan`. `regions.js` describes all of China and marks the biome `unknown`; this pack is **Yunnan only**.
- Yunnan is home to many peoples and languages. **Mandarin** is the game's working language here. Do not present Mandarin words as Dai or Blang words.
- Reuses the Altiplano learn / use / trust pattern; English always works.

## 1. The field problem

**"The lamps go out under the trees."** A forest-edge station runs sensors that warn a village when wild elephants are near, and logs light and humidity under tea trees. At night the panels give nothing. Which sensor package sees enough while lasting until morning? Jo flies the survey strip; Jamilla asks why the plants under the tall trees do well in less light. The same question returns in orbit.

**Partners.** No new NPC. Role signs: *Station board*, *Tea-forest path sign*, *Herb records cabinet*, *Courtesy board*. Returning cast: Jamilla, Jo (proposed recurring character in arc.md), Nita, Dr. Maya, Mr. Chen.

## 2. Six quests

### 2.1 Engineering: "Sharp eyes, small battery"

The package chosen here is the plane's payload, so its mass and power draw go back into the flight quest.

- **Builds on:** Build 2 energy gauge (watt-hours), Build 4 sensor-versus-suspension check, Build 6 camera footprint. **Feeds:** spacecraft power, guidance and communication modules.
- **Predict:** which package lasts the night and still catches the change?
- **Test (game numbers):** budget 5 Wh for a 2-hour shadow. Package A reads to +/-0.2 degrees and draws 4 W (8 Wh, too much). Package B reads to +/-1.0 and draws 1 W (2 Wh, misses a 0.5 degree drop). A at half duty cycle uses 4 Wh and fits, but leaves gaps: check what was missed. Changed run: longer shadow plus a relay outage with buffering.
- **Name:** power versus energy; accuracy versus resolution; duty cycle.
- **Real story:** in Xishuangbanna an elephant early-warning system uses infrared cameras, AI image recognition and village broadcasts; official 2023 figures: launched August 2020, 600 cameras, warnings in about 15 seconds **[opened]** https://english.www.gov.cn/news/202306/13/content_WS648820d8c6d0868f4e8dccd5.html . Do not repeat that article's "no conflicts" claim as fact.
- **Mechanic:** planner (#66 / PR #39) module rows; e-bike Wh gauge; side-by-side replay.
- **Terms:** 电 diàn (electricity), 光 guāng (light), 传感器 chuángǎnqì (sensor), 大象 dàxiàng (elephant). **[native check]**

### 2.2 Biology: "Life in the second storey"

- **Builds on:** Stage 2 light dial, Swahili salinity trade-offs, Two Patches. **Feeds:** greenhouse payload lamp schedule.
- **Predict:** which model plant grows best in full, filtered and low light?
- **Test:** light only; then water only. A shade-adapted plant does well filtered and poorly in full glare.
- **Name:** light compensation; trade-off; canopy layers.
- **Fact base:** Jingmai Mountain's old tea forests grow tea beneath taller trees that filter sunlight and keep moisture **[opened]** https://asianews.network/a-drink-heritage-to-cherish/ . Growth curves are invented.
- **Mechanic:** biology workbench Stage 2 (#183).
- **Terms:** 树 shù, 森林 sēnlín, 水 shuǐ, 光 guāng.

### 2.3 Pharmacology: "Artemisinin: the clock in the body"

Real compounds, real numbers, inside the **lab simulation**. No plant preparation a child could copy, no advice for a real person.

- **Builds on:** coast stations A-E (quinine, concentration, per mass, therapeutic index).
- **Real story:** Tu Youyou's group isolated qinghaosu (artemisinin) from sweet wormwood (*Artemisia annua*) in 1972. A text about 1,700 years old, by Ge Hong, used cold water, a clue that heat was harming the activity; the team changed to a low-boiling solvent; activity was verified in Yunnan in 1973; many teams contributed **[opened]** https://pmc.ncbi.nlm.nih.gov/articles/PMC4966551 . On screen: "Wormwood tea is not this medicine."
- **Station F, mechanism:** artemisinin has an unusual oxygen-oxygen bridge. Haem iron released inside the infected red cell breaks it, making reactive radicals that damage parasite proteins (details still studied) **[opened]** https://pmc.ncbi.nlm.nih.gov/articles/PMC6631165
- **Station G, half-life (real):** artemisinins about 1 hour (same source); quinine 8-14 hours in adults **[opened]** https://en.wikipedia.org/wiki/Quinine . Predict what fraction is left after 5 hours: about 3% versus about 73% (at 11 h).
- **Station H, accumulation:** steady-state build-up = 1 / (1 - 2^(-interval / half-life)). One exercise unit per dose; intervals are lab settings, not instructions.
  - half-life 1 h, every 24 h: 1.00 (nothing builds up)
  - half-life 11 h, every 8 h: about 2.5
  - aspirin at small amounts, half-life 2-4.5 h, but 15-30 h at very large amounts because the clearing enzymes fill up **[opened]** https://en.wikipedia.org/wiki/Aspirin . At 3 h every 6 h: 1.33; at 20 h: about 5.3. This is why more is not simply "more of the same" (a rough picture: saturated clearing is not a true half-life).
- **Station I, why partners:** run artemisinin alone, stop early, watch survivors return (recrudescence). Add a long-acting partner drug. Real medicine uses artemisinin combination therapy, and WHO discourages artemisinin alone because of resistance **[opened]** https://en.wikipedia.org/wiki/Artemisinin
- **Station J, making it today:** engineered yeast makes artemisinic acid, which chemists convert to artemisinin **[opened]** (same page). Links to `engineer_bacteria`.
- **Name:** half-life, steady state, accumulation, saturation, combination therapy, resistance.
- **Prove:** an unknown half-life: read it from the curve, then predict the build-up.
- **Mechanic:** assay #189 plus a time-axis plot; a new data file (existing `pharmacodynamics.js` stays unitless).
- **Terms:** 药 yào (medicine), 剂量 jìliàng (dose), 浓度 nóngdù (concentration), 半衰期 bànshuāiqī (half-life).

### 2.4 Ethnobotany: "Who taught you that leaf?"

- **Builds on:** Mahale credit-and-consent card; `desert_healer`; dye lessons.
- **Game:** interview a records cabinet, not a person: match plant cards to *use*, *where recorded*, *who may share it*. One card says "not for sharing" and the right move is to leave it closed. Identification card: two look-alike leaves, decide what else you must check before anyone touches them.
- **Predict / test / name:** guess which feature separates the look-alikes; compare; name *identification key*, *informed consent*, *benefit sharing*.
- **Fact base:** a published study of dye plants used by Bai communities in Dali records knowledge from many informants **[search]** https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6262949/ . Bai are in north-west Yunnan, not Xishuangbanna.
- **Real kitchen station (optional, grown-up, food-safe):** colour from food plants. Simmer red cabbage (decoction, grown-up at the stove) and steep hibiscus (infusion); filter; dye rice or a paper strip; dilute in steps and match a colour card to standardize. Solvent choice: does the colour move into water or into oil? Allergy check; no health claims. Do not attribute this recipe to any community.
- **Terms:** 叶 yè (leaf), 植物 zhíwù (plant), 问 wèn (ask), 谢谢 xièxie (thank you).

### 2.5 Chemistry: "Two that look alike"

- **Builds on:** `chromatography` station in PR #21 data, corrosion lesson, materials testing. **Feeds:** spacecraft sensors and materials certification.
- **Predict:** is this black ink one colour?
- **Test:** paper chromatography in-game (and optionally with a washable marker, paper and water). Then a model column: two rare-earth "beads" that move almost the same; repeat passes separate them more.
- **Name:** mixture, separation; rare-earth elements are so alike that separating them is hard and costly **[search]** https://www.earthmagazine.org/article/mineral-resource-month-rare-earth-elements/
- **Second card, white copper:** *baitong* (paktong) is a copper-nickel alloy with a long history in China, linked to ores from Yunnan **[opened]** https://en.wikipedia.org/wiki/Cupronickel . Compare colour and corrosion of model copper and white copper. Dates differ between sources; give none. No smelting steps.
- **Terms:** 铜 tóng (copper), 铁 tiě (iron), 颜色 yánsè (colour).

### 2.6 Ecology: "Islands of forest"

- **Builds on:** ridge survey (Nita), flight map, mangrove restoration. **Feeds:** Act 3 closed-loop habitat.
- **Predict:** which patch has more kinds of orchid: tea under shade trees, a forest fragment, or a rubber plantation?
- **Test:** equal-effort plots; then link two fragments with a strip and rerun. Elephant route overlay avoids farms and nesting areas.
- **Name:** fragmentation, habitat corridor, fair sampling.
- **Fact base:** rubber expansion has fragmented Xishuangbanna's forests; rubber plantations are poor orchid habitat, while traditional shaded tea gardens support high orchid diversity **[opened]** https://pmc.ncbi.nlm.nih.gov/articles/PMC4764900 . Plot counts in the game are invented. Do not blame a people: the lesson is land-use choice.
- **Mechanic:** ecology substrate regional table; observation only until #182.
- **Terms:** 森林 sēnlín, 动物 dòngwù, 路 lù.

## 3. Heritage hooks

| Hook | Verified | Proposal / caution | Source |
|---|---|---|---|
| Jingmai old tea forests | World Heritage 2023; mainly Blang and Dai villages; tea under forest canopy; a village rule against felling tall trees | Scene backdrop. No ancestor figure, sacred peak or ritual | [opened] https://asianews.network/a-drink-heritage-to-cherish/ ; [search] https://whc.unesco.org/en/list/1665 |
| Dai "holy hills" | Sacred forest patches that also shelter orchids | **Sacred: excluded** as a place to enter; only "neighbours protect some patches" | [opened] https://pmc.ncbi.nlm.nih.gov/articles/PMC4764900 |
| Hani water-sharing notches | In Yuanyang, notched wooden bars split channel water; wider notch, more water; agreed among users | Good flow-fraction puzzle. Hani and Yuanyang, **not** Dai or Xishuangbanna | [opened] https://www.news.cn/2022-03/22/c_1128493237.htm |
| Artemisinin | See 2.3 | Credit the team effort | [opened] https://pmc.ncbi.nlm.nih.gov/articles/PMC4966551 |
| Baitong | See 2.5 | No single inventor or date | [opened] https://en.wikipedia.org/wiki/Cupronickel |
| Jade | Most jadeite is mined in northern **Myanmar**; Yunnan was a route into China; mining there involves conflict and deadly landslides | `regions.js` lists jade as mineable in this region. Do not teach that; show it as a trade item or drop it | [opened] https://en.wikipedia.org/wiki/Jade_trade_in_Myanmar |

## 4. Language notes (all **[native check]**)

Existing rows to reuse: 水 火 木 土 石 铁 竹 茶 山 雨 风 热 太阳 树 动物 路 你好 谢谢 修 建. New: 电, 光, 药, 剂量, 浓度, 半衰期, 传感器, 大象, 叶, 植物, 问, 铜, 颜色. Show characters, pinyin with tone marks, and a tone-shape mark; English sound-outs cannot carry tones. A native speaker should also review the existing English-style `pronunciation` values.

## 5. Art

Forest station with panel and battery, day and night; two sensor boxes; canopy cross-section; elephant at a distance (never charging, no injury); tea under shade trees; rubber rows; orchid cards; records cabinet; water-notch model; chromatography strips; copper and white-copper coins (plain, no real currency); lab flasks, molecule card with the oxygen bridge; level-versus-time plot with window band readable without colour. No costumes or caricature. Manifest slots, provenance, `reference` until curated.

## 6. Audio

One original instrumental loop (no borrowed traditional or sacred tunes); night insects, rain on leaves, distant elephant rumble, soft warning chime, drip and pour cues. No synthetic speech; recorded Mandarin only with a named, consenting speaker.

## 7. Ready-to-queue tasks

| # | Agent | Priority | Depends-on | Acceptance | Verify |
|---|---|---|---|---|---|
| Y1 | bikebrowser-engine-gameplay | normal | none | `data/yunnan.js`: phrases flagged, facts with URLs | `node --test tests/yunnan-data.test.mjs` |
| Y2 | bikebrowser-engine-gameplay | normal | swahili S2 | Half-life and accumulation functions; the cases in 2.3 give the listed values; each half-life carries a source URL | `node --test tests/half-life.test.mjs` |
| Y3 | bikebrowser-engine-gameplay | normal | Y1, plane tier (#199 brief), #107 | Scene and node locked until plane proven | e2e at 1440x900, 1024x768, 390x844; 0 errors |
| Y4 | bikebrowser-engine-gameplay | normal | Y3, #66 | Sensor-package trial; chosen package saved for the spacecraft | unit + e2e |
| Y5 | bikebrowser-engine-gameplay | normal | Y3, #183 | Light-layer and fragment quests (2.2, 2.6) | unit + e2e |
| Y6 | bikebrowser-engine-gameplay | normal | Y2, Y3, #181, #189 | Stations F-J with time plot | unit + e2e |
| Y7 | bikebrowser-engine-gameplay | low | Y3, #190 | Separation and white-copper cards | unit + e2e |
| Y8 | bikebrowser-engine-gameplay | low | Y3, D-kitchen | Records cabinet, consent card, optional dye card that never gates | e2e |
| Y9 | bikebrowser-art-3d-studio | low | Y1 | Section 5 assets | art gates; art-director review |
| Y10 | bikebrowser-audio-voice | low | Y1 | Section 6 audio with provenance | loudness check |
| Y11 | bikebrowser-qa-playtester | normal | Y4-Y8 | Accuracy, safety, stereotype sweep | findings with file:line |

## 8. Open decisions

Same D-partners, D-kitchen and D-sacred as [swahili.md](swahili.md), plus **D-jade** (recommendation: trade item with an honest origin, not a mine node). The cultural frame needs review by someone who knows Yunnan.
