# -*- coding: utf-8 -*-
"""Authored (deterministic, no model) Act 2 e-bike art: the bare frame, the assembled
side-view hero and the six 32x32 HUD icons.

    python scripts/art/author_ebike.py [--out public/game/ebike]

Same method as the Act 1 HUD icons (Card #44): Pillow, 1-px warm-brown outline, soft
key light from the top left (light rim on the top/left edge of every part, shade on
the bottom/right edge), Zuzu's wheel spokes purple. The hero reuses the generated
battery sprite (public/game/ebike/ebike_battery_pack.png) so the assembled bike shows
the same part the player built. Re-running produces byte-identical PNGs.
"""
import argparse
import math
import os

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT_DEFAULT = os.path.join(REPO, 'public', 'game', 'ebike')
OUTLINE = (42, 26, 20)       # #2a1a14, the style guide's outline
ICON_OUTLINE = (58, 35, 21)  # #3a2315, the Act 1 HUD icons' outline

OLIVE = (104, 138, 62)
PURPLE = (126, 22, 150)
PURPLE_HI = (170, 80, 205)
TYRE = (44, 42, 52)
RIM = (190, 194, 202)
STEEL = (150, 156, 166)
DARK = (74, 80, 90)
BROWN = (140, 84, 44)
COPPER = (206, 124, 64)
TEAL = (88, 196, 168)


def shade(c, f):
    return tuple(max(0, min(255, int(v * f))) for v in c)


class _Draw(ImageDraw.ImageDraw):
    """Shapes are solid unless an outline-only draw is asked for."""

    def _solid(self, name, args, kw):
        if 'outline' not in kw and 'fill' not in kw:
            kw['fill'] = 255
        return getattr(ImageDraw.ImageDraw, name)(self, *args, **kw)

    def rectangle(self, *a, **k):
        return self._solid('rectangle', a, k)

    def ellipse(self, *a, **k):
        return self._solid('ellipse', a, k)

    def polygon(self, *a, **k):
        return self._solid('polygon', a, k)

    def pieslice(self, *a, **k):
        return self._solid('pieslice', a, k)

    def rounded_rectangle(self, *a, **k):
        return self._solid('rounded_rectangle', a, k)


class Canvas:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.px = np.zeros((h, w, 4), np.uint8)

    def mask_of(self, fn):
        im = Image.new('L', (self.w, self.h), 0)
        fn(_Draw(im))
        return np.array(im) > 0

    def part(self, fn, base, outline=OUTLINE, hi=1.28, lo=0.72, grad=0.0, rad=False, tones=5):
        """Paint one shape with its own outline and top-left light."""
        m = self.mask_of(fn)
        ring = ndi.binary_dilation(m, structure=np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool)) & ~m
        self.px[ring] = (*outline, 255)
        self.px[m] = (*base, 255)
        up = np.zeros_like(m)
        up[1:, :] = m[:-1, :]
        left = np.zeros_like(m)
        left[:, 1:] = m[:, :-1]
        down = np.zeros_like(m)
        down[:-1, :] = m[1:, :]
        right = np.zeros_like(m)
        right[:, :-1] = m[:, 1:]
        light = m & (~up | ~left)
        dark = m & (~down | ~right) & ~light
        self.px[light] = (*shade(base, hi), 255)
        self.px[dark] = (*shade(base, lo), 255)
        return m

    def paint(self, fn, color):
        m = self.mask_of(fn)
        self.px[m] = (*color, 255)

    def image(self):
        return Image.fromarray(self.px, 'RGBA')


def tube(d, p, q, w):
    d.line([p, q], fill=255, width=w)
    r = (w - 1) / 2.0
    for (x, y) in (p, q):
        d.ellipse([x - r, y - r, x + r, y + r], fill=255)


