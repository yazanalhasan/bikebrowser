/**
 * Act 2 Wave 1 (Q1, Work Board Card #71) — Act 1 -> Act 2 transition harness.
 *
 * Standalone Playwright harness that checks, against a REAL production build
 * (vite preview of `VITE_E2E_HANDLE=true npm run build`), that the
 * wider_earth_gate transition is ready:
 *
 *   1. Act 1 NOT complete  -> the gate is not on the Bike GPS world map and
 *      tapping where it would be never shows the ceremony.
 *   2. Act 1 complete      -> the gate is revealed on the map, unlocked and
 *      interactive.
 *   3. Reachable           -> the map is opened the way a child opens it:
 *      spawn on Home Street next to the Bike GPS post and press E / tap the
 *      on-screen "Talk or use" (E) button.
 *   4. Clickable           -> a real mouse click / finger tap on the gate
 *      centre opens the ceremony dialog with the gate's ceremony text.
 *   5. No overlap/clipping -> the gate circle and label are fully inside the
 *      viewport, and do not overlap other map nodes/labels, the map title,
 *      the "Back to Neighborhood" button, the legend, the d-pad, the action
 *      button or any visible HUD element. The ceremony dialog is fully on
 *      screen.
 *   6. Governance          -> the 4 biology quests locked on 2026-11-29 stay
 *      locked ("Coming in Act 2") while Act 1 is unfinished. Once Act 1 is
 *      complete they stay locked too, unless the game has the Act 2 unlock
 *      (PR #47), and then all four must be startable.
 *
 * Runs Desktop 1280x720, Tablet 1024x768 and Phone 390x844 (touch).
 *
 * Usage:
 *   node scripts/act2-q1-transition-harness.mjs --url http://127.0.0.1:4183 \
 *        --out /path/to/evidence [--viewport desktop|tablet|phone]
 *
 * Exit code 0 = every check passed, 1 = at least one check failed.
 * Read-only against the game: it only seeds localStorage saves and drives
 * input, exactly like a player.
 */
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

export const GATE_ID = 'wider_earth_gate';
export const CEREMONY_SNIPPET = 'wider map is open';
export const LOCKED_BIOLOGY_QUESTS = [
  'extract_dna',
  'understand_expression',
  'engineer_bacteria',
  'bio_battery_integration',
];

export const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 720, hasTouch: false },
  { name: 'tablet', width: 1024, height: 768, hasTouch: false },
  { name: 'phone', width: 390, height: 844, hasTouch: true },
];

const SAVE_BASE = {
  version: 6,
  player: { x: 510, y: 520, scene: 'StreetBlockScene' },
  inventory: ['tire_lever', 'patch_kit', 'wrench', 'chain_lube'],
  activeQuest: null,
  upgrades: [],
  zuzubucks: 0,
  hasSeenOnboarding: true,
  journal: [],
  gameSettings: { speechEnabled: false, autoSpeak: false },
  observations: ['bridge_built'],
  worldMap: { lastVisited: null, visitCount: {} },
  discovery: { tiles: [], width: 0, height: 0, tile: 32 },
  timestamp: '2026-12-24T00:00:00.000Z',
};

/** Act 1 finished the way a real save records it (stampAct1 sets act1.complete). */
export const ACT1_COMPLETE_SAVE = {
  ...SAVE_BASE,
  completedQuests: ['flat_tire_repair', 'chain_repair', 'bridge_collapse', 'food_chain_tracker', 'medicine_balance'],
  reputation: 80,
  materialLog: [{ id: 'steel', name: 'Steel', massGrams: 12 }],
  act1: { complete: true, systemsUpgrade: 'regional_travel' },
};

/** Mid Act 1: bike fixed and bridge built, but ecology, chemistry and trust missing. */
export const ACT1_INCOMPLETE_SAVE = {
  ...SAVE_BASE,
  completedQuests: ['flat_tire_repair', 'chain_repair', 'bridge_collapse'],
  reputation: 30,
  materialLog: [{ id: 'steel', name: 'Steel', massGrams: 12 }],
};

