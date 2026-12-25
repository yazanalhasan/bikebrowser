/**
 * The NPC sheets hold their own contract.
 *
 * The old ratchet counted sheets and let everything else through. The
 * review mutated three things past it, and each one is a real way this
 * can break:
 *
 *   - the seed removed from a sheet's provenance (so nobody can
 *     regenerate it);
 *   - nita_idle.png blanked to fully transparent (the game draws
 *     nothing and nothing complains);
 *   - the generated registry hand-edited so maya_talk points at the
 *     idle png (the two sheets silently become one).
 *
 * Plus the one the review found in the art itself (MUST 7): a talk
 * sheet that is a separate render changes the character's clothes
 * when they speak. Talk sheets are derived from idle now, so that is
 * checkable: column 0 must be byte-identical to the idle sheet, and
 * the bob columns must be the same pixels one row higher.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root));
const readText = (p) => readFileSync(new URL(p, root), 'utf8');

const MANIFEST = JSON.parse(readText('docs/act1-art-manifest.json'));
const REGISTRY = readText('src/game/assets/act1ArtRegistry.js');

const CELL = 96;
const NAMES = ['pete', 'nita', 'maya', 'ramirez', 'mariam'];

const png = (slot) => PNG.sync.read(read(`public/assets/game/act1/characters/${slot}.png`));

/** One 96x96 cell, as a flat RGBA array. */
function cell(img, col, row) {
  const out = Buffer.alloc(CELL * CELL * 4);
  for (let y = 0; y < CELL; y += 1) {
    const src = ((row * CELL + y) * img.width + col * CELL) * 4;
    img.data.copy(out, y * CELL * 4, src, src + CELL * 4);
  }
  return out;
}

test('every character sheet has pixels in it', () => {
  // A fully transparent sheet loads, draws nothing, and raises nothing:
  // the game would show an invisible NPC and every count would still
  // add up. This is the positive assertion that absence cannot pass.
  for (const name of NAMES.concat(['jamilla'])) {
    for (const kind of ['idle', 'talk', 'walk']) {
      const file = `public/assets/game/act1/characters/${name}_${kind}.png`;
      if (!existsSync(new URL(file, root))) continue;
      const img = PNG.sync.read(read(file));
      let opaque = 0;
      for (let i = 3; i < img.data.length; i += 4) if (img.data[i] > 40) opaque += 1;
      const frac = opaque / (img.width * img.height);
      assert.ok(frac > 0.05,
        `${name}_${kind}.png is ${Math.round(frac * 1000) / 10}% opaque — a blank sheet`);
    }
  }
});

test('a talk sheet is its idle sheet, bobbing', () => {
  // MUST 7. Separate renders gave the same character different
  // clothes when speaking: measured 9-26% of pixels differing across
  // the whole sheet. Derived sheets cannot.
  for (const name of NAMES) {
    const idle = png(`${name}_idle`);
    const talk = png(`${name}_talk`);
    assert.equal(talk.width, idle.width, `${name}: sheet widths differ`);
    assert.equal(talk.height, idle.height, `${name}: sheet heights differ`);

    for (let row = 0; row < 4; row += 1) {
      assert.deepEqual(
        cell(talk, 0, row), cell(idle, 0, row),
        `${name} row ${row}: the resting talk frame must BE the idle frame`,
      );
      // Columns 1 and 3 are the same pixels one row up.
      for (const col of [1, 3]) {
        const t = cell(talk, col, row);
        const i = cell(idle, col, row);
        let diff = 0;
        for (let y = 0; y < CELL - 1; y += 1) {
          for (let x = 0; x < CELL; x += 1) {
            const a = (y * CELL + x) * 4;
            const b = ((y + 1) * CELL + x) * 4;
            for (let k = 0; k < 4; k += 1) if (t[a + k] !== i[b + k]) diff += 1;
          }
        }
        assert.equal(diff, 0,
          `${name} row ${row} col ${col}: a bob frame must be the idle frame `
          + 'lifted one pixel, not a different drawing');
      }
    }
  }
});

// Generated art with no seed in its provenance cannot be made again.
// 88 entries are already in that state — most of Act 1's props were
// generated before the manifest recorded seeds. That is debt, named
// here so it can only shrink: a NEW seedless entry fails, and when one
// of these gets its seed back the count comes down with it.
const SEEDLESS_DEBT = 87;

test('no new generated art arrives without a seed', () => {
  const seedless = MANIFEST.entries
    .filter((e) => e.origin === 'generated' && !(e.provenance || {}).seed)
    .map((e) => e.slot);
  assert.ok(seedless.length <= SEEDLESS_DEBT,
    `${seedless.length} generated entries have no seed, up from ${SEEDLESS_DEBT} — `
    + 'something new was added without one. (This count cannot say which; the '
    + 'character sheets, which are the ones that matter here, are named in the '
    + 'test below.)');
  if (seedless.length < SEEDLESS_DEBT) {
    assert.fail(`${seedless.length} seedless entries now — lower SEEDLESS_DEBT `
      + 'to lock the improvement in');
  }
});

