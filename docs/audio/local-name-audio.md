# Pronunciation audio for local names (spec)

Card #402, umbrella #394. Spec first (ruling #368). **No voice audio is committed or shipped by this card.**

**The one rule:** nothing is offered to a child as how a name is said until a native or heritage speaker of that variety has checked that exact file. Arranging those speakers is the owner's (section 7).

## 1. What this builds on

| Piece | Where | Used how |
|---|---|---|
| Name records | `src/renderer/game/data/localNames.js`, card #398, `eb/card-398@159797f3` (not merged) | one audio identity per record; 38 records |
| Voice-line plan | `docs/npc-voice-plan.md`, card #170, `156442f4` (**not approved**) | same file, credit, release, no-cloning and text-hash rules |
| Vocabulary speech | `systems/audioLanguageSystem.js` | the normal/slower idea; names do **not** use its device voices (section 6) |
| Audio manifest | `audio/audioManifest.js` | `.ogg` + `.mp3`, listed in `AUDIO_CREDITS.md` |

## 2. Clips, keys and files

- One `audioKey` per record: `name.<record id>`, for example `name.andes-qeswachaka`.
- Two speeds per key: `normal` and `slow`. Shipped files: `public/game/audio/names/<record id>.<speed>.ogg` and `.mp3`, mono. A human reviewer or speaker says the slow one slowly; do not time-stretch a recording.
- The text is `localName`. `alsoKnownAs` names get no clip.
- Every clip entry carries `nativeCheck`: `pending` or `done`. A generated clip is always `pending`, even if its record says `done`.
- `audioKey` in `localNames.js` stays `null` until both speeds of that record are `done` and shipped. A non-null `audioKey` therefore means "a person checked this". `tests/local-names.test.mjs` currently requires `null`; the wiring card changes it to require `nativeCheck: 'done'` whenever `audioKey` is set.
- For `done`, record outside the repository: reviewer, variety they speak, date, and their release (as in #170). Store a hash of `localName` with the file and fail the test if the name changes.
- If a reviewer rejects a draft, the fix is a recording by a speaker, not a tweaked spelling fed to TTS. A respelling in `pronunciation` or `ipa` comes from the reviewer, never from memory or from a draft clip.

## 3. Pipeline command

Plan (Node, no audio), then synthesise drafts (local, offline, GPU not needed):

```bash
# --names: src/renderer/game/data/localNames.js once #398 is merged. Until then:
#   git show eb/card-398:src/renderer/game/data/localNames.js > <scratch>/localNames.js
#   and put {"type":"module"} in <scratch>/package.json
node scripts/audio/local-name-clips.mjs --names <localNames.js> --out <scratch>/plan.json \
  --ids andes-qeswachaka,turkish-gobekli-tepe,swahili-kilwa-kisiwani   # omit --ids for all
python scripts/audio/local_name_tts.py --plan <scratch>/plan.json --out <scratch>/clips
```

Needs `torch`, `transformers` and `ffmpeg`. `--out` inside the repository is refused. `manifest.json` in the output lists each clip with `nativeCheck`, status, model and `droppedCharacters`.

**Licence:** the MMS-TTS model card checked (`facebook/mms-tts-quy`) says **CC-BY-NC 4.0**, and `TOOLS-AND-RESOURCES.md` records MMS-TTS as non-commercial. Drafts are review aids only. Shipping any synthetic voice is an owner decision (#170 question 3) and needs a licence that allows it.

## 4. Dry run, 2026-12-25 (3 names, 6 clips, all `pending`)

Kept outside the repository in `C:\Users\admin\AppData\Local\Temp\eb-squad\slot-3\card402\clips\` (a temporary folder; rerun section 3 if it has been cleared).

| Record | Model | normal / slow | Dropped characters |
|---|---|---|---|
| `andes-qeswachaka` | mms-tts-quy | 1.46 s / 2.03 s | **`'`** |
| `turkish-gobekli-tepe` | mms-tts-tur | 1.79 s / 2.50 s | none |
| `swahili-kilwa-kisiwani` | mms-tts-swh | 1.70 s / 2.32 s | none |

Checked by machine only: files decode, durations and peaks are sane. **Nobody has listened to them**, so nothing here says they sound right.

The Q'eswachaka result matters: the model is Ayacucho Quechua, its character set has no apostrophe, and it dropped it silently. The apostrophe marks an ejective (a "popped" q, made far back in the mouth) that Cusco and Bolivian Quechua have and Ayacucho is not listed as having [S1]. **That draft is expected to be wrong** and must not be used as a model for a reviewer; ask the reviewer to record the name instead.

### Coverage of all 38 records today

| Language | Records | Draft voice | State |
|---|---|---|---|
| `qu` | 8 | mms-tts-quy | planned; Ayacucho variety only |
| `ar`, `ar-acx`, `ar-arb` | 6 | mms-tts-ara (not yet downloaded) | 3 planned; `Taif`, `falaj`, `kamal` blocked (no sourced Arabic spelling) |
| `fa` | 6 | mms-tts-fas (not yet downloaded) | 3 planned; `Neyshabur`, `badgir`, `kariz` blocked (no sourced Persian spelling) |
| `tr` | 5 | mms-tts-tur | planned |
| `sw` | 5 | mms-tts-swh | planned |
| `ku` | 1 | mms-tts-kmr-script_latin | planned; see the Hawraman question in section 5 |
| `zh-cmn` | 3 | none chosen | blocked |
| `und` | 1 | none | blocked: language of `Jingmai` not established |
| `en` | 3 | none | blocked: placeholders (Arizona, Pakistan, Malay Archipelago), not local names |

The planner reports 25 of 38 records as ready (50 of 76 clips). Arabic and Persian use `--allow-download` once; their tokenizers may need `uroman`, in which case the script marks them blocked. Arabic and Persian spelling normally omits short vowels, so those drafts may guess them; reviewers check the vowels.

## 5. Sound features to check, per language

Reference notes for reviewers, from the pages in section 8. They describe the language in general; they are **not** a pronunciation of any particular name.

| Language | Stress | Glottals, ejectives, emphatics and other traps |
|---|---|---|
| Quechua (`qu`) | Penultimate in most varieties [S1] | Ejective and aspirated stops in Cusco and Bolivian varieties only [S1]. The page consulted does not discuss a glottal stop. |
| Aymara (`ay`, no records yet) | Usually second-to-last; long vowels may shift it [S2] | Ejectives p' t' ch' k' q', plain and aspirated series, long vowels [S2] |
| Arabic (`ar`) | Depends on syllable weight; speakers' home varieties differ [S3] | Four emphatics (ص ض ط ظ), pharyngeals ح ع, glottal stop, doubled consonants, long vowels [S3]. `ar-acx` (Omani) needs an Omani speaker, not only a Modern Standard one. |
| Persian (`fa`) | Usually the last syllable of the stem [S4] | Glottal stop (ع ء, and before an initial vowel), doubled consonants [S4] |
| Kurdish, Kurmanji (`ku`) | Not stated on the page consulted | Aspirated and unaspirated p t k ch are different sounds [S5] |
| Gorani (Hawrami) | Not sourced | The people of Hawraman speak Hawrami, a Gorani variety [S9], while the record says `ku`. A Hawrami speaker should say the name; a Kurmanji voice is not enough. |
| Turkish (`tr`) | Usually last syllable, but place names follow other patterns [S6] | `ğ` mostly lengthens the vowel before it [S6] |
| Swahili (`sw`) | Penultimate, including syllabic m-/n- cases (reviewer to confirm) [S7] | Initial m- before a consonant is its own syllable [S7]; coastal varieties may differ from the standard |
| Mandarin (`zh-cmn`) | Tone, not stress, carries the contrast [S8] | Four tones plus neutral; two third tones in a row change the first; aspirated vs unaspirated stops [S8] |
| Dai, Blang (no records) | Not sourced | Do not voice a Mandarin reading as a Dai or Blang name (region pack) |

## 6. Playback hooks (wiring waits on #398, #400, #401)

- Codex (#400): each entry shows the play button (and a "slower" button) only when `audioKey` is set. Touch target at least 44 px, keyboard reachable, never autoplay.
- Sign tap (#401 labels): tapping a sign with an `audioKey` plays `normal`; without one it opens the name card silently.
- With `audioKey: null` there is no device-speech fallback for names. A device voice reading `Qhapaq Ñan` would be an unchecked pronunciation that looks official. The card shows the written name, its "what it means" line when sourced, and "awaiting a native speaker".
- Play through the existing audio manager on a voice or SFX bus with mute; a missing file leaves the card silent without console errors or 404s (register only files that exist).

Existing behaviour worth a separate look, not changed here: `audioLanguageSystem.js` speaks vocabulary with device voices, using a Spanish voice for Quechua and an Arabic voice as the fallback for Kurdish and Persian.

## 7. Native-speaker handoff list (owner to find reviewers)

No reviewer is named yet. One person may cover two rows only if they are a native or heritage speaker of both. The owner writes the name in the last column.

| # | Reviewer needed | Names to check | Reviewer |
|---|---|---|---|
| 1 | Southern Quechua, Cusco | Qhapaq Ñan, Q'eswachaka, huayrachina, quina, kinwa, papa, llama, kuntur (say whether another variety is right for any) | **needed** |
| 2 | Aymara | no records yet; needed before any Aymara name is added (#394, #403) | **needed later** |
| 3 | Arabic: Modern Standard | سمر (samar), جمل (jamal), زيت (zayt), kamal | **needed** |
| 4 | Arabic: Saudi Hijazi (Taif) | Taif | **needed** |
| 5 | Arabic: Omani | falaj | **needed** |
| 6 | Persian (Iran) | Neyshabur, badgir, kariz, درخت (derakht), بز (boz), نمک (namak) | **needed** |
| 7 | Hawrami (and Kurdish) | Hawraman | **needed** |
| 8 | Kurmanji Kurdish | no name record; vocabulary and card #219 | **needed later** |
| 9 | Turkish | Göbekli Tepe, Karacadağ, çay, buğday, at | **needed** |
| 10 | Swahili, ideally coastal | Lamu, Kilwa Kisiwani, mtepe, mikoko, tembo | **needed** |
| 11 | Mandarin | 竹 (zhú), 大象 (dàxiàng), 茶 (chá) | **needed** |
| 12 | Someone from Jingmai (Blang or Dai) | what the place is called, in which language, then how it is said | **needed** |

Regions in `regions.js` with no local-language record to voice yet: **arizona** (no sourced Indigenous names; which nations' names to include, and who reviews them, needs sources and those communities, not a guess), **pakistan** and **malay** (no region pack, languages not chosen). Their rows are added when sourced records exist.

Before a reviewer is asked about `Taif`, `falaj`, `kamal`, `Neyshabur`, `badgir` or `kariz`, ask them for the native-script spelling and add it with a source.

## 8. Sources (opened 2026-12-25; long pages were read only in their first part)

- S1 <https://en.wikipedia.org/wiki/Quechuan_languages>
- S2 <https://en.wikipedia.org/wiki/Aymara_language>
- S3 <https://en.wikipedia.org/wiki/Arabic_phonology>
- S4 <https://en.wikipedia.org/wiki/Persian_phonology>
- S5 <https://en.wikipedia.org/wiki/Kurmanji>
- S6 <https://en.wikipedia.org/wiki/Turkish_phonology>
- S7 <https://en.wikipedia.org/wiki/Swahili_grammar> (covers syllabic m/n and some stress cases; the general penultimate rule is not quoted from it)
- S8 <https://en.wikipedia.org/wiki/Standard_Chinese_phonology>
- S9 <https://en.wikipedia.org/wiki/Hawraman>
