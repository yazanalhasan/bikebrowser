const TOKEN_URL = 'https://api.ebay.com/identity/v1/oauth2/token';
const ITEM_URL = 'https://api.ebay.com/buy/browse/v1/item/';

function credentials(env) {
  const clientId = String(env?.EBAY_CLIENT_ID || '').trim();
  const clientSecret = String(env?.EBAY_CLIENT_SECRET || '').trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

async function fetchToken(creds, fetchImpl) {
  const basic = btoa(`${creds.clientId}:${creds.clientSecret}`);
  const response = await fetchImpl(TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope',
  });
  if (!response.ok) return null;
  const body = await response.json();
  return body?.access_token || null;
}

function money(value) {
  const amount = Number(value?.value ?? value);
  return Number.isFinite(amount) ? amount : null;
}

/**
 * Live eBay Browse API lookup. Only runs when a stored provider id is present.
 * Never calls the retired Finding API.
 */
export async function lookupEbayBrowse({ env, providerIds, fetchImpl = fetch }) {
  const creds = credentials(env);
  const itemId = String(providerIds?.ebayItemId || providerIds?.ebay || '').trim();
  if (!creds || !itemId) return null;

  try {
    const token = await fetchToken(creds, fetchImpl);
    if (!token) return null;
    const response = await fetchImpl(`${ITEM_URL}${encodeURIComponent(itemId)}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'X-EBAY-C-MARKETPLACE-ID': 'EBAY_US',
      },
    });
    if (!response.ok) return null;
    const item = await response.json();
    const price = money(item?.price);
    if (price == null) return null;
    return {
      status: 'live',
      price,
      currency: item?.price?.currency || 'USD',
      inStock: item?.estimatedAvailabilities?.[0]?.estimatedAvailabilityStatus
        ? item.estimatedAvailabilities[0].estimatedAvailabilityStatus !== 'OUT_OF_STOCK'
        : null,
      merchantName: item?.seller?.username ? `eBay · ${item.seller.username}` : 'eBay',
      buyUrl: item?.itemWebUrl || item?.itemAffiliateWebUrl || null,
      updatedAt: new Date().toISOString(),
      source: 'ebay-browse',
    };
  } catch {
    return null;
  }
}

export function ebayBrowseConfigured(env) {
  return Boolean(credentials(env));
}