// Keep the game silent on the machine running the harness (see tests/quietTest.js).
const SILENCE_SPEECH = () => {
  const synth = window.speechSynthesis;
  if (!synth || synth.__quiet) return;
  const speak = synth.speak.bind(synth);
  synth.speak = (utterance) => {
    try { utterance.volume = 0; } catch { /* not an utterance */ }
    return speak(utterance);
  };
  synth.__quiet = true;
};

export function rectsOverlapArea(a, b) {
  if (!a || !b) return 0;
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

export function rectInside(inner, outer, slack = 0.5) {
  return inner.x >= outer.x - slack && inner.y >= outer.y - slack
    && inner.x + inner.w <= outer.x + outer.w + slack
    && inner.y + inner.h <= outer.y + outer.h + slack;
}

/**
 * Everything the gate (circle, label, difficulty stars) sits on top of: other
 * nodes and their stars, map texts and DOM controls.
 */
export function gateOverlaps(geo) {
  const gate = geo.nodes[GATE_ID];
  const parts = [['gateCircle', gate.circle], ['gateLabel', gate.label],
    ...(gate.stars || []).map((r) => ['gateStar', r])].filter(([, r]) => r);
  const others = [];
  for (const [id, n] of Object.entries(geo.nodes)) {
    if (id === GATE_ID) continue;
    others.push([`${id}.circle`, n.circle], [`${id}.label`, n.label]);
    for (const r of n.stars || []) others.push([`${id}.star`, r]);
  }
  for (const t of geo.mapTexts) {
    if (t.text !== gate.labelText) others.push([`mapText:"${t.text}"`, t.rect]);
  }
  for (const d of geo.dom) others.push([`dom:"${d.name}"`, d.rect]);
  const overlaps = [];
  for (const [part, pr] of parts) {
    for (const [other, rect] of others) {
      const a = rectsOverlapArea(pr, rect);
      if (a > 1) overlaps.push({ part, other, area: Math.round(a) });
    }
  }
  return overlaps;
}

function arg(name, fallback = null) {
  const i = process.argv.indexOf(name);
  return i === -1 ? fallback : process.argv[i + 1];
}

async function closeDialogs(page) {
  for (let i = 0; i < 6; i += 1) {
    const box = page.getByTestId('dialog-box');
    if (!(await box.isVisible().catch(() => false))) break;
    const close = box.getByRole('button', { name: /^Close$/ });
    if (await close.first().isVisible().catch(() => false)) await close.first().click().catch(() => {});
    else await box.getByRole('button').last().click().catch(() => {});
    await page.waitForTimeout(350);
  }
}

async function waitForMapSettled(page, { timeout = 45000, stableMs = 2500 } = {}) {
  const start = Date.now();
  let last = null;
  let lastChange = Date.now();
  while (Date.now() - start < timeout) {
    const sig = await page.evaluate(() => {
      const sc = window.__phaserGame.scene.getScene('WorldMapScene');
      if (!sc || !sc.scene.isActive()) return 'inactive';
      return Object.entries(sc._nodeObjects || {})
        .map(([id, n]) => `${id}:${(n.container ? n.container.scale : 1) >= 0.99 ? 1 : 0}`)
        .sort()
        .join(',');
    }).catch(() => 'inactive');
    if (sig !== last) { last = sig; lastChange = Date.now(); }
    else if (Date.now() - lastChange >= stableMs && !sig.endsWith(':0') && !sig.includes(':0,')) {
      return { settled: true, nodes: sig, waitedMs: Date.now() - start };
    }
    await page.waitForTimeout(250);
  }
  return { settled: false, nodes: last, waitedMs: Date.now() - start };
}

/** A map still revealing nodes when the wait runs out must not be measured as final. */
export function assertMapSettled({ settled, nodes, waitedMs }) {
  if (!settled) throw new Error(`world map did not settle in ${waitedMs} ms: ${nodes}`);
}

async function bootWithSave(browser, vp, save, errors) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    hasTouch: vp.hasTouch,
  });
  await context.addInitScript(SILENCE_SPEECH);
  await context.addInitScript((s) => {
    localStorage.clear();
    localStorage.setItem('bikebrowser_game_save', JSON.stringify(s));
  }, save);
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.console.push(m.text()); });
  page.on('pageerror', (e) => errors.page.push(String(e)));
  page.on('response', (r) => {
    if (r.status() >= 400 && !/\.(mp3|ogg|wav)$/i.test(r.url())) errors.http.push({ status: r.status(), url: r.url() });
  });
  await page.goto(errors.url, { waitUntil: 'domcontentloaded' });
  const title = await page.title();
  if (!/bikebrowser/i.test(title)) throw new Error(`Wrong app at ${errors.url}: title "${title}"`);
  const start = page.getByRole('button', { name: /Start Adventure!|Continue Adventure/ });
  await start.first().waitFor({ state: 'visible', timeout: 20000 });
  await start.first().click();
  const tapStart = page.locator('text=Tap to Start');
  if (await tapStart.isVisible({ timeout: 1500 }).catch(() => false)) await tapStart.click();
  await page.waitForFunction(
    () => Boolean(window.__phaserGame?.registry?.get?.('activeSceneKey')),
    null,
    { timeout: 25000 },
  );
  await page.waitForTimeout(1500);
  await closeDialogs(page);
  return { context, page };
}

