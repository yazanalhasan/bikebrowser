# Act 2 Biology Workbench instrument art: provenance

Card #193. Every file is status **reference** (owner curation pending) and is **authored** in Pillow (`scripts/art/author_bio_instruments.py`, deterministic, no model, no GPU, no paid call). One instrument set per Stage 2 quest (`extract_dna`, `understand_expression`, `engineer_bacteria`, `bio_battery_integration`) plus the shared bench. Instruments only: no text, no compound names, no doses. Contract: `src/renderer/game/data/bioArt.js`; registered in `docs/act1-art-manifest.json` with `slot` == key. `tests/bio-art.test.mjs` fails if a key has no file, a wrong size cap, a non-transparent or untrimmed PNG, no provenance row, a sha256 that does not match, or a non-zero Act 1 gate.
Palette note: the Act 1 purple gates (`ebike_gates.py`) flag violet hues, so the pink/purple ramps were replaced with coral and teal.

| key | origin | size | max | sha256 |
|---|---|---|---|---|
| `bio_bench` | authored | 194x71 | 200 | `ff3bb129ab881b00b827efceba620fdd6be5c8f6520a28786ebda9d78675c12c` |
| `bio_extract_rack` | authored | 86x67 | 96 | `71c4419601a159c7ffdedc3afe5015780f286cccbfd6b94fcce24e61688dd9bd` |
| `bio_extract_column` | authored | 34x58 | 64 | `eb4cf0105445f226676ade4cfe0c21b0af2a54a5d1a173e9e3ea3caf893e7f89` |
| `bio_dna_strand` | authored | 32x64 | 64 | `0a101a37d4d61c4a60e950d68e4746f5525747f9a3db9d196c6103ab991a65cc` |
| `bio_rna_strand` | authored | 58x24 | 64 | `1d0a5481909d0fea2ffe6dfedb79f9050f1e31955539c56986435a79abbd5e7e` |
| `bio_protein` | authored | 57x41 | 64 | `da0a98fea1b525d5cfab27d014d58e61bc724f963a3f78728491a020b45c146f` |
| `bio_reader_machine` | authored | 116x70 | 120 | `bc788b8152d4fffc9488025747412552d8fb42a56ffc70d844a8a36c204d1896` |
| `bio_dish` | authored | 55x31 | 64 | `8c58176d7fdf7366ff843a26efa8f527f237d46a6d37fe0874c2f17ee78b82e2` |
| `bio_dish_engineered` | authored | 55x31 | 64 | `6839082388c59fe4633317d7eb661ec443d6bab266dbeda63098913883da43c7` |
| `bio_plasmid` | authored | 40x40 | 48 | `b1bf5aaa57e96a3f9872038ff3f3dd24ab9da0f2577de075edd72f302673ae5d` |
| `bio_flask` | authored | 52x61 | 64 | `a0bc0da8922d765814a7612ff37411c8190d4b549669249bc01f8aec5ca11f14` |
| `bio_incubator` | authored | 94x79 | 100 | `772b27836e3b45284e8c8fc10974ac03b2bce44021ea8c88a3ef84007fe73494` |
| `bio_cell_jar` | authored | 90x74 | 96 | `e79ad7d94ed826d36c1bd5bb5be7faa1d647c677bfc876199f75e2fc3041dcdd` |
| `bio_meter` | authored | 51x55 | 56 | `c29a375cc9d1b0615cea118bc82d0110dd5733580da62ed58408238bfd943f70` |

## Act 1 gates

Raw output: `docs/act2-bio-instruments-art.gates.json`; every number is 0.

## Reproduce

```
python scripts/art/author_bio_instruments.py
python scripts/art/ebike_gates.py --files public/game/bioworkbench/*.png --json docs/act2-bio-instruments-art.gates.json
python scripts/art/register_bio_instruments.py
node scripts/generate-act1-art-registry.mjs
```
