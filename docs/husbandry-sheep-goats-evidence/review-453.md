# Independent review: PR #106 sheep and goats (card #453)

Reviewer: bikebrowser-lead. Date: 2026-12-25.
Authors of the reviewed commits `11465c71` and `1c739c63`: chatgpt-art-director. The reviewer made neither.
This review changed no art, code or registry file. It is not owner curation and not the ChatGPT art gate.

## Verdict: changes_requested. Do not advance PR #106.

| Revision | What it is | Result |
|---|---|---|
| `11465c71dc9c1bea3f52a6231e0cd422245e6277` | card #453 target | the card's claims hold, but all four sprites were replaced afterwards |
| `1c739c63a93ab136332e4ec0650f91d9059c58a4` | branch head, local and origin (card #550) | changes_requested (MUST 1) |

## Findings at `1c739c63`

MUST

1. The goat has no visible beard at 1x, 3x or 8x, in either frame. The slot contract says "small horns, beard"
   (`src/renderer/game/data/husbandrySheepGoatsArt.js:17`, and the provenance row for `hus_goat_idle`).
   The beard cone in `scripts/art/poses_sheep_goats/flock.py` is drawn but does not show outside the head and neck outline.
   The horns read as one small stub, so the goat can be taken for a fawn or calf.

NICE

2. `hus_goat_act` differs from `hus_goat_idle` mainly by leg position. At 1x the two are hard to tell apart.
3. Smooth 3D shading (95 to 153 opaque colours; `11465c71` had 31 to 35) departs from the "16-bit SNES era detailed
   pixel art" line in `docs/act1-art-style-guide.md`. This is an art-direction call.
4. `scene_desktop.html`, `scene_tablet.html` and `scene_phone.html` date from `ea65529c` and do not produce the
   committed PNGs (different layout). No committed script produces the current composites.
5. `docs/husbandry-sheep-goats-art.picks.json` still has a `seeds_surveyed` note from the generated set.
6. The dark facial patch named on card #453 is gone. The sheep face is now tan inside a wool cap, the same in both poses.

## Card claims at `11465c71`

- Sheep lowers its muzzle to graze and keeps the fleece and face markings: yes.
- Both goat frames face right: yes.
- Seen at 3x: `hus_sheep_act` has a hard-edged paler block in the fleece where the neck was recomposed.

## Checks run

| Check | `11465c71` | `1c739c63` |
|---|---|---|
| `tests/husbandry-art-registry.test.mjs` | 5/5 | 5/5 |
| PNG sha256 and size match provenance; manifest status `reference` | 4/4 | 4/4 |
| `ebike_gates.py` recomputed (four counts per sprite) | all 0 | all 0 |
| Evidence PNGs contain the revision's sprites, pixel match at both scales, three viewports | 1.000 | 1.000 |

At `1c739c63` only:

- `scripts/art/poses_sheep_goats/export.py`, run in a scratch copy: 4/4 PNGs byte-identical to the committed files.
- Mutation: one changed pixel in `hus_goat_idle.png` (scratch copy) fails the sha256 test (4 pass, 1 fail).
- `node --test "tests/*.test.mjs"`: 1111/1111. `check-game-scenes`: 71/71. `check-save-system`: 41/41.
- `vite build` passed. `boot-smoke` passed against that build.
- `/play` after Start at 1280x720, 1024x768 and 390x844: all four sprite requests 200, 0 console, page or HTTP errors.
- Full browser e2e suites: not run.

## Not covered

- No scene draws these sprites (nothing imports `husbandrySheepGoatsArt.js`), so there is no live in-scene view.
  The composites are scratch pages. The wired-in art review is still required after wiring.
- chatgpt-art-director authored the current art, so its own approval of it would not be independent.
