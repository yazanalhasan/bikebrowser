# Local-name labels: signs, map, scene landmarks, codex (card #401, HUS-L4)

**Status: DRAFT, awaiting `bikebrowser-lead` approval. No art is generated and nothing is wired until then.**

Rulings: #394 (teach local names), #393 (Arabic names in Palestine / Bilad al-Sham), #392 (no colonial
framing), #391, #368 (spec first), #363 (art is re-reviewed once wired), #111.
Data: `src/renderer/game/data/localNames.js` (card #398, branch `eb/card-398` at `159797f3`, not yet merged).

## 1. What a label says

The record's own `localName` is always first and largest. Nothing else is ever above it or left of it
in reading order.

| Line | Content | Rule |
|---|---|---|
| 1 | `localName` | Exactly as stored. Never re-cased, abbreviated, letter-spaced or auto-transliterated. |
| 2 (smaller) | `romanized` if it differs from `localName`, otherwise the first `alsoKnownAs[].name`, otherwise nothing | Exonyms and imposed names appear only here or lower. |
| Detail card / codex only | every `alsoKnownAs` with its `note`, `meaning`, `pronunciation`, `scientificName` | In-world signs and map stay at two lines. |

- On a detail card, a second name is introduced as "also called", never "real name" or "official name".
- `meaning` is shown as "What it means: …". If `meaning` is `null`, the line is left out. Never write one to fill the space.
- Art never supplies a name, meaning or pronunciation. All words come from the record at runtime.
- **Unverified records, outside the Palestine rule below (proposed, lead to confirm):** signs, map and
  landmarks show only `verified:'source'` names. `verified:'unverified'` records appear only in the codex,
  with the badge "not checked yet". Until a name is verified, the sign keeps the text it has today.
- `nativeCheck:'pending'` (today: every record) shows the badge "waiting for a speaker to check" in the
  codex. It does not add text to signs or the map.

### 1.1 Palestine / Bilad al-Sham (#393): overrides every other rule in this spec

It applies to place names on **every surface**: signs, map, landmarks, codex list and detail, zone badge,
dialogue, quest, journal and pop-ups.

| The specific Arabic name is | Line 1 | Line 2 |
|---|---|---|
| verified (`verified:'source'`) | the Arabic name in Arabic script | its romanization |
| not verified, or not yet in the data; place in Palestine | فلسطين | Palestine |
| not verified, or not yet in the data; elsewhere in the region | بلاد الشام | Bilad al-Sham |

- An unverified specific name is shown **nowhere**, the codex included. The codex entry shows the regional
  name and "this place's own name is not checked yet".
- "Keep the text it has today" never applies here. Today's text is replaced by the regional name.
- Hebrew and colonial names are not stored in `alsoKnownAs` and never appear as a place name. They may
  occur only inside quoted source titles, citations and URLs.

## 2. Label surfaces

**How a sign finds its record.** The thing that is drawn carries a `localNameId` in its content data (the
map location, exit or prop definition, item, species or scene entry). Positions stay in the layout JSON.
Names are never matched by comparing text. No placement has a `localNameId` today, and current signs such as
"E Trailside", "Neighborhood" and "Desert Edge" have no record, so they do not change until wiring adds one.

The two-line rule applies wherever one of these surfaces names a thing that has a record. Text that names
no record stays as it is (except under §1.1). Renderer paths are under `src/renderer/game/` unless they
start with `src/`.

| # | Surface | Where it is drawn today | Lines | Art needed |
|---|---|---|---|---|
| S1 | Station signs: street signs, exit signs, bench and station captions | Phaser Text: `_drawStreetSign` (`scenes/StreetBlockScene.js`), exit labels (`scenes/LocalSceneBase.js`, `prefabs/TransitionZone.js`), garage and lab station captions, `prefabs/Workbench.js` | 2 | blank sign plate |
| S2 | Maps: location nodes and locked nodes in `WorldMapScene`, markers in `OverworldScene` | Phaser Text | 2 | blank name ribbon |
| S3 | Scene landmarks: captions on places, plants, animals, tools and obstacles | `WorldLabel` (`src/game/ui/WorldLabel.js`), prop captions in `LocalSceneBase.js` and `BaseSubScene.js`, `systems/targetPointer.js` | 2 | blank caption plate (optional) |
| S4 | Codex icons and entries (`NameCodex.jsx`, #400; not built yet) | React DOM | 2 in list, all in detail | one icon per record, one entry frame |
| S5 | Scene zone badge (`ui/zoneLabel.js`) | React HUD | 2 | none |
| S6 | Detail card after tapping S1–S3 | DOM preferred | all | reuses S4 |
| S7 | Dialogue box, answer choices and quiz feedback | React DOM | inline | none |
| S8 | HUD quest card, Quest Board, Act 1 checklist, Milestones | React DOM | inline | none |
| S9 | Notebook: journal entries and material log | React DOM | inline | none |
| S10 | Inventory, Shop, Crafting (chips, recipes, craft result) | React DOM | inline; 2 where the name has its own row | reuses S4 icons (optional) |
| S11 | Pop-ups: toasts (`GameToast.jsx`), map messages, action hint | React DOM | inline | none |
| S12 | Science cards: physics question, cognitive and explainer scenes, lab readouts | DOM / Phaser Text | inline | none |
| S13 | AI assistant messages | React DOM | inline | none |

"Inline" means `localName (romanized)` inside a sentence, with the second name omitted when it equals
the first. Under §1.1 that is, for example, فلسطين (Palestine).

**Not label surfaces:** people's names (character name tags, speakers, "People Met"), which have no record;
interact prompts, HUD buttons, pause, settings, audio and report panels, the start menu and movement hints,
which name no record; developer overlays; app pages outside the game; spoken audio (#402). The
"Words Mariam taught" list is a language lesson with its own display rule and is not changed by this spec.

**Street signs** are not drawn with `WorldLabel`. A painted blank plate already exists
(`street_sign_blank`, `src/game/assets/act1ArtRegistry.js`), authored at street-name shape; the code notes that
stretching art sideways looked wrong. Keep it, unstretched, for one-line signs. A two-line sign uses
`ln_plate_sign_<regionId>`; the Arizona one follows the painted plate's style.

Locked or undiscovered map nodes follow the existing fog and lock rules; a label must not reveal a place earlier.

## 3. Sizes at 390x844 (CSS pixels)

These are on-screen sizes after camera zoom. `WorldLabel` already counter-scales by `1/zoom`; plain
Phaser Text must divide by zoom, as `titleFloorPx` in `ui/sceneTitle.js` does. **No label text is below
12 CSS px.** (`LABEL_STYLE.fontSize` is 11 and the map uses 11 px today; local-name labels must not inherit that.)

| Surface | Line 1 Latin / Arabic-script / Chinese / tall scripts | Line 2 | Max width | Padding x/y |
|---|---|---|---|---|
| S1 sign | 16 / 19 / 18 / 19 | 12 (Arabic-script 14) | 200 | 10 / 6 |
| S2 map | 13 / 16 / 15 / 16 | 12 (Arabic-script 13) | 120 | 6 / 3 |
| S3 landmark | 14 / 17 / 16 / 17 | 12 (Arabic-script 14) | 180 | 9 / 5 |
| S4 list row | 20 / 24 / 22 / 24 | 14 (Arabic-script 16) | row width, min height 56 | 12 / 8 |
| S4/S6 detail | 26 / 30 / 28 / 30 | 16; meaning 16 | card width 342 | 16 / 12 |

"Tall scripts" means Tai Tham, Tai Le, New Tai Lue and Nastaliq.

- Line height: Latin and Chinese 1.3; Latin with stacked marks 1.4; Arabic-script and tall scripts 1.6 (Nastaliq 2.0).
- Plate width and height come from **measured text**, not character count. `WorldLabel` currently
  estimates `length × 0.58 × fontSize`, caps at 164 and sets `fixedWidth`; that clips Chinese and Arabic.
- Too wide: wrap line 1 at spaces to two rows, then grow the plate; then shrink to no less than the
  Latin size in the row (never below 12). No ellipsis, no splitting a word.
- Stay clear of the top 54 px, the 56 px right HUD rail, the touch D-pad and action buttons.
- Signs and nodes that can be tapped have a hit area of at least 44 x 44. No hover-only information.
- Two labels must not overlap; show the nearest landmark label only (`nearRadius`).
- Cream plate, dark text (`uiCream` / `uiTextDark`), contrast at least 4.5:1. Colour alone never marks
  "local" versus "other"; order and size do.

### 3.1 DOM surfaces

Names must not inherit today's 10–12 px panel text. Line 1 (or the inline name) is at least **14** Latin,
**17** Arabic-script, **16** Chinese, **17** tall scripts; line 2 at least 12 (Arabic-script 14). Widths
are the text width available at 390 px, worked out from the current CSS classes, not measured on screen.

| Surface | Text width | Rule |
|---|---|---|
| S5 zone badge | about 188 | see below |
| S7 dialogue box | about 338 | wrap; the box grows and scrolls if needed |
| S8 quest card / Quest Board, Milestones | about 200 / 294 | the quest title is `truncate` today: a title with a local name wraps |
| S9 notebook | 232 | wrap |
| S10 inventory / shop / crafting | about 165 / 210 / 290 | wrap; the crafting chip's first-word cut (`name.split(' ')[0]`) must not be applied to a local name |
| S11 toast / action hint | 278 / 200 | wrap |
| S12 physics card | about 320 | wrap inside the existing scroll area |
| S13 assistant | about 250 | wrap |

**Zone badge with a record.** It becomes a rounded rectangle with two stacked lines, centred. Line 1:
14 / 17 / 16 / 17; line 2: 12 (Arabic-script 14). Each line wraps at spaces to at most two rows. No
`truncate` and no ellipsis. A single word too wide shrinks, never below 12. The HUD under the badge
(quest card, toasts, map heading) moves down by the added height so nothing is covered. A badge with no
record keeps today's one-line style; its existing truncation is outside this spec.

Positions and plate anchors go in the scene's `public/layouts/<scene>.layout.json` (CLAUDE.md layout
rule). Widths, sizes and padding above belong in one shared style module, not in scene files.

## 4. Scripts and fonts

### 4.1 What the repo's fonts cover

Checked with fontTools on the fixtures below. OpenDyslexic (WOFF2) was **not** checked (no Brotli decoder here).

| Font | Missing |
|---|---|
| Lexend | Arabic, Chinese, pinyin `ǖ ǘ ǚ ǜ`, Lushootseed `ʔ ʷ ƛ ɬ` and U+0315. Turkish, Quechua (incl. U+02BC), Aymara, Kurmanji, O'odham fixtures covered. |
| Atkinson Hyperlegible (both weights) | Arabic, Chinese, `İ`, U+02BC, pinyin `ǎ ǐ ǔ ǖ ǘ ǚ ǜ`, O'odham `ḍ ṣ ḷ ŋ Ḍ Ṣ`, Lushootseed `ʔ ʷ ə ƛ ɬ` and U+0315 |

Canvas labels use `sans-serif` today, so the other scripts depend on whatever the device has.

### 4.2 Requirement

Bundle subsetted Noto fonts (SIL Open Font License; keep the licence file) under `public/fonts/noto/`,
precached for offline play: Noto Sans (Latin and modifier letters), Noto Naskh Arabic (Arabic, Persian,
Sorani, Hawrami, Jawi), Noto Nastaliq Urdu (only if Urdu text ships), Noto Sans SC (subset to characters
used), and Noto Sans New Tai Lue / Tai Le / Tai Tham only if a sourced record needs one. One font stack,
chosen per record from `language`. Where a reading font the child picked lacks a glyph, fall back to the
Noto face for the whole line, never letter by letter. Adding the files is an engine card, not this one.

### 4.3 Rendering rules

- **Load first:** `await document.fonts.load(...)` with the actual string before creating Phaser Text;
  otherwise the fallback glyphs are baked into the canvas texture.
- **Arabic-script shaping:** draw each line as one string. In Phaser 4.2.1 a non-zero `letterSpacing`
  draws letter by letter, which unjoins Arabic and can detach combining marks: keep it 0. Do not use
  `useAdvancedWrap` (it can split inside a word) or BitmapText (no shaping).
- **Direction:** line 1 and line 2 are separate objects, each with its own direction. Right-to-left lines
  set `rtl: true`. Phaser's RTL mode attaches the text canvas to the DOM and changes the drawing origin,
  so origin and alignment need a real-browser check at wiring.
- **DOM:** every name is in its own element with `lang` and `dir` (`dir="auto"` or `<bdi>` inline), so
  punctuation does not jump sides. Dyslexia-mode `letter-spacing` is reset to `normal` on Arabic-script and tall-script names.
- **Casing:** no `uppercase` styling. Turkish `i/İ` and `ı/I` must survive (`lang="tr"`).
- **Sharpness:** the game runs `pixelArt: true`. Label text needs device-pixel-ratio resolution and linear
  filtering, or Arabic dots and accents break up.
- **Stored text:** Unicode NFC. Keep the apostrophe the source uses (current data uses U+0027); the font
  must also cover U+02BC. Keep zero-width non-joiner U+200C in Persian.
- **Chinese:** wraps between characters only if allowed by the measuring code; the default space-only wrap
  will not wrap it. Tone marks sit on the pinyin line, `lang="zh-Latn"`.

### 4.4 Rendering test strings

Three kinds. **Record** strings come from `localNames.js`. **Regional** strings are the #393 regional
names: the ruling gives them in English only, and `localNames.js` has no record for them, so their Arabic
spelling needs an opened source (#404) before it ships. **Glyph** strings are character
inventories to test the font; they are not words or names and must never appear in the game.

| Script / language | Kind | Test string | Pass when |
|---|---|---|---|
| Arabic, Palestine / Levant (`ar-apc`) | regional (#393), spelling not yet sourced | `فلسطين` · `بلاد الشام` | joined, right to left |
| Arabic (`ar-arb`) | record | `سمر` · `جمل` · `زيت` | joined, right to left |
| Arabic with vowel marks | glyph | `بَ بُ بِ بْ بّ لا` | marks stay on their letters; lam-alef ligates |
| Arabic + Latin, mixed direction | regional | `فلسطين (Palestine) 1` | brackets and digit do not jump |
| Persian (`fa`) | record | `درخت` · `بز` · `نمک` | joined, right to left |
| Persian letters and U+200C | glyph | `پ چ ژ گ ک ی` · `ه‌ا` | all drawn; the pair after `ه` stays unjoined |
| Kurdish, Sorani | glyph | `ڕ ڵ ۆ ێ ە ڤ` | all drawn |
| Kurdish, Hawrami | glyph | `ڎ ۊ ۋ ێ` | all drawn |
| Kurdish, Kurmanji | glyph | `Ç Ê Î Ş Û ç ê î ş û` | all drawn |
| Urdu (`pakistan` region) | glyph | `ٹ ڈ ڑ ں ھ ے` | all drawn |
| Jawi (`malay` region) | glyph | `چ ڠ ڤ ݢ ۏ ڽ` | all drawn |
| Quechua (`qu`) | record + glyph | `Qhapaq Ñan` · `Q'eswachaka` · `chʼ kʼ pʼ qʼ tʼ` | tilde and apostrophes intact |
| Aymara (`ay`) | glyph | `ä ï ü ñ chʼ khʼ phʼ qʼ tʼ Ä Ï Ü Ñ` | marks not clipped at the top |
| Turkish (`tr`) | record + glyph | `Göbekli Tepe` · `Karacadağ` · `buğday` · `çay` · `İ ı Ş ş` | dotted and dotless i distinct |
| Swahili (`sw`) | record + glyph | `Kilwa Kisiwani` · `ng'` | apostrophe intact |
| Chinese, simplified (`zh-cmn`) | record | `竹` · `大象` · `茶` | no missing-glyph boxes |
| Pinyin | record + glyph | `zhú` · `dàxiàng` · `chá` · `ǎ ǐ ǔ ǖ ǘ ǚ ǜ` | tones distinct at 12 px |
| New Tai Lue / Tai Le / Tai Tham (Yunnan) | glyph | `ᦀ ᦁ ᦂ` · `ᥐ ᥑ ᥒ` · `ᨠ ᨡ ᨣ` | all drawn |
| O'odham (`arizona` region) | glyph | `ḍ ṣ ḷ ñ ŋ Ḍ Ṣ :` | underdots not clipped |
| Lushootseed (Coast Salish, #394) | glyph | `ʔ ʷ x̌ č ə ƛ̕ ɬ` | stacked marks stay on their letters |

Every string is checked at 12 px and at line-1 size, in Phaser canvas and DOM, on Windows and Linux,
with the network off. Glyph sets for Kurdish, Jawi, Tai, O'odham and Lushootseed need a speaker or an
opened orthography source before any real text is written in them.

## 5. `artLabelKey` and art hand-off

One field, one meaning: **the key of the record's picture icon.** The picture has no text in it.

    artLabelKey = 'ln_' + kind + '_' + id.replaceAll('-', '_')

| Record `id` | `artLabelKey` |
|---|---|
| `andes-qhapaq-nan` | `ln_place_andes_qhapaq_nan` |
| `turkish-cay` | `ln_food_turkish_cay` |
| `persian-badgir` | `ln_tool_persian_badgir` |
| `arabian-jamal` | `ln_animal_arabian_jamal` |

Plates are shared per region and are **derived, not stored**: `ln_plate_sign_<regionId>`,
`ln_plate_map_<regionId>`, `ln_plate_landmark_<regionId>`; codex frame `ln_frame_codex`.

- `artLabelKey` stays `null` until the art is approved and loaded. Lookups go through the manifest
  (`hasArt` / `addArt`); a missing key draws the code-made cream plate and no icon.
- `tests/local-names.test.mjs` asserts `artLabelKey === null`; the card that sets the first key must
  change that to "null or the formula above".

**Art cards produce** (after approval):

1. Plates: blank, transparent PNG, 9-slice (source 192 x 96, corners 24), flat quiet centre for text,
   large enough for three rows of Arabic. No lettering, pseudo-lettering, flags or emblems.
2. Icons: 128 x 128 transparent PNG, readable at 48 px (codex) and 24 px (map).
3. Style per `ART_BIBLE.md`. No text baked into any image (Art Bible F); image generators also break
   Arabic and tone marks.
4. No real-person likeness. No costume, face or "typical person" standing for a people; no sacred or
   religious motif as decoration. Regional motifs come from an opened source noted on the art card.
   Ruling #111 applies.

Review: `chatgpt-art-director` on the sheets, then again wired in at 1280x720, 1024x768 and 390x844 (#363).

## 6. Order of work

1. Lead approves this spec.
2. Art cards make plates and icons (may start on approval; #368).
3. Wiring and merge wait for HUS-L1 (#398) and the audits (#363); codex is #400, lint #399, audio #402.

## 7. Check against #393, and open items

| #393 requirement | Where met |
|---|---|
| Arabic name is the local name and comes first | §1.1, §3 |
| No Hebrew or colonial name as a place name in our text or art | §1.1, §5 |
| Unverified specific name: use the regional name, never guess | §1.1 (every surface, codex included), §4.4 (only regional Arabic names used as fixtures) |

Open (data or decisions this spec cannot supply):

- **No Palestine / Bilad al-Sham records or `regionId` exist** in `localNames.js` / `regions.js`.
  Sources are card #404, including the Arabic spelling of the two regional names; which `regionId` they use
  is for the lead.
- **Some Arabic, Persian and Kurdish place and tool records are stored in Latin letters only** (for example
  `arabian-taif`, `arabian-falaj`, `persian-neyshabur`, `persian-hawraman`). "Local script first" is not
  met for them until a source for the script spelling is opened (cards #404–#406).
- Lead to confirm: unverified names appear only in the codex (§1). Consequence to approve knowingly: every
  Arabic-script record today (`arabian-samar`, `arabian-jamal`, `arabian-zayt`, `persian-derakht`,
  `persian-boz`, `persian-namak`) is unverified, so none of them would appear on a sign, map or landmark yet.
- **Map region ids do not match.** `WorldMapScene` takes regions from `data/worldMapData.js`
  (`arizona_desert`, `mountain_range`, `wider_earth`); `localNames.js` and `ln_plate_map_<regionId>` use
  the `data/regions.js` ids (`arizona`, `andes`, …). Wiring needs an explicit mapping; it must not be
  guessed from the text.
