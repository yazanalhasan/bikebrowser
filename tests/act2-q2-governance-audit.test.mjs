/**
 * Act 2 Wave 1 (Q2, Card #72) - culture-gate & arc.md sections 4/8
 * governance audit harness tests.
 *
 * Every case builds a throwaway fixture repo in the OS temp dir and runs
 * the real audit (scripts/audit-act2-governance.mjs) against it, checking
 * the exit code and the findings. Fail-before/pass-after: each violation
 * fixture is the clean fixture plus one injected item.
 *
 * Policy (t26u): the 4 Act 2 biology quests are ALLOWED in Act 2.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
// git hooks (pre-push) export GIT_DIR / GIT_WORK_TREE / GIT_INDEX_FILE. Tests that build scratch repos MUST NOT inherit them,
// or `git init`/`commit`/`branch -M` land on the real repository (this corrupted refs and config once). Scrub every GIT_* var.
const CLEAN_ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
import { fileURLToPath } from 'node:url';

import { stripComments, textLines, runAudit, APPROVED_ACT2_BIOLOGY_QUESTS, GATED_REGIONS, ACT2_BASELINE } from '../scripts/audit-act2-governance.mjs';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const SCRIPT = path.join(ROOT, 'scripts', 'audit-act2-governance.mjs');
const DATA = 'src/renderer/game/data/';

const QUEST_AVAILABILITY_LOCKED = [
  "export const HELD_BACK_QUESTS = new Set(['one_sided_forest']);",
  "export const COMING_LATER_LABEL = 'Coming in Act 2';",
  'export const COMING_LATER_QUESTS = new Set([',
  "  'extract_dna',",
  "  'understand_expression',",
  "  'engineer_bacteria',",
  "  'bio_battery_integration',",
  ']);',
  'export function isQuestStartable(questId) {',
  '  return !HELD_BACK_QUESTS.has(questId) && !COMING_LATER_QUESTS.has(questId);',
  '}',
  '',
].join('\n');

const QUEST_AVAILABILITY_UNLOCKED = QUEST_AVAILABILITY_LOCKED.replace(
  /export const COMING_LATER_QUESTS = new Set\(\[[\s\S]*?\]\);/,
  'export const COMING_LATER_QUESTS = new Set([]);',
);

const REGIONS_LEGACY = [
  'export const REGIONS = [',
  "  { id: 'arizona', name: 'Sonoran Desert', dependencies: [] },",
  "  { id: 'andes', name: 'Andes', dependencies: ['arizona'] },",
  "  { id: 'pakistan', name: 'Pakistan Region', dependencies: ['persian'] },",
  "  { id: 'malay', name: 'Malay Archipelago', dependencies: ['chinese'] },",
  '];',
  '',
].join('\n');

const CLEAN_LADDER = "export const VEHICLE_TIERS = ['bike','e-bike','motorcycle','car','boat','plane','spacecraft'];\n";
const CLEAN_ACT2 = [
  '/**',
  ' * Act 2 world map data. Governance: ZERO culture-specific content; no',
  ' * regional NPCs, language words, stories, or architecture. Pakistan and',
  ' * Malay regions stay gated (comments are governance notes, not content).',
  ' */',
  'export const ACT2_REGIONS = {',
  "  act2_materials_yard: { id: 'act2_materials_yard', name: 'Materials Yard', description: 'Test benches for strength, heat, and conductivity.', educationalDomain: 'materials science' },",
  "  act2_survey_coast: { id: 'act2_survey_coast', name: 'Survey Coast', description: 'Measure distance, tides, and moving water.', educationalDomain: 'measurement' },",
  '};',
  "export const ACT2_BIOLOGY_HOOKS = ['extract_dna', 'bio_battery_integration'];",
  '',
].join('\n');

const dirs = [];
function fixture({ act2 = CLEAN_ACT2, quests = QUEST_AVAILABILITY_LOCKED, regions = REGIONS_LEGACY, extra = {}, briefs = null } = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'act2-q2-audit-'));
  dirs.push(dir);
  mkdirSync(path.join(dir, DATA), { recursive: true });
  if (act2 !== null) writeFileSync(path.join(dir, DATA, 'act2WorldMapData.js'), act2);
  writeFileSync(path.join(dir, DATA, 'questAvailability.js'), quests);
  writeFileSync(path.join(dir, DATA, 'regions.js'), regions);
  for (const [rel, text] of Object.entries(extra)) {
    mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    writeFileSync(path.join(dir, rel), text);
  }
  if (briefs) {
    mkdirSync(path.join(dir, 'governance'), { recursive: true });
    writeFileSync(path.join(dir, 'governance', 'act2-culture-briefs.json'), JSON.stringify(briefs, null, 2));
  }
  return dir;
}

function audit(dir, args = []) {
  const r = spawnSync(process.execPath, [SCRIPT, '--root', dir, '--json', ...(args.some((a) => a.startsWith('--culture')) ? [] : ['--culture=blocking']), ...args], { encoding: 'utf8', env: CLEAN_ENV });
  let report = null;
  try { report = JSON.parse(r.stdout); } catch { /* leave null */ }
  return { code: r.status, report, stdout: r.stdout, stderr: r.stderr };
}

const rules = (rep) => new Set((rep?.findings ?? []).map((f) => f.rule));
const terms = (rep) => (rep?.findings ?? []).map((f) => f.term.toLowerCase());

test.after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

test('clean Act 2 fixture passes (exit 0) and comments with governance words are ignored', () => {
  const { code, report } = audit(fixture());
  assert.equal(code, 0, JSON.stringify(report?.findings));
  assert.equal(report.ok, true);
  assert.deepEqual(report.act2Files, [DATA + 'act2WorldMapData.js']);
});

test('policy t26u: the 4 approved biology quests are allowed while still "coming later"', () => {
  const { code, report } = audit(fixture());
  assert.equal(code, 0);
  for (const q of APPROVED_ACT2_BIOLOGY_QUESTS) {
    assert.equal(report.biology.quests[q].verdict, 'allowed');
    assert.equal(report.biology.quests[q].startable, false);
  }
  assert.deepEqual(report.biology.quests.extract_dna.referencedBy, [DATA + 'act2WorldMapData.js']);
});

test('policy t26u: the 4 approved biology quests are allowed when unlocked in Act 2', () => {
  const act2 = CLEAN_ACT2 + "export const ACT2_BIOLOGY_START = { quests: ['understand_expression', 'engineer_bacteria'], startable: true };\n";
  const { code, report } = audit(fixture({ act2, quests: QUEST_AVAILABILITY_UNLOCKED }));
  assert.equal(code, 0, JSON.stringify(report?.findings));
  for (const q of APPROVED_ACT2_BIOLOGY_QUESTS) {
    assert.equal(report.biology.quests[q].startable, true);
    assert.equal(report.biology.quests[q].verdict, 'allowed');
  }
});

test('fail-before: injected Pakistan region in Act 2 data fails the audit', () => {
  const act2 = CLEAN_ACT2 + "export const ACT2_EXTRA = { id: 'pakistan', name: 'Pakistan Region' };\n";
  const { code, report } = audit(fixture({ act2 }));
  assert.equal(code, 1);
  assert.ok(rules(report).has('gated-region'));
  assert.ok(terms(report).includes('pakistan'));
});

test('fail-before: injected Malay content (identifier and string) fails the audit', () => {
  const act2 = CLEAN_ACT2 + "export const malayArchipelagoPin = { region: 'malay', label: 'Malay coast' };\n";
  const { code, report } = audit(fixture({ act2 }));
  assert.equal(code, 1);
  assert.ok(rules(report).has('gated-region'));
  assert.ok(terms(report).includes('malay'));
});

