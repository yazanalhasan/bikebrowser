# Board 629: Lead review of the board 616 repair workshops

- Reviewed art: `7f6d26aa0da7857e19d72e86e7bc24a47b4b299d`
- Reviewer: `bikebrowser-lead` (not an author of the art)
- Verdict: **pass_with_concerns** as standalone `reference` art. This is not approval to wire it into
  scenes, and it does not release the external art-review gate.

## Gate still open

The art commit's author is `chatgpt-art-director`, the role the rulebook names as art reviewer. It
cannot independently review its own work. Executive Brain needs to assign a reviewer that did not
author these files.

## Checked

- Looked at `act1_3x.png` and all 24 desktop, tablet and phone captures (as contact sheets, plus
  bicycle and e-bike full size).
- Manifest: 343 entries to 375; no earlier entry removed or changed. Regenerating the registry gives
  no diff. The rig test checks 32 hashes, sizes, anchors and preload paths.
- Re-running the capture script first gave 16 of 25 files different from the supplied ones (parts
  unscaled). Fixed in `9151de79`; the re-captures then matched all 25 pixel for pixel.
- Unit tests 1009/1009, scene check 71/71, save check 41/41, production build, boot smoke.
- Built game at 1280x720, 1024x768 and 390x844: all 32 rig images served as PNG, no console, page or
  HTTP errors.
- Not run: full Playwright e2e suite, real touch hardware.

## Concerns for the art reviewer and the wiring card

1. Stations are flat, smooth toy shapes; the Act 1 toolbox beside them has more texture and detail.
2. `rig_brakes`: the pads overlap the tyre as well as the rim. Rim-brake pads should meet the rim only.
3. All eight workshops share one three-bay layout; view and colours change. Each window repeats the
   same motif (for example three boats), and the planet in the space bay is cut by a window post.
4. The registry preloads all 32 images at boot although no scene uses them yet. The eight 1920x1080
   backdrops are about 66 MB decoded. They are 4x upscales, so wiring should load them on demand or
   store them at 480x270.
5. The manifest's `qa.score: 4` was set by the author and is not independent evidence.
