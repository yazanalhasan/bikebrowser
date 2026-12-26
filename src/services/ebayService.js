const axios = require('axios');

const EBAY_OAUTH_URL = 'https://api.ebay.com/identity/v1/oauth2/token';
const EBAY_BROWSE_SEARCH_URL = 'https://api.ebay.com/buy/browse/v1/item_summary/search';

function hasValidAppId() {
  const clientId = String(process.env.EBAY_CLIENT_ID || process.env.EBAY_APP_ID || '').trim();
  const clientSecret = String(process.env.EBAY_CLIENT_SECRET || '').trim();
  const looksPlaceholder = (value) => !value
    || value.includes('your_ebay_app_id_here')
    || value.includes('your-app-id')
    || value.includes('your_ebay_client');
  return Boolean(!looksPlaceholder(clientId) && !looksPlaceholder(clientSecret));
}

function normalizeBrowseItems(items = []) {
  return items.map((item) => {
    const price = Number(item.price?.value || 0);
    const shipping = Number(item.shippingOptions?.[0]?.shippingCost?.value || 0);
    const image = item.image?.imageUrl || item.thumbnailImages?.[0]?.imageUrl || '';

    return {
      id: item.itemId || `ebay-${Math.random().toString(36).slice(2, 8)}`,
      title: item.title || 'eBay listing',
      price,
      shipping,
      totalPrice: Number((price + shipping).toFixed(2)),
      rating: item.seller?.feedbackPercentage ? Number(item.seller.feedbackPercentage) / 20 : 4.0,
      image,
      source: 'ebay',
      sourceLabel: 'eBay',
      url: item.itemWebUrl || item.itemAffiliateWebUrl || '',
    };
  });
}

async function fetchBrowseToken() {
  const clientId = String(process.env.EBAY_CLIENT_ID || process.env.EBAY_APP_ID || '').trim();
  const clientSecret = String(process.env.EBAY_CLIENT_SECRET || '').trim();
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const response = await axios.post(
    EBAY_OAUTH_URL,
    'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope',
    {
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      timeout: 12000,
    },
  );
  return response.data?.access_token || null;
}

async function searchEbay(query, zipcode, limit = 6) {
  if (!hasValidAppId()) {
    return [];
  }

  try {
    const token = await fetchBrowseToken();
    if (!token) return [];

    const response = await axios.get(EBAY_BROWSE_SEARCH_URL, {
      params: {
        q: query,
        limit,
        filter: zipcode ? `deliveryPostalCode:${zipcode}` : undefined,
      },
      headers: {
        Authorization: `Bearer ${token}`,
        'X-EBAY-C-MARKETPLACE-ID': 'EBAY_US',
      },
      timeout: 12000,
    });

    return normalizeBrowseItems(response.data?.itemSummaries || []);
  } catch (error) {
    console.error('eBay Browse search error:', error.message);
    return [];
  }
}

module.exports = {
  searchEbay,
  hasValidAppId,
};
