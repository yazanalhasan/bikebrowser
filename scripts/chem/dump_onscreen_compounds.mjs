// Print the on-screen compound list as JSON, for
// scripts/chem/render_compound_structures.py. The data file is the source.
import { ONSCREEN_COMPOUNDS } from '../../src/renderer/game/data/pharmacodynamics.js';

process.stdout.write(`${JSON.stringify(
  ONSCREEN_COMPOUNDS.map(({ id, smiles, pubchemCid, formula }) => ({ id, smiles, pubchemCid, formula })),
  null, 2,
)}\n`);
