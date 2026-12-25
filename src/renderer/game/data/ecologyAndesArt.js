/**
 * Act 2 Altiplano ecology art contract (card #192): five species and the field kit.
 *
 * Species (vicuna, llama, mountain viscacha, Andean flamingo, queñua tree) are generated with the Act 1 ComfyUI chain
 * (scripts/art/comfy_andes_species.py, picked by eye from 12-14 seeds each) and finished by
 * scripts/art/author_andes_eco.py (species-accuracy recolours). The field recorder and the soil moisture sensor are
 * authored in Pillow by the same script. Registered in docs/act1-art-manifest.json with `slot` == `key` below and
 * provenance in docs/act2-eco-altiplano-art.provenance.json; status 'reference' until the owner curates them.
 * Texture keys are `ecologyAndes.<slot>` (see ART). A slot that is not registered (or not loaded) is absent:
 * `ecologyAndesArtKey()` returns null and the scene draws its procedural stand-in.
 *
 * Style: docs/act1-art-style-guide.md. No text in any sprite, no people. Animals stand on their feet (ground anchor).
 * Nothing here is a dose, recipe or medical content.
 */

import { ART } from '../../../game/assets/act1ArtRegistry.js';

export const ECOLOGY_ANDES_ART_DIR = 'game/ecology-andes';

export const ECOLOGY_ANDES_ART_SLOTS = Object.freeze([
  Object.freeze({ key: 'andes_vicuna', file: 'andes_vicuna.png', kind: 'species', anchor: 'ground', maxPx: 64, species: 'Vicugna vicugna', description: 'Vicuna: slender wild camelid, sandy coat, white chest bib, faces right.' }),
  Object.freeze({ key: 'andes_llama', file: 'andes_llama.png', kind: 'species', anchor: 'ground', maxPx: 64, species: 'Lama glama', description: 'Llama: woolly camelid, banana ears, cream chest, faces right.' }),
  Object.freeze({ key: 'andes_viscacha', file: 'andes_viscacha.png', kind: 'species', anchor: 'ground', maxPx: 48, species: 'Lagidium (mountain viscacha)', description: 'Mountain viscacha sitting on its boulder: rabbit-like rock rodent with the long bushy up-curved tail (dark tip) at the right.' }),
  Object.freeze({ key: 'andes_flamingo', file: 'andes_flamingo.png', kind: 'species', anchor: 'ground', maxPx: 64, species: 'Phoenicoparrus andinus', description: 'Andean flamingo: pale pink body, black wing edge, yellow legs, S-curved neck.' }),
  Object.freeze({ key: 'andes_quenua', file: 'andes_quenua.png', kind: 'species', anchor: 'ground', maxPx: 96, species: 'Polylepis (queñua)', description: 'Queñua tree: twisted trunk with peeling red bark, blue-green crown.' }),
  Object.freeze({ key: 'andes_field_recorder', file: 'andes_field_recorder.png', kind: 'kit', anchor: 'icon', maxPx: 56, species: null, description: "Jamilla's field recorder: olive rugged logger, screen with a logged trace, two dials, record button, probe lead, wrist loop." }),
  Object.freeze({ key: 'andes_soil_sensor', file: 'andes_soil_sensor.png', kind: 'kit', anchor: 'ground', maxPx: 60, species: null, description: 'Soil moisture sensor: two steel prongs in a soil mound, blue body with a three-cell level bar and a status lamp.' }),
]);

export const ECOLOGY_ANDES_ART_BY_KEY = Object.freeze(
  Object.fromEntries(ECOLOGY_ANDES_ART_SLOTS.map((s) => [s.key, s])),
);

/** The texture key for a slot, or null when the art is not registered (or not loaded in `scene`). */
export function ecologyAndesArtKey(key, scene = null) {
  const textureKey = ART?.[key];
  if (!textureKey) return null;
  if (scene && !scene.textures?.exists?.(textureKey)) return null;
  return textureKey;
}
