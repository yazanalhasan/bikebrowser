# Card #941: lead inspection before wiring

Art commit: `ba9f8ca22d669a0a83632393e05fd088781d9adf`. Inspected 2026-12-26 by `bikebrowser-lead`.

**This is not an art approval.** The external `chatgpt-art-director` review of the commit above is still required, and a second review in live gameplay after #495.

## Checked

- All 28 PNGs viewed enlarged (3x to 6x): 16 boat states, 2 tides, 3 landmarks, 3 guides, 4 icons.
- Staged preview re-run with `bb-capture` and `scripts/art/coast/capture.mjs` at 1280x720, 1024x768 and 390x844: 0 console, page or HTTP errors. All six coast screenshots viewed. The preview is a DOM overlay over StreetBlockScene, not gameplay, and shows boat masks 0, 1, 3, 7 and 15 only.
- `node --test tests/swahili-art.test.mjs tests/act1-art-registry.test.mjs`: 10 passed, 0 failed.

## Findings for the reviewer

No state is missing, clipped or misaligned between combinations. Visual concerns:

1. `reef_keel.png` (icon) reads as a bucket or flower pot, not a keel.
2. `wami_river.png`: the right-hand trees read as one tree standing on another, with the upper roots drawn over the lower canopy.
3. Minor: the backdrop clouds have offset underside bars, and some palm trunks have a visible jog.
4. Judgment call: landmarks, guides and icons are flatter than the shaded Act 1 crate and toolbox.

## For wiring (#495)

- The keel reaches row 139 of the 144 px boat frame; the plain hull ends at row 128. Set the waterline from layout data. In the preview the whole hull and keel sit on top of the water.
- `eb/card-493` (`681d5dfd`) holds a second Swahili set under the same `public/game/swahili/` folder. Its approval note covers `9feaac34`, not this commit. Card #994 must pick one set before either is wired.
