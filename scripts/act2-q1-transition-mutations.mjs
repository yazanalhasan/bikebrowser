/**
 * Act 2 Wave 1 (Q1, Work Board Card #71) — mutation proof for the transition harness.
 *
 * Temporarily breaks the wider_earth_gate transition in the game source (or
 * the governance data), rebuilds the production bundle, runs the harness and
 * the Q1 unit tests, and requires that they FAIL. Every mutation is reverted
 * with `git checkout -- <file>` and the file hash is compared before/after.
 * Starts with an unmutated build + harness run that must PASS. A mutation
 * counts only for checks that did not already fail in that control run.
 *
 * Usage:
 *   node scripts/act2-q1-transition-mutations.mjs --port 4183 --out <evidence dir>
 *
 * Nothing mutated is ever committed: the script refuses to start if the
 * target source files have uncommitted changes.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i === -1 ? d : process.argv[i + 1]; };
const PORT = arg('--port', '4183');
const OUT = path.resolve(arg('--out', path.join(os.tmpdir(), 'act2-q1-mutations')));

const WMD = 'src/renderer/game/data/worldMapData.js';
const WMS = 'src/renderer/game/scenes/WorldMapScene.js';
const DB = 'src/renderer/game/systems/discoveryBridge.js';
const QA = 'src/renderer/game/data/questAvailability.js';

export const MUTATIONS = [
  {
    id: 'M1-gate-unlock-ignores-act1',
    file: WMD,
    why: 'gate unlocked before Act 1 is complete',
    apply: (s) => s.replace(
      /(wider_earth_gate: \{[\s\S]*?unlockReq: )\{ act1Complete: true \}/,
      '$1null',
    ),
  },
  {
    id: 'M2-gate-never-revealed',
    file: DB,
    why: 'Act 1 completion no longer reveals the gate (gate stuck in fog)',
    apply: (s) => s.replace('if (state.act1?.complete) {', 'if (false && state.act1?.complete) {'),
  },
  {
    id: 'M3-ceremony-disabled',
    file: WMD,
    why: 'gate click no longer shows the ceremony',
    apply: (s) => s.replace(/(wider_earth_gate: \{[\s\S]*?ceremony: )true/, '$1false'),
  },
  {
    id: 'M4-ceremony-text-lost',
    file: WMD,
    why: 'ceremony text no longer announces the wider map',
    apply: (s) => s.replace(/(wider_earth_gate: \{[\s\S]*?ceremonyText:\s*\n?\s*)'[^']*'/, "$1'Keep going.'"),
  },
  {
    id: 'M5-gate-not-clickable',
    file: WMS,
    why: 'unlocked nodes lose their click handler',
    apply: (s) => s.split("circle.on('pointerdown', () => this._selectLocation(loc));")
      .join("/* mutated: click handler removed */"),
  },
  {
    id: 'M6-gate-moved-onto-dry-wash',
    file: WMD,
    why: 'gate overlaps another map node',
    apply: (s) => s.replace(/(wider_earth_gate: \{[\s\S]*?mapPos: )\{ x: 0\.85, y: 0\.77 \}/, '$1{ x: 0.5, y: 0.55 }'),
  },
  {
    id: 'M7-gate-moved-offscreen',
    file: WMD,
    why: 'gate clipped outside the map',
    apply: (s) => s.replace(/(wider_earth_gate: \{[\s\S]*?mapPos: )\{ x: 0\.85, y: 0\.77 \}/, '$1{ x: 1.08, y: 0.77 }'),
  },
  {
    id: 'M8-biology-quest-unlocked',
    file: QA,
    why: 'a locked biology quest becomes startable',
    apply: (s) => s.replace(/  'extract_dna',\r?\n/, ''),
    unitOnly: true,
  },
];

const sha = (f) => createHash('sha256').update(readFileSync(path.join(ROOT, f))).digest('hex');
const run = (cmd, args, opts = {}) => spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts });

// npm and npx are .cmd shims on Windows and cannot be spawned without a shell,
// so run the same steps as `npm run build` through node itself.
const VITE = path.join('node_modules', 'vite', 'bin', 'vite.js');
export const BUILD_STEPS = [['scripts/write-build-info.mjs'], [VITE, 'build']];
export const previewArgs = (port) => [VITE, 'preview', '--port', port, '--strictPort', '--host', '127.0.0.1'];

function build() {
  const env = { ...process.env, VITE_E2E_HANDLE: 'true' };
  return BUILD_STEPS.every((args) => run(process.execPath, args, { env }).status === 0);
}

/**
 * A mutation counts as killed only when a check ran and failed that passed in
 * the unmutated control. A build that fails or a harness that crashes proves
 * nothing about the harness.
 */
export function isKilled({ unitOnly, harness, unit, control }) {
  if (unitOnly) return unit.exit === 1;
  if (!harness || harness.exit !== 1) return false;
  return harness.failed.some((line) => !control?.failed.includes(line));
}

