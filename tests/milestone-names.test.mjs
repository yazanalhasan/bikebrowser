/**
 * Milestone requirements name things the way the game names them.
 * The panel used to show ids with the underscores removed:
 * Finish "boat puzzle", Find multi tool (playtest 2026-12-24).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { describeCondition } from '../src/renderer/game/systems/milestoneText.js';
import MILESTONES, { MILESTONE_MAP } from '../src/renderer/game/data/milestones.js';
import QUESTS from '../src/renderer/game/data/quests.js';
import ITEMS, { itemName } from '../src/renderer/game/data/items.js';
import SHOP_ITEMS from '../src/renderer/game/data/shop.js';
import { getJournalEntries } from '../src/renderer/game/ui/gameHud.js';

test('a quest requirement uses the quest title', () => {
  const text = describeCondition({ type: 'quest', target: 'boat_puzzle' });
  assert.equal(text, `Finish "${QUESTS.boat_puzzle.title}"`);
});

test('a milestone requirement uses the milestone name', () => {
  const text = describeCondition({ type: 'milestone', target: 'ms_car_complete' });
  assert.equal(text, `Reach "${MILESTONE_MAP.ms_car_complete.name}" first`);
});

test('an item requirement uses the item name, with its tally', () => {
  assert.equal(describeCondition({ type: 'item', target: 'multi_tool' }),
    `Find ${ITEMS.multi_tool.name}`);
  assert.equal(describeCondition({ type: 'collect', target: 'patch_kit', current: 1, required: 2 }),
    `Find ${ITEMS.patch_kit.name} (1/2)`);
});

test('every quest, milestone and item requirement in the game resolves to a real name', () => {
  const tables = { quest: QUESTS, milestone: MILESTONE_MAP, item: ITEMS, collect: ITEMS };
  let checked = 0;
  for (const ms of MILESTONES) {
    for (const c of ms.conditions || []) {
      const table = tables[c.type];
      if (!table) continue;
      assert.ok(table[c.target], `${ms.id}: ${c.type}:${c.target} does not exist`);
      const name = table[c.target].title || table[c.target].name;
      assert.ok(describeCondition(c).includes(name), `${ms.id}: ${c.type}:${c.target}`);
      checked += 1;
    }
  }
  assert.ok(checked > 20, `only ${checked} conditions were checked`);
});

test('an unknown id still reads as words', () => {
  assert.equal(describeCondition({ type: 'quest', target: 'no_such_quest' }), 'Finish "no such quest"');
});

test('the notebook writes reward items by name, not id', () => {
  const source = fs.readFileSync(new URL('../src/renderer/game/systems/questSystem.js', import.meta.url), 'utf8');
  assert.match(source, /`Received: \$\{itemName\(id\)\}`/);
  const container = fs.readFileSync(new URL('../src/renderer/game/GameContainer.jsx', import.meta.url), 'utf8');
  assert.match(container, /`Purchased: \$\{itemName\(itemId\)\}/);
});

test('a craft requirement uses the item name', () => {
  assert.equal(describeCondition({ type: 'craft', target: 'healing_salve' }),
    `Craft ${ITEMS.healing_salve.name}`);
});

test('notebook lines saved with ids are shown with names', () => {
  const shown = getJournalEntries({
    journal: ['Received: multi_tool', 'Purchased: basic_pump for 20 Zuzubucks', 'Received: Wrench'],
  });
  assert.ok(shown.includes(`Received: ${ITEMS.multi_tool.name}`));
  assert.ok(shown.includes(`Purchased: ${ITEMS.basic_pump.name} for 20 Zuzubucks`));
  assert.ok(shown.includes('Received: Wrench'));
});

// Three of the four shop ids are not in data/items.js (QA #229).
test('every shop purchase is written by the shop name, new saves and old', () => {
  for (const { id, name } of SHOP_ITEMS) {
    assert.equal(itemName(id), name, id);
    const shown = getJournalEntries({ journal: [`Purchased: ${id} for 10 Zuzubucks`] });
    assert.ok(shown.includes(`Purchased: ${name} for 10 Zuzubucks`), id);
  }
});

// The build before this fix saved the id's words, and testers played it.
test('shop purchases already saved as id words are shown by the shop name', () => {
  for (const { id, name } of SHOP_ITEMS) {
    const shown = getJournalEntries({ journal: [`Purchased: ${id.replace(/_/g, ' ')} for 10 Zuzubucks`] });
    assert.ok(shown.includes(`Purchased: ${name} for 10 Zuzubucks`), id);
  }
});
