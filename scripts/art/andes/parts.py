"""Generate #424 Andes props from integer pixel geometry using Pillow, CPU only.

Run with python andes_parts.py --out DIR or python andes_parts.py DIR.
Tray dot top-left coordinates are (16 + 28 * column, 13 + 28 * row).
The sign has a blank cream face at (7, 6) to (56, 38), inclusive.
All rack states share the same joint positions and baseline.
"""
import argparse
from math import cos, sin, pi
from pathlib import Path

from PIL import Image, ImageDraw


# Light from upper left. Five steps per ramp, highlight to deep shade.
INK = "#2a1a14"
STEEL = "#e4e8ee #bac0ca #9298a2 #6a707c #484c58".split()
BRASS = "#ffecae #f0c161 #cc923d #98642c #68401e".split()
WOOD = "#edbb78 #ce9453 #ad713e #834b2a #57301f".split()
TEAL = "#aae8da #70c4b6 #46a096 #2e7876 #205458".split()
CREAM = "#fffae6 #f4e8c4 #e2d0a4 #bca880 #8e7a5c".split()
RED = "#fa967c #e45c48 #c83c34 #962828 #681c20".split()
GREEN = "#d4f597 #9ed760 #6eac43 #407437 #294f2a".split()
STRAW = "#fff4ae #f6d66e #e5aa3d #b6782e #73451d".split()
WOOL = "#fffdf2 #ffedcf #dfbc94 #b3896d #795445".split()


def canvas(w, h):
    image = Image.new("RGBA", (w, h))
    return image, ImageDraw.Draw(image)


def panel(d, box, ramp, radius=2):
    x, y, u, v = box
    d.rounded_rectangle(box, radius, ramp[3], INK)
    d.rounded_rectangle((x + 1, y + 1, u - 2, v - 2), max(0, radius - 1), ramp[1])
    d.rounded_rectangle((x + 2, y + 2, u - 2, v - 2), max(0, radius - 2), ramp[2])
    d.line((x + radius, y + 1, u - radius, y + 1), ramp[0])


def stud(d, x, y, metal=BRASS):
    d.ellipse((x - 2, y - 2, x + 2, y + 2), metal[3], INK)
    d.line((x - 1, y, x, y - 1), metal[0])
    d.point((x, y), metal[2])


def tray():
    im, d = canvas(160, 72)
    panel(d, (0, 0, 159, 71), WOOD, 6)
    d.line((3, 67, 156, 67), WOOD[4])
    for x in range(9, 151, 26):
        d.line((x, 3, x + 12, 3), WOOD[1])
        d.line((x + 3, 69, x + 17, 69), WOOD[2])
    panel(d, (6, 5, 153, 64), TEAL, 4)
    for i in range(5):
        for j in range(2):
            x, y = 12 + 28 * i, 9 + 28 * j
            # Recessed counting pockets. Dots are separate sprites.
            d.rounded_rectangle((x, y, x + 23, y + 23), 6, TEAL[0])
            d.rounded_rectangle((x, y, x + 22, y + 22), 6, TEAL[4])
            d.rounded_rectangle((x + 2, y + 3, x + 22, y + 22), 5, TEAL[3])
    for x in (4, 155):
        for y in (5, 64):
            stud(d, x, y)
    return im


def dot():
    im, d = canvas(16, 16)
    d.ellipse((0, 0, 15, 15), BRASS[3], INK)
    d.ellipse((1, 1, 13, 13), BRASS[2])
    d.ellipse((2, 1, 12, 11), STRAW[1])
    d.ellipse((3, 2, 9, 7), STRAW[0])
    d.line((4, 5, 6, 3), CREAM[0])
    d.line((10, 12, 12, 10), STRAW[1])
    return im


def sign():
    im, d = canvas(64, 48)
    panel(d, (0, 0, 63, 47), WOOD, 5)
    d.line((2, 43, 61, 43), WOOD[4])
    d.line((11, 45, 37, 45), WOOD[2])
    d.rounded_rectangle((4, 3, 59, 41), 3, CREAM[2], WOOD[4])
    d.rounded_rectangle((5, 4, 57, 39), 2, CREAM[1])
    d.line((7, 4, 55, 4), CREAM[0])
    for x in (4, 59):
        for y in (4, 40):
            stud(d, x, y)
    return im


def cord(d, path, ramp=STRAW, r=2):
    """Round braided cord, shaded across the strand, with repeating diagonal ribs."""
    for radius, offset, color in [(r, 0, INK), (r - 1, 0, ramp[3]), (r - 2, -1, ramp[1])]:
        for x, y in path:
            if radius:
                d.ellipse((x - radius, y + offset - radius, x + radius, y + offset + radius), color)
            else:
                d.point((x, y + offset), color)
    for i, (x, y) in enumerate(path):
        if i % 5 == 1:
            d.line((x - 1, y + 1, x + 1, y - 1), ramp[4])
        elif i % 5 == 3:
            d.point((x, y - 1), ramp[0])


