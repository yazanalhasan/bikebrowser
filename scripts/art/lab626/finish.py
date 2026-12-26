"""Finish the painted sources into the 16 lab sprites (card 752).

    C:/AI/ComfyUI/venv/Scripts/python.exe scripts/art/lab626/finish.py

(that interpreter has rembg; the u2net model is already local).

    ... finish.py --import <stage dir>   copies the picked gen.py images into src/

Sprites: rembg cut, largest piece, premultiplied box downsample to the game
grid, limited palette, hard alpha, 1px dark warm-brown outline.
Stations: a painted interior in one shared tank on the shared bench.
"""
import sys
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ROOT = Path(__file__).resolve().parents[3]
SRC = Path(__file__).resolve().parent / 'src'
OUT = ROOT / 'public/assets/game/act1'
INK = (42, 26, 20)

# slot: gen.py image that was picked.
PICKS = {
    'room': 'room_fine', 'desk': 'desk_75302_g', 'plant': 'plant_75400_g', 'lamp': 'lamp_75502',
    'can': 'can_75601', 'bottle': 'bottle_75702', 'dial': 'dial_75802', 'lock': 'lock_75901',
    'alpine': 'alpine_76101_g', 'folding': 'folding_76207_g', 'cell': 'cell_76301_g',
    'membrane': 'membrane_76404_g', 'reef': 'reef_76503', 'thin_air': 'thin_air_76603_g',
    'capstone_link': 'capstone_link_76702_g',
}
# Station interior: the part of the source shown, as fractions (centre x, centre y, width).
FRAMING = {
    'alpine': (.50, .50, .99), 'folding': (.50, .53, .92), 'cell': (.50, .50, .80),
    'membrane': (.50, .50, .84), 'reef': (.55, .50, .92), 'thin_air': (.50, .66, .72),
    'capstone_link': (.50, .50, .94),
}
TANK_W, TANK_H = 128, 78
STATION = (153, 128)
DESK_TOP = 37  # Height of the bench's working surface above its foot.
# Reef algae (the painter left it out): each tuft's foot in interior pixels, and its height.
ALGAE = ((66, 77, 15), (97, 66, 11), (43, 68, 10), (118, 38, 9))