def draw_frame(cv, ox, oy, wheels=False, saddle=True):
    """Diamond frame, facing right. Points are relative to (ox, oy) = rear axle."""
    R = (ox, oy)
    BB = (ox + 36, oy + 2)
    ST = (ox + 26, oy - 32)
    HT = (ox + 78, oy - 34)
    HB = (ox + 82, oy - 24)
    F = (ox + 90, oy)
    tubes = [(BB, R, 5), (ST, R, 4), (ST, BB, 5), (HB, BB, 6), (ST, HT, 5), (HB, F, 5)]
    for p, q, w in tubes:
        cv.part(lambda d, p=p, q=q, w=w: tube(d, p, q, w), OLIVE)
    # head tube, bottom bracket shell, seat clamp, dropouts
    cv.part(lambda d: d.rectangle([HT[0] - 2, HT[1] - 1, HT[0] + 3, HB[1] + 1]), shade(OLIVE, 0.9))
    cv.part(lambda d: d.ellipse([BB[0] - 4, BB[1] - 4, BB[0] + 4, BB[1] + 4]), STEEL)
    cv.part(lambda d: d.rectangle([ST[0] - 2, ST[1] - 2, ST[0] + 2, ST[1] + 1]), STEEL)
    cv.part(lambda d: d.rectangle([R[0] - 2, R[1] - 3, R[0] + 2, R[1] + 3]), STEEL)
    cv.part(lambda d: d.rectangle([F[0] - 2, F[1] - 3, F[0] + 2, F[1] + 3]), STEEL)
    # flat mounting bay (battery cradle) on the down tube
    mid = ((HB[0] + BB[0]) // 2, (HB[1] + BB[1]) // 2)
    cv.part(lambda d: tube(d, (mid[0] - 9, mid[1] - 3), (mid[0] + 5, mid[1] - 9 + 4), 3), STEEL)
    # crank + pedal
    cv.part(lambda d: tube(d, BB, (BB[0] - 6, BB[1] + 9), 2), STEEL)
    cv.part(lambda d: d.rectangle([BB[0] - 10, BB[1] + 8, BB[0] - 4, BB[1] + 10]), DARK)
    # seat post + saddle, stem + bars
    if saddle:
        cv.part(lambda d: tube(d, ST, (ST[0] - 3, ST[1] - 9), 2), STEEL)
        cv.part(lambda d: d.polygon([(ST[0] - 12, ST[1] - 10), (ST[0] + 8, ST[1] - 10),
                                     (ST[0] + 6, ST[1] - 6), (ST[0] - 8, ST[1] - 7)]), BROWN)
    cv.part(lambda d: tube(d, (HT[0], HT[1] - 1), (HT[0] - 2, HT[1] - 9), 2), STEEL)
    cv.part(lambda d: tube(d, (HT[0] - 6, HT[1] - 10), (HT[0] + 6, HT[1] - 11), 3), DARK)
    cv.part(lambda d: d.rectangle([HT[0] + 5, HT[1] - 13, HT[0] + 8, HT[1] - 9]), BROWN)
    return dict(R=R, BB=BB, F=F, ST=ST, HT=HT, HB=HB, mid=mid)


def draw_wheel(cv, c, r=27, motor=False):
    cx, cy = c
    cv.part(lambda d: d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=255, width=3), TYRE, hi=1.7, lo=0.8)
    cv.part(lambda d: d.ellipse([cx - r + 3, cy - r + 3, cx + r - 3, cy + r - 3], outline=255, width=2), RIM,
            hi=1.1, lo=0.8)
    rr = r - 5
    for i in range(16):
        a = i * math.pi / 8 + 0.2
        x, y = cx + rr * math.cos(a), cy + rr * math.sin(a)
        col = PURPLE_HI if math.cos(a) + math.sin(a) < 0 else PURPLE
        cv.paint(lambda d, x=x, y=y: d.line([(cx, cy), (round(x), round(y))], fill=255, width=1), col)
    hub = 10 if motor else 4
    cv.part(lambda d: d.ellipse([cx - hub, cy - hub, cx + hub, cy + hub]), DARK if motor else STEEL)
    if motor:
        cv.paint(lambda d: d.ellipse([cx - 7, cy - 7, cx + 7, cy + 7], outline=255, width=1), COPPER)
        cv.part(lambda d: d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3]), STEEL)


def plain_bike(cv, ox, oy, motor):
    """Wheels behind, frame over them. Returns the frame's key points."""
    pts = draw_frame(Canvas(cv.w, cv.h), ox, oy)
    wheels = Canvas(cv.w, cv.h)
    draw_wheel(wheels, pts['R'], motor=motor)
    draw_wheel(wheels, pts['F'])
    bx, by = pts['BB']
    wheels.paint(lambda d: d.line([(bx, by - 4), (pts['R'][0], pts['R'][1] - 4)], fill=255), (40, 36, 44))
    wheels.paint(lambda d: d.line([(bx, by + 4), (pts['R'][0], pts['R'][1] + 4)], fill=255), (40, 36, 44))
    cv.px = wheels.px.copy()
    f = Canvas(cv.w, cv.h)
    draw_frame(f, ox, oy)
    a = f.px[..., 3] > 0
    cv.px[a] = f.px[a]
    return pts