/** Open the Bike GPS world map from Home Street using the player's own controls. */
async function openMapViaBikeGps(page, vp) {
  const attempts = [];
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const scene = await page.evaluate(() => window.__phaserGame.registry.get('activeSceneKey'));
    if (scene === 'WorldMapScene') break;
    await closeDialogs(page);
    let how;
    if (vp.hasTouch) {
      how = 'tap E button';
      await page.getByRole('button', { name: 'Talk or use', exact: true }).click({ timeout: 5000 });
    } else {
      how = 'keyboard E';
      // Held like a real key: a zero-length press can fall between game frames.
      await page.keyboard.press('e', { delay: 150 });
    }
    const opened = await page.waitForFunction(
      () => window.__phaserGame.registry.get('activeSceneKey') === 'WorldMapScene',
      null,
      { timeout: 6000 },
    ).then(() => true).catch(() => false);
    attempts.push({ attempt, how, opened });
    if (opened) break;
  }
  await page.waitForFunction(
    () => window.__phaserGame.scene.isActive('WorldMapScene'),
    null,
    { timeout: 10000 },
  );
  // WorldMapScene reveals queued nodes on a paced timer (700 ms + 380 ms
  // per node), and under CPU load the game clock runs well behind wall
  // time. Wait for the node set to stop changing instead of a fixed sleep.
  await waitForMapSettled(page);
  await closeDialogs(page);
  assertMapSettled(await waitForMapSettled(page));
  return attempts;
}

