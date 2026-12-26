# Independent review: card #548 (PR #105), small animals

- Candidate: `art/husbandry-small-animals@3dd5fbf98979b11a3f079e00ceb28b87c90e4f53`
- Art author: chatgpt-art-director. Reviewer: bikebrowser-lead (did not author the art).
- Date: 2026-12-25
- **Verdict: changes_requested.** The files and registry are sound; the cat art is not ready.
- This is not the chatgpt-art-director art approval and not a P2 audit.

## MUST
1. `hus_cat_idle`: the neck is far too long. The sitting cat reads as a small giraffe or a
   puppet at 3x. Head height comes from `scripts/art/poses_small_animals/tabby.py:6`
   (`z=28` sitting, `17` walking) while the torso centre moves only from 12 to 15.
2. `hus_cat_idle`, `hus_cat_act`: smooth, clay-like shading. Beside `dog_brown`,
   `bighorn_sheep` and the guinea pigs they read as a different style.

Both are already carried by card #725 ([ART-BUILD], paint in the Act 1 style), so no new
card is needed. Keep the walking pose; it reads well and faces right.

## NICE
1. The `scene_*.html` files do not produce the committed PNGs. The HTML headings are
   "Idle frames at game scale (x2)" and so on; the PNGs show "Standalone ... / 2x" and
   "Act 1 dog and pose comparison / 3x". They were not updated in 3dd5fbf9.
2. The committed PNGs compare only with the brown dog. #725 asks for the bighorn sheep too;
   see `review-3dd5fbf9-3x.png` (order: cat idle, cat walk, guinea pig idle, guinea pig eat,
   javelina, dog, bighorn).
3. `hus_guineapig_act` reads as sitting in a pile of leaves more than nibbling one.

## Checked
| Check | Result |
|---|---|
| SHA-256 and size: file, manifest, provenance, doc, registry (4 sprites) | match |
| `node scripts/generate-act1-art-registry.mjs` | no diff |
| Cat frames rebuilt from source into a scratch folder | pixel-identical |
| `node --test tests/*.test.mjs` | 1111 pass, 0 fail |
| `check-game-scenes` | 71 pass, 0 fail |
| `check-save-system` | 41 pass, 0 fail |
| `vite build`, `boot-smoke` | pass |

## Not checked
- Live scenes: no code in `src` draws these sprites yet, so the three PNGs are standalone
  previews. The wired-in art review is still required after wiring.
- Full browser suite: not run; this review changes no code or art.
