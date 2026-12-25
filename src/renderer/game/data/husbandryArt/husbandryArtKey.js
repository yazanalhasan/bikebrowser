/**
 * Lookup for the husbandry sprites (cards #336-#344). Texture keys are `husbandry.<slot>` (see act1ArtRegistry.js).
 * Returns the texture key, or null when the slot is not registered (or not loaded in `scene`): the caller then draws
 * its procedural stand-in, so a missing sprite can never break a scene.
 */
import { ART } from '../../../../game/assets/act1ArtRegistry.js';

export function husbandryArtKey(slot, scene = null) {
  const textureKey = ART?.[slot];
  if (!textureKey || !String(textureKey).startsWith('husbandry.')) return null;
  if (scene && !scene.textures?.exists?.(textureKey)) return null;
  return textureKey;
}
