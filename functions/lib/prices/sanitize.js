const ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/;
export const MAX_PRICE_IDS = 50;

export function sanitizePriceIds(raw) {
  if (raw == null) {
    return { ok: false, error: 'ids is required', ids: [] };
  }
  const text = String(raw).trim();
  if (!text) {
    return { ok: false, error: 'ids is required', ids: [] };
  }

  const pieces = text.split(',').map((part) => part.trim()).filter(Boolean);
  if (pieces.length === 0) {
    return { ok: false, error: 'ids is required', ids: [] };
  }
  if (pieces.length > MAX_PRICE_IDS) {
    return { ok: false, error: `ids is capped at ${MAX_PRICE_IDS} per request`, ids: [] };
  }

  const ids = [];
  const seen = new Set();
  for (const piece of pieces) {
    if (!ID_PATTERN.test(piece)) {
      return { ok: false, error: `invalid id: ${piece}`, ids: [] };
    }
    if (seen.has(piece)) continue;
    seen.add(piece);
    ids.push(piece);
  }

  if (ids.length === 0) {
    return { ok: false, error: 'ids is required', ids: [] };
  }
  return { ok: true, error: null, ids };
}

export function cacheKey(id) {
  return `price:v1:${id}`;
}
