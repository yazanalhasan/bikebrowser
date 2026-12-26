"""Finish card #726 from the last pre-rendered ComfyUI animal set.

The sheep are intentionally copied byte-for-byte from 1c739c63~1.  The
painted goats from that same revision keep their coat texture and distinct
poses; this pass only makes the two horns and hanging beard legible at 1x.
The staged PNGs are then exported through Aseprite for hard alpha.
"""
from __future__ import annotations

from io import BytesIO
from pathlib import Path
import hashlib
import json
import os
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageDraw

from act_from_idle import goat_grazing, patch_sheep_fleece
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from ebike_gates import clean_sprite  # noqa: E402


ROOT = Path(__file__).resolve().parents[3]
TARGET = ROOT / "public/game/husbandry/sheep-goats"
SOURCE_REVISION = "1c739c63~1"
ASEPRITE = os.getenv("ASEPRITE", r"C:\Program Files\Aseprite\Aseprite.exe")
INK = "#2a1a14"
HORN = "#c7af9c"
HORN_SHADOW = "#8c6d58"
BEARD = "#4a231d"
BEARD_LIGHT = "#6d3c28"
GOAT_ACT_DESCRIPTION = "Goat action frame: brown goat grazing, two horns, beard."


def source_png(name: str) -> bytes:
    path = f"public/game/husbandry/sheep-goats/{name}.png"
    return subprocess.check_output(["git", "show", f"{SOURCE_REVISION}:{path}"], cwd=ROOT)


def source_text(path: str) -> str:
    return subprocess.check_output(
        ["git", "show", f"{SOURCE_REVISION}:{path}"], cwd=ROOT, text=True, encoding="utf-8"
    )


def paint_goat(name: str, image: Image.Image) -> Image.Image:
    draw = ImageDraw.Draw(image)
    if name == "hus_goat_idle":
        # Separate swept-back and upright horns. Dark outline stays one pixel.
        draw.polygon([(38, 5), (38, 3), (40, 1), (42, 0), (43, 1),
                      (42, 2), (40, 4), (40, 6)], fill=INK)
        draw.line([(39, 4), (40, 2), (42, 1)], fill=HORN)
        draw.polygon([(44, 5), (45, 3), (47, 1), (49, 1), (50, 2),
                      (48, 3), (47, 5), (46, 6)], fill=INK)
        draw.line([(46, 4), (47, 2), (49, 2)], fill=HORN_SHADOW)
        # Beard hangs outside the neck silhouette beneath the chin.
        draw.polygon([(47, 17), (51, 17), (51, 20), (50, 20), (50, 23),
                      (49, 25), (47, 23), (47, 20), (46, 19)], fill=INK)
        draw.line([(49, 19), (49, 23)], fill=BEARD_LIGHT)
        draw.point((48, 22), fill=BEARD)
    else:
        raise ValueError(name)
    return image


