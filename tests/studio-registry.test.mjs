import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const registry = JSON.parse(readFileSync(new URL('../studio/registry.json', import.meta.url), 'utf8'));

test('studio registry has ten functions with the required specialist counts', () => {
  assert.equal(registry.functions.length, 10);
  const counts = registry.functions.map((f) => registry.specialists.filter((s) => s.function === f.number).length);
  assert.deepEqual(counts, [0, 8, 11, 12, 6, 7, 12, 9, 4, 11]);
});

test('studio registry ids are unique and every entry is complete', () => {
  assert.equal(new Set(registry.specialists.map((s) => s.id)).size, 80);
  for (const s of registry.specialists) {
    assert.ok(s.defaultOwner && s.job && s.deliverable, s.id);
  }
});
