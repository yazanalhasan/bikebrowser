# Independent art review: #626 lab gallery (board #628, PR #132)

**Verdict: changes_requested**

**Reviewed SHA:** `6c2687520d921582cb9094b5604a7feb69bd8da1`
**Reviewer:** bikebrowser-lead (Claude), 2026-12-25. The reviewed commit is authored by
`chatgpt-art-director`; the reviewer wrote none of it and changed no art.

The verdict covers that SHA only. The commit adding this file holds review records and no art.

## MUST

1. **The coral station reads as cactus.** Four upright stems with raised side arms are saguaro
   shapes, in an Arizona game whose style guide names "saguaro green". This holds at 3x, on the
   desktop menu and at phone size (`station_zoom.png`). Redraw as coral: irregular branching,
   a fan or a brain dome, mixed silhouettes. `scripts/art/lab626/draw.py:191-203`.
2. **The set does not match the Act 1 style.** `docs/act1-art-style-guide.md:3-10` asks for
   detailed 16-bit pixel art matching the reference library, with a 1 px warm brown outline.
   This set is flat fills, plain ellipses and rounded rectangles in brighter colours. It is
   obvious beside the Act 1 workbench (`../lab626-evidence/comparison_3x.png`). The room is
   also drawn at 480x270 and enlarged 4x (`draw.py:236`, `draw.py:39`), while the props are
   native size, so pixel sizes clash; on a phone the sun and clouds become large blocks.

## NICE

- The folding picture is a closed figure eight. A chain that is partly folded and partly loose
  would read better as folding.
- Station pictures are drawn 153 px wide and shown at about 90 px (desktop) and 70 px (phone).
  Membrane, folding and space-link detail turns to speckle. Use fewer, larger shapes.
- Coral could show its algae (the spec mentions them).
- Preview page only: the last footer line is cut off at 390x844.

## What passes

- All 16 images rebuild byte-for-byte from `draw.py` and `register.py`; no tracked file differs.
- No text or logos inside sprites. Stations share one 153 px footprint and ground anchor.
- Lock badge is clear over dimmed pictures. The space link does not add a second capstone bench.
- Wired into the engine branch in a scratch copy, the pictures load and fit their layout boxes.

## In-scene evidence

Scratch copy: `feat/bio-lab-4-6@e750144d` plus this SHA's `public/assets/game/act1` and art
registry. No engine file was edited in any worktree. Benches were unlocked by setting
`completedQuests` in memory. 1280x720, 1024x768, 390x844 and 1440x900: locked menu, open menu
and benches 0-6 at each (36 captures, all inspected), with 0 page, console or HTTP errors.
Sheets: `in_scene_desktop.png`, `in_scene_tablet.png`, `in_scene_phone.png`.

This is not the wired-in approval (RULEBOOK section 8), which needs the real wiring commit.

## Gates on the reviewed SHA

| Check | Result |
| --- | --- |
| Unit tests (clean export) | 1008 of 1009; the one failure, `act1-npc-sheets.test.mjs`, passes 8 of 8 in the worktree |
| check-game-scenes / check-save-system | 71 of 71 / 41 of 41 |
| vite build, boot-smoke | pass |
| Full browser suite, Spark | 24 passed, 4 failed |

The four browser failures, compared on Windows with the parent `40ca195c`:

- `overlap-coverage` at 1280x720 and 390x844: the heat warning covers the same labels on both.
- `full-game-playthrough`: quiz steps fail on both; which quizzes fail varies.
- `flat-tire-flow:116`: expected 5, received 4, on both. `flat-tire-flow:52` failed once on the
  reviewed SHA, then passed 4 of 4.

None is attributed to this commit.

## Next

- Send the redraw to `bikebrowser-art-3d-studio`. Then `chatgpt-art-director` can review it
  independently, which it cannot do for its own commit.
- PR #132 should stay a draft until a later SHA passes art review and then QA.
