# -*- coding: utf-8 -*-
"""Put a generated prop into an existing atlas frame.

    python scripts/art/replace_atlas_frame.py --src <png> \\
        --frame prop_mr_chen_bike [--write]

`prop_mr_chen_bike` was the one bike in the neighborhood atlas still
drawn in the pre-production style — the red and blue bike on a blue
repair stand the owner kept calling "the old look" — and its right
wheel was cut off inside the drawing. The atlas is a single sheet, so
replacing one frame means painting over its rectangle in place.

The chain is the usual one: flood the flat background to alpha from
the edges, trim, nearest-neighbour downscale to the frame's drawn
size, quantise to the colours the atlas already uses, and seat the
subject on the same baseline as the frame it replaces.
"""
import argparse
import io
import json
import os

from PIL import Image

REPO = r'C:\dev\bikebrowser'
ATLAS_PNG = os.path.join(REPO, 'public', 'assets', 'game', 'atlases',
                         'neighborhood.png')
ATLAS_JSON = os.path.join(REPO, 'public', 'assets', 'game', 'atlases',
                          'neighborhood.json')


def frames():
    meta = json.loads(io.open(ATLAS_JSON, encoding='utf-8').read())
    f = meta['frames']
    return {x['filename']: x for x in f} if isinstance(f, list) else f


def clear_enclosed_background(img, seed, tol=46, max_share=0.22):
    """Clear background-coloured pockets the edge flood cannot reach.

    Every connected run of near-background pixels is cleared unless it
    is large enough to be part of the subject — a bike's steel is
    grey too, but it is not 46 units from the backdrop colour across a
    region this size.
    """
    img = img.convert('RGBA')
    w, h = img.size
    px = img.load()
    limit = w * h * max_share
    seen = [[False] * w for _ in range(h)]

    def near(p):
        return (p[3] > 0
                and abs(p[0] - seed[0]) + abs(p[1] - seed[1])
                + abs(p[2] - seed[2]) <= tol)

    for y0 in range(h):
        for x0 in range(w):
            if seen[y0][x0] or not near(px[x0, y0]):
                continue
            stack = [(x0, y0)]
            blob = []
            seen[y0][x0] = True
            while stack:
                x, y = stack.pop()
                blob.append((x, y))
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if nx < 0 or ny < 0 or nx >= w or ny >= h:
                        continue
                    if seen[ny][nx] or not near(px[nx, ny]):
                        continue
                    seen[ny][nx] = True
                    stack.append((nx, ny))
            if len(blob) <= limit:
                for x, y in blob:
                    px[x, y] = (0, 0, 0, 0)
    return img


def erode_background_fringe(img, seed, tol=60, rounds=3):
    """Peel the background colour off the silhouette.

    A flood stops where the background shades into the subject's own
    shadow, which left a pale grey halo around the bike. This takes
    off any pixel that is close to the background colour AND already
    touches transparency, a few times over, which eats the halo and
    nothing else: the bike's own greys are surrounded by bike.
    """
    img = img.convert('RGBA')
    w, h = img.size
    for _ in range(rounds):
        px = img.load()
        doomed = []
        for y in range(h):
            for x in range(w):
                if px[x, y][3] == 0:
                    continue
                r, g, b, _a = px[x, y]
                if (abs(r - seed[0]) + abs(g - seed[1]) + abs(b - seed[2])) > tol:
                    continue
                touches = False
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if nx < 0 or ny < 0 or nx >= w or ny >= h:
                        touches = True
                        break
                    if px[nx, ny][3] == 0:
                        touches = True
                        break
                if touches:
                    doomed.append((x, y))
        if not doomed:
            break
        for x, y in doomed:
            px[x, y] = (0, 0, 0, 0)
    return img


