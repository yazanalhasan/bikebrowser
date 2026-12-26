"""Cleanup/paint pass for the card #727 bovids.

Krita's unattended export is known to hang on this machine. This documented
Pillow fallback keeps the accepted Blender silhouettes while translating the
ComfyUI coat treatment into deliberate pixel clusters for Aseprite finishing.
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

OUTLINE = np.array((42, 26, 20), dtype=np.uint8)
CATTLE_BROWN = np.array([(70, 35, 25), (105, 52, 32), (142, 72, 40), (176, 94, 48), (204, 126, 66)], dtype=np.uint8)
CATTLE_CREAM = np.array([(159, 140, 108), (202, 190, 151), (230, 220, 178), (247, 239, 199)], dtype=np.uint8)
ZEBU = np.array([(67, 35, 25), (101, 48, 27), (135, 59, 28), (168, 73, 30), (197, 93, 37), (224, 124, 51)], dtype=np.uint8)
BUFFALO = np.array([(37, 37, 35), (51, 52, 48), (65, 67, 62), (80, 82, 75), (98, 99, 88)], dtype=np.uint8)
RED = (190, 38, 30, 255)
CROSS = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], dtype=bool)


def texture_index(x, y, level, count, seed):
    # Horizontal two-pixel clusters read as short coat, not procedural static.
    stroke = ((x // 2) * 17 + y * 11 + seed * 23) % 29
    delta = -1 if stroke in (0, 1, 7) else (1 if stroke in (13, 14, 21) else 0)
    return int(np.clip(level + delta, 0, count - 1))


def strip_ground(data):
    """Remove the grass tuft in the pose reference, and the ink that only outlined it."""
    r, g, b = (data[..., i].astype(float) for i in range(3))
    alpha = data[..., 3] > 0
    grass = alpha & (g > r * 1.12) & (g > b)
    if not grass.any():
        return
    ink = alpha & (data[..., :3] == OUTLINE).all(axis=2)
    # The tuft's shaded pixels are olive-brown, not green: take them from its top row down.
    top = np.argmax(grass.any(axis=1))
    shade = alpha & ~ink & (b <= 36) & (g >= r * 0.8)
    shade[:top] = False
    grass |= shade
    around = np.ones((3, 3), dtype=bool)
    body = alpha & ~grass & ~ink
    orphan = ink & ndi.binary_dilation(grass, structure=around) & ~ndi.binary_dilation(body, structure=CROSS)
    data[grass | orphan] = 0


def paint(path, output):
    image = Image.open(path).convert("RGBA")
    data = np.array(image)
    strip_ground(data)
    rgb = data[..., :3]
    alpha = data[..., 3] > 0
    name = path.stem
    if name.startswith("hus_buffalo"):
        # Remove the old ear-to-chin red slash before drawing the real loop.
        # Pixels embedded in the head become coat; dangling pixels become clear.
        old_red = alpha & (rgb[..., 0] > rgb[..., 1] * 1.35) & (rgb[..., 0] > rgb[..., 2] * 1.2)
        neighbours = ndi.convolve((alpha & ~old_red).astype(np.uint8), CROSS.astype(np.uint8), mode="constant")
        embedded = old_red & (neighbours >= 3)
        rgb[embedded] = BUFFALO[2]
        alpha[old_red & ~embedded] = False
        data[old_red & ~embedded] = 0
    inner = ndi.binary_erosion(alpha, structure=CROSS, border_value=0)
    rim = alpha & ~inner
    h, w = alpha.shape
    seed = sum(map(ord, name))
    original = rgb.copy()
    luminance = original.astype(int).sum(axis=2) / 3

    for y in range(h):
        for x in range(w):
            if not inner[y, x]:
                continue
            r, g, b = map(int, original[y, x])
            if name.startswith("hus_cattle"):
                # Keep eyes, horns and the pink muzzle as authored accents.
                if r > g * 1.28 and b > g * 0.82:
                    continue
                cream = min(r, g, b) > 112 and max(r, g, b) - min(r, g, b) < 105
                palette = CATTLE_CREAM if cream else CATTLE_BROWN
                level = round((luminance[y, x] / 255) * (len(palette) - 1))
                rgb[y, x] = palette[texture_index(x, y, level, len(palette), seed)]
            elif name.startswith("hus_zebu"):
                # Preserve neutral horn/eye pixels. Repaint the old pale belly bar
                # into the coat so it no longer reads as a separate object.
                neutral = max(r, g, b) - min(r, g, b) < 28
                if neutral and (y < h * 0.42 or x > w * 0.72):
                    continue
                level = round((luminance[y, x] / 255) * (len(ZEBU) - 1))
                # Shade under the belly and behind the hump with broad paint bands.
                if y > h * 0.63:
                    level -= 1
                if y < h * 0.32 and x < w * 0.58:
                    level += 1
                rgb[y, x] = ZEBU[texture_index(x, y, level, len(ZEBU), seed)]
            else:
                # Preserve red rope, warm horns/hooves and the eye.
                red = r > g * 1.35 and r > b * 1.2
                warm = r > b * 1.28 and g > b * 1.08
                bright_eye = max(r, g, b) > 155 and x > w * 0.62
                if red or warm or bright_eye:
                    continue
                level = round((luminance[y, x] / 255) * (len(BUFFALO) - 1))
                if y > h * 0.65:
                    level -= 1
                rgb[y, x] = BUFFALO[texture_index(x, y, level, len(BUFFALO), seed)]

    rgb[rim] = OUTLINE
    data[..., :3] = rgb
    data[..., 3] = np.where(alpha, 255, 0)
    result = Image.fromarray(data, "RGBA")

    if name.startswith("hus_buffalo"):
        draw_halter(result, name)
    result.crop(result.getbbox()).save(output)


def draw_halter(image, name):
    """Seat a rope loop on the poll, cheek and muzzle, plus a loose lead."""
    draw = ImageDraw.Draw(image)
    if name.endswith("idle"):
        poll = [(51, 19), (54, 22), (56, 27)]
        muzzle = [(56, 27), (61, 27), (66, 28), (66, 30), (63, 31), (58, 30), (56, 27)]
        lead = [(63, 31), (64, 35), (65, 39), (64, 43), (66, 46)]
    else:
        poll = [(49, 19), (52, 22), (54, 27)]
        muzzle = [(54, 27), (59, 27), (64, 28), (64, 30), (61, 31), (56, 30), (54, 27)]
        lead = [(61, 31), (62, 35), (63, 39), (62, 43), (64, 46)]
    # Draw on a mask first so the rope gets its ink edge outside, not over itself.
    mask = Image.new("L", image.size, 0)
    rope = ImageDraw.Draw(mask)
    rope.line(poll, fill=255, width=1)
    rope.line(muzzle, fill=255, width=1)
    rope.line(lead, fill=255, width=2)
    red = np.array(mask) > 0
    data = np.array(image)
    edge = ndi.binary_dilation(red, structure=CROSS) & ~red & (data[..., 3] == 0)
    data[edge] = (*OUTLINE, 255)
    data[red] = RED
    image.paste(Image.fromarray(data, "RGBA"))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", required=True)
    parser.add_argument("--stage", required=True)
    args = parser.parse_args()
    source = Path(args.source)
    stage = Path(args.stage)
    stage.mkdir(parents=True, exist_ok=True)
    for path in sorted(source.glob("hus_*.png")):
        output = stage / path.name
        paint(path, output)
        print(output)


if __name__ == "__main__":
    main()