def make_frame():
    """The 'before' picture: frame, fork and plain wheels, no motor/battery/cables."""
    cv = Canvas(150, 92)
    plain_bike(cv, 34, 62, motor=False)
    return trim(cv.image())


def make_hero(battery_png):
    cv = Canvas(150, 92)
    pts = plain_bike(cv, 34, 62, motor=True)
    out = cv
    # battery on the down tube (the generated part), scaled to ~34 px
    bat = Image.open(battery_png).convert('RGBA')
    s = 34.0 / max(bat.size)
    bat = bat.resize((max(1, round(bat.width * s)), max(1, round(bat.height * s))), Image.NEAREST)
    img = Image.fromarray(out.px, 'RGBA')
    mx, my = pts['mid']
    img.alpha_composite(bat, (mx - bat.width // 2, my - bat.height // 2 - 3))
    out.px = np.array(img)
    # display on the handlebar
    hx, hy = pts['HT'][0] - 2, pts['HT'][1] - 14
    out.part(lambda d: d.rectangle([hx - 4, hy - 4, hx + 3, hy]), DARK)
    out.paint(lambda d: d.rectangle([hx - 3, hy - 3, hx + 2, hy - 1]), TEAL)
    # controller box at the seat tube
    cx, cy = pts['ST'][0] + 4, pts['ST'][1] + 10
    out.part(lambda d: d.rectangle([cx, cy, cx + 8, cy + 6]), STEEL)
    out.paint(lambda d: d.line([(cx + 1, cy + 2), (cx + 7, cy + 2)], fill=255), (110, 114, 122))
    return trim(out.image())


def make_motor_hub():
    """Hub motor, 62 px: a bigger-than-normal drum with copper winding, axle, short spokes."""
    cv = Canvas(70, 70)
    cx = cy = 35
    for i in range(12):
        a = i * 2 * math.pi / 12 + 0.1
        col = PURPLE_HI if math.cos(a) + math.sin(a) < 0 else PURPLE
        p = (round(cx + 12 * math.cos(a)), round(cy + 12 * math.sin(a)))
        q = (round(cx + 27 * math.cos(a)), round(cy + 27 * math.sin(a)))
        cv.paint(lambda d, p=p, q=q: d.line([p, q], fill=255), col)
    cv.part(lambda d: d.ellipse([cx - 28, cy - 28, cx + 28, cy + 28], outline=255, width=2), RIM, hi=1.1, lo=0.8)
    cv.part(lambda d: d.rectangle([cx - 26, cy - 3, cx + 26, cy + 3]), STEEL)
    for nx in (-24, 20):
        cv.part(lambda d, nx=nx: d.rectangle([cx + nx, cy - 5, cx + nx + 4, cy + 5]), (170, 174, 184))
    cv.part(lambda d: d.ellipse([cx - 16, cy - 16, cx + 16, cy + 16]), DARK, hi=1.5, lo=0.7)
    cv.part(lambda d: d.ellipse([cx - 12, cy - 12, cx + 12, cy + 12], outline=255, width=3), COPPER, hi=1.25, lo=0.7)
    cv.part(lambda d: d.ellipse([cx - 7, cy - 7, cx + 7, cy + 7]), (96, 102, 114), hi=1.4, lo=0.7)
    cv.part(lambda d: d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3]), STEEL)
    # cable stub
    cv.part(lambda d: tube(d, (cx + 8, cy + 14), (cx + 16, cy + 27), 2), (40, 36, 44))
    return trim(cv.image())


def make_display():
    """Handlebar display: blank dark screen (no digits, no text), three buttons, a clamp."""
    cv = Canvas(40, 36)
    cv.part(lambda d: d.rectangle([2, 24, 9, 30]), STEEL)               # clamp bracket
    cv.part(lambda d: d.rounded_rectangle([3, 3, 36, 26], radius=3), (74, 80, 90), hi=1.3, lo=0.72)
    cv.part(lambda d: d.rectangle([7, 6, 32, 17]), (22, 46, 52), outline=(30, 24, 22), hi=1.0, lo=1.0)
    cv.paint(lambda d: d.line([(8, 7), (12, 7)], fill=255), (88, 196, 168))
    cv.paint(lambda d: d.line([(8, 8), (8, 10)], fill=255), (88, 196, 168))
    cv.paint(lambda d: d.line([(30, 15), (31, 15)], fill=255), (38, 86, 74))
    for x in (11, 19, 27):
        cv.part(lambda d, x=x: d.ellipse([x - 2, 20, x + 2, 24]), (192, 198, 206), hi=1.15, lo=0.75)
    return trim(cv.image())