def flood_background(img, tol=42):
    """Alpha out the flat background, from the edges inwards.

    A flood rather than a colour test: the saddle and the tyres carry
    greys too, and a global "remove this colour" ate them.
    """
    img = img.convert('RGBA')
    w, h = img.size
    px = img.load()
    seed = px[0, 0][:3]

    def near(p):
        return (abs(p[0] - seed[0]) + abs(p[1] - seed[1])
                + abs(p[2] - seed[2])) <= tol

    stack = [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]
    seen = set()
    while stack:
        x, y = stack.pop()
        if (x, y) in seen or x < 0 or y < 0 or x >= w or y >= h:
            continue
        seen.add((x, y))
        if not near(px[x, y]):
            continue
        px[x, y] = (0, 0, 0, 0)
        stack += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    return img


def atlas_palette(sheet):
    """The colours the atlas already uses, as a quantisation target."""
    rgb = sheet.convert('RGB')
    return rgb.quantize(colors=128, method=Image.MEDIANCUT)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', required=True)
    ap.add_argument('--frame', required=True)
    ap.add_argument('--write', action='store_true')
    args = ap.parse_args()

    sheet = Image.open(ATLAS_PNG).convert('RGBA')
    spec = frames()[args.frame]['frame']
    fx, fy, fw, fh = spec['x'], spec['y'], spec['w'], spec['h']

    old = sheet.crop((fx, fy, fx + fw, fy + fh))
    old_box = old.getbbox()
    print(f'{args.frame}: frame {fw}x{fh} at {fx},{fy}; '
          f'the art it replaces occupies {old_box}')

    source = Image.open(args.src).convert('RGBA')
    seed = source.getpixel((0, 0))[:3]
    # Edge flood first, then the enclosed pockets: the background
    # shows THROUGH the spokes and between the frame tubes, and a
    # flood from outside cannot reach those — they came out as a pale
    # blue-grey fill inside both wheels.
    art = clear_enclosed_background(flood_background(source), seed)
    art = erode_background_fringe(art, seed)
    box = art.getbbox()
    if not box:
        raise SystemExit('nothing left after the background flood')
    art = art.crop(box)
    print(f'source trimmed to {art.width}x{art.height}')

    # Match the drawn size and baseline of the frame being replaced.
    want_w = (old_box[2] - old_box[0]) if old_box else fw - 20
    want_h = (old_box[3] - old_box[1]) if old_box else fh - 10
    scale = min(want_w / art.width, want_h / art.height)
    small = art.resize((max(1, round(art.width * scale)),
                        max(1, round(art.height * scale))), Image.NEAREST)

    cell = Image.new('RGBA', (fw, fh), (0, 0, 0, 0))
    left = (fw - small.width) // 2
    bottom = old_box[3] if old_box else fh - 2
    cell.alpha_composite(small, (left, max(0, bottom - small.height)))

    # Quantise to the atlas's own colours so it reads as one sheet —
    # but ONLY if the source is a photographic-looking image with
    # many colours. Authored pixel art is already palette-limited,
    # and forcing it through the sheet's 128 colours turned the
    # lavender's violet flowers CYAN, because nothing violet existed
    # in the atlas to map them onto.
    colours = {p[:3] for p in cell.getdata() if p[3] > 20}
    if len(colours) > 48:
        pal = atlas_palette(sheet)
        alpha = cell.getchannel('A')
        flat = cell.convert('RGB').quantize(palette=pal, dither=Image.NONE)
        cell = flat.convert('RGBA')
        cell.putalpha(alpha)
        print(f'quantised {len(colours)} colours to the atlas palette')
    else:
        print(f'kept the source palette ({len(colours)} colours)')

    print(f'placed {small.width}x{small.height} at x={left}, baseline y={bottom}')

    if not args.write:
        print('(report only; pass --write)')
        return

    sheet.paste((0, 0, 0, 0), (fx, fy, fx + fw, fy + fh))
    sheet.alpha_composite(cell, (fx, fy))
    sheet.save(ATLAS_PNG)
    print('wrote', ATLAS_PNG)


if __name__ == '__main__':
    main()
