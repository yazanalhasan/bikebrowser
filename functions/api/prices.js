import { cacheKey, sanitizePriceIds } from '../lib/prices/sanitize.js';
import { catalogBaseline, catalogProviderIds } from '../lib/prices/catalogFallback.js';
import {
  classifyCacheRecord,
  readCachedPrice,
  writeCachedPrice,
} from '../lib/prices/cache.js';
import { lookupAvantLink } from '../lib/prices/providers/avantlink.js';
import { lookupEbayBrowse } from '../lib/prices/providers/ebayBrowse.js';
import { lookupMerchantFeed } from '../lib/prices/providers/merchantFeed.js';

function json(body, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      'cache-control': 'no-store',
    },
  });
}

function asQuote(id, payload, fallbackStatus) {
  const baseline = catalogBaseline(id);
  return {
    id,
    status: payload.status || fallbackStatus,
    price: payload.price ?? baseline.price,
    currency: payload.currency || 'USD',
    inStock: payload.inStock === undefined ? baseline.inStock : payload.inStock,
    merchantName: payload.merchantName || baseline.merchantName,
    buyUrl: payload.buyUrl || baseline.buyUrl,
    updatedAt: payload.updatedAt || baseline.updatedAt,
    source: payload.source || baseline.source,
    name: baseline.name,
    category: baseline.category,
  };
}

async function liveLookup(id, env, fetchImpl, feedCache) {
  const providerIds = catalogProviderIds(id);
  const merchant = await lookupMerchantFeed({ env, id, fetchImpl, feedCache });
  if (merchant) return merchant;
  const ebay = await lookupEbayBrowse({ env, providerIds, fetchImpl });
  if (ebay) return ebay;
  const avant = await lookupAvantLink({ env, providerIds, fetchImpl });
  if (avant) return avant;
  return null;
}

export async function resolvePrices({ ids, env = {}, fetchImpl = fetch, now = Date.now() }) {
  const prices = {};
  const feedCache = {};

  for (const id of ids) {
    const key = cacheKey(id);
    const cached = await readCachedPrice(env, key);
    const cacheState = classifyCacheRecord(cached, now);

    if (cacheState === 'fresh' && cached?.quote) {
      prices[id] = cached.quote;
      continue;
    }

    let live = null;
    try {
      live = await liveLookup(id, env, fetchImpl, feedCache);
    } catch {
      live = null;
    }

    if (live) {
      const quote = asQuote(id, live, 'live');
      prices[id] = quote;
      await writeCachedPrice(env, key, { cachedAt: new Date(now).toISOString(), quote });
      continue;
    }

    if (cacheState === 'stale' && cached?.quote) {
      prices[id] = {
        ...cached.quote,
        status: 'stale',
        source: cached.quote.source || 'kv-stale',
      };
      continue;
    }

    const quote = catalogBaseline(id, { status: 'estimated', source: 'catalog-baseline' });
    prices[id] = quote;
    await writeCachedPrice(env, key, { cachedAt: new Date(now).toISOString(), quote });
  }

  return prices;
}

export async function onRequestGet({ request, env = {} }) {
  const url = new URL(request.url);
  const parsed = sanitizePriceIds(url.searchParams.get('ids'));
  if (!parsed.ok) {
    return json({ ok: false, error: parsed.error, prices: {} }, 400);
  }

  const prices = await resolvePrices({
    ids: parsed.ids,
    env,
    fetchImpl: env.fetchImpl || fetch,
  });

  return json({
    ok: true,
    count: parsed.ids.length,
    kv: Boolean(env?.PROFILE_STORE),
    prices,
  });
}
