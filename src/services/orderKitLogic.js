const ORDERED_PREFIX = 'bikebrowser_order_kit_ordered_v1:';

export function kitStorageKey(kitId) {
  return `${ORDERED_PREFIX}${kitId || 'unsaved'}`;
}

export function loadOrderedMap(kitId, storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(kitStorageKey(kitId));
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveOrderedMap(kitId, ordered, storage = globalThis.localStorage) {
  storage?.setItem(kitStorageKey(kitId), JSON.stringify(ordered || {}));
}

export function linePrice(item) {
  const value = Number(item?.price ?? item?.estimatedPriceUsd);
  return Number.isFinite(value) ? value : 0;
}

export function summarizeOrder(items, ordered = {}) {
  const list = Array.isArray(items) ? items : [];
  let total = 0;
  let orderedTotal = 0;
  let orderedCount = 0;
  for (const item of list) {
    const price = linePrice(item);
    total += price;
    if (ordered[item.id]) {
      orderedTotal += price;
      orderedCount += 1;
    }
  }
  const remainingCount = list.length - orderedCount;
  return {
    total: Number(total.toFixed(2)),
    orderedTotal: Number(orderedTotal.toFixed(2)),
    remainingTotal: Number((total - orderedTotal).toFixed(2)),
    orderedCount,
    remainingCount,
    itemCount: list.length,
  };
}

export function nextUnorderedItem(items, ordered = {}) {
  return (items || []).find((item) => !ordered[item.id] && item.buyUrl) || null;
}

function csvEscape(value) {
  const text = String(value ?? '');
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

export function formatBomMarkdown(items, summary) {
  const lines = [
    '# Bike kit bill of materials',
    '',
    `Total: $${summary.total.toFixed(2)} · Ordered: $${summary.orderedTotal.toFixed(2)} · Remaining: $${summary.remainingTotal.toFixed(2)}`,
    '',
    '| Part | Category | Merchant | Price | Status | Stock | Ordered | Link |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ];
  for (const item of items || []) {
    lines.push(`| ${item.name || item.id} | ${item.category || item.slot || ''} | ${item.merchantName || ''} | $${linePrice(item).toFixed(2)} | ${item.status || 'estimated'} | ${item.inStock == null ? 'unknown' : (item.inStock ? 'in stock' : 'out of stock')} | ${item.ordered ? 'yes' : 'no'} | ${item.buyUrl || ''} |`);
  }
  return `${lines.join('\n')}\n`;
}

export function formatBomPlain(items, summary) {
  const lines = [
    'Bike kit bill of materials',
    `Total: $${summary.total.toFixed(2)}`,
    `Already ordered: $${summary.orderedTotal.toFixed(2)} (${summary.orderedCount})`,
    `Remaining to order: $${summary.remainingTotal.toFixed(2)} (${summary.remainingCount})`,
    '',
  ];
  for (const item of items || []) {
    lines.push(`- ${item.name || item.id} · ${item.merchantName || 'Catalog'} · $${linePrice(item).toFixed(2)} · ${item.status || 'estimated'} · ${item.buyUrl || 'no link'}`);
  }
  return `${lines.join('\n')}\n`;
}

export function formatBomCsv(items) {
  const header = ['id', 'name', 'category', 'merchantName', 'price', 'currency', 'status', 'inStock', 'buyUrl', 'ordered'];
  const rows = [header.join(',')];
  for (const item of items || []) {
    rows.push([
      item.id,
      item.name,
      item.category || item.slot,
      item.merchantName,
      linePrice(item).toFixed(2),
      item.currency || 'USD',
      item.status || 'estimated',
      item.inStock == null ? '' : String(Boolean(item.inStock)),
      item.buyUrl || '',
      item.ordered ? 'yes' : 'no',
    ].map(csvEscape).join(','));
  }
  return `${rows.join('\n')}\n`;
}

export function encodeKitShare({ slots = {}, goal = '', category = '', donorId = '' } = {}) {
  const pairs = Object.entries(slots)
    .filter(([, id]) => typeof id === 'string' && id)
    .map(([slot, id]) => `${slot}:${id}`);
  const params = new URLSearchParams();
  if (pairs.length) params.set('kit', pairs.join(','));
  if (goal) params.set('goal', goal);
  if (category) params.set('category', category);
  if (donorId) params.set('donor', donorId);
  return params.toString();
}

export function decodeKitShare(search) {
  const params = new URLSearchParams(String(search || '').replace(/^\?/, '').replace(/^#/, ''));
  const raw = params.get('kit') || '';
  const slots = {};
  for (const piece of raw.split(',').map((part) => part.trim()).filter(Boolean)) {
    const cut = piece.indexOf(':');
    if (cut <= 0) continue;
    const slot = piece.slice(0, cut);
    const id = piece.slice(cut + 1);
    if (slot && id) slots[slot] = id;
  }
  return {
    slots,
    goal: params.get('goal') || '',
    category: params.get('category') || '',
    donorId: params.get('donor') || '',
  };
}

export function shareKitUrl(origin, pathname, payload) {
  const query = encodeKitShare(payload);
  const base = `${origin || ''}${pathname || '/builder'}`;
  return query ? `${base}?${query}` : base;
}

export function fitCheckSummary(compatibility) {
  const findings = compatibility?.findings || [];
  const problems = findings.filter((finding) => finding.severity === 'incompatible').length;
  const warnings = findings.filter((finding) => finding.severity === 'warning').length;
  const verdict = compatibility?.verdict || '';
  if (problems) return { label: `${problems} problems`, detail: 'These parts do not fit yet' };
  if (warnings) return { label: `${warnings} warnings`, detail: 'These can fit, with a fix' };
  if (verdict === 'cannot_verify') return { label: 'Can’t check yet', detail: 'Some numbers still need a grown-up' };
  if (verdict === 'compatible') return { label: 'Compatible', detail: 'These parts fit' };
  return { label: 'Can’t check yet', detail: 'Some numbers still need a grown-up' };
}

export function kitIdFromSlots(slots = {}) {
  const ids = Object.values(slots).filter((value) => typeof value === 'string').sort();
  return ids.length ? `build-${ids.join('_')}`.slice(0, 180) : 'empty-build';
}
