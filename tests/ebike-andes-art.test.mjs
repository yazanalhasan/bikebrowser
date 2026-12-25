/** Andes e-bike upgrade icons (card #271): 4 upgrades x (available, installed, locked), 32x32. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkArtSet } from './helpers/artSetChecks.mjs';
import { EBIKE_ANDES_ART_SLOTS } from '../src/renderer/game/data/ebikeAndesArt.js';

checkArtSet({
  name: 'ebike-andes', slots: EBIKE_ANDES_ART_SLOTS, dir: 'game/ebike-andes', prefix: 'ebikeAndes', minSlots: 12,
  provenance: 'docs/ebike-andes-art.provenance.json', gates: 'docs/ebike-andes-art.gates.json',
});

test('ebike-andes: every upgrade has an installed and a locked state, all icons 32x32', () => {
  for (const u of ['suspension', 'cargo_rack', 'altitude_battery', 'spoke_reinforcement']) {
    for (const suffix of ['', '_installed', '_locked']) {
      const s = EBIKE_ANDES_ART_SLOTS.find((x) => x.key === `upgrade_${u}${suffix}`);
      assert.ok(s, `upgrade_${u}${suffix} missing`);
      assert.equal(s.maxPx, 32);
    }
  }
});
