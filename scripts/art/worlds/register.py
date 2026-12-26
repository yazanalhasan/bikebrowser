"""Refresh only CAP-A1 metadata. Run from any working directory."""
import hashlib
import json
from pathlib import Path
from struct import unpack

root = Path(__file__).resolve().parents[3]
file = root / "docs/act1-art-manifest.json"
manifest = json.loads(file.read_bytes())
studies = json.loads((root / "scripts/art/worlds/studies.json").read_bytes())
rows = []
for world in ("ember_basin", "saltglass", "tidewarm", "glass_moon"):
    for kind in ("card", "backdrop"):
        wide = kind == "backdrop"
        slot = world + "_" + kind
        target = "public/game/capstone/worlds/" + slot + ".png"
        png = (root / target).read_bytes()
        size = unpack(">II", png[16:24])
        assert slot in studies and size == ((384, 120) if wide else (80, 56))
        rows.append(dict(slot=slot, target_repo_path=target, size=size,
                         kind="scene_ground" if wide else "ui_icon", anchor_hint="backdrop" if wide else "icon",
                         origin="authored", status="reference", scenes="Capstone world selection",
                         display=dict(safe=[100, 0, 184, 120] if wide else [4, 4, 72, 48],
                                      focal=[192, 72] if wide else [40, 34], scale=2, cropsSides=wide),
                         source="Native Aseprite pixel illustration, scripts/art/worlds/paint.lua",
                         sha256=hashlib.sha256(png).hexdigest(),
                         provenance=dict(tool="Aseprite 1.3.17.2 Lua", date="2026-12-26", card=381,
                                         script="scripts/art/worlds/paint.lua",
                                         study="scripts/art/worlds/studies.json#" + slot),
                         qa=dict(score=4, notes="Staged comparison, pending independent review.")))
targets = {r["target_repo_path"] for r in rows}
manifest["entries"] = [r for r in manifest["entries"] if r["target_repo_path"] not in targets] + rows
for dest, data in [(file, manifest), (root / "docs/worlds-381.provenance.json", rows)]:
    dest.write_bytes((json.dumps(data, indent=2, ensure_ascii=False) + "\n").encode())
