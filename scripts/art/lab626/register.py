"""Register only the hand-authored gallery assets."""
import hashlib
import json
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[3]
path = root/'docs/act1-art-manifest.json'
manifest = json.loads(path.read_text(encoding='utf8'))
rows = []
for png in sorted((root/'public/assets/game/act1').glob('*/lab_*.png')):
    if png.stem not in {'lab_gallery','lab_life_needs','lab_alpine','lab_folding','lab_cell',
                         'lab_membrane','lab_reef','lab_thin_air','lab_capstone_link','lab_dial',
                         'lab_watering_can','lab_lamp','lab_bottle','lab_plant','lab_desk','lab_locked'}:
        continue
    category = png.parent.name
    kind, anchor = {'grounds':('scene_ground','backdrop'),'ui':('ui_icon','icon'),
                    'props':('world_prop','ground')}[category]
    with Image.open(png) as im:
        size = list(im.size)
    rows.append(dict(slot=png.stem, target_repo_path=png.relative_to(root).as_posix(),
                     kind=kind, anchor_hint=anchor, size=size, scenes='Biology lab gallery',
                     status='reference', origin='authored', source='Original pixel geometry',
                     sha256=hashlib.sha256(png.read_bytes()).hexdigest(),
                     provenance=dict(tool='Python / Pillow',script='scripts/art/lab626/draw.py',
                                     seed=626, date='2026-12-25'),
                     qa=dict(score=4, notes='Standalone gallery preview. Independent review pending.')))
assert len(rows)==16
by_slot={r['slot']:r for r in rows}
for i,entry in enumerate(manifest['entries']):
    if entry['slot'] in by_slot:
        new=by_slot.pop(entry['slot'])
        assert new['target_repo_path']==entry['target_repo_path']
        manifest['entries'][i]=new
manifest['entries'].extend(by_slot.values())
for dest,obj in [(path,manifest),(root/'docs/lab626.provenance.json',rows)]:
    dest.write_bytes((json.dumps(obj,ensure_ascii=False,indent=2)+'\n').encode())
