# -*- coding: utf-8 -*-
"""Desert lavender (Condea emoryi), authored.

    python scripts/art/author_lavender.py            # report
    python scripts/art/author_lavender.py --write

Four SDXL attempts are logged in the staging folder and none of them
drew the plant: a potted houseplant, a ball of teal blobs, a TREE on a
desert plain, and a succulent rosette ball. "Desert plant" has strong
priors and the brief's own precedent (author_ground.py) is to author
what the model will not draw and say so truthfully. `origin` in the
manifest is "authored" for exactly that reason.

Authoring also lets each defect the owner listed be fixed by
construction rather than hoped for:

  * the bottom edge is a rounded base with a soft ground shadow, not a
    flat horizontal cut;
  * every violet cluster is drawn ON the tip of a stem that exists, so
    nothing floats;
  * one pixel is one pixel — no blur, no half-transparent fringe;
  * the stems read as stems: a darker spine with a lighter edge.

The two rules from the owner's test are checked here as well, so a bad
draw cannot reach the repo.
"""
import argparse
import math
import os
import random

from PIL import Image

OUT_ECOLOGY = os.path.join(r'C:\dev\bikebrowser', 'public', 'assets',
                           'ecology', 'plants', 'desert_lavender.png')
SIZE = 128            # the ecology sprite; the atlas cut uses 64

# Sonoran palette: dusty sage, not the grey-green mush of the old art.
LEAF_DARK = (99, 112, 92)
LEAF_MID = (134, 148, 122)
LEAF_LIGHT = (171, 184, 156)
STEM_DARK = (92, 86, 64)
STEM_LIGHT = (134, 126, 96)
FLOWER_DARK = (104, 62, 140)
FLOWER_MID = (142, 96, 180)
FLOWER_LIGHT = (183, 146, 214)
SHADOW = (90, 72, 54)


def plot(px, x, y, colour, alpha=255):
    if 0 <= x < SIZE and 0 <= y < SIZE:
        px[int(x), int(y)] = (*colour, alpha)


def stem(px, rnd, x0, y0, angle, length, width=1):
    """One woody stem, curving as it rises. Returns its tip."""
    x, y = float(x0), float(y0)
    a = angle
    pts = []
    for step in range(length):
        a += (rnd.random() - 0.5) * 0.09          # a slow wander, not a zigzag
        x += math.cos(a)
        y += math.sin(a)
        pts.append((x, y))
        plot(px, x, y, STEM_DARK)
        if width > 1:
            plot(px, x + 1, y, STEM_LIGHT)
        # Leaves from a third of the way up, on alternating sides and
        # close together: the shrub has to read as foliage, not as a
        # handful of twigs.
        if step > length * 0.22 and step % 2 == 0:
            side = 1 if (step // 2) % 2 == 0 else -1
            leaf(px, rnd, x, y, side)
    return pts[-1] if pts else (x0, y0)


def leaf(px, rnd, x, y, side):
    """A small opposite leaf, always touching its stem.

    The first version drew at x + side * 1.5, which on a curving stem
    could land two pixels clear of it — three loose specks, exactly
    the "floating bits" the owner reported in the old sprite. The
    pixel next to the stem is always drawn, so a leaf cannot detach.
    """
    base = LEAF_MID if rnd.random() < 0.6 else LEAF_DARK
    plot(px, x + side, y, base)                      # touching the stem
    plot(px, x + side * 2, y, base)
    if rnd.random() < 0.7:
        plot(px, x + side * 2, y - 1,
             LEAF_LIGHT if rnd.random() < 0.55 else base)


def flower_cluster(px, rnd, x, y, k=1.0):
    """A violet cluster, drawn ON a tip so it cannot float.

    The old sprite's flowers were loose specks around the bush with no
    stem under them, which is what read as leftover fringe.
    """
    reach = max(1, round(3 * k))
    for dy in range(-reach, 1):
        for dx in range(-max(1, round(2 * k)), max(1, round(2 * k)) + 1):
            if abs(dx) + abs(dy + 1) > reach:
                continue
            # Solid clusters, not speckle. A 22% dropout left single
            # violet pixels on the cluster edge with no violet
            # neighbours, which reads as scattered dots at 1:1 and
            # trips the key-residue rule for the same reason: a lone
            # coloured pixel on a silhouette edge looks like fringe.
            if rnd.random() < 0.06:
                continue
            tone = FLOWER_MID
            if dy <= -max(1, round(2 * k)):
                tone = FLOWER_LIGHT
            elif dx <= -1:
                tone = FLOWER_DARK
            plot(px, x + dx, y + dy, tone)


def build(seed=5150, size=SIZE):
    """Draw the shrub at `size`, with every measure scaled to it.

    The atlas frame wants a 60x49 plant. Drawing the 128px version
    and scaling it down to 62% broke every one-pixel stem into a
    dotted line, and the loose specks the owner complained about came
    straight back — so the small one is DRAWN small.
    """
    global SIZE
    SIZE = size
    k = size / 128.0
    rnd = random.Random(seed)
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    px = img.load()

    base_y = size - max(4, round(10 * k))
    base_x = size // 2

    # The ground shadow first, so the plant sits ON something and the
    # silhouette does not end in a straight line.
    sw = max(10, round(40 * k))
    sh = max(2, round(6 * k))
    for dx in range(-sw, sw + 1):
        for dy in range(-sh, sh + 1):
            if (dx / sw) ** 2 + (dy / sh) ** 2 > 1:
                continue
            fade = 1 - ((dx / sw) ** 2 + (dy / sh) ** 2)
            plot(px, base_x + dx, base_y + round(5 * k) + dy, SHADOW,
                 alpha=int(120 * fade))

    # Stems fan from a small woody crown, longest in the middle: a
    # rounded mound, wider than it is tall, like the real shrub.
    tips = []
    stems = max(9, round(25 * k))
    for i in range(stems):
        t = (i / (stems - 1)) * 2 - 1                 # -1 .. 1
        angle = -math.pi / 2 + t * 0.95               # up, fanning out
        length = int(62 * k * (1 - 0.42 * abs(t)) + rnd.random() * 8 * k)
        start_x = base_x + t * 11 * k + (rnd.random() - 0.5) * 2
        tip = stem(px, rnd, start_x, base_y, angle, length,
                   width=2 if abs(t) < 0.4 else 1)
        tips.append(tip)

    # A few short filler stems so the mound has body near the base.
    for _ in range(max(6, round(18 * k))):
        t = (rnd.random() * 2 - 1)
        angle = -math.pi / 2 + t * 1.25
        stem(px, rnd, base_x + t * 24 * k, base_y + 1,
             angle, round(18 * k) + int(rnd.random() * 14 * k))

    # Flowers on most tips, never anywhere else.
    for tip in tips:
        if rnd.random() < 0.72:
            flower_cluster(px, rnd, tip[0], tip[1], k)

    # Last: sweep up anything that ended up detached. A leaf at the
    # very tip of a stem that curved away can still land a pixel
    # clear of it, and a loose speck is precisely the defect being
    # fixed. The checks below then verify the sweep worked rather
    # than trusting it.
    sweep_specks(px)
    return img


def sweep_specks(px, min_size=4):
    """Erase drawn components smaller than min_size pixels."""
    seen = [[False] * SIZE for _ in range(SIZE)]
    blobs = []
    for y in range(SIZE):
        for x in range(SIZE):
            if seen[y][x] or px[x, y][3] <= 40:
                continue
            stack = [(x, y)]
            seen[y][x] = True
            blob = []
            while stack:
                cx, cy = stack.pop()
                blob.append((cx, cy))
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1),
                               (1, 1), (1, -1), (-1, 1), (-1, -1)):
                    nx, ny = cx + dx, cy + dy
                    if not (0 <= nx < SIZE and 0 <= ny < SIZE):
                        continue
                    if seen[ny][nx] or px[nx, ny][3] <= 40:
                        continue
                    seen[ny][nx] = True
                    stack.append((nx, ny))
            blobs.append(blob)
    if not blobs:
        return
    blobs.sort(key=len, reverse=True)
    for blob in blobs[1:]:
        if len(blob) >= min_size:
            continue
        for x, y in blob:
            px[x, y] = (0, 0, 0, 0)


