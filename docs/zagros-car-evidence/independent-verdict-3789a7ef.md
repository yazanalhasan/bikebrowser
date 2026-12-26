# Independent review: PR #121 desert car and roads (board card #605)

**Verdict: changes_requested.** Two art items must be fixed before this advances.

- Reviewed commit: `3789a7efc337aa6614d73d7773381c6a48e8a844`
- Reviewer: `bikebrowser-lead`. No art, script, registry or test file was edited by the reviewer.
- Art author: `chatgpt-art-director` (commit author and provenance records)
- Date: 2026-12-25
- This is a review finding, not art approval. The wired-in review in live scenes is still to come.

## MUST

1. **The gravel road and mountain pass landforms look like ruined apartment blocks.**
   `scripts/art/zagros/roads.py:83-103` draws narrow vertical slabs, ragged flat tops,
   evenly spaced horizontal bands and short dark slots. At 1x they read as floors and
   window openings of bombed-out buildings, not rock. In a Zagros setting this is a
   respectful-representation problem. Redraw them as natural rock (sloped or rounded
   crowns, irregular strata, talus at the foot, no regular openings). Affects
   `gravel_road.png` and `mountain_pass.png`, and all six captures of those two roads.
2. **The car does not sit level on a flat road.** On the 160 x 112 canvas the front tyre
   bottoms at row 106 and the rear tyre at row 95 (x = 104 and 36), about 9 degrees.
   This holds for `desert_car` and `desert_car_full`. On the salt desert, gravel and
   pass captures the car looks nose-down. The "common wheel baseline" in
   `docs/zagros-car.md` holds only for the front tyre, and
   `tests/zagros-car-art.test.mjs:53-66` checks only the lowest pixel. Bring both tyre
   contacts to the same row (within 2 px) and add that check to the test. On the steep
   road, the preview's -15 degree turn leaves the tyres about 8 degrees off the 14 degree
   slope. Recompute it after the sprite is level.

## NICE

- The fan on the hood is the hardest of the four upgrades to see at 1x, most so on phone.
- The roof rack icon reads as a crate or bench. A visible rail and rolled blanket would
  match the fitted part.
- The gauge needle covers the snowflake or flame in the state where that cue matters.
  The green-zone tick also stays visible on the cold and hot faces.
- The car is smoother than the dithered Act 1 bicycle (`act1_3x.png`).
- All 28 files are in `ASSET_MANIFEST.images`, so `preloadGameAssets` loads them, four
  1920 x 1080 backdrops included, before any scene uses them.

## Checked

| Check | Result |
| --- | --- |
| PR head, branch head and local HEAD | all equal the reviewed commit; PR is draft, one commit over its base |
| 14 supplied PNGs, opened and inspected | findings above |
| Native roads, icons and gauges, enlarged | findings above |
| `node --test tests/*.test.mjs` | 1136 passed, 0 failed |
| Registry generator re-run | no diff |
| Roads and gauges regenerated in a scratch copy | byte-identical |
| `check-game-scenes` / `check-save-system` | 71/0 and 41/0 |
| `vite build`, `boot-smoke` (port 5711) | pass |
| `capture.mjs` replayed in a scratch copy | 48 frame checks and 12 road previews passed; no failed requests or page errors |
| Mutation: `desert_car_05` lifted 1 px in a scratch copy | 2 of 3 art tests fail, as they should |

Not done: the 16 car frames were not re-rendered in Blender, console messages were not
collected from the preview, and the full Playwright suite was not run (no engine or scene
code changed).

## Routing

The findings go back to the art author for a new commit. The rulebook names
`chatgpt-art-director` as the external art reviewer, but that bot wrote this art, so the
re-review needs a reviewer who did not.
