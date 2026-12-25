// Card #399: scripts/lint-local-names.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { lintLocalNames, loadProject } from '../scripts/lint-local-names.mjs';
import { flaggedProblems } from '../scripts/lib/flagged-terms.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const fixture = (name) => JSON.parse(readFileSync(new URL(`fixtures/local-names/${name}.json`, import.meta.url), 'utf8'));
const cli = (...args) => spawnSync(process.execPath, ['scripts/lint-local-names.mjs', ...args], { cwd: ROOT, encoding: 'utf8' });
const real = await loadProject();

test('the real project passes, from the command line too', () => {
  assert.deepEqual(lintLocalNames(real), []);
  assert.equal(cli().status, 0);
});

test('the clean fixture and cited source wording pass', () => {
  for (const name of ['good', 'cited-term']) assert.deepEqual(lintLocalNames(fixture(name)), [], name);
});

for (const [name, expected] of [
  ['missing-record', /no local-name record "fx-place"/],
  ['missing-source-ids', /fx-place: verified 'source' needs sourceIds/],
  ['flagged-term', /fx\.js:2: israel-place-or-source: "Israel"/],
  ['repeated-name', /local name repeats the alsoKnownAs name/],
]) {
  test(`bad fixture ${name} fails`, () => {
    assert.match(lintLocalNames(fixture(name)).join('\n'), expected);
    const run = cli(`tests/fixtures/local-names/${name}.json`);
    assert.equal(run.status, 1);
    assert.match(run.stderr, expected);
  });
}

test('removing a referenced place record from the real data fails', () => {
  const without = (id) => lintLocalNames({ ...real, records: real.records.filter((r) => r.id !== id) }).join('\n');
  assert.match(without('arizona-region'), /arizona name: place "Arizona" has no record/);
  assert.match(without('malay-region'), /region malay has no place record/);
  assert.match(without('palestine-battir'), /place "بتير" has no record/);
});

test('a place named in region text needs a record', () => {
  const run = cli('tests/fixtures/local-names/unrecorded-region-place.json');
  assert.equal(run.status, 1);
  assert.match(run.stderr, /regions\.js: andes name: place "Unrecorded Place" has no record/);
  assert.match(run.stderr, /andes description: place "Khewra" has no record/);
  // The reviewed mutation, and removing a record, on the real data.
  const [first, ...others] = real.regionText;
  const renamed = { ...real, regionText: [{ ...first, name: 'Unrecorded Place' }, ...others] };
  assert.match(lintLocalNames(renamed).join('\n'), /place "Unrecorded Place" has no record/);
  const without = { ...real, records: real.records.filter((r) => r.id !== 'pakistan-khewra') };
  assert.match(lintLocalNames(without).join('\n'), /pakistan description: place "Khewra" has no record/);
});

test('allowed words cannot spell a place: every entry name needs its own record', () => {
  const lintText = (entry) => lintLocalNames({
    ...real, regionText: [{ file: 'regions.js', id: 'x', ...entry }],
  });
  for (const name of ['Road Beyond the Desert', 'Dry Wash Bridge', 'Arabian Region']) {
    const without = { ...real, records: real.records.filter((r) => r.localName !== name) };
    assert.ok(lintLocalNames(without).some((p) => p.includes(' name: place "')), name);
  }
  for (const name of ['Copper Desert', 'Arabian Basin', 'Gold Road', 'Tin', 'Andes & Iron Mine']) {
    assert.equal(lintText({ name }).length, 1, name);
  }
  assert.equal(lintText({ culture: 'Turkish Wash' }).length, 1);
  for (const [description, place] of [
    ['We cross Dry Wash today.', 'Dry Wash'],
    ['Gold Mine ahead.', 'Gold Mine'],
    ['We reach Silver at noon.', 'Silver'],
  ]) {
    assert.ok(lintText({ description }).some((p) => p.includes(`place "${place}" has`)), description);
  }
});

test('a source(...) call cites only its own arguments', () => {
  const run = cli('tests/fixtures/local-names/term-beside-citation.json');
  assert.equal(run.status, 1);
  assert.match(run.stderr, /fx\.js:2: israel-place-or-source: "Israel"/);
  const found = (line) => flaggedProblems(line, 'a.js').length;
  assert.equal(found("const own = 'Israel'; source('x', 'A title')"), 1);
  assert.equal(found("source('x', 'A title'), label('The Negev')"), 1);
  assert.equal(found("map.source('The Negev')"), 1);
  assert.equal(found("const s = 'source('; const own = 'Negev';"), 1);
  assert.equal(found("source('x', 'Survey (Israel), part 1', 'https://example.org/a'),"), 0);
});

test('every record file is read, and each record needs every field', () => {
  for (const id of ['andes-qhapaq-nan', 'palestine-al-quds']) assert.ok(real.records.some((r) => r.id === id), id);
  const project = fixture('good');
  delete project.records[0].language;
  assert.match(lintLocalNames(project).join('\n'), /fx-place: missing field language/);
  assert.deepEqual(lintLocalNames({ ...fixture('good'), records: [] }), ['no local-name records found']);
});

test('barred names fail in our own words, inside records and in code strings beside a URL', () => {
  const project = fixture('good');
  project.records[0].alsoKnownAs = [{ name: 'Tel Haror', language: 'he', note: 'x' }];
  assert.match(lintLocalNames(project).join('\n'), /record fx-place: hebrew-place-name/);
  assert.equal(flaggedProblems("const a = { text: 'The Negev', url: 'https://example.org' };", 'a.js').length, 1);
  assert.equal(flaggedProblems('See the Negev at https://example.org', 'a.md').length, 1);
  assert.equal(flaggedProblems("  'x:a': source('x', 'Survey of Israel', 'https://example.org/israel'),", 'a.js').length, 0);
});
