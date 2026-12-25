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
 * lists the region id. approvedBy must be exactly the owner's name and
 * approvedOn a YYYY-MM-DD date.
 *
 * What each term group is matched against:
 *   - gated_region, region_or_people: all code (identifiers included) and text.
 *   - language, practice_story_architecture_music: player-facing text only,
 *     i.e. string / template / JSX text in JS-like files, values (not keys) in
 *     JSON, and the whole of .md/.txt/.csv/.svg. Molecular-biology
 *     "translation" and Tailwind / CSS translate utilities are not culture.
 *   - Non-Latin writing systems (Arabic, CJK, Devanagari, Cyrillic, ...; not
 *     Greek) are flagged in that same player-facing text, never in comments.
 *     A brief allows them with the term "non-latin script".
 *   - File names of Act 2 and newly added files are matched against all terms.
 * A negation never hides a later term. Only the closed neutrality declarations
 * in NEUTRAL_PATTERNS are masked; anything else needs an approved brief. If
 * @babel/parser is unavailable or cannot parse a file, all of its
 * non-comment code is treated as text (fails closed).
 *
 * Scope (Round 2). Content roots are src/, public/ and docs/.
 *   - Full scan: every file under those roots whose path names Act 2 or
 *     spacecraft ("act2", "act_2", "spacecraft"), everything under
 *     public/game/act2/ and public/assets/game/act2/, and docs/act2*.
 *     .svg/.csv/.txt are read under the two public act2 folders.
 *   - Full scan: every file that is NEW relative to the baseline (added in
 *     commits, staged, or untracked), whatever its name, e.g.
 *     scenes/GlobalMapScene.js or systems/vehicles/vehicleTierPlanner.js.
 *   - Added lines only: every existing file MODIFIED relative to the
 *     baseline, e.g. data/questAvailability.js, so Act 1 code is not
 *     re-audited.
 *   - The baseline is --base REF. Without --base, the default run uses the
 *     merge-base of HEAD with origin/main (or main) when git is available,
 *     so committed or uncommitted edits to existing files are not missed.
 *     When that merge-base is HEAD itself (e.g. on main after a merge) the
 *     diff would hide every committed file, so the baseline becomes
 *     ACT2_BASELINE (main before Act 2 content). If that commit is not in
 *     HEAD's history, the baseline is empty: every content file is scanned in
 *     full (the legacy region table keeps its wiring check only).
 *     Without any git repository or main ref, data/questAvailability.js is scanned in
 *     full as well. An invalid --base REF is an error (exit 2).
 *   - arc.md sections 4 and 8.2 are checked on every file under
 *     src/renderer/game/systems/ (section 4: no scene imports) and on
 *     systems/ plus changed/added src/, public/, docs/ files (section 8.2:
 *     no act-specific carve-outs).
 *   The legacy region table src/renderer/game/data/regions.js is always
 *   checked for gated-region wiring: each gated region's own `dependencies`
 *   must be non-empty and unchanged from the baseline's version.
 *
 * Usage:
 *   node scripts/audit-act2-governance.mjs [--root DIR] [--base REF]
 *        [--changed FILE] [--briefs FILE] [--json]
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

/** Installed with the app toolchain (@vitejs/plugin-react); optional at run time. */
let babelParser = null;
try { babelParser = createRequire(import.meta.url)('@babel/parser'); } catch { /* fail closed, see textLines */ }

export const APPROVED_ACT2_BIOLOGY_QUESTS = Object.freeze([
  'extract_dna',
  'understand_expression',
  'engineer_bacteria',
  'bio_battery_integration',
]);

export const GATED_REGIONS = Object.freeze(['pakistan', 'malay']);

/** Major places of each gated region; a region approval covers its own places. */
const PAKISTAN_PLACES = ['lahore', 'karachi', 'islamabad', 'rawalpindi', 'peshawar', 'faisalabad', 'multan', 'quetta',
  'punjab', 'sindh', 'balochistan', 'swat valley'];
const MALAY_PLACES = ['kuala lumpur', 'putrajaya', 'penang', 'melaka', 'malacca', 'johor', 'ipoh', 'sarawak', 'kota kinabalu'];