def refresh_metadata() -> None:
    provenance_path = ROOT / "docs/husbandry-sheep-goats-art.provenance.json"
    rows = json.loads(source_text("docs/husbandry-sheep-goats-art.provenance.json"))
    by_key = {row["key"]: row for row in rows}
    for key, row in by_key.items():
        path = TARGET / f"{key}.png"
        with Image.open(path) as image:
            row["size"] = list(image.size)
        row["sha256"] = hashlib.sha256(path.read_bytes()).hexdigest()
        if key.startswith("hus_goat"):
            row["workflow"] = "scripts/art/poses_sheep_goats/paint_pre_render.py"
            row["post"] = row["post"].rstrip(". ") + (
                "; card #726 adds only two separated horn tips and a hanging beard with Pillow, "
                "then hard-alpha exports through Aseprite 1.3.17.2. Krita 5.3.5 export check succeeded."
            )
    by_key["hus_goat_act"].update(
        description=GOAT_ACT_DESCRIPTION,
        workflow="scripts/art/poses_sheep_goats/act_from_idle.py",
        post="Built from hus_goat_idle: same body and legs, head and neck turned down to graze, horns, beard and "
        "outline drafted with Pillow. Aseprite head.lua repaints the face, horns and beard (#1085). The ComfyUI fields describe the idle paint.",
    )
    by_key["hus_sheep_act"]["post"] = by_key["hus_sheep_act"]["post"].rstrip(". ") + (
        "; flat fleece patch at the neck repainted with the sheep's own fleece texture (Pillow)."
    )
    provenance_path.write_text(json.dumps(rows, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    picks = json.loads(source_text("docs/husbandry-sheep-goats-art.picks.json"))
    picks["workflow"] = "scripts/art/poses_sheep_goats/paint_pre_render.py"
    picks["authored_source"] = "ComfyUI pre-render at 1c739c63~1; Pillow identity pixels; Aseprite hard-alpha"
    picks["qa_note"] = (
        "Restored the pre-render texture; goat action frame rebuilt from the idle goat as a grazing pose; "
        "and compared idle/action beside Act 1 dog and bighorn sheep. Pending independent review."
    )
    picks["reproduce"] = ["python scripts/art/poses_sheep_goats/paint_pre_render.py"]
    picks["intro"] = (
        "Card #726 restores the ComfyUI-painted pre-render set at 1c739c63~1. The grazing sheep's flat neck patch now carries fleece texture; "
        "the idle goat keeps its painted texture with readable horn and beard pixels, and the action goat is the idle "
        "goat grazing, built from the idle frame."
    )
    picks.pop("seeds_surveyed", None)
    for item in picks["items"]:
        item.pop("seeds_surveyed", None)
        if item["key"] == "hus_goat_act":
            item["description"] = GOAT_ACT_DESCRIPTION
            item["post"] = by_key["hus_goat_act"]["post"]
        elif item["key"] == "hus_sheep_act":
            item["post"] = by_key["hus_sheep_act"]["post"]
        elif item["key"] == "hus_goat_idle":
            item["post"] = item["post"].rstrip(". ") + "; two separated horns and hanging beard; Aseprite hard-alpha finish."
    (ROOT / "docs/husbandry-sheep-goats-art.picks.json").write_text(
        json.dumps(picks, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )

    manifest_path = ROOT / "docs/act1-art-manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    base_manifest = json.loads(source_text("docs/act1-art-manifest.json"))
    base_entries = {e.get("slot"): e for e in base_manifest["entries"] if e.get("slot") in by_key}
    for entry in manifest["entries"]:
        key = entry.get("slot")
        if key not in by_key:
            continue
        replacement = base_entries[key]
        row = by_key[key]
        replacement["size"] = row["size"]
        replacement["sha256"] = row["sha256"]
        replacement["source"] = row["source"]
        replacement["qa"]["notes"] = picks["qa_note"]
        replacement["provenance"]["post"] = row["post"]
        replacement["provenance"]["workflow"] = row["workflow"]
        if key == "hus_goat_act":
            replacement["description"] = GOAT_ACT_DESCRIPTION
        entry.clear()
        entry.update(replacement)
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    lines = [
        "# Husbandry art: sheep and goats (card #726)", "",
        picks["intro"], "",
        "| Frame | Size | SHA-256 |", "|---|---|---|",
    ]
    for row in rows:
        lines.append(f'| `{row["key"]}` | {row["size"][0]}x{row["size"][1]} | `{row["sha256"]}` |')
    lines += [
        "", "## Tool record", "",
        "- Blender 5.1.2 pose renders remain reference only.",
        "- The retained paint is the local ComfyUI SDXL + `bbact1style_v2` + `pixel-art-xl` pre-render at `1c739c63~1`; prompts and seeds are in the per-file JSON.",
        "- Krita 5.3.5 successfully opened and exported the goat source during this pass.",
        "- Pillow adds the idle goat horn/beard pixels and builds `hus_goat_act` from it (`act_from_idle.py`); Aseprite 1.3.17.2 performs the hard-alpha export and repaints the grazing head with `head.lua` (#1085).",
        "", "## Rebuild", "", "```", "python scripts/art/poses_sheep_goats/paint_pre_render.py", "node scripts/generate-act1-art-registry.mjs", "```", "",
    ]
    (ROOT / "docs/husbandry-sheep-goats-art.md").write_text("\n".join(lines), encoding="utf-8")


def main() -> None:
    TARGET.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="sheep-goats-") as stage_dir:
        stage = Path(stage_dir)
        for name in ("hus_sheep_idle", "hus_sheep_act", "hus_goat_idle", "hus_goat_act"):
            raw = source_png(name)
            if name == "hus_sheep_act":  # only the flat neck patch is repainted
                patch_sheep_fleece(Image.open(BytesIO(raw)).convert("RGBA")).save(TARGET / f"{name}.png")
                continue
            if name == "hus_sheep_idle":
                (TARGET / f"{name}.png").write_bytes(raw)
                continue
            if name == "hus_goat_act":
                with Image.open(TARGET / "hus_goat_idle.png") as idle:
                    painted = goat_grazing(idle.convert("RGBA"))
            else:
                painted = paint_goat(name, Image.open(BytesIO(raw)).convert("RGBA"))
            staged = stage / f"{name}.png"
            painted.save(staged)
            subprocess.run([
                ASEPRITE, "-b",
                "--script-param", f"input={staged}",
                "--script-param", f"output={TARGET / (name + '.png')}",
                "--script", str(Path(__file__).with_name("hard_alpha.lua")),
            ], check=True)
            if name == "hus_goat_act":  # the rotation can leave purple rim pixels
                with Image.open(TARGET / f"{name}.png") as out:
                    cleaned = clean_sprite(np.array(out.convert("RGBA")))[0]
                Image.fromarray(cleaned).save(staged)
                subprocess.run([
                    ASEPRITE, "-b", "--script-param", f"input={staged}",
                    "--script-param", f"output={TARGET / (name + '.png')}",
                    "--script", str(Path(__file__).with_name("head.lua")),
                ], check=True)
    subprocess.run([sys.executable, str(ROOT / "scripts/art/ebike_gates.py"), "--files",
                    *(str(TARGET / f"{n}.png") for n in ("hus_goat_act", "hus_goat_idle", "hus_sheep_act", "hus_sheep_idle")),
                    "--json", str(ROOT / "docs/husbandry-sheep-goats-art.gates.json")], check=True)
    refresh_metadata()
    subprocess.run(["node", "scripts/generate-act1-art-registry.mjs"], cwd=ROOT, check=True)


if __name__ == "__main__":
    main()
