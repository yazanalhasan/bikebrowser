#!/usr/bin/env node
/**
 * Act 2 Wave 1 (Q2, Card #72) - culture-gate & arc.md sections 4/8
 * governance audit harness.
 *
 * Fails (exit 1) when Act 2 content:
 *   - adds unbriefed culture-specific content (regional NPCs, language words
 *     or voice lines, cultural practices, stories, architecture, cultural
 *     music) - arc.md section 7 "Cultural content ... generated without a
 *     human-authored design brief", sections 4/8 discipline;
 *   - adds or unlocks a gated region (Pakistan / Malay Archipelago), which
 *     arc.md sections 3 and 5 keep out of committed gameplay until their
 *     cultural content is authored by a human;
 *   - uses pictographs/emoji in Act 2 strings.
 *
 * Biology (policy update t26u): Dr. Yazan approved unlocking the 4 Act 2
 * biology quests (extract_dna, understand_expression, engineer_bacteria,
 * bio_battery_integration) in Act 2. The audit ALLOWS references to and
 * unlocks of these quests in Act 2 content, and accepts questAvailability.js
 * both with them in COMING_LATER_QUESTS (current main) and without them
 * (unlocked by Card #73). It reports their state; it never fails on it.
 *
 * Human briefs: an optional manifest (default
 * governance/act2-culture-briefs.json, override with --briefs FILE) lists
 * approvals. An entry counts only when approvedBy names the human owner
 * (Dr. Yazan) and approvedOn is set. Culture terms are allowed only in the
 * files an approved brief lists; gated regions only when an approved brief
 * lists the region id.
 *
 * Act 2 scope = files under src/ or public/layouts whose path contains
 * "act2" (any case) or "spacecraft" (the Act 2 spacecraft module work),
 * plus existing files that Act 2 work changed (listed in --changed FILE, or
 * computed from --base REF with git diff). Only the ADDED lines of changed
 * existing files are scanned, so Act 1 code is not re-audited. The legacy
 * region table src/renderer/game/data/regions.js is always checked for
 * gated-region wiring.
 *
 * Usage:
 *   node scripts/audit-act2-governance.mjs [--root DIR] [--base REF]
 *        [--changed FILE] [--briefs FILE] [--json]
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const APPROVED_ACT2_BIOLOGY_QUESTS = Object.freeze([
  'extract_dna',
  'understand_expression',
  'engineer_bacteria',
  'bio_battery_integration',
]);

export const GATED_REGIONS = Object.freeze(['pakistan', 'malay']);

/** Terms that mark culture-specific content. Matched case-insensitively. */
export const CULTURE_TERMS = Object.freeze({
  gated_region: [
    'pakistan', 'pakistani', 'urdu', 'punjabi', 'sindhi', 'pashto', 'balochi', 'karakoram', 'khewra',
    'malay', 'malays', 'malaysia', 'malaysian', 'melayu', 'batik', 'kampung', 'borneo',
  ],
  region_or_people: [
    'andes', 'andean', 'mexico', 'mexican', 'quechua', 'inca', 'aztec', 'maya', 'arabian', 'arab',
    'anatolia', 'anatolian', 'turkish', 'turkic', 'zagros', 'iran', 'iranian', 'persian', 'kurdish',
    'kurd', 'swahili', 'kenya', 'kenyan', 'tanzania', 'yunnan', 'xishuangbanna', 'mandarin',
    'chinese', 'navajo', 'hopi', 'hindi', 'india', 'indian',
    'indigenous', 'native american', 'tribe', 'tribal', 'levantine', 'bedouin',
  ],
  language: [
    'language', 'languages', 'greeting', 'greetings', 'hola', 'salaam', 'salam', 'marhaba',
    'shukran', 'gracias', 'phrase', 'phrases', 'vocabulary', 'translation', 'translate',
  ],
  practice_story_architecture_music: [
    'culture', 'cultural', 'cultures', 'tradition', 'traditional', 'temple', 'mosque', 'church',
    'shrine', 'pagoda', 'minaret', 'festival', 'ceremony', 'ritual', 'folklore', 'legend',
    'fairy tale', 'myth', 'mythology', 'cuisine', 'bazaar', 'souk', 'caravanserai',
    'yurt', 'folk song', 'folk music', 'cultural music', 'village elder', 'religious', 'sacred',
  ],
});

