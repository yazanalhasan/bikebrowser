/**
 * Airplane quest 4, boxy or sleek: a sleeker shape is faster and holds less.
 * The job is to get all the tea across before the rain.
 */

import { streamlining } from './planeFlight.js';
import { definePlaneQuest } from './planeQuest.js';

const LINE = { too_slow: 'boxy', too_small: 'sleek', good: 'fits' };

export default definePlaneQuest({
  id: 'drag',
  choices: ['same_room', 'less_room', 'slower'],
  rightChoice: 'less_room',
  evidence: ['boxy', 'sleek', 'fits'],
  controls: { shape: { min: 0, max: 4, start: 0 } },
  solved: { shape: 1 },
  failed: (result) => result.outcome !== 'good',
  run(q) {
    const result = streamlining({ shape: q.shape });
    const line = LINE[result.outcome];
    return { ...result, line, seen: [line] };
  },
});
