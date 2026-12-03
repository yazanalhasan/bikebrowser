// Write public/game/audio/AUDIO_CREDITS.md.
//
//   node scripts/audio/write_audio_credits.mjs
//
// The effect, ambient and stinger rows come from
// scripts/audio/act1_sfx_report.json, which build_act1_sfx.py writes as
// it builds the files, so a credit cannot name a source the file was not
// made from. The music rows are written out here, from the files' own
// tags and the owner's statement about how they were made.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const audio = join(root, 'public', 'game', 'audio');
const report = JSON.parse(readFileSync(join(root, 'scripts', 'audio', 'act1_sfx_report.json'), 'utf8'));

const KENNEY = {
  'Interface Sounds': 'https://kenney.nl/assets/interface-sounds',
  'Impact Sounds': 'https://kenney.nl/assets/impact-sounds',
  'RPG Audio': 'https://kenney.nl/assets/rpg-audio',
  'Music Jingles': 'https://kenney.nl/assets/music-jingles',
  'UI Audio': 'https://kenney.nl/assets/ui-audio',
};

const SUNO = [
  ['music/pixel_pedal_parade.mp3', 'Pixel Pedal Parade', '2026-04-12', 'cbbeee67-ff4e-4588-807e-e4079f6fa679'],
  ['music/pixel_pedal_parade_v2.mp3', 'Pixel Pedal Parade', '2026-04-12', '7a135160-071c-4dee-9b2b-458e3b0fb11f'],
  ['music/pixel_pedal_parade_v3.mp3', 'Pixel Pedal Parade', '2026-04-12', 'f545eb93-c9f9-4e13-9928-683d64ffd847'],
  ['music/pixel_pedal_parade_v4.mp3', 'Pixel Pedal Parade', '2026-04-12', 'bcd76176-62c6-4832-a44d-89ce3fcdfeb2'],
  ['music/pyramid_sandwalk.mp3', 'Pyramid Sandwalk', '2026-04-29', '02450731-5cf5-4658-98b8-5f3658371b7e'],
  ['music/qanun_jar_lid.mp3', 'Qanun Jar Lid', '2026-04-12', '5d00afcb-e1d6-442f-beeb-83baf0db407e'],
  ['music/warm_hands_quiet_gears.mp3', 'Warm Hands, Quiet Gears', '2026-04-12', '050f9c64-dbd1-4ea6-85fe-4456770baaaa'],
  ['music/workshop_tarab.mp3', 'Workshop Tarab', '2026-04-12', '1d541051-89fa-43b6-b942-5a2fbde89fbb'],
];

const ORIGINAL_LOOPS = [
  'music/garage_warm_oud.ogg', 'music/neighborhood_hybrid_ride.ogg', 'music/quest_focus_hybrid.ogg',
  'stingers/reward_tarabi_stinger.ogg', 'stingers/upgrade_unlock_hybrid.ogg',
];

const rows = [];
for (const r of report) {
  const m = /^Kenney, "([^"]+)" pack, file `([^`]+)`$/.exec(r.source);
  for (const ext of ['.ogg', '.mp3']) {
    rows.push([`${r.file}${ext}`,
      m ? `Kenney, "${m[1]}" pack, file \`${m[2]}\`; trimmed, faded and levelled with FFmpeg`
        : 'original, made with FFmpeg (its own tone and noise generators; nothing sampled)',
      m ? 'CC0 1.0' : 'CC0 1.0 (made for this game)',
      m ? KENNEY[m[1]] : '`scripts/audio/build_act1_sfx.py`']);
  }
}
for (const [file, title, date, id] of SUNO) {
  rows.push([file,
    `"${title}", artist \`yazanalhasan\`, made with Suno on ${date}. The owner confirmed on 29 Nov 2026 that it was made on a paid Suno plan.`,
    'Suno paid-plan terms; owned by the game\'s owner',
    `https://suno.com/song/${id}`]);
}
for (const file of ORIGINAL_LOOPS) {
  rows.push([file,
    'original, made with Python (`scripts/generate-audio.py`: tones written sample by sample) and encoded with FFmpeg',
    'made for this game', '`scripts/generate-audio.py`']);
}
rows.push(['music/desert_discovery.ogg',
  'an empty placeholder (0 bytes), kept because this pull request may not delete music. It is not audio and no scene plays it; the key is played by the built-in synthesizer.',
  'n/a', 'n/a']);

rows.sort((a, b) => a[0].localeCompare(b[0]));

// Every audio file on disk must have a row, and every row a file.
const onDisk = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(ogg|mp3|m4a|wav)$/i.test(name)) onDisk.push(relative(audio, p).replace(/\\/g, '/'));
  }
};
walk(audio);
const listed = new Set(rows.map((r) => r[0]));
const missingRow = onDisk.filter((f) => !listed.has(f));
const missingFile = [...listed].filter((f) => !onDisk.includes(f));
if (missingRow.length || missingFile.length) {
  console.error('not credited:', missingRow, '\ncredited but absent:', missingFile);
  process.exit(1);
}

const kinds = { sfx: 'effect', ambient: 'ambient loop', stinger: 'stinger' };
const levels = report.map((r) => `| \`${r.file}\` | ${kinds[r.kind]} | ${r.seconds.toFixed(2)} s | ${r.lufs.toFixed(1)} | ${r.true_peak_dbtp.toFixed(1)} | ${r.what} |`);

const out = `# Audio credits

Every audio file in the game, where it came from, and its licence. A file that is not in this list must not ship; \`tests/audio-files-present.test.mjs\` fails if a file here is missing or a file on disk is not here.

Written by \`scripts/audio/write_audio_credits.mjs\`. Do not edit by hand: change the build table in \`scripts/audio/build_act1_sfx.py\` and run both scripts.

- **Kenney** packs are by Kenney (kenney.nl) and are released under Creative Commons Zero (CC0 1.0, https://creativecommons.org/publicdomain/zero/1.0/). The licence was read on each pack's page and in the \`License.txt\` inside each download on 29 Nov 2026. CC0 needs no credit; it is given anyway.
- **Original** sounds were made for this game with free tools only. No sample, recording or generator output from anyone else is in them.
- **Suno** tracks: the owner, Dr. Yazan Al-Hasan, confirmed on 29 Nov 2026 that all eight were made on a **paid** Suno plan. Title, artist, date and song id are from each file's own tags.
- No file here came from Freesound, a hosted generator, or a GPU model.

## Files (${rows.length})

| File (under \`public/game/audio/\`) | Source | Licence | URL |
|---|---|---|---|
${rows.map((r) => `| \`${r[0]}\` | ${r[1]} | ${r[2]} | ${r[3]} |`).join('\n')}

## Levels of the files built for the sound pass

Measured on the shipped \`.ogg\` (true peak is the higher of the \`.ogg\` and the \`.mp3\`). Targets: effects -14 LUFS, ambient and stingers -16 LUFS, true peak no higher than -1 dBTP. The peak limit wins: a sharp click cannot reach -14 LUFS without clipping, so those sit lower. A clip under three seconds is measured repeated end to end, because a loudness meter cannot read anything that short.

| File | Kind | Length | LUFS | True peak (dBTP) | What it is |
|---|---|---|---|---|---|
${levels.join('\n')}

The music and the five older original files were not re-levelled: this pass makes no music changes.
`;
writeFileSync(join(audio, 'AUDIO_CREDITS.md'), out);
console.log(`AUDIO_CREDITS.md: ${rows.length} files`);