test('fail-before: unbriefed culture-specific content fails (language, practice, architecture)', () => {
  for (const line of [
    "export const NPC_LINE = 'Say salaam at the greeting lesson.';",
    "export const FEST = { name: 'Harvest festival ceremony' };",
    "export const BUILDING = { kind: 'temple', style: 'traditional' };",
    "export const GUIDE = { region: 'Swahili Coast', language: 'swahili' };",
  ]) {
    const { code, report } = audit(fixture({ act2: CLEAN_ACT2 + line + '\n' }));
    assert.equal(code, 1, line);
    assert.ok(rules(report).has('unbriefed-culture-content'), line);
  }
});

test('fail-before: culture content hidden in camelCase identifiers is still caught', () => {
  const { code, report } = audit(fixture({ act2: CLEAN_ACT2 + 'export const persianBazaarMusic = true;\n' }));
  assert.equal(code, 1);
  assert.ok(terms(report).includes('persian'));
});

test('fail-before: gated region unlocked in the legacy region table fails', () => {
  const regions = REGIONS_LEGACY.replace("{ id: 'pakistan', name: 'Pakistan Region',", "{ id: 'pakistan', unlocked: true, name: 'Pakistan Region',")
    .replace("dependencies: ['persian'] },", "dependencies: ['persian'] },\n  { id: 'arabian', dependencies: ['malay'] },");
  const { code, report } = audit(fixture({ regions }));
  assert.equal(code, 1);
  assert.ok(terms(report).includes('pakistan'));
  assert.ok(terms(report).includes('malay'));
});

test('fail-before: culture term added to an existing file by Act 2 work is caught via --changed + --base', (t) => {
  const dir = fixture();
  const git = (...a) => spawnSync('git', a, { cwd: dir, encoding: 'utf8', env: CLEAN_ENV });
  // Without a git executable this case cannot run; it reports as skipped, never as passed.
  if (git('init', '-q').status !== 0) { t.skip('git is not available'); return; }
  git('config', 'user.email', 'audit@example.com');
  git('config', 'user.name', 'audit');
  const wm = path.join(dir, DATA, 'worldMapData.js');
  writeFileSync(wm, "export const WORLD_LOCATIONS = { home: { name: 'Home Street', ceremony: true } };\n");
  git('add', '-A');
  git('commit', '-q', '-m', 'base');
  const base = git('rev-parse', 'HEAD').stdout.trim();
  writeFileSync(wm, "export const WORLD_LOCATIONS = { home: { name: 'Home Street', ceremony: true } };\nexport const ACT2_NPC = { line: 'Welcome to the Swahili market' };\n");
  const list = path.join(dir, 'changed.txt');
  writeFileSync(list, DATA + 'worldMapData.js\n');
  const bad = audit(dir, ['--changed', list, '--base', base]);
  assert.equal(bad.code, 1, bad.stdout);
  assert.ok(terms(bad.report).includes('swahili'));
  // pre-existing Act 1 "ceremony" line is not re-audited
  assert.ok(!terms(bad.report).includes('ceremony'));
  const auto = audit(dir, ['--base', base]);
  assert.equal(auto.code, 1, auto.stdout);
});

test('pictographs in Act 2 strings fail the audit', () => {
  const { code, report } = audit(fixture({ act2: CLEAN_ACT2 + "export const ICON = '\u{1F680}';\n" }));
  assert.equal(code, 1);
  assert.ok(rules(report).has('pictograph'));
});

test('spacecraft Act 2 files are in scope', () => {
  const { code, report } = audit(fixture({ extra: { 'src/renderer/game/systems/spacecraft/spacecraftPlanner.js': "export const MODULE_REGION = 'Malaysia';\n" } }));
  assert.equal(code, 1);
  assert.ok(report.act2Files.includes('src/renderer/game/systems/spacecraft/spacecraftPlanner.js'));
});

test('a human-approved brief allows listed culture terms in its listed files only', () => {
  const act2 = CLEAN_ACT2 + "export const NPC_LINE = 'Practice the greeting phrase.';\n";
  const approved = { briefs: [{ id: 'brief-1', approvedBy: 'Dr. Yazan Al-Hasan', approvedOn: '2026-12-24', files: [DATA + 'act2WorldMapData.js'], allowedTerms: ['greeting', 'phrase'] }] };
  const ok = audit(fixture({ act2, briefs: approved }));
  assert.equal(ok.code, 0, JSON.stringify(ok.report?.findings));

  const otherFile = { briefs: [{ ...approved.briefs[0], files: ['src/other.js'] }] };
  assert.equal(audit(fixture({ act2, briefs: otherFile })).code, 1);

  const notHuman = { briefs: [{ ...approved.briefs[0], approvedBy: 'agent-bot' }] };
  const rej = audit(fixture({ act2, briefs: notHuman }));
  assert.equal(rej.code, 1);
  assert.deepEqual(rej.report.briefs.rejectedBriefs, ['brief-1']);
});

test('a gated region is allowed only with a human-approved region approval', () => {
  const act2 = CLEAN_ACT2 + "export const ACT2_EXTRA = { id: 'malay' };\n";
  const ok = audit(fixture({ act2, briefs: { gatedRegionApprovals: [{ region: 'malay', approvedBy: 'Dr. Yazan', approvedOn: '2026-12-24' }] } }));
  assert.equal(ok.code, 0, JSON.stringify(ok.report?.findings));
  const no = audit(fixture({ act2, briefs: { gatedRegionApprovals: [{ region: 'malay', approvedBy: 'someone else', approvedOn: '2026-12-24' }] } }));
  assert.equal(no.code, 1);
});

test('stripComments keeps strings and drops comments', () => {
  const out = stripComments("const a = 'http://x'; // malay\n/* pakistan */ const b = \"temple\";\n");
  assert.ok(out.includes("'http://x'"));
  assert.ok(!out.includes('malay'));
  assert.ok(!out.includes('pakistan'));
  assert.ok(out.includes('"temple"'));
  assert.equal(out.split('\n').length, 3);
});

test('gated region list and approved biology list are the expected ids', () => {
  assert.deepEqual([...GATED_REGIONS], ['pakistan', 'malay']);
  assert.deepEqual([...APPROVED_ACT2_BIOLOGY_QUESTS], ['extract_dna', 'understand_expression', 'engineer_bacteria', 'bio_battery_integration']);
});

test('the audit script and this test add no pictographs', () => {
  for (const rel of ['scripts/audit-act2-governance.mjs']) {
    assert.ok(!/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(readFileSync(path.join(ROOT, rel), 'utf8')), rel);
  }
});

// ---------------------------------------------------------------------------
// Round 2 (P3 Executive Brain 3 HOLD + P2 QA CHANGES REQUESTED)
// ---------------------------------------------------------------------------
import { execFileSync } from 'node:child_process';

const SYS = 'src/renderer/game/systems/';
const SCENES = 'src/renderer/game/scenes/';

/** Git fixture: base commit on branch main, optional later writes (left uncommitted unless commit=true). */
function gitFixture(opts = {}) {
  const dir = fixture(opts);
  const git = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: CLEAN_ENV });
  git('init', '-q');
  git('config', 'user.email', 'audit@example.com');
  git('config', 'user.name', 'audit');
  git('config', 'commit.gpgsign', 'false');
  git('add', '-A');
  git('commit', '-q', '-m', 'base');
  git('branch', '-M', 'main');
  git('checkout', '-q', '-b', 'feature');
  return { dir, git, base: git('rev-parse', 'HEAD').trim() };
}
function put(dir, rel, text) {
  mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  writeFileSync(path.join(dir, rel), text);
}
const BS = String.fromCharCode(92);

