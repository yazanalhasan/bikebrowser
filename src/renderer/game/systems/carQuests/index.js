/** The car scenes in the order a child meets them. */
import cooling from './cooling.js';
import braking from './braking.js';
import suspension from './suspension.js';
import dream from './dream.js';
import stiffness from './stiffness.js';
import voltage from './voltage.js';
import aero from './aero.js';

export const CAR_SCENES = Object.freeze([cooling, braking, suspension, dream, stiffness, voltage, aero]);