def make_controller():
    """Finned motor-controller box with a short bundle of red/black/yellow wires and a plug."""
    cv = Canvas(48, 40)
    for i, col in enumerate(((222, 70, 60), (40, 36, 44), (246, 208, 68))):
        y = 26 + i * 3
        cv.part(lambda d, y=y: tube(d, (30, y), (40, y + 1 - i), 2), col)
    cv.part(lambda d: d.rectangle([40, 24, 46, 34]), (74, 80, 90), hi=1.3, lo=0.72)
    cv.part(lambda d: d.rectangle([3, 14, 33, 36]), (168, 174, 186), hi=1.22, lo=0.72)
    for x in range(6, 31, 4):                       # cooling fins on the top
        cv.part(lambda d, x=x: d.rectangle([x, 6, x + 2, 14]), (190, 196, 206), hi=1.12, lo=0.78)
    cv.paint(lambda d: d.rectangle([8, 20, 22, 29]), (36, 50, 62))   # window onto the board
    cv.paint(lambda d: d.rectangle([9, 21, 21, 28]), (38, 86, 74))
    for x, y in ((11, 24), (15, 26), (19, 23)):
        cv.paint(lambda d, x=x, y=y: d.rectangle([x, y, x + 1, y]), (246, 208, 68))
    for x, y in ((5, 16), (30, 16), (5, 33), (30, 33)):
        cv.paint(lambda d, x=x, y=y: d.rectangle([x, y, x + 1, y + 1]), (92, 98, 110))
    return trim(cv.image())


def rich_hub(spokes=True):
    """Hub motor, 64 px, shaded in 4-5 tones: dark steel drum, copper winding, steel cap, axle, purple spoke stubs."""
    cv = Canvas(64, 64)
    cx = cy = 32
    for i in range(14 if spokes else 0):
        a = i * 2 * math.pi / 14 + 0.1
        p = (round(cx + 14 * math.cos(a)), round(cy + 14 * math.sin(a)))
        q = (round(cx + 30 * math.cos(a)), round(cy + 30 * math.sin(a)))
        col = (170, 70, 205) if math.cos(a) + math.sin(a) < 0 else (126, 22, 160)
        cv.paint(lambda d, p=p, q=q: d.line([p, q], fill=255), col)
    cv.part(lambda d: d.rectangle([cx - 29, cy - 3, cx + 29, cy + 3]), STEEL, grad=0.3, tones=4)
    cv.part(lambda d: d.ellipse([cx - 22, cy - 22, cx + 22, cy + 22]), (70, 74, 84), grad=0.55, rad=True, tones=6, hi=1.4, lo=0.6)
    cv.part(lambda d: d.ellipse([cx - 17, cy - 17, cx + 17, cy + 17], outline=255, width=5), COPPER, grad=0.45, rad=True, tones=5, hi=1.3, lo=0.65)
    cv.part(lambda d: d.ellipse([cx - 10, cy - 10, cx + 10, cy + 10]), (96, 102, 114), grad=0.5, rad=True, tones=5, hi=1.45, lo=0.6)
    for i in range(6):
        a = i * math.pi / 3
        cv.paint(lambda d, a=a: d.rectangle([round(cx + 14 * math.cos(a)) - 1, round(cy + 14 * math.sin(a)) - 1,
                                              round(cx + 14 * math.cos(a)), round(cy + 14 * math.sin(a))]), (40, 36, 44))
    cv.part(lambda d: d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4]), STEEL, grad=0.5, rad=True, tones=4)
    cv.part(lambda d: d.rectangle([cx - 28, cy - 5, cx - 23, cy + 5]), (176, 180, 190), grad=0.3, tones=3)
    cv.part(lambda d: tube(d, (cx + 10, cy + 20), (cx + 22, cy + 30), 3), (46, 40, 48), grad=0.4, tones=3)
    return trim(cv.image())