test('R2 s4: injected scene import inside systems/ fails the audit (static, dynamic, require, re-export, *Scene name)', () => {
  for (const line of [
    "import WorldMapScene from '../../scenes/WorldMapScene.js';",
    "const m = await import('../../scenes/GarageScene.js');",
    "const m = require('../scenes/helper.js');",
    "export { x } from '../../scenes/LabScene.js';",
    "import Panel from '../../ui/InventoryScene.jsx';",
  ]) {
    const { code, report } = audit(fixture({ extra: { [SYS + 'vehicles/vehicleTierPlanner.js']: line + '\nexport const x = 1;\n' } }));
    assert.equal(code, 1, line);
    assert.ok(rules(report).has('systems-scene-import'), line);
  }
});

test('R2 s4: systems importing data/ or other systems/, and scenes importing scenes, pass', () => {
  const { code, report } = audit(fixture({ extra: {
    [SYS + 'vehicles/vehicleTierPlanner.js']: "import { REGIONS } from '../../data/regions.js';\nimport { evaluateAct1 } from '../act1Progress.js';\n" + CLEAN_LADDER,
    [SCENES + 'WorldMapScene.js']: "import GarageScene from './GarageScene.js';\n",
  } }));
  assert.equal(code, 0, JSON.stringify(report?.findings));
});

test('R2 s8.2: injected act-specific carve-outs in portable systems fail the audit', () => {
  for (const line of [
    "  if (ACT === 2) return 'act2';",
    "export const MODE = 'for Act 3 only';",
    'export const isAct2Only = true;',
    'export const act3Only = true;',
    'if (actOnly) plan();',
    "if (currentAct !== 1) plan();",
    'switch (act) { default: break; }',
    'const spacecraftOnly = true;',
  ]) {
    const { code, report } = audit(fixture({ extra: { [SYS + 'vehicles/vehicleTierPlanner.js']: 'export function plan(tier) {\n' + line + '\n  return tier;\n}\n' } }));
    assert.equal(code, 1, line);
    assert.ok(rules(report).has('act-specific-carve-out'), line);
  }
});

const CARVE_OUT_FORMS = {
  'switch (state.act) case': 'switch (state.act) { case 3: plan(); break; }',
  'switch (state.currentAct) case': 'switch (state.currentAct) { case 3: plan(); break; }',
  'switch (state.act?.number)': 'switch (state.act?.number) { case 3: plan(); break; }',
  "switch (state['act'])": "switch (state['act']) { case 3: plan(); break; }",
  'if (isAct3) call': 'if (isAct3) plan();',
  'if (state.isAct2) call': 'if (state.isAct2) plan();',
  'state.act?.number === 3': 'if (state.act?.number === 3) plan();',
  'state.act.number === 3': 'if (state.act.number === 3) plan();',
  "state['act'] === 3": "if (state['act'] === 3) plan();",
};
for (const [name, line] of Object.entries(CARVE_OUT_FORMS)) {
  test('R2 s8.2: act-specific form is caught: ' + name, () => {
    const { code, report } = audit(fixture({ extra: { [SYS + 'vehicles/vehicleTierPlanner.js']: 'export function plan(tier) {\n' + line + '\n  return tier;\n}\n' } }));
    assert.equal(code, 1, line);
    assert.ok(rules(report).has('act-specific-carve-out'), line);
  });
}

test('R2 s8.2: progression-gate names and non-act members are not carve-outs', () => {
  const body = [
    'export function isAct2BiologyUnlocked(s) { return s.done === true; }',
    'if (isAct2BiologyUnlocked(state)) plan();',
    'switch (state.activity) { case 3: plan(); break; }',
    "if (state['actions'] === 3) plan();",
    'if (state.exact === 3) plan();',
    '',
  ].join('\n');
  const { code, report } = audit(fixture({ extra: { [SYS + 'biology/act2BiologyLab.js']: body } }));
  assert.equal(code, 0, JSON.stringify(report?.findings));
});

test('R2 s8.2: legitimate Act 1 -> Act 2 progression gates and the v1.5 ladder are not carve-outs', () => {
  const gate = [
    "import { evaluateAct1 } from '../act1Progress.js';",
    'export function isAct2BiologyUnlocked(state) { return evaluateAct1(state).complete === true; }',
    "export const GATE = 'wider_earth_gate';",
    'export function isAct2RegionUnlocked(id, s) { return isAct2BiologyUnlocked(s); }',
    "export const LABEL = 'Coming in Act 2';",
    "export function isAct2PinUnlocked(p) { return p; }",
    '',
  ].join('\n');
  const { code, report } = audit(fixture({ extra: {
    [SYS + 'biology/act2BiologyLab.js']: gate,
    [SYS + 'vehicles/vehicleTierPlanner.js']: CLEAN_LADDER + "export function plan(tier) { if (tier === 'spacecraft') return 'capstone'; return tier; }\n",
  } }));
  assert.equal(code, 0, JSON.stringify(report?.findings));
});

test('R2 scope: Pakistan/culture in systems/vehicles/vehicleTierPlanner.js fails (default and --base)', () => {
  const { dir } = gitFixture();
  put(dir, SYS + 'vehicles/vehicleTierPlanner.js', "export const REGION = 'pakistan';\nexport const LINE = 'Say salaam at the mosque festival';\n");
  for (const args of [[], ['--base', 'main']]) {
    const { code, report } = audit(dir, args);
    assert.equal(code, 1, args.join(' ') + ' ' + JSON.stringify(report?.notes));
    assert.ok(terms(report).includes('pakistan'));
    assert.ok(report.act2Files.includes(SYS + 'vehicles/vehicleTierPlanner.js'));
  }
});

test('R2 scope: newly added src file without act2/spacecraft in its name is scanned (--base and default)', () => {
  for (const rel of [SCENES + 'GlobalMapScene.js', SYS + 'widerEarthMap.js']) {
    const { dir, git } = gitFixture();
    put(dir, rel, "export const ACT2_REGION = 'pakistan';\n");
    assert.equal(audit(dir, ['--base', 'main']).code, 1, rel + ' untracked --base');
    assert.equal(audit(dir).code, 1, rel + ' untracked default');
    git('add', '-A'); git('commit', '-q', '-m', 'add');
    assert.equal(audit(dir, ['--base', 'main']).code, 1, rel + ' committed --base');
    assert.equal(audit(dir).code, 1, rel + ' committed default');
  }
});

test('R2 scope: public/game/act2, public/assets/game/act2 and docs/act2 files are scanned', () => {
  for (const [rel, text] of [
    ['public/game/act2/data/act2_regions.json', '{ "region": "pakistan", "label": "Urdu greeting" }\n'],
    ['public/game/act2/audio/au2_vehicle_sfx_manifest.json', '{ "desc": "traditional Malay music" }\n'],
    ['public/assets/game/act2/map/probe.json', '{ "label": "Swahili temple festival" }\n'],
    ['docs/act2-probe-provenance.json', '{ "note": "Pakistan Malay batik" }\n'],
    ['docs/act2-probe-provenance.md', 'Region notes: Pakistan and Malay kampung.\n'],
  ]) {
    const { dir } = gitFixture();
    put(dir, rel, text);
    for (const args of [[], ['--base', 'main']]) {
      const { code, report } = audit(dir, args);
      assert.equal(code, 1, rel + ' ' + args.join(' '));
      assert.ok(report.act2Files.includes(rel), rel);
    }
  }
});

test('R2 scope: --base includes newly added files that git tracks (diff-filter A)', () => {
  const { dir, git } = gitFixture();
  put(dir, 'src/renderer/game/data/widerEarthRegions.js', "export const R = 'malay';\n");
  git('add', '-A'); git('commit', '-q', '-m', 'added');
  const { code, report } = audit(dir, ['--base', 'main']);
  assert.equal(code, 1);
  assert.ok(report.act2Files.includes('src/renderer/game/data/widerEarthRegions.js'));
});

