#!/usr/bin/env node
/**
 * Local-names lint (card #399, rulings #391-#394).
 *
 *   node scripts/lint-local-names.mjs                 lint this project
 *   node scripts/lint-local-names.mjs fixture.json    lint a fixture instead
 *
 * (a) every region and map name, and every place named in their cultures and
 *     descriptions (regions.js and worldMapData.js), and every record or region that scenes, layouts or
 *     docs/regions refer to, has a local-name record; (b) records carry every field, and a sourced
 *     record cites listed sources; (c) no barred place name in our own text
 *     (scripts/lib/flagged-terms.mjs); (d) the local name is not one of the
 *     record's own "also known as" names.
 *
 * Records are read from every src/renderer/game/data/localNames*.js file.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { flaggedIn, flaggedProblems } from './lib/flagged-terms.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DATA = 'src/renderer/game/data';
/** Folders whose text is checked for barred names. */
const TEXT_DIRS = ['src', 'public/layouts', 'docs'];
/** Folders whose code and layouts may point at a record or a region. */
const REF_DIRS = ['src/renderer/game/', 'public/layouts/'];

const FIELDS = [
  'id', 'kind', 'regionId', 'localName', 'romanized', 'language', 'meaning',
  'pronunciation', 'ipa', 'scientificName', 'alsoKnownAs', 'sourceIds',
  'verified', 'nativeCheck', 'audioKey', 'artLabelKey',
];
const KINDS = ['place', 'plant', 'animal', 'food', 'tool'];
/** Has records (card #404) but is not a playable region in regions.js yet. */
const EXTRA_REGIONS = ['palestine'];
/** Other region ids the game data uses -> the record regions that cover them. */
const REGION_ALIASES = {
  anatolia: ['turkish'],
  zagros: ['persian'],
  yunnan: ['chinese'],
  swahili_coast: ['swahili'],
  levant: ['palestine', 'arabian'],
};

/**
 * Region text is checked against exact names only. A region or map `name` must
 * be a place record's name ("A & B" needs both). Words that are each harmless
 * can spell a place ("Dry Wash Bridge"), so there is no list of allowed words
 * for names or for phrases.
 */
/** A `culture` may also be exactly one of these adjectives. */
const CULTURE_WORDS = new Set([
  'Mesoamerican', 'Andean', 'Arabian', 'Anatolian', 'Persian', 'Swahili', 'Chinese', 'South Asian', 'Malay',
]);
/** A description sentence may open with one of these, standing alone. */
const SENTENCE_OPENERS = new Set((
  'A Act An Ancient Brass Emeralds Gold Iron Iron-working Rare Rich Rugged Same Silver Tanzanite The Tin Where Your'
).split(' '));
const REGION_TEXT_FIELDS = ['name', 'culture', 'description'];

const filled = (v) => typeof v === 'string' && v.trim() !== '';
const fold = (v) => String(v).normalize('NFC').trim().toLowerCase();

/** (b), (c) and (d) for one record. */
function recordProblems(r, sourceIds, regionIds) {
  const at = `record ${r?.id ?? '(no id)'}`;
  const out = [];
  const fail = (msg) => out.push(`${at}: ${msg}`);
  for (const f of FIELDS) if (r?.[f] === undefined) fail(`missing field ${f}`);
  if (out.length) return out;

  for (const f of ['id', 'localName', 'romanized', 'language']) if (!filled(r[f])) fail(`empty ${f}`);
  if (!KINDS.includes(r.kind)) fail(`unknown kind ${r.kind}`);
  if (!regionIds.has(r.regionId)) fail(`unknown regionId ${r.regionId}`);
  if (!['source', 'unverified'].includes(r.verified)) fail(`unknown verified value ${r.verified}`);
  if (!['pending', 'done'].includes(r.nativeCheck)) fail(`unknown nativeCheck value ${r.nativeCheck}`);
  if (!Array.isArray(r.sourceIds) || !Array.isArray(r.alsoKnownAs)) {
    fail('sourceIds and alsoKnownAs must be lists');
    return out;
  }
  if (r.verified === 'source' && r.sourceIds.length === 0) fail("verified 'source' needs sourceIds");
  for (const id of r.sourceIds) if (!sourceIds.has(id)) fail(`unknown source ${id}`);

  const own = [r.localName, r.romanized, r.meaning, r.pronunciation];
  for (const other of r.alsoKnownAs) {
    own.push(other?.name, other?.note);
    if (!filled(other?.name)) fail('alsoKnownAs entry without a name');
    else if (fold(other.name) === fold(r.localName) || fold(other.name) === fold(r.romanized)) {
      fail(`local name repeats the alsoKnownAs name "${other.name}"`);
    }
  }
  for (const { rule, term } of flaggedIn(own.filter(filled).join(' | '))) fail(`${rule}: "${term}"`);
  return out;
}

