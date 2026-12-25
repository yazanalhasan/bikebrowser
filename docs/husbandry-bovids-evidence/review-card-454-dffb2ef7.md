# Independent review: card #454 (PR #107, bovids)

- Verdict: **changes_requested**
- Reviewed SHA: `dffb2ef7b2bfe207f854d8abd6f7034f9bb2c333`, exported with `git archive` to a scratch folder
- Reviewer: `bikebrowser-lead` (an author of none of the reviewed art commits in this run)
- This is not an art approval, a P2 PASS or a P3 verdict.
- **Superseded:** the branch and `origin` are at `132b0ce65b40c2e906befe012de6a87c6d2013c7`, which replaces the six PNGs. That revision is card #551 and is not judged here.

## Registry and files: pass

- `node --test tests/husbandry-art-registry.test.mjs`: 5/5.
- `node scripts/generate-act1-art-registry.mjs` reproduces the committed `act1ArtRegistry.js` (line endings ignored).
- All six PNG sha256 values match both the provenance JSON and `docs/husbandry-bovids-art.md`.
- Sizes: buffalo 70x59 / 70x59, zebu 65x57 / 65x57, cattle 70x64 / 70x59 (idle / action). No partial-alpha pixels.

## Visual, viewed at 1x and 3x

Confirmed from the card: zebu and buffalo keep the same scale in both frames; buffalo horns and red marking are identical in both frames.

MUST

1. `hus_cattle_act` does not read as grazing. The head stays at chest height, well above the grass patch. The slot contract (`src/renderer/game/data/husbandryBovidsArt.js:17`) says "Cattle grazing on a grass patch".
2. The buffalo halter does not read as a halter. It is a straight vertical red bar with a dotted tail over one side of the face, with no band around muzzle or head. `husbandryBovidsArt.js:20` says "simple red rope halter with the rope hanging".
3. The zebu hump reads as a flat orange polygon pasted on the back. Its colour and hard facet edge do not match the body shading.

NICE

- The zebu shows no visible horns.
- `hus_cattle_idle` has a broken, speckled outline on the legs and belly; its coat patches also differ from the action frame.

## Evidence gaps

- `animals_phone_390x844.png` shows only the dog and buffalo at 3x; cattle and zebu at 3x are off the page.
- The three viewport images are standalone composites, not the running game. Nothing under `src/renderer/game/scenes` uses these slots, so the wired-in art review (RULEBOOK section 8) is still to come.
- The author of `dffb2ef7` is `chatgpt-art-director`, which is also the required art reviewer. Its own review of this work would not be independent.

## Not run

Full unit suite, `vite build`, boot smoke, browser suites (no runtime use of these sprites to drive), and the push checks the card mentions.