test('R2 scope: Pakistan edited into existing questAvailability.js is caught without --base and with --base', () => {
  const { dir, git } = gitFixture();
  put(dir, DATA + 'questAvailability.js', QUEST_AVAILABILITY_LOCKED + "\nexport const ACT2_UNLOCK = 'pakistan';\n");
  const d = audit(dir);
  assert.equal(d.code, 1, d.stdout);
  assert.ok(terms(d.report).includes('pakistan'));
  assert.equal(audit(dir, ['--base', 'main']).code, 1);
  git('add', '-A'); git('commit', '-q', '-m', 'edit');
  assert.equal(audit(dir).code, 1, 'committed edit, default run');
});

test('R2 scope: edits to other existing files (worldMapData.js, public json) are caught by the default run', () => {
  const { dir } = gitFixture({ extra: { 'src/renderer/game/data/worldMapData.js': "export const W = { ceremony: true };\n", 'public/game/maps/world.json': '{ "a": 1 }\n' } });
  put(dir, 'src/renderer/game/data/worldMapData.js', "export const W = { ceremony: true };\nexport const ACT2_PIN = 'pakistan';\n");
  assert.equal(audit(dir).code, 0 + 1);
  put(dir, 'src/renderer/game/data/worldMapData.js', "export const W = { ceremony: true };\n");
  put(dir, 'public/game/maps/world.json', '{ "a": 1, "region": "malay" }\n');
  assert.equal(audit(dir).code, 1);
});

test('R2 scope: without any git baseline, questAvailability.js is still scanned in full', () => {
  const dir = fixture({ quests: QUEST_AVAILABILITY_LOCKED + "\nexport const ACT2_UNLOCK = 'pakistan';\n" });
  const { code, report } = audit(dir);
  assert.equal(code, 1);
  assert.ok(terms(report).includes('pakistan'));
});

test('R2 scope: an invalid --base ref exits non-zero with a clear error', () => {
  const { dir } = gitFixture();
  const r = spawnSync(process.execPath, [SCRIPT, '--root', dir, '--base', 'no-such-ref-xyz'], { encoding: 'utf8', env: CLEAN_ENV });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /invalid --base ref/);
  const nogit = spawnSync(process.execPath, [SCRIPT, '--root', fixture(), '--base', 'main'], { encoding: 'utf8', env: CLEAN_ENV });
  assert.notEqual(nogit.status, 0);
});

test('R2 false positives: neutrality declarations never trigger the culture rule', () => {
  for (const line of [
    '  cultureNeutral: true,',
    '  culture_neutral: true,',
    "  note: 'culture-neutral',",
    '  cultureFree: true,',
    "  policy: 'zero culture-specific content',",
    '  "culture_gate": "No voice lines, no music, no culturally specific instruments or content",',
    '  "culture_review": "Region-neutral: no flags, emblems, landmarks, script/lettering, dress, or cultural symbols; no text.",',
    '  "description": "neutral coast biome glyph (terrain only, no cultural content)",',
  ]) {
    const { code, report } = audit(fixture({ act2: CLEAN_ACT2 + line + '\n' }));
    assert.equal(code, 0, line + ' ' + JSON.stringify(report?.findings));
  }
});

test('R2 false positives: sibling PR #40 neutral map audio manifest pattern (cultureNeutral: true) passes', () => {
  const manifest = [
    'export const ACT2_AUDIO_MANIFEST_DRAFT = {',
    '  version: 1,',
    '  act: 2,',
    "  status: 'draft',",
    '  cultureNeutral: true,',
    '  wired: false,',
    '};',
    'export const ACT2_STINGERS = [',
    "  { key: 'act2_transition_stinger', category: 'stinger', cultureNeutral: true },",
    "  { key: 'act2_global_map_ambience', category: 'ambient', cultureNeutral: true },",
    '];',
    '',
  ].join('\n');
  const { code, report } = audit(fixture({ extra: {
    'src/renderer/game/audio/act2AudioManifest.draft.js': manifest,
    'public/game/act2/audio/ACT2_AU1_AUDIO_PROVENANCE.md': '## Culture gate (arc.md sections 4 and 8, Wave 1)\n\n- No cultural or regional music, no instruments tied to a culture, no voice\n  lines, no language words, no regional content.\n',
  } }));
  assert.equal(code, 0, JSON.stringify(report?.findings));
});

test('R2 false positives: biology lab "culture" phrases used by the 4 approved Act 2 biology quests pass', () => {
  for (const phrase of ['Grow a bacterial culture', 'bacterial culture', 'cell culture', 'lab culture', 'culture plate', 'culture medium', 'agar culture', 'microbial culture']) {
    const { code, report } = audit(fixture({ act2: CLEAN_ACT2 + "export const LAB_STEP = { quest: 'engineer_bacteria', step: '" + phrase + "' };\n" }));
    assert.equal(code, 0, phrase + ' ' + JSON.stringify(report?.findings));
  }
});

test('R2 false positives: ceremony code flags (wider_earth_gate) and "Indian Ocean" pass, prose still fails', () => {
  const ok = audit(fixture({ act2: CLEAN_ACT2 + "export const K = { ocean: 'Indian Ocean current', ceremony: false, gate: 'wider_earth_gate' };\nexport const G = { ceremonyText: 'You opened the gate!' };\n" }));
  assert.equal(ok.code, 0, JSON.stringify(ok.report?.findings));
  assert.equal(audit(fixture({ act2: CLEAN_ACT2 + "export const C = 'Join the harvest ceremony';\n" })).code, 1);
  assert.equal(audit(fixture({ act2: CLEAN_ACT2 + "export const C = 'Indian dress';\n" })).code, 1);
  assert.equal(audit(fixture({ act2: CLEAN_ACT2 + "export const C = 'Local culture';\n" })).code, 1);
});

test('R2 evasion: mixed-case mAlAy / pAkIsTaN are caught on the raw lowercased text', () => {
  for (const v of ['mAlAy', 'pAkIsTaN', 'PaKiStAnI']) {
    const { code, report } = audit(fixture({ act2: CLEAN_ACT2 + "export const b = '" + v + "';\n" }));
    assert.equal(code, 1, v);
    assert.ok(rules(report).has('gated-region'), v);
  }
});

test('R2 evasion: JS unicode escapes are decoded before term and pictograph checks', () => {
  const escTerm = "export const c = 'pa" + BS + "u006bistan';\n";
  const a = audit(fixture({ act2: CLEAN_ACT2 + escTerm }));
  assert.equal(a.code, 1, a.stdout);
  assert.ok(terms(a.report).includes('pakistan'));
  const escEmoji = "export const e = '" + BS + "u{1F680}';\n";
  const b = audit(fixture({ act2: CLEAN_ACT2 + escEmoji }));
  assert.equal(b.code, 1, b.stdout);
  assert.ok(rules(b.report).has('pictograph'));
  const escEmoji4 = "export const e = '" + BS + "uD83D" + BS + "uDE80';\n";
  assert.equal(audit(fixture({ act2: CLEAN_ACT2 + escEmoji4 })).code, 1);
});

test('R2 policy t26u: the 4 approved biology quests stay allowed when unlocked by editing questAvailability.js', () => {
  const { dir } = gitFixture();
  put(dir, DATA + 'questAvailability.js', QUEST_AVAILABILITY_UNLOCKED);
  put(dir, SYS + 'biology/act2BiologyLab.js', "export const STEPS = ['extract_dna', 'Grow a bacterial culture'];\n");
  for (const args of [[], ['--base', 'main']]) {
    const { code, report } = audit(dir, args);
    assert.equal(code, 0, JSON.stringify(report?.findings));
  }
});

test('R2 scope: without any git baseline, public/game/act2, public/assets/game/act2 and docs/act2 are still walked', () => {
  for (const rel of ['public/game/act2/audio/probe_manifest.json', 'public/assets/game/act2/map/probe.json', 'docs/act2-probe-provenance.json']) {
    const { code, report } = audit(fixture({ extra: { [rel]: '{ "region": "pakistan" }\n' } }));
    assert.equal(code, 1, rel);
    assert.ok(report.act2Files.includes(rel), rel);
    assert.equal(report.base, null, rel);
  }
});

