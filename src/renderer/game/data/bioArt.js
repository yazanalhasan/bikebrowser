/**
 * Biology Workbench art contract (Act 2, Stage 2 instruments), card #193.
 *
 * One instrument set per Stage 2 quest in data/quests.js:
 *   extract_dna            -> bio_extract_rack, bio_extract_column, bio_dna_strand
 *   understand_expression  -> bio_dna_strand, bio_rna_strand, bio_protein, bio_reader_machine
 *   engineer_bacteria      -> bio_dish, bio_dish_engineered, bio_plasmid, bio_flask, bio_incubator
 *   bio_battery_integration-> bio_cell_jar, bio_meter
 * plus the shared `bio_bench` (instrument rail + five slot pads).
 *
 * All sprites are hand-authored in Pillow (scripts/art/author_bio_instruments.py: deterministic, no
 * model, no GPU), registered in docs/act1-art-manifest.json with `slot` == `key` below and provenance in
 * docs/act2-bio-instruments-art.provenance.json. status 'reference' until the owner curates them.
 * A slot that is not registered (or not loaded) is absent: `bioArtKey()` returns null and the scene
 * draws its procedural stand-in. Instruments only: no text, no compound names, no doses (UTM pattern:
 * a real instrument made visual).
 *
 * Style: docs/act1-art-style-guide.md.
 */

import { ART } from '../../../game/assets/act1ArtRegistry.js';

export const BIO_ART_DIR = 'game/bioworkbench';

export const BIO_ART_SLOTS = Object.freeze([
  Object.freeze({ key: 'bio_bench', file: 'bio_bench.png', kind: 'prop', maxPx: 200, quest: 'all', description: 'Workbench: back instrument rail and five round slot pads on a wooden top, drawer below.' }),
  Object.freeze({ key: 'bio_extract_rack', file: 'bio_extract_rack.png', kind: 'prop', maxPx: 96, quest: 'extract_dna', description: 'Wooden rack with three capped tubes: a green sample, a cloudy sample with a white strand, an amber sample.' }),
  Object.freeze({ key: 'bio_extract_column', file: 'bio_extract_column.png', kind: 'prop', maxPx: 64, quest: 'extract_dna', description: 'Filter column in a collection tube, white filter disc, one drip.' }),
  Object.freeze({ key: 'bio_dna_strand', file: 'bio_dna_strand.png', kind: 'prop', maxPx: 64, quest: 'extract_dna, understand_expression', description: 'DNA double helix, pink and blue backbones, cream rungs.' }),
  Object.freeze({ key: 'bio_rna_strand', file: 'bio_rna_strand.png', kind: 'prop', maxPx: 64, quest: 'understand_expression', description: 'Single green RNA strand with four coloured base stubs.' }),
  Object.freeze({ key: 'bio_protein', file: 'bio_protein.png', kind: 'prop', maxPx: 64, quest: 'understand_expression', description: 'Folded protein chain: a looping string of warm beads.' }),
  Object.freeze({ key: 'bio_reader_machine', file: 'bio_reader_machine.png', kind: 'prop', maxPx: 120, quest: 'understand_expression', description: 'Two-part reader machine: strand in on the left, bead chain out on the right, three stage lights.' }),
  Object.freeze({ key: 'bio_dish', file: 'bio_dish.png', kind: 'prop', maxPx: 64, quest: 'engineer_bacteria', description: 'Culture dish, plain cream colonies on agar.' }),
  Object.freeze({ key: 'bio_dish_engineered', file: 'bio_dish_engineered.png', kind: 'prop', maxPx: 64, quest: 'engineer_bacteria', description: 'Culture dish, green colonies (the engineered strain).' }),
  Object.freeze({ key: 'bio_plasmid', file: 'bio_plasmid.png', kind: 'prop', maxPx: 48, quest: 'engineer_bacteria', description: 'Plasmid ring: blue loop, green inserted segment, red marker bead.' }),
  Object.freeze({ key: 'bio_flask', file: 'bio_flask.png', kind: 'prop', maxPx: 64, quest: 'engineer_bacteria', description: 'Culture flask with cotton plug and green culture.' }),
  Object.freeze({ key: 'bio_incubator', file: 'bio_incubator.png', kind: 'prop', maxPx: 100, quest: 'engineer_bacteria', description: 'Warm incubator box: glass door, two shelves of dishes, dial and lamp.' }),
  Object.freeze({ key: 'bio_cell_jar', file: 'bio_cell_jar.png', kind: 'prop', maxPx: 96, quest: 'bio_battery_integration', description: 'Bio-cell: jar of nutrient liquid, dark electrode with green microbe film, brass electrode, + / - leads.' }),
  Object.freeze({ key: 'bio_meter', file: 'bio_meter.png', kind: 'prop', maxPx: 56, quest: 'bio_battery_integration', description: 'Round current meter on a stand: ticks and needle only, no digits.' }),
]);

export const BIO_ART_BY_KEY = Object.freeze(
  Object.fromEntries(BIO_ART_SLOTS.map((s) => [s.key, s])),
);

/** The texture key for a slot, or null when the art is not registered (or not loaded in `scene`). */
export function bioArtKey(key, scene = null) {
  const textureKey = ART?.[key];
  if (!textureKey) return null;
  if (scene && !scene.textures?.exists?.(textureKey)) return null;
  return textureKey;
}
