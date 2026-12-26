/**
 * Boat / dhow tradeoff model. Game units only, never real measurements.
 *
 * Four lessons, in play order:
 *   hull      a wider hull is steadier and slower
 *   sail      a bigger sail is faster until a gust tips the boat
 *   cargo     more cargo goes farther as trade, until the hull sits too low
 *   navigate  a current pushes the boat; aim upstream of the landing
 *
 * Pure. No Phaser.
 */

export const BOAT_QUEST_IDS = Object.freeze(['hull', 'sail', 'cargo', 'navigate']);

export const SETTING_MIN = 0;
export const SETTING_MAX = 10;

function clamp(value) {
  if (!Number.isFinite(value)) return null;
  return Math.min(SETTING_MAX, Math.max(SETTING_MIN, Math.round(value)));
}

export function hullResult(setting) {
  const s = clamp(setting);
  if (s === null) return null;
  return {
    stability: 20 + s * 7,
    speed: 90 - s * 6,
    outcome: s <= 3 ? 'tips' : s >= 8 ? 'slow' : 'steady',
  };
}

export function sailResult(setting) {
  const s = clamp(setting);
  if (s === null) return null;
  return {
    speed: 15 + s * 8,
    tipRisk: s <= 4 ? 10 : (s - 4) * 14,
    outcome: s <= 3 ? 'slow' : s >= 8 ? 'gust_tip' : 'good_pull',
  };
}

export function cargoResult(setting) {
  const s = clamp(setting);
  if (s === null) return null;
  return {
    range: s <= 6 ? 30 + s * 10 : 90 - (s - 6) * 18,
    freeboard: 90 - s * 8,
    outcome: s <= 2 ? 'light' : s >= 8 ? 'too_low' : 'useful',
  };
}

export function navigateResult(setting) {
  const s = clamp(setting);
  if (s === null) return null;
  // 0 = aim straight at the dock, 10 = aim far upstream. The current wins
  // unless the heading leans into it.
  const miss = Math.abs(s - 6);
  return {
    miss,
    outcome: miss <= 1 ? 'lands' : s < 6 ? 'downstream' : 'upstream',
  };
}

export const BOAT_QUESTS = Object.freeze({
  hull: Object.freeze({
    id: 'hull',
    title: 'Hull and balance',
    run: hullResult,
    needs: Object.freeze(['tips', 'steady', 'slow']),
    predictions: Object.freeze(['wider_steadier', 'wider_faster', 'width_same']),
    answer: 'wider_steadier',
    names: Object.freeze(['steady_slower', 'always_faster', 'no_change']),
    name: 'steady_slower',
  }),
  sail: Object.freeze({
    id: 'sail',
    title: 'Sail and push',
    run: sailResult,
    needs: Object.freeze(['slow', 'good_pull', 'gust_tip']),
    predictions: Object.freeze(['bigger_always', 'bigger_until_gust', 'smaller_faster']),
    answer: 'bigger_until_gust',
    names: Object.freeze(['tradeoff', 'biggest_best', 'no_wind']),
    name: 'tradeoff',
  }),
  cargo: Object.freeze({
    id: 'cargo',
    title: 'Cargo and range',
    run: cargoResult,
    needs: Object.freeze(['light', 'useful', 'too_low']),
    predictions: Object.freeze(['more_always', 'enough_then_low', 'empty_best']),
    answer: 'enough_then_low',
    names: Object.freeze(['load_tradeoff', 'fill_it', 'carry_nothing']),
    name: 'load_tradeoff',
  }),
  navigate: Object.freeze({
    id: 'navigate',
    title: 'Currents and heading',
    run: navigateResult,
    needs: Object.freeze(['downstream', 'lands', 'upstream']),
    predictions: Object.freeze(['aim_dock', 'aim_upstream', 'current_helps']),
    answer: 'aim_upstream',
    names: Object.freeze(['lead_the_current', 'point_at_dock', 'ignore_water']),
    name: 'lead_the_current',
  }),
});

export function getBoatQuest(id) {
  return BOAT_QUESTS[id] || null;
}
