/**
 * Compatibility shim. The Act 2 biology lab operations now live in the
 * single carry-forward Biology Workbench (./biologyWorkbench.js, arc.md
 * sections 4 and 8). Kept so earlier imports keep working.
 */
export {
  ACT2_BIOLOGY_LAB_ACTIONS,
  WORKBENCH_PARAMETERS,
  getWorkbenchParameters,
  getInitialWorkbenchSettings,
  getOptimalWorkbenchSettings,
  evaluateWorkbenchParameters,
  isAct2BiologyLabAvailable,
  getAct2BiologyLabActionForStep,
  runAct2BiologyLabAction,
  runWorkbenchStepAndAdvance,
} from './biologyWorkbench.js';
