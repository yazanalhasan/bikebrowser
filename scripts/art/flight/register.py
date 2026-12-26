from pathlib import Path
import hashlib, json
from PIL import Image

manifest = Path('docs/act1-art-manifest.json')
data = json.loads(manifest.read_text(encoding='utf8'))
prefix = 'public/game/chinese/'
entries = []
for path in sorted(Path(prefix).glob('*.png')):
    slot = path.stem
    plane = slot.startswith('highland_plane')
    tool = ('Blender 5.1.2 Cycles CPU + ' if plane else '') + 'Aseprite 1.3.17.2'
    size = Image.open(path).size
    kind, anchor = {480: ('scene_ground','backdrop'), 48: ('ui_icon','icon')}.get(size[0], ('world_prop','ground'))
    entries.append(dict(slot=slot,target_repo_path=path.as_posix(),kind=kind,size=size,
        anchor_hint=anchor,sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
        origin='authored',status='reference',scenes='Yunnan',source=tool,
        provenance=dict(tool=tool,script='scripts/art/flight/'+('export.py' if plane else 'paint.lua'),
                        post='finish.lua' if plane else 'native pixel drawing',date='2026-12-26',card=501),
        qa=dict(score=4,notes='Staged art preview only. Independent review pending.')))
assert len(entries)==28
data['entries'] = [e for e in data['entries'] if not e['target_repo_path'].startswith(prefix)] + entries
for file, obj in [(manifest,data),(Path('docs/chinese-501.provenance.json'),entries)]:
    file.write_bytes((json.dumps(obj,ensure_ascii=False,indent=2)+'\n').encode())
