// Card #400: the Names Book (src/renderer/game/components/NameCodex.jsx).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { build } from 'esbuild';

import REGIONS from '../src/renderer/game/data/regions.js';
import { listLocalNames } from '../src/renderer/game/data/localNames.js';
import { PALESTINE_NAMES } from '../src/renderer/game/data/localNamesPalestine.js';
import { buildNameCodex, codexRecords } from '../src/renderer/game/data/nameCodex.js';

const require = createRequire(import.meta.url);
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

async function loadComponent() {
  const out = await build({
    entryPoints: [fileURLToPath(new URL('../src/renderer/game/components/NameCodex.jsx', import.meta.url))],
    bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
    external: ['react', 'react/jsx-runtime'],
  });
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', out.outputFiles[0].text)(require, mod, mod.exports);
  return mod.exports.default;
}

const NameCodex = await loadComponent();
const render = (props) => renderToStaticMarkup(React.createElement(NameCodex, { onClose() {}, ...props }));
const unescape = (s) => s.replaceAll('&#x27;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&');
const textOf = (html) => unescape(html.replace(/<[^>]+>/g, '\n').replace(/\n+/g, '\n').trim());
/** The markup of each entry's <li>, keyed by record id. */
const entriesIn = (html) => new Map(
  [...html.matchAll(/<li data-name-id="([^"]+)"[^>]*>([\s\S]*?)<\/li>/g)].map((m) => [m[1], m[2]]),
);

const ALL = [...listLocalNames(), ...Object.values(PALESTINE_NAMES)];

test('the codex holds every region and every record from the data', () => {
  const codex = buildNameCodex();
  const ids = codex.map((r) => r.id);
  for (const region of REGIONS) assert.ok(ids.includes(region.id), region.id);
  assert.ok(ids.includes('palestine'));
  const listed = codex.flatMap((r) => r.groups.flatMap((g) => g.entries.map((e) => e.id)));
  assert.deepEqual(listed.sort(), ALL.map((r) => r.id).sort());
  assert.equal(codexRecords().length, ALL.length);
});

test('the region list renders a button for every region', () => {
  const html = render({});
  for (const region of buildNameCodex()) {
    assert.ok(html.includes(`data-region-id="${region.id}"`), region.id);
  }
});

test('every entry shows its local name before any other name', () => {
  let seen = 0;
  for (const region of buildNameCodex()) {
    const entries = entriesIn(render({ initialRegionId: region.id }));
    assert.equal(entries.size, region.count, region.id);
    for (const [id, html] of entries) {
      const record = ALL.find((r) => r.id === id);
      const text = textOf(html);
      assert.equal(text.split('\n')[0], record.localName, `${id}: first words must be the local name`);
      const also = text.indexOf('Also called');
      for (const other of record.alsoKnownAs) {
        assert.ok(also > 0 && text.indexOf(other.name, also) > also, `${id}: ${other.name} comes second`);
      }
      if (record.romanized !== record.localName) {
        assert.equal(text.split('\n')[1], record.romanized, `${id}: romanized is line two`);
      }
      seen += 1;
    }
  }
  assert.equal(seen, ALL.length);
});

test('badges mark unverified names and names waiting for a speaker', () => {
  for (const region of buildNameCodex()) {
    for (const [id, html] of entriesIn(render({ initialRegionId: region.id }))) {
      const record = ALL.find((r) => r.id === id);
      assert.equal(html.includes('Not checked yet'), record.verified !== 'source', id);
      assert.equal(html.includes('Waiting for a speaker to check'), record.nativeCheck === 'pending', id);
    }
  }
});

test('nothing is claimed that the record does not say', () => {
  for (const region of buildNameCodex()) {
    for (const [id, html] of entriesIn(render({ initialRegionId: region.id }))) {
      const record = ALL.find((r) => r.id === id);
      assert.equal(html.includes('What it means'), Boolean(record.meaning), id);
      assert.equal(html.includes('How to say it'), Boolean(record.pronunciation ?? record.ipa), id);
      assert.equal(html.includes('Science name'), Boolean(record.scientificName), id);
      assert.equal(html.includes('Also called'), record.alsoKnownAs.length > 0, id);
    }
  }
});

test('play buttons appear only for a record with an audioKey', () => {
  const base = listLocalNames().find((r) => r.id === 'turkish-cay');
  const at = (record) => render({ records: [record], initialRegionId: 'turkish' });
  assert.ok(!at(base).includes('Hear it'));
  const voiced = at({ ...base, audioKey: 'name.turkish-cay', nativeCheck: 'done' });
  assert.ok(voiced.includes('Hear it<') && voiced.includes('Hear it slowly<'));
});

test('an unchecked Palestine place is shown only by the regional name (#393)', () => {
  const record = {
    ...PALESTINE_NAMES['palestine-nablus'], localName: 'Unchecked', romanized: 'Unchecked', verified: 'unverified',
  };
  const html = render({ records: [record], initialRegionId: 'palestine' });
  assert.ok(!html.includes('Unchecked'));
  assert.equal(textOf([...entriesIn(html).values()][0]).split('\n')[0], 'Palestine');
});

test('each region has a jump tab for every category it holds, with art on disk', () => {
  for (const region of buildNameCodex()) {
    const html = render({ initialRegionId: region.id });
    const jumps = [...html.matchAll(/data-jump="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(jumps, region.groups.map((g) => g.kind), region.id);
    const art = [...html.matchAll(/(?:src="|url\()(\/assets\/[^")]+\.png)/g)].map((m) => m[1]);
    assert.ok(art.length > 0, region.id);
    for (const path of art) {
      assert.ok(existsSync(new URL(`../public${path}`, import.meta.url)), path);
    }
  }
});
