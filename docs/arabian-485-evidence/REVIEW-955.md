# Card #955: pre-wiring art review of AR-4 (PR #169)

- Reviewed SHA: `2fb4b5ba0f8d69fd904afa46cc8cd5c464df1926` (equals the PR #169 head on 2026-12-26)
- Reviewer: bikebrowser-lead (Claude). Author of the art commit: chatgpt-art-director.
- Verdict: **CHANGES_REQUESTED** for three landmarks. Do not wire `hegra`, `elephant_rock` or `jabal_ikmah` as they are.
- This is an internal review. It does not replace the external art approval or the wired-in review.

## What was inspected

- All 28 PNGs in `public/game/arabian/`, enlarged from the files themselves: 16 dhow masks
  ([sheet](review-955/dhows.png)), 2 harbours, 4 landmarks, 2 guide signs and 4 icons ([sheet](review-955/small.png)).
- The builder's `states.png`, `act1-3x.png` and staged previews.
- A fresh `bb-capture` run of `scripts/art/dhow/capture.mjs` (desktop, tablet, phone): 9 screenshots viewed,
  0 console, page, HTTP or request errors, and all 28 keys present in the Phaser texture cache.
  The tool reported that git refs changed during the run; HEAD and `git status` did not.
- `node --test tests/act1-art-registry.test.mjs tests/arabian-art.test.mjs`: 10 passed, 0 failed.

The preview is a DOM overlay above StreetBlockScene. It shows the PNGs, not Phaser drawing them in a coast scene.

## MUST fix before wiring

1. `jabal_ikmah.png`: the site is known for its rock inscriptions, and the art has none. It shows two striped
   cliffs, a modern-looking blue sign and a pale stick. Add carved marks on the rock face and drop the sign.
   Source: [Arab News](https://www.arabnews.com/saudi-arabia/theplace-jabal-ikmah-the-open-library-1963511).
2. `hegra.png`: the crown is a stepped pyramid that narrows upward. Qasr al-Farid is crowned by two
   symmetrical half-merlons over a cornice, on four pilasters (the art's four pilasters are right).
   Draw two facing half-stairs that rise toward the outer corners.
   Sources: [Following Hadrian](https://followinghadrianphotography.com/2026/02/03/hegra/),
   [Hegra Conservation Project](https://hegraconservation.com/glossary/proto-hegra-type-1-tomb/).
3. `elephant_rock.png`: reads as a square gateway. The rock is known for the shape of an elephant
   ([Wikipedia](https://en.wikipedia.org/wiki/Elephant_Rock_(Saudi_Arabia))). Give it a rounded body and a
   separate trunk reaching the ground (reviewer judgement on the art).

## SHOULD fix (reviewer judgement)

4. The landmarks are flat fills (6 to 11 colours including transparency) and look much plainer than the
   textured Act 1 crate and toolbox in `act1-3x.png`, and plainer than the dhow. Add rock texture and shading
   while redrawing items 1 to 3; bring `hejaz_railway.png` to the same finish.
5. `cargo_hold` upgrade: on the boat it reads as a red-roofed market stall, while its icon is a chest.
   A hatch with crates or sacks would read as cargo and match the icon.

## Passes

| Group | Result |
|---|---|
| 16 dhow masks | All distinct; each upgrade appears in exactly the expected masks; hull stays in place; no clipping |
| Harbour day and dusk | Same geometry, clearly different light; no seams seen |
| Guide signs, upgrade icons | Recognisable at phone size in the preview; no likeness of a person |

## Notes for wiring (#481, #482)

- Opaque pixels of every dhow frame end at y=128 of 144, although the anchor is `ground`. Set the waterline
  in the layout JSON with that 16 px margin in mind.
- The navigation light looks the same by day and at dusk. Any glow has to come from the scene.
- The added sail hangs from a post that stands on the cabin roof. Readable, but check it at game scale.
- The inland markers sit in the sky over the harbour in the preview. The real scene needs ground for them.

## Still open

- **Gameplay re-review:** not done. #481 and #482 are both `blocked` on the board, so no coast scene or
  build bench exists. Run it at 1280x720, 1024x768 and 390x844 on the wiring commit.
- **External art approval:** `chatgpt-art-director` authored this commit, so it cannot be the independent
  reviewer of it. Executive Brain needs to assign a reviewer that did not author the art.