/** Something already answering on the port would be tested in place of this build. */
export async function assertPortFree(port) {
  const busy = await fetch(`http://127.0.0.1:${port}/`).then(() => true, () => false);
  if (busy) throw new Error(`port ${port} is already in use`);
}

async function withPreview(fn) {
  await assertPortFree(PORT);
  const srv = spawn(process.execPath, previewArgs(PORT), { cwd: ROOT, stdio: 'ignore' });
  try {
    for (let i = 0; i < 60; i += 1) {
      try { const res = await fetch(`http://127.0.0.1:${PORT}/play`); if (res.ok) break; } catch { /* not up yet */ }
      await new Promise((r) => setTimeout(r, 500));
    }
    // --strictPort: an early exit means the port belongs to someone else.
    if (srv.exitCode !== null) throw new Error(`vite preview did not start on port ${PORT}`);
    return await fn();
  } finally {
    srv.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 800));
  }
}

function harness(tag) {
  const out = path.join(OUT, tag);
  const r = run(process.execPath, ['scripts/act2-q1-transition-harness.mjs', '--url', `http://127.0.0.1:${PORT}`, '--out', out]);
  writeFileSync(path.join(OUT, `${tag}.harness.txt`), (r.stdout || '') + (r.stderr || ''));
  const failed = (r.stdout || '').split('\n').filter((l) => l.startsWith('FAIL'));
  return { exit: r.status, failed };
}

function unit() {
  const r = run(process.execPath, ['--test', 'tests/act2-q1-transition-harness.test.mjs']);
  const failed = ((r.stdout || '') + (r.stderr || '')).split('\n').filter((l) => /^not ok/.test(l));
  return { exit: r.status, failed };
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const files = [...new Set(MUTATIONS.map((m) => m.file))];
  const dirty = run('git', ['status', '--porcelain', '--', ...files]).stdout.trim();
  if (dirty) {
    console.error('Refusing to mutate: target files have uncommitted changes:\n' + dirty);
    process.exit(2);
  }
  const before = Object.fromEntries(files.map((f) => [f, sha(f)]));
  const results = [];

  // Unmutated control first: what fails here says nothing about a mutation.
  let control = null;
  if (build()) control = await withPreview(() => harness('control-unmutated'));
  const controlUnit = unit();
  console.log(`control unmutated: harness=${control?.exit} unit=${controlUnit.exit}`);

  for (const m of MUTATIONS) {
    const orig = readFileSync(path.join(ROOT, m.file), 'utf8');
    const mutated = m.apply(orig);
    if (mutated === orig) {
      results.push({ id: m.id, error: 'mutation did not change the file (pattern not found)' });
      console.log(`ERROR ${m.id}: pattern not found`);
      continue;
    }
    writeFileSync(path.join(ROOT, m.file), mutated);
    let h = null;
    let u = null;
    try {
      u = unit();
      if (!m.unitOnly) {
        if (!build()) {
          h = { exit: 'build-failed', failed: ['build failed'] };
        } else {
          h = await withPreview(() => harness(m.id));
        }
      }
    } finally {
      run('git', ['checkout', '--', m.file]);
    }
    const restored = sha(m.file) === before[m.file];
    const killed = isKilled({ unitOnly: m.unitOnly, harness: h, unit: u, control });
    results.push({
      id: m.id, file: m.file, why: m.why, restored,
      harnessExit: h?.exit ?? null, harnessFailedChecks: h?.failed ?? null,
      unitExit: u.exit, unitFailed: u.failed,
      killed,
    });
    console.log(`${killed ? 'KILLED ' : 'SURVIVED'} ${m.id} (${m.why}) harness=${h ? h.exit : 'n/a'} unit=${u.exit} restored=${restored}`);
    if (h?.failed) for (const l of h.failed) console.log('    ' + l);
  }

  const restoredAll = files.every((f) => sha(f) === before[f]);
  // Leave a build of the restored source behind, not the last mutant's.
  const rebuilt = build();
  const summary = {
    mutations: results,
    restoredAll,
    control: { harnessExit: control?.exit ?? null, unitExit: controlUnit.exit },
    allKilled: results.every((r) => r.killed === true && r.restored === true),
    controlPassed: control?.exit === 0 && controlUnit.exit === 0,
  };
  writeFileSync(path.join(OUT, 'mutations.json'), JSON.stringify(summary, null, 2));
  console.log(`restored all source files: ${restoredAll}, rebuilt: ${rebuilt}`);
  console.log(summary.allKilled && summary.controlPassed && restoredAll ? 'MUTATION PROOF: PASS' : 'MUTATION PROOF: FAIL');
  process.exit(summary.allKilled && summary.controlPassed && restoredAll ? 0 : 1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
