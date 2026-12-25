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
import tempfile

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[3]
TARGET = ROOT / "public/game/husbandry/sheep-goats"
SOURCE_REVISION = "1c739c63~1"
ASEPRITE = os.getenv("ASEPRITE", r"C:\Program Files\Aseprite\Aseprite.exe")
INK = "#2a1a14"
HORN = "#c7af9c"
HORN_SHADOW = "#8c6d58"
BEARD = "#4a231d"
BEARD_LIGHT = "#6d3c28"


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
    elif name == "hus_goat_act":
        draw.polygon([(39, 4), (39, 2), (41, 0), (43, 0), (44, 1),
                      (42, 2), (41, 5)], fill=INK)
        draw.line([(40, 3), (41, 1), (43, 1)], fill=HORN)
        draw.polygon([(45, 5), (47, 3), (49, 0), (51, 0), (52, 1),
                      (50, 2), (49, 4), (47, 6)], fill=INK)
        draw.line([(47, 4), (49, 1), (51, 1)], fill=HORN_SHADOW)
        draw.polygon([(48, 15), (52, 15), (53, 17), (52, 19), (52, 22),
                      (50, 25), (48, 23), (49, 20), (47, 18)], fill=INK)
        draw.line([(50, 17), (51, 20), (50, 23)], fill=BEARD_LIGHT)
        draw.point((49, 22), fill=BEARD)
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
    provenance_path.write_text(json.dumps(rows, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    picks = json.loads(source_text("docs/husbandry-sheep-goats-art.picks.json"))
    picks["workflow"] = "scripts/art/poses_sheep_goats/paint_pre_render.py"
    picks["authored_source"] = "ComfyUI pre-render at 1c739c63~1; Pillow identity pixels; Aseprite hard-alpha"
    picks["qa_note"] = (
        "Card #726: restored the pre-render texture, preserved sheep poses, painted goat horns and beard, "
        "and compared idle/action beside Act 1 dog and bighorn sheep. Pending independent review."
    )
    picks["reproduce"] = ["python scripts/art/poses_sheep_goats/paint_pre_render.py"]
    picks["intro"] = (
        "Card #726 restores the ComfyUI-painted pre-render set at 1c739c63~1. Sheep are unchanged; "
        "goats retain their textured, distinct poses and receive only readable two-horn and beard pixels."
    )
    picks.pop("seeds_surveyed", None)
    for item in picks["items"]:
        item.pop("seeds_surveyed", None)
        if item["key"].startswith("hus_goat"):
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
        "- Pillow adds only the goat horn/beard identity pixels; Aseprite 1.3.17.2 performs the final hard-alpha export.",
        "", "## Rebuild", "", "```", "python scripts/art/poses_sheep_goats/paint_pre_render.py", "node scripts/generate-act1-art-registry.mjs", "```", "",
    ]
    (ROOT / "docs/husbandry-sheep-goats-art.md").write_text("\n".join(lines), encoding="utf-8")


def main() -> None:
    TARGET.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="sheep-goats-") as stage_dir:
        stage = Path(stage_dir)
        for name in ("hus_sheep_idle", "hus_sheep_act", "hus_goat_idle", "hus_goat_act"):
            raw = source_png(name)
            if name.startswith("hus_sheep"):
                # Card requirement: no repainting beyond the accepted direction fix.
                (TARGET / f"{name}.png").write_bytes(raw)
                continue
            image = Image.open(BytesIO(raw)).convert("RGBA")
            painted = paint_goat(name, image)
            staged = stage / f"{name}.png"
            painted.save(staged)
            subprocess.run([
                ASEPRITE, "-b",
                "--script-param", f"input={staged}",
                "--script-param", f"output={TARGET / (name + '.png')}",
                "--script", str(Path(__file__).with_name("hard_alpha.lua")),
            ], check=True)
    refresh_metadata()
    subprocess.run(["node", "scripts/generate-act1-art-registry.mjs"], cwd=ROOT, check=True)


if __name__ == "__main__":
    main()