/** Rows of kind "place" in the name tables of a docs/regions file. */
function docPlaces(text) {
  const out = [];
  let cols = null;
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.startsWith('|')) { cols = null; return; }
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (!cols) cols = { name: cells.indexOf('Name'), kind: cells.indexOf('Kind') };
    else if (cols.name >= 0 && cols.kind >= 0 && cells[cols.kind] === 'place') {
      out.push({ name: cells[cols.name], line: i + 1 });
    }
  });
  return out;
}

/** Capitalised phrases in a description that no place record names. */
function unrecordedPhrases(text, placeNames) {
  let rest = String(text).normalize('NFC');
  for (const name of [...placeNames].sort((a, b) => b.length - a.length)) {
    const literal = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    rest = rest.replace(new RegExp(`(?<![\\p{L}])${literal}(?![\\p{L}])`, 'giu'), ' | ');
  }
  const out = [];
  let run = [];
  let opensSentence = true;
  let runOpens = false;
  // A word, or any other visible character, which ends a phrase.
  for (const [token] of `${rest} |`.matchAll(/\p{L}[\p{L}\p{M}'\u2019-]*|[^\s\p{L}]/gu)) {
    const word = token.replace(/['\u2019]s$/, '');
    if (/^\p{Lu}/u.test(word)) {
      if (!run.length) runOpens = opensSentence;
      run.push(word);
    } else if (run.length) {
      const phrase = run.join(' ');
      if (!(runOpens && SENTENCE_OPENERS.has(phrase))) out.push(phrase);
      run = [];
    }
    opensSentence = /^[.!?\u2014]$/.test(token);
  }
  return out;
}

/** The names in one region-text field that have no place record. */
function unrecordedPlaces(field, value, placeNames) {
  if (field === 'description') return unrecordedPhrases(value, placeNames);
  return value.split('&').map((part) => part.trim()).filter((part) => (
    part && !placeNames.has(fold(part)) && !(field === 'culture' && CULTURE_WORDS.has(part))
  ));
}

/** (a): everything that names a place or region must land on a record. */
function referenceProblems({ regions, regionText, records, files }) {
  const out = [];
  const ids = new Set(records.map((r) => r?.id));
  const places = records.filter((r) => r?.kind === 'place');
  const hasPlace = (regionId) => places.some((r) => r.regionId === regionId);
  const placeNames = new Set(places.flatMap((r) => [r.localName, r.romanized].filter(filled).map(fold)));

  for (const id of regions) {
    if (!hasPlace(id)) out.push(`regions.js: region ${id} has no place record`);
  }
  for (const entry of regionText) {
    for (const field of REGION_TEXT_FIELDS) {
      for (const name of unrecordedPlaces(field, entry[field] ?? '', placeNames)) {
        out.push(`${entry.file}: ${entry.id} ${field}: place "${name}" has no record`);
      }
    }
  }
  for (const [file, text] of Object.entries(files)) {
    if (file.startsWith('docs/regions/')) {
      for (const { name, line } of docPlaces(text)) {
        if (!placeNames.has(fold(name))) out.push(`${file}:${line}: place "${name}" has no record`);
      }
    }
    if (!REF_DIRS.some((d) => file.startsWith(d))) continue;
    text.split(/\r?\n/).forEach((line, i) => {
      const at = `${file}:${i + 1}`;
      const refs = /(?:\b(?:localNameId|placeId)["']?\s*[:=]|\bgetLocalName\()\s*["']([^"']+)["']/g;
      for (const [, id] of line.matchAll(refs)) {
        if (!ids.has(id)) out.push(`${at}: no local-name record "${id}"`);
      }
      for (const [, id] of line.matchAll(/\bregionId["']?\s*:\s*["']([^"']+)["']/g)) {
        if (!(REGION_ALIASES[id] ?? [id]).some(hasPlace)) out.push(`${at}: region ${id} has no place record`);
      }
    });
  }
  return out;
}

/**
 * @param {object} project
 * @param {string[]} project.regions  region ids from regions.js
 * @param {object[]} project.regionText  `{ file, id, name, culture, description }` per region or map entry
 * @param {object[]} project.records  local-name records
 * @param {string[]} project.sources  ids of the listed sources
 * @param {object} project.files      path -> text, for references and barred names
 * @returns {string[]} problems; empty when clean
 */
export function lintLocalNames({ regions = [], regionText = [], records = [], sources = [], files = {} }) {
  if (records.length === 0) return ['no local-name records found'];
  const sourceIds = new Set(sources);
  const regionIds = new Set([...regions, ...EXTRA_REGIONS]);
  return [
    ...records.flatMap((r) => recordProblems(r, sourceIds, regionIds)),
    ...referenceProblems({ regions, regionText, records, files }),
    ...Object.entries(files).flatMap(([file, text]) => flaggedProblems(text, file)),
  ];
}

function walk(root, dir, out) {
  if (!existsSync(path.join(root, dir))) return out;
  for (const e of readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) walk(root, rel, out);
    else if (/\.(js|jsx|mjs|json|md)$/.test(e.name)) out[rel] = readFileSync(path.join(root, rel), 'utf8');
  }
  return out;
}

export async function loadProject(root = ROOT) {
  const load = (rel) => import(pathToFileURL(path.join(root, rel)).href);
  const records = [];
  const sources = [];
  const dataFiles = readdirSync(path.join(root, DATA)).filter((f) => /^localNames.*\.js$/.test(f)).sort();
  for (const file of dataFiles) {
    for (const [name, value] of Object.entries(await load(`${DATA}/${file}`))) {
      if (name.endsWith('_NAME_SOURCES')) sources.push(...Object.keys(value));
      else if (name.endsWith('_NAMES')) records.push(...Object.values(value));
    }
  }
  const regionData = (await load(`${DATA}/regions.js`)).default;
  const regions = regionData.map((r) => r.id);
  const map = await load(`${DATA}/worldMapData.js`);
  const regionText = [
    ['regions.js', regionData],
    ['worldMapData.js', [...Object.values(map.REGIONS), ...Object.values(map.WORLD_LOCATIONS)]],
  ].flatMap(([file, entries]) => entries.map((e) => (
    { file, id: e.id, name: e.name, culture: e.culture, description: e.description }
  )));
  const files = {};
  for (const dir of TEXT_DIRS) walk(root, dir, files);
  return { regions, regionText, records, sources, files };
}

async function main(fixtures) {
  const projects = fixtures.length
    ? fixtures.map((f) => [f, JSON.parse(readFileSync(f, 'utf8'))])
    : [['project', await loadProject()]];
  for (const [label, project] of projects) {
    const problems = lintLocalNames(project);
    if (problems.length) {
      console.error(`lint-local-names: ${label}: ${problems.length} problem(s)\n  ${problems.join('\n  ')}`);
      process.exitCode = 1;
    } else {
      console.log(`lint-local-names: ${label}: ok (${project.records.length} records)`);
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main(process.argv.slice(2));
}