/** Terms that mark culture-specific content. Matched case-insensitively. */
export const CULTURE_TERMS = Object.freeze({
  gated_region: [
    'pakistan', 'pakistani', 'urdu', 'punjabi', 'sindhi', 'pashto', 'balochi', 'karakoram', 'khewra',
    'malay', 'malays', 'malaysia', 'malaysian', 'melayu', 'batik', 'kampung', 'borneo',
    ...PAKISTAN_PLACES, ...MALAY_PLACES,
  ],
  region_or_people: [
    'andes', 'andean', 'mexico', 'mexican', 'quechua', 'inca', 'aztec', 'maya', 'arabian', 'arab',
    'anatolia', 'anatolian', 'turkish', 'turkic', 'zagros', 'iran', 'iranian', 'persian', 'kurdish',
    'kurd', 'swahili', 'kenya', 'kenyan', 'tanzania', 'yunnan', 'xishuangbanna', 'mandarin',
    'chinese', 'navajo', 'hopi', 'hindi', 'india', 'indian',
    'indigenous', 'native american', 'tribe', 'tribal', 'levantine', 'bedouin', "o'odham",
  ],
  language: [
    'language', 'languages', 'greeting', 'greetings', 'hola', 'salaam', 'salam', 'marhaba',
    'shukran', 'gracias', 'phrase', 'phrases', 'vocabulary', 'translation', 'translate',
    // Non-English languages arc.md section 5 commits to (others are under region_or_people), with common other names.
    'arabic', 'spanish', 'espanol', 'castellano', 'farsi', 'kiswahili',
  ],
  practice_story_architecture_music: [
    'culture', 'cultural', 'cultures', 'tradition', 'traditional', 'temple', 'mosque', 'church',
    'shrine', 'pagoda', 'minaret', 'festival', 'ceremony', 'ritual', 'folklore', 'legend',
    'fairy tale', 'myth', 'mythology', 'cuisine', 'bazaar', 'souk', 'caravanserai',
    'yurt', 'folk song', 'folk music', 'cultural music', 'village elder', 'religious', 'sacred',
  ],
});

const HUMAN_APPROVER = /^\s*Dr\.? Yazan(?: Al-Hasan)?(?:, MD)?\s*$/;
const APPROVAL_DATE = /^\d{4}-\d{2}-\d{2}$/;
// Plain arrows (U+2190-21FF, "DNA -> RNA") are punctuation; emoji arrows still carry U+FE0F.
const PICTOGRAPH = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u;
// Writing systems of human languages. Greek is left out: its letters are science notation here.
const NON_LATIN = new RegExp('[' + ['Arabic', 'Hebrew', 'Syriac', 'Thaana', 'Cyrillic', 'Armenian', 'Georgian', 'Ethiopic',
  'Han', 'Hiragana', 'Katakana', 'Hangul', 'Bopomofo', 'Devanagari', 'Bengali', 'Gurmukhi', 'Gujarati', 'Oriya', 'Tamil',
  'Telugu', 'Kannada', 'Malayalam', 'Sinhala', 'Thai', 'Lao', 'Tibetan', 'Myanmar', 'Khmer', 'Mongolian']
  .map((name) => '\\p{Script=' + name + '}').join('') + ']', 'u');
/** Categories matched only against player-facing text and file names. */
const TEXT_ONLY = new Set(['language', 'practice_story_architecture_music']);
const CODE_EXT = /\.(c|m)?(js|ts)x?$/i;
const PUBLIC_ACT2 = /^public\/(assets\/)?game\/act[-_]?2\//i;
const ACT2_TEXT_EXT = new Set(['.svg', '.csv', '.txt']);
const SCAN_EXT = new Set(['.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.json', '.md']);
const ACT2_PATH = /(^|[\/_-])act[-_]?2|spacecraft/i;

function isScannable(rel) {
  const ext = path.extname(rel).toLowerCase();
  return SCAN_EXT.has(ext) || (ACT2_TEXT_EXT.has(ext) && PUBLIC_ACT2.test(rel));
}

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

/** Comment ranges from the parser, which knows a "//" inside a regex literal is not one; null if unparsable. */
function parsedComments(src) {
  if (!babelParser) return null;
  for (const plugins of [['jsx'], ['typescript', 'jsx'], ['typescript']]) {
    try { return babelParser.parse(src, { sourceType: 'unambiguous', plugins }).comments; } catch { /* next dialect */ }
  }
  return null;
}

