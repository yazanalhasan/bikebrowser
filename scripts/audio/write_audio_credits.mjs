// Write public/game/audio/AUDIO_CREDITS.md.
//
//   node scripts/audio/write_audio_credits.mjs
//
// The effect, ambient and stinger rows come from
// scripts/audio/act1_sfx_report.json, which build_act1_sfx.py writes as
// it builds the files, so a credit cannot name a source the file was not
// made from. The music rows are written out here, from the files' own
// tags and the owner's statement about how they were made.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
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
// Bridge Quest effects (Card #56), from scripts/audio/bridge_quest_sfx_report.json.
const bridgeReportPath = join(root, 'scripts', 'audio', 'bridge_quest_sfx_report.json');
const bridge = existsSync(bridgeReportPath) ? JSON.parse(readFileSync(bridgeReportPath, 'utf8')) : [];
for (const r of bridge) {
  for (const ext of ['.ogg', '.mp3']) {
    rows.push([`${r.file}${ext}`,
      'original, made with Python, NumPy and SciPy (`scripts/audio/build_bridge_quest_sfx.py`: modal wood synthesis, stick-slip creak, layered foley; nothing sampled)',
      'CC0 1.0 (made for this game)', '`scripts/audio/build_bridge_quest_sfx.py`']);
  }
}

// Act 2 Altiplano loop: the rows below are the ones the region slice wrote by hand.
rows.push(["music/altiplano_loop.mp3", "original, made with Python (`scripts/audio/build_altiplano_loop.py`: a Karplus-Strong plucked string, a sine-and-noise flute, a soft drum and a bass written sample by sample with NumPy and SciPy; no recording, no model, no voice) and encoded with FFmpeg", "CC0 1.0 (made for this game)", "`scripts/audio/build_altiplano_loop.py`"]);
rows.push(["music/altiplano_loop.ogg", "original, made with Python (`scripts/audio/build_altiplano_loop.py`: same render as the mp3) and encoded with FFmpeg", "CC0 1.0 (made for this game)", "`scripts/audio/build_altiplano_loop.py`"]);