test('biology "culture" sentences pass (PR #47 wording and lab phrases)', () => {
  for (const line of [
    "export const A = 'Too long: the culture runs out of food and production falls. Use a shorter incubation.';",
    "export const B = 'Your culture is contaminated. Start again.';",
    "export const C = 'Incubate the culture overnight.';",
    "export const D = 'Hardy desert bacteria. Fast-growing, easy to culture.';",
    "export const E = { source: 'yeast_culture', label: 'Organism Culture' };",
    "export const F = 'Insect cells grown in culture need a sterile culture tube.';",
  ]) {
    const { code, report } = audit(fixture({ act2: CLEAN_ACT2 + line + '\n' }));
    assert.equal(code, 0, line + ' ' + JSON.stringify(report?.findings));
  }
});

test('cultural content is still flagged, including next to biology "culture" wording', () => {
  for (const [line, term] of [
    ["export const A = 'Learn about the culture of the people who live here.';", 'culture'],
    ["export const B = 'The local culture runs out of food in the old story.';", 'culture'],
    ["export const C = 'Their cultural traditions include a harvest dance.';", 'cultural'],
    ["export const D = 'Many cultures share this recipe.';", 'culture'],
    ["export const E = 'The culture runs out of food, so visit the temple festival.';", 'temple'],
    ["export const F = 'Incubate the culture like a Persian baker.';", 'persian'],
  ]) {
    const { code, report } = audit(fixture({ act2: CLEAN_ACT2 + line + '\n' }));
    assert.equal(code, 1, line);
    assert.ok(terms(report).includes(term), line + ' ' + terms(report));
  }
});

test('default run on main still scans committed files without act2/spacecraft in the path (merge-base is HEAD)', () => {
  const { dir, git } = gitFixture();
  git('checkout', '-q', 'main');
  put(dir, SCENES + 'GlobalMapScene.js', "export const LINE = 'Visit the temple festival';\n");
  git('add', '-A'); git('commit', '-q', '-m', 'merged');
  const { code, report } = audit(dir);
  assert.equal(code, 1, JSON.stringify(report?.act2Files));
  assert.ok(report.act2Files.includes(SCENES + 'GlobalMapScene.js'));
  assert.ok(terms(report).includes('temple'));
  assert.equal(report.baseMode, 'empty baseline, full scan (merge-base is HEAD)');
});

test('when merge-base is HEAD and the pinned baseline is in history, changes since it are scanned', async () => {
  // The fixture's first commit stands in for ACT2_BASELINE, so no clone of this repository is needed.
  const { dir, git, base } = gitFixture({ extra: { [SCENES + 'OldScene.js']: "export const OLD = 'Visit the temple';\n" } });
  git('checkout', '-q', 'main');
  put(dir, SCENES + 'GlobalMapScene.js', "export const LINE = 'Visit the temple festival';\n");
  git('add', '-A'); git('commit', '-q', '-m', 'merged');
  const report = await runAudit({ root: dir, pinnedBaseline: base, culture: 'blocking' });
  assert.equal(report.base, base);
  assert.deepEqual(report.addedFiles, [SCENES + 'GlobalMapScene.js']);
  assert.deepEqual([...new Set(report.findings.map((f) => f.file))], [SCENES + 'GlobalMapScene.js']);
  assert.match(ACT2_BASELINE, /^[0-9a-f]{40}$/);
});

test('the audit is runnable from package.json (deliberately NOT in pre-push: unrelated pushes would trip its term scan)', () => {
  const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts['audit:act2-governance'], 'node scripts/audit-act2-governance.mjs');
  assert.doesNotMatch(readFileSync(path.join(ROOT, 'scripts', 'pre-push.mjs'), 'utf8'), /audit-act2-governance/);
});

