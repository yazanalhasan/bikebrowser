# -*- coding: utf-8 -*-
"""Turn the generated backdrop layers into shippable parallax art.

    python scripts/art/backdrop_finish.py --stage <dir>
    python scripts/art/backdrop_finish.py --stage <dir> --write

Brief section 3.6: "then a nearest-neighbour downscale to the exact
target width and a palette quantise (mandatory; never ship raw
upscaler output)", and 3.1/3.6: L1 and L2 must have alpha 0 above the
ridge so they composite over the sky.

Three steps, in this order:

  1. FIT    nearest-neighbour to the exact target size. Nearest, not
            bilinear: a smooth resample turns pixel art into mush and
            reintroduces the half-transparent fringe MUST 20 cleared.
  2. CUT    the sky out of the layers that sit in front of the sky.
            Each row of these images is near-uniform, so a pixel is
            sky if it is close to its own row's median AND every pixel
            above it in that column was sky too. That follows a ridge
            exactly without a flood fill's leaks through a gap.
  3. LOCK   one shared palette for all four layers, <= 48 colours, no
            pure black and no pure white, so L0-L3 read as one artist.
"""
import argparse
import io
import json
import os

from PIL import Image

TARGETS = {
    # name: (width, height, cuts_sky[, cuts_base])
    # Sized for a 900x600 world seen through a 1280x720 camera at
    # zoom 1.42 (the whole world is visible at desktop) and a 390x844
    # phone at zoom 1 (390 visible, 510 of pan). The first pass used
    # the brief's example numbers, which assume an 1800-wide world:
    # the near flat was 420px of art in a 600px world and covered the
    # sky, the peaks and the foothills.
    'sky': (1408, 720, False),
    # 320, not 440: the generated haze at the base of the range
    # carried faint vertical streaks (an SDXL artifact), and that band
    # is behind the foothills layer anyway. Cropping it is cheaper and
    # cleaner than painting it out.
    'peaks': (946, 208, True, True),
    'foothills': (1056, 273, True),
    # Stitched, not fitted: see backdrop_flat_stitch.py.
    'flat': (1088, 106, True),
}

MAX_COLOURS = 48
# No pure black and no pure white (brief 3.5).
FLOOR = 18
CEIL = 242


def fit(img, w, h):
    """Nearest to the target width, then crop the band that matters."""
    scale = w / img.width
    tall = max(h, int(round(img.height * scale)))
    out = img.resize((w, tall), Image.NEAREST)
    if tall == h:
        return out
    # Keep the BOTTOM of a landscape layer: the horizon and the ground
    # are what the scene needs, and the empty sky above is what the
    # sky layer is for.
    return out.crop((0, tall - h, w, tall))


def window(img, h, air=12):
    """The h-tall band at the bottom that holds the drawn content.

    Crop only — never resize. The first version scaled the art down
    when it did not fit and padded the width back with transparency,
    which put a hard vertical edge down the middle of the near flat
    where the padding began. Cropping loses sky air at the top, which
    is what the sky layer is for anyway.
    """
    w, full = img.size
    if full <= h:
        return img
    px = img.load()
    top = full
    for y in range(full):
        if any(px[x, y][3] > 8 for x in range(0, w, 3)):
            top = y
            break
    # Prefer a window that keeps `air` rows of transparency above the
    # highest drawn pixel; fall back to the bottom band.
    want_top = max(0, min(full - h, top - air))
    return img.crop((0, want_top, w, want_top + h))


def luma(p):
    return 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]


