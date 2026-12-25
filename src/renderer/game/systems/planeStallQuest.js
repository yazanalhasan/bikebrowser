/**
 * Airplane quest 2, the stall: too much nose angle and the wing stops
 * lifting. The child also has to lower the nose again to recover.
 */

import { noseAngle, STALL_FROM } from './planeFlight.js';
import { definePlaneQuest } from './planeQuest.js';

const LINE = { slow_climb: 'slow', climb: 'better', stall: 'stalled' };

export default definePlaneQuest({
  id: 'stall',
  choices: ['faster', 'stall'],
  rightChoice: 'stall',
  evidence: ['slow', 'better', 'stalled', 'recovered'],
  controls: { angle: { min: 0, max: 6, start: 1 } },
  solved: { angle: 2 },
  failed: (result) => result.stalled,
  run(q) {
    const result = noseAngle({ angle: q.angle });
    const line = LINE[result.outcome];
    return { ...result, line, seen: [line], flags: { stalled: result.stalled } };
  },
  /** Lowering the nose after a stall is the recovery. */
  onSet(q) {
    if (!q.flags.stalled || q.angle >= STALL_FROM) return null;
    return { line: 'recovered', seen: ['recovered'], flags: { stalled: false } };
  },
});
