# Biology spine lesson data, stages 0 to 6 (card #515)

Data: `src/renderer/game/data/bioSpineLessons.js`. Check: `node --test tests/bio-spine-data.test.mjs`.
Nothing in the game reads it yet; the `biologyProgress` record (#650) is the intended reader.

| Stage | Lab bench | Gene modules (#371) | Pack quest kept beside it | Sources | Unverified |
|---|---|---|---|---|---|
| 0 Neighborhood | `life_needs` | none | none | 6 | S0-5 |
| 1 Andes | `alpine_microbes` | `slow_burner`, `repair_crew` | Andes Q3 | 6 | the survival curve (game rule) |
| 2 Anatolia | `protein_folding` | `fold_keeper` | Anatolia T3 | 4 | none |
| 3 Zagros | `water_retention` | `salt_shield` | Zagros 3.3 | 5 | S3-7, potassium note |
| 4 Arabia | `membrane_transport` | `gate_pumps` | Arabia 3.3 | 4 | none |
| 5 Swahili coast | `coral_reef` | `reef_partner` | Swahili 2.2 | 3 | S5-5, "for weeks" (game pacing), S5-6, S5-7, S5-8 |
| 6 Yunnan | `low_pressure_plant` | `thin_air_leaf`, `sun_pigment` | Yunnan 2.2 | 5 | runway inference, Sun Pigment's light shield |

Claim ids (S0-1 and so on) are those of `docs/bio-lab/FACTS.md` (#618, branch `docs/bio-lab-text`).
S6-8 and S6-9 are new here. They replace FACTS row S6-5 as the source for "red stuff that helps
protect it": the "protective phytochemicals" in He et al. 2013 protect the people who eat them.
Every source page was fetched again on 2026-12-25 and its `quote` was found in the page text
(the PubMed abstract S1-6 through the Europe PMC record of the same paper).

## Reconciliation

- **Lab benches (#617):** slider ids, metric, concept and predict question are copied from `labModules.js`
  on `feat/bio-lab-4-6` (e750144d), which is not merged. The last test compares them and is skipped
  until the file is present.
- **#183** (four Act 2 workbench quests) and **#189** (dose-response assay): no shared ids and no
  replaced content. Both stay as they are.
- **Region packs:** each pack's field quest asks a different question from its spine stage, so both are kept.
- **For #650:** the stage 4 answer holds only with the helper doors closed (`predictCondition`).
- **For #650:** stages 1 and 6 have two gene modules, each with its own lesson id, so the record needs
  `lessonIds` (a list) where the card says `lessonId`.
