# Husbandry breeding-bench UI art (card #344): provenance

Every file is status **reference** (owner curation pending) and **authored**: Pillow, deterministic, no model, no GPU. Machine-readable copy: `docs/husbandry-bench-ui-art.provenance.json`; contract `src/renderer/game/data/husbandryArt/bench-uiArt.js`; texture keys `husbandry.<slot>`. Same look as the biology workbench instruments (palette ramps and 1-px #2a1a14 outline of `scripts/art/author_bio_instruments.py`); none of those files is edited. No text, letters or numbers in any sprite; the herd bars are abstract (no animal icons, nothing crossed out); the cross is only a prediction marker.

| key | part | size | sha256 |
|---|---|---|---|
| `bench_trait_bar_frame` | trait bar: empty steel trough with tick marks (the fill sprite sits inside it) | 96x14 | `dc8d2a4a73f9025b` |
| `bench_trait_bar_fill` | trait bar fill: green notched strip, crop it to the trait value | 88x8 | `0280e22ee2739d37` |
| `bench_slider_rail` | slider rail: steel groove with end ticks | 96x14 | `e1d8cd4b2a2762b9` |
| `bench_slider_knob` | slider knob: brass disc | 18x18 | `f3b590ccd85940c8` |
| `bench_predict_card` | predict card: blank cream card with a folded corner, ruled lines and an empty guess box | 80x56 | `5eff12929c64aaed` |
| `bench_herd_bar_frame` | abstract herd bar: empty trough (no animal icons) | 96x14 | `dc8d2a4a73f9025b` |
| `bench_herd_bar_fill_a` | abstract herd bar fill, teal | 88x8 | `c4508690e02233e8` |
| `bench_herd_bar_fill_b` | abstract herd bar fill, amber | 88x8 | `4b95650f75e110da` |
| `bench_gen_strip` | generation strip: five empty pods on a track | 128x28 | `7b5ea1705e8a2fda` |
| `bench_gen_marker` | generation marker: red pointer for the current generation | 14x14 | `f61b3bdf7e68b484` |
| `bench_concept_stamp` | concept stamp: round red seal with a star (no text) | 48x48 | `06b07981a162e46b` |
| `bench_tick` | prediction tick: green disc with a check | 20x20 | `3072044ebb3bbec0` |
| `bench_cross` | prediction cross: red disc with an X, for a wrong guess only (never drawn over an animal) | 20x20 | `43d5faecd9d79ba9` |
| `bench_dot_full` | population dot, filled | 10x10 | `977b7a09b89ec8f3` |
| `bench_dot_empty` | population dot, empty | 10x10 | `fd80942bc15166cd` |

## Reproduce

```
python scripts/art/author_husbandry_bench_ui.py
python scripts/art/ebike_gates.py --files public/game/husbandry/bench-ui/*.png --json docs/husbandry-bench-ui-art.gates.json
python scripts/art/register_husbandry_bench_ui.py
node scripts/generate-act1-art-registry.mjs
```
