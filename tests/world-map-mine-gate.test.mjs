/**
 * Card #200 (QA57-B1): chain_repair -> "The Bridge That Broke" must be able
 * to reach the Copper Mine, and lock messages must speak to a child.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  WORLD_LOCATIONS,
  isLocationUnlocked,
  describeLock,
} from '../src/renderer/game/data/worldMapData.js';
import { isSceneUnlocked } from '../src/renderer/game/systems/sceneRegistry.js';
import QUESTS from '../src/renderer/game/data/quests.js';

const onBridge = {
  reputation: 15,
  completedQuests: ['chain_repair'],
  activeQuest: { id: 'bridge_collapse', stepIndex: 5 },
};

test('the mine opens for the bridge quest without the flat tire quest', () => {
  assert.equal(isLocationUnlocked('copper_mine', onBridge), true);
  assert.equal(isSceneUnlocked('CopperMineScene', onBridge), true);
});

test('the flat tire quest still opens the mine, and a new game does not', () => {
  const flat = { reputation: 15, completedQuests: ['flat_tire_repair'] };
  assert.equal(isLocationUnlocked('copper_mine', flat), true);
  assert.equal(isLocationUnlocked('copper_mine', {}), false);
  assert.equal(isSceneUnlocked('CopperMineScene', {}), false);
});

test('lock text names quests by title, never by id', () => {
  const states = [{}, { reputation: 100 }, onBridge];
  for (const loc of Object.values(WORLD_LOCATIONS)) {
    for (const state of states) {
      const text = describeLock(loc, state);
      for (const id of Object.keys(QUESTS)) {
        assert.ok(!text.includes(id), `${loc.id} shows raw id ${id}: ${text}`);
      }
    }
  }
  assert.equal(
    describeLock(WORLD_LOCATIONS.copper_mine, {}),
    'Abandoned Copper Mine is locked. Need 15 reputation (you have 0). '
      + `Finish "${QUESTS.flat_tire_repair.title}" or "${QUESTS.chain_repair.title}".`,
  );
  assert.equal(
    describeLock(WORLD_LOCATIONS.dry_wash, {}),
    `Dry Wash Bridge is locked. Start "${QUESTS.bridge_collapse.title}".`,
  );
});

test('lock text lists only what is still missing', () => {
  // Reputation met, quest not: no "Need 15 reputation (you have 15)".
  assert.doesNotMatch(
    describeLock(WORLD_LOCATIONS.copper_mine, { reputation: 15 }),
    /reputation/,
  );
  // Quest met, reputation not.
  assert.equal(
    describeLock(WORLD_LOCATIONS.salt_river, { reputation: 15, completedQuests: ['chain_repair'] }),
    'Salt River Basin is locked. Need 20 reputation (you have 15).',
  );
});

test('a padlock with its own hint still says it', () => {
  const loc = WORLD_LOCATIONS.andes_altiplano;
  assert.equal(describeLock(loc, {}), `${loc.name} is locked. ${loc.lockHint}`);
});
