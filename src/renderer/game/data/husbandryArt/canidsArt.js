/**
 * Husbandry sprites, group 'canids' (card #337). Painted frames maintained by scripts/art/paint_canids.py.
 * Texture keys are `husbandry.<slot>` (src/game/assets/act1ArtRegistry.js). A slot that is not registered or not loaded
 * is absent: `husbandryArtKey()` returns null and the scene draws its procedural stand-in. Status 'reference' until the owner curates.
 * Dogs face LEFT, silver fox faces RIGHT. Use registry facing for travel. No text, no people.
 */

export const HUSBANDRY_CANIDS_DIR = 'game/husbandry/canids';

export const HUSBANDRY_CANIDS_SLOTS = Object.freeze([
  Object.freeze({ key: 'dog_sled_idle', file: 'dog_sled_idle.png', animal: 'dog_sled', frame: 'idle', kind: 'prop', anchor: 'ground', maxPx: 128 }),
  Object.freeze({ key: 'dog_sled_action', file: 'dog_sled_action.png', animal: 'dog_sled', frame: 'action', kind: 'prop', anchor: 'ground', maxPx: 128 }),
  Object.freeze({ key: 'dog_wool_idle', file: 'dog_wool_idle.png', animal: 'dog_wool', frame: 'idle', kind: 'prop', anchor: 'ground', maxPx: 128 }),
  Object.freeze({ key: 'dog_wool_action', file: 'dog_wool_action.png', animal: 'dog_wool', frame: 'action', kind: 'prop', anchor: 'ground', maxPx: 128 }),
  Object.freeze({ key: 'dog_mastiff_idle', file: 'dog_mastiff_idle.png', animal: 'dog_mastiff', frame: 'idle', kind: 'prop', anchor: 'ground', maxPx: 128 }),
  Object.freeze({ key: 'dog_mastiff_action', file: 'dog_mastiff_action.png', animal: 'dog_mastiff', frame: 'action', kind: 'prop', anchor: 'ground', maxPx: 128 }),
  Object.freeze({ key: 'dog_swahili_idle', file: 'dog_swahili_idle.png', animal: 'dog_swahili', frame: 'idle', kind: 'prop', anchor: 'ground', maxPx: 128 }),
  Object.freeze({ key: 'dog_swahili_action', file: 'dog_swahili_action.png', animal: 'dog_swahili', frame: 'action', kind: 'prop', anchor: 'ground', maxPx: 128 }),
  Object.freeze({ key: 'fox_silver_idle', file: 'fox_silver_idle.png', animal: 'fox_silver', frame: 'idle', kind: 'prop', anchor: 'ground', maxPx: 128 }),
  Object.freeze({ key: 'fox_silver_action', file: 'fox_silver_action.png', animal: 'fox_silver', frame: 'action', kind: 'prop', anchor: 'ground', maxPx: 128 }),
]);

export const SLOTS = HUSBANDRY_CANIDS_SLOTS;
export const GROUP = 'canids';
