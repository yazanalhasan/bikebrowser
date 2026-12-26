"""Paint pass for the card #727 bovids.

Takes the lit Blender pose frames (scripts/art/poses_bovids/frames) and keeps their
volume shading: it deepens contrast per coat, adds top-left light and belly shade,
lines the overlaps between body parts, and ties the buffalo halter on. The silhouette
is never cut into, except to remove the grass tuft under the grazing cow.
Krita's unattended export hangs on this machine, hence Pillow. No generated pixels.
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

OUTLINE = np.array((42, 26, 20), dtype=np.uint8)
RED = (190, 38, 30, 255)
CROSS = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], dtype=bool)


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


def coat_masks(rgb, alpha):
    """Split a pose into coat families so each one gets its own tonal range."""
    r, g, b = (rgb[..., i].astype(float) for i in range(3))
    top, low = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
    pale = alpha & (low > 135) & (top - low < 110)
    grey = alpha & ~pale & (r < g * 1.3)
    warm = alpha & ~pale & ~grey
    return pale, grey, warm


def shade(rgb, alpha, name):
    """Deepen the pose lighting into pixel-art volume. Returns painted RGB."""
    source = rgb.astype(float)
    value = source @ (0.3, 0.55, 0.15)
    ink = alpha & (rgb == OUTLINE).all(axis=2)
    body = alpha & ~ink
    light = value.copy()
    pale, grey, warm = coat_masks(rgb, body)
    for mask, contrast, lift in ((pale, 1.35, 0), (grey, 1.9, 16 if "buffalo" in name else 0), (warm, 1.5, 4)):
        if mask.any():
            mid = np.median(value[mask])
            light[mask] = mid + lift + (value[mask] - mid) * contrast

    # Belly and inner legs sit in shade; the back catches the sun.
    for x in range(alpha.shape[1]):
        ys = np.flatnonzero(alpha[:, x])
        if ys.size:
            span = max(1, ys[-1] - ys[0])
            light[ys, x] *= 1.14 - 0.3 * (ys - ys[0]) / span

    # One-to-two pixel rim: lit from the upper left, shaded to the lower right.
    def outside(dy, dx):
        return body & ~ndi.shift(body.astype(np.uint8), (dy, dx), order=0).astype(bool)

    light[outside(1, 1)] *= 1.22
    light[outside(2, 2) & ~outside(1, 1)] *= 1.08
    light[outside(-2, -2)] *= 0.78

    # Line the overlaps between parts: the darker side of a hard tonal step.
    brighter = ndi.grey_dilation(np.where(body, value, 0), footprint=CROSS)
    light[body & (brighter - value > 14) & ~pale] *= 0.74

    # Short slanted hair strokes on the coat.
    yy, xx = np.indices(alpha.shape)
    stroke = (xx * 3 + yy * 5 + (yy // 3) * 7) % 23
    coat = body & ~pale
    light[coat & (stroke < 2)] *= 0.88
    light[coat & (stroke == 11)] *= 1.12

    light = np.clip(np.round(light / 13) * 13, 24, 250)
    painted = source * (light / np.maximum(value, 1))[..., None]
    # Hue shift: shadows go warm brown, highlights go straw, as in the Act 1 sprites.
    tone = np.clip((light - 110) / 110, -1, 1)[..., None]
    painted += np.where(tone < 0, -tone * np.array((8, 0, -7)), tone * np.array((10, 6, -8)))
    painted = np.clip(painted, 0, 255).astype(np.uint8)
    # Eyes keep their authored values so the face stays readable.
    eye = body & (ndi.uniform_filter((value < 50).astype(float), 5) > 0.04) & (ndi.maximum_filter(value, 5) > 215)
    painted[eye & ~pale] = rgb[eye & ~pale]
    painted[~body] = rgb[~body]
    return painted


def paint(path, output):
    image = Image.open(path).convert("RGBA")
    data = np.array(image)
    strip_ground(data)
    name = path.stem
    alpha = data[..., 3] > 0
    data[..., :3] = shade(data[..., :3], alpha, name)
    data[..., 3] = np.where(alpha, 255, 0)
    result = Image.fromarray(data, "RGBA")
    if name.startswith("hus_buffalo"):
        draw_halter(result, name)
    result.crop(result.getbbox()).save(output)


def draw_halter(image, name):
    """Tie the rope behind the horns, down the cheek and round the muzzle, with a loose lead."""
    draw = ImageDraw.Draw(image)
    # The walking frame is two pixels narrower behind the head; the head itself is the same.
    dx = 0 if name.endswith("idle") else -2
    cheek = [(52, 11), (52, 18), (55, 23), (62, 25)]
    noseband = [(63, 23), (62, 25), (61, 28), (62, 31)]
    lead = [(62, 31), (62, 35), (64, 39), (63, 43), (65, 46)]
    cheek, noseband, lead = ([(x + dx, y) for x, y in part] for part in (cheek, noseband, lead))
    # Draw on a mask first so the rope gets its ink edge outside, not over itself.
    mask = Image.new("L", image.size, 0)
    rope = ImageDraw.Draw(mask)
    rope.line(cheek, fill=255, width=2)
    rope.line(noseband, fill=255, width=2)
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