const HUMAN_APPROVER = /yazan/i;
const PICTOGRAPH = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}\u{FE0F}]/u;
const SCAN_EXT = new Set(['.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.json']);
const ACT2_PATH = /(^|[\/_-])act[-_]?2|spacecraft/i;

function arg(argv, name) {
  const i = argv.indexOf(name);
  return i === -1 ? null : argv[i + 1];
}

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const p = path.join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const norm = (p) => p.split(path.sep).join('/');

/** Remove comments from JS-like source, keeping string contents and newlines. */
export function stripComments(src) {
  let out = '';
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    const d = src[i + 1];
    if (c === '/' && d === '/') {
      while (i < n && src[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && d === '*') {
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) {
        if (src[i] === '\n') out += '\n';
        i++;
      }
      i += 2;
      continue;
    }
    if (c === "'" || c === '"' || c === '\u0060') {
      out += c;
      i++;
      while (i < n && src[i] !== c) {
        if (src[i] === '\\') { out += src[i] + (src[i + 1] ?? ''); i += 2; continue; }
        out += src[i];
        i++;
      }
      out += src[i] ?? '';
      i++;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

function termRegex(term) {
  const esc = term.replace(/[.*+?^\${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
  return new RegExp('(^|[^a-z0-9])' + esc + '(s|es)?($|[^a-z0-9])', 'i');
}
const TERM_LIST = Object.entries(CULTURE_TERMS).flatMap(([category, terms]) =>
  terms.map((term) => ({ category, term, re: termRegex(term) })));

/** Split identifiers so camelCase / snake_case names are scanned as words. */
function words(text) {
  return text
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_\-./]+/g, ' ');
}

function isHumanApproved(entry) {
  return Boolean(entry && typeof entry === 'object'
    && typeof entry.approvedBy === 'string' && HUMAN_APPROVER.test(entry.approvedBy)
    && typeof entry.approvedOn === 'string' && entry.approvedOn.trim());
}

export function loadBriefs(root, briefsPath) {
  const file = briefsPath ? path.resolve(briefsPath) : path.join(root, 'governance', 'act2-culture-briefs.json');
  const label = norm(path.relative(root, file));
  if (!existsSync(file)) return { file: label, present: false, culture: [], regions: [], rejected: [] };
  let data;
  try { data = JSON.parse(readFileSync(file, 'utf8')); } catch (e) {
    return { file: label, present: true, culture: [], regions: [], rejected: ['unreadable: ' + e.message] };
  }
  const culture = [];
  const regions = [];
  const rejected = [];
  for (const b of Array.isArray(data.briefs) ? data.briefs : []) {
    if (!isHumanApproved(b)) { rejected.push(b?.id ?? '(unnamed brief)'); continue; }
    culture.push({ id: b.id ?? '(unnamed brief)', files: (b.files ?? []).map(norm), terms: (b.allowedTerms ?? []).map((t) => String(t).toLowerCase()) });
  }
  for (const r of Array.isArray(data.gatedRegionApprovals) ? data.gatedRegionApprovals : []) {
    if (!isHumanApproved(r)) { rejected.push('region:' + (r?.region ?? '?')); continue; }
    regions.push(String(r.region).toLowerCase());
  }
  return { file: label, present: true, culture, regions, rejected };
}

function briefAllowsTerm(briefs, rel, term) {
  return briefs.culture.some((b) => b.files.includes(rel) && (b.terms.length === 0 || b.terms.includes(term)));
}

function changedFiles(root, base, changedList) {
  if (changedList) {
    return readFileSync(changedList, 'utf8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean).map(norm);
  }
  if (!base) return [];
  try {
    const out = execFileSync('git', ['diff', '--name-only', '--diff-filter=M', base], { cwd: root, encoding: 'utf8' });
    return out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).map(norm);
  } catch {
    return [];
  }
}

/** Added lines of a modified file versus base; null when no diff is available. */
function addedLines(root, base, rel) {
  if (!base) return null;
  try {
    const diff = execFileSync('git', ['diff', '-U0', base, '--', rel], { cwd: root, encoding: 'utf8' });
    return diff.split(/\r?\n/).filter((l) => l.startsWith('+') && !l.startsWith('+++')).map((l) => l.slice(1)).join('\n');
  } catch {
    return null;
  }
}

function scanText(rel, text, briefs, findings, isJson) {
  const code = isJson ? text : stripComments(text);
  code.split('\n').forEach((line, idx) => {
    if (!line.trim()) return;
    const hay = words(line).toLowerCase();
    for (const { category, term, re } of TERM_LIST) {
      if (!re.test(hay)) continue;
      const gated = category === 'gated_region';
      const regionId = /malay|batik|kampung|borneo|melayu/.test(term) ? 'malay' : 'pakistan';
      if (gated && briefs.regions.includes(regionId)) continue;
      if (!gated && briefAllowsTerm(briefs, rel, term)) continue;
      findings.push({
        rule: gated ? 'gated-region' : 'unbriefed-culture-content',
        category,
        term,
        file: rel,
        line: idx + 1,
        excerpt: line.trim().slice(0, 160),
      });
    }
    const pic = line.match(PICTOGRAPH);
    if (pic) {
      findings.push({ rule: 'pictograph', category: 'pictograph', term: pic[0], file: rel, line: idx + 1, excerpt: line.trim().slice(0, 160) });
    }
  });
}

/** Legacy region table: Pakistan / Malay must not be wired into unlock flow. */
function checkLegacyRegions(root, briefs, findings, notes) {
  const rel = 'src/renderer/game/data/regions.js';
  const file = path.join(root, rel);
  if (!existsSync(file)) { notes.push(rel + ' not present; legacy gated-region check skipped'); return; }
  const code = stripComments(readFileSync(file, 'utf8'));
  const depRe = /dependencies\s*:\s*\[([^\]]*)\]/g;
  let m;
  while ((m = depRe.exec(code))) {
    for (const g of GATED_REGIONS) {
      if (new RegExp('[\'"\u0060]' + g + '[\'"\u0060]').test(m[1]) && !briefs.regions.includes(g)) {
        findings.push({ rule: 'gated-region', category: 'gated_region', term: g, file: rel, line: code.slice(0, m.index).split('\n').length, excerpt: m[0].slice(0, 160) });
      }
    }
  }
  for (const g of GATED_REGIONS) {
    const flag = new RegExp('id\\s*:\\s*[\'"\u0060]' + g + '[\'"\u0060][\\s\\S]{0,400}?(unlocked|available|committed|enabled)\\s*:\\s*true');
    if (flag.test(code) && !briefs.regions.includes(g)) {
      findings.push({ rule: 'gated-region', category: 'gated_region', term: g, file: rel, line: 0, excerpt: g + ' marked unlocked/available/committed' });
    }
  }
}

async function biologyStatus(root, act2Texts, notes) {
  const status = {
    policy: 't26u: Dr. Yazan approved unlocking the 4 Act 2 biology quests in Act 2; references and unlocks are ALLOWED',
    quests: {},
  };
  const rel = 'src/renderer/game/data/questAvailability.js';
  let mod = null;
  if (existsSync(path.join(root, rel))) {
    try { mod = await import(pathToFileURL(path.join(root, rel)).href + '?audit=' + Date.now()); } catch (e) { notes.push('could not import ' + rel + ': ' + e.message); }
  }
  for (const q of APPROVED_ACT2_BIOLOGY_QUESTS) {
    const inComingLater = mod?.COMING_LATER_QUESTS ? mod.COMING_LATER_QUESTS.has(q) : null;
    const startable = typeof mod?.isQuestStartable === 'function' ? mod.isQuestStartable(q) : null;
    const referencedBy = Object.entries(act2Texts).filter(([, t]) => t.includes(q)).map(([f]) => f);
    status.quests[q] = {
      inComingLater,
      startable,
      state: startable === true ? 'unlocked (allowed in Act 2)' : startable === false ? 'coming later (allowed)' : 'unknown',
      referencedBy,
      verdict: 'allowed',
    };
  }
  return status;
}

export async function runAudit(options = {}) {
  const root = path.resolve(options.root ?? process.cwd());
  const base = options.base ?? null;
  const briefs = loadBriefs(root, options.briefs ?? null);
  const findings = [];
  const notes = [];

  const candidates = [...walk(path.join(root, 'src')), ...walk(path.join(root, 'public', 'layouts'))]
    .map((p) => norm(path.relative(root, p)))
    .filter((rel) => SCAN_EXT.has(path.extname(rel)));
  const act2Files = candidates.filter((rel) => ACT2_PATH.test(rel));
  const changed = changedFiles(root, base, options.changed ?? null)
    .filter((rel) => !act2Files.includes(rel) && SCAN_EXT.has(path.extname(rel)) && existsSync(path.join(root, rel)));

  const act2Texts = {};
  for (const rel of act2Files) {
    const text = readFileSync(path.join(root, rel), 'utf8').replace(/\r\n/g, '\n');
    act2Texts[rel] = stripComments(text);
    scanText(rel, text, briefs, findings, rel.endsWith('.json'));
  }
  for (const rel of changed) {
    const added = addedLines(root, base, rel);
    if (added === null) { notes.push(rel + ': skipped; pass --base REF so only the lines Act 2 added are scanned'); continue; }
    const text = added.replace(/\r\n/g, '\n');
    act2Texts[rel] = stripComments(text);
    scanText(rel, text, briefs, findings, rel.endsWith('.json'));
  }
  checkLegacyRegions(root, briefs, findings, notes);
  const biology = await biologyStatus(root, act2Texts, notes);

  return {
    ok: findings.length === 0,
    root,
    base,
    act2Files,
    changedExistingFiles: changed,
    briefs: {
      file: briefs.file,
      present: briefs.present,
      approvedCultureBriefs: briefs.culture.map((b) => b.id),
      approvedGatedRegions: briefs.regions,
      rejectedBriefs: briefs.rejected,
    },
    biology,
    findings,
    notes,
  };
}

function format(report) {
  const lines = [];
  lines.push('Act 2 governance audit (Card #72) - root ' + report.root);
  lines.push('Act 2 files scanned (' + report.act2Files.length + '): ' + (report.act2Files.join(', ') || 'none'));
  lines.push('Changed existing files scanned (' + report.changedExistingFiles.length + '): ' + (report.changedExistingFiles.join(', ') || 'none'));
  lines.push('Briefs: ' + (report.briefs.present ? report.briefs.file : 'none present (no culture content or gated region is approved)'));
  if (report.briefs.rejectedBriefs.length) lines.push('Rejected briefs (not human-approved): ' + report.briefs.rejectedBriefs.join(', '));
  lines.push('Biology policy: ' + report.biology.policy);
  for (const [q, s] of Object.entries(report.biology.quests)) {
    lines.push('  ' + q + ': ' + s.state + '; referenced by Act 2 files: ' + (s.referencedBy.join(', ') || 'none') + ' -> ' + s.verdict);
  }
  for (const n of report.notes) lines.push('note: ' + n);
  for (const f of report.findings) lines.push('FAIL [' + f.rule + '] ' + f.file + ':' + f.line + ' "' + f.term + '" (' + f.category + ') :: ' + f.excerpt);
  lines.push(report.ok ? 'RESULT: PASS - no unbriefed culture-specific or gated-region content in Act 2 scope' : 'RESULT: FAIL - ' + report.findings.length + ' finding(s)');
  return lines.join('\n');
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const argv = process.argv.slice(2);
  const report = await runAudit({
    root: arg(argv, '--root') ?? process.cwd(),
    base: arg(argv, '--base'),
    changed: arg(argv, '--changed'),
    briefs: arg(argv, '--briefs'),
  });
  console.log(argv.includes('--json') ? JSON.stringify(report, null, 2) : format(report));
  process.exit(report.ok ? 0 : 1);
}
