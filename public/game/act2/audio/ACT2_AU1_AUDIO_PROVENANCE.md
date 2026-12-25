# Act 2 AU1 audio provenance (Work Board Card #69)

Region-neutral Act 1 to Act 2 transition stinger, global map ambience and
global map UI sounds. Draft assets only: nothing here is wired into
`audioManifest.js`, `AudioManager` or any scene, so Act 1 is unchanged.

## Source and licence

Every file in this folder is an **original**, synthesised sample by sample
with NumPy/SciPy by `scripts/audio/build_act2_au1_map_audio.py` (fixed seed
20261224) from plain sine oscillators, additive soft bell/glass tones and
filtered noise, then encoded with FFmpeg (libvorbis q4, libmp3lame 96 kbps).
No third-party samples, recordings, sound libraries, generative models or
voices were used.

**Licence: CC0 1.0 Universal (public domain dedication), made for BikeBrowser.**

## Culture gate (arc.md sections 4 and 8, Wave 1)

- No cultural or regional music, no instruments tied to a culture, no voice
  lines, no language words, no regional content.
- Only generic synthesised tones (soft bells, pads), airy filtered noise and
  plain major-scale intervals are used.
- The files sit in this new folder, `public/game/act2/audio/`, outside
  `public/game/audio/`, so the Act 1 credits list in
  `public/game/audio/AUDIO_CREDITS.md` and its test stay unchanged.

## Loudness and format

Masters rendered at 48 kHz; shipped as 44.1 kHz mono `.ogg` (Vorbis) plus
`.mp3` fallback, matching `public/game/audio/`. Targets follow the Act 1
sound brief: effects -14 LUFS, ambient and stingers -16 LUFS. True peak
ceiling for this card: -1.3 dBTP (the builder aims for -1.5 dBTP). Short
effects are measured repeated end to end. Some short effects land 1-1.6 LU
under the -14 LUFS target because the peak ceiling is reached first.
Measurements: `scripts/audio/act2_au1_map_audio_report.json`.

| File | Kind | Length | LUFS ogg / mp3 | True peak dBTP ogg / mp3 | Bytes ogg / mp3 | What it is |
|---|---|---|---|---|---|---|
| `stingers/act2_transition_stinger.ogg` / `.mp3` | stinger | 3.20 s | -16.0 / -16.4 | -4.5 / -5.1 | 24496 / 39227 | warm rising bell arpeggio over a soft airy swell: Act 1 opens into the wider world of Act 2 |
| `ambient/act2_global_map_ambience.ogg` / `.mp3` | ambient | 24.00 s | -16.0 / -16.4 | -3.9 / -4.4 | 205167 / 288749 | gentle airy bed, warm open C-major pad and sparse soft shimmer; seamless 24 s loop |
| `sfx/act2_map_open.ogg` / `.mp3` | sfx | 0.70 s | -14.5 / -15.0 | -1.5 / -2.0 | 7977 / 9134 | soft rising airy unfold with a light two-note chime |
| `sfx/act2_map_close.ogg` / `.mp3` | sfx | 0.60 s | -15.5 / -16.0 | -1.8 / -2.4 | 7417 / 7880 | soft falling airy fold with a muted two-note chime |
| `sfx/act2_map_pin_hover.ogg` / `.mp3` | sfx | 0.09 s | -14.8 / -14.4 | -2.3 / -2.9 | 4072 / 1924 | tiny soft tick when hovering a map pin |
| `sfx/act2_map_pin_select.ogg` / `.mp3` | sfx | 0.50 s | -13.8 / -14.5 | -1.5 / -2.0 | 5436 / 6940 | friendly two-note glass ding when a map pin is chosen |
| `sfx/act2_map_zoom_in.ogg` / `.mp3` | sfx | 0.40 s | -15.6 / -15.8 | -2.4 / -1.9 | 6487 / 5686 | short soft rising airy sweep for zooming in |
| `sfx/act2_map_zoom_out.ogg` / `.mp3` | sfx | 0.40 s | -15.4 / -15.6 | -1.9 / -2.1 | 6600 / 5686 | short soft falling airy sweep for zooming out |
| `sfx/act2_region_travel.ogg` / `.mp3` | sfx | 1.40 s | -14.7 / -15.1 | -1.8 / -1.9 | 14008 / 17598 | gentle whoosh and warm arrival chime for travelling between map nodes |
| `sfx/act2_locked_soft.ogg` / `.mp3` | sfx | 0.45 s | -13.8 / -14.4 | -2.2 / -2.7 | 4991 / 6313 | soft, kind "not yet" falling two-note cue for a locked node, never a buzzer |