def rich_controller():
    """Finned controller box, 48 px, three faces (top light, front mid, side dark), fins, wires, plug."""
    cv = Canvas(52, 40)
    for i, col in enumerate(((222, 70, 60), (40, 36, 44), (246, 208, 68))):
        y = 28 + i * 3
        cv.part(lambda d, y=y: tube(d, (34, y), (44, y + 1), 2), col, grad=0.3, tones=3)
    cv.part(lambda d: d.rectangle([43, 25, 49, 36]), (74, 80, 90), grad=0.4, tones=4)
    cv.part(lambda d: d.polygon([(4, 14), (34, 14), (40, 9), (10, 9)]), (206, 212, 222), grad=0.25, tones=4)      # top
    cv.part(lambda d: d.polygon([(34, 14), (40, 9), (40, 31), (34, 37)]), (112, 118, 132), grad=0.3, tones=4)    # side
    cv.part(lambda d: d.rectangle([4, 14, 34, 37]), (166, 172, 186), grad=0.4, tones=5)                         # front
    for x in range(8, 30, 5):                                                                                     # fins on the top face
        cv.part(lambda d, x=x: d.polygon([(x, 10), (x + 3, 10), (x + 6, 6), (x + 3, 6)]), (216, 222, 232), grad=0.2, tones=3)
    cv.paint(lambda d: d.rectangle([9, 20, 27, 31]), (30, 44, 54))
    cv.paint(lambda d: d.rectangle([10, 21, 26, 30]), (38, 86, 74))
    cv.paint(lambda d: d.line([(10, 21), (26, 21)], fill=255), (88, 196, 168))
    for x, y in ((13, 26), (18, 28), (22, 25)):
        cv.paint(lambda d, x=x, y=y: d.rectangle([x, y, x + 1, y]), (246, 208, 68))
    for x, y in ((6, 16), (31, 16), (6, 34), (31, 34)):
        cv.paint(lambda d, x=x, y=y: d.rectangle([x, y, x + 1, y + 1]), (96, 102, 114))
    return trim(cv.image())


def rich_display():
    """Handlebar display, 40 px: shaded bezel, dark glassy screen with a glint, three domed buttons, clamp."""
    cv = Canvas(44, 34)
    cv.part(lambda d: d.rectangle([1, 24, 10, 31]), STEEL, grad=0.35, tones=4)
    cv.part(lambda d: d.rounded_rectangle([3, 3, 40, 28], radius=4), (78, 84, 96), grad=0.5, tones=5, hi=1.35, lo=0.65)
    cv.part(lambda d: d.rectangle([7, 6, 36, 19]), (20, 40, 48), outline=(24, 18, 16), grad=0.25, tones=3, hi=1.0, lo=1.0)
    cv.paint(lambda d: d.polygon([(8, 7), (16, 7), (10, 12), (8, 12)]), (46, 96, 104))
    cv.paint(lambda d: d.line([(9, 7), (14, 7)], fill=255), (110, 210, 190))
    cv.paint(lambda d: d.line([(30, 17), (35, 17)], fill=255), (38, 86, 74))
    for x in (12, 21, 30):
        cv.part(lambda d, x=x: d.ellipse([x - 3, 21, x + 3, 27]), (200, 206, 214), grad=0.5, rad=True, tones=4, hi=1.1, lo=0.7)
    return trim(cv.image())


def trim(img):
    bb = img.getbbox()
    return img.crop(bb)


# ---- icons: 32x32, painted on a 1x grid ---------------------------------------

def icon_canvas():
    return Canvas(32, 32)


def icon_battery(level):
    """One shared shell for every charge state (round 6): only the fill colour and the number of lit cells change;
    the empty cells stay visible as dim slots so full / mid / low read as the same battery."""
    cv = icon_canvas()
    body = (58, 126, 178)
    cv.part(lambda d: d.rectangle([3, 9, 25, 22]), body, outline=ICON_OUTLINE, hi=1.25, lo=0.8)
    cv.part(lambda d: d.rectangle([26, 13, 28, 18]), (192, 198, 206), outline=ICON_OUTLINE)
    cv.paint(lambda d: d.rectangle([5, 11, 23, 20]), (30, 52, 70))
    col = {4: (92, 206, 108), 2: (246, 208, 68), 1: (222, 70, 60)}[level]
    for i in range(4):
        x = 6 + i * 5
        if i < level:
            cv.paint(lambda d, x=x: d.rectangle([x, 12, x + 3, 19]), col)
            cv.paint(lambda d, x=x: d.line([(x, 12), (x + 3, 12)], fill=255), shade(col, 1.3))
        else:
            cv.paint(lambda d, x=x: d.rectangle([x, 12, x + 3, 19]), (44, 70, 92))
    return cv.image()


