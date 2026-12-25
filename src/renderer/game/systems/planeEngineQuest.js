/**
 * Airplane quest 5, the tired engine: thin air, less power. Full throttle is
 * not enough for the high pass, so after testing, the child makes a plan.
 */

import { enginePower } from './planeFlight.js';
import { definePlaneQuest } from './planeQuest.js';

const FULL = 4;

export default definePlaneQuest({
  id: 'engine',
  choices: ['more', 'less', 'same'],
  rightChoice: 'less',
  evidence: ['lowFull', 'highLow', 'highFull', 'planned'],
  controls: {
    place: { values: ['low', 'high'], start: 'low' },
    throttle: { min: 0, max: FULL, start: 2 },
  },
  solved: { place: 'high', throttle: FULL },
  failed: (result) => result.outcome !== 'enough',
  run(q) {
    const load = q.flags.light ? 'light' : 'full';
    const result = enginePower({ throttle: q.throttle, place: q.place, load });
    let line = 'some';
    if (q.place === 'low' && q.throttle === FULL) line = 'lowFull';
    else if (q.place === 'high' && q.throttle <= 1) line = 'highLow';
    else if (q.place === 'high' && result.outcome === 'enough') line = 'cleared';
    else if (q.place === 'high' && q.throttle === FULL) line = 'highFull';
    return { ...result, line, seen: ['lowFull', 'highLow', 'highFull'].includes(line) ? [line] : [] };
  },
  /** The plan opens once all three have been seen. */
  plan: {
    choices: ['lighter', 'push', 'wait'],
    rightChoice: 'lighter',
    ready: (q) => q.seen.lowFull && q.seen.highLow && q.seen.highFull && !q.seen.planned,
    /** What the right choice changes. A wrong one costs nothing. */
    apply: { controls: { place: 'high', throttle: FULL }, flags: { light: true }, seen: ['planned'] },
  },
});
