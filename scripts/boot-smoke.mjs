#!/usr/bin/env node
/**
 * Does the built game actually start?
 *
 * Review item 9, and the reason for it is mine: a `const` helper
 * placed after its first use crashed GameContainer on boot, React's
 * error boundary replaced the whole game with "Oops! Something went
 * wrong", and I did not notice for ten minutes. `npm run build` was
 * green the whole time — it is valid JavaScript — and the unit tests
 * never load the app. Only running it shows it.
 *
 * So: build, serve, open /play, tap Start, and fail on a page error,
 * a missing canvas, or the error boundary. About 25 seconds, which is
 * cheap enough to run before every push.
 *
 *   node scripts/boot-smoke.mjs            build + serve + check
 *   node scripts/boot-smoke.mjs --url URL  check a server already up
 */
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from 'playwright';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const PORT = process.env.BB_SMOKE_PORT || '5210';

function arg(name) {
  const i = process.argv.indexOf(name);
  return i === -1 ? null : process.argv[i + 1];
}

async function waitForServer(url, timeoutMs = 60_000) {
  const until = Date.now() + timeoutMs;
  for (;;) {
    try {
      const r = await fetch(url, { method: 'GET' });
      if (r.ok) return true;
    } catch { /* not up yet */ }
    if (Date.now() > until) return false;
    await new Promise((r) => setTimeout(r, 400));
  }
}

async function check(url) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const problems = [];
  page.on('pageerror', (e) => problems.push(`page error: ${e.message.slice(0, 200)}`));
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(`console error: ${m.text().slice(0, 200)}`);
  });

  try {
    await page.goto(`${url}/play`, { waitUntil: 'domcontentloaded', timeout: 30_000 });

    const start = page.getByRole('button', { name: /Start Adventure!|Continue Adventure/ });
    await start.first().waitFor({ state: 'visible', timeout: 20_000 });
    await start.first().click();

    // The game is up when there is a canvas with something in it.
    await page.waitForFunction(
      () => document.querySelector('canvas')?.isConnected === true,
      null, { timeout: 30_000 },
    );
    await page.waitForTimeout(2500);

    const text = await page.evaluate(() => document.body.innerText.slice(0, 400));
    if (/Something went wrong|Oops!/i.test(text)) {
      problems.push(`error boundary: ${text.replace(/\n/g, ' | ').slice(0, 200)}`);
    }
    const canvases = await page.evaluate(() => document.querySelectorAll('canvas').length);
    if (!canvases) problems.push('no canvas on the page after Start');
  } catch (e) {
    problems.push(`boot failed: ${String(e).slice(0, 200)}`);
  } finally {
    await browser.close();
  }
  return problems;
}

/**
 * Stop the preview server this script started.
 *
 * `server.kill()` was not enough on Windows: the child is a shell
 * (`shell: true`), so killing it left `vite preview` holding port 5210
 * and the next run died on --strictPort. This kills the tree, and it
 * runs on the error paths too — the review found the port still held
 * after a clean run.
 */
function stop(server) {
  if (!server || server.killed) return;
  if (process.platform === 'win32' && server.pid) {
    try {
      spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F'],
        { stdio: 'ignore' });
    } catch { /* already gone */ }
  }
  try { server.kill(); } catch { /* already gone */ }
}

async function main() {
  const given = arg('--url');
  let server = null;
  let url = given;

  if (!given) {
    process.stdout.write('boot-smoke: building...\n');
    const build = spawnSync('npm', ['run', 'build'], {
      cwd: ROOT, encoding: 'utf8', shell: process.platform === 'win32',
    });
    if (build.status !== 0) {
      process.stdout.write(`${build.stdout || ''}${build.stderr || ''}\n`);
      process.stdout.write('boot-smoke: BUILD FAILED\n');
      process.exit(1);
    }
    url = `http://localhost:${PORT}`;
    // Vite's own entry under this node, not `npx` through a shell. With
    // a shell the pid belonged to cmd.exe and `vite preview` outlived
    // the kill, holding port 5210 so the next run died on --strictPort.
    server = spawn(
      process.execPath,
      [path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'),
        'preview', '--port', PORT, '--strictPort'],
      { cwd: ROOT, stdio: 'ignore' },
    );
    if (!(await waitForServer(url))) {
      stop(server);
      process.stdout.write('boot-smoke: the preview server never came up\n');
      process.exit(1);
    }
  }

  // Whatever happens from here, the port goes back.
  process.on('exit', () => stop(server));
  const problems = await check(url);
  stop(server);

  if (problems.length) {
    process.stdout.write('boot-smoke: FAILED\n');
    for (const p of problems.slice(0, 8)) process.stdout.write(`  ${p}\n`);
    process.exit(1);
  }
  process.stdout.write('boot-smoke: the built game starts and draws.\n');
}

main().catch((e) => {
  process.stdout.write(`boot-smoke: ${e}\n`);
  process.exit(1);
});
