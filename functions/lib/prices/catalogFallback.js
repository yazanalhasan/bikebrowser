import catalogFile from '../../../data/builder/parts.json' with { type: 'json' };

const PARTS_BY_ID = new Map((catalogFile.parts || []).map((part) => [part.id, part]));

function httpsUrl(value) {
  const text = String(value || '').trim();
  if (!text) return null;
  try {
    const url = new URL(text);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.toString();
  } catch {
    return null;
  }
  return null;
}

export function catalogPart(id) {
  return PARTS_BY_ID.get(id) || null;
}

export function catalogBaseline(id, extras = {}) {
  const part = PARTS_BY_ID.get(id);
  const now = extras.updatedAt || new Date().toISOString();
  if (!part) {
    return {
      id,
      status: extras.status || 'estimated',
      price: null,
      currency: 'USD',
      inStock: null,
      merchantName: 'Catalog',
      buyUrl: null,
      updatedAt: now,
      source: extras.source || 'catalog-missing',
      name: id,
      category: null,
    };
  }

  const price = Number(part.estimatedPriceUsd);
  return {
    id,
    status: extras.status || 'estimated',
    price: Number.isFinite(price) ? price : null,
    currency: 'USD',
    inStock: extras.inStock === undefined ? null : extras.inStock,
    merchantName: extras.merchantName || part.brand || 'Catalog baseline',
    buyUrl: extras.buyUrl || httpsUrl(part.sourceUrl),
    updatedAt: extras.updatedAt || part.checkedAt || now,
    source: extras.source || 'catalog-baseline',
    name: `${part.brand || ''} ${part.model || id}`.trim(),
    category: part.category || null,
    providerIds: part.providerIds || null,
  };
}

export function catalogProviderIds(id) {
  const part = PARTS_BY_ID.get(id);
  return part?.providerIds && typeof part.providerIds === 'object' ? part.providerIds : {};
}