/** Remove comments from JS-like source, keeping string contents and newlines. */
export function stripComments(src) {
  const comments = parsedComments(src);
  if (comments) {
    let kept = '';
    let from = 0;
    for (const c of comments) {
      kept += src.slice(from, c.start) + c.value.replace(/[^\n]/g, '');
      from = c.end;
    }
    return kept + src.slice(from);
  }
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
  const esc = term.replace(/[.*+?^\${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+')
    // O'odham: straight, curly, modifier-letter, escaped or omitted apostrophe.
    .replace(/'/g, "(?:\\\\?['\\u2018\\u2019\\u02BB\\u02BC`\\u00B4])?");
  // "ceremony" also has to match "ceremonies".
  const forms = /[^aeiou]y$/.test(esc) ? esc.slice(0, -1) + '(y|ys|ies)' : esc + '(s|es)?';
  // Only letters extend a word: "pakistan1" is still "pakistan".
  return new RegExp('(^|[^a-z])' + forms + '($|[^a-z])', 'i');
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
    && typeof entry.approvedOn === 'string' && APPROVAL_DATE.test(entry.approvedOn.trim()));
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

function git(root, args) {
  // Hooks (pre-push, rebase...) export GIT_DIR/GIT_WORK_TREE/GIT_INDEX_FILE; inherited, they would redirect this
  // call to the hook's repo instead of `root`. Always address the repository at `root`.
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024, env });
}

function isGitRepo(root) {
  try { return git(root, ['rev-parse', '--is-inside-work-tree']).trim() === 'true'; } catch { return false; }
}

function validRef(root, ref) {
  try { git(root, ['rev-parse', '--verify', '--quiet', ref + '^{commit}']); return true; } catch { return false; }
}

/** main immediately before any Act 2 content was merged. */
export const ACT2_BASELINE = 'a5a277bbd0acfb3afaccf516ff0d928be1889c66';

function isAncestor(root, ref) {
  try { git(root, ['merge-base', '--is-ancestor', ref, 'HEAD']); return true; } catch { return false; }
}

/**
 * Default baseline: merge-base of HEAD with origin/main (or main). A merge-base
 * equal to HEAD compares HEAD with itself, so use ACT2_BASELINE instead, or
 * report an empty baseline (full scan) when that commit is unavailable.
 */
function defaultBase(root, pinned) {
  const none = { base: null, mode: 'none', fullTree: false };
  if (!isGitRepo(root)) return none;
  for (const ref of ['origin/main', 'main']) {
    if (!validRef(root, ref)) continue;
    let base;
    let head;
    try {
      base = git(root, ['merge-base', 'HEAD', ref]).trim();
      head = git(root, ['rev-parse', 'HEAD']).trim();
    } catch { continue; }
    if (!base) continue;
    if (base !== head) return { base, mode: 'default (merge-base with origin/main or main)', fullTree: false };
    if (isAncestor(root, pinned)) return { base: pinned, mode: 'pinned Act 2 baseline (merge-base is HEAD)', fullTree: false };
    return { base: null, mode: 'empty baseline, full scan (merge-base is HEAD)', fullTree: true };
  }
  return none;
}

const LEGACY_REGIONS = 'src/renderer/game/data/regions.js';
const CONTENT_ROOT = /^(src|public|docs)\//;
const ALWAYS_SCAN_DEFAULT = ['src/renderer/game/data/questAvailability.js'];

function splitZ(out) {
  return out.split('\0').map((s) => s.trim()).filter(Boolean).map(norm);
}

/**
 * Files changed relative to base: added (committed, staged, untracked) and
 * modified/renamed/copied, restricted to src/, public/, docs/.
 */
function changedSince(root, base) {
  const added = new Set();
  const modified = new Set();
  const status = git(root, ['diff', '--name-status', '-z', '--diff-filter=ACMRT', '--find-renames', base, '--']);
  const parts = status.split('\0').filter((s) => s.length);
  for (let i = 0; i < parts.length;) {
    const code = parts[i++];
    let rel;
    if (code[0] === 'R' || code[0] === 'C') { i++; rel = parts[i++]; } else { rel = parts[i++]; }
    rel = norm(rel);
    if (code[0] === 'A' || code[0] === 'C') added.add(rel); else modified.add(rel);
  }
  for (const rel of splitZ(git(root, ['ls-files', '--others', '--exclude-standard', '-z']))) added.add(rel);
  const present = (rel) => CONTENT_ROOT.test(rel) && existsSync(path.join(root, rel));
  const ok = (rel) => present(rel) && isScannable(rel);
  return { added: [...added].filter(ok), modified: [...modified].filter((r) => ok(r) && !added.has(r)), addedNames: [...added].filter(present) };
}

/** Line numbers a modified file gained versus base; null when no diff is available. */
function addedLines(root, base, rel) {
  if (!base) return null;
  try {
    const diff = git(root, ['diff', '-U0', base, '--', rel]);
    const lines = new Set();
    for (const [, start, count] of diff.matchAll(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/gm)) {
      for (let i = 0; i < Number(count ?? 1); i++) lines.add(Number(start) + i);
    }
    return lines;
  } catch {
    return null;
  }
}

/** Decode JS/JSON escape sequences so escaped terms and pictographs are seen. */
export function decodeEscapes(text) {
  const cp = (n) => { try { return n >= 0 && n <= 0x10FFFF ? String.fromCodePoint(n) : ''; } catch { return ''; } };
  return text
    .replace(/\\u\{([0-9a-fA-F]{1,6})\}/g, (_, h) => cp(parseInt(h, 16)))
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\x([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, (pair) => pair);
}

/** Neutrality / governance declarations and biology lab "culture" phrases that are not culture-specific content. */
const NEUTRAL_PATTERNS = [
  /culture[\s_-]*neutral/gi,
  /culture[\s_-]*free/gi,
  /culture[\s_-]*(gate|review|policy|check|audit)s?/gi,
  // Closed neutrality declarations. The negation must sit directly on the
  // cultural phrase, so it can never hide a term later in the line.
  /\b(zero|no|non|not|without)[\s_-]+(culture|culturally)[\s_-]*specific\b/gi,
  /\b(zero|no|non|without)[\s_-]+cultural([\s_-]+or[\s_-]+regional)?[\s_-]+(content|symbols?|motifs?|markers?|music|instruments?|specifics)\b/gi,
  /\b(no|zero|without)\s+language\s+(words|lines|lessons)\b/gi,
  /\bno\s+instruments\s+tied\s+to\s+a\s+culture\b/gi,
  // Art-provenance list "no flags, ..., or cultural symbols": only these items.
  /\bno\s+(?:(?:flags|brand\s+logos|(?:national\s+)?emblems|landmarks|script\/lettering|lettering|dress),\s*)+(?:or\s+)?cultural\s+(?:symbols|motifs)\b/gi,
  // Code and UI uses of banned words.
  /-?\btranslate-[xyz]-(?:\d|\[|px\b|full\b)[\w\/.\[\]%-]*/g,
  /\btranslate(?:X|Y|Z|3d)?\(/g,
  /\b(map|chart|graph)[\s_-]+legends?\b/gi,
  /\b(bacterial|bacteria|bacterium|cell|lab|laboratory|agar|microbial|microbe|yeast|tissue|starter|organism|fungal|algae|algal|sterile|liquid|overnight|batch|coli)[\s_-]+cultures?\b/gi,
  /\bcultures?[\s_-]+(plates?|medium|media|dish|dishes|flask|broth|tubes?|vials?|contamination|density)\b/gi,
  // Microbiology sentences with no lab modifier. Only the word "culture" is
  // masked (never "cultural"), and only next to a physical lab predicate, so
  // the rest of the line is still scanned.
  /(?<=\b(?:the|your|this|that|each|a)\s+)cultures?(?=\s+(?:runs?|ran|will\s+run)\s+out\s+of\s+(?:food|nutrients?|oxygen|sugar|glucose)\b)/gi,
  /(?<=\b(?:the|your|this|that|each|a)\s+)cultures?(?=\s+(?:is|was|gets|got|becomes)\s+contaminated\b)/gi,
  /(?<=\bincubat(?:e|es|ed|ing)\s+(?:the|your|this|a|each)\s+)cultures?\b/gi,
  /(?<=\b(?:easy|hard|difficult)\s+to\s+)culture\b/gi,
  /(?<=\bto\s+)culture(?=\s+(?:the\s+)?(?:bacteria|cells|yeast|microbes)\b)/gi,
  /(?<=\b(?:cells?|bacteria|microbes?|yeast|organisms?)\s+grown\s+in\s+)culture\b/gi,
  /\bindian\s+ocean\b/gi,
  // A UI title that is only "Legend" (a map or chart key): the whole literal or the whole line.
  /(["'\u0060])\s*Legend\s*:?\s*\1|^\s*Legend\s*:?\s*$/g,
  // Geometry: "translate the beam 2 cm" (a determiner, one noun and a length).
  /\btranslate(?=\s+(?:the|this|a|each|your)\s+[a-z]+\s+(?:by\s+)?\d+(?:\.\d+)?\s*(?:mm|cm|m|km|px|units?)\b)/gi,
  // Microbiology timing: "grow the culture for two days".
  /(?<=\bgrow(?:s|n|ing)?\s+(?:the|your|this|that|each|a)\s+)culture(?=\s+(?:overnight\b|for\s+(?:\d+|one|two|three|four|five|six|seven|a\s+few)\s+(?:minutes?|hours?|days?)\b))/gi,
];

/**
 * The wider_earth_gate celebration flag (worldMapData) as a property key or member access. Applied only to code that
 * could not be parsed, where identifiers are scanned as text; never to extracted player-facing text, where
 * "ceremony." or "ceremony," is prose.
 */
const CEREMONY_IDENTIFIER = /(?<=(?:^|[{,])\s*)ceremony(Text|Title|Shown|Seen|Done)?(?=\s*:)|(?<=[\w$\])]\??\.)ceremony(Text|Title|Shown|Seen|Done)?\b/g;

function maskNeutral(line) {
  let out = line;
  for (const re of NEUTRAL_PATTERNS) out = out.replace(re, (m) => ' '.repeat(m.length));
  return out;
}

const MOLECULAR_CUE = /\b(proteins?|ribosomes?|[mt]?rna|dna|codons?|amino\s+acids?|polypeptides?|genes?|transcription)\b/i;
const LANGUAGE_CUE = /\b(languages?|greetings?|phrases?|vocabulary|words?|speak|spoken|say|says|sentences?|hello|hola|salaam|salam|marhaba|shukran|gracias)\b/i;

/** "translation" in a protein-synthesis sentence is biology, not a language lesson. */
function maskMolecular(line) {
  if (!MOLECULAR_CUE.test(line) || LANGUAGE_CUE.test(line)) return line;
  return line.replace(/\btranslat(?:ions?|es?|ed|ing)\b/gi, (m) => ' '.repeat(m.length));
}

/**
 * Player-facing text of a file, one entry per source line: string, template and
 * JSX text for JS-like files, values for JSON, everything for other formats.
 * null when a JS-like file cannot be parsed (the caller then scans all code).
 */
export function textLines(rel, src) {
  if (rel.toLowerCase().endsWith('.json')) return src.replace(/"(?:\\.|[^"\\\n])*"(?=\s*:)/g, '""').split('\n');
  if (!CODE_EXT.test(rel)) return src.split('\n');
  if (!babelParser) return null;
  let ast;
  try {
    ast = babelParser.parse(src, {
      sourceType: 'unambiguous',
      plugins: /\.(c|m)?tsx?$/i.test(rel) ? ['typescript', 'jsx'] : ['jsx'],
    });
  } catch { return null; }
  const lines = src.split('\n').map(() => '');
  const add = (node) => {
    src.slice(node.start, node.end).split('\n').forEach((part, i) => { lines[node.loc.start.line - 1 + i] += ' ' + part; });
  };
  const visit = (node) => {
    if (Array.isArray(node)) { node.forEach(visit); return; }
    if (!node || typeof node.type !== 'string') return;
    if (node.type === 'StringLiteral' || node.type === 'TemplateElement' || node.type === 'JSXText') add(node);
    const moduleSource = /^(Import|Export)\w*Declaration$/.test(node.type) ? node.source : null;
    for (const [key, child] of Object.entries(node)) {
      if (key === 'leadingComments' || key === 'trailingComments' || key === 'innerComments') continue;
      if (child && typeof child === 'object' && child !== moduleSource) visit(child);
    }
  };
  visit(ast.program);
  return lines;
}

const plain = (s) => decodeEscapes(s).normalize('NFD').replace(/\p{M}/gu, '');

/** Terms found in one line that no approved brief covers. */
function matchTerms(rel, line, briefs, categoryFilter) {
  const hayWords = words(line).toLowerCase();
  const hayRaw = line.toLowerCase();
  const seen = new Set();
  const hits = [];
  for (const { category, term, re } of TERM_LIST) {
    if (!categoryFilter(category) || seen.has(term)) continue;
    if (!re.test(hayWords) && !re.test(hayRaw)) continue;
    seen.add(term);
    const gated = category === 'gated_region';
    const regionId = /malay|batik|kampung|borneo|melayu/.test(term) || MALAY_PLACES.includes(term) ? 'malay' : 'pakistan';
    if (gated && briefs.regions.includes(regionId)) continue;
    if (!gated && briefAllowsTerm(briefs, rel, term)) continue;
    hits.push({ rule: gated ? 'gated-region' : 'unbriefed-culture-content', category, term });
  }
  return hits;
}

/** onlyLines (1-based line numbers) limits findings to the lines a change added. */
function scanText(rel, src, briefs, findings, notes, onlyLines = null) {
  const isCode = CODE_EXT.test(rel);
  const code = isCode ? stripComments(src) : src;
  let text = textLines(rel, src);
  if (text === null) {
    notes.push(rel + ': not parsed; all non-comment code scanned as text');
    text = code.split('\n').map((l) => l.replace(CEREMONY_IDENTIFIER, (m) => ' '.repeat(m.length)));
  }
  const srcLines = src.split('\n');
  const codeLines = code.split('\n');
  for (let idx = 0; idx < Math.max(codeLines.length, text.length); idx++) {
    if (onlyLines && !onlyLines.has(idx + 1)) continue;
    const excerpt = (srcLines[idx] ?? '').trim().slice(0, 160);
    const at = { file: rel, line: idx + 1, excerpt };
    const decoded = plain(codeLines[idx] ?? '');
    const said = plain(text[idx] ?? '');
    for (const hit of matchTerms(rel, maskNeutral(decoded), briefs, (c) => !TEXT_ONLY.has(c))) findings.push({ ...hit, ...at });
    for (const hit of matchTerms(rel, maskMolecular(maskNeutral(said)), briefs, (c) => TEXT_ONLY.has(c))) findings.push({ ...hit, ...at });
    if (NON_LATIN.test(said) && !briefAllowsTerm(briefs, rel, 'non-latin script')) {
      findings.push({ rule: 'unbriefed-culture-content', category: 'language', term: 'non-latin script', ...at });
    }
    const pic = (decoded + ' ' + said).match(PICTOGRAPH);
    if (pic) findings.push({ rule: 'pictograph', category: 'pictograph', term: pic[0], ...at });
  }
}

/** A banned term in a file name is content too, whatever the file type. */
function scanFileName(rel, briefs, findings) {
  for (const hit of matchTerms(rel, maskNeutral(plain(rel)), briefs, () => true)) {
    findings.push({ ...hit, file: rel, line: 0, excerpt: 'file name' });
  }
}

const SYSTEMS_DIR = 'src/renderer/game/systems/';
const IMPORT_SPEC = /(?:\bimport\s*\(\s*|\brequire\s*\(\s*|(?:^|[\s;}])import\s+(?:[^'"();]*?\s+from\s+)?|(?:^|[\s;}])export\s+(?:\*(?:\s+as\s+[\w$]+)?|\{[^}]*\}|[\w$]+(?:\s*,\s*\{[^}]*\})?)\s+from\s+)['"`]([^'"`]+)['"`]/g;
const SCENE_SPEC = /(^|\/)scenes\/|Scene(\.(c|m)?(js|ts)x?)?$/;

/** arc.md section 4: carry-forward systems in systems/ have no scene imports. */
function checkSystemsSceneImports(root, findings) {
  for (const p of walk(path.join(root, SYSTEMS_DIR))) {
    const rel = norm(path.relative(root, p));
    if (!/\.(c|m)?(js|ts)x?$/.test(rel)) continue;
    const code = stripComments(readFileSync(p, 'utf8')).replace(/\r\n/g, '\n');
    let m;
    IMPORT_SPEC.lastIndex = 0;
    while ((m = IMPORT_SPEC.exec(code))) {
      const spec = m[1];
      const bare = spec.replace(/\?.*$/, '');
      if (SCENE_SPEC.test(bare)) {
        findings.push({ rule: 'systems-scene-import', category: 'arc.md section 4', term: spec, file: rel, line: code.slice(0, m.index).split('\n').length, excerpt: m[0].trim().slice(0, 160) });
      }
    }
  }
}

/** arc.md section 8.2: no act-specific carve-outs in portable systems/data. */
const ACT_VAR = String.raw`(?:current|game|active)?_?act(?:_?(?:number|num|no|id|index))?`;
const ACT_OP = String.raw`(?:===?|!==?|>=?|<=?)`;
const ACT_VALUE = String.raw`(?:act[-_ ]?)?\d+`;
const ACT_MEMBER = String.raw`(?:\??\.(?:number|num|no|id|index))?`;
const ACT_PATH = String.raw`(?:[\w$]+\??\.)*`;
const ACT_QUOTE = String.raw`['"\x60]`;
const ACT_BRACKET = String.raw`\[\s*${ACT_QUOTE}${ACT_VAR}${ACT_QUOTE}\s*\]`;
const CARVE_OUTS = [
  { name: 'act compared to a literal act number', re: new RegExp(String.raw`(?:\b${ACT_VAR}|${ACT_BRACKET})${ACT_MEMBER}\s*${ACT_OP}\s*['"\x60]?${ACT_VALUE}\b`, 'i') },
  { name: 'literal act number compared to act', re: new RegExp(String.raw`(?:\b|['"\x60])${ACT_VALUE}['"\x60]?\s*${ACT_OP}\s*(?:[\w$]+\??\.)*${ACT_VAR}\b`, 'i') },
  { name: 'act-only identifier', re: /\b(?:is_?)?act_?\d+_?only\b/i },
  { name: 'actOnly identifier', re: /\b(?:is)?act_?only\b/i },
  { name: 'actSpecific identifier', re: /\bact_?specific\b/i },
  { name: '"Act N only" branch', re: /\b(?:for\s+)?act\s*\d+\s*[-_ ]\s*only\b|\bonly\s+(?:for|in)\s+act\s*\d+\b/i },
  { name: 'spacecraftOnly identifier', re: /\b(?:is_?)?spacecraft_?only\b/i },
  { name: 'switch on act', re: new RegExp(String.raw`\bswitch\s*\(\s*(?:${ACT_PATH}${ACT_VAR}|${ACT_PATH}[\w$]+${ACT_BRACKET})${ACT_MEMBER}\s*\)`, 'i') },
  { name: 'isAct<N> flag', re: /\bis_?act_?\d+\b/i },
];

/** A progression label ("Unlocks only in Act 2") tells the player when; it is not a code branch. */
const UNLOCK_LABEL = /\b(?:Unlocks|Unlocked|Available)\s+only\s+in\s+Act\s+\d+\b/g;

function checkCarveOuts(root, rels, findings) {
  for (const rel of rels) {
    if (!/\.(c|m)?(js|ts)x?$/.test(rel) || !existsSync(path.join(root, rel))) continue;
    const code = decodeEscapes(stripComments(readFileSync(path.join(root, rel), 'utf8')).replace(/\r\n/g, '\n'));
    code.split('\n').forEach((line, idx) => {
      for (const { name, re } of CARVE_OUTS) {
        const m = line.replace(UNLOCK_LABEL, '').match(re);
        if (!m) continue;
        findings.push({ rule: 'act-specific-carve-out', category: 'arc.md section 8.2: ' + name, term: m[0].trim(), file: rel, line: idx + 1, excerpt: line.trim().slice(0, 160) });
        break;
      }
    });
  }
}

/**
 * Each gated region object's own `dependencies` in a regions.js source, as a
 * comparable signature. miningSystem.isRegionUnlocked treats an empty list as
 * always unlocked. Anything but a plain list of string literals that nothing
 * can override is "unverifiable". null when the source cannot be parsed.
 */
function gatedDependencies(src) {
  if (!babelParser) return null;
  let ast;
  try { ast = babelParser.parse(src, { sourceType: 'unambiguous', plugins: ['jsx'] }); } catch { return null; }
  const found = new Map(GATED_REGIONS.map((g) => [g, []]));
  const keyOf = (p) => (p.computed ? undefined : p.key?.name ?? p.key?.value);
  const literal = (n) => {
    if (n?.type === 'StringLiteral') return n.value;
    return n?.type === 'TemplateLiteral' && n.expressions.length === 0 ? n.quasis[0].value.cooked : null;
  };
  const signature = (props) => {
    const at = props.findLastIndex((p) => keyOf(p) === 'dependencies');
    if (at === -1) return 'missing';
    if (props.slice(at + 1).some((p) => p.type === 'SpreadElement' || p.computed)) return 'unverifiable';
    const list = props[at].value;
    if (list?.type !== 'ArrayExpression') return 'unverifiable';
    const values = list.elements.map(literal);
    return values.includes(null) ? 'unverifiable' : JSON.stringify(values.sort());
  };
  const visit = (node) => {
    if (Array.isArray(node)) { node.forEach(visit); return; }
    if (!node || typeof node.type !== 'string') return;
    if (node.type === 'ObjectExpression') {
      const id = literal(node.properties.findLast((p) => keyOf(p) === 'id')?.value);
      if (found.has(id)) found.get(id).push(signature(node.properties));
    }
    for (const child of Object.values(node)) if (child && typeof child === 'object') visit(child);
  };
  visit(ast.program);
  return found;
}

/** A gated region's unlock gate must stay as the approved baseline (base ref) has it, and never be empty. */
function checkGatedDependencies(root, base, src, briefs, findings, notes) {
  const rel = LEGACY_REGIONS;
  const gated = GATED_REGIONS.filter((g) => !briefs.regions.includes(g));
  let before = null;
  if (base) {
    try { before = git(root, ['show', base + ':./' + rel]).replace(/\r\n/g, '\n'); } catch { notes.push(rel + ' not in baseline; unlock gates checked for emptiness only'); }
  }
  if (before === src.replace(/\r\n/g, '\n') && !babelParser) return;
  const now = gatedDependencies(src);
  const then = before === null ? null : gatedDependencies(before);
  const fail = (term, why) => findings.push({ rule: 'gated-region', category: 'gated_region', term, file: rel, line: 0, excerpt: why });
  for (const g of gated) {
    if (!now) { fail(g, g + ' unlock gate cannot be verified (regions.js not parsed)'); continue; }
    const current = now.get(g);
    const approved = then?.get(g) ?? [];
    if (current.includes('[]')) fail(g, g + ' dependencies are empty, so the region is always unlocked');
    else if (current.includes('unverifiable') || current.includes('missing')) fail(g, g + ' dependencies are not a plain list of milestone ids');
    else if (approved.length && JSON.stringify(current) !== JSON.stringify(approved)) {
      fail(g, g + ' dependencies changed from ' + approved.join(' ') + ' to ' + (current.join(' ') || 'none (region not found)'));
    }
  }
}

/** Legacy region table: Pakistan / Malay must not be wired into unlock flow. */
function checkLegacyRegions(root, base, briefs, findings, notes) {
  const rel = LEGACY_REGIONS;
  const file = path.join(root, rel);
  if (!existsSync(file)) { notes.push(rel + ' not present; legacy gated-region check skipped'); return; }
  const source = readFileSync(file, 'utf8');
  checkGatedDependencies(root, base, source, briefs, findings, notes);
  const code = stripComments(source);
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

export class AuditUsageError extends Error {}

const CULTURE_RULES = new Set(['gated-region', 'unbriefed-culture-content', 'pictograph']);

export async function runAudit(options = {}) {
  const root = path.resolve(options.root ?? process.cwd());
  const briefs = loadBriefs(root, options.briefs ?? null);
  const findings = [];
  const notes = [];

  let base = null;
  let baseMode = 'none';
  let fullTree = false;
  if (options.base) {
    if (!isGitRepo(root) || !validRef(root, options.base)) {
      throw new AuditUsageError('invalid --base ref "' + options.base + '" (not a commit in the git repository at ' + root + ')');
    }
    base = options.base;
    baseMode = 'explicit';
  } else {
    ({ base, mode: baseMode, fullTree } = defaultBase(root, options.pinnedBaseline ?? ACT2_BASELINE));
  }

  const everyFile = [...walk(path.join(root, 'src')), ...walk(path.join(root, 'public')), ...walk(path.join(root, 'docs'))]
    .map((p) => norm(path.relative(root, p)));
  const all = everyFile.filter(isScannable);
  const act2Named = (rel) => ACT2_PATH.test(rel) || /^public\/(assets\/)?game\/act[-_]?2\//i.test(rel) || /^docs\/act[-_]?2/i.test(rel);
  const fullScan = new Set(all.filter((rel) => act2Named(rel) || (fullTree && rel !== LEGACY_REGIONS)));

  const changedAdded = [];
  const changedModified = [];
  let addedNames = [];
  if (base) {
    const ch = changedSince(root, base);
    addedNames = ch.addedNames;
    for (const rel of ch.added) if (!fullScan.has(rel)) { fullScan.add(rel); changedAdded.push(rel); }
    for (const rel of ch.modified) if (!fullScan.has(rel)) changedModified.push(rel);
  }
  if (options.changed) {
    const list = readFileSync(options.changed, 'utf8').split(/\r?\n/).map((x) => x.trim()).filter(Boolean).map(norm);
    for (const rel of list) {
      if (fullScan.has(rel) || changedModified.includes(rel) || !existsSync(path.join(root, rel))) continue;
      if (base && changedAdded.includes(rel)) continue;
      changedModified.push(rel);
    }
  }
  const alwaysFull = [];
  if (!base && !fullTree) {
    for (const rel of ALWAYS_SCAN_DEFAULT) {
      if (existsSync(path.join(root, rel)) && !fullScan.has(rel) && !changedModified.includes(rel)) alwaysFull.push(rel);
    }
  }

  const act2Files = [...fullScan].sort();
  const act2Texts = {};
  const read = (rel) => readFileSync(path.join(root, rel), 'utf8').replace(/\r\n/g, '\n');
  for (const rel of act2Files) {
    const text = read(rel);
    act2Texts[rel] = stripComments(text);
    scanText(rel, text, briefs, findings, notes);
  }
  for (const rel of alwaysFull) scanText(rel, read(rel), briefs, findings, notes);
  const changed = [...changedModified].sort();
  for (const rel of changed) {
    const added = addedLines(root, base, rel);
    if (added === null) { notes.push(rel + ': skipped; pass --base REF so only the lines Act 2 added are scanned'); continue; }
    const text = read(rel);
    act2Texts[rel] = stripComments(text.split('\n').filter((_, i) => added.has(i + 1)).join('\n'));
    scanText(rel, text, briefs, findings, notes, added);
  }
  const named = new Set([...everyFile.filter((rel) => fullTree || act2Named(rel)), ...act2Files, ...addedNames]);
  for (const rel of [...named].sort()) scanFileName(rel, briefs, findings);

  checkSystemsSceneImports(root, findings);
  const systemsFiles = walk(path.join(root, SYSTEMS_DIR)).map((p) => norm(path.relative(root, p)));
  const carveScope = new Set([...systemsFiles, ...act2Files, ...changed].filter((rel) => /^(src|public|docs)\//.test(rel)));
  checkCarveOuts(root, [...carveScope].sort(), findings);

  checkLegacyRegions(root, base, briefs, findings, notes);
  const biology = await biologyStatus(root, act2Texts, notes);

  // Owner policy 2026-12-24: cultural content needs no approved brief; only Zionist/Israeli propaganda and
  // anti-Palestinian / anti-Muslim advocacy are barred, which a term list cannot judge. The culture rules therefore
  // WARN (advisories) by default; pass { culture: 'blocking' } / --culture=blocking to restore the old hard fail.
  const cultureBlocking = (options.culture ?? 'advisory') === 'blocking';
  const advisories = cultureBlocking ? [] : findings.filter((f) => CULTURE_RULES.has(f.rule));
  const blocking = cultureBlocking ? findings : findings.filter((f) => !CULTURE_RULES.has(f.rule));
  return {
    ok: blocking.length === 0,
    cultureMode: cultureBlocking ? 'blocking' : 'advisory',
    advisories,
    root,
    base,
    baseMode,
    act2Files,
    addedFiles: changedAdded.sort(),
    changedExistingFiles: [...changed, ...alwaysFull].sort(),
    briefs: {
      file: briefs.file,
      present: briefs.present,
      approvedCultureBriefs: briefs.culture.map((b) => b.id),
      approvedGatedRegions: briefs.regions,
      rejectedBriefs: briefs.rejected,
    },
    biology,
    findings: blocking,
    notes,
  };
}

function format(report) {
  const lines = [];
  lines.push('Act 2 governance audit (Card #72) - root ' + report.root);
  lines.push('Baseline: ' + (report.base ? report.base + ' [' + report.baseMode + ']' : report.baseMode === 'none' ? 'none (git baseline not available)' : report.baseMode));
  lines.push('Act 2 files scanned (' + report.act2Files.length + '): ' + (report.act2Files.join(', ') || 'none'));
  lines.push('Changed existing files scanned (' + report.changedExistingFiles.length + '): ' + (report.changedExistingFiles.join(', ') || 'none'));
  lines.push('Briefs: ' + (report.briefs.present ? report.briefs.file : 'none present (no culture content or gated region is approved)'));
  if (report.briefs.rejectedBriefs.length) lines.push('Rejected briefs (not human-approved): ' + report.briefs.rejectedBriefs.join(', '));
  lines.push('Biology policy: ' + report.biology.policy);
  for (const [q, s] of Object.entries(report.biology.quests)) {
    lines.push('  ' + q + ': ' + s.state + '; referenced by Act 2 files: ' + (s.referencedBy.join(', ') || 'none') + ' -> ' + s.verdict);
  }
  for (const n of report.notes) lines.push('note: ' + n);
  for (const f of report.advisories ?? []) lines.push('ADVISORY [' + f.rule + '] ' + f.file + ':' + f.line + ' "' + f.term + '" (' + f.category + ') :: ' + f.excerpt);
  for (const f of report.findings) lines.push('FAIL [' + f.rule + '] ' + f.file + ':' + f.line + ' "' + f.term + '" (' + f.category + ') :: ' + f.excerpt);
  lines.push(report.ok ? 'RESULT: PASS - no systems/ scene imports and no act-specific carve-outs in Act 2 scope' + ((report.advisories ?? []).length ? ' (' + report.advisories.length + ' culture advisory note(s), non-blocking by owner policy 2026-12-24)' : '') : 'RESULT: FAIL - ' + report.findings.length + ' finding(s)');
  return lines.join('\n');
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const argv = process.argv.slice(2);
  try {
    const report = await runAudit({
      root: arg(argv, '--root') ?? process.cwd(),
      base: arg(argv, '--base'),
      changed: arg(argv, '--changed'),
      briefs: arg(argv, '--briefs'),
      culture: argv.includes('--culture=blocking') ? 'blocking' : 'advisory',
    });
    console.log(argv.includes('--json') ? JSON.stringify(report, null, 2) : format(report));
    process.exit(report.ok ? 0 : 1);
  } catch (e) {
    if (e instanceof AuditUsageError) {
      console.error('ERROR: ' + e.message);
      process.exit(2);
    }
    throw e;
  }
}
