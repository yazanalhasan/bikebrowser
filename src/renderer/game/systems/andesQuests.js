/**
 * Mexico & Andes quest rules (boards #258 to #263). Pure state rules, no
 * Phaser and no dialog text. Everything lives in `state.andes`; a change
 * returns a new state.
 */

export function getAndesState(state) {
  const s = state?.andes;
  return {
    legendSeen: s?.legendSeen === true,
  };
}

export function withAndes(state, patch) {
  return { ...state, andes: { ...(state?.andes || {}), ...patch } };
}
