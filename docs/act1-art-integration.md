# Act 1 art integration

> **Counts refreshed 2026-12-24** (recounted from `docs/act1-art-manifest.json` on `main` @ 63b95522; every PNG path exists on disk). The manifest has **343 entries** (343 distinct `target_repo_path` values, of which 53 are `file.png#frame` atlas-frame entries) over **293 distinct PNG files**. Origin split: **117 reused, 113 generated, 107 authored, 6 derived**. Kinds: world_prop 122, hud_icon 97, atlas_frame 45, scene_ground 24, ecology_sprite 22, character_sheet 12, tileset_tile 8, terrain_tile 4, backdrop 4, showcase_sheet 3, showcase_prop 2. The body below describes the original 2026-11-26 delivery (200 entries, 117 reused + 83 generated, ~150 PNGs, 65 tests) and is left as written except two edited lines, both marked in place (the manifest row in the Companion table, and the Asset Provenance count line); later passes added the rest. Per-asset generation provenance is incomplete for many generated entries (see the 2026-12-24 audit).

Replaces the Act 1 placeholder art — emoji stand-ins, flat colour fills and one
missing texture — with the delivered production art, and adds the two new
Act 1 characters, Mariam and Jamilla.

Companion documents:

| File | What it is |
| --- | --- |
| `docs/act1-art-manifest.json` | The manifest. **343 entries over 293 distinct PNG files** as of 2026-12-24 (recounted from the file; it was 200 entries over 150 PNGs at the original delivery), each with its target path, origin, provenance and QA score. |
| `docs/act1-art-style-guide.md` | The style guide the art was made to. |
| `docs/act1-art-reused-assets.md` | The 117 reused assets and where each came from. |
| `docs/act1-art-screens/` | One screenshot per Act 1 scene, captured from the running game. Recaptured 2026-11-26; `02b-desert-edge.jpg` is the new scene. |

---

## Follow-up pass — 2026-11-26

Three owner-requested changes on top of the art integration. None of them
touches an art file; all three are code, data or layout.

