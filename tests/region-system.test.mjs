/**
 * Region progression (board #252).
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getRegionRecord, getRegionStatus, getCurrentRegion, setCurrentRegion, isRegionUnlocked, isRegionExposed,
  unlockRegion, completeRegion, completeRegionQuest, visitLandmark, countNeighborhoodQuests,
} from '../src/renderer/game/systems/regionSystem.js';

// Five neighborhood quests that, with trust, a material log and a proven
// e-bike, also satisfy the existing Act 1 and Altiplano travel gates.
const FIVE = ['flat_tire_repair', 'chain_repair', 'bridge_collapse', 'desert_healer', 'medicine_balance'];

function freeze(value) {
  if (value && typeof value === 'object') Object.values(value).forEach(freeze);
  return Object.freeze(value);
}

const ready = (extra = {}) => freeze({
  completedQuests: FIVE, reputation: 40, materialLog: [{}], ebike: { proven: true }, ...extra,
});

/** Apply a change to a frozen state and freeze the result (a write to input would throw). */
const quest = (state, region, id, arm = 'engineering') => freeze(completeRegionQuest(state, region, id, arm));
const three = (state, region) => ['q1', 'q2', 'q3'].reduce((s, id) => quest(s, region, id), state);

test('a new game is at home with every region locked', () => {
  assert.equal(getCurrentRegion({}), 'arizona');
  assert.equal(isRegionUnlocked({}, 'arizona'), true);
  assert.deepEqual(getRegionStatus({}, 'andes'), { id: 'andes', status: 'locked', hint: null });
});

test('five neighborhood quests unlock andes; four do not', () => {
  assert.equal(isRegionUnlocked(ready(), 'andes'), true);
  assert.equal(isRegionUnlocked(ready(), 'mexico_andes'), true);
  assert.equal(isRegionUnlocked(ready({ completedQuests: FIVE.slice(1) }), 'andes'), false);
});

test('repeated or unknown quest ids do not count', () => {
  const state = { completedQuests: ['chain_repair', 'chain_repair', 'not_a_quest', 'constructor'] };
  assert.equal(countNeighborhoodQuests(state), 1);
});

test('andes stays visible but locked until the e-bike is proven', () => {
  const state = ready({ ebike: { proven: false } });
  const { status, hint } = getRegionStatus(state, 'andes');
  assert.equal(status, 'locked_visible');
  assert.match(hint, /e-bike/);
});

test('three andes quests expose turkish, locked until the motorcycle milestone', () => {
  const two = quest(quest(ready(), 'andes', 'q1'), 'andes', 'q2');
  assert.equal(isRegionExposed(two, 'turkish'), false);
  const done = quest(two, 'andes', 'q3');
  assert.deepEqual(getRegionStatus(done, 'anatolia'), {
    id: 'turkish', status: 'locked_visible', hint: 'Finish a job for Zuzu and one for Jamilla, then build your motorcycle.',
  });
  assert.equal(isRegionExposed(done, 'persian'), false);
  // Engineering alone shows Anatolia but never opens it (#390, #304).
  const riding = freeze({ ...done, milestones: { completed: ['ms_motorcycle_complete'] } });
  assert.equal(isRegionUnlocked(riding, 'turkish'), false);
  const both = quest(two, 'andes', 'llama', 'husbandry');
  assert.equal(isRegionUnlocked({ ...both, milestones: riding.milestones }, 'turkish'), true);
});

test('a milestone alone opens nothing', () => {
  const state = ready({ milestones: { completed: ['ms_motorcycle_complete'] } });
  assert.equal(isRegionUnlocked(state, 'turkish'), false);
});

test('current region is only ever an open one', () => {
  assert.equal(getCurrentRegion(setCurrentRegion(ready(), 'turkish')), 'arizona');
  const there = setCurrentRegion(ready(), 'mexico_andes');
  assert.equal(getCurrentRegion(there), 'andes');
  assert.equal(getCurrentRegion(setCurrentRegion(there, 'arizona')), 'arizona');
  assert.equal(getCurrentRegion({ regionProgress: { current: 'chinese' } }), 'arizona');
});

test('unlockRegion opens a spine region and ignores anything else', () => {
  const state = freeze({});
  assert.equal(isRegionUnlocked(unlockRegion(state, 'yunnan'), 'chinese'), true);
  for (const id of ['nowhere', 'pakistan', 'arizona', undefined]) assert.equal(unlockRegion(state, id), state);
});

test('quests are refused in a locked region, without an arm, or twice', () => {
  const state = ready();
  assert.equal(completeRegionQuest(state, 'turkish', 'q1', 'engineering'), state);
  assert.equal(completeRegionQuest(state, 'andes', 'q1'), state);
  const once = quest(state, 'andes', 'q1');
  assert.equal(completeRegionQuest(once, 'andes', 'q1', 'husbandry'), once);
});

test('completeRegion needs three quests with both arms', () => {
  const engineeringOnly = three(ready(), 'andes');
  assert.equal(completeRegion(engineeringOnly, 'andes'), engineeringOnly);
  const twoBoth = quest(quest(ready(), 'andes', 'q1'), 'andes', 'llama', 'husbandry');
  assert.equal(completeRegion(twoBoth, 'andes'), twoBoth);
  const done = freeze(completeRegion(quest(twoBoth, 'andes', 'q2'), 'andes'));
  assert.equal(getRegionRecord(done, 'andes').completed, true);
  assert.equal(completeRegion(done, 'andes'), done);
});

test('landmark visits are recorded once, and only real ones', () => {
  const state = ready();
  const seen = freeze(visitLandmark(state, 'andes', 'machu_picchu'));
  assert.deepEqual(getRegionRecord(seen, 'andes').landmarks, ['machu_picchu']);
  assert.equal(visitLandmark(seen, 'andes', 'machu_picchu'), seen);
  assert.equal(visitLandmark(state, 'andes', 'pyramid'), state);
  assert.deepEqual(state.regionProgress, undefined);
});
