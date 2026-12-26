const CLIENT_TTL_MS = 10 * 60 * 1000;
const clientCache = new Map();

function catalogIndex(catalog) {
  const parts = Array.isArray(catalog) ? catalog : (catalog?.parts || []);
  return new Map(parts.map((part) => [part.id, part]));
}

export function estimatedQuoteFromCatalog(id, catalog) {
  const part = catalogIndex(catalog).get(id);
  const price = Number(part?.estimatedPriceUsd);
  return {
    id,
    status: 'estimated',
    price: Number.isFinite(price) ? price : null,
    currency: 'USD',
    inStock: null,
    merchantName: part?.brand || 'Catalog baseline',
    buyUrl: part?.sourceUrl || null,
    updatedAt: part?.checkedAt || new Date().toISOString(),
    source: part ? 'catalog-baseline' : 'catalog-missing',
    name: part ? `${part.brand || ''} ${part.model || id}`.trim() : id,
    category: part?.category || null,
  };
}

function cacheGet(id) {
  const hit = clientCache.get(id);
  if (!hit) return null;
  if (Date.now() - hit.storedAt > CLIENT_TTL_MS) {
    clientCache.delete(id);
    return null;
  }
  return hit.quote;
}

function cacheSet(id, quote) {
  clientCache.set(id, { storedAt: Date.now(), quote });
}

export function clearPriceFeedCache() {
  clientCache.clear();
}

function chunk(ids, size) {
  const groups = [];
  for (let i = 0; i < ids.length; i += size) groups.push(ids.slice(i, i + size));
  return groups;
}

export async function fetchPrices(ids, options = {}) {
  const unique = [...new Set((ids || []).map((id) => String(id || '').trim()).filter(Boolean))];
  const catalog = options.catalog;
  const fetchImpl = options.fetchImpl || (typeof fetch === 'function' ? fetch : null);
  const result = {};
  const missing = [];

  for (const id of unique) {
    const cached = cacheGet(id);
    if (cached) result[id] = cached;
    else missing.push(id);
  }

  if (missing.length === 0) return result;

  if (fetchImpl) {
    for (const group of chunk(missing, 50)) {
      try {
        const response = await fetchImpl(`/api/prices?ids=${encodeURIComponent(group.join(','))}`);
        if (response?.ok) {
          const body = await response.json();
          for (const id of group) {
            const quote = body?.prices?.[id];
            if (quote) {
              result[id] = quote;
              cacheSet(id, quote);
            }
          }
        }
      } catch {
        // Offline or local fallback below.
      }
    }
  }

  for (const id of unique) {
    if (result[id]) continue;
    const fallback = estimatedQuoteFromCatalog(id, catalog);
    result[id] = fallback;
    cacheSet(id, fallback);
  }

  return result;
}

export default { fetchPrices, estimatedQuoteFromCatalog, clearPriceFeedCache };
