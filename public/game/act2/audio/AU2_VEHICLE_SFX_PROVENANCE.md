# AU2 provenance: Vehicle Planner & Workbench SFX (Work Board Card #70)

Act 2 Wave 1, re-scoped Dec 24 2026 (arc.md v1.5 vehicle ladder ruling:
bike -> e-bike -> motorcycle -> car -> boat -> plane -> spacecraft). Assets only: nothing here is wired into a scene, and
`src/renderer/game/audio/audioManifest.js` is not changed. The cues are
region-neutral and tier-neutral, usable on the Vehicle Planner and Workbench
for every tier starting with the e-bike; spacecraft-only cues are held until
late Act 2.

**Source:** every file is an original, made with Python, NumPy and SciPy
(`scripts/audio/build_act2_au2_vehicle_sfx.py`: modal resonators for the wooden
bench tap, ratchet clicks and seating thunk; additive tones for the motor whir,
chime and nudge; filtered noise for soft textures). Nothing is sampled, and no
recording, sample pack or generative model was used.
**Licence:** CC0 1.0 (made for this game).

**Culture gate (arc.md sections 4 and 8, Act 2 Wave 1):** universal
engineering and workshop UI sounds only. No voice lines, no speech, no music,
and no culturally specific instruments or content.

**Format:** masters rendered at 48 kHz mono, silence-padded and faded in and
out, levelled to about -16 LUFS with true peak at or below -1.6 dBTP before
coding; shipped as 44.1 kHz mono `.ogg` (Vorbis) + `.mp3` (96 kbps), the same as
the existing SFX. Measurements are in
`scripts/audio/act2_au2_vehicle_sfx_report.json`.

**Why this folder:** the files live in the new Act 2 audio folder
`public/game/act2/audio/vehicle/`, outside `public/game/audio/` and outside
Card #69 (AU1)'s `stingers/`, `ambient/` and `sfx/` folders. The existing
`tests/audio-files-present.test.mjs` requires every file under
`public/game/audio/` to be listed in `AUDIO_CREDITS.md`; keeping AU2 here means
that shared credits file and that existing test stay unchanged, and Card #70
stays new-files-only.

| File (under `public/game/act2/audio/`) | Source | Licence | Script | SHA-256 |
|---|---|---|---|---|
| `vehicle/vehicle_select.ogg` | original, made with Python, NumPy and SciPy (tactile workbench tap on wood plus a small switch click) | CC0 1.0 (made for this game) | `scripts/audio/build_act2_au2_vehicle_sfx.py` | `893a423c6e66f774efa5f030645f2f571683519161e852c9e12429b1f709e61c` |
| `vehicle/vehicle_select.mp3` | original, made with Python, NumPy and SciPy (tactile workbench tap on wood plus a small switch click) | CC0 1.0 (made for this game) | `scripts/audio/build_act2_au2_vehicle_sfx.py` | `41a6b716e5f8b687918ef40f556295233e8ec8a3f9cd9d4cc3d1ef08887ab47c` |
| `vehicle/vehicle_attach.ogg` | original, made with Python, NumPy and SciPy (three ratchet/wrench clicks then a soft seating thunk) | CC0 1.0 (made for this game) | `scripts/audio/build_act2_au2_vehicle_sfx.py` | `7e8ff781217d2edfb75b19b305554cef3bfc942fdb972bb72942509b01d43c14` |
| `vehicle/vehicle_attach.mp3` | original, made with Python, NumPy and SciPy (three ratchet/wrench clicks then a soft seating thunk) | CC0 1.0 (made for this game) | `scripts/audio/build_act2_au2_vehicle_sfx.py` | `7b83a224bee03872dae9f0e085044692acd03c772e21d54f842ccc47e31f86ca` |
| `vehicle/vehicle_test.ogg` | original, made with Python, NumPy and SciPy (soft motor whir rising and settling with gentle reading ticks) | CC0 1.0 (made for this game) | `scripts/audio/build_act2_au2_vehicle_sfx.py` | `ed40cecf597f02bf4ad7f85968ca5b07d7c7b3b920984244d42d7b313be2ae67` |
| `vehicle/vehicle_test.mp3` | original, made with Python, NumPy and SciPy (soft motor whir rising and settling with gentle reading ticks) | CC0 1.0 (made for this game) | `scripts/audio/build_act2_au2_vehicle_sfx.py` | `2068821363bfd5fa8616bf6324e5a41981fc2dfd83919745ae22a4ff417de307` |
| `vehicle/vehicle_pass.ogg` | original, made with Python, NumPy and SciPy (warm ascending C5-E5-G5-C6 bell chime) | CC0 1.0 (made for this game) | `scripts/audio/build_act2_au2_vehicle_sfx.py` | `508168dcae7e87b3c73b1c4cbb84b468217e3e818e473bace92f957e9115f3f1` |
| `vehicle/vehicle_pass.mp3` | original, made with Python, NumPy and SciPy (warm ascending C5-E5-G5-C6 bell chime) | CC0 1.0 (made for this game) | `scripts/audio/build_act2_au2_vehicle_sfx.py` | `4e5fc1b7a18e1e0959245183de468e5be1adda1f9276901d88070305944ec2d9` |
| `vehicle/vehicle_retry.ogg` | original, made with Python, NumPy and SciPy (soft rounded two-note rising "try again" nudge) | CC0 1.0 (made for this game) | `scripts/audio/build_act2_au2_vehicle_sfx.py` | `4463df3774efc89cf418f05746c8d8884063e6833fad2599071660f4f8505df7` |
| `vehicle/vehicle_retry.mp3` | original, made with Python, NumPy and SciPy (soft rounded two-note rising "try again" nudge) | CC0 1.0 (made for this game) | `scripts/audio/build_act2_au2_vehicle_sfx.py` | `63e3fd1aa24379466f2682ac08e3d672d23f098099bd1e4308120f201bc5d288` |

| Key | Action | What it sounds like | Length | .ogg LUFS | .ogg dBTP | .mp3 LUFS | .mp3 dBTP |
|---|---|---|---|---|---|---|---|
| `vehicle_select` | select | tactile workbench tap-click when a part or option is picked on the vehicle planner | 0.19 s | -16.3 | -3.1 | -16.4 | -3.7 |
| `vehicle_attach` | attach | mechanical ratchet/wrench clicks tightening a bolt, then a soft seating thunk | 0.67 s | -16.1 | -2.6 | -16.5 | -3.3 |
| `vehicle_test` | test | smooth diagnostic bench-test sweep: soft motor whir rising and settling, with reading ticks | 1.25 s | -16.0 | -4.0 | -16.4 | -4.5 |
| `vehicle_pass` | pass | joyful warm ascending pass chime when the vehicle build passes its check | 1.40 s | -16.0 | -2.3 | -16.4 | -2.8 |
| `vehicle_retry` | retry | gentle friendly two-note "try again" nudge after a check that did not pass | 0.71 s | -16.1 | -4.1 | -16.4 | -4.6 |

The standalone manifest draft for later wiring is
`public/game/act2/audio/au2_vehicle_sfx_manifest.json`; machine-readable
provenance (with SHA-256 per file) is
`public/game/act2/audio/AU2_VEHICLE_SFX_PROVENANCE.json`.
