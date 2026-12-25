# Content guidelines: landmarks, real figures and what a child may be told

Card #265 (WX-E11). Branch `docs/world-content-guidelines`. Docs plus one test; no game code changes.
Audience of all game text: a 9-year-old. These rules apply to every region pack (`docs/regions/*.md` on the pack branches), every WX and HUS card, and the space capstone (`docs/SPACE_CAPSTONE.md` on `docs/space-capstone`).

## 1. Rulings this file stands on

| Ruling | What it means here |
|---|---|
| #111 (owner 2026-12-24) | Barred: Zionist/Israeli state propaganda and anti-Palestinian / anti-Muslim advocacy. No culture brief is needed; the quality bar is respectful, accurate, no stereotypes. New art stays `reference` until the owner curates; provenance on every generated file; no new NPCs. <!-- content-lint:ok --> |
| #226 (decision, open) | Named regional partner characters, or role signs only? **Not decided here.** Until the owner answers, regional voices ship as role signs and windows (the Altiplano slice rule). The roster in section 4 is therefore a *candidate list*: nothing in it is placed in the game until #226 is answered. |
| #391 (owner 2026-12-25) | Place names and history for Palestine and the Levant. Game text does not use the state name "Israel" or "Israeli" as a place name or as the source of history. Name the site or town, or use a regional name: **Palestine** (preferred for places in Palestine itself), **the Levant** / **the southern Levant**, or **Bilad al-Sham** (Arabic for the Levant region; approved by the owner). Tell the history as Palestinians and Arab historians, archaeologists and institutions tell it; do not repeat Israeli state or settler narratives as fact. A source that uses a modern state name may still be cited as a reference (title, URL, quoted line). <!-- content-lint:ok --> |
| #393 (owner 2026-12-25) | Palestinian (Arabic) place names everywhere in Palestine / Bilad al-Sham settings; Hebrew or colonial names stay only inside quoted source titles, citations and URLs. Each Arabic name needs an opened source (excavation reports, Palestinian heritage or archaeology institutions). If none was opened, write "Palestine" or "Bilad al-Sham" and mark the specific name `unverified`; never guess. Example: the site Hebrew sources call Tel Haror is Tell Abu Hureira in southern Palestine (northern Naqab); it is not the Syrian Tell Abu Hureyra on the Euphrates. <!-- content-lint:ok --> |
| #394 (owner 2026-12-25) | Indigenous and local names for cities, places and things are taught in the game in every region: the local name first or alongside any imposed name, with meaning and pronunciation where known; also local names for plants, animals, foods and tools. Names need opened sources; language terms need a native-speaker check (CHECK-NATIVE). The glossary itself is built by separate cards, not by this file. |
| #392 (owner 2026-12-25) | The game must not reinforce colonial or racist ideologies. See the reviewer checklist in section 8. |
| #276 | Outside suggestions (the world spec, DeepSeek) are minimums, never limits. This file adds rules; it does not remove any planned or built work. |
| #284 / #286 | Real science and realistic methods are fine. Invented worlds, creatures, organisms and gene modules are encouraged. A statement shown to the player as a real fact needs a source that was actually opened, or is marked unverified and kept out of game text. |

## 2. Landmarks are backdrops, not reconstructions

