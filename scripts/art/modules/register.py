"""Register native CAP-A2 sprites only. Run from repository root."""
from pathlib import Path
import hashlib, json, struct

manifest=Path('docs/act1-art-manifest.json')
data=json.loads(manifest.read_bytes())
rows=[]
for p in sorted(Path('public/game/capstone/modules').glob('*.png')):
    b=p.read_bytes()
    w,h=struct.unpack('>II',b[16:24])
    pad={24:1,32:1}.get(w,4 if h==96 else 0)
    rows.append(dict(slot=p.stem,target_repo_path=p.as_posix(),size=[w,h],
        kind='ui_icon',anchor_hint='icon',origin='authored',status='reference',
        scenes='Capstone module bench',
        display=dict(safe=[pad,pad,w-2*pad,h-2*pad],focal=[w//2,h//2],scale=2,cropsSides=False),
        source='Native Aseprite pixel illustration',sha256=hashlib.sha256(b).hexdigest(),
        provenance=dict(tool='Aseprite 1.3.17.2 Lua',script='scripts/art/modules/paint.lua',
            card=382,date='2026-12-26',styleReference='bench-ui #344 at f475b87e972cbb98518f733086d314150270ad2e'),
        qa=dict(score=4,notes='Staged comparison. Independent review pending.')))
assert len(rows)==15
paths={r['target_repo_path'] for r in rows}
data['entries']=[e for e in data['entries'] if e['target_repo_path'] not in paths]+rows
for f,d in [(manifest,data),(Path('docs/modules-382.provenance.json'),rows)]:
    f.write_bytes((json.dumps(d,ensure_ascii=False,indent=2)+'\n').encode())
