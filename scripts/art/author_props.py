# -*- coding: utf-8 -*-
"""Two props SDXL would not draw: a scoreboard and a pool filter.

Four renders between them, and the pixel-art LoRA produced a handheld
games console twice for "sports scoreboard" and a wooden barrel twice
for "pool filter unit". The bias is strong and the prompts were
specific; a fifth attempt is not a plan.

Both objects are simple geometry — a panel on two legs, a drum with a
gauge and two pipes — so they are drawn here, in the Act 1 palette,
with the same 1px dark outline the rest of the art has.
"""
import os

from PIL import Image, ImageDraw

OUT = (r'C:\Users\admin\Documents\executive-brain\artifacts\creative\comfyui'
       r'\bikebrowser\20261128_dogpark\authored')

OUTLINE = (32, 26, 24, 255)
# Act 1 tones.
STEEL_D = (88, 92, 100, 255)
STEEL = (120, 126, 136, 255)
STEEL_L = (156, 162, 172, 255)
PANEL_D = (26, 30, 36, 255)
PANEL = (38, 44, 52, 255)
WHITE = (216, 212, 200, 255)
RED = (168, 60, 48, 255)
BLUE_D = (38, 72, 112, 255)
BLUE = (56, 100, 148, 255)
BLUE_L = (86, 136, 184, 255)
GRIME = (108, 104, 82, 255)
GLASS = (200, 208, 212, 255)


def outline(img):
    """A 1px dark edge around everything opaque, as the house style."""
    w, h = img.size
    px = img.load()
    edge = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3] > 40:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] > 40:
                    edge.append((x, y))
                    break
    for x, y in edge:
        px[x, y] = OUTLINE
    return img


def scoreboard(w=64, h=72):
    """A dead scoreboard: blank panel, white frame, two legs, a loose wire."""
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Legs
    d.rectangle([14, 40, 18, h - 4], fill=STEEL_D)
    d.rectangle([w - 19, 40, w - 15, h - 4], fill=STEEL_D)
    d.rectangle([10, h - 6, 22, h - 3], fill=STEEL)
    d.rectangle([w - 23, h - 6, w - 11, h - 3], fill=STEEL)
    # Housing
    d.rectangle([4, 6, w - 5, 42], fill=WHITE)
    d.rectangle([6, 8, w - 7, 40], fill=STEEL_L)
    # The display, unlit
    d.rectangle([9, 11, w - 10, 31], fill=PANEL_D)
    d.rectangle([10, 12, w - 11, 30], fill=PANEL)
    # Two dead digit blocks, just darker rectangles
    d.rectangle([14, 16, 24, 26], fill=PANEL_D)
    d.rectangle([w - 25, 16, w - 15, 26], fill=PANEL_D)
    # A red strip along the bottom of the housing
    d.rectangle([9, 34, w - 10, 38], fill=RED)
    # The loose cable
    d.line([(w - 7, 36), (w - 3, 44), (w - 6, 52), (w - 2, 60)], fill=STEEL_D, width=2)
    return outline(img)


def pool_filter(w=56, h=64):
    """A filter drum: clamp ring, pressure gauge, two pipes, grime."""
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Pipes first, so the drum sits over them
    d.rectangle([2, 44, 12, 52], fill=STEEL_D)
    d.rectangle([w - 13, 44, w - 3, 52], fill=STEEL_D)
    d.rectangle([3, 45, 11, 50], fill=STEEL)
    d.rectangle([w - 12, 45, w - 4, 50], fill=STEEL)
    # Drum
    d.rounded_rectangle([10, 16, w - 11, h - 6], radius=4, fill=BLUE_D)
    d.rounded_rectangle([12, 18, w - 13, h - 8], radius=3, fill=BLUE)
    # Lit side
    d.rectangle([14, 20, 19, h - 11], fill=BLUE_L)
    # Clamp ring
    d.rectangle([9, 22, w - 10, 26], fill=STEEL)
    d.rectangle([9, 23, w - 10, 24], fill=STEEL_L)
    # Domed lid
    d.ellipse([13, 8, w - 14, 22], fill=BLUE_D)
    d.ellipse([15, 10, w - 16, 20], fill=BLUE)
    # Gauge on top
    d.ellipse([w // 2 - 6, 4, w // 2 + 6, 16], fill=STEEL)
    d.ellipse([w // 2 - 4, 6, w // 2 + 4, 14], fill=GLASS)
    d.line([(w // 2, 10), (w // 2 + 3, 7)], fill=RED, width=1)
    # Grime under the clamp
    for i, x in enumerate(range(16, w - 16, 5)):
        d.rectangle([x, 27 + (i % 2), x + 2, 31 + (i % 2)], fill=GRIME)
    return outline(img)


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, img in (('scoreboard_dead', scoreboard()),
                      ('pool_filter_unit', pool_filter())):
        p = os.path.join(OUT, f'{name}.png')
        img.save(p)
        print(f'{name:20s} {img.size[0]}x{img.size[1]} -> {p}')


if __name__ == '__main__':
    main()
