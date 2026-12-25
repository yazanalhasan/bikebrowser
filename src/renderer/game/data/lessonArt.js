/**
 * Act 2 lesson-part art contract (card #191: model cell, sensor fault, heat joint).
 *
 * Hand-authored in Pillow by scripts/art/author_lesson_parts.py (deterministic, no model, no GPU).
 * Registered in docs/act1-art-manifest.json with `slot` == `key` below and provenance in
 * docs/act2-lesson-parts-art.provenance.json; status 'reference' until the owner curates them.
 * Texture keys are `lessons.<slot>` (see ART). A slot that is not registered (or not loaded) is absent:
 * `lessonArtKey()` returns null and the scene draws its procedural stand-in instead.
 *
 * Style: docs/act1-art-style-guide.md. No text inside a sprite; "+" and "-" on the ions are plain symbols.
 * Values are unitless; nothing here is a dose, a recipe or medical advice.
 */

import { ART } from '../../../game/assets/act1ArtRegistry.js';

export const LESSON_ART_DIR = 'game/lessons';

export const LESSON_ART_SLOTS = Object.freeze([
  Object.freeze({ key: 'lesson_cell_jar', file: 'lesson_cell_jar.png', kind: 'prop', anchor: 'ground', maxPx: 128, description: "Model cell jar: clear glass, teal electrolyte, copper electrode left, zinc-grey electrode right, brass terminal caps." }),
  Object.freeze({ key: 'lesson_ion_pos', file: 'lesson_ion_pos.png', kind: 'prop', anchor: 'icon', maxPx: 16, description: "Positive ion marker (warm orange ball with a plain plus)." }),
  Object.freeze({ key: 'lesson_ion_neg', file: 'lesson_ion_neg.png', kind: 'prop', anchor: 'icon', maxPx: 16, description: "Negative ion marker (blue ball with a plain minus)." }),
  Object.freeze({ key: 'lesson_wire_gap', file: 'lesson_wire_gap.png', kind: 'prop', anchor: 'icon', maxPx: 112, description: "Red insulated wire with a visible air gap between two bare copper tips (open loop)." }),
  Object.freeze({ key: 'lesson_wire_closed', file: 'lesson_wire_closed.png', kind: 'prop', anchor: 'icon', maxPx: 112, description: "The same wire closed: bare tips joined by a steel crimp sleeve (closed loop)." }),
  Object.freeze({ key: 'lesson_meter', file: 'lesson_meter.png', kind: 'prop', anchor: 'icon', maxPx: 72, description: "Round current meter face with a green/amber/red scale, no needle (the needle is its own sprite, pivot at the left end)." }),
  Object.freeze({ key: 'lesson_meter_needle', file: 'lesson_meter_needle.png', kind: 'prop', anchor: 'icon', maxPx: 40, description: "Meter needle: red pointer with a dark pivot cap at its left end; rotate about the pivot." }),
  Object.freeze({ key: 'lesson_bar_copper', file: 'lesson_bar_copper.png', kind: 'prop', anchor: 'icon', maxPx: 88, description: "Copper bar sample (conductor), 3/4 view." }),
  Object.freeze({ key: 'lesson_bar_plastic', file: 'lesson_bar_plastic.png', kind: 'prop', anchor: 'icon', maxPx: 88, description: "Teal plastic bar sample (insulator), same size as the copper bar." }),
  Object.freeze({ key: 'lesson_pedal_sensor', file: 'lesson_pedal_sensor.png', kind: 'prop', anchor: 'icon', maxPx: 112, description: "Chain-ring disc with brass magnet studs, sensor puck and cable, blue plug seated in its socket." }),
  Object.freeze({ key: 'lesson_pedal_sensor_unplugged', file: 'lesson_pedal_sensor_unplugged.png', kind: 'prop', anchor: 'icon', maxPx: 112, description: "Same, plug pulled out: bare pins and a visible gap to an empty socket." }),
  Object.freeze({ key: 'lesson_controller', file: 'lesson_controller.png', kind: 'prop', anchor: 'icon', maxPx: 96, description: "Motor controller box: finned top, three connectors, green status light." }),
  Object.freeze({ key: 'lesson_controller_fault', file: 'lesson_controller_fault.png', kind: 'prop', anchor: 'icon', maxPx: 96, description: "Same box with a red status light, a plain warning triangle and a heat stain." }),
  Object.freeze({ key: 'lesson_gauge_full', file: 'lesson_gauge_full.png', kind: 'prop', anchor: 'icon', maxPx: 80, description: "Battery gauge showing five full green bars (a full gauge)." }),
  Object.freeze({ key: 'lesson_cue_silent', file: 'lesson_cue_silent.png', kind: 'prop', anchor: 'icon', maxPx: 64, description: "Round badge with a crossed-out speaker (silent motor cue)." }),
  Object.freeze({ key: 'lesson_motor_hub', file: 'lesson_motor_hub.png', kind: 'prop', anchor: 'icon', maxPx: 72, description: "Hub motor seen from the side: steel shell, copper coil ring, axle." }),
  Object.freeze({ key: 'lesson_strip_flat', file: 'lesson_strip_flat.png', kind: 'prop', anchor: 'icon', maxPx: 128, description: "Two joined metal strips, brass-toned on top and steel-toned below, flat and cool." }),
  Object.freeze({ key: 'lesson_strip_bowed', file: 'lesson_strip_bowed.png', kind: 'prop', anchor: 'icon', maxPx: 128, description: "The same strip heated: it bows because the top layer expanded more." }),
  Object.freeze({ key: 'lesson_mount_rigid', file: 'lesson_mount_rigid.png', kind: 'prop', anchor: 'icon', maxPx: 128, description: "Mounting bar with both bolts tight (a rigid mount)." }),
  Object.freeze({ key: 'lesson_mount_slotted', file: 'lesson_mount_slotted.png', kind: 'prop', anchor: 'icon', maxPx: 128, description: "Mounting bar with one bolt tight and the other riding in a long slot (a mount that allows movement)." }),
  Object.freeze({ key: 'lesson_burner', file: 'lesson_burner.png', kind: 'prop', anchor: 'ground', maxPx: 100, description: "Burner with a lit flame, used as the heat source on the thermal rig." }),
]);

export const LESSON_ART_BY_KEY = Object.freeze(
  Object.fromEntries(LESSON_ART_SLOTS.map((s) => [s.key, s])),
);

/** The texture key for a slot, or null when the art is not registered (or not loaded in `scene`). */
export function lessonArtKey(key, scene = null) {
  const textureKey = ART?.[key];
  if (!textureKey) return null;
  if (scene && !scene.textures?.exists?.(textureKey)) return null;
  return textureKey;
}

/** Sensor sprite for the pedal-sensor lesson: plugged in or pulled out. */
export function pedalSensorSlot(connected) {
  return connected ? 'lesson_pedal_sensor' : 'lesson_pedal_sensor_unplugged';
}

/** Controller sprite: normal or fault. */
export function controllerSlot(fault) {
  return fault ? 'lesson_controller_fault' : 'lesson_controller';
}

/** Thermal strip sprite: flat (cool) or bowed (hot, unequal expansion). */
export function stripSlot(bowed) {
  return bowed ? 'lesson_strip_bowed' : 'lesson_strip_flat';
}

/** Mount sprite for the thermal rig. */
export function mountSlot(slotted) {
  return slotted ? 'lesson_mount_slotted' : 'lesson_mount_rigid';
}