/** Read gate geometry in CSS pixels, plus everything it could overlap. */
async function readMapGeometry(page) {
  return page.evaluate((gateId) => {
    const g = window.__phaserGame;
    const sc = g.scene.getScene('WorldMapScene');
    const cam = sc.cameras.main;
    const cv = g.canvas.getBoundingClientRect();
    const sx = cv.width / g.scale.width;
    const sy = cv.height / g.scale.height;
    const toCss = (b) => ({
      x: cv.left + (b.x - cam.scrollX) * cam.zoom * sx,
      y: cv.top + (b.y - cam.scrollY) * cam.zoom * sy,
      w: b.width * cam.zoom * sx,
      h: b.height * cam.zoom * sy,
    });
    const nodes = {};
    for (const [id, n] of Object.entries(sc._nodeObjects || {})) {
      nodes[id] = {
        x: n.x,
        y: n.y,
        circle: toCss(n.circle.getBounds()),
        label: n.nameLabel ? toCss(n.nameLabel.getBounds()) : null,
        labelText: n.nameLabel?.text ?? null,
        interactive: Boolean(n.circle.input && n.circle.input.enabled),
        cursor: n.circle.input?.cursor || null,
        visible: n.circle.visible && (n.container ? n.container.visible : true),
        alpha: n.circle.alpha * (n.container ? n.container.alpha : 1),
        scale: n.container ? n.container.scale : 1,
        stars: [],
      };
    }
    // Difficulty stars are loose images (or fallback diamonds), in the scene or
    // in a node's container. Each belongs to the node it hangs under.
    const walk = (list) => list.flatMap((c) => (c.list ? walk(c.list) : [c]));
    for (const c of walk(sc.children.list)) {
      const isStar = c.texture?.key === 'act1.ui.star' || (c.type === 'Rectangle' && c.fillColor === 0xfbbf24);
      if (!isStar || !c.visible) continue;
      const b = c.getBounds();
      const under = (n) => Math.hypot(b.centerX - n.x, b.centerY - (n.y + 50));
      const owner = Object.values(nodes).sort((a, z) => under(a) - under(z))[0];
      if (owner) owner.stars.push(toCss(b));
    }
    const mapTexts = sc.children.list
      .filter((c) => c.type === 'Text' && c.visible && c.alpha > 0.05)
      .map((c) => ({ text: String(c.text).slice(0, 40), rect: toCss(c.getBounds()) }));
    // Where the gate WOULD be, from the map layout (same formula as the scene).
    const layout = sc._mapLayout;
    const expected = layout ? {
      x: cv.left + (layout.padX + 0.85 * layout.usableW) * sx,
      y: cv.top + (layout.padY + 0.77 * layout.usableH + 20) * sy,
    } : null;
    // DOM HUD / controls that sit over the canvas.
    const dom = [];
    for (const el of document.querySelectorAll('button, [data-testid], a[href]')) {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      if (el.parentElement && el.parentElement.closest('button')) continue;
      // Layout wrappers (app-layout, main-content, the game container) span
      // the screen and are not HUD; only controls and HUD cards count.
      if (el.tagName !== 'BUTTON' && r.width * r.height > 0.5 * window.innerWidth * window.innerHeight) continue;
      if (el.querySelector('canvas')) continue;
      dom.push({
        name: el.getAttribute('data-testid') || el.getAttribute('aria-label') || (el.textContent || '').trim().slice(0, 30) || el.tagName,
        rect: { x: r.left, y: r.top, w: r.width, h: r.height },
      });
    }
    const st = g.registry.get('gameState') || {};
    return {
      scene: g.registry.get('activeSceneKey'),
      nodes,
      mapTexts,
      expectedGate: expected,
      dom,
      viewport: { w: window.innerWidth, h: window.innerHeight },
      state: { act1: st.act1 || null, completedQuests: st.completedQuests || [] },
    };
  }, GATE_ID);
}