def bottom_row_run(img):
    """The longest flat run of opaque pixels on the lowest drawn row."""
    px = img.load()
    bottom = None
    for y in range(img.height - 1, -1, -1):
        if any(px[x, y][3] > 40 for x in range(img.width)):
            bottom = y
            break
    if bottom is None:
        return 0
    run = best = 0
    for x in range(img.width):
        if px[x, bottom][3] > 40:
            run += 1
            best = max(best, run)
        else:
            run = 0
    return best


def islands(img, min_size=4):
    """Drawn specks that are not connected to the main silhouette."""
    px = img.load()
    seen = [[False] * img.width for _ in range(img.height)]
    blobs = []
    for y in range(img.height):
        for x in range(img.width):
            if seen[y][x] or px[x, y][3] <= 40:
                continue
            stack = [(x, y)]
            seen[y][x] = True
            size = 0
            while stack:
                cx, cy = stack.pop()
                size += 1
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1),
                               (1, 1), (1, -1), (-1, 1), (-1, -1)):
                    nx, ny = cx + dx, cy + dy
                    if not (0 <= nx < img.width and 0 <= ny < img.height):
                        continue
                    if seen[ny][nx] or px[nx, ny][3] <= 40:
                        continue
                    seen[ny][nx] = True
                    stack.append((nx, ny))
            blobs.append(size)
    blobs.sort(reverse=True)
    return [b for b in blobs[1:] if b < min_size]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--write', action='store_true')
    ap.add_argument('--seed', type=int, default=5150)
    ap.add_argument('--size', type=int, default=128)
    ap.add_argument('--out', default=OUT_ECOLOGY)
    args = ap.parse_args()

    img = build(args.seed, args.size)
    box = img.getbbox()
    run = bottom_row_run(img)
    specks = islands(img)

    print(f'drawn area {box}, {box[2] - box[0]}x{box[3] - box[1]}')
    print(f'longest flat run on the bottom row: {run} px '
          f'({run * 100 // args.size}% of the width; the rule is 60%)')
    print(f'isolated specks smaller than 4px: {len(specks)}')

    if run > args.size * 0.6:
        raise SystemExit('the base is cut flat — that is the defect being fixed')
    if specks:
        raise SystemExit(f'{len(specks)} loose specks: {specks[:8]}')

    if args.write:
        os.makedirs(os.path.dirname(args.out), exist_ok=True)
        img.save(args.out)
        print('wrote', args.out)
    else:
        print('(report only; pass --write)')


if __name__ == '__main__':
    main()