def cut_sky(img, drop=22, run=3, probe=10):
    """Alpha 0 above the skyline, per column.

    The first rule tried here compared each pixel with its own row's
    median, and the cloud bands broke it: a row that is half cloud has
    a median that matches neither, so the walk stopped at the first
    band and left a slab of opaque sky over the layer behind.

    Sky is bright and land is darker, so this walks down each column
    while the pixel stays within `drop` of that column's own sky
    brightness, and stops at the first run of `run` rows that are
    darker. Clouds are BRIGHTER than the sky around them, so they do
    not trip it; haze blends into the sky, which is what haze does.
    """
    img = img.convert('RGBA')
    w, h = img.size
    px = img.load()
    out = img.copy()
    opx = out.load()

    cuts = []
    for x in range(w):
        top = [luma(px[x, y]) for y in range(min(probe, h))]
        sky = sorted(top)[len(top) // 2]
        dark = 0
        cut_to = h                          # nothing but sky in this column
        for y in range(h):
            if luma(px[x, y]) < sky - drop:
                dark += 1
                if dark >= run:
                    cut_to = y - run + 1
                    break
            else:
                dark = 0
        cuts.append(cut_to)

    # A skyline does not jump. A column that found no edge at all — a
    # gap of bright haze, a sunlit col — left a one-pixel opaque
    # streak standing in the sky, which is exactly what showed up in
    # the first composite. Each column is pulled towards its
    # neighbours, which removes the streaks and leaves the silhouette.
    span = 9
    smooth = []
    for x in range(w):
        lo = max(0, x - span)
        hi = min(w, x + span + 1)
        near = sorted(cuts[lo:hi])
        smooth.append(min(cuts[x], near[len(near) // 2] + 2))

    for x in range(w):
        for y in range(smooth[x]):
            r, g, b, _a = px[x, y]
            opx[x, y] = (r, g, b, 0)
    return out


def despeckle(img, reach=5):
    """Erase thin vertical slivers left standing in the sky.

    The generated haze carried faint one- and two-pixel columns that
    survive any threshold tuned to keep the ridge. A pixel with
    nothing but transparency `reach` pixels to its left AND right on
    the same row is not part of a mountain.
    """
    img = img.convert('RGBA')
    w, h = img.size
    px = img.load()
    out = img.copy()
    opx = out.load()
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0:
                continue
            left = x - reach
            right = x + reach
            if left < 0 or right >= w:
                continue
            if px[left, y][3] == 0 and px[right, y][3] == 0:
                r, g, b, _a = px[x, y]
                opx[x, y] = (r, g, b, 0)
    return out


def slab_top(img, flat_var=140, probe=0.85):
    """The row where the generated haze slab starts.

    "soft haze at the base" comes back as a near-uniform rectangle.
    Its rows have almost no horizontal variance while a mountain row
    has plenty, so scanning up from the bottom for the first row that
    varies finds the join.
    """
    img = img.convert('RGBA')
    w, h = img.size
    px = img.load()
    step = max(1, w // 240)
    for y in range(h - 1, -1, -1):
        vals = [luma(px[x, y]) for x in range(0, w, step)]
        mean = sum(vals) / len(vals)
        var = sum((v - mean) ** 2 for v in vals) / len(vals)
        if var > flat_var:
            return y + 1
    return h


def cut_below(img, row):
    """Alpha 0 below a straight line.

    A straight bottom edge is the normal way to end a parallax layer:
    the layer in front covers the join. The first attempt cut it by
    colour from the bottom up and left drips hanging off the
    mountains, which looked worse than the slab it removed.
    """
    img = img.convert('RGBA')
    w, h = img.size
    px = img.load()
    out = img.copy()
    opx = out.load()
    for y in range(max(0, row), h):
        for x in range(w):
            r, g, b, _a = px[x, y]
            opx[x, y] = (r, g, b, 0)
    return out


# The magenta cast (review of 838f1fe and 51c6d36, brief 3). SDXL's
# idea of a desert sunset is pink and violet from edge to edge: the
# sky, the shadow side of the range and the foothills all sat between
# 270 and 345 degrees, and the scene read as magenta rather than as
# the Sonoran evening the owner asked for - "pink-orange sky", "red,
# orange and gold cloud", "red-brown foothills".
#
# So that arc of the wheel is folded toward red and orange, and calmed
# a little. Violet becomes dusty rose, magenta becomes coral, and
# everything already warm is left exactly as it was. It is a hue map,
# the same kind of move as Krita's HSV adjustment - no pixel moves and
# nothing is repainted.
COOL_FROM, COOL_TO = 235.0, 350.0      # the arc that reads as magenta
WARM_FROM, WARM_TO = 338.0, 378.0      # where it goes: rose to red-orange
PLANT_FROM, PLANT_TO, PLANT_VALUE, PLANT_SHIFT = 40.0, 95.0, 0.56, 22.0
WARM_SAT = {'sky': 0.86, 'peaks': 0.70, 'foothills': 0.82, 'flat': 1.0}


def warm(img, name):
    """Fold the violet-to-magenta arc toward red and orange."""
    import colorsys
    out = img.copy()
    px = out.load()
    sat_k = WARM_SAT.get(name, 0.85)
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            deg = h * 360
            if name == 'flat' and PLANT_FROM <= deg <= PLANT_TO and v < PLANT_VALUE:
                # The plants. Lit by a low sun they came out the colour
                # of the sand they stand on, only darker: olive at 43 to
                # 51 degrees against sand at 37, and once the palette
                # was cut down there was not one green pixel left on
                # the layer (the test measured 0%). A saguaro is green.
                # The dark, yellow-olive pixels move 22 degrees toward
                # green; the sand, which is lighter, does not move.
                r2, g2, b2 = colorsys.hsv_to_rgb(((deg + PLANT_SHIFT) % 360) / 360, s, v)
                px[x, y] = (int(round(r2 * 255)), int(round(g2 * 255)),
                            int(round(b2 * 255)), a)
                continue
            if COOL_FROM <= deg <= COOL_TO:
                t = (deg - COOL_FROM) / (COOL_TO - COOL_FROM)
                deg = (WARM_FROM + t * (WARM_TO - WARM_FROM)) % 360
                s *= sat_k
                r2, g2, b2 = colorsys.hsv_to_rgb(deg / 360, s, v)
                px[x, y] = (int(round(r2 * 255)), int(round(g2 * 255)),
                            int(round(b2 * 255)), a)
    return out


# How many of the 48 each layer gets a say in. One median cut over all
# four layers together gives the sky nearly everything - it is two
# thirds of the pixels - and the near flat, the only layer with green
# plants and tan sand in it, came out grey. Each layer now picks its
# own colours from its own opaque pixels and the palette is the union.
SHARE = {'sky': 14, 'peaks': 10, 'foothills': 8, 'flat': 16}


def shared_palette(layers, max_colours=MAX_COLOURS):
    """One palette for every layer: the union of each layer's own."""
    assert sum(SHARE.values()) <= max_colours
    pal = []
    for name, im in layers.items():
        opaque = [p[:3] for p in im.convert('RGBA').getdata() if p[3] > 0]
        strip = Image.new('RGB', (len(opaque), 1))
        strip.putdata(opaque)
        quant = strip.quantize(colors=SHARE[name], method=Image.MEDIANCUT,
                               dither=Image.NONE)
        pal += quant.getpalette()[:SHARE[name] * 3]
    # Pull pure black and pure white in off the rails.
    fixed = []
    for i in range(0, len(pal), 3):
        r, g, b = pal[i:i + 3]
        fixed += [min(max(r, FLOOR), CEIL), min(max(g, FLOOR), CEIL),
                  min(max(b, FLOOR), CEIL)]
    return fixed


def apply_palette(img, pal):
    """Quantise, keeping alpha exactly as it is."""
    rgba = img.convert('RGBA')
    alpha = rgba.getchannel('A')
    ref = Image.new('P', (1, 1))
    # Pad the unused slots with a colour that is IN the palette. Padded
    # with zeros, the spare entries were pure black, and the darkest
    # pixels in a layer snapped to them - pure black the brief forbids
    # and the floor above had just removed.
    filler = pal[:3] * ((768 - len(pal)) // 3)
    ref.putpalette(pal + filler)
    flat = rgba.convert('RGB').quantize(palette=ref, dither=Image.NONE)
    out = flat.convert('RGBA')
    out.putalpha(alpha)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--write', action='store_true')
    args = ap.parse_args()

    fitted = {}
    for name, spec in TARGETS.items():
        w, h, cuts = spec[0], spec[1], spec[2]
        base = len(spec) > 3 and spec[3]
        # The near flat arrives already cut and stitched from three
        # panels (backdrop_flat_stitch.py); it only needs the grade
        # and the shared palette.
        stitched = os.path.join(args.stage, f'{name}_stitched.png')
        if os.path.exists(stitched):
            fitted[name] = warm(Image.open(stitched).convert('RGBA'), name)
            print(f'{name}: stitched {fitted[name].width}x{fitted[name].height}')
            continue
        src = os.path.join(args.stage, f'{name}_raw.png')
        if not os.path.exists(src):
            raise SystemExit(f'missing {src}')
        img = Image.open(src).convert('RGBA')
        if cuts:
            # Cut the sky at FULL height, then choose the window, so a
            # summit keeps its air. Cropping first clipped the peaks
            # flat against the top edge (4% transparent, which is the
            # number that gave it away).
            scale = w / img.width
            tall = img.resize((w, int(round(img.height * scale))), Image.NEAREST)
            cutaway = cut_sky(tall)
            if base:
                cutaway = cut_below(cutaway, slab_top(cutaway))
            cutaway = despeckle(cutaway)
            out = window(cutaway, h)
        else:
            out = fit(img, w, h)
        fitted[name] = warm(out, name)
        clear = sum(1 for p in out.getdata() if p[3] == 0)
        print(f'{name}: {img.width}x{img.height} -> {out.width}x{out.height}'
              f'  transparent {clear * 100 // (out.width * out.height)}%')

    pal = shared_palette(fitted)
    used = len({tuple(pal[i:i + 3]) for i in range(0, len(pal), 3)})
    print(f'shared palette: {used} colours')

    for name, img in fitted.items():
        done = apply_palette(img, pal)
        if args.write:
            out = os.path.join(args.stage, f'{name}.png')
            done.save(out)
            print('wrote', out)

    if args.write:
        with io.open(os.path.join(args.stage, 'palette.json'), 'w',
                     encoding='utf-8') as fh:
            json.dump({'colours': [pal[i:i + 3] for i in range(0, len(pal), 3)],
                       'max': MAX_COLOURS, 'floor': FLOOR, 'ceil': CEIL}, fh,
                      indent=1)
    else:
        print('(report only; pass --write)')


if __name__ == '__main__':
    main()
