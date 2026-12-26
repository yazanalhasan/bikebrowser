"""#107. Three right-facing bovids in source-pixel units, built with rig.py.

Use one body, leg chain and head assembly per species across both frames.
X points right, the camera views from negative Y, and the ground is Z=0.
"""
from math import cos, sin, radians


def build(key, act):
    from rig import oval, rod, cone, path

    if key not in ("hus_cattle", "hus_buffalo", "hus_zebu"):
        raise ValueError(key)
    dairy = key == "hus_cattle"
    buffalo = key == "hus_buffalo"
    grazing = act and dairy
    stride = act and not dairy

    # Coat, points, shaded far limbs, cream highlights, muzzle and hoof.
    coat, point, shade, light, nose, hoof = {
        "hus_cattle": ("#fff1db", "#964027", "#aa7966", "#fff9e9", "#f1a099", "#54332a"),
        "hus_buffalo": ("#635957", "#4c4240", "#3d3535", "#a29082", "#857470", "#332a2b"),
        "hus_zebu": ("#c9612c", "#9e4021", "#81391f", "#efad6b", "#e89771", "#583324"),
    }[key]
    ink = "#281a19"
    horn = "#d7b27c"
    # Slightly higher backs on the dairy cow and the heavy water buffalo.
    height = 37 if dairy else 35 if buffalo else 30
    hip = -18 if dairy or buffalo else -16
    shoulder = 8 if dairy or buffalo else 7
    depth = 12 if buffalo else 10.5
    girth = 15.5 if dairy else 16 if buffalo else 12.5

    # The tail starts high on the rump and falls outside the silhouette.
    tx = hip - (13 if buffalo else 12)
    tip = (tx + (1 if act else -1), -1, height - 18)
    path([(hip - 6, 0, height + 9), (tx + 1, -1, height + 6),
          (tx, -1, height + 1), tip], 1.3, point)
    oval(tip, (1.9, 1.6, 4.3), hoof, 11 if act else -8)
    cone(tip, (tip[0] + (1 if act else -1), -1, tip[2] - 5), 1.8, .35, hoof)

    # Four independent joint chains. The near forehoof clears the ground
    # during the stride, while its opposite remains planted behind it.
    for near in (False, True):
        y = -5.2 if near else 5.2
        for front in (False, True):
            x = shoulder if front else hip
            color = point if near else shade
            lower = (coat if dairy else point) if near else shade
            width = 3.2 if buffalo else 2.55 if dairy else 2.25
            dx = (0 if near else -7) if front else (0 if near else 7)
            lift = 0
            if stride:
                if front:
                    dx = 10 if near else -8
                    lift = 5 if near else 0
                else:
                    dx = -5 if near else 11
            if grazing and front:
                dx -= 2
            root = (x, y, height)
            knee = (x + (dx * .38 if front else 3.5 + dx * .35), y, height * .6)
            hock = (x + dx * .75 - (0 if front else 3), y, height * .34)
            if lift:
                knee = (x + 1, y, height * .58)
                hock = (x + 7, y, height * .43)
            fetlock = (x + dx, y, 3.7 + lift)
            cone(root, knee, width * 2.55, width * 1.22, color)
            oval(knee, (width * 1.22, width * 1.18, width * 1.65), color)
            cone(knee, hock, width * 1.03, width, lower)
            oval(hock, (width, width, width * 1.18), lower)
            cone(hock, fetlock, width * .91, width * .78, lower)
            oval(fetlock, (width * .92, width, 1.9), lower)
            # Low, slightly forward-pointing cloven hoof.
            toe = x + dx + 1.05
            oval((toe, y, 1.65 + lift), (width * 1.24, width, 1.65), hoof)
            cone((toe, y, .2 + lift), (toe - .65, y, 2.6 + lift),
                 width * 1.14, width * .78, hoof)
            oval((toe - .8, y - width + .3, 2 + lift), (1.2, .55, .55), shade)

    # Ribcage, barrel, rump and chest have separate volumes. The dairy
    # cow has two russet saddles and a small off-center flank marking.
    oval((-5, 0, height), (21.5, depth, girth), coat)
    oval((hip, 0, height), (10.5, depth * .96, girth * .97), point if dairy else coat, -8)
    oval((shoulder, 0, height - 1), (10, depth * .97, girth), point if dairy else coat, 9)
    if dairy:
        oval((-17, 0, height + 5), (10.5, 10.8, 10.6), point)
        oval((-15, -6, height), (6, 5, 10), point, -21)
        oval((6, -6, height + 4), (6.5, 5.5, 10.6), point, 12)
        oval((-5, -10, height + 6), (3.4, 1.2, 3.5), point, 12)
        oval((-8.5, -10, height + 4), (1.65, 1, 2), point)
        oval((-13, 0, 23), (7, 5.7, 4.5), "#e9a58c")
        for x in (-16, -11):
            oval((x, -2, 18.6), (1.15, 1.25, 2.1), "#d58b79")
    elif buffalo:
        oval((7, 0, 35), (12, 12, 16.5), coat, 12)
        oval((-16, -7, 39), (8.5, 5, 11), "#726663", -18)
    else:
        # The shoulder hump and the hanging dewlap distinguish the zebu.
        oval((7, 0, 43), (8.8, 9, 11.8), "#d96a2a", 14)
        oval((15, 0, 27), (5.6, 6, 12), point, -24)
        oval((17.5, -5, 24.5), (3.2, 2, 9.5), "#efad6b", -24)
        oval((-4, 0, 21.5), (13, 8, 4.25), "#e29361")

    # The poll, muzzle, markings and ears travel in a single head frame.
    # Lower the neck from the shoulder and rotate the nose down to graze.
    if dairy:
        hx, hz, angle = (23, 14.9, -26) if grazing else (22, 47, 0)
    elif buffalo:
        hx, hz, angle = 21, 39, -3 if stride else 0
    else:
        hx, hz, angle = 19, 37, -3 if stride else 0
    a = radians(angle)

    def p(x, y, z):
        return (hx + x * cos(a) - z * sin(a), y - 2, hz + z * cos(a) + x * sin(a))

    def detail(x, y, z, radii, color, tilt=0):
        oval(p(x, y, z), radii, color, tilt + angle)

    neck = (shoulder + 1, 0, height - (2 if grazing else 0))
    cone(neck, p(-2, 0, 0), 10 if buffalo else 8.8, 6.7, coat)
    if grazing:
        oval((16, 0, 26), (7.2, 7.6, 14), coat, 31)
    face = point if dairy else coat
    detail(0, 0, 0, (8.4, 7.8, 9), face, -8)
    detail(3, -.5, -4, (6.4, 6.9, 8.6), face, 26)
    if not buffalo:
        detail(4.7, -5, 1, (2.9, 2.3, 7.9), light, 8)
        detail(5.8, -5, -5, (2.6, 2.1, 4.6), light)
    else:
        detail(3.4, -4, -5, (3.6, 3.3, 4.7), "#89796f", 14)

    # Far ear peeks past the forehead. The near ear hangs low on a zebu.
    droop = not (dairy or buffalo)
    detail(6.2, 4, 4.2, (4.8, 2, 2.4), point, 21)
    ex, ez, tilt = (-6.5, -3.5, 62) if droop else (-8, 3.4, 8)
    if droop:
        detail(ex, -7.6, ez, (8.2, 2.6, 3.4), "#6b2c17", tilt)
    else:
        detail(ex, -5.6, ez, (6, 2.6, 3.1), point, tilt)
    detail(ex - .6, -10.2 if droop else -7.5, ez - .2, (5.4 if droop else 4.3, 1, 1.65),
           "#ba7863" if buffalo else "#e89378", tilt)
    if buffalo:
        # Long crescent horns with dark bases and paler worn tips.
        for points in [
            [(3, 3, 6), (7, 3, 8), (11, 3, 12), (10, 3, 17)],
            [(-3, -5, 6), (-9, -7, 7), (-15, -9, 12), (-16, -8, 18)],
        ]:
            arc = [p(*q) for q in points]
            for i, (r1, r2) in enumerate([(3.1, 2.5), (2.5, 1.7), (1.7, .25)]):
                cone(arc[i], arc[i + 1], r1, r2, "#382b27" if i < 2 else "#9e846a")
                if i:
                    oval(arc[i], (r1, r1, r1), "#463733")
    elif not dairy:
        # Zebu horns: thick, upswept and clear of the hump.
        for x, y in [(1, -2), (6, 2)]:
            elbow = p(x + 2.2, y, 13)
            cone(p(x, y, 6), elbow, 2.5, 1.8, horn)
            cone(elbow, p(x + 1.2, y, 19), 1.8, .5, "#ffe6af")
    else:
        for x, y, sign in [(-3, -2, -1), (4, 2, 1)]:
            elbow = p(x + sign * 1.6, y, 10)
            cone(p(x, y, 6), elbow, 2.1, 1.4, horn)
            cone(elbow, p(x + sign * 2, y, 14), 1.45, .22, "#ffe6af")

    detail(5.8, -1.8, -8.1, (5.9, 6.2, 4.1), nose)
    detail(6.8, -7.5, -7.8, (1.25, .85, 1.1), ink, 18)
    detail(10.2, -5, -7.7, (.86, .75, .85), ink)
    path([p(3, -6.5, -9.5), p(5, -7.2, -10.4), p(8, -6.7, -10.1)], .56, "#743e34" if dairy else hoof)
    detail(.6, -7.1, 1.2, (2.55, 1.4, 2.8), "#fce4bc")
    detail(1.1, -8.1, 1.2, (1.95, .96, 2.22), ink)
    detail(1.55, -8.94, 2.15, (.73, .55, .79), "#fffbea")
    detail(-.2, -7.5, 4.7, (2.2, .8, .64), light if buffalo else hoof, 13)
    if grazing:
        oval((26, 0, .8), (6.6, 3, .8), '#506528')
        for i in range(7):
            x = 21 + i * 1.8
            cone((x, -2, .7), (x + (-1 if i % 2 else 1), -2, 2.3 + (i*7)%3), .95, .15, '#9fbd45' if i%2 else '#688b32')