test('the character sheets can all be regenerated', () => {
  // The sheets themselves, where the review removed a seed to see if
  // anything noticed. Derived sheets are exempt: they are made from
  // another sheet, not from a model.
  // Three sheets predate the manifest recording seeds. Named, so a
  // NEW sheet without one fails, and so nobody thinks these are fine.
  const NO_SEED_YET = new Set(['jamilla_idle', 'jamilla_walk', 'mariam_idle']);
  const missing = [];
  for (const entry of MANIFEST.entries) {
    if (entry.kind !== 'character_sheet') continue;
    if (entry.origin !== 'generated') continue;
    const p = entry.provenance || {};
    if (p.seed === undefined || p.seed === null || p.seed === '') missing.push(entry.slot);
  }
  const unexpected = missing.filter((slot) => !NO_SEED_YET.has(slot));
  assert.deepEqual(unexpected, [],
    `generated character sheets with no seed: ${unexpected.join(', ')}`);
  const fixed = [...NO_SEED_YET].filter((slot) => !missing.includes(slot));
  assert.deepEqual(fixed, [],
    `${fixed.join(', ')} has a seed now — take it out of NO_SEED_YET`);
});

test('a derived sheet says what it was derived from', () => {
  for (const entry of MANIFEST.entries) {
    if (!/_talk$/.test(entry.slot)) continue;
    assert.equal(entry.origin, 'derived',
      `${entry.slot}: a talk sheet is derived from its idle sheet, not rendered`);
    assert.ok(entry.provenance?.derived_from,
      `${entry.slot}: no derived_from in its provenance`);
    assert.equal(entry.provenance.derived_from, entry.slot.replace(/_talk$/, '_idle'));
  }
});

test('the registry is generated, not hand-edited', () => {
  // The review pointed maya_talk at the idle png by hand and nothing
  // caught it. Regenerating must be a no-op: if the committed file
  // differs from what the generator produces, someone edited it.
  // fileURLToPath, not pathname-with-the-slash-chopped-off. The old
  // line turned file:///C:/dev/... into "C:/dev/..." on Windows and
  // "home/..." on Linux — a relative path that does not exist, so the
  // test failed on the reviewer's box and nowhere else.
  // The generator writes LF and a Windows checkout holds CRLF, so compare
  // the text, not the line endings, and put the checked-out bytes back.
  const file = new URL('src/game/assets/act1ArtRegistry.js', root);
  let after;
  try {
    execFileSync('node', ['scripts/generate-act1-art-registry.mjs'],
      { cwd: fileURLToPath(root), stdio: 'pipe' });
    after = readFileSync(file, 'utf8');
  } finally {
    writeFileSync(file, REGISTRY);
  }
  const lf = (text) => text.replace(/\r\n/g, '\n');
  assert.equal(lf(after), lf(REGISTRY),
    'act1ArtRegistry.js differs from what the generator writes — it was '
    + 'hand-edited, or the manifest changed without regenerating');
});

test('the registry is checked out with the line endings the generator writes', () => {
  const attr = execFileSync('git', ['check-attr', 'eol', '--', 'src/game/assets/act1ArtRegistry.js'],
    { cwd: fileURLToPath(root), encoding: 'utf8' });
  assert.match(attr, /: eol: lf\s*$/,
    '.gitattributes must pin act1ArtRegistry.js to eol=lf');
});

test('each character sheet points at its own file', () => {
  // The hand-edit the review made was maya_talk -> maya_idle.png. Two
  // slots sharing one path is the shape of that bug.
  const paths = new Map();
  for (const entry of MANIFEST.entries) {
    // Character sheets only. Mr Chen is still a frame of the shared
    // atlas on purpose — the owner's call: keep his atlas frame until
    // his new sheet scores QA 4 or better.
    if (entry.kind !== 'character_sheet') continue;
    const p = entry.target_repo_path;
    assert.ok(p.endsWith(`${entry.slot}.png`),
      `${entry.slot} points at ${p}`);
    assert.ok(!paths.has(p), `${p} is claimed by both ${paths.get(p)} and ${entry.slot}`);
    paths.set(p, entry.slot);
  }
});

test('nothing flips a sprite by direction without asking the art', () => {
  // MUST 10. "Flip when moving left" is only right for art drawn
  // facing right; the poodle is drawn facing left and walked
  // backwards in 100% of its moving samples. faceTravel() reads the
  // picture's own `facing`, so a scene must go through it rather than
  // call setFlipX on a direction itself.
  const dir = new URL('../src/renderer/game/scenes/', import.meta.url);
  const offenders = [];
  for (const f of readdirSync(dir)) {
    if (!f.endsWith('.js')) continue;
    const src = readFileSync(new URL(f, dir), 'utf8');
    for (const m of src.matchAll(/setFlipX\s*\(([^)]*)\)/g)) {
      const arg = m[1];
      // A fixed true/false is a deliberate mirror of one drawing, not
      // a direction rule — that is fine.
      if (/^\s*(true|false)\s*$/.test(arg)) continue;
      // The review's own mutation: setFlipX(dx > 0) is the same bug
      // as setFlipX(dx < 0) with the sign the other way round, and
      // the first version of this guard only looked for the literal
      // text of the one it had seen.

      offenders.push(`${f}: setFlipX(${arg.trim()})`);
    }
  }
  assert.deepEqual(offenders, [],
    'these flip a sprite from a direction without consulting the art\'s '
    + 'own facing — use faceTravel(sprite, artKey, dx)');
});
