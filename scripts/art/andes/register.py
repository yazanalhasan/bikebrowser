"""Register only the Andes counting and rack repair sprites from card 424."""
import hashlib
import json
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[3]
file = root / 'docs/act1-art-manifest.json'
manifest = json.loads(file.read_bytes())
names = ('count_dot count_tray count_sign grass_rope grass_fibre wool yarn copper bundle '
         'rack_cracked rack_fraying rack_lashed rack_repaired').split()
rows = []
for name in names:
    slot = 'andes_' + name
    path = root / 'public/game/andes' / (slot + '.png')
    rack = name.startswith('rack_')
    with Image.open(path) as image:
        assert set(image.getchannel('A').getdata()) == {0, 255}
        size = list(image.size)
    rows.append(dict(slot=slot, target_repo_path=path.relative_to(root).as_posix(),
                     origin='authored', kind='world_prop' if rack else 'ui_icon',
                     scenes='Andes counting' if name.startswith('count_') else 'Andes cargo repair',
                     size=size, anchor_hint='ground' if rack else 'icon', status='reference',
                     source='Original integer pixel artwork in scripts/art/andes/parts.py',
                     sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                     provenance=dict(tool='Python Pillow ImageDraw, CPU', card=424,
                                     date='2026-12-26', script='scripts/art/andes/parts.py'),
                     qa=dict(score=4, notes='Staged comparison with Act 1. Independent art review pending.')))
paths = {row['target_repo_path'] for row in rows}
manifest['entries'] = [e for e in manifest['entries'] if e['target_repo_path'] not in paths] + rows
for dest, data in [(file, manifest), (root / 'docs/andes-424.provenance.json', rows)]:
    dest.write_bytes((json.dumps(data, indent=2, ensure_ascii=False) + '\n').encode())
