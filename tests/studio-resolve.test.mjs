import test from 'node:test';
import assert from 'node:assert/strict';
import { registry, routing, resolve, ownersFor, phasesFor } from '../studio/resolve.mjs';

const card = (over) => ({ project: 'bikebrowser', owner: 'bikebrowser-engine-gameplay', phase: 'build', title: '', body: '', ...over });
const MISTAP = 'A mis-tap on the phone scores a quiz answer';

test('every specialist can be named by a permitted owner and phase, and refused otherwise', () => {
  for (const s of registry.specialists) {
    const ok = resolve(card({ owner: ownersFor(s)[0], phase: phasesFor(s)[0], body: `Profiles: ${s.id}` }));
    assert.deepEqual(ok.selected, [s.id]);
    const bad = resolve(card({ owner: 'chatgpt-art-director', phase: phasesFor(s)[0], body: `Profiles: ${s.id}` }));
    assert.ok(bad.blocked, s.id);
    assert.deepEqual(bad.selected, []);
  }
});

test('every specialist has at least one trigger', () => {
  for (const s of registry.specialists) assert.ok(routing.triggers[s.id]?.length, s.id);
});

test('a quiz mis-tap goes to input and interaction engineers, then to QA testers', () => {
  const build = resolve(card({ title: MISTAP }));
  assert.ok(build.selected.includes('mobile-input-engineer'));
  assert.ok(build.selected.includes('interaction-system-engineer'));
  const audit = resolve(card({ owner: 'bikebrowser-qa-playtester', phase: 'audit', title: MISTAP, body: 'Check the quest dialog too' }));
  assert.ok(audit.selected.includes('mobile-compatibility-tester'));
  assert.ok(audit.selected.includes('quest-continuity-tester'));
});

test('a builder is never given a reviewer role', () => {
  const plan = resolve(card({ title: 'battery physics simulation' }));
  assert.ok(!plan.selected.includes('scientific-accuracy-reviewer'));
  assert.ok(plan.excluded.some((x) => x.id === 'scientific-accuracy-reviewer'));
});

test('a wording-only card brings in no simulation specialist', () => {
  const plan = resolve(card({ owner: 'bikebrowser-lead', title: 'Fix a typo in a dialogue line' }));
  assert.deepEqual(plan.selected, ['dialogue-writer']);
});

test('unknown names and other projects are blocked, and plans repeat exactly', () => {
  assert.match(resolve(card({ body: 'Profiles: wizard' })).blocked, /unknown specialist/);
  assert.match(resolve(card({ project: 'jamemr', title: MISTAP })).blocked, /no studio profiles/);
  const old = card({ title: 'Bridge quest save is lost on reload', body: 'Depends-on: none\nVerify: replay' });
  assert.deepEqual(resolve(old), resolve(old));
  assert.ok(resolve(old).selected.includes('save-system-engineer'));
});
