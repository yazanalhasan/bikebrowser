export const FRESH_TTL_MS = 8 * 60 * 60 * 1000;
export const STALE_TTL_MS = 48 * 60 * 60 * 1000;
export const KV_TTL_SECONDS = 48 * 60 * 60;

const memoryStore = new Map();

export function resetMemoryCache() {
  memoryStore.clear();
}

function ageMs(record, now) {
  const stamp = Date.parse(record?.cachedAt || record?.updatedAt || '');
  if (!Number.isFinite(stamp)) return Number.POSITIVE_INFINITY;
  return Math.max(0, now - stamp);
}

export function classifyCacheRecord(record, now = Date.now()) {
  if (!record || typeof record !== 'object') return 'miss';
  const age = ageMs(record, now);
  if (age <= FRESH_TTL_MS) return 'fresh';
  if (age <= STALE_TTL_MS) return 'stale';
  return 'miss';
}

async function readKv(store, key) {
  if (!store || typeof store.get !== 'function') return null;
  try {
    const value = await store.get(key, { type: 'json' });
    if (value && typeof value === 'object') return value;
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch {
        return null;
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function writeKv(store, key, value) {
  if (!store || typeof store.put !== 'function') return;
  try {
    await store.put(key, JSON.stringify(value), { expirationTtl: KV_TTL_SECONDS });
  } catch {
    // Cache writes must never fail the price response.
  }
}

export async function readCachedPrice(env, key) {
  const kv = env?.PROFILE_STORE;
  if (kv) {
    const fromKv = await readKv(kv, key);
    if (fromKv) return fromKv;
  }
  return memoryStore.get(key) || null;
}

export async function writeCachedPrice(env, key, record) {
  memoryStore.set(key, record);
  await writeKv(env?.PROFILE_STORE, key, record);
}
