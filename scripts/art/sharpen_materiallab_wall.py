"""Card #951: rebuild the Materials/Thermal Lab wall painting sharp.

The delivered painting is 1920x1080 but holds only about 960x540 of detail.
It is upscaled with RealESRGAN (anime 6B) and the lettering, which the model
garbles, is painted out and set again from a font.

usage (ComfyUI venv python, CPU only):
  python sharpen_materiallab_wall.py <original.png> <out.png>
"""
import sys

import numpy as np
import torch
from PIL import Image, ImageDraw, ImageFont
from spandrel import ModelLoader

MODEL = 'C:/AI/ComfyUI/models/upscale_models/RealESRGAN_x4plus_anime_6B.pth'
FONTS = 'C:/Windows/Fonts/'
INK = (28, 24, 20)
CHALK = (150, 162, 148)
SS = 3  # letter supersampling
SUB_DROP = 34  # how far a subscript's baseline hangs, at the 200 pt setting size


def upscale(src):
    small = src.resize((960, 540), Image.LANCZOS)
    x = torch.from_numpy(np.array(small, np.float32) / 255).permute(2, 0, 1)[None]
    model = ModelLoader().load_from_file(MODEL).eval()
    with torch.no_grad():
        y = model(x)
    out = (y[0].clamp(0, 1).permute(1, 2, 0).numpy() * 255).round().astype(np.uint8)
    return Image.fromarray(out).resize(src.size, Image.LANCZOS)


def paint_out(img, box):
    """Fill a box by blending the clean rows just above and below it."""
    x0, y0, x1, y1 = box
    a = np.array(img, np.float32)
    top = np.median(a[y0 - 4:y0, x0:x1], axis=0)
    bottom = np.median(a[y1:y1 + 4, x0:x1], axis=0)
    t = np.linspace(0, 1, y1 - y0)[:, None, None]
    a[y0:y1, x0:x1] = top[None] * (1 - t) + bottom[None] * t
    return Image.fromarray(a.round().astype(np.uint8))


def letter(img, box, text, font, colour):
    """Set text so its full-size glyphs fill a box.

    '_' before a character makes it a subscript, which hangs below the box.
    """
    f = ImageFont.truetype(FONTS + font, 200)
    sub = ImageFont.truetype(FONTS + font, 130)
    glyphs, x, i = [], 0, 0
    while i < len(text):
        low = text[i] == '_'
        i += low
        face = sub if low else f
        glyphs.append((x, low, text[i], face))
        x += face.getlength(text[i])
        i += 1
    layer = Image.new('L', (int(x) + 80, 420))
    draw = ImageDraw.Draw(layer)
    full = Image.new('L', layer.size)
    measure = ImageDraw.Draw(full)
    base = 260
    for gx, low, ch, face in glyphs:
        at = (40 + gx, base + (SUB_DROP if low else 0))
        draw.text(at, ch, fill=255, font=face, anchor='ls')
        if not low:
            measure.text(at, ch, fill=255, font=face, anchor='ls')
    left, _, right, lowest = layer.getbbox()
    _, top, _, bottom = full.getbbox()
    x0, y0, x1, y1 = box
    w = x1 - x0
    h = round((lowest - top) * (y1 - y0) / (bottom - top))
    layer = layer.crop((left, top, right, lowest))
    layer = layer.resize((w * SS, h * SS), Image.LANCZOS).resize((w, h), Image.LANCZOS)
    img.paste(Image.new('RGB', (w, h), colour), (x0, y0), layer)


def main(src_path, out_path):
    img = upscale(Image.open(src_path).convert('RGB'))
    for box in ((44, 137, 268, 212), (1584, 141, 1868, 214),
                (474, 156, 668, 224), (622, 230, 1152, 297), (652, 331, 1244, 397)):
        img = paint_out(img, box)
    letter(img, (56, 142, 251, 170), 'PLANT', 'ariblk.ttf', INK)
    letter(img, (68, 178, 245, 205), 'PARTS', 'ariblk.ttf', INK)
    letter(img, (1595, 147, 1856, 175), 'SONORAN', 'ariblk.ttf', INK)
    letter(img, (1627, 182, 1822, 209), 'DESERT', 'ariblk.ttf', INK)
    letter(img, (486, 163, 651, 218), 'H_2O', 'comic.ttf', CHALK)
    letter(img, (634, 238, 1139, 290), '6CO_2 + 6H_2O', 'comic.ttf', CHALK)
    letter(img, (665, 339, 1230, 392), 'C_6H_1_2O_6 + 6O_2', 'comic.ttf', CHALK)
    img.convert('RGBA').save(out_path, optimize=True)


if __name__ == '__main__':
    main(*sys.argv[1:3])