def segment(x, y, u, v):
    n = max(abs(x - u), abs(y - v))
    return [(round(x + (u - x) * i / n), round(y + (v - y) * i / n)) for i in range(n + 1)]


def crate(d, x):
    # Top, slatted front, shaded side. The crate slides right when the bolt breaks.
    d.polygon([(x, 8), (x + 10, 0), (x + 56, 0), (x + 56, 29),
               (x + 46, 37), (x, 37)], WOOD[3], INK)
    d.polygon([(x + 1, 8), (x + 10, 1), (x + 55, 1), (x + 45, 8)], WOOD[0])
    for i in (3, 6):
        d.line((x + 10 - i, i, x + 55 - i, i), WOOD[2])
    for i in (0, 9, 18):
        d.line((x + 46, 10 + i, x + 55, 3 + i), WOOD[4])
        d.line((x + 46, 11 + i, x + 55, 4 + i), WOOD[2])
    d.rectangle((x, 8, x + 46, 37), WOOD[4], INK)
    for i in (9, 18, 27):
        d.rectangle((x + 2, i, x + 44, i + 7), WOOD[2])
        d.line((x + 3, i, x + 43, i), WOOD[0])
        for k, length in [(6, 10), (24, 15)]:
            d.line((x + k, i + 3, x + k + length, i + 3), WOOD[1])
            d.line((x + k + 3, i + 5, x + k + 8, i + 5), WOOD[3])
    d.polygon([(x + 3, 30), (x + 37, 9), (x + 44, 9), (x + 44, 14),
               (x + 11, 36), (x + 3, 36)], WOOD[1], WOOD[4])
    d.line((x + 5, 30, x + 37, 10), WOOD[0])
    for k in (0, 40):
        panel(d, (x + k, 8, x + k + 6, 37), TEAL)
        for y in (12, 33):
            stud(d, x + k + 3, y, STEEL)


def rack(state):
    im, d = canvas(96, 64)
    for x, u in ((8, 26), (72, 57), (40, 26), (31, 57)):
        d.line((x, 42, u, 59), INK, 6)
        d.line((x, 42, u, 59), STEEL[3], 4)
        d.line((x - 1, 42, u - 1, 59), STEEL[1], 1)
    for x in (26, 57):
        d.ellipse((x - 4, 55, x + 4, 63), STEEL[2], INK)
        stud(d, x, 59)
    d.polygon([(0, 38), (12, 27), (95, 27), (95, 34), (83, 45), (0, 45)], STEEL[3], INK)
    d.polygon([(2, 38), (13, 28), (93, 28), (82, 38)], STEEL[1])
    for x in range(6, 81, 9):
        d.line((x, 37, x + 8, 29), STEEL[4], 2)
    panel(d, (0, 37, 84, 45), STEEL, 2)
    stud(d, 6, 41)
    crate(d, {"cracked": 31, "fraying": 19}.get(state, 18))
    if state == "cracked":
        d.polygon([(15, 37), (20, 37), (17, 40), (21, 41), (16, 45),
                   (13, 45), (16, 42), (13, 41)], INK)
        d.line((18, 37, 15, 40, 18, 41, 15, 44), RED[1])
        for a, b in [((7, 27), (11, 33)), ((15, 23), (16, 31)), ((25, 26), (21, 32))]:
            d.line((*a, *b), INK, 4)
            d.line((*a, *b), RED[1], 2)
    else:
        for x in (28, 54):
            cord(d, segment(x + 9, 2, x, 9) + segment(x, 10, x, 43))
        if state == "fraying":
            for y, direction in [(15, 1), (31, -1)]:
                for k in (-8, -3, 3, 7):
                    d.line((28, y, 28 + k, y + 6 * direction), INK, 3)
                    d.line((28, y, 28 + k, y + 6 * direction), STRAW[1])
            d.line((28, 18, 28, 27), RED[1], 3)
            for k in (21, 24):
                d.line((25, k, 31, k), RED[4], 2)
                d.line((26, k, 30, k), RED[0])
        if state == "repaired":
            cord(d, segment(28, 13, 54, 35))
            cord(d, segment(28, 35, 54, 13))
            panel(d, (37, 20, 45, 28), TEAL)
            stud(d, 41, 24)
    indicator = {"cracked": RED, "fraying": RED, "lashed": BRASS, "repaired": GREEN}[state]
    panel(d, (67, 37, 81, 45), indicator, 2)
    d.line((70, 40, 76, 40), indicator[0])
    return im


