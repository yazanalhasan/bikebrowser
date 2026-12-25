/**
 * Sound cues for the Act 2 workshops (e-bike bench, battery workshop).
 *
 * The scenes name what happened; this table names the sound. Pure: no Phaser
 * import. A scene with no audio manager (not unlocked yet) stays silent.
 */

export const ACT2_CUES = Object.freeze({
  open: 'ui_panel_open',
  close: 'ui_panel_close',
  tap: 'ui_tap',
  partFit: 'ratchet_click',
  leadClip: 'battery_lead_clip',
  motorSpin: 'ebike_motor_whirr',
  pass: 'ui_success',
  fail: 'ui_error',
  proven: 'reward_stinger',
});

/** Battery faults that deserve a warning sound. A lead not yet attached is not one. */
const WIRING_FAULTS = new Set([
  'leads_touching', 'cell_shorted', 'closed_loop', 'reversed', 'parallel_reversed', 'parallel_mismatch', 'leads_swapped',
]);

export function cue(scene, name) {
  const audio = scene?.registry?.get?.('audioManager');
  const key = ACT2_CUES[name];
  if (!audio || !key) return;
  if (name === 'proven') audio.playStinger?.(key);
  else audio.playSfx?.(key);
}

/** Fetch and decode ahead, so the first press of a control is heard on time. */
export function preloadCues(scene) {
  scene?.registry?.get?.('audioManager')?.preloadKeys?.(Object.values(ACT2_CUES));
}

/**
 * Warn once when a wiring fault appears, not on every redraw.
 * Returns the fault codes now present; pass them back in next time.
 */
export function newFault(scene, seen, analysis) {
  const now = (analysis?.issues || []).map((i) => i.code).filter((c) => WIRING_FAULTS.has(c));
  if (now.some((c) => !(seen || []).includes(c))) cue(scene, 'fail');
  return now;
}
