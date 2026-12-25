import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { DESERT_CAR_FRAMES, DESERT_CAR_ROADS, DESERT_CAR_ICONS, TEMPERATURE_GAUGES }
  from '../../../src/renderer/game/data/zagrosCarArt.js';

const dir = 'public/game/zagros/';
const file = 'docs/act1-art-manifest.json';
const original = fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const slots = [...DESERT_CAR_FRAMES, ...DESERT_CAR_ROADS, ...Object.values(DESERT_CAR_ICONS),
  ...Object.values(TEMPERATURE_GAUGES)];
const rows = slots.map(slot => {
  const car = DESERT_CAR_FRAMES.includes(slot);
  const road = DESERT_CAR_ROADS.includes(slot);
  const target = dir + slot + '.png';
  const data = fs.readFileSync(target);
  const tool = car ? 'Blender 5.1.2 Cycles CPU + Aseprite 1.3.17.2' : 'Original pixel geometry with Pillow';
  return {
    slot, target_repo_path: target, origin: 'authored', status: 'reference',
    source: tool, kind: road ? 'scene_ground' : car ? 'world_prop' : 'ui_icon',
    scenes: 'Zagros car build and road trials',
    qa: { score: 4, notes: 'Author review of standalone art at three viewports. Independent review and scene integration pending.' },
    anchor_hint: road ? 'backdrop' : car ? 'ground' : 'icon',
    size: [data.readUInt32BE(16), data.readUInt32BE(20)],
    sha256: createHash('sha256').update(data).digest('hex'),
    provenance: {
      tool, date: '2026-12-25', author: 'chatgpt-art-director',
      script: 'scripts/art/zagros/' + (car ? 'export.py' : road ? 'roads.py' : 'instruments.py'),
      ...(car ? { mask: DESERT_CAR_FRAMES.indexOf(slot), model: 'scripts/art/zagros/car.py',
        finish: 'scripts/art/zagros/finish.lua' } : {}),
      ...(road ? { seed: 4770 + DESERT_CAR_ROADS.indexOf(slot) } : {}),
    },
  };
});

fs.writeFileSync('docs/zagros-car.provenance.json', JSON.stringify(rows, null, 2) + '\n');
// Preserve the exact formatting of unrelated records, including decimal weights.
const entries = JSON.parse(original).entries;
const payload = rows.map(row => JSON.stringify(row, null, 2).replace(/^/gm, '    ')).join(',\n');
const first = entries.findIndex(e => slots.includes(e.slot));
let next;
if (first === -1) {
  const end = original.lastIndexOf('\n  ]');
  if (end < 0) throw new Error('Expected manifest entries');
  next = original.slice(0,end) + ',\n' + payload + original.slice(end);
} else {
  const old = entries.slice(first, first + rows.length);
  if (!rows.every((r,i) => old[i]?.target_repo_path === r.target_repo_path)) {
    throw new Error('Unexpected slot collision or ordering');
  }
  const previous = old.map(row => JSON.stringify(row, null, 2).replace(/^/gm, '    ')).join(',\n');
  if (!original.includes(previous)) throw new Error('Check existing block formatting');
  next = original.replace(previous, payload);
}
JSON.parse(next);
fs.writeFileSync(file, next);