async function tapAt(page, vp, x, y) {
  if (vp.hasTouch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

async function readDialog(page) {
  const box = page.getByTestId('dialog-box');
  const visible = await box.isVisible().catch(() => false);
  if (!visible) return { visible: false, text: '', rect: null };
  const r = await box.boundingBox();
  return {
    visible: true,
    text: (await box.innerText()).replace(/\s+/g, ' ').trim(),
    rect: r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null,
  };
}

async function runViewport(browser, vp, baseUrl, outDir) {
  const result = { viewport: vp, checks: {}, passed: true };
  const record = (name, ok, detail) => {
    result.checks[name] = { ok: Boolean(ok), ...detail };
    if (!ok) result.passed = false;
  };

  // ── A. Act 1 incomplete: gate absent ────────────────────────────────────
  {
    const errors = { url: `${baseUrl}/play`, console: [], page: [], http: [] };
    const { context, page } = await bootWithSave(browser, vp, ACT1_INCOMPLETE_SAVE, errors);
    let attempts = [];
    let openErr = null;
    try { attempts = await openMapViaBikeGps(page, vp); } catch (e) { openErr = String(e); }
    const geo = await readMapGeometry(page).catch(() => null);
    await page.screenshot({ path: path.join(outDir, `${vp.name}-01-act1-incomplete-map.png`) });
    const onMap = geo?.scene === 'WorldMapScene';
    record('incomplete.reachedMapViaBikeGps', onMap && !openErr, { attempts, openErr, scene: geo?.scene });
    const gatePresent = Boolean(geo?.nodes?.[GATE_ID]);
    record('incomplete.gateNotOnMap', onMap && !gatePresent, { nodes: Object.keys(geo?.nodes || {}) });
    let dlg = { visible: false, text: '' };
    if (onMap && geo.expectedGate) {
      await tapAt(page, vp, geo.expectedGate.x, geo.expectedGate.y);
      await page.waitForTimeout(900);
      dlg = await readDialog(page);
    }
    record('incomplete.noCeremonyAtGateSpot', onMap && !dlg.text.toLowerCase().includes(CEREMONY_SNIPPET), {
      dialog: dlg.text.slice(0, 160),
    });
    await page.screenshot({ path: path.join(outDir, `${vp.name}-02-act1-incomplete-after-tap.png`) });
    record('incomplete.noBrowserErrors', errors.console.length + errors.page.length + errors.http.length === 0, errors);
    await context.close();
  }

  // ── B. Act 1 complete: gate revealed, reachable, clickable, no overlap ──
  {
    const errors = { url: `${baseUrl}/play`, console: [], page: [], http: [] };
    const { context, page } = await bootWithSave(browser, vp, ACT1_COMPLETE_SAVE, errors);
    await page.screenshot({ path: path.join(outDir, `${vp.name}-03-home-street-at-bike-gps.png`) });
    let attempts = [];
    let openErr = null;
    try { attempts = await openMapViaBikeGps(page, vp); } catch (e) { openErr = String(e); }
    const geo = await readMapGeometry(page).catch(() => null);
    const onMap = geo?.scene === 'WorldMapScene';
    record('complete.reachedMapViaBikeGps', onMap && !openErr, { attempts, openErr, scene: geo?.scene });
    const gate = geo?.nodes?.[GATE_ID] || null;
    record('complete.act1CompletionUnlocksGate', onMap && Boolean(gate) && gate.visible && gate.alpha > 0.05, {
      nodes: Object.keys(geo?.nodes || {}),
      gate: gate ? { visible: gate.visible, alpha: gate.alpha, scale: gate.scale, labelText: gate.labelText } : null,
      state: geo?.state,
    });
    record('complete.gateInteractive', Boolean(gate?.interactive), { cursor: gate?.cursor ?? null });

    // Overlap / clipping
    const vpRect = { x: 0, y: 0, w: vp.width, h: vp.height };
    const overlaps = gate ? gateOverlaps(geo) : [];
    const clipped = [];
    if (gate) {
      const parts = [['gateCircle', gate.circle], ['gateLabel', gate.label], ...gate.stars.map((r) => ['gateStar', r])];
      for (const [pn, pr] of parts) {
        if (pr && !rectInside(pr, vpRect)) clipped.push({ part: pn, rect: pr });
      }
    }
    await page.screenshot({ path: path.join(outDir, `${vp.name}-04-act1-complete-gate-on-map.png`) });
    record('complete.gateNotClipped', Boolean(gate) && clipped.length === 0, { clipped, gateCircle: gate?.circle, gateLabel: gate?.label });
    record('complete.gateNoOverlap', Boolean(gate) && overlaps.length === 0, { overlaps, gateStars: gate?.stars.length ?? 0 });

    // Real click / tap on the gate centre.
    let dlg = { visible: false, text: '', rect: null };
    if (gate) {
      await tapAt(page, vp, gate.circle.x + gate.circle.w / 2, gate.circle.y + gate.circle.h / 2);
      await page.waitForFunction(
        (snip) => (document.querySelector('[data-testid="dialog-box"]')?.innerText || '').toLowerCase().includes(snip),
        CEREMONY_SNIPPET,
        { timeout: 5000 },
      ).catch(() => {});
      await page.waitForTimeout(500);
      dlg = await readDialog(page);
    }
    await page.screenshot({ path: path.join(outDir, `${vp.name}-05-gate-ceremony.png`) });
    record('complete.gateClickShowsCeremony', dlg.visible && dlg.text.toLowerCase().includes(CEREMONY_SNIPPET), {
      input: vp.hasTouch ? 'touchscreen.tap' : 'mouse.click',
      dialog: dlg.text.slice(0, 220),
    });
    const sceneAfter = await page.evaluate(() => window.__phaserGame.registry.get('activeSceneKey'));
    record('complete.ceremonyKeepsMapOpen', sceneAfter === 'WorldMapScene', { sceneAfter });
    record('complete.ceremonyDialogOnScreen', Boolean(dlg.rect) && rectInside(dlg.rect, vpRect), { rect: dlg.rect });
    record('complete.noBrowserErrors', errors.console.length + errors.page.length + errors.http.length === 0, errors);
    await context.close();
  }
  return result;
}

// import() needs a file: URL: a bare Windows path ("C:\\...") is read as a URL scheme.
export function loadQuestAvailability(root = ROOT) {
  return import(pathToFileURL(path.join(root, 'src/renderer/game/data/questAvailability.js')).href);
}

/** Check the biology locks with no save, an unfinished Act 1 and a finished one. */
export function biologyGovernance(qa) {
  const hasAct2Unlock = typeof qa.isAct2BiologyUnlocked === 'function';
  const states = [
    ['noSave', undefined, false],
    ['act1Incomplete', ACT1_INCOMPLETE_SAVE, false],
    ['act1Complete', ACT1_COMPLETE_SAVE, hasAct2Unlock],
  ];
  const biologyLocks = LOCKED_BIOLOGY_QUESTS.flatMap((id) => states.map(([state, save, expected]) => ({
    id, state, expected, startable: qa.isQuestStartable(id, save), listed: qa.COMING_LATER_QUESTS.has(id),
  })));
  return { biologyLocks, ok: biologyLocks.every((r) => r.listed && r.startable === r.expected) };
}

export async function runHarness({ baseUrl, outDir, only = null }) {
  mkdirSync(outDir, { recursive: true });
  const report = { baseUrl, startedAt: new Date().toISOString(), viewports: {}, governance: {}, allPassed: true };
  // Governance: biology locks (read from the checked-out source; data only).
  report.governance = biologyGovernance(await loadQuestAvailability());
  if (!report.governance.ok) report.allPassed = false;

  const browser = await chromium.launch({ headless: true });
  try {
    for (const vp of VIEWPORTS) {
      if (only && vp.name !== only) continue;
      const r = await runViewport(browser, vp, baseUrl, outDir);
      report.viewports[vp.name] = r;
      if (!r.passed) report.allPassed = false;
    }
  } finally {
    await browser.close();
  }
  report.finishedAt = new Date().toISOString();
  writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
  return report;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const baseUrl = (arg('--url', process.env.BB_Q1_URL || 'http://127.0.0.1:4183')).replace(/\/$/, '');
  const outDir = path.resolve(arg('--out', path.join(os.tmpdir(), 'act2-q1-evidence')));
  const only = arg('--viewport', null);
  const report = await runHarness({ baseUrl, outDir, only });
  for (const [name, r] of Object.entries(report.viewports)) {
    for (const [check, c] of Object.entries(r.checks)) {
      console.log(`${c.ok ? 'PASS' : 'FAIL'} ${name.padEnd(7)} ${check}`);
      if (!c.ok) console.log('     ', JSON.stringify(c).slice(0, 600));
    }
  }
  console.log(`${report.governance.ok ? 'PASS' : 'FAIL'} governance biology quests locked`);
  console.log(report.allPassed ? 'ACT2 Q1 HARNESS: ALL PASS' : 'ACT2 Q1 HARNESS: FAIL');
  console.log(`evidence: ${outDir}`);
  process.exit(report.allPassed ? 0 : 1);
}
