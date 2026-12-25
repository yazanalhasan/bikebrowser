/**
 * Airplane quest 3, weight and balance: where the cargo sits decides how the
 * plane flies. Checked on the ground, so nothing can go wrong for real.
 */

import { cargoBalance } from './planeFlight.js';
import { definePlaneQuest } from './planeQuest.js';

const LINE = { nose_down: 'front', level: 'middle', pitch_up: 'back' };

export default definePlaneQuest({
  id: 'balance',
  choices: ['straight', 'tip_up', 'dive'],
  rightChoice: 'tip_up',
  evidence: ['front', 'back', 'middle'],
  controls: { position: { min: 0, max: 6, start: 3 } },
  solved: { position: 3 },
  failed: (result) => result.outcome !== 'level',
  run(q) {
    const result = cargoBalance({ position: q.position });
    const line = LINE[result.outcome];
    return { ...result, line, seen: [line] };
  },
});
