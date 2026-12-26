import assert from 'node:assert/strict';
import test from 'node:test';

import { onRequestGet, resolvePrices } from '../functions/api/prices.js';
import { resetMemoryCache } from '../functions/lib/prices/cache.js';
import { sanitizePriceIds } from '../functions/lib/prices/sanitize.js';

function memoryKv(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    async get(key) {
      return store.has(key) ? store.get(key) : null;
    },
    async put(key, value) {
      store.set(key, typeof value === 'string' ? JSON.parse(value) : value);
    },
    store,
  };
}

test('sanitizePriceIds rejects empty and invalid ids', () => {
  assert.equal(sanitizePriceIds('').ok, false);
  assert.equal(sanitizePriceIds('bad id').ok, false);
  assert.equal(sanitizePriceIds('ok-id,also_ok').ok, true);
  const tooMany = Array.from({ length: 51 }, (_, index) => `part-${index}`).join(',');
  assert.equal(sanitizePriceIds(tooMany).ok, false);
});

test('GET /api/prices returns 400 for empty or invalid input', async () => {
  const empty = await onRequestGet({ request: new Request('https://bike-browser.com/api/prices'), env: {} });
  assert.equal(empty.status, 400);
  const invalid = await onRequestGet({ request: new Request('https://bike-browser.com/api/prices?ids=nope!'), env: {} });
  assert.equal(invalid.status, 400);
});

test('no-KV local fallback returns honest estimated catalog prices', async () => {
  resetMemoryCache();
  const response = await onRequestGet({
    request: new Request('https://bike-browser.com/api/prices?ids=motor-bbs02-48,battery-48-xt60'),
    env: {},
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.kv, false);
  assert.equal(body.prices['motor-bbs02-48'].status, 'estimated');
  assert.equal(body.prices['motor-bbs02-48'].currency, 'USD');
  assert.equal(body.prices['motor-bbs02-48'].source, 'catalog-baseline');
  assert.notEqual(body.prices['motor-bbs02-48'].status, 'live');
  assert.equal(typeof body.prices['motor-bbs02-48'].price, 'number');
});

test('KV fresh hit returns the cached quote without calling upstream', async () => {
  resetMemoryCache();
  const quote = {
    id: 'motor-bbs02-48',
    status: 'live',
    price: 199,
    currency: 'USD',
    inStock: true,
    merchantName: 'Cached merchant',
    buyUrl: 'https://example.com/motor',
    updatedAt: '2026-12-26T00:00:00.000Z',
    source: 'merchant-feed',
  };
  const kv = memoryKv({
    'price:v1:motor-bbs02-48': {
      cachedAt: new Date().toISOString(),
      quote,
    },
  });
  let fetches = 0;
  const prices = await resolvePrices({
    ids: ['motor-bbs02-48'],
    env: {
      PROFILE_STORE: kv,
      MERCHANT_PRICE_FEED_URL: 'https://example.com/feed.json',
      fetchImpl: async () => {
        fetches += 1;
        throw new Error('should not fetch on fresh KV hit');
      },
    },
    fetchImpl: async () => {
      fetches += 1;
      throw new Error('should not fetch on fresh KV hit');
    },
  });
  assert.equal(fetches, 0);
  assert.equal(prices['motor-bbs02-48'].price, 199);
  assert.equal(prices['motor-bbs02-48'].status, 'live');
});

test('estimated quotes are not treated as a fresh 8 hour cache hit', async () => {
  resetMemoryCache();
  const kv = memoryKv({
    'price:v1:motor-bbs02-48': {
      cachedAt: new Date().toISOString(),
      quote: {
        id: 'motor-bbs02-48',
        status: 'estimated',
        price: 220,
        currency: 'USD',
        inStock: null,
        merchantName: 'Bafang',
        buyUrl: 'https://www.bafang-e.com/',
        updatedAt: new Date().toISOString(),
        source: 'catalog-baseline',
      },
    },
  });
  let fetches = 0;
  const prices = await resolvePrices({
    ids: ['motor-bbs02-48'],
    env: {
      PROFILE_STORE: kv,
      MERCHANT_PRICE_FEED_URL: 'https://example.com/feed.json',
    },
    fetchImpl: async () => {
      fetches += 1;
      return {
        ok: true,
        json: async () => ({
          items: [{
            id: 'motor-bbs02-48',
            price: 199,
            merchantName: 'Live merchant',
            buyUrl: 'https://example.com/live',
            inStock: true,
          }],
        }),
      };
    },
  });
  assert.ok(fetches >= 1);
  assert.equal(prices['motor-bbs02-48'].status, 'live');
  assert.equal(prices['motor-bbs02-48'].price, 199);
});

test('KV stale fallback is used when a live lookup fails', async () => {
  resetMemoryCache();
  const staleAt = new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString();
  const kv = memoryKv({
    'price:v1:motor-bbs02-48': {
      cachedAt: staleAt,
      quote: {
        id: 'motor-bbs02-48',
        status: 'live',
        price: 188,
        currency: 'USD',
        inStock: true,
        merchantName: 'Old merchant',
        buyUrl: 'https://example.com/old',
        updatedAt: staleAt,
        source: 'ebay-browse',
      },
    },
  });
  const prices = await resolvePrices({
    ids: ['motor-bbs02-48'],
    env: {
      PROFILE_STORE: kv,
      MERCHANT_PRICE_FEED_URL: 'https://example.com/feed.json',
    },
    fetchImpl: async () => {
      throw new Error('upstream down');
    },
    now: Date.now(),
  });
  assert.equal(prices['motor-bbs02-48'].status, 'stale');
  assert.equal(prices['motor-bbs02-48'].price, 188);
});
