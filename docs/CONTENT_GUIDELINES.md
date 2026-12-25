# Content guidelines: landmarks, real figures and what a child may be told

Card #265 (WX-E11). Branch `docs/world-content-guidelines`. Docs plus one test; no game code changes.
Audience of all game text: a 9-year-old. These rules apply to every region pack (`docs/regions/*.md` on the pack branches), every WX and HUS card, and the space capstone (`docs/SPACE_CAPSTONE.md` on `docs/space-capstone`).

## 1. Rulings this file stands on

| Ruling | What it means here |
|---|---|
| #111 (owner 2026-12-24) | Barred: Zionist/Israeli state propaganda and anti-Palestinian / anti-Muslim advocacy. No culture brief is needed; the quality bar is respectful, accurate, no stereotypes. New art stays `reference` until the owner curates; provenance on every generated file; no new NPCs. |
| #226 (decision, open) | Named regional partner characters, or role signs only? **Not decided here.** Until the owner answers, regional voices ship as role signs and windows (the Altiplano slice rule). The roster in section 4 is therefore a *candidate list*: nothing in it is placed in the game until #226 is answered. |
| #276 | Outside suggestions (the world spec, DeepSeek) are minimums, never limits. This file adds rules; it does not remove any planned or built work. |
| #284 / #286 | Real science and realistic methods are fine. Invented worlds, creatures, organisms and gene modules are encouraged. A statement shown to the player as a real fact needs a source that was actually opened, or is marked unverified and kept out of game text. |

## 2. Landmarks are backdrops, not reconstructions

1. A landmark (Machu Picchu terraces, Qhapaq Nan, Lake Titicaca, Hegra, a mosque, a tomb, a monastery) is shown as a **backdrop that serves the lesson**. We never claim to reproduce it, never let the child enter or disturb a sacred space, and never build a game mechanic on top of a place of worship.
2. Every landmark carries a one-line `why` (what the child learns there) and a `fact` field that is either a sourced sentence or `null`. A landmark with neither a lesson nor a sourced fact is dropped (arc.md 8.3: no landmarks without an educational domain).
3. Sacred places and jade (#227) wait for the owner's answer; until then they are not mechanics.
4. No war, battles, colonial violence, politics or complex history in text for children. Heritage is shown through work and craft (rope bridges, terraces, weaving), as the Andes pack does.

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