def coil():
    im, d = canvas(48, 48)
    for y, rx, ry in ((28, 20, 13), (22, 20, 13), (16, 19, 12), (16, 13, 7)):
        count = round(pi * (rx + ry))
        path = [(23 + round(rx * cos(i * 2 * pi / count)),
                 y + round(ry * sin(i * 2 * pi / count))) for i in range(count)]
        cord(d, path, STRAW, 3)
    for x in (14, 18):
        cord(d, segment(x + 1, 23, x - 3, 39), TEAL, 3)
    cord(d, segment(30, 23, 36, 44), STRAW, 3)
    return im


def fibres():
    im, d = canvas(48, 48)
    tips = [(1, 15), (7, 8), (12, 15), (13, 4), (21, 1), (23, 9), (31, 1), (35, 8),
            (43, 4), (43, 13), (46, 19)]
    for i, (x, y) in enumerate(tips):
        foot = 14 + i
        d.polygon([(x, y), (x + 1, y + 6), (foot + 2, 45), (foot - 1, 45),
                   (x - 1, y + 8)], STRAW[2], INK)
        d.line((x, y + 3, foot, 44), STRAW[1] if i % 2 else GREEN[1])
    panel(d, (12, 29, 29, 35), TEAL)
    return im


def bundle():
    im, d = canvas(48, 48)
    for i in range(5):
        x, y = 3 + i * 4, 28 + i * 4
        cord(d, segment(x, y, x + 25, y - 25), STRAW, 3)
    for i in (0, 11):
        cord(d, segment(10 + i, 21 - i, 26 + i, 37 - i), TEAL, 3)
    return im


def yarn():
    im, d = canvas(48, 48)
    d.ellipse((2, 2, 42, 42), TEAL[3], INK)
    d.ellipse((4, 3, 39, 37), TEAL[2])
    for a, b in ((7, 13), (4, 22), (5, 28), (9, 33), (14, 38)):
        d.arc((a - 3, b - 12, a + 31, b + 9), 10, 165, TEAL[4], 2)
    for k in range(4):
        x = 6 + k * 5
        d.line((x, 27 + k * 3, x + 17, 6 + k * 2), TEAL[4], 5)
        d.line((x, 26 + k * 3, x + 17, 5 + k * 2), TEAL[1], 3)
    tail = [(26, 39), (31, 43), (38, 44), (45, 40)]
    d.line(tail, INK, 5)
    d.line(tail, TEAL[1], 3)
    return im


def wool():
    im, d = canvas(48, 48)
    tail = [(23, 35), (29, 40), (35, 44), (41, 44), (45, 41)]
    d.line(tail, INK, 5)
    d.line(tail, WOOL[1], 3)
    for x, y, r in [(15, 30, 12), (28, 33, 11), (36, 25, 10),
                    (13, 19, 11), (24, 14, 12), (25, 24, 10)]:
        d.ellipse((x - r, y - r, x + r, y + r), WOOL[3], INK)
        d.ellipse((x - r + 1, y - r + 1, x + r - 1, y + r - 3), WOOL[1])
        d.arc((x - r + 2, y - r + 2, x + r - 3, y + r - 3), 170, 295, WOOL[0], 3)
        d.arc((x - 5, y - 5, x + 5, y + 5), 275, 165, WOOL[2], 2)
    return im


def copper():
    im, d = canvas(48, 48)
    ramp = "#ffe7b2 #f7aa70 #d6784d #a44a31 #662d25".split()
    for y in (27, 23, 19, 15):
        d.ellipse((3, y-11, 40, y+11), ramp[3], INK)
        d.ellipse((4, y-10, 39, y+9), ramp[2])
        d.arc((5, y-9, 38, y+8), 115, 315, ramp[1], 2)
        d.arc((6, y-9, 37, y+8), 120, 144, ramp[0], 2)
    d.ellipse((11, 9, 32, 20), ramp[4], INK)
    d.arc((12, 11, 31, 20), 15, 170, ramp[1])
    for width, colour in ((5, INK), (3, ramp[2]), (1, ramp[0])):
        d.line([(21, 36), (27, 42), (40, 42), (45, 37)], colour, width)
    return im


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, nargs="?")
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    dest = args.out or args.directory
    if not dest or (args.out and args.directory):
        parser.error("Supply one output directory, either positional or with --out.")
    dest.mkdir(parents=True, exist_ok=True)
    parts = {"count_tray": tray(), "count_dot": dot(), "count_sign": sign(),
             "grass_rope": coil(), "grass_fibre": fibres(), "wool": wool(),
             "yarn": yarn(), "bundle": bundle(), "copper": copper()}
    for state in ("cracked", "fraying", "lashed", "repaired"):
        parts["rack_" + state] = rack(state)
    for name, im in parts.items():
        im.save(dest / ("andes_" + name + ".png"))


if __name__ == "__main__":
    main()
