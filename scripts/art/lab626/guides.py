"""Composition guides for the subjects a prompt alone turns into tile texture.

Each guide is a rough colour blocking drawn here; gen.py paints over it
(img2img), so the layout is ours and the pixel shading is the model's.
"""
import math
from random import Random

from PIL import Image, ImageChops, ImageDraw

INK = '#2a1a14'


def canvas(width, height, colour):
    image = Image.new('RGB', (width, height), colour)
    return image, ImageDraw.Draw(image)


def shade(colour, factor):
    return tuple(min(255, int(int(colour[i:i + 2], 16) * factor)) for i in (1, 3, 5))


def grain(image, amount=34, cell=8):
    """Blocky light and dark speckle, which img2img turns into surface texture."""
    rng = Random(752)
    small = Image.new('L', (image.width // cell, image.height // cell))
    small.putdata([128 + rng.randint(-amount, amount) for _ in range(small.width * small.height)])
    noise = small.resize(image.size, Image.Resampling.NEAREST).convert('RGB')
    return ImageChops.add(image, noise, 1.0, -128)


def ball(d, x, y, r, colour, shine):
    d.ellipse((x - r, y - r, x + r, y + r), fill=shade(colour, .55), outline=INK, width=8)
    for i in range(1, 8):
        t = i / 8
        cx, cy, rr = x - r * .3 * t, y - r * .32 * t, r * (1 - .6 * t) - 6 * (1 - t)
        d.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), fill=shade(colour, .6 + .75 * t))
    d.ellipse((x - r * .55, y - r * .6, x - r * .2, y - r * .28), fill=shine)


def leaf(d, base, angle, length, width, colour, vein):
    ax, ay = math.cos(angle), math.sin(angle)
    px, py = -ay, ax
    points = []
    for side in (1, -1):
        steps = [i / 12 for i in range(13)]
        for t in (steps if side == 1 else steps[::-1]):
            spread = math.sin(math.pi * t) ** .7 * width * side * (1 + .06 * math.sin(t * 23))
            points.append((base[0] + ax * length * t + px * spread,
                           base[1] + ay * length * t + py * spread))
    d.polygon(points, fill=colour, outline=INK, width=7)
    d.line([base, (base[0] + ax * length * .82, base[1] + ay * length * .82)], fill=vein, width=7)


def pot(d, x, y, w, h):
    d.polygon([(x - w * .42, y), (x + w * .42, y), (x + w * .3, y + h), (x - w * .3, y + h)],
              fill='#a8502e', outline=INK, width=8)
    d.rectangle((x - w / 2, y - h * .2, x + w / 2, y + h * .08), fill='#c86a3c', outline=INK, width=8)


def room():
    image, d = canvas(1344, 768, '#d9a574')
    d.rectangle((0, 560, 1344, 768), fill='#a85a38')
    for x in range(-200, 1500, 128):
        d.line([(x + 100, 560), (x, 768)], fill='#7a3c28', width=6)
    for y in (620, 690):
        d.line([(0, y), (1344, y)], fill='#7a3c28', width=6)
    d.rectangle((0, 535, 1344, 565), fill='#6e3a24')
    d.rectangle((432, 70, 912, 390), fill='#7a4326', outline=INK, width=8)
    d.rectangle((462, 98, 882, 362), fill='#8fc6e0')
    d.polygon([(462, 320), (560, 220), (650, 290), (760, 190), (882, 300), (882, 362), (462, 362)],
              fill='#b5673f')
    d.rectangle((462, 325, 882, 362), fill='#c99a58')
    d.rectangle((662, 98, 682, 362), fill='#7a4326')
    d.rectangle((462, 222, 882, 238), fill='#7a4326')
    d.rectangle((412, 388, 932, 418), fill='#9a5a30', outline=INK, width=6)
    rng = Random(752)
    for left in (40, 1024):
        d.rectangle((left, 60, left + 280, 540), fill='#4a2a1c', outline=INK, width=8)
        for shelf in (185, 305, 420, 525):
            x = left + 20
            while x < left + 245:
                w, h = rng.randint(22, 46), rng.randint(48, 92)
                d.rounded_rectangle((x, shelf - h, x + w, shelf), radius=10, outline=INK, width=5,
                                    fill=rng.choice(['#3f8c80', '#b66730', '#6c8c3c', '#d7b060']))
                x += w + rng.randint(8, 18)
            d.rectangle((left, shelf, left + 280, shelf + 16), fill='#9a5a30', outline=INK, width=4)
    return image


def desk():
    image, d = canvas(1344, 384, '#9a9a9a')
    for x in (120, 1150):
        d.rectangle((x, 90, x + 74, 345), fill='#6e3a22', outline=INK, width=8)
    d.rectangle((195, 105, 1150, 232), fill='#8a4a2a', outline=INK, width=8)
    for x in (300, 700):
        d.rectangle((x, 122, x + 345, 212), fill='#a86234', outline=INK, width=8)
        d.rounded_rectangle((x + 130, 152, x + 215, 176), radius=10, fill='#e0aa48', outline=INK, width=5)
    d.rectangle((60, 40, 1284, 112), fill='#c8823f', outline=INK, width=10)
    d.line([(68, 52), (1276, 52)], fill='#eab56a', width=16)
    return image


def plant():
    image, d = canvas(896, 1152, '#9a9a9a')
    d.line([(448, 900), (448, 240)], fill='#3c6a30', width=36)
    for y, spread, length in ((800, .18, 320), (640, .42, 300), (480, .55, 270), (340, .8, 230)):
        for side in (-1, 1):
            angle = -math.pi / 2 + side * (math.pi / 2 - spread)
            leaf(d, (448, y), angle, length, 92, '#4f9438' if side < 0 else '#66a83e', '#b4d464')
    leaf(d, (448, 300), -math.pi / 2, 220, 85, '#76b844', '#c8e070')
    pot(d, 448, 880, 360, 200)
    return image


