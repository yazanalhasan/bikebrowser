#!/usr/bin/env node
// Card #402: plan the draft pronunciation clips for the local-name records.
// Spec: docs/audio/local-name-audio.md. Writes a plan; makes no audio.
//
//   node scripts/audio/local-name-clips.mjs --names <localNames.js> --out <plan.json> [--ids a,b,c]
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const SPEEDS = Object.freeze({ normal: 1.0, slow: 0.7 });

const ARABIC_SCRIPT = /\p{Script=Arabic}/u;
const mms = (code, script) => ({ model: `facebook/mms-tts-${code}`, script });

// Keyed by the part of `language` before any "-". A language not listed has no
// engine yet, so its records are reported as blocked rather than voiced by a
// neighbouring language.
export const ENGINES = Object.freeze({
  ar: mms('ara', ARABIC_SCRIPT),
  fa: mms('fas', ARABIC_SCRIPT),
  ku: mms('kmr-script_latin'),
  qu: mms('quy'),
  sw: mms('swh'),
  tr: mms('tur'),
});

export function audioKeyFor(id) {
  return `name.${id}`;
}

export function planClips(records) {
  return records.flatMap((r) => {
    const engine = ENGINES[r.language.split('-')[0]];
    let reason = null;
    if (!engine) reason = `no TTS engine chosen for language "${r.language}"`;
    else if (engine.script && !engine.script.test(r.localName)) {
      reason = 'needs a sourced spelling in its own script';
    }
    return Object.entries(SPEEDS).map(([speed, rate]) => ({
      recordId: r.id,
      audioKey: audioKeyFor(r.id),
      speed,
      rate,
      file: `${r.id}.${speed}.ogg`,
      text: r.localName,
      language: r.language,
      model: reason ? null : engine.model,
      status: reason ? 'blocked' : 'ready',
      reason,
      // A generated clip is never checked, whatever the record says.
      nativeCheck: 'pending',
    }));
  });
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 2) args[argv[i].replace(/^--/, '')] = argv[i + 1];
  return args;
}

async function main() {
  const { names, out, ids } = parseArgs(process.argv.slice(2));
  if (!names || !out) throw new Error('usage: --names <localNames.js> --out <plan.json> [--ids a,b,c]');
  const { listLocalNames } = await import(pathToFileURL(resolve(names)).href);
  let records = listLocalNames();
  if (ids) {
    records = ids.split(',').map((id) => {
      const found = records.find((r) => r.id === id);
      if (!found) throw new Error(`unknown record id: ${id}`);
      return found;
    });
  }
  const clips = planClips(records);
  writeFileSync(out, `${JSON.stringify({ clips }, null, 2)}\n`);
  const ready = clips.filter((c) => c.status === 'ready').length;
  console.log(`${records.length} records, ${clips.length} clips: ${ready} ready, ${clips.length - ready} blocked`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();