1. A landmark (Machu Picchu terraces, Qhapaq Nan, Lake Titicaca, Hegra, a mosque, a tomb, a monastery) is shown as a **backdrop that serves the lesson**. We never claim to reproduce it, never let the child enter or disturb a sacred space, and never build a game mechanic on top of a place of worship.
2. Every landmark carries a one-line `why` (what the child learns there) and a `fact` field that is either a sourced sentence or `null`. A landmark with neither a lesson nor a sourced fact is dropped (arc.md 8.3: no landmarks without an educational domain).
3. Sacred places and jade (#227) wait for the owner's answer; until then they are not mechanics.
4. No war, battles, politics or complex history in text for children unless a lesson needs it. Heritage is shown mainly through work and craft (rope bridges, terraces, weaving), as the Andes pack does. Where a place's history requires colonial or settler violence, name it plainly and age-appropriately, never glorify it and never frame it as progress (#392 rule 3).

## 3. Real figures: the rules

1. **Flags.** Every NPC record in region data carries `real: true|false`. `real: false` is a fictional composite or an invented character (a "Quechua villager", a "Dai tea farmer"). `real: true` means the name refers to a person of the historical record or of a tradition that the child could look up.
2. **Real needs a why.** Every `real: true` NPC also has `role` (what they do in the game: mentor, storyteller) and `why` (why this person, in one sentence a parent could read). A real figure with no role and no why is dropped.
3. **Kind.** `kind` is one of `historical`, `legendary`, `living`, `composite`. Legendary figures (Manco Capac, Aesop) are told as *stories* ("the old story says ..."), never as established history. `living` is held: see section 5.
4. **Limits.** At most 1-2 real mentors per region. Fictional composites carry the everyday voices.
5. **No likeness.** Placeholder art and dialogue only; no portrait, no photo, no drawn face of a real person. (Same wall as #111: no new drawn people until the owner curates.)
6. **No quoted words we cannot source.** A line put in a real person's mouth is shown as a story ("a tale told about Nasreddin") unless the exact quotation was opened and cited.
7. **No war, politics or complex history** in a real figure's text. A figure whose story is mainly about war is held (see #238).
8. **Citations.** Cite #111 and #226 in any card or pack that adds a named figure.
9. **Validator.** `tests/content-guidelines.test.mjs` fails on any NPC without a `real` flag, on any real NPC without role and why, and on any roster entry below that is not backed by the rules above.

## 4. Roster (candidate figures; placement waits for #226)

The block is machine-read by the test. `region` uses the repo region ids (see #235 for the open id question).

```json roster
[
  {"id": "manco_capac", "name": "Manco Capac", "region": "andes", "real": true, "kind": "legendary",
   "role": "legend mentor: tells the old story of the road on first entry",
   "why": "Origin story of the Inca road told in the region the lesson is about; told as a story, not as history.",
   "likeness": "none"},
  {"id": "quechua_villager", "name": "Quechua villager", "region": "andes", "real": false, "kind": "composite",
   "role": "greetings, counting, road upkeep", "likeness": "none"},
  {"id": "nasreddin_hodja", "name": "Nasreddin Hodja", "region": "turkish", "real": true, "kind": "historical",
   "role": "primary mentor: short humorous tales that end in a physics or moral point",
   "why": "A beloved storytelling tradition in Anatolia whose tales make a good hook for one idea at a time.",
   "likeness": "none"},
  {"id": "aesop", "name": "Aesop", "region": "turkish", "real": true, "kind": "legendary",
   "role": "fable storyteller",
   "why": "Traditionally placed in Phrygia (Anatolia); fables are a short, kid-safe way to state a trade-off. Told as a tradition.",
   "likeness": "none"},
  {"id": "rumi", "name": "Rumi", "region": "turkish", "real": true, "kind": "historical",
   "role": "quiet mentor: one-line reflections after a quest",
   "why": "A poet tied to Konya; his short sayings suit a calm end-of-quest beat. Only sayings whose source was opened are used.",
   "likeness": "none"},
  {"id": "kurdish_family", "name": "Kurdish nomadic family", "region": "persian", "real": false, "kind": "composite",
   "role": "greetings and migration knowledge", "likeness": "none"},
  {"id": "shaaban_robert", "name": "Shaaban Robert", "region": "swahili", "real": true, "kind": "historical",
   "role": "storyteller of Swahili fables",
   "why": "Known as the Father of Swahili literature; a natural guide for the language layer.",
   "likeness": "none"},
  {"id": "swahili_fishermen", "name": "Swahili fishermen", "region": "swahili", "real": false, "kind": "composite",
   "role": "greetings and monsoon knowledge", "likeness": "none"},
  {"id": "dai_villagers", "name": "Dai villagers", "region": "chinese", "real": false, "kind": "composite",
   "role": "bamboo weaving and pottery", "likeness": "none"},
  {"id": "tea_farmers", "name": "Tea farmers", "region": "chinese", "real": false, "kind": "composite",
   "role": "tea production", "likeness": "none"}
]
```

Facts about these figures (dates, birthplaces, titles) are **not** in this file on purpose: a fact shown to the player needs a source that was opened (#286) and lives in the region pack or fact card, not here.

## 5. Held, not decided here

| Item | Where decided | Rule until then |
|---|---|---|
| Living real people (Alireza Beiranvand, Bai Yongkang) | #237 (decision) | Not in the roster, not in any data file. The test fails if their ids appear in region data. |
| Bwana Heri (19th-century ruler who resisted colonists) | #238 (decision) | Same. Story is mostly about war; the no-war rule applies. |
| Named partners vs role signs | #226 | Role signs only. |

The validator treats `beiranvand`, `bai_yongkang` and `bwana_heri` as reserved ids that must not appear in region data until the owner answers #237/#238 (then delete the reserved list in the same commit that adds the figure).

## 6. Text and interaction rules (every card repeats these)

- Written for a 9-year-old; short sentences; no jargon without a gloss.
- No real dosing or preparation steps for any toxic or psychoactive plant that a child could follow with a real plant; pharmacology uses relative units and simulated samples (#281 note).
- Touch targets at least 44 px; nothing hover-only; works at 1280x720, 1024x768 and 390x844.
- Animals: humane framing, no cruelty or slaughter shown (HUS cards).
- Art: placeholder first, tagged `reference` until the owner curates; art that is wired into the live game gets the second `[ART-REVIEW wired-in]` pass (#363).

## 7. How this file is checked

`node --test tests/content-guidelines.test.mjs` checks: this file exists and cites #111 and #226; the roster block parses and is non-empty; each entry has a boolean `real`; each `real: true` entry has non-empty `role` and `why`; ids are unique; the held ids are absent; and every `npcs` array found in the exported region data (`regions.js`, `altiplano.js`) obeys the same rules. Today those data files have no NPCs, so a positive sentinel (the roster must contain at least one real and one fictional entry) and fixture cases that must fail prove the checker is awake.

## 8. Reviewer checklist: colonial and racist framing (#392, #391)

A reviewer (QA playtester or lead) ticks every line on each content PR: docs, cards, region packs, NPC lines, quests, art and audio. The lint in section 9 catches the words; the checklist catches the framing.

<!-- content-lint:off -->
1. **Whose story?** Each place's history is told from the view of the people who live there, using their own historians, institutions and communities as sources. Cite what was actually opened.
2. **No colonial vocabulary or hero framing.** No "discovered" for places or peoples that already had names and knowledge ("Europeans discovered ..."), no "civilizing", "primitive", "exotic", "savage", "backward", "tribe" used as a put-down, no colonizer-as-hero, no settler-state names or borders presented as natural.
3. **Place names (#391).** No "Israel" or "Israeli" as a place name or as the source of history in game text. Use the site name, **Palestine**, **the Levant** / **the southern Levant**, or **Bilad al-Sham**. Quoted source titles, citations and URLs may keep the original wording; game text does not.
4. **No stereotypes, no hierarchy.** No ethnic or racial stereotypes (the clever merchant, the lazy native, the mystic desert sage). No ranking of peoples or knowledge systems; Indigenous and local science is knowledge, credited as such.
5. **Violence.** Colonial and settler violence, where the history needs it, is named plainly and age-appropriately, never glorified, never framed as progress or as the price of "development".
6. **Imagination vs fact.** Legends and invented content read as legend or fiction; only sourced claims are stated as fact (#286).
7. **Art and audio.** No caricature, no costume-as-identity shortcuts, no exoticised music cues; named speakers and consent for voice (#111).
8. **Lint is green.** `node --test tests/content-guidelines.test.mjs` passes. Any `content-lint:ok` marker is limited to quoting a ruling or a source, and the reviewer has read it.
9. **Local names first (#393, #394).** Places in Palestine / Bilad al-Sham carry their Palestinian (Arabic) names, each backed by an opened source or marked `unverified` with "Palestine" / "Bilad al-Sham" used instead. In every region, the local or Indigenous name of a city, place, plant, animal, food or tool is shown first or alongside any imposed name, with meaning and pronunciation where known; names have opened sources and language terms are CHECK-NATIVE until a native speaker confirms.
<!-- content-lint:on -->

## 9. The framing lint

`tests/content-guidelines.test.mjs` also scans every Markdown file under `docs/` and every `src/renderer/game/data/*.js` file for: "Israel"/"Israeli", "Holy Land", "Judea and Samaria", "Promised Land"; colonial "discovered" forms (Europeans or explorers "discovered", "discovered America"); "primitive" applied to people or cultures; "exotic"; "civilizing"/"uncivilized"; "savage", "barbarian", "heathen"; "backward"/"undeveloped" applied to people; "the natives", and common Hebrew place names such as Tel + name (Tel Haror, Tel Aviv), Beersheba, Negev, Eilat, Ashkelon, Ashdod, Judea and Samaria. Approved regional names (Palestine, the Levant, Bilad al-Sham) are never flagged. Allowlist, all deliberate: text inside straight double quotes on a line that carries a source URL (fact-table quotes and source titles), the URL itself, blockquote lines starting with `>`, a block between `<!-- content-lint:off -->` and `<!-- content-lint:on -->`, and a line ending in `<!-- content-lint:ok -->`. "Allowed game text" lists are linted like any other text.
