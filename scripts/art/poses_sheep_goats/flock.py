"""Side-view goat and sheep. Units are source pixels. The head turns as a unit."""
from math import cos, radians, sin, sqrt


def build(key, act):
    from rig import oval, rod, cone, path

    if key not in ("hus_goat", "hus_sheep"):
        raise ValueError(key)
    goat = key == "hus_goat"
    chestnut, ginger, honey = "#8b482e", "#bc7040", "#e6a460"
    wool, light, shadow = "#ffebca", "#fff6df", "#e4b884"
    dark, hoof, eye = "#713d2a", "#492e26", "#241722"
    coat = ginger if goat else wool

    # Paired legs in separate depth planes. Flex at knee and hock to
    # support the forward weight shift without moving the planted feet.
    for far in (True, False):
        y = 4 if far else -4
        color = (dark if far else chestnut) if not goat else (chestnut if far else ginger)
        for rear in (True, False):
            x = -14 if rear else 6
            dx = (5 if rear else -5) if far else 0
            if goat and act:
                dx = (6 if far else -5) if rear else (-5 if far else 7)
            lift = 4 if goat and act and not far and not rear else 0
            foot = x + dx
            root = (x, y, 22)
            knee = (x + dx*.55 + (2 if rear else -1) + (1 if act else 0), y, 14)
            hock = (foot - (1.6 if rear else .4), y, 8)
            ankle = (foot - .2, y, 2.3+lift)
            cone(root, knee, 4.1, 2.5, color)
            rod(knee, hock, 1.9 if goat else 2.2, color)
            cone(hock, ankle, 1.85, 1.3, color)
            oval(ankle, (1.55, 1.55, 1.35), dark)
            cone((foot+.55, y, lift), ankle, 2, 1.45, hoof)
            if goat:
                oval((x, y, 21), (5, 3.3, 7.2), color, 8 if rear else -6)

    if goat:
        oval((-4, 0, 22), (15, 7.3, 8), ginger)
        oval((-13, 0, 23), (6.9, 7, 8.2), ginger)
        oval((5, 0, 22), (6.1, 6.9, 8.5), ginger)
        oval((-4, 0, 18), (10, 6.1, 4.45), shadow)
        oval((-7, -5.4, 25.5), (6, 1.8, 2.9), honey, -6)
        # Upright, dark-tipped tail.
        tail = (-24, 0, 30 if not act else 28)
        cone((-17, 0, 25), tail, 2.2, 1.65, ginger)
        cone(tail, (-26, 0, tail[2]+1.7), 1.7, .25, dark)
    else:
        oval((-22, 0, 23), (4, 4, 4.6), shadow, -28)
        oval((-4.5, 0, 23), (17.7, 9.8, 12.5), wool)
        # Large tufts set the silhouette. Broad overlapping locks on the
        # near flank read as curls even when sampled at a single pixel.
        for x, z, r in [(-17, 28, 5.8), (-11, 31, 5.6), (-4, 31, 6.1),
                        (3, 31, 5.3), (8, 27, 5.8), (9, 20, 5.6),
                        (6, 15, 5.6), (-1, 16, 5.3), (-9, 16, 5.1),
                        (-14, 15, 5.8), (-17, 21, 6)]:
            oval((x, -1.4, z), (r, r+1.6, r), light if z > 25 else wool)
        for x, z, r in [(-14, 25, 5), (-9, 28, 4.5), (-2, 28, 5),
                        (5, 25, 5.1), (-12, 20, 4.8), (-5, 22, 4.7),
                        (2, 20, 4.5)]:
            oval((x, -7, z), (r, 3.8, r), light if z >= 25 else wool)

    # Rigid neck length, rotating at the shoulder. Position the grazing
    # muzzle just above the floor, leaving room for the chin and beard.
    sx, sz = (7, 23) if goat else (8, 21)
    length = 15.65 if goat else 16
    hz = (34 if act else 35) if goat else (8.8 if act else 33)
    hx = sx + sqrt(length**2 - (hz-sz)**2)
    cone((sx, 0, sz), (hx, 0, hz), 6.4, 3.65, coat)
    if not goat:
        for t in (.28, .54, .75):
            oval((sx+t*(hx-sx), 0, sz+t*(hz-sz)), (5, 5, 5), wool)

    angle = (-33 if act else -29) if goat else (-71 if act else -22)
    c, s = cos(radians(angle)), sin(radians(angle))

    def p(x, y, z):
        return hx + x*c - z*s, y, hz + x*s + z*c

    face = ginger if goat else "#bf7546"
    oval(p(0, 0, 0), (5.7, 4.6, 5.2), face, angle)
    oval(p(3, 0, -.4), (5, 3.55, 3.55), face, angle)
    if goat:
        # The beard hangs by gravity from the chin, so it does not rotate with
        # the skull: that would tuck it back into the neck outline.
        bx, _, bz = p(3.6, 0, -2.8)
        cone((bx, -1, bz), (bx+.8, -1, bz-8), 2.3, .7, dark)
        # Two horns splayed apart (far upright, near swept back) so both read.
        for side, x, mid, end, color in ((1, .8, (-.2, 8.5), (-2.5, 12), chestnut),
                                         (-1, -2.6, (-5, 6.4), (-9.6, 6), dark)):
            a = p(x, side*2, 3)
            b = p(mid[0], side*2.5, mid[1])
            tip = p(end[0], side*3, end[1])
            cone(a, b, 1.6, 1.15, color)
            oval(b, (1.15, 1.15, 1.15), color)
            cone(b, tip, 1.15, .4, color)
        oval(p(3.6, -2, 2.1), (3.5, 1.3, 1.05), shadow, angle-20)
    else:
        for x, z in [(-4, 3), (-1, 4.5), (2.2, 4.1)]:
            oval(p(x, 0, z), (3.3, 4.5, 3.1), light, angle)

    # Ear, muzzle, eye and catchlight all travel with the skull.
    oval(p(-4.9, -4, -.4), (4.25, 1.9, 2.05), chestnut, angle+46)
    oval(p(-5.3, -5.5, -.7), (2.65, .65, .95), "#ed9b77", angle+46)
    nose = 7 if goat else 6
    oval(p(nose, 0, -.7), (2.75, 3.35, 2.35), "#ffdaa1", angle)
    oval(p(nose+1.65, -1.7, .05), (1.15, 1.35, .9), hoof, angle)
    path([p(nose-1.3, -3, -1.2), p(nose, -3.2, -1.75),
          p(nose+1, -2.8, -1.65)], .36, dark)
    oval(p(1.9, -4.9, 1), (1.65, 1.08, 1.87), eye, angle)
    oval(p(1.65, -6, 1.65), (.62, .44, .62), "#fff9e8")
