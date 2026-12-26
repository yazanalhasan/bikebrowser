"""Register board 616 pictures without altering any gameplay data."""
from pathlib import Path
from PIL import Image
import hashlib
import json
import restyle

root=Path(__file__).resolve().parents[3]
folder=root/'public/game/rigs'
file=root/'docs/act1-art-manifest.json'
manifest=json.loads(file.read_bytes())
rows=[]
for path in sorted(folder.glob('*.png')):
    shop=path.stem.startswith('workshop_')
    base='Pillow original pixel geometry' if shop else 'Blender Cycles CPU 5.1.2 and Aseprite 1.3.17.2'
    source=base+', surface repainted by SDXL img2img (ComfyUI 0.22.0)'
    finish=''
    if path.stem=='workshop_airplane':
        source+=', lamps finished in Aseprite 1.3.17.2'
        finish=', then scripts/art/rigs/hangar_lamps.lua'
    name=path.stem if shop else path.stem[len('rig_'):]
    rows.append(dict(slot=path.stem, target_repo_path=path.relative_to(root).as_posix(),
                     kind='scene_ground' if shop else 'world_prop', origin='generated',
                     status='reference', source=source, size=list(Image.open(path).size),
                     sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                     scenes='Repair workshops', anchor_hint='backdrop' if shop else 'ground',
                     provenance=dict(tool=source, date='2026-12-26',
                                     script='scripts/art/rigs/'+('shops.py' if shop else 'parts.py'),
                                     post=('' if shop else 'scripts/art/rigs/finish.lua, then ')+'scripts/art/rigs/restyle.py'+finish,
                                     model=restyle.CKPT, loras=[dict(name=n, weight=w) for n,w in restyle.LORAS],
                                     controlnet=restyle.CONTROLNET, seed=restyle.seed_for(path.stem if shop else name),
                                     prompt=restyle.STYLE+(restyle.ROOMS[path.stem[len('workshop_'):]] if shop else restyle.PARTS[name]),
                                     reference_use='img2img of this repository\'s own render only'),
                     qa=dict(score=4, scored_by='author', notes='Author self-score, not a review. Independent review pending.')))
assert len(rows)==32
manifest['entries']=[e for e in manifest['entries'] if not e['target_repo_path'].startswith('public/game/rigs/')]
manifest['entries'].extend(rows)
for dst,obj in [(file,manifest),(root/'docs/repair-rig-art.provenance.json',rows)]:
    dst.write_bytes((json.dumps(obj,indent=2,ensure_ascii=False)+'\n').encode())
