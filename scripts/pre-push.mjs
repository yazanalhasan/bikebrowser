#!/usr/bin/env node
/**
 * The gate that stands between a broken tree and the branch.
 *
 * I pushed 9df6b224 with 361 of 362 unit tests passing: I ran the
 * suite in the same shell command as the commit and did not read the
 * result before pushing. The test that failed was one my own change
 * had invalidated. Nothing in the repo stopped it.
 *
 * This runs the three checks that are fast enough to run every time
 * and refuses the push if any of them fails. It does NOT run the
 * Playwright suites — those take twelve minutes and would make the
 * hook something people skip, which is worse than not having one.
 *
 * Install:  node scripts/pre-push.mjs --install
 * Bypass:   git push --no-verify   (and say so in the commit)
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

/**
 * The unit suite's size, as a floor.
 *
 * Node 23 changed the default test reporter, and the summary lines this
 * script reads ("# pass 370") are not printed by every reporter. On a
 * newer Node the counts came back NaN and the check fell through to
 * the exit code alone — which is exactly the hole that let me push
 * 9df6b224 with a failing test. `--test-reporter=tap` pins the format,
 * and this floor catches the other half: a run that collects far fewer
 * tests than the suite has is a broken run, not a pass.
 *
 * Raise it when the suite grows. 370 tests on 2026-11-28.
 */
const MIN_UNIT_TESTS = 350;

const CHECKS = [
  {
    name: 'unit tests',
    cmd: 'node',
    args: ['--test', '--test-reporter=tap', 'tests/**/*.test.mjs'],
    minPass: MIN_UNIT_TESTS,
  },
  { name: 'check-game-scenes', cmd: 'node', args: ['scripts/check-game-scenes.mjs'] },
  { name: 'check-save-system', cmd: 'node', args: ['scripts/check-save-system.mjs'] },
  { name: 'act2 governance audit', cmd: 'node', args: ['scripts/audit-act2-governance.mjs'] },
  // Builds, serves and opens the game. ~25s, and it is the only check
  // here that would have caught the boot crash of 2026-11-28: a const
  // used before its definition is valid JavaScript, so the build was
  // green while the error boundary replaced the whole game.
  { name: 'boot smoke', cmd: 'node', args: ['scripts/boot-smoke.mjs'] },
];

const HOOK = `#!/bin/sh
# Installed by scripts/pre-push.mjs. Runs the unit tests and the two
# gate scripts; refuses the push if any of them fails.
exec node scripts/pre-push.mjs
`;

function install() {
  const dir = execFileSync('git', ['rev-parse', '--git-path', 'hooks'],
    { cwd: ROOT, encoding: 'utf8' }).trim();
  const abs = path.isAbsolute(dir) ? dir : path.join(ROOT, dir);
  mkdirSync(abs, { recursive: true });
  const file = path.join(abs, 'pre-push');
  writeFileSync(file, HOOK, 'utf8');
  try { chmodSync(file, 0o755); } catch { /* windows */ }
  process.stdout.write(`installed ${file}\n`);
}

function run() {
  let failed = 0;
  for (const check of CHECKS) {
    process.stdout.write(`pre-push: ${check.name}... `);
    const r = spawnSync(check.cmd, check.args, {
      cwd: ROOT, encoding: 'utf8', shell: process.platform === 'win32',
    });
    const out = `${r.stdout || ''}${r.stderr || ''}`;
    // `node --test` exits non-zero on failure, but read the summary
    // too: a run that crashes before any test would otherwise look
    // like a pass to anything that only checks for the word "fail".
    const pass = Number((out.match(/^# pass (\d+)/m) || [])[1] ?? NaN);
    const smoke = /boot-smoke: the built game starts and draws\./.test(out);
    const fail = Number((out.match(/^# fail (\d+)/m) || [])[1] ?? NaN);
    const scenes = out.match(/Results: (\d+) passed, (\d+) failed/);
    let ok = r.status === 0;
    if (Number.isFinite(fail)) ok = ok && fail === 0 && pass > 0;
    if (check.minPass) {
      // A reporter that prints no summary, or a run that collected
      // almost nothing, must not read as a pass.
      const enough = Number.isFinite(pass) && pass >= check.minPass;
      if (!enough) {
        process.stdout.write(Number.isFinite(pass)
          ? `only ${pass} of at least ${check.minPass} tests ran — `
          : 'no test summary found — ');
      }
      ok = ok && enough;
    }
    if (scenes) ok = ok && Number(scenes[2]) === 0 && Number(scenes[1]) > 0;
    if (check.name === 'boot smoke') ok = ok && smoke;

    if (ok) {
      const count = Number.isFinite(pass) ? `${pass} pass`
        : (scenes ? `${scenes[1]} pass` : 'ok');
      process.stdout.write(`${count}\n`);
    } else {
      failed += 1;
      process.stdout.write('FAILED\n');
      process.stdout.write(out.split('\n').slice(-25).join('\n'));
      process.stdout.write('\n');
    }
  }

  if (failed) {
    process.stdout.write(
      `\npre-push: ${failed} check(s) failed — push refused.\n`
      + 'Fix them, or push with --no-verify and say so in the commit.\n',
    );
    process.exit(1);
  }
  process.stdout.write('pre-push: all checks passed.\n');
}

if (process.argv.includes('--install')) install();
else run();