def icon_charge():
    """A single clear lightning bolt (power) on a dark round plate."""
    cv = icon_canvas()
    cv.part(lambda d: d.ellipse([2, 2, 29, 29]), (52, 62, 78), outline=ICON_OUTLINE, hi=1.25, lo=0.8)
    bolt = [(18, 5), (8, 18), (14, 18), (11, 27), (23, 13), (17, 13), (21, 5)]
    cv.part(lambda d: d.polygon(bolt), (250, 214, 70), outline=ICON_OUTLINE, hi=1.15, lo=0.85)
    return cv.image()


def icon_range():
    """The road ahead running to a pennant flag on the horizon (distance / range)."""
    cv = icon_canvas()
    cv.part(lambda d: d.polygon([(14, 12), (18, 12), (29, 29), (3, 29)]), (96, 100, 110),
            outline=ICON_OUTLINE, hi=1.2, lo=0.8)
    for y0, y1, x in ((15, 16, 15), (19, 21, 15), (24, 27, 15)):
        cv.paint(lambda d, y0=y0, y1=y1, x=x: d.rectangle([x, y0, x + 1, y1]), (246, 208, 68))
    cv.part(lambda d: d.rectangle([15, 2, 16, 12]), (240, 236, 224), outline=ICON_OUTLINE)
    cv.part(lambda d: d.polygon([(17, 2), (26, 5), (17, 9)]), (92, 206, 108), outline=ICON_OUTLINE, hi=1.2, lo=0.8)
    return cv.image()


def icon_motor_temp():
    cv = icon_canvas()
    # thermometer
    cv.part(lambda d: d.rounded_rectangle([7, 3, 14, 20], radius=3), (230, 232, 236), outline=ICON_OUTLINE, hi=1.05, lo=0.85)
    cv.part(lambda d: d.ellipse([4, 17, 17, 29]), (222, 70, 60), outline=ICON_OUTLINE, hi=1.2, lo=0.8)
    cv.paint(lambda d: d.rectangle([9, 8, 12, 20]), (222, 70, 60))
    cv.paint(lambda d: d.line([(9, 8), (9, 20)], fill=255), (250, 130, 110))
    for y in (6, 10, 14):
        cv.paint(lambda d, y=y: d.line([(15, y), (17, y)], fill=255), ICON_OUTLINE)
    # motor gear: light steel so it reads on the dark garage (round 6: was near-black)
    gx, gy = 23, 20
    teeth = []
    for i in range(8):
        a = i * math.pi / 4
        teeth.append((gx + 8 * math.cos(a), gy + 8 * math.sin(a)))
    cv.part(lambda d: [d.ellipse([x - 2, y - 2, x + 2, y + 2], fill=255) for x, y in teeth] and d.ellipse([gx - 6, gy - 6, gx + 6, gy + 6], fill=255),
            (176, 184, 196), outline=ICON_OUTLINE, hi=1.2, lo=0.7)
    cv.paint(lambda d: d.ellipse([gx - 2, gy - 2, gx + 2, gy + 2]), (30, 36, 44))
    return cv.image()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=OUT_DEFAULT)
    ap.add_argument('--inits', help='also write the rich img2img starting sprites here')
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    if args.inits:
        os.makedirs(args.inits, exist_ok=True)
        for n, f in (('hub', rich_hub), ('controller', rich_controller), ('display', rich_display)):
            f().save(os.path.join(args.inits, 'init_%s.png' % n))
        rich_hub(False).save(os.path.join(args.inits, 'init_hub_bare.png'))
    jobs = {
        'icon_battery_full': icon_battery(4),
        'icon_battery_mid': icon_battery(2),
        'icon_battery_low': icon_battery(1),
        'icon_charge': icon_charge(),
        'icon_range': icon_range(),
        'icon_motor_temp': icon_motor_temp(),
    }
    for k, im in jobs.items():
        im.save(os.path.join(args.out, k + '.png'))
        print(k, im.size)


if __name__ == '__main__':
    main()
