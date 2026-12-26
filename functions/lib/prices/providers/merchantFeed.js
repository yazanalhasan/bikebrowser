/**
 * Optional merchant JSON feed. Matches stored catalog ids only.
 * Expected shape: { items: [{ id, price, currency, inStock, merchantName, buyUrl }] }
 */
export async function lookupMerchantFeed({ env, id, fetchImpl = fetch, feedCache }) {
  const feedUrl = String(env?.MERCHANT_PRICE_FEED_URL || '').trim();
  if (!feedUrl) return null;

  try {
    let payload = feedCache?.payload;
    if (!payload) {
      const response = await fetchImpl(feedUrl);
      if (!response.ok) return null;
      payload = await response.json();
      if (feedCache) feedCache.payload = payload;
    }
    const items = Array.isArray(payload?.items) ? payload.items : (Array.isArray(payload) ? payload : []);
    const match = items.find((item) => String(item?.id || '') === id);
    if (!match) return null;
    const price = Number(match.price);
    if (!Number.isFinite(price)) return null;
    return {
      status: 'live',
      price,
      currency: match.currency || 'USD',
      inStock: match.inStock == null ? null : Boolean(match.inStock),
      merchantName: match.merchantName || match.merchant || 'Merchant feed',
      buyUrl: match.buyUrl || match.url || null,
      updatedAt: match.updatedAt || new Date().toISOString(),
      source: 'merchant-feed',
    };
  } catch {
    return null;
  }
}

export function merchantFeedConfigured(env) {
  return Boolean(String(env?.MERCHANT_PRICE_FEED_URL || '').trim());
}
