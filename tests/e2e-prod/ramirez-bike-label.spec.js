// Mrs. Ramirez's bike stops saying "Flat Tire" once the tyre is fixed.
//
// Review of 838f1fe: the hotspot's label and its exclamation badge
// were unconditional, so the bike a child had just repaired went on
// announcing a flat for the rest of the game - on the spot, on the next
// visit and after a reload.
import { expect, test } from '../quietTest.js';

import { boot, dismissDialogs, waitForScene } from './helpers/touchOnly.js';

const QUEST = 'flat_tire_repair';

/** Put the tyre quest in a known state, then travel like the game does. */
async function arrive(page, done) {
  await page.evaluate(([quest, isDone]) => {
    const game = window.__phaserGame;
    const state = game.registry.get('gameState') || {};
    const rest = (state.completedQuests || []).filter((q) => q !== quest);
    game.registry.set('gameState', {
      ...state,
      activeQuest: null,
      completedQuests: isDone ? [...rest, quest] : rest,
    });
  }, [QUEST, done]);
}

/** What the bike's hotspot says, read from a given scene object. */
const SPOT = `(sc) => {
  const spot = sc.layout.ramirez_bike_icon;
  const h = sc._interactables.find((i) => i.x === spot.x && i.y === spot.y);
  if (!h) return { found: false };
  return {
    found: true,
    label: h.label,
    caption: h.nameLabel ? h.nameLabel.text : null,
    badge: Boolean(h.text && h.text.active),
    marker: Boolean(sc._ramirezMarker),
  };
}`;

const read = (page) => page.evaluate((src) => {
  const sc = window.__phaserGame.scene.getScenes(true)
    .find((s) => s.scene.key === 'StreetBlockScene');
  // eslint-disable-next-line no-new-func
  return sc ? new Function(`return (${src});`)()(sc) : null;
}, SPOT);

async function go(page, key) {
  expect(await page.evaluate((k) => window.__bbGoto(k, 'default'), key)).toBe(true);
  await waitForScene(page, key);
  await dismissDialogs(page);
}

/**
 * Go to the street and read the bike the instant the scene is built.
 *
 * Reading a moment later is not the same thing: the scene also
 * refreshes the bike whenever the save is written, and something
 * writes it within the first second. A bike that ARRIVES saying "Flat
 * Tire" and is corrected a few frames later passed the first version
 * of this test.
 */
async function arriveAndReadFirstFrame(page) {
  await page.evaluate((src) => {
    window.__bikeOnArrival = null;
    const sc = window.__phaserGame.scene.getScene('StreetBlockScene');
    sc.events.once('create', () => {
      // eslint-disable-next-line no-new-func
      window.__bikeOnArrival = new Function(`return (${src});`)()(sc);
    });
  }, SPOT);
  await go(page, 'StreetBlockScene');
  return page.evaluate(() => window.__bikeOnArrival);
}

const FLAT = { found: true, label: 'Flat Tire', caption: 'Flat Tire', badge: true, marker: true };
const FIXED = {
  found: true, label: "Mrs. Ramirez's Bike", caption: "Mrs. Ramirez's Bike",
  badge: false, marker: false,
};

test('the bike is called a flat tyre only while the tyre is flat', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await boot(page);
  await dismissDialogs(page);

  // Before the repair: it is a flat tyre and it says so.
  await arrive(page, false);
  expect(await arriveAndReadFirstFrame(page), 'before the repair, first frame').toEqual(FLAT);
  expect(await read(page), 'before the repair, settled').toEqual(FLAT);

  // The repair finishes while the child is standing in the street.
  await arrive(page, true);
  await page.waitForTimeout(600);
  expect(await read(page), 'the moment the repair is done, without leaving').toEqual(FIXED);

  // And on the next visit.
  await go(page, 'ZuzuGarageScene');
  expect(await arriveAndReadFirstFrame(page), 'arriving after the repair, first frame')
    .toEqual(FIXED);
  expect(await read(page), 'arriving after the repair, settled').toEqual(FIXED);
});
