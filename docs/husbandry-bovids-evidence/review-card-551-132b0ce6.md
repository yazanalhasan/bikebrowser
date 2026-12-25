# Independent review: card #551 (PR #107, bovids)

- Verdict: **changes_requested**
- Reviewed SHA: `132b0ce65b40c2e906befe012de6a87c6d2013c7` (the worktree head `d83ffab2` adds only the #454 review file)
- Reviewer: `bikebrowser-lead` (authored none of the reviewed art)
- This is not an art approval, a P2 PASS or a P3 verdict.

## Registry, files and build: pass

- Manifest size and sha256 match all six PNGs. Alpha is 0 or 255 only.
- `scripts/art/poses_bovids/export.py`, run from a scratch copy, rebuilds all six PNGs with identical sha256.
- `node scripts/generate-act1-art-registry.mjs` leaves the committed registry unchanged.
- `node --test tests/*.test.mjs`: 1111/1111 (includes the husbandry registry tests).
- `vite build` to a scratch folder succeeds.

## Visual, viewed at 1x, 3x and 6x

Fixed since `dffb2ef7` (#454): cattle now grazes with its muzzle on the grass; coat patches match between cattle frames; the cattle outline is unbroken; zebu has visible horns; the hump is rounded and shaded with the body.
Scale holds between the two frames of each animal. The raised hoof reads in both walking frames.

3x sheet on the Altiplano ground: `review-card-551-sheet-3x.png` (rows: cattle, zebu, buffalo; idle left, action right).

MUST (both already assigned on card #727)

1. Style: all three animals are smooth, faceted 3D renders with no painted coat texture. Beside the Act 1 dog in `animals_desktop_1280x720.png` they read as a different art set.
2. Buffalo halter: it is now on the head, but it is one strap from ear to chin with a hanging end. There is no band around the muzzle, so it does not clearly read as a halter (`src/renderer/game/data/husbandryBovidsArt.js:17`).

NICE

- Zebu: the pale belly bar looks like a separate object stuck under the body.
- `docs/husbandry-bovids-art.picks.json` still says frames were picked from 7-18 seeds; these are deterministic Blender renders.
- `docs/husbandry-bovids-art.md` says "Unchanged frames retain the sources"; all six frames changed in this revision.

## Evidence gaps

- `animals_phone_390x844.png` shows only the dog and buffalo at 3x. The 3x sheet above covers cattle and zebu.
- The three viewport images are standalone composites, not the running game. No scene imports these slots, so the wired-in art review (RULEBOOK section 8) is still to come.
- `chatgpt-art-director` authored this revision and is assigned the repaint (#727), so its own art review of either would not be independent.

## Not run

Boot smoke and browser suites: nothing in the running game draws these sprites.