def import_picks(stage):
    SRC.mkdir(exist_ok=True)
    for name, pick in PICKS.items():
        image = Image.open(stage / f'{pick}.png').convert('RGB')
        size = (image.width // 2, image.height // 2)
        if name == 'room':
            image, size = image.crop((0, 4, 1920, 1084)), (960, 540)
        image.resize(size, Image.Resampling.BOX).save(SRC / f'{name}.png', optimize=True)
    log = (stage / 'gen_log.jsonl').read_text(encoding='utf-8').splitlines()
    wanted = {f'{pick}.png' for pick in PICKS.values()}
    kept = {line.split('"')[3]: line for line in log if line.split('"')[3] in wanted}
    assert set(kept) == wanted, wanted - set(kept)
    (SRC / 'gen_log.jsonl').write_text('\n'.join(kept[k] for k in sorted(kept)) + '\n',
                                       encoding='utf-8', newline='\n')


def palette(image, colours):
    return image.convert('RGB').quantize(colours, Image.Quantize.MEDIANCUT,
                                         dither=Image.Dither.NONE).convert('RGB')


def cut(name, session):
    """The source object alone, background removed, trimmed."""
    import numpy as np
    from rembg import remove
    from scipy import ndimage

    image = remove(Image.open(SRC / f'{name}.png').convert('RGB'), session=session)
    pixels = np.array(image)
    labels, count = ndimage.label(pixels[:, :, 3] > 128)
    sizes = ndimage.sum_labels(np.ones_like(labels), labels, range(1, count + 1))
    pixels[:, :, 3] = np.where(labels == 1 + int(np.argmax(sizes)), 255, 0)
    image = Image.fromarray(pixels)
    return image.crop(image.getbbox())


def outline(image):
    """Add a 1px warm brown ring around the opaque silhouette."""
    # Two pixels of room: Pillow's kernel filter leaves the outermost row untouched.
    grown = Image.new('RGBA', (image.width + 4, image.height + 4))
    grown.paste(image, (2, 2))
    alpha = grown.getchannel('A')
    cross = alpha.filter(ImageFilter.Kernel((3, 3), (0, 1, 0, 1, 1, 1, 0, 1, 0), scale=1))
    ring = Image.new('RGBA', grown.size, INK + (255,))
    ring.putalpha(cross.point(lambda a: 255 if a else 0))
    ring.alpha_composite(grown)
    return ring.crop((1, 1, ring.width - 1, ring.height - 1))


def sprite(image, box, colours=32, stretch=False):
    """Shrink a cut source onto the game grid so the outlined result fits box."""
    width, height = box[0] - 2, box[1] - 2
    if not stretch:
        scale = min(width / image.width, height / image.height)
        width, height = round(image.width * scale), round(image.height * scale)
    small = image.convert('RGBa').resize((width, height), Image.Resampling.BOX).convert('RGBA')
    alpha = small.getchannel('A').point(lambda a: 255 if a >= 128 else 0)
    flat = palette(small, colours).convert('RGBA')
    flat.putalpha(alpha)
    return outline(flat.crop(flat.getbbox()))


def interior(name):
    source = Image.open(SRC / f'{name}.png').convert('RGB')
    cx, cy, share = FRAMING[name]
    width = source.width * share
    height = width * TANK_H / TANK_W
    left = min(max(source.width * cx - width / 2, 0), source.width - width)
    top = min(max(source.height * cy - height / 2, 0), source.height - height)
    # The median pass clears painted background speckle that would shimmer at phone size.
    crop = source.crop((round(left), round(top), round(left + width), round(top + height)))
    small = crop.filter(ImageFilter.MedianFilter(5)).resize((TANK_W, TANK_H), Image.Resampling.BOX)
    painted = palette(ImageEnhance.Color(ImageEnhance.Contrast(small).enhance(1.08)).enhance(1.08), 40)
    if name == 'reef':
        algae(painted)
    return painted


def algae(image):
    """Wavy green tufts, dark at the back and lit from the top left."""
    d = ImageDraw.Draw(image)
    for x, foot, height in ALGAE:
        for dx, share, lean, colour in ((-3, .7, -3, (38, 98, 52)), (3, .8, 3, (38, 98, 52)),
                                        (-1, 1, -2, (86, 158, 62)), (1, .65, 2, (86, 158, 62))):
            tall = round(height * share)
            blade = [(x + dx, foot), (x + dx + lean // 2 + 1, foot - tall // 3),
                     (x + dx + lean // 2 - 1, foot - 2 * tall // 3), (x + dx + lean, foot - tall)]
            d.line(blade, fill=colour, width=2)
            d.point(blade[-1], fill=(172, 212, 96))


def tank(name):
    """A brass-framed glass tank holding one painted interior."""
    width, height = TANK_W + 10, TANK_H + 14
    image = Image.new('RGBA', (width, height))
    d = ImageDraw.Draw(image)
    d.rounded_rectangle((0, 0, width - 1, height - 7), radius=6, fill=(150, 88, 42), outline=INK)
    d.rounded_rectangle((1, 1, width - 2, height - 8), radius=5, outline=(226, 166, 82))
    d.line((width - 3, 5, width - 3, height - 10), fill=(104, 56, 32))
    d.line((5, height - 9, width - 6, height - 9), fill=(104, 56, 32))
    d.rectangle((4, 4, width - 5, height - 11), fill=INK)
    image.paste(interior(name), (5, 5))
    d.line((6, 5, width - 6, 5), fill=(20, 40, 52))
    d.line((8, 22, 8, 11, 13, 8, 24, 8), fill=(214, 244, 238), width=1)
    d.line((width - 9, height - 24, width - 9, height - 15), fill=(120, 196, 204))
    # Plinth.
    d.rectangle((2, height - 8, width - 3, height - 1), fill=(122, 68, 36), outline=INK)
    d.line((3, height - 7, width - 4, height - 7), fill=(196, 128, 62))
    for x in (6, width - 9):
        d.rectangle((x, height - 5, x + 2, height - 3), fill=(240, 190, 90), outline=INK)
    rng = Random(752)
    pixels = image.load()
    for _ in range(420):
        x, y = rng.randrange(width), rng.randrange(height)
        r, g, b, a = pixels[x, y]
        inside = 4 <= x < width - 4 and 4 <= y < height - 10
        if a and not inside and (r, g, b) != INK:
            k = rng.choice((.82, 1.14))
            pixels[x, y] = (min(255, int(r * k)), min(255, int(g * k)), min(255, int(b * k)), a)
    return image


def save(image, folder, name):
    image.save(OUT / folder / f'lab_{name}.png', optimize=True)


def stand(canvas, image, centre, foot):
    canvas.alpha_composite(image, (round(centre - image.width / 2), foot - image.height))


def main():
    from rembg import new_session
    session = new_session('u2net', providers=['CPUExecutionProvider'])

    room = palette(Image.open(SRC / 'room.png'), 128)
    save(room.resize((1920, 1080), Image.Resampling.NEAREST), 'grounds', 'gallery')

    desk = sprite(cut('desk', session), (153, 42), 32, stretch=True)
    plant = sprite(cut('plant', session), (83, 104))
    lamp = sprite(cut('lamp', session), (35, 57), 24)
    can = sprite(cut('can', session), (47, 30), 24)
    bottle = sprite(cut('bottle', session), (21, 32), 20)
    # The gauge body only: the painted stem below it is not part of the knob.
    gauge = cut('dial', session)
    dial = sprite(gauge.crop((0, 0, gauge.width, gauge.width)), (21, 21), 16)
    brass = cut('lock', session)
    alpha = brass.getchannel('A')
    brass = ImageEnhance.Color(ImageEnhance.Brightness(brass.convert('RGB')).enhance(2.1)).enhance(1.25).convert('RGBA')
    brass.putalpha(alpha)
    locked = sprite(brass, (38, 43), 24)

    for name, image in [('desk', desk), ('plant', plant), ('lamp', lamp), ('watering_can', can),
                        ('bottle', bottle), ('dial', dial)]:
        save(image, 'props', name)
    save(locked, 'ui', 'locked')

    # Stage 0 uses the separate pictures at the offsets the engine uses for them.
    life = Image.new('RGBA', (153, 141))
    top = life.height - DESK_TOP
    life.alpha_composite(desk, (0, life.height - desk.height))
    stand(life, can, 76 - 48, top)
    stand(life, lamp, 76 + 56, top)
    stand(life, plant, 76, top)
    stand(life, bottle, 76 + 34, top)
    save(life.crop((0, life.getbbox()[1], 153, 141)), 'props', 'life_needs')

    for name in FRAMING:
        canvas = Image.new('RGBA', STATION)
        canvas.alpha_composite(desk, (0, STATION[1] - desk.height))
        stand(canvas, tank(name), 76.5, STATION[1] - DESK_TOP + 2)
        save(canvas, 'props', name)


if __name__ == '__main__':
    if sys.argv[1:2] == ['--import']:
        import_picks(Path(sys.argv[2]))
    main()
