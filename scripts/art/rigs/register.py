"""Register board 616 pictures without altering any gameplay data."""
from pathlib import Path
from PIL import Image
import hashlib
import json

root=Path(__file__).resolve().parents[3]
folder=root/'public/game/rigs'
file=root/'docs/act1-art-manifest.json'
manifest=json.loads(file.read_bytes())
rows=[]
for path in sorted(folder.glob('*.png')):
    shop=path.stem.startswith('workshop_')
    source='Pillow original pixel geometry' if shop else 'Blender Cycles CPU 5.1.2 and Aseprite 1.3.17.2'
    rows.append(dict(slot=path.stem, target_repo_path=path.relative_to(root).as_posix(),
                     kind='scene_ground' if shop else 'world_prop', origin='authored',
                     status='reference', source=source, size=list(Image.open(path).size),
                     sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                     scenes='Repair workshops', anchor_hint='backdrop' if shop else 'ground',
                     provenance=dict(tool=source, date='2026-12-26' if path.stem in ('rig_brakes','rig_tire_brake') else '2026-12-25',
                                     script='scripts/art/rigs/'+('shops.py' if shop else 'parts.py'),
                                     post='4x nearest scaling' if shop else 'scripts/art/rigs/finish.lua'),
                     qa=dict(score=4, notes='Standalone workshop and 3x reference comparison. Independent review pending.')))
assert len(rows)==32
manifest['entries']=[e for e in manifest['entries'] if not e['target_repo_path'].startswith('public/game/rigs/')]
manifest['entries'].extend(rows)
for dst,obj in [(file,manifest),(root/'docs/repair-rig-art.provenance.json',rows)]:
    dst.write_bytes((json.dumps(obj,indent=2,ensure_ascii=False)+'\n').encode())
