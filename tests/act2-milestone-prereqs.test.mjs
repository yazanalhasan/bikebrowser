import test from 'node:test';
import assert from 'node:assert/strict';

import MILESTONES, { MILESTONE_MAP } from '../src/renderer/game/data/milestones.js';
import ERAS from '../src/renderer/game/data/progression.js';
import { checkMilestones, getAvailableMilestones } from '../src/renderer/game/systems/milestoneEngine.js';

const ms = (completed) => ({ completed, completedAt: {}, unlocked: [], currentPhase: 1 });
const state = (completed, extra = {}) => ({ reputation: 5000, milestones: ms(completed), ...extra });
const done = (s) => checkMilestones(s).newlyCompleted.map((m) => m.id);

test('boat is blocked without the completed car, allowed with it', () => {
  const base = ['ms_water_propulsion'];
  assert.ok(!done(state(base)).includes('ms_boat_complete'));
  assert.ok(done(state([...base, 'ms_car_complete'])).includes('ms_boat_complete'));
});

test('plane is blocked without the completed boat, allowed with it', () => {
  const base = ['ms_flight_propulsion'];
  assert.ok(!done(state(base)).includes('ms_plane_complete'));
  assert.ok(done(state([...base, 'ms_boat_complete'])).includes('ms_plane_complete'));
});

test('prerequisite is recorded as both condition and dependency', () => {
  const boat = MILESTONE_MAP.ms_boat_complete;
  const plane = MILESTONE_MAP.ms_plane_complete;
  assert.ok(boat.dependencies.includes('ms_car_complete'));
  assert.ok(boat.conditions.some((c) => c.type === 'milestone' && c.target === 'ms_car_complete'));
  assert.ok(plane.dependencies.includes('ms_boat_complete'));
  assert.ok(plane.conditions.some((c) => c.type === 'milestone' && c.target === 'ms_boat_complete'));
});

test('early buoyancy and wing experiments stay available', () => {
  assert.deepEqual(MILESTONE_MAP.ms_buoyancy.dependencies, ['ms_neighborhood_hero']);
  assert.deepEqual(MILESTONE_MAP.ms_wing_construction.dependencies, ['ms_car_complete']);
  const avail = (c) => getAvailableMilestones(state(c)).map((m) => m.id);
  assert.ok(avail(['ms_neighborhood_hero']).includes('ms_buoyancy'));
  assert.ok(avail(['ms_car_complete']).includes('ms_wing_construction'));
});

test('saves that already completed boat/plane keep them and their rewards', () => {
  const saved = ['ms_boat_complete', 'ms_plane_complete'];
  const s = state(saved);
  const r = checkMilestones(s);
  assert.ok(!r.newlyCompleted.some((m) => saved.includes(m.id)));
  for (const id of saved) assert.ok(r.milestoneState.completed.includes(id));
  assert.ok(MILESTONE_MAP.ms_boat_complete.rewards.some((x) => x.target === 'era_2_boats'));
  assert.ok(MILESTONE_MAP.ms_plane_complete.rewards.some((x) => x.target === 'era_6_planes'));
});

test('era ids and milestone ids are unchanged', () => {
  assert.deepEqual(ERAS.map((e) => e.id).slice(0, 3), ['era_1_bikes', 'era_3_ebikes', 'era_4_motorcycles']);
  assert.ok(ERAS.some((e) => e.id === 'era_5_cars') && ERAS.some((e) => e.id === 'era_6_planes'));
  assert.equal(MILESTONE_MAP.ms_boat_complete.phase, 5);
  assert.equal(MILESTONE_MAP.ms_plane_complete.phase, 6);
  assert.ok(MILESTONES.length > 0);
});
