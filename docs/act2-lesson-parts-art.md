# Act 2 lesson-part art (card #191): provenance

Every file is status **reference** (owner curation pending) and **authored**: Pillow, deterministic, no model, no GPU, no image call of any kind. Machine-readable copy: `docs/act2-lesson-parts-art.provenance.json`; registered in `docs/act1-art-manifest.json` with `slot` == key (`src/renderer/game/data/lessonArt.js`, texture keys `lessons.<slot>`). `tests/lesson-art.test.mjs` fails if a key has no file, a wrong size cap, a non-transparent PNG, no provenance row, a sha256 that does not match, or a non-zero Act 1 gate number.

Content is unitless and simplified (model cell, conductor vs insulator, pedal sensor, controller fault, thermal strip and mounts); no dosing, recipes or medical content; no text in any sprite.

| key | size | max | anchor | sha256 |
|---|---|---|---|---|
| `lesson_cell_jar` | 84x94 | 128 | ground | `e28711275426e599eb2f412c118217b8f109aed7213fca41336e1cdec62b05e6` |
| `lesson_ion_pos` | 15x15 | 16 | icon | `6c3c9b5ca601ed40f56b38618506936320d39cc6d6ace19480c93e6782cda116` |
| `lesson_ion_neg` | 15x15 | 16 | icon | `6ed9d43ec79e1ea27638e9facc44651cce6d4c808c31fc436cb28e5234e99854` |
| `lesson_wire_gap` | 98x13 | 112 | icon | `de9ed88f358f14fbc41042aaabbba5f16fbbce72c2ac458da40bea62b8783fa8` |
| `lesson_wire_closed` | 98x13 | 112 | icon | `9491b36f0635d3bc1a4fa60e3268e74ed35eeefe1187986b38be5b253e58a026` |
| `lesson_meter` | 63x63 | 72 | icon | `5c8af16929e583e3655d6d22228189e160e5ee43987a2973c72ef8320fe32a4a` |
| `lesson_meter_needle` | 31x9 | 40 | icon | `eff7e48e974d9da2cabae3c28402fa6c62b64453c0ddccceed04867bc6ecbc8e` |
| `lesson_bar_copper` | 72x24 | 88 | icon | `01be77b590076b95c6adc8960308530e6931e543af9309b9bceed387c54447da` |
| `lesson_bar_plastic` | 72x24 | 88 | icon | `d4964d2981861a27381acecc74036610ed0ebc7636b17ab24d43b840bff4893b` |
| `lesson_pedal_sensor` | 87x61 | 112 | icon | `4bb870f3d346deedde7c17d9fc0dfb59cc8aa87483b60c88bc6fed34735f4d88` |
| `lesson_pedal_sensor_unplugged` | 87x63 | 112 | icon | `e3bb637e0fc78ec01d9e4f7a10ce32a0e83174021e26c31f383f5879ba4ce6b8` |
| `lesson_controller` | 79x53 | 96 | icon | `c7ba7ed786945645e2f5e04bd3114b7a3dd02e2d2772368a5d6c73990efb9f86` |
| `lesson_controller_fault` | 79x53 | 96 | icon | `80eceab47c0094f9352e7b9925062416d68ced078c627c5edee64f03dd953a34` |
| `lesson_gauge_full` | 72x38 | 80 | icon | `774d6aed4f54a7e6b39d9fb77a7066f40ac035c707eac4eb6b7a76c9b08c1695` |
| `lesson_cue_silent` | 51x51 | 64 | icon | `8d33c317eb55e23477980655ed6eb4686982b6cc9277728871b4fe3040e61e5b` |
| `lesson_motor_hub` | 59x59 | 72 | icon | `4f3e936a635e951d18f2a52e157571f085e64c2be4251d9eaab10d1245b91f1d` |
| `lesson_strip_flat` | 114x20 | 128 | icon | `6bd0f02b00770eea9ae6eb2f7950f3cc90c4e954bb367a11581a255cb2f2038d` |
| `lesson_strip_bowed` | 114x46 | 128 | icon | `e3b7edf91f25f4d5239e9822b486c2dcff13aa592337115772391a5e8f0ecd71` |
| `lesson_mount_rigid` | 114x25 | 128 | icon | `55c2ccb3b82e476eacb12d916ceb805fa65ed6f312d24bf11489c1209cc90fbb` |
| `lesson_mount_slotted` | 114x25 | 128 | icon | `2974a2bcc5748280f956e714fd01e24b870e69ead272e33a47459a23337f29bc` |
| `lesson_burner` | 42x83 | 100 | ground | `2400667aa6c768b36e8412db51430b6d015d2bea879b66529e6998b822d530bd` |

## Act 1 gates

Raw output of `scripts/art/ebike_gates.py` on these files: `docs/act2-lesson-parts-art.gates.json` (every number 0).

## Reproduce

```
python scripts/art/author_lesson_parts.py
python scripts/art/ebike_gates.py --files public/game/lessons/*.png --json docs/act2-lesson-parts-art.gates.json
python scripts/art/register_lesson_parts.py
node scripts/generate-act1-art-registry.mjs
```