// Act 2 workshop effects (card #45), from scripts/audio/act2_sfx_report.json.
const act2ReportPath = join(root, 'scripts', 'audio', 'act2_sfx_report.json');
const act2 = existsSync(act2ReportPath) ? JSON.parse(readFileSync(act2ReportPath, 'utf8')) : [];
for (const r of act2) {
  for (const ext of ['.ogg', '.mp3']) {
    rows.push([`${r.file}${ext}`,
      'original, made with Python, NumPy and SciPy (`scripts/audio/build_act2_sfx.py`: synthesised sample by sample; nothing sampled, no model, no voice)',
      'CC0 1.0 (made for this game)', '`scripts/audio/build_act2_sfx.py`']);
  }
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


const BRIDGE_WHEN = {
  'sfx/world/bridge_plank_thud': 'a mesquite plank is placed (`_onPlaceBeam`)',
  'sfx/world/bridge_wood_creak': 'the loaded bike rolls onto the deck, and again before a deck gives way (`_onAllPlaced`)',
  'sfx/bike/bridge_bike_roll': 'the test ride starts, repeated along the 7 s crossing (`_onAllPlaced`)',
  'sfx/world/bridge_comic_collapse': 'the deck does not hold and drops (`_failLoadTest`)',
  'sfx/world/bridge_hold_chime': 'the bike reaches the far side and the bridge held (`_onAllPlaced` ride complete)',
};
function BRIDGE_SECTION(bridge) {
  const lines = bridge.map((r) => `| \`${r.file}\` | effect | ${r.seconds.toFixed(2)} s | ${r.lufs.toFixed(1)} / ${r.mp3_lufs.toFixed(1)} | ${r.true_peak_dbtp.toFixed(1)} | ${r.what} | ${BRIDGE_WHEN[r.file]} |`);
  return `
## Bridge Quest sound effects (23 Dec 2026, BikeBrowser Audio & Voice, Work Board Card #56)

Five original effects for the dry-wash bridge quest, made on the CPU with Python, NumPy and SciPy by \`scripts/audio/build_bridge_quest_sfx.py\` (physical modelling and layered foley: decaying modal resonances for wood, stick-slip friction through plank bending modes for the creak, filtered noise for tyres and water, marimba and harp tones for the chime). Nothing is sampled and no model output is used. Licence: CC0 1.0 (made for this game).

Masters were rendered at 48 kHz, faded in (2-20 ms) and out (40-120 ms) so they cannot click, levelled towards the -14 LUFS effect target with the true-peak limit winning, resampled to 44.1 kHz mono and written as \`.ogg\` (Vorbis \`-q:a 4\`) plus \`.mp3\` (LAME 96 kbps), the same as the other effects. Loudness is measured on the shipped file repeated end to end (as in the table above); true peak is the higher of the \`.ogg\` and the \`.mp3\` (FFmpeg \`ebur128=peak=true\`). The short, peaky wood sounds sit below -14 LUFS because they cannot get louder without passing the peak limit.

| File | Kind | Length | LUFS (.ogg / .mp3) | True peak (dBTP) | What it is | Played when |
|---|---|---|---|---|---|---|
${lines.join('\n')}
`;
}

// Sections added by hand after the sound pass (the 23 Dec 2026
// post-processing notes) are kept as they are when this is re-run.
const creditsPath = join(audio, 'AUDIO_CREDITS.md');
const previous = existsSync(creditsPath) ? readFileSync(creditsPath, 'utf8') : '';
const postAt = previous.indexOf('\n## Post-processing after the sound pass');
let post = '';
if (postAt >= 0) {
  const bridgeAt = previous.indexOf('\n## Bridge Quest sound effects', postAt);
  post = '\n' + previous.slice(postAt + 1, bridgeAt >= 0 ? bridgeAt : undefined).replace(/\s+$/, '') + '\n';
}

// The Altiplano note was written by hand by the region slice: keep it.
const altiAt = previous.indexOf('## Altiplano region loop');
const altiEnd = previous.indexOf('## Act 2 workshop effects');
const alti = altiAt >= 0 ? '\n' + previous.slice(altiAt, altiEnd > altiAt ? altiEnd : undefined).replace(/\s+$/, '') + '\n' : '';
const act2Section = act2.length ? `
## Act 2 workshop effects (card #45)

Made on the CPU by \`scripts/audio/build_act2_sfx.py\`; levels measured on the shipped files. Licence: CC0 1.0.

| File | Length | LUFS (.ogg / .mp3) | True peak (dBTP) | What it is |
|---|---|---|---|---|
${act2.map((r) => `| \`${r.file}\` | ${r.seconds.toFixed(2)} s | ${r.lufs.toFixed(1)} / ${r.mp3_lufs.toFixed(1)} | ${r.true_peak_dbtp.toFixed(1)} | ${r.what} |`).join('\n')}
` : '';

// Effects turned up or down afterwards (card #168), from level_sfx.py's report.
const levelPath = join(root, 'scripts', 'audio', 'loudness_report.json');
const relevel = existsSync(levelPath) ? JSON.parse(readFileSync(levelPath, 'utf8')) : [];
const relevelSection = relevel.length ? `
## Effects re-levelled (card #168)

These replace the levels given above for the same files. \`scripts/audio/level_sfx.py\` turned them down or up (gain, at most 5 dB of limiting) so every effect measures -25.5 to -18 LUFS. Sources and licences are unchanged.

| File | LUFS before | LUFS (.ogg / .mp3) | True peak (dBTP) |
|---|---|---|---|
${relevel.map((r) => `| \`${r.file}\` | ${r.lufs_before.toFixed(1)} | ${r.lufs.toFixed(1)} / ${r.mp3_lufs.toFixed(1)} | ${r.true_peak_dbtp.toFixed(1)} |`).join('\n')}
` : '';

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
${post}${bridge.length ? BRIDGE_SECTION(bridge) : ''}${alti}${act2Section}${relevelSection}`;

writeFileSync(join(audio, 'AUDIO_CREDITS.md'), out);
console.log(`AUDIO_CREDITS.md: ${rows.length} files`);
