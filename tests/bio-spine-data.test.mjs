// Biology spine lesson data, stages 0 to 6 (card #515).
// Run: node --test tests/bio-spine-data.test.mjs
// BIO_LAB_MODULES=<path to labModules.js> compares against a copy from another branch.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BIO_SPINE_LESSONS, getBioSpineLesson } from '../src/renderer/game/data/bioSpineLessons.js';
import { GENE_MODULES, getGeneModule } from '../src/renderer/game/data/geneModules.js';
import REGIONS from '../src/renderer/game/data/regions.js';

const labPath = resolve(process.env.BIO_LAB_MODULES || 'src/renderer/game/data/labModules.js');

test('there are seven stage records, 0 to 6, in order', () => {
  assert.deepEqual(BIO_SPINE_LESSONS.map((l) => l.stage), [0, 1, 2, 3, 4, 5, 6]);
  assert.equal(getBioSpineLesson(3).labModuleId, 'water_retention');
  assert.equal(getBioSpineLesson(7), null);
});

test('every record has its lesson fields', () => {
  const regionIds = new Set(REGIONS.map((r) => r.id));
  for (const l of BIO_SPINE_LESSONS) {
    const at = `stage ${l.stage}`;
    assert.ok(regionIds.has(l.regionId), `${at}: unknown region ${l.regionId}`);
    for (const s of [l.theme, l.concept, l.metric.id, l.metric.label, l.predict.question]) assert.ok(s, at);
    assert.ok(l.sliderIds.length, `${at}: no sliders`);
    assert.ok(l.predict.choices.length >= 2, at);
    assert.ok(l.predict.choices[l.predict.answer], `${at}: answer is not one of the choices`);
    const screen = [l.concept, l.predict.question, ...l.predict.choices].join(' ');
    assert.doesNotMatch(screen, /\d|%|percent/i, `${at}: a figure in screen text`);
  }
});

test('gene modules and lesson ids match geneModules.js, and no module is left out', () => {
  const used = [];
  for (const l of BIO_SPINE_LESSONS) {
    assert.equal(l.lessonIds.length, l.geneModuleIds.length);
    l.geneModuleIds.forEach((id, i) => {
      const m = getGeneModule(id);
      assert.ok(m, `stage ${l.stage}: unknown gene module ${id}`);
      assert.equal(m.regionId, l.regionId, id);
      assert.equal(m.unlockedBy.lesson, l.lessonIds[i], id);
      used.push(id);
    });
  }
  assert.deepEqual(used.sort(), GENE_MODULES.map((m) => m.id).sort());
});

test('every stage has two or more opened sources or is marked unverified', () => {
  for (const l of BIO_SPINE_LESSONS) {
    const at = `stage ${l.stage}`;
    assert.ok(new Set(l.sources.map((s) => s.url)).size >= 2, `${at}: fewer than two sources`);
    for (const s of l.sources) {
      assert.ok(s.id && s.claim && s.quote, `${at}: ${s.id}`);
      assert.match(s.url, /^https:\/\//, `${at}: ${s.id}`);
    }
    const sourced = new Set(l.sources.map((s) => s.id));
    for (const u of l.unverified) {
      assert.ok(u.id && u.claim && u.why, at);
      assert.equal(typeof u.onScreen, 'boolean', `${at}: ${u.id}`);
      assert.ok(!sourced.has(u.id), `${at}: ${u.id} is both sourced and unverified`);
    }
  }
});

test('stage 6: each concept sentence and the predict answer have an opened source', () => {
  const l = getBioSpineLesson(6);
  const ids = new Set(l.sources.map((s) => s.id));
  const sentences = l.concept.split(/(?<=\.)\s+/);
  assert.equal(l.backing?.concept.length, sentences.length, 'one list of source ids per concept sentence');
  for (const list of [...l.backing.concept, l.backing.answer]) {
    assert.ok(list.length, 'a sentence with no source');
    for (const id of list) assert.ok(ids.has(id), `${id} is not an opened source`);
  }
});

test('stage 0: the plant food slider has a source', () => {
  assert.ok(getBioSpineLesson(0).sources.some((s) => s.id === 'S0-3'));
});

test('stage 4: the record says the predict answer needs the helper doors closed', () => {
  assert.match(getBioSpineLesson(4).predictCondition || '', /helper doors closed/i);
});

test('stage 5: "for weeks" is on screen and marked as unsourced pacing', () => {
  const l = getBioSpineLesson(5);
  assert.match(l.predict.question, /for weeks/);
  assert.ok(l.unverified.some((u) => u.onScreen && /for weeks/.test(u.claim)));
});

test('lesson text matches the lab bench', { skip: !existsSync(labPath) && 'labModules.js (#617) is not merged here' }, async () => {
  const { LAB_MODULES } = await import(pathToFileURL(labPath));
  for (const l of BIO_SPINE_LESSONS) {
    const bench = LAB_MODULES.find((m) => m.id === l.labModuleId);
    assert.ok(bench, l.labModuleId);
    assert.equal(bench.stage, l.stage);
    assert.deepEqual(l.sliderIds, bench.sliders.map((s) => s.id), l.labModuleId);
    assert.deepEqual(l.metric, { id: bench.indicator.id, label: bench.indicator.label });
    assert.equal(l.concept, bench.concept);
    const { question, choices, answer } = bench.predict;
    assert.deepEqual(l.predict, { question, choices, answer });
  }
});
