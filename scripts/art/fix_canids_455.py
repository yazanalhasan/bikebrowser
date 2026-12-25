"""Card #455 review fixes to the husbandry dog sprites: deterministic CPU pixel edits (no model).

    python scripts/art/fix_canids_455.py block|legs|specks

Each step is idempotent. After the pixel edit it refreshes sha256/size in the provenance, the manifest and the
hash table in docs/husbandry-canids-art.md. Then run scripts/generate-act1-art-registry.mjs and
scripts/art/husbandry_evidence.py.
"""
from __future__ import annotations

import hashlib
import json
import re
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
CANIDS = ROOT / "public/game/husbandry/canids"
INK = (42, 26, 20, 255)
CLEAR = (0, 0, 0, 0)


def load(key: str) -> Image.Image:
    return Image.open(CANIDS / f"{key}.png").convert("RGBA")


def is_fill(image: Image.Image, x: int, y: int) -> bool:
    if not (0 <= x < image.width and 0 <= y < image.height):
        return False
    pixel = image.getpixel((x, y))
    return pixel[3] >= 128 and pixel != INK


def block() -> list[str]:
    """Remove the leftover grey block under the sled dog's belly and close the outline."""
    image = load("dog_sled_action")
    for x in range(29, 34):
        image.putpixel((x, 45), INK)          # belly underline
    for y in range(46, 50):
        for x in range(29, 33):
            image.putpixel((x, y), CLEAR)
        image.putpixel((33, y), INK)          # front edge of the hind leg
    image.save(CANIDS / "dog_sled_action.png")
    return ["dog_sled_action"]


def span(image: Image.Image, y: int, x0: int, x1: int) -> list[int]:
    return [x for x in range(x0, x1 + 1) if is_fill(image, x, y)]


def paint_leg(target: Image.Image, source: Image.Image, rows: tuple[int, int], cols,
              source_rows: tuple[int, int], source_cols: tuple[int, int], shade: float) -> None:
    """Copy coat clusters from the idle foreleg into a flat leg, matched by height and width fraction."""
    for y in range(rows[0], rows[1] + 1):
        xs = span(target, y, *cols(y))
        if not xs:
            continue
        sy = source_rows[0] + round((y - rows[0]) / (rows[1] - rows[0]) * (source_rows[1] - source_rows[0]))
        source_xs = span(source, sy, *source_cols)
        for i, x in enumerate(xs):
            sx = source_xs[round(i / max(1, len(xs) - 1) * (len(source_xs) - 1))]
            r, g, b, _ = source.getpixel((sx, sy))
            target.putpixel((x, y), (round(r * shade), round(g * shade), round(b * shade), 255))


def legs() -> list[str]:
    """Texture the flat post/bar forelegs in the two action frames that had them."""
    sled, idle = load("dog_sled_action"), load("dog_sled_idle")
    paint_leg(sled, idle, (46, 58), lambda y: (3, 18), (46, 61), (8, 22), 1.0)    # raised (near) leg
    paint_leg(sled, idle, (46, 62), lambda y: (19 if y < 59 else 15, 23), (46, 62), (8, 22), 0.75)  # planted
    sled.save(CANIDS / "dog_sled_action.png")

    mastiff, idle = load("dog_mastiff_action"), load("dog_mastiff_idle")
    paint_leg(mastiff, idle, (50, 65), lambda y: (29 if y < 62 else 23, 35), (49, 64), (21, 39), 0.75)
    mastiff.save(CANIDS / "dog_mastiff_action.png")
    return ["dog_sled_action", "dog_mastiff_action"]


def specks() -> list[str]:
    """Drop outline pixels that touch no fill pixel: detached strips and crumbs left by the repaint."""
    changed = []
    for path in sorted(CANIDS.glob("dog_*.png")):
        image = load(path.stem)
        orphans = [(x, y) for y in range(image.height) for x in range(image.width)
                   if image.getpixel((x, y)) == INK
                   and not any(is_fill(image, x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1))]
        if not orphans:
            continue
        for point in orphans:
            image.putpixel(point, CLEAR)
        image.crop(image.getchannel("A").getbbox()).save(path)
        print(path.stem, "removed", len(orphans))
        changed.append(path.stem)
    return changed


NOTES = {
    "block": "Card #455: leftover block under the belly removed (CPU pixel edit).",
    "legs": "Card #455: flat forelegs textured from the idle frame's foreleg (CPU pixel edit).",
    "specks": "Card #455: detached outline pixels removed (CPU pixel edit).",
}


def record(step: str, keys: list[str]) -> None:
    provenance_path = ROOT / "docs/husbandry-canids-art.provenance.json"
    manifest_path = ROOT / "docs/act1-art-manifest.json"
    doc_path = ROOT / "docs/husbandry-canids-art.md"
    provenance = json.loads(provenance_path.read_text(encoding="utf-8"))
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    doc = doc_path.read_text(encoding="utf-8")
    for key in keys:
        path = CANIDS / f"{key}.png"
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        with Image.open(path) as image:
            size = list(image.size)
        entry = next(e for e in provenance if e["key"] == key)
        entry["sha256"], entry["size"] = digest, size
        if NOTES[step] not in entry["post"]:
            entry["post"] += " " + NOTES[step]
        asset = next(e for e in manifest["entries"] if e.get("slot") == key)
        asset["sha256"], asset["size"] = digest, size
        asset["provenance"]["post"] = entry["post"]
        doc = re.sub(rf"(\| `{key}` \| )\d+x\d+( \| )`[0-9a-f]+`",
                     rf"\g<1>{size[0]}x{size[1]}\g<2>`{digest[:16]}`", doc)
    provenance_path.write_text(json.dumps(provenance, indent=2) + "\n", encoding="utf-8")
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    doc_path.write_text(doc, encoding="utf-8")


if __name__ == "__main__":
    name = sys.argv[1]
    record(name, {"block": block, "legs": legs, "specks": specks}[name]())
