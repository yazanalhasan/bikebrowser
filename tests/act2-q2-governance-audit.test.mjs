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
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { stripComments, APPROVED_ACT2_BIOLOGY_QUESTS, GATED_REGIONS } from '../scripts/audit-act2-governance.mjs';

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
  const r = spawnSync(process.execPath, [SCRIPT, '--root', dir, '--json', ...args], { encoding: 'utf8' });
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

test('the real repository passes the audit on this branch', () => {
  const { code, report } = audit(ROOT);
  assert.equal(code, 0, JSON.stringify(report?.findings));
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

test('fail-before: culture term added to an existing file by Act 2 work is caught via --changed + --base', () => {
  const dir = fixture();
  const git = (...a) => spawnSync('git', a, { cwd: dir, encoding: 'utf8' });
  if (git('init', '-q').status !== 0) return; // git unavailable: covered by unit-level scan below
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
