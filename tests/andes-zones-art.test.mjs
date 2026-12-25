/** Andes landmark zone backdrops (card #270): contract, provenance, manifest, registry. */
import { checkArtSet } from './helpers/artSetChecks.mjs';
import { ANDES_ZONES_ART_SLOTS } from '../src/renderer/game/data/andesZonesArt.js';

checkArtSet({
  name: 'andes-zones', slots: ANDES_ZONES_ART_SLOTS, dir: 'game/andes-zones', prefix: 'andesZones', minSlots: 3,
  provenance: 'docs/andes-zones-art.provenance.json', gates: null,
});