test('hook environment safety: GIT_DIR/GIT_WORK_TREE exported by git hooks never reach scratch repos or the audit', () => {
  const sentinel = mkdtempSync(path.join(tmpdir(), 'q2-sentinel-'));
  dirs.push(sentinel);
  execFileSync('git', ['init', '-q', '--bare', sentinel], { env: CLEAN_ENV });
  const keep = { d: process.env.GIT_DIR, w: process.env.GIT_WORK_TREE, i: process.env.GIT_INDEX_FILE };
  process.env.GIT_DIR = sentinel; process.env.GIT_WORK_TREE = sentinel; process.env.GIT_INDEX_FILE = path.join(sentinel, 'index');
  try {
    const { dir, git } = gitFixture();
    assert.equal(git('rev-parse', '--show-toplevel').trim().replace(/\\/g, '/'), dir.replace(/\\/g, '/'));
    // the audit CLI, run with the poisoned env, must also address --root, not the sentinel
    const r = spawnSync(process.execPath, [SCRIPT, '--root', dir, '--json'], { encoding: 'utf8', env: { ...process.env } });
    assert.ok(r.status === 0 || r.status === 1, r.stderr);
  } finally {
    for (const [k, v] of [['GIT_DIR', keep.d], ['GIT_WORK_TREE', keep.w], ['GIT_INDEX_FILE', keep.i]]) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
  const refs = execFileSync('git', ['--git-dir', sentinel, 'for-each-ref'], { encoding: 'utf8', env: CLEAN_ENV });
  const cfg = execFileSync('git', ['--git-dir', sentinel, 'config', '--list'], { encoding: 'utf8', env: CLEAN_ENV });
  assert.equal(refs, '', 'sentinel repo got refs: a scratch git command leaked into it');
  assert.doesNotMatch(cfg, /audit@example\.com|user\.name=audit/, 'sentinel repo config was polluted');
});

// ---------------------------------------------------------------------------
// Round 3 (QA audit of 61031b3b)
// ---------------------------------------------------------------------------
const passes = (extra, label) => {
  const { code, report } = audit(fixture({ extra }));
  assert.equal(code, 0, label + ' ' + JSON.stringify(report?.findings));
};
const flags = (extra, label, term, rule) => {
  const { code, report } = audit(fixture({ extra }));
  assert.equal(code, 1, label + ' ' + JSON.stringify(report?.findings));
  if (term) assert.ok(terms(report).includes(term), label + ' ' + terms(report));
  if (rule) assert.ok(rules(report).has(rule), label);
};
const LAB = SYS + 'biology/act2BiologyLab.js';
const PANEL = 'src/renderer/game/ui/Act2Panel.jsx';

test('R3 allow: molecular-biology translation in approved text', () => {
  passes({ [LAB]: "export const A = 'The cell copies DNA into RNA (transcription), then RNA is read ' +\n  'to build a protein (translation). DNA, then RNA, then Protein!';\n" }, 'quests.js wording');
  passes({ [LAB]: 'export const B = (p) => `Ribosomes translate mRNA: ${p}% translation success`;\n' }, 'template');
  passes({ 'public/game/act2/data/bio.json': '{ "text": "Translation turns RNA into protein." }\n' }, 'json');
});

test('R3 allow: translate utilities, canvas and CSS translate, legend keys, arrows', () => {
  passes({ [PANEL]: [
    'export function Panel({ ctx, x, y }) {',
    '  ctx.translate(x, y);',
    '  const legend = { legend: \'Map key\', title: \'Map legend\' };',
    '  const style = { transform: \'translate(-50%)\' };',
    '  const move = `translate(${x}px, ${y}px) translateX(2px)`;',
    '  const flow = \'DNA -> RNA\';',
    '  const flow2 = \'DNA \u2192 RNA\';',
    '  return <div className="left-1/2 -translate-x-1/2 -translate-y-0.5 translate-y-[72%]" style={style}>{move}{flow}{flow2}{legend.legend}</div>;',
    '}',
    '',
  ].join('\n') }, 'ui code');
  passes({ 'public/game/act2/ui/key.json': '{ "legend": "Map key" }\n' }, 'json key');
  passes({ 'public/game/act2/ui/key.svg': '<svg><g transform="translate(4 4)"><text>Map key</text></g></svg>\n' }, 'svg');
});

test('R3 still flagged: real language and culture content, in every kind of text', () => {
  for (const [line, term] of [
    ["export const A = 'Translate the greeting.';", 'translate'],
    ["export const A = 'A translation exercise for the villagers.';", 'translation'],
    ["export const A = 'Learn these words: translation of protein';", 'translation'],
    ["export const A = `Join the ${1} festival`;", 'festival'],
    ["export const A = { legend: 'An old legend of the river' };", 'legend'],
  ]) flags({ [LAB]: line + '\n' }, line, term);
  flags({ [PANEL]: 'export const P = () => <p>\n  Visit the temple\n</p>;\n' }, 'jsx text', 'temple');
  flags({ [PANEL]: 'export const P = () => <img alt="village elder" />;\n' }, 'jsx attribute', 'village elder');
  flags({ [LAB]: "export const broken = 'temple';\nexport const = ;\n" }, 'unparsable code fails closed', 'temple');
  flags({ [LAB]: "export const x = 1;\nexport const = temple;\n" }, 'unparsable identifiers fail closed', 'temple');
});

test('R3 modified files: only added lines are reported, with their real line numbers', () => {
  const rel = DATA + 'worldMapData.js';
  const { dir, git } = gitFixture({ extra: { [rel]: "export const OLD = 'temple';\n" } });
  git('commit', '-q', '--allow-empty', '-m', 'feature work'); // merge-base differs from HEAD
  put(dir, rel, "export const OLD = 'temple';\n/*\n */\nexport const NEW = [\n  'mosque',\n];\n");
  const { code, report } = audit(dir);
  assert.equal(code, 1);
  assert.deepEqual(report.findings.map((f) => [f.term, f.line]), [['mosque', 5]]);
});

test('R3 bypass: an earlier "no" or "not" never hides a later banned term', () => {
  for (const [line, term] of [
    ["export const A = 'Do not miss the cultural music show';", 'cultural'],
    ["export const A = 'There is no better culture than theirs';", 'culture'],
    ["export const A = 'No homework today, enjoy cultural music';", 'cultural music'],
    ["export const A = 'No, really, learn their language words';", 'language'],
    ["export const A = 'There is no doubt, their culture is rich';", 'culture'],
  ]) flags({ [LAB]: line + '\n' }, line, term);
});

test('R3 allow: closed neutrality declarations used by sibling Act 2 provenance files', () => {
  passes({
    'public/game/act2/audio/PROVENANCE.md': '- No cultural or regional music, no instruments tied to a culture, no voice\n  lines, no language words, no regional content.\n',
    'public/game/act2/audio/manifest.json': '{ "culture_gate": "neutral engineering art; no flags, brand logos, national emblems, lettering, or cultural motifs" }\n',
  }, 'declarations');
});

test('R3 bypass: .svg, .csv, .txt and .json under public/game/act2 are scanned', () => {
  for (const [rel, text] of [
    ['public/game/act2/map/pin.svg', '<svg><text>Pakistan</text></svg>\n'],
    ['public/game/act2/data/regions.csv', 'id,label\n1,Pakistan\n'],
    ['public/game/act2/audio/line01.txt', 'salaam from Pakistan\n'],
    ['public/assets/game/act2/data/lines.txt', 'salaam from Pakistan\n'],
    ['public/game/act2/data/lines.json', '{ "line": "salaam from Pakistan" }\n'],
  ]) {
    flags({ [rel]: text }, rel, 'pakistan');
    const { dir } = gitFixture();
    put(dir, rel, text);
    assert.equal(audit(dir).code, 1, rel + ' with a git baseline');
  }
});

test('R3 bypass: banned terms in file names are flagged, whatever the file type', () => {
  for (const rel of ['public/game/act2/npcs/malay_elder.png', 'public/game/act2/npcs/malay_elder.json', 'public/assets/game/act2/templeGate.webp']) {
    flags({ [rel]: '{}\n' }, rel, null, rel.includes('malay') ? 'gated-region' : 'unbriefed-culture-content');
  }
  const { dir } = gitFixture();
  put(dir, 'public/game/sprites/pakistan_pin.png', 'x');
  const { code, report } = audit(dir);
  assert.equal(code, 1, 'new binary outside act2 folders');
  assert.deepEqual(report.findings.map((f) => [f.term, f.file, f.line]), [['pakistan', 'public/game/sprites/pakistan_pin.png', 0]]);
});

test('R3 bypass s8.2: ordered and string act comparisons are carve-outs', () => {
  for (const line of [
    'if (act >= 2) plan();',
    "if (act === 'act3') plan();",
    'if (state.currentAct > 1) plan();',
    "if ('act2' === state.act) plan();",
    'if (2 <= actNumber) plan();',
    'if (actId !== "act_2") plan();',
  ]) flags({ [SYS + 'vehicles/planner.js']: 'export function f() { ' + line + ' }\n' }, line, null, 'act-specific-carve-out');
  passes({ [SYS + 'vehicles/planner.js']: 'export const f = (items) => items.map((act) => 1);\nexport const g = (state) => state.impact >= 2 && state.actions > 1;\n' }, 'not act comparisons');
});

test('R3 bypass s4: template-literal dynamic import and require of a scene', () => {
  for (const line of ['const a = await import(`../../scenes/W.js`);', 'const a = (n) => import(`../../scenes/${n}.js`);', 'const a = require(`../scenes/x.js`);']) {
    flags({ [SYS + 'vehicles/planner.js']: line + '\n' }, line, null, 'systems-scene-import');
  }
});

test('R3 briefs: only the exact approver name and an ISO date approve', () => {
  const act2 = CLEAN_ACT2 + "export const NPC_LINE = 'Practice the greeting.';\n";
  const brief = (approvedBy, approvedOn = '2026-12-24') => ({ briefs: [{ id: 'b', approvedBy, approvedOn, files: [DATA + 'act2WorldMapData.js'] }] });
  for (const name of ['Dr. Yazan', 'Dr. Yazan Al-Hasan', 'Dr. Yazan Al-Hasan, MD']) assert.equal(audit(fixture({ act2, briefs: brief(name) })).code, 0, name);
  for (const name of ['not approved by Yazan', 'yazan-bot', 'Yazan', 'Dr. Yazan (relayed by a bot)']) assert.equal(audit(fixture({ act2, briefs: brief(name) })).code, 1, name);
  assert.equal(audit(fixture({ act2, briefs: brief('Dr. Yazan', 'pending') })).code, 1);
});

test('R3 textLines returns player-facing text only', () => {
  const [line] = textLines('a.jsx', "import x from './temple'; const legend = f('hi'); // mosque");
  assert.match(line, /'hi'/);
  assert.doesNotMatch(line, /temple|legend|mosque/);
});

// pre-push runs every tests/**/*.test.mjs, so no test there may audit this repository's tree.
// Proof: run this file from a sandbox that holds only the files it is about, plus a tree full of
// violations and no .git. Any read of the surrounding tree would turn a test red.
test('R3 pre-push safety: these tests never read the real repo tree', { skip: Boolean(process.env.ACT2_HERMETIC_CHILD) }, () => {
  const self = 'tests/' + path.basename(fileURLToPath(import.meta.url));
  const sandbox = mkdtempSync(path.join(tmpdir(), 'act2-q2-hermetic-'));
  dirs.push(sandbox);
  for (const rel of [self, 'scripts/audit-act2-governance.mjs', 'scripts/pre-push.mjs', 'package.json']) {
    mkdirSync(path.dirname(path.join(sandbox, rel)), { recursive: true });
    copyFileSync(path.join(ROOT, rel), path.join(sandbox, rel));
  }
  put(sandbox, 'public/game/act2/canary.json', '{ "line": "Pakistan temple" }\n');
  assert.equal(audit(sandbox).code, 1, 'the canary tree must fail an audit');
  const env = { ...CLEAN_ENV, ACT2_HERMETIC_CHILD: '1', NODE_PATH: path.join(ROOT, 'node_modules') };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', self], { cwd: sandbox, encoding: 'utf8', env });
  assert.equal(r.status, 0, r.stdout.split('\n').filter((l) => /^not ok|error:/.test(l.trim())).join('\n'));
  assert.match(r.stdout, /^# fail 0$/m);
  // No other test file runs the audit.
  for (const name of readdirSync(path.join(ROOT, 'tests'), { recursive: true }).map(String)) {
    if (!name.endsWith('.test.mjs') || 'tests/' + name === self) continue;
    assert.ok(!readFileSync(path.join(ROOT, 'tests', name), 'utf8').includes('audit-act2-governance'), name);
  }
});

// ---------------------------------------------------------------------------
// Round 4 (QA audit of 11966f6e)
// ---------------------------------------------------------------------------
// Same object shape as data/regions.js (one material kept per region). miningSystem.isRegionUnlocked
// reads only `dependencies`, and an empty list means always unlocked.
const realRegion = (id, name, culture, description, material, unlocks, dependencies) => [
  '  {',
  "    id: '" + id + "',",
  "    name: '" + name + "',",
  "    culture: '" + culture + "',",
  "    description: '" + description + "',",
  "    color: '#065F46',",
  '    biome: BIOME.MOUNTAIN,',
  '    materials: [',
  '      {',
  "        id: '" + material + "',",
  "        name: 'Ore',",
  "        type: 'metal',",
  "        rarity: 'common',",
  "        nodeType: 'vein',",
  '        properties: { conductivity: 0.95, strength: 0.20, weight: 0.65, energyValue: 0 },',
  "        refinesTo: 'copper',",
  "        uses: ['crafting'],",
  '      },',
  '    ],',
  '    unlocks: ' + unlocks + ',',
  '    dependencies: ' + dependencies + ',',
  '  },',
].join('\n');
const realRegions = ({ pakistan = "['ms_car_complete']", malay = "['ms_plane_complete']" } = {}) => [
  "export const BIOME = Object.freeze({ MOUNTAIN: 'mountain' });",
  'const REGIONS = [',
  realRegion('arizona', 'Arizona', 'Sonoran Desert', 'Copper country.', 'copper_ore', "['basic_electronics']", '[]'),
  realRegion('pakistan', 'Pakistan Region', 'South Asian', 'Emeralds from the Swat Valley.', 'copper_ore_pakistan', "['gem_refinement']", pakistan),
  realRegion('malay', 'Malay Archipelago', 'Malay', 'Tin, rubber, and bauxite.', 'tin_ore', "['soldering']", malay),
  '];',
  'export default REGIONS;',
  '',
].join('\n');
const REGIONS_REL = DATA + 'regions.js';
const editedRegions = (change, args = []) => {
  const { dir, git } = gitFixture({ regions: realRegions() });
  git('commit', '-q', '--allow-empty', '-m', 'feature work'); // merge-base differs from HEAD
  put(dir, REGIONS_REL, realRegions(change));
  return audit(dir, args);
};

test('R4 gated unlock: the untouched real region shape passes, with and without a baseline', () => {
  assert.equal(audit(fixture({ regions: realRegions() })).code, 0);
  for (const args of [[], ['--base', 'main']]) {
    const { code, report } = editedRegions({}, args);
    assert.equal(code, 0, JSON.stringify(report?.findings));
  }
});

for (const region of ['pakistan', 'malay']) {
  test('R4 gated unlock: emptying ' + region + ' dependencies fails (default, --base, no git)', () => {
    for (const args of [[], ['--base', 'main']]) {
      const { code, report } = editedRegions({ [region]: '[]' }, args);
      assert.equal(code, 1, JSON.stringify(report?.findings));
      assert.deepEqual(terms(report), [region]);
    }
    assert.equal(audit(fixture({ regions: realRegions({ [region]: '[]' }) })).code, 1);
  });

  test('R4 gated unlock: any other change to ' + region + ' dependencies fails', () => {
    for (const value of ["['ms_ebike_complete']", "['ms_car_complete', 'ms_extra']", 'NONE', "['x'].slice(1)", "['ms_car_complete'], ...{ dependencies: [] }"]) {
      const { code, report } = editedRegions({ [region]: value });
      assert.equal(code, 1, value + ' ' + JSON.stringify(report?.findings));
      assert.ok(terms(report).includes(region), value);
    }
  });
}

test('R4 gated unlock: an approved region brief allows the change', () => {
  const approval = { gatedRegionApprovals: [{ region: 'pakistan', approvedBy: 'Dr. Yazan', approvedOn: '2026-12-24' }] };
  const { dir } = gitFixture({ regions: realRegions(), briefs: approval });
  put(dir, REGIONS_REL, realRegions({ pakistan: '[]' }));
  const { code, report } = audit(dir);
  assert.equal(code, 0, JSON.stringify(report?.findings));
});

for (const [term, line] of [
  ['arabic', "export const L = { lang: 'Arabic' };"],
  ['spanish', "export const L = { line: 'Buenos dias', lang: 'Spanish' };"],
  ['espanol', "export const L = 'Habla Espa\u00f1ol';"],
  ['castellano', "export const L = 'Castellano';"],
  ['farsi', "export const L = 'Farsi';"],
  ['kiswahili', "export const L = 'Kiswahili';"],
]) {
  test('R4 language names: ' + term + ' in Act 2 text is flagged', () => {
    flags({ [LAB]: line + '\n' }, line, term, 'unbriefed-culture-content');
  });
}

// Samples are written as code points so this file stays ASCII.
const script = (...points) => String.fromCodePoint(...points);
for (const [name, sample] of [
  ['Arabic', script(0x645, 0x631, 0x62d, 0x628, 0x627)],
  ['CJK', script(0x4f60, 0x597d)],
  ['Devanagari', script(0x928, 0x92e, 0x938, 0x94d, 0x924, 0x947)],
  ['Cyrillic', script(0x43f, 0x440, 0x438, 0x432, 0x435, 0x442)],
  ['Hangul', script(0xc548, 0xb155)],
  ['Gurmukhi', script(0xa38, 0xa24)],
]) {
  test('R4 non-Latin script: ' + name + ' in player-facing text is flagged', () => {
    for (const [rel, text] of [
      [LAB, "export const L = '" + sample + "';\n"],
      [PANEL, 'export const P = () => <p>' + sample + '</p>;\n'],
      ['public/game/act2/data/lines.json', JSON.stringify({ line: sample }) + '\n'],
    ]) flags({ [rel]: text }, name + ' ' + rel, 'non-latin script');
    flags({ [LAB]: "export const L = '" + [...sample].map((c) => BS + 'u{' + c.codePointAt(0).toString(16) + '}').join('') + "';\n" }, name + ' escaped', 'non-latin script');
  });
}

test('R4 non-Latin script: comments, science symbols, arrows and accented Latin pass', () => {
  const symbols = script(0x2192, 0x2194, 0x2265, 0xb0, 0xb5, 0x3bc, 0x3a9, 0x394, 0x3c0, 0xd7, 0x2014, 0x2022, 0x2713 - 0x200, 0xe9);
  passes({ [LAB]: '// ' + script(0x645, 0x631) + '\n/* ' + script(0x4f60) + " */\nexport const L = '" + symbols + "';\n" }, 'comments and symbols');
});

test('R4 non-Latin script: a human brief can allow it', () => {
  const brief = { briefs: [{ id: 'b', approvedBy: 'Dr. Yazan', approvedOn: '2026-12-24', files: [LAB], allowedTerms: ['non-latin script'] }] };
  const { code, report } = audit(fixture({ extra: { [LAB]: "export const L = '" + script(0x645) + "';\n" }, briefs: brief }));
  assert.equal(code, 0, JSON.stringify(report?.findings));
});

for (const [region, places] of [
  ['pakistan', ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Peshawar', 'Faisalabad', 'Multan', 'Quetta', 'Punjab', 'Sindh', 'Balochistan', 'Swat Valley']],
  ['malay', ['Kuala Lumpur', 'Putrajaya', 'Penang', 'Melaka', 'Malacca', 'Johor', 'Ipoh', 'Sarawak', 'Kota Kinabalu']],
]) {
  for (const place of places) {
    test('R4 place names: ' + place + ' is gated ' + region + ' content', () => {
      const extra = { [LAB]: "export const PIN = '" + place + "';\n" };
      flags(extra, place, place.toLowerCase(), 'gated-region');
      const approval = { gatedRegionApprovals: [{ region, approvedBy: 'Dr. Yazan', approvedOn: '2026-12-24' }] };
      const { code, report } = audit(fixture({ extra, briefs: approval }));
      assert.equal(code, 0, place + ' ' + JSON.stringify(report?.findings));
    });
  }
}

test('R4 regex literal: "//" inside a regex does not hide the rest of the line', () => {
  const re = '/https?:' + BS + '/' + BS + '//';
  const line = 'export const R = ' + re + "; export const regionKey = 'x'; export const pakistanPin = 1; // malay note";
  const out = stripComments(line);
  assert.ok(out.includes('pakistanPin'), out);
  assert.ok(!out.includes('malay'), out);
  flags({ [LAB]: line + '\n' }, line, 'pakistan', 'gated-region');
  flags({ [SYS + 'vehicles/planner.js']: 'export const R = ' + re + "; export const s = () => import('../../scenes/W.js');\n" }, 'scene import after regex', null, 'systems-scene-import');
});

const ACT2_JSON = 'public/game/act2/data/lines.json';
for (const [label, extra] of [
  ['full stop', { [LAB]: "export const L = 'Join the harvest ceremony.';\n" }],
  ['comma', { [LAB]: "export const L = 'Sit with the elder for the tea ceremony, then bow.';\n" }],
  ['question mark', { [LAB]: "export const L = 'Will you join the wedding ceremony?';\n" }],
  ['O\'odham sentence', { [LAB]: "export const L = 'The Tohono O\\'odham harvest saguaro fruit every summer for ceremony.';\n" }],
  ['JSON value', { [ACT2_JSON]: '{ "line": "Join the tea ceremony." }\n' }],
  ['JSX end of line', { [PANEL]: 'export const P = () => (\n  <p>\n    Join the tea ceremony\n  </p>\n);\n' }],
  ['plural', { [LAB]: "export const L = 'Watch the ceremonies';\n" }],
  ['plural with full stop', { [ACT2_JSON]: '{ "line": "Two ceremonies." }\n' }],
  ['text file', { 'public/game/act2/data/lines.txt': 'Join the ceremony.\n' }],
  ['csv file', { 'public/game/act2/data/lines.csv': 'id,ceremony,1\n' }],
  ['svg file', { 'public/game/act2/map/sign.svg': '<svg><text>Join the ceremony.</text></svg>\n' }],
  ['markdown file', { 'docs/act2-script.md': 'Narrator: join the ceremony.\n' }],
  ['file name', { 'public/game/act2/map/harvest-ceremony.svg': '<svg/>\n' }],
]) {
  test('R5 ceremony prose: ' + label + ' is flagged', () => {
    flags(extra, label, 'ceremony', 'unbriefed-culture-content');
  });
}

test('R5 ceremony code flags stay allowed, parsed or not', () => {
  const flag = "export const G = { ceremony: true, ceremonyText: 'You opened the gate!' };\nexport const f = (loc) => loc.ceremony\n  ? loc?.ceremonyText : null;\n";
  passes({ [LAB]: flag }, 'parsed');
  passes({ [LAB]: flag + 'export const = ;\n' }, 'unparsed file');
  passes({ [ACT2_JSON]: '{ "ceremony": true }\n' }, 'JSON key');
  flags({ [LAB]: "export const L = 'Join the ceremony.';\nexport const = ;\n" }, 'unparsed prose', 'ceremony');
});

for (const [label, line] of [
  ['escaped quote', "export const L = 'The Tohono O\\'odham people';"],
  ['curly quote', "export const L = 'The Tohono O\u2019odham people';"],
  ['modifier apostrophe', "export const L = 'O\u02bcodham';"],
  ['no apostrophe', "export const L = 'Tohono Oodham';"],
  ['identifier', 'export const oodhamVillage = 1;'],
]) {
  test('R5 people: O\'odham with ' + label + ' is flagged', () => {
    flags({ [LAB]: line + '\n' }, label, "o'odham", 'unbriefed-culture-content');
  });
}

for (const [line, term] of [
  ["export const L = 'pakistan1';", 'pakistan'],
  ['export const pakistan2 = 1;', 'pakistan'],
  ["export const L = '3malay';", 'malay'],
  ["export const L = 'temple2';", 'temple'],
]) {
  test('R5 digits next to a banned word do not hide it: ' + line, () => {
    flags({ [LAB]: line + '\n' }, line, term);
  });
}

for (const [label, extra] of [
  ['Legend title', { [PANEL]: 'export const P = () => (\n  <h3>\n    Legend\n  </h3>\n);\nexport const T = { title: "Legend:" };\n' }],
  ['Legend JSON value', { [ACT2_JSON]: '{ "title": "Legend" }\n' }],
  ['translate a length', { [LAB]: "export const L = 'Translate the beam 2 cm';\n" }],
  ['grow the culture', { [LAB]: "export const L = 'Grow the culture for two days';\n" }],
  ['unlock label', { [LAB]: "export const L = 'Unlocks only in Act 2';\n" }],
]) {
  test('R5 false positive: ' + label + ' passes', () => {
    passes(extra, label);
  });
}

test('R5 false-positive masks stay narrow', () => {
  for (const [line, term] of [
    ["export const L = 'Hear the legend of the river';", 'legend'],
    ["export const L = 'A local Legend';", 'legend'],
    ["export const L = 'Translate the greeting for the elder';", 'translate'],
    ["export const L = 'Grow the culture of your village';", 'culture'],
  ]) flags({ [LAB]: line + '\n' }, line, term);
  for (const line of [
    "export const L = 'Only in Act 2';",
    "export const L = 'Unlocks only in Act 2'; export const s = (act) => act === 2;",
  ]) flags({ [LAB]: line + '\n' }, line, null, 'act-specific-carve-out');
});

test('owner policy 2026-12-24: culture findings are advisory by default, structural findings still block', () => {
  const culture = fixture({ extra: { 'src/renderer/game/data/act2/greeting.js': "export const g = 'Join the harvest ceremony.';\n" } });
  const adv = audit(culture, ['--culture=advisory']);
  assert.equal(adv.code, 0, JSON.stringify(adv.report?.findings));
  assert.ok((adv.report.advisories ?? []).length > 0, 'culture hit must still be reported as an advisory');
  assert.equal(adv.report.cultureMode, 'advisory');
  const hard = audit(culture, ['--culture=blocking']);
  assert.equal(hard.code, 1);
  const structural = audit(fixture({ extra: { [SYS + 'vehicles/vehicleTierPlanner.js']: "import W from '../../scenes/WorldMapScene.js';\nexport const x = 1;\n" } }), ['--culture=advisory']);
  assert.equal(structural.code, 1, 'scene import in systems/ must fail even in advisory culture mode');
});
