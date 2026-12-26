import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(join(root, 'src/services/ebayService.js'), 'utf8');
const require = createRequire(import.meta.url);
const { searchEbay, hasValidAppId } = require('../src/services/ebayService.js');

test('eBay Finding API is retired from the shopping service', () => {
  assert.doesNotMatch(source, /FindingService/);
  assert.doesNotMatch(source, /svcs\.ebay\.com/);
  assert.match(source, /buy\/browse\/v1/);
});

test('eBay search returns no rows when Browse credentials are missing', async () => {
  const previousId = process.env.EBAY_CLIENT_ID;
  const previousSecret = process.env.EBAY_CLIENT_SECRET;
  const previousApp = process.env.EBAY_APP_ID;
  delete process.env.EBAY_CLIENT_ID;
  delete process.env.EBAY_CLIENT_SECRET;
  delete process.env.EBAY_APP_ID;
  try {
    assert.equal(hasValidAppId(), false);
    assert.deepEqual(await searchEbay('bike chain', '97201', 3), []);
  } finally {
    if (previousId != null) process.env.EBAY_CLIENT_ID = previousId;
    if (previousSecret != null) process.env.EBAY_CLIENT_SECRET = previousSecret;
    if (previousApp != null) process.env.EBAY_APP_ID = previousApp;
  }
});
