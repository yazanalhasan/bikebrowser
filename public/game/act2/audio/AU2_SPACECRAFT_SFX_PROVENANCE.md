# AU2 provenance: spacecraft planner & materials lab SFX (Work Board Card #70)

Act 2 Wave 1. Assets only: nothing here is wired into a scene, and
`src/renderer/game/audio/audioManifest.js` is not changed.

**Source:** every file is an original, made with Python, NumPy and SciPy
(`scripts/audio/build_act2_au2_spacecraft_sfx.py`: additive tones, modal
resonators for the mechanical clunk and latch, filtered noise for the soft
scanner texture). Nothing is sampled, and no recording, sample pack or
generative model was used.
**Licence:** CC0 1.0 (made for this game).

**Culture gate (arc.md, Act 2 Wave 1):** universal science and engineering UI
sounds only. No voice lines, no speech, no music, and no culturally specific
instruments or content.

**Format:** masters rendered at 48 kHz mono, faded in and out, levelled to
about -16 LUFS with true peak at or below -1.6 dBTP before coding; shipped as
44.1 kHz mono `.ogg` (Vorbis) + `.mp3` (96 kbps), the same as the existing SFX.
Measurements are in `scripts/audio/act2_au2_spacecraft_sfx_report.json`.

**Why this folder:** the files live in the new Act 2 audio folder
`public/game/act2/audio/`, outside `public/game/audio/`. The existing
`tests/audio-files-present.test.mjs` requires every file under
`public/game/audio/` to be listed in `AUDIO_CREDITS.md`; keeping AU2 here
means that shared credits file and that existing test stay unchanged, and
Card #70 stays new-files-only.

| File (under `public/game/act2/audio/`) | Source | Licence | Script |
|---|---|---|---|
| `spacecraft/spacecraft_select.ogg` | original, made with Python, NumPy and SciPy (rounded console blip) | CC0 1.0 (made for this game) | `scripts/audio/build_act2_au2_spacecraft_sfx.py` |
| `spacecraft/spacecraft_select.mp3` | original, made with Python, NumPy and SciPy (rounded console blip) | CC0 1.0 (made for this game) | `scripts/audio/build_act2_au2_spacecraft_sfx.py` |
| `spacecraft/spacecraft_attach.ogg` | original, made with Python, NumPy and SciPy (modal clunk + latch click) | CC0 1.0 (made for this game) | `scripts/audio/build_act2_au2_spacecraft_sfx.py` |
| `spacecraft/spacecraft_attach.mp3` | original, made with Python, NumPy and SciPy (modal clunk + latch click) | CC0 1.0 (made for this game) | `scripts/audio/build_act2_au2_spacecraft_sfx.py` |
| `spacecraft/spacecraft_test.ogg` | original, made with Python, NumPy and SciPy (rising scan sweep + soft ticks) | CC0 1.0 (made for this game) | `scripts/audio/build_act2_au2_spacecraft_sfx.py` |
| `spacecraft/spacecraft_test.mp3` | original, made with Python, NumPy and SciPy (rising scan sweep + soft ticks) | CC0 1.0 (made for this game) | `scripts/audio/build_act2_au2_spacecraft_sfx.py` |
| `spacecraft/spacecraft_pass.ogg` | original, made with Python, NumPy and SciPy (ascending C-E-G bell chime) | CC0 1.0 (made for this game) | `scripts/audio/build_act2_au2_spacecraft_sfx.py` |
| `spacecraft/spacecraft_pass.mp3` | original, made with Python, NumPy and SciPy (ascending C-E-G bell chime) | CC0 1.0 (made for this game) | `scripts/audio/build_act2_au2_spacecraft_sfx.py` |
| `spacecraft/spacecraft_retry.ogg` | original, made with Python, NumPy and SciPy (soft two-note try-again) | CC0 1.0 (made for this game) | `scripts/audio/build_act2_au2_spacecraft_sfx.py` |
| `spacecraft/spacecraft_retry.mp3` | original, made with Python, NumPy and SciPy (soft two-note try-again) | CC0 1.0 (made for this game) | `scripts/audio/build_act2_au2_spacecraft_sfx.py` |

| Key | Action | What it sounds like | Length |
|---|---|---|---|
| `spacecraft_select` | select | soft rounded console "blip" when a module or material is picked | 0.16 s |
| `spacecraft_attach` | attach | warm mechanical clunk and latch click as a module seats into the frame | 0.46 s |
| `spacecraft_test` | test | gentle rising scan sweep with soft measurement ticks | 1.05 s |
| `spacecraft_pass` | pass | warm ascending three-note certification chime | 1.25 s |
| `spacecraft_retry` | retry | soft, friendly two-note "try again" (never a buzzer) | 0.62 s |

The standalone manifest draft for later wiring is
`public/game/act2/audio/au2_spacecraft_sfx_manifest.json`; machine-readable
provenance (with SHA-256 per file) is
`public/game/act2/audio/AU2_SPACECRAFT_SFX_PROVENANCE.json`.
