import assert from 'node:assert/strict';
import test from 'node:test';

import {
  decodeKitShare,
  encodeKitShare,
  formatBomCsv,
  formatBomMarkdown,
  fitCheckSummary,
  kitIdFromSlots,
  nextUnorderedItem,
  summarizeOrder,
} from '../src/services/orderKitLogic.js';

const items = [
  { id: 'motor-bbs02-48', name: 'BBS02B', category: 'motor', merchantName: 'Bafang', price: 220, status: 'estimated', buyUrl: 'https://example.com/motor' },
  { id: 'battery-48-xt60', name: '48 V pack', category: 'battery', merchantName: 'Teaching', price: 160, status: 'estimated', buyUrl: 'https://example.com/battery' },
  { id: 'controller-48-uart-xt60', name: '48 V controller', category: 'controller', merchantName: 'Teaching', price: 80, status: 'live', buyUrl: 'https://example.com/controller' },
];

test('order totals and remaining-to-order math', () => {
  const empty = summarizeOrder(items, {});
  assert.equal(empty.total, 460);
  assert.equal(empty.orderedTotal, 0);
  assert.equal(empty.remainingTotal, 460);
  assert.equal(empty.remainingCount, 3);

  const partial = summarizeOrder(items, { 'motor-bbs02-48': true });
  assert.equal(partial.orderedTotal, 220);
  assert.equal(partial.orderedCount, 1);
  assert.equal(partial.remainingTotal, 240);
  assert.equal(partial.remainingCount, 2);
});

test('next unordered item skips checked parts', () => {
  const next = nextUnorderedItem(items, { 'motor-bbs02-48': true });
  assert.equal(next.id, 'battery-48-xt60');
});

test('markdown and CSV BOM formatting', () => {
  const summary = summarizeOrder(items, { 'battery-48-xt60': true });
  const markdown = formatBomMarkdown(items.map((item) => ({ ...item, ordered: item.id === 'battery-48-xt60' })), summary);
  assert.match(markdown, /# Bike kit bill of materials/);
  assert.match(markdown, /BBS02B/);
  assert.match(markdown, /Remaining: \$300.00/);

  const csv = formatBomCsv(items.map((item) => ({ ...item, ordered: item.id === 'battery-48-xt60' })));
  assert.match(csv, /^id,name,category,merchantName,price/);
  assert.match(csv, /battery-48-xt60/);
  assert.match(csv, /yes/);
});

test('fit check does not say Checked when the verdict is cannot_verify', () => {
  const summary = fitCheckSummary({ verdict: 'cannot_verify', findings: [{ severity: 'cannot_verify' }] });
  assert.equal(summary.label, 'Can’t check yet');
  assert.notEqual(summary.label, 'Checked');
  assert.doesNotMatch(summary.detail, /cannot_verify/);
  assert.match(summary.detail, /grown-up|numbers|check/i);
  assert.equal(fitCheckSummary({ verdict: 'compatible', findings: [] }).label, 'Compatible');
});

test('shareable kit URL encodes and decodes the same slots', () => {
  const slots = {
    frame: 'frame-mtb-standard-post-180',
    motor: 'motor-bbs02-48',
    battery: 'battery-48-xt60',
  };
  const encoded = encodeKitShare({ slots, goal: 'sweet_spot_mid_drive', category: 'e-bike', donorId: 'mid-drive-48' });
  const decoded = decodeKitShare(`?${encoded}`);
  assert.deepEqual(decoded.slots, slots);
  assert.equal(decoded.goal, 'sweet_spot_mid_drive');
  assert.equal(decoded.category, 'e-bike');
  assert.equal(decoded.donorId, 'mid-drive-48');
  assert.equal(kitIdFromSlots(slots).startsWith('build-'), true);
});
