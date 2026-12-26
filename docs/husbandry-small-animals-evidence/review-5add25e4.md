# Independent review: card #450 (PR #105), corrected cat facing

- Candidate: `art/husbandry-small-animals@5add25e4dc4c4df64ba4cba31542ab789c1e18ab`
- Art author: chatgpt-art-director. Reviewer: bikebrowser-lead (did not author the art).
- Date: 2026-12-25
- **Verdict: pass for the #442 facing fix only. Superseded: do not advance this SHA.**
- This is not an art approval and not a P2 audit.

## Checked on the exact SHA

| Check | Result |
|---|---|
| Walking cat is a pixel-exact mirror of `b29f49dc`, still 39x25, faces right | yes |
| Three committed composites (desktop, tablet, phone), viewed | both cat frames face right |
| Sprites at 1x and 3x (own sheets) | facing reads clearly |
| Husbandry registry, Act 1 registry and declared-scenes tests | 16 pass, 0 fail |
| `node scripts/generate-act1-art-registry.mjs` | no change apart from line endings |

## Why it does not advance

`3dd5fbf9` replaces both cat sprites. Its review (`review-3dd5fbf9.md`, card #548) is
changes_requested, and card #725 carries the repaint in the Act 1 style.

## Gaps

- No test checks which way a cat faces. The SHA-256 check only catches a changed file.
- The wired-in review in live scenes (card #342) is still outstanding.
- No browser suite was run: no code or art changed.
