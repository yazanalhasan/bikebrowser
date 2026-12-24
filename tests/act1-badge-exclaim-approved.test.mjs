/**
 * The exclamation badge's source is approved by the owner, and the
 * approval is for this file.
 *
 * badge_exclaim.png (the marker over the steel sample and the quest
 * givers) came from Grok Bot GenerateImage, which is not on the
 * approved-source list; its manifest entry said "needs
 * review/registration". Owner decision, 2026-11-28 (c): "badge_exclaim
 * (Grok source): APPROVED by the owner. Record the provenance as
 * owner-approved."
 *
 * The approval is recorded against the file's hash, so a different
 * picture saved under the same name is not covered by it, and it is
 * for this one asset: the other entries from the same tool still say
 * what they said.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('docs/act1-art-manifest.json', root), 'utf8'));

function find(node, hit, out = []) {
  if (Array.isArray(node)) node.forEach((v) => find(v, hit, out));
  else if (node && typeof node === 'object') {
    if (hit(node)) out.push(node);
    Object.values(node).forEach((v) => find(v, hit, out));
  }
  return out;
}

const FILE = 'public/assets/game/act1/ui/badge_exclaim.png';
const entries = find(manifest, (o) => o.target_repo_path === FILE);

test('the badge has one manifest entry, and it records the owner approval', () => {
  assert.equal(entries.length, 1);
  const p = entries[0].provenance;
  assert.match(p.tool, /Grok Bot GenerateImage/, 'the source itself is still named');
  assert.doesNotMatch(p.tool, /needs review/, 'the entry still says it needs review');
  assert.equal(p.approval?.status, 'owner-approved');
  assert.equal(p.approval?.by, 'owner');
  assert.equal(p.approval?.date, '2026-11-28');
});

test('the approval is for the file that ships', () => {
  const sha = createHash('sha256').update(readFileSync(new URL(FILE, root))).digest('hex');
  assert.equal(entries[0].provenance.approval?.sha256_16, sha.slice(0, 16),
    'badge_exclaim.png is not the file the owner approved');
});

test('the approval does not spread to the other assets from the same tool', () => {
  const others = find(manifest, (o) => typeof o.slot === 'string'
    && o.target_repo_path !== FILE
    && /Grok Bot GenerateImage/.test(o.provenance?.tool || ''));
  assert.ok(others.length > 0);
  for (const o of others) {
    assert.equal(o.provenance.approval, undefined,
      `${o.slot} carries an approval nobody gave`);
  }
});