**Act 1 Arabic is Modern Standard Arabic.** `systems/languageLayer.js` now
derives every card from the canonical `ar_*` rows in `data/languages.js`
(مرحبا marhaba, ماء maa', إصلاح islaah) instead of keeping its own copy. The
colloquial Levantine fills that used to be hard-coded here and in
`data/companions.js` are gone, along with the comments that described them as
owner-authorised — they were not. Jamilla's greeting is English. (On 2026-11-29
the owner approved a short neighbourhood-Spanish addendum; see "Mariam's
approved lines" below. Jamilla still has no Spanish.)

**The neighborhood is two scenes.** One screen carried five houses, four
neighbours, two bikes, the road, eleven plants and three animals, which is too
much for a young child to read. Home Street keeps the people and the buildings;
the new `DesertEdgeScene` holds the Sonoran flora, the fauna, every foraging
interaction and the wilted-plant puzzle. A signed gap in the south fence
connects them both ways. The flora/fauna behaviour moved into
`systems/foragingScenery.js` so the two scenes share one implementation rather
than forking it, and the plant content moved to `data/foragePlants.js`.

**Object labels are proximity-gated.** `addInteractable` used to print every
prop's name permanently, *and* the plants each carried a second hand-drawn
caption on top of that. Names now fade in only when Zuzu is close, the doubled
plant captions are gone, and the decorative "OK" badges on finished bikes are
removed (a badge now appears only while a quest needs one). The garage's
"Zuzu's Bike" hotspot no longer prints a second name across Zuzu's chest.

**The garage is brighter.** Two ADD-blended light washes in
`ZuzuGarageScene._liftInteriorLight` — an even warm ambient and a daylight pool
at the open door. Measured on an A/B capture at identical framing, the room
goes from mean luma **84.1 to 125.6**. Phaser's tint multiplies and can only
darken, so brightening had to be additive. The art plates are untouched.

---

## Asset Provenance

**At original delivery: 117 reused, 83 generated, over 150 PNG files** (now 117 reused / 113 generated / 107 authored / 6 derived over 293 PNGs - see the banner at the top).

- **Reused (117).** Curated pixel art that already existed on the unmerged
  branch `eb/p0-defect-sweep@a0d706d`, listed file-by-file in
  `docs/act1-art-reused-assets.md`. That branch is **not** merged and is not an
  ancestor of this one — the copies came from the delivered bundle, so nothing
  else from it rides along.
- **Generated (83).** New art made for this pass to the style guide, including
  the four Mariam/Jamilla character sheets.

Counts are asserted by `tests/act1-art-registry.test.mjs`, which reads the
manifest, so they cannot drift from the files on disk.

### Weak spots to redo later

Known-soft art that works today but deserves a second pass:

| Asset | Why |
| --- | --- |
| Zuzu-on-bike idle frame (`zuzu.png#zuzu_bike_idle`) | Single pose, painterly-HD source downsampled into the 96x110 cell. QA score 3, the lowest in the bundle. It is also the only atlas frame that fills its cell top to bottom. |
| Sports court tile (`act1.grounds.sportsfields_court`) | Built by repeating a plain court-green strip. Faint seams, and it reads as grass rather than hardcourt. A hand-authored court with painted lines would be better. QA score 3. |
| The "3" on the dog's collar tag (`act1.items.dog_collar`) | The tag carries a numeral, which the style guide forbids inside sprites ("No text, letters or logos"). Harmless at play size; repaint the tag blank. |
| Mirrored side frames for Jamilla and Mariam | The left/right rows are mirrors of one another, so hair partings and the backpack flip sides as they turn. Zuzu's sheets have the same property. Hand-drawn side frames would fix it. |

### GenerateImage sourcing

The 83 generated assets came from **Grok Bot GenerateImage**, which is **not on
the Executive Brain approved-source list**. Per the style guide, generated art
stays "reference" until EB curates and registers it
(`asset_provenance_policy`). **These assets still need Executive Brain review
and registration.** Per-asset provenance — tool, prompt summary, reference
images, raw file and post-processing — is recorded in
`docs/act1-art-manifest.json` under each entry's `provenance` key.

No GPU or ComfyUI work was involved in this integration; the art arrived
pre-rendered in the bundle.

---

## How the art is wired

Scenes never name a file. They name an **art slot**, and the slot resolves to a
texture key through a generated registry. Re-cutting art is then a data change,
which is what `arc.md` §4 asks for ("visual tokens come from data so the
licensed-asset import dispatch can swap tokens without code changes") and what
§8.6 protects (no primitive fragmentation).

```
docs/act1-art-manifest.json          the delivered provenance record
  └─ scripts/generate-act1-art-registry.mjs
       └─ src/game/assets/act1ArtRegistry.js   GENERATED — slot → key → path
            ├─ src/game/assets/assetManifest.js   what the loader fetches
            └─ src/game/assets/act1Art.js         addArt / addGround / addBackdrop
                 └─ LocalSceneBase.addProp(...)   what scenes call
```

Regenerate with `node scripts/generate-act1-art-registry.mjs`.

- **Preload.** `LocalSceneBase.preload()` loads the whole Act 1 set, so every
  local scene and sub-scene inherits it; `OverworldScene` and `WorldMapScene`
  extend `Phaser.Scene` directly and call `preloadGameAssets` themselves. Loads
  are idempotent, so scene transitions do not re-fetch.
- **Atlases.** `zuzu.png` (23 frames) and `neighborhood.png` (22) were present
  on disk but only ever loaded by `StreetBlockScene`. They now load everywhere,
  and all 45 frames are used: Zuzu's walk/idle rows, the Mr Chen and Mrs
  Ramirez portraits, the three house facades, the plant and animal frames, both
  bikes, the GPS post and the garage signpost.
- **Tileset.** The 8-tile Sonoran tileset was in the manifest but never loaded —
  `preloadGameAssets` skipped the `tilesets` group entirely. It now loads as a
  spritesheet and builds the overworld ground.
- **Anchors.** Props anchor on their base line (origin `0.5, 1`), icons centre
  on their point, tiles repeat, backdrops stretch. The anchor comes from the
  asset's role in the registry, not from the call site.
- **Pixel-perfect.** `pixelArt: true` and `roundPixels: true` are set on the
  Phaser config, so textures are not bilinear-filtered and sprites sit on whole
  pixels. Scale defaults to 1 — the art is authored at its on-screen size — and
  when a layout asks for a different size the helper snaps the scale to a clean
  fraction so pixels stay square.
- **Characters.** Zuzu, Mariam and Jamilla all draw at one shared scale
  (`CHARACTER_PIXEL_SCALE` in `src/game/art/artConfig.js`) and all anchor on
  their sheet's own feet baseline, so relative heights are the artist's
  decision and every character in a scene stands on the same line.

---

## Zero placeholders in Act 1

Every emoji **sprite**, flat-colour ground and placeholder fill in the Act 1
scenes is now real art. What remains, deliberately:

- **Scene captions and UI text.** Scene titles ("🏜️ Desert Trail"), the
  "Interact"/"Enter" prompts, the world-map legend and the quest-count badges
  are typography, not art. The bundle supplies no asset for them, and the style
  guide explicitly leaves lettering to the UI: "No text, letters or logos
  inside sprites. Signs are blank; the UI draws labels."
- **Architectural primitives with no asset.** Park and pool fences, park
  benches, the lake dock, the mine's timber supports, garage windows and the
  obstacle hazard bands are still drawn with shapes. The manifest has no
  entry for any of them.

Both groups are listed in the handover notes at the end of this document.

---

## Mariam and Jamilla

**Mariam** (`mariam`) is the Act 1 Arabic mentor: a grown-up
neighbour in her own front yard on Zuzu's street, placed with the same pattern
as Mrs. Ramirez. She is a first-generation American, born and raised on this
street, with a mixed Levantine family; English is her everyday language and
Arabic is the family language she is glad to share (character brief approved
by the owner, 2026-11-29). She is a mentor, not a quest-giver — talking to her
teaches three Arabic words in order, then she says her approved lines, and
nothing else changes. Her look is approved as it is. She uses only
`characters/mariam_idle.png` and `characters/mariam_talk.png` from this bundle;
no older "Arabic mentor" art is referenced anywhere.

**Jamilla** (`jamilla`) is Zuzu's older sister (family and quest briefs
approved by the owner, 2026-11-29; she was called Lina until that day). She is
on the street the first time he steps outside, and once they have met she
follows him through the neighbourhood, the desert scenes and to the lake. She
is not a second player. She is the kid biologist of Act 1: she gives and
teaches Desert Healer, Follow the Food Chain, Desert Survival Basics, Desert
Infection, Balance the Medicine and Toxic Knowledge, and she leads the Dirty
Spring puzzle at Lake Edge. Mrs. Ramirez is the patient in Desert Healer and
Desert Infection: those steps carry `requiresNpc: 'mrs_ramirez'`. The four
Act 2 biology quests name her as giver and stay locked ("Coming in Act 2").
She is mounted by `systems/companionSystem.js` from `data/companions.js`;
what talking to her does is `systems/companionQuestTurn.js`.

Art still needed for her (nothing was stubbed): a talk sheet `jamilla_talk`
(4x4, 96 px, feet at y=91, matching her idle sheet). Until it exists she
speaks through the dialogue box with her idle and walk sheets.

**Dr. Maya** (`river_biologist`) is untouched — same name, same art, same role.

### Language cards

`systems/languageLayer.js` previously held three English placeholders
(`placeholder_hello` / `_water` / `_repair`, each `languageSlot: 'und'`, each
reading "[needs a human language brief]"). They are now Mariam's three
**Modern Standard Arabic** cards, `languageSlot: 'ar'`, read from the
canonical `ar_*` rows in `data/languages.js`:

| id | script | transliteration | English |
| --- | --- | --- | --- |
| `ar_hello` | مرحبا | marhaba | hello |
| `ar_water` | ماء | maa' | water |
| `ar_fix` | إصلاح | islaah | repair / fix |

> **History.** Between the art-integration commit and 2026-11-26 this table
> listed colloquial Levantine fills (`mar7aba` / `mayy` / `salli7`) and a
> Spanish greeting for Jamilla. Both were withdrawn — the colloquial fills were
> never owner-authorised, and the Southwest Spanish brief is not approved.
> See the "Follow-up pass" section at the top of this document. If you are
> copying a word from anywhere, copy it from `data/languages.js`.

Mariam says the word itself and then her approved English line for it.
Script, transliteration and caption are shown together: rank 1 never hides
the script. The cards appear in Zuzu's
notebook in `GameContainer.jsx` under "Words Mariam taught", with the Arabic
set `dir="rtl"`, and practice counts come from `state.languagePractice`. The
old placeholder ids still resolve, so saved practice is not lost.

**Scope held deliberately.** `tests/act1-progress.test.mjs` asserts these
limits so they cannot be widened by accident:

- Exactly these three terms. The wider 21-term starter deck is **not** added.
- **No Spanish cards, and none for Jamilla.** Jamilla greets in English and carries
  no Spanish vocabulary. A test fails if any reappears. The only Spanish in
  the game is the approved street-word list below.
- No card may carry a script, transliteration or gloss that differs from its
  `data/languages.js` row — that file is the only source.
- No Indigenous lore was added or changed.
- No `cultural:` knowledge ids are marked from the language layer.

### Mariam's approved lines and the street words (2026-11-29)

Two briefs approved by the owner on 2026-11-29 (10:27 and 10:31 AM MST):
`mariam-brief-v2-approved.md` and
`spanish-neighbourhood-addendum-v1-approved.md`, both in the handoff folder.
Everything they allow is in `systems/languageLayer.js`, word for word, and
`tests/mariam-approved-lines.test.mjs` compares whole strings so no line
can be reworded without a new approval.

**What a child hears, in order, one line per talk:**

1. مرحبا / Marhaba — *Marhaba means hello. I grew up on this street. My family
   still says it at the door, so I do too.*
2. ماء / Maa' — *Maa' means water. Here in the Sonoran, and in the dry land my
   family talks about, this is the word you learn first.*
3. إصلاح / Islaah — *Islaah means to fix something so it works again. A bike,
   a gate, a loose chain — same idea.*

Then, round and round: her identity line, the bigger-map line (nothing
unlocks and no travel opens), the plant parallel, **Hola**, a Marhaba
refresher, **Sombra**, a Maa' refresher, an Islaah refresher.

**Street words.** The approved list is seven: Hola, Gracias, Por favor, Agua,
Sombra, Bici, Adiós. Each is shown as the word, a kid-friendly pronunciation,
then the English meaning (`STREET_SPANISH`). Mariam offers two of them, Hola
and Sombra, as "a word people use on this street". The other five are
approved for ambient use and nobody says them yet.

**Limits the tests hold:**

- Spanish is neighbourhood speech. It is not Mariam's family language, it is
  not a deck (nothing is recorded as practised), and the three Arabic cards
  are still the only cards.
- No other named character says a Spanish word, and no profile claims a
  Spanish-speaking or Hispanic/Latino background for anyone. Jamilla neither
  introduces nor repeats one.
- The scene authors no line of its own; Mariam starts no quest, gives no
  item and opens no travel.
- Nothing here is Act 2. "The Levant is a sub-area of the Arabian Region" is
  design intent only: no region data, map, scene or dialect line was added.

---

## Fixes this pass needed

Four problems blocked the art from being seen correctly. All were found by
playing the game, not by reading it.

1. **The letterbox frame covered the room.** `LocalSceneBase._renderViewportFrame`
   computed its biome bands from `cam.scrollX`, which does not account for
   Phaser centring the view when the viewport is wider than the world. The left
   band was drawn hundreds of pixels too wide and painted over the west side of
   every small scene — in the garage it hid the entire workbench wall, tools,
   beaker, thermometer and spare wheels. Now derived from `cam.worldView`.
   *This was pre-existing, not introduced here.*
2. **Props rendered on top of the player.** Props were being given depths from
   the `artConfig.DEPTHS` bands (props = 160) while the local scenes sort in the
   10–49 band from `systems/depthSort.js`, and the player was pinned at a fixed
   depth 6. Zuzu disappeared behind bikes and plants. `groundDepth()` now
   returns a value in the scenes' own band and the player y-sorts into it.
3. **Four ground textures tiled with visible gaps.** `drywash_ground`,
   `drywash_bank`, `saltriver_water` and the ecology `dry_wash` tile ship with a
   2–7px transparent border, so repeating them drew a grid of dark seams. The
   generator now measures each tile's opaque bounds and records the trim, and
   `addGround` tiles the cropped region. Worth knowing if these plates are
   re-cut: a tiling texture must be opaque to its edge.
4. **The overworld had no map.** `OverworldScene` loaded
   `game/maps/neighborhood_world_v1.png`, which has never existed in the repo,
   and rendered a missing texture. The bundle contains no painted overworld
   plate, so the ground is now built from the 8-tile Sonoran tileset — sand
   base, grass blocks, road cross and kerbs — with the geometry in
   `public/layouts/overworld.layout.json`.

---

## Verification

- `node --test tests/*.test.mjs` — 65 tests, all passing (57 pre-existing plus
  8 new art-integrity tests).
- `npm run build` — clean; only the pre-existing chunk-size warnings.
- `runRuntimeAudit` reports **PASS, 0 errors, 0 warnings** at boot, and no
  `[act1Art] texture ... is not loaded` error appears in the console for any
  scene. That error is deliberately loud: a missing Act 1 texture means a
  placeholder has come back.
- All 16 Act 1 scenes were opened in the running game and photographed into
  `docs/act1-art-screens/`.

`tests/act1-art-registry.test.mjs` is the standing gate. It fails if an asset
is deleted or moved, if a PNG is re-cut without regenerating the registry, if
an atlas frame name drifts from its JSON, if the character sheets stop being
4x4 of 96px frames with feet on y=91, if a declared preload path does not
resolve, or if two texture keys collide.

---

## Handover notes

Things a human should decide, with nothing silently assumed:

1. **Jojoba Extract has no dedicated asset.** The manifest covers four of the
   five Desert Foraging resources. The fifth now shows the creosote-resin vial,
   which reads correctly as a jar of plant extract but is not unique. A
   dedicated asset would be better.
2. **Three deliberate art reuses**, all because the bundle has no dedicated
   asset: the garage's spare wheels use the bike-wheel art cut for the map
   icon; the green and yellow background houses reuse the Ramirez and Zuzu
   facades; and the pool/mountain/pond grass reuses the Lake Edge grass tile.
3. **The garage interior art is dark** (mean luma ≈81 against the flat grey it
   replaced at ≈184). That is the delivered art's own value, not a wiring
   artefact, and it is the first room a child sees. Worth a look.
4. **No assets exist for** fences, benches, the lake dock, mine timbers,
   garage windows or obstacle hazard bands. They remain drawn with shapes.
5. **`travelIconArt` is data-only.** The manifest's `map_travel_bike` slot is
   recorded next to the existing `travelIcon` field in `worldMapData.js`, but
   nothing renders travel icons yet, so the asset is registered and unused.
6. **A "Coming soon!" line survives** in `WorldMapScene` for a map node whose
   scene class is not registered. It is a defensive fallback for a
   data/code mismatch, not placeholder art, and it never fires today.
