import test from 'node:test';
import assert from 'node:assert/strict';
import SHOP_ITEMS, { purchaseGrant } from '../src/renderer/game/data/shop.js';
import ITEMS from '../src/renderer/game/data/items.js';

test('an Extra Patch Kit goes in the toolbox, every time (#163)', () => {
  const once = purchaseGrant({ inventory: ['patch_kit'], upgrades: [] }, 'extra_patch_kit');
  assert.deepEqual(once, { inventory: ['patch_kit', 'patch_kit'] });
  assert.deepEqual(purchaseGrant(once, 'extra_patch_kit').inventory, ['patch_kit', 'patch_kit', 'patch_kit']);
});

test('every consumable in the shop hands over a real item', () => {
  for (const item of SHOP_ITEMS.filter((i) => i.type === 'consumable')) {
    assert.ok(ITEMS[item.grants], `${item.id} grants nothing`);
  }
});

test('an upgrade is still recorded as an upgrade', () => {
  assert.deepEqual(purchaseGrant({ upgrades: ['tool_rack'] }, 'repair_stand'), { upgrades: ['tool_rack', 'repair_stand'] });
});
