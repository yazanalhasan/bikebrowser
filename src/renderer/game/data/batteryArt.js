/**
 * Battery workshop art contract (Act 2 Build 2, series vs parallel).
 *
 * The two cells are generated with the Act 1 ComfyUI chain
 * (scripts/art/comfy_battery.py, picked by eye from 40 seeds, finished by
 * scripts/art/finish_battery_art.py, +/- marks painted by hand); the lamp states, station,
 * pack leads and clamps are hand-authored in Pillow (scripts/art/author_battery_quest.py). The finished module reuses the e-bike pack art
 * (`ebike_battery_pack`, owned by the e-bike art PR). Registered in
 * docs/act1-art-manifest.json with `slot` == `key` below and provenance in
 * docs/act2-battery-art.provenance.json. status 'reference' until the owner
 * curates them. A slot that is not registered (or not loaded) is absent:
 * `batteryArtKey()` returns null and the scene draws a stand-in instead.
 *
 * Style: docs/act1-art-style-guide.md. No text inside a sprite; the "+" and
 * "-" marks are plain symbols.
 */

import { ART } from '../../../game/assets/act1ArtRegistry.js';

export const BATTERY_ART_DIR = 'game/battery';

export const BATTERY_ART_SLOTS = Object.freeze([
  Object.freeze({ key: 'bat_cell_nmc', file: 'bat_cell_nmc.png', kind: 'prop', maxPx: 64, description: 'NMC cell lying on its side, blue wrap, flat - end at the left, button + end at the right.' }),
  Object.freeze({ key: 'bat_cell_lfp', file: 'bat_cell_lfp.png', kind: 'prop', maxPx: 64, description: 'LFP cell, same shape as the NMC cell with a green wrap.' }),
  Object.freeze({ key: 'bat_lamp_off', file: 'bat_lamp_off.png', kind: 'prop', maxPx: 96, description: 'Test lamp, dark.' }),
  Object.freeze({ key: 'bat_lamp_dim', file: 'bat_lamp_dim.png', kind: 'prop', maxPx: 96, description: 'Test lamp, dim glow.' }),
  Object.freeze({ key: 'bat_lamp_half', file: 'bat_lamp_half.png', kind: 'prop', maxPx: 96, description: 'Test lamp, half bright.' }),
  Object.freeze({ key: 'bat_lamp_bright', file: 'bat_lamp_bright.png', kind: 'prop', maxPx: 96, description: 'Test lamp, full brightness.' }),
  Object.freeze({ key: 'bat_lamp_glare', file: 'bat_lamp_glare.png', kind: 'prop', maxPx: 96, description: 'Test lamp, over-driven: white hot, wide halo.' }),
  Object.freeze({ key: 'bat_lead_pos', file: 'bat_lead_pos.png', kind: 'prop', maxPx: 40, description: 'Red insulated clip lead (+) for the pack output.' }),
  Object.freeze({ key: 'bat_lead_neg', file: 'bat_lead_neg.png', kind: 'prop', maxPx: 40, description: 'Charcoal-blue insulated clip lead (-) for the pack output.' }),
  Object.freeze({ key: 'bat_clamp_pos', file: 'bat_clamp_pos.png', kind: 'prop', maxPx: 32, description: 'Small red insulated clamp (+) drawn on every made connection.' }),
  Object.freeze({ key: 'bat_clamp_neg', file: 'bat_clamp_neg.png', kind: 'prop', maxPx: 32, description: 'Small charcoal-blue insulated clamp (-) drawn on every made connection.' }),
  Object.freeze({ key: 'bat_station', file: 'bat_station.png', kind: 'prop', maxPx: 140, description: "Garage battery station: a bench with a cell rack, a tall +/- faceplate, a glowing lamp and a hanging battery sign." }),
]);

export const BATTERY_ART_BY_KEY = Object.freeze(
  Object.fromEntries(BATTERY_ART_SLOTS.map((s) => [s.key, s])),
);

/** The texture key for a slot, or null when the art is not registered (or not loaded in `scene`). */
export function batteryArtKey(key, scene = null) {
  const textureKey = ART?.[key];
  if (!textureKey) return null;
  if (scene && !scene.textures?.exists?.(textureKey)) return null;
  return textureKey;
}

/** The lamp frame for a loadTest() level. */
export function lampSlotFor(level) {
  return { off: 'bat_lamp_off', dim: 'bat_lamp_dim', half: 'bat_lamp_half', bright: 'bat_lamp_bright', glare: 'bat_lamp_glare' }[level] || 'bat_lamp_off';
}
