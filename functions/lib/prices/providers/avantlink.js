/**
 * Optional AvantLink live lookup. Requires stored merchant SKU / product id.
 * Does not scrape merchant HTML.
 */
export async function lookupAvantLink({ env, providerIds, fetchImpl = fetch }) {
  const apiKey = String(env?.AVANTLINK_API_KEY || '').trim();
  const affiliateId = String(env?.AVANTLINK_AFFILIATE_ID || '').trim();
  const sku = String(providerIds?.avantlinkSku || providerIds?.avantlink || '').trim();
  const merchantId = String(providerIds?.avantlinkMerchantId || '').trim();
  if (!apiKey || !affiliateId || !sku) return null;

  try {
    const url = new URL('https://classic.avantlink.com/api.php');
    url.searchParams.set('module', 'ProductSearch');
    url.searchParams.set('output', 'json');
    url.searchParams.set('affiliate_id', affiliateId);
    url.searchParams.set('auth_key', apiKey);
    url.searchParams.set('search_term', sku);
    if (merchantId) url.searchParams.set('merchant_id', merchantId);

    const response = await fetchImpl(url.toString());
    if (!response.ok) return null;
    const body = await response.json();
    const rows = Array.isArray(body) ? body : (body?.products || body?.Results || []);
    const match = rows.find((row) => {
      const rowSku = String(row.sku || row.SKU || row.product_sku || '').trim();
      return rowSku && rowSku === sku;
    });
    if (!match) return null;
    const price = Number(match.retail_price || match.price || match.sale_price);
    if (!Number.isFinite(price)) return null;
    return {
      status: 'live',
      price,
      currency: 'USD',
      inStock: match.in_stock == null ? null : Boolean(match.in_stock),
      merchantName: match.merchant_name || match.merchant || 'AvantLink merchant',
      buyUrl: match.buy_url || match.product_url || match.url || null,
      updatedAt: new Date().toISOString(),
      source: 'avantlink',
    };
  } catch {
    return null;
  }
}

export function avantLinkConfigured(env) {
  return Boolean(String(env?.AVANTLINK_API_KEY || '').trim() && String(env?.AVANTLINK_AFFILIATE_ID || '').trim());
}