## Loop seam (global map ambience)

The bed is periodic by construction: every pad and LFO frequency is snapped
to a whole number of cycles per 24 s, the noise bed is filtered in the
frequency domain (circular), and shimmer tails wrap around the seam. The
decoded loop is exactly 1,058,400 samples (24.000 s) in both formats, with
no leading or trailing silence.

| Format | Step across the seam \|x[0]-x[-1]\| | 99.9th pct of normal sample steps | Ratio | Result |
|---|---|---|---|---|
| ogg | 0.0311 | 0.0333 | 0.93 | seamless |
| mp3 | 0.0066 | 0.0322 | 0.21 | seamless |

## SHA-256

| File | SHA-256 |
|---|---|
| `ambient/act2_global_map_ambience.mp3` | `04bb0521c5367ca0a33e3161ba8878f18ac0fb05a348a32af96a09fed62d06d1` |
| `ambient/act2_global_map_ambience.ogg` | `506e54ca79deca5df7cc3d9b47c69569731b5392d5801edc8d31e792309489a8` |
| `sfx/act2_locked_soft.mp3` | `d194a0ae8451e93813da4a5189ddc656a49f17d4e32df7ae77102abcd54528d2` |
| `sfx/act2_locked_soft.ogg` | `a97014a5c15bcf18052f909e88ab702f5acab9c990cba548e6ef2809d21cea5f` |
| `sfx/act2_map_close.mp3` | `2c9e5752dc1775063023d9bc7e43b80209625ecd711bf7be4a68b7e41555ac96` |
| `sfx/act2_map_close.ogg` | `2815506adee4cca4537e015402ba3b518690bef2c3bca405ad11127629ded53b` |
| `sfx/act2_map_open.mp3` | `d9cb2b737e4e8d3eff55aef4414ecfd1ca29f714dbda19664a063eb41881ffb5` |
| `sfx/act2_map_open.ogg` | `d27edcf281b552b11fa06a8fa617d1872f2d585fce5664fdf5a8c13e2cbe051b` |
| `sfx/act2_map_pin_hover.mp3` | `4d80237aa013ab0a89612705ef2da6252d5ccb0fa0febf5678eaf7f36e3507c7` |
| `sfx/act2_map_pin_hover.ogg` | `ad21702576961a79b097c988f229b71aebe2f1ffa545f50afb7b77d8f24aeb65` |
| `sfx/act2_map_pin_select.mp3` | `306708930afda7240351362910145d975c585a6c5d06843ab37159d130bdc06d` |
| `sfx/act2_map_pin_select.ogg` | `fc2cbe6c7c15fcc8a3394732233e8f8e3dd9baca375a5706917a71e2117fb2fd` |
| `sfx/act2_map_zoom_in.mp3` | `68f989115daa4b01710cc0351306693ad29390c1054e89b053c4dc428ee938bd` |
| `sfx/act2_map_zoom_in.ogg` | `e6a43358d19d51cded6b01ff6f1cd90dfe4885e90f8c8075ebf33dbf80e1d1c0` |
| `sfx/act2_map_zoom_out.mp3` | `cf728bcda4b63575ff71b08bea9e1b283197c26e3cdcd5c0ca8925a5865f0ad6` |
| `sfx/act2_map_zoom_out.ogg` | `0398e9c2831eb23c5c51a48a28fa8ca2db3777fadfa662a0ff003dab494f3556` |
| `sfx/act2_region_travel.mp3` | `37f0380bbc2f2f9a76457672fbbf347e360618a82072c36f440fc31b0e834675` |
| `sfx/act2_region_travel.ogg` | `8af8dc78f9f276ed56a608c3b8d0d691d035b23736365ff4880a51003da21844` |
| `stingers/act2_transition_stinger.mp3` | `8505305b00960ecd4c5c670dbea3156c84d2b0a14bf702df0c47f6a99237b2f3` |
| `stingers/act2_transition_stinger.ogg` | `c9950ef50fad4c6b36bbd4131a2e1bede5db406b2515b7e8c2bb03b97ead20a4` |

Manifest draft: `src/renderer/game/audio/act2AudioManifest.draft.js`.
Test: `tests/act2-au1-map-audio.test.mjs`.
