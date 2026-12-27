import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { catalogBaseline, catalogPart, catalogProviderIds } from '../functions/lib/prices/catalogFallback.js';
import partsCatalog from '../functions/lib/prices/partsCatalog.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const functionsRoot = join(root, 'functions');
const IMPORT_ATTRIBUTES = /\b(?:with|assert)\s*\{\s*type\s*:/;

function walkJs(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walkJs(path, files);
    else if (name.endsWith('.js')) files.push(path);
  }
  return files;
}

test('Pages Functions avoid JSON import attributes Wrangler 3.90 cannot parse', () => {
  const offenders = [];
  for (const file of walkJs(functionsRoot)) {
    const source = readFileSync(file, 'utf8');
    if (IMPORT_ATTRIBUTES.test(source)) offenders.push(file.slice(root.length + 1));
  }
  assert.deepEqual(offenders, []);
});

test('functions catalog module stays in sync with data/builder/parts.json', () => {
  const catalog = JSON.parse(readFileSync(join(root, 'data/builder/parts.json'), 'utf8'));
  assert.deepEqual(partsCatalog, catalog);
});

test('catalog fallback still serves Bike Builder baseline prices from parts.json', () => {
  const catalog = JSON.parse(readFileSync(join(root, 'data/builder/parts.json'), 'utf8'));
  const motor = catalog.parts.find((part) => part.id === 'motor-bbs02-48');
  assert.ok(motor);
  assert.equal(catalogPart('motor-bbs02-48')?.id, 'motor-bbs02-48');
  assert.equal(catalogBaseline('motor-bbs02-48').price, motor.estimatedPriceUsd);
  assert.equal(catalogBaseline('motor-bbs02-48').source, 'catalog-baseline');
  assert.equal(catalogBaseline('motor-bbs02-48').status, 'estimated');
  assert.deepEqual(catalogProviderIds('motor-bbs02-48'), motor.providerIds || {});
});
