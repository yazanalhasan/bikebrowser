/**
 * Airplane quest 6, turning: a bigger stick move turns faster and costs
 * speed, and can stall a plane that is already slow.
 */

import { controlSurface } from './planeFlight.js';
import { definePlaneQuest } from './planeQuest.js';

export default definePlaneQuest({
  id: 'controls',
  choices: ['free', 'costs_speed', 'none'],
  rightChoice: 'costs_speed',
  evidence: ['small', 'neat', 'big', 'slowStall'],
  controls: {
    airspeed: { values: ['cruise', 'slow'], start: 'cruise' },
    deflection: { min: 1, max: 4, start: 1 },
  },
  solved: { airspeed: 'cruise', deflection: 2 },
  failed: (result) => result.stalled,
  run(q) {
    const result = controlSurface({ deflection: q.deflection, airspeed: q.airspeed });
    let line = 'slowTurn';
    if (result.stalled) line = 'slowStall';
    else if (q.airspeed === 'cruise') line = ['small', 'neat', 'big', 'big'][q.deflection - 1];
    return { ...result, line, seen: line === 'slowTurn' ? [] : [line] };
  },
});