def thin_air():
    image, d = canvas(1216, 832, '#1d4a66')
    for i, angle in enumerate((-3.05, -.1, -2.65, -.5, -2.2, -.95, -1.75, -1.4)):
        leaf(d, (608, 590), angle, 390 - 14 * i, 118 - 4 * i,
             ['#7a2436', '#a83244', '#cc4a48', '#8e2c3c'][i % 4], '#f09070')
    pot(d, 608, 610, 420, 190)
    return image


def folding():
    image, d = canvas(1216, 832, '#1d4a66')
    colours = [('#d9553e', '#ffb090'), ('#f0b440', '#ffe8a0'), ('#62c8a4', '#d0fce8')]
    # A tight clump on the left that pays out into a loose tail.
    points = [(330, 420)]
    for i in range(1, 12):
        angle = i * 1.15
        radius = 62 + i * 14
        points.append((330 + math.cos(angle) * radius, 420 + math.sin(angle) * radius * .95))
    points += [(560, 330), (660, 270), (770, 300), (830, 420), (890, 540), (1000, 580), (1100, 500)]
    d.line(points, fill=INK, width=44, joint='curve')
    d.line(points, fill='#f4ead0', width=22, joint='curve')
    for i, (x, y) in enumerate(points):
        ball(d, x, y, 62, *colours[i % 3])
    return image


def membrane():
    image, d = canvas(1216, 832, '#1d4a66')
    for x in range(75, 1216, 134):
        for y, direction in ((300, 1), (545, -1)):
            for dx in (-22, 22):
                d.line([(x + dx, y), (x + dx * .5, y + 60 * direction), (x + dx, y + 112 * direction)],
                       fill='#e8d8a8', width=20)
            ball(d, x, y, 66, '#f0b440', '#ffeaa8')
    d.rounded_rectangle((478, 220, 738, 625), radius=80, fill='#3f9c8c', outline=INK, width=12)
    d.rounded_rectangle((578, 210, 638, 635), radius=28, fill='#123a4a')
    for x, y in ((180, 110), (330, 160), (470, 80), (605, 140), (608, 420), (760, 90), (940, 150),
                 (1070, 85), (300, 720), (900, 735)):
        ball(d, x, y, 40, '#e8688c', '#ffc0d0')
    return image


def cell():
    image, d = canvas(1216, 832, '#1d4a66')
    d.ellipse((238, 56, 978, 776), fill='#9fe4dc', outline=INK, width=12)
    d.ellipse((284, 100, 932, 732), fill='#4aaccb', outline='#e4fffa', width=14)
    ball(d, 530, 350, 135, '#175c64', '#62c8a4')
    for x, y, a, b, colour in ((760, 300, 90, 48, '#f0b440'), (720, 560, 100, 52, '#e8805c'),
                               (440, 600, 80, 44, '#8cc850'), (800, 440, 40, 40, '#d0fce8'),
                               (610, 640, 36, 36, '#d0fce8')):
        d.ellipse((x - a, y - b, x + a, y + b), fill=colour, outline=INK, width=9)
    return image


def alpine():
    image, d = canvas(1216, 832, '#16365a')
    for x, y, r, colour, shine in ((360, 390, 215, '#62c8a4', '#d0fce8'),
                                   (830, 250, 170, '#e8805c', '#ffd0b0'),
                                   (830, 610, 160, '#c0d850', '#f4ffb0')):
        for i in range(22):
            angle = i * math.tau / 22
            d.line([(x + math.cos(angle) * r, y + math.sin(angle) * r),
                    (x + math.cos(angle + .1) * (r + 48), y + math.sin(angle + .1) * (r + 48))],
                   fill=shine, width=18)
        ball(d, x, y, r, colour, shine)
        for dx, dy in ((.25, .15), (-.2, .4), (.4, -.25)):
            d.ellipse((x + dx * r - 26, y + dy * r - 20, x + dx * r + 26, y + dy * r + 20),
                      fill='#2a6c74')
    return image


def capstone_link():
    image, d = canvas(1216, 832, '#14203c')
    rng = Random(626)
    for _ in range(70):
        x, y = rng.randint(10, 1200), rng.randint(10, 820)
        d.ellipse((x - 6, y - 6, x + 6, y + 6), fill='#fff2c4')
    ball(d, 790, 330, 250, '#3f9c8c', '#99f1ce')
    for dx, dy, r in ((60, 60, 80), (-70, 120, 50), (100, -90, 46)):
        d.ellipse((790 + dx - r, 330 + dy - r * .7, 790 + dx + r, 330 + dy + r * .7), fill='#6c9c48')
    d.polygon([(40, 800), (330, 600), (370, 655)], fill='#ffc856')
    d.polygon([(300, 590), (520, 465), (410, 690)], fill='#e8e4d8', outline=INK, width=10)
    d.polygon([(300, 590), (270, 500), (395, 545)], fill='#d9553e', outline=INK, width=8)
    d.polygon([(410, 690), (500, 720), (450, 610)], fill='#d9553e', outline=INK, width=8)
    ball(d, 420, 562, 30, '#54bed6', '#c6f9f3')
    return image


GUIDES = dict(room=room, desk=desk, plant=plant, thin_air=thin_air, folding=folding,
              membrane=membrane, cell=cell, alpine=alpine, capstone_link=capstone_link)
