"""Canine models for the orthographic animal renderer. One unit per native pixel."""

# Shoulder x, hip x, back center z, chest radius, lower leg radius,
# head x, head z, head radius, coat, shaded coat, bib, paw, ear.
BREEDS = {
    'dog_mastiff': (-10, 22, 32, 11, 3.7, -22, 49, 10,
                    '#c58346', '#93532e', '#ecbf89', '#df9b59', '#794125'),
    'dog_sled': (-7, 12, 28, 9, 2.65, -13, 45, 9,
                 '#acb1c1', '#686e83', '#fffaf1', '#fffaf1', '#596176'),
    'dog_swahili': (-11, 16, 30, 8.2, 2.35, -19, 42, 7.9,
                    '#d7924b', '#a05c30', '#ffe0ac', '#f6c27c', '#a45f31'),
    'dog_wool': (-9, 14, 22, 9.4, 2.6, -15, 36, 8.7,
                 '#fff7eb', '#c2a28a', '#fffcf2', '#fffaf0', '#8b4930'),
}


def build(key, act):
    from rig import oval, rod, cone, path

    sx, hx, z, r, t, cx, cz, h, fur, low, bib, sock, ear = BREEDS[key]
    heavy = key == 'dog_mastiff'
    husky = key == 'dog_sled'
    wool = key == 'dog_wool'
    ink = '#291d1b'
    white = '#fffdf5'

    # Swept double coat on the sled dog's tail, a thinner taper on the shorthairs.
    wag = 2 if act else 0
    tail = {
        'dog_mastiff': [(23,35,4), (30,41,3.6), (34,50,3.1), (33-wag,57,2.8),
                         (28-wag,61,2.6), (22-wag,62,2.1), (18-wag,61,1.3)],
        'dog_sled': [(14,30,4), (20,34,4.8), (21,39,4.7), (18,43,4.3),
                     (13-wag,44,3.7), (9-wag,42,2.9), (6-wag,40,1.1)],
        'dog_swahili': [(18,32,3), (25,37,2.7), (29,44,2.3), (28-wag,51,1.9),
                        (25-wag,55,1.5), (22-wag,56,0.8)],
        'dog_wool': [(17,25,3.6), (22,29,4), (23,34,3.5), (20-wag,37,3),
                     (17-wag,37,2.1)],
    }[key]
    for i, ((x, a, w), (u, b, v)) in enumerate(zip(tail, tail[1:])):
        col = bib if husky and i >= 3 else fur
        cone((x,1,a), (u,1,b), w, v, col)
        oval((u,1,b), (v,v,v), col)

    # Rib cage, tuck, rump and a ruff meeting the underside of the jaw.
    oval(((sx+hx)/2,0,z+1), ((hx-sx)/2+r*.61,r*.83,r*.86), fur, 3)
    oval((sx+2,0,z), (r*1.27,r,r*1.15), fur)
    oval((hx,0,z+.4), (r*.98,r*.91,r), fur)
    cone((sx+1,0,z), (cx,0,cz), r, h*.77, fur)
    oval((sx-5,0,z+5), (r*1.3,r*.87,r*.85), fur, -56)
    oval((sx-r*.87,-r*.24,z+4), (r*.84,r*.58,r*.38), bib, -67)
    if wool:
        for x, zz, size in [(-10,29,4),(-5,30,3.7),(0,30,4),(5,30,3.8),(10,30,4),
                             (15,29,4),(20,26,4),(20,21,4),(17,18,4),(-12,19,5)]:
            oval((x,-2,zz), (size+1,size,size), fur)
    if husky:
        oval((3,0,34), (12,6,3.6), low)
        for x, zz in [(-14,34),(-12,31),(-10,29)]:
            cone((x,-5,zz+4),(x+4,-6,zz-3),3.7,.45,bib)

    # Taper each span into its joint. Rotating the near forearm forward and
    # flexing its wrist clears the ground while the opposite forepaw bears weight.
    def bone(p, q, a, b, color):
        cone(p, q, a, b, color)
        oval(q, (b,b,b), color)

    def paw(x, y, floor, color):
        oval((x-.55*t,y,floor+.75*t), (1.52*t,1.05*t,.75*t), color)
        for dy in (-.52,.32):
            oval((x-1.46*t,y+dy*t,floor+.52*t), (.82*t,.55*t,.52*t), color)

    for near in (False, True):
        y = (-1 if near else 1)*r*.52
        coat = fur if near else low
        foot = sock if near else ('#c7bbc0' if husky or wool else '#b37443')
        reach = bool(near and act)
        rise = z*.285 if reach else 0
        upper = (sx,y,z)
        elbow = (sx+(.3 if reach else 2),y,z*.64)
        wrist = (sx-(z*.34 if reach else (-2 if act else 4) if not near else 0),
                 y,rise+t*1.85)
        oval(upper,(r*.60,r*.52,r*.91),coat, -77)
        bone(upper,elbow,t*1.67,t*1.04,coat)
        bone(elbow,wrist,t*1.04,t*.77,coat)
        ankle = (wrist[0]-(t*.75 if reach else .25),y,rise+t)
        bone(wrist,ankle,t*.79,t*.9,foot)
        paw(ankle[0],y,rise,foot)

        # Hindlimb folds from the hip through the stifle to the raised hock.
        offset = (1 if near else -1)*(z*.25 if act else z*.135)
        hip = (hx,y,z+1)
        knee = (hx-r*.46+offset*.45,y,z*.61)
        hock = (hx+2+offset,y,z*.30)
        pad = (hx+1+offset,y,t)
        oval((hx-1,y,z-1),(r*.83,r*.53,r*.66),coat,61)
        bone(hip,knee,r*.71,t*1.4,coat)
        bone(knee,hock,t*1.36,t*.85,coat)
        bone(hock,pad,t*.83,t*.72,coat)
        paw(pad[0],y,0,foot)
        if wool:
            for xx in (sx,hx):
                oval((xx,y,z-5),(5.6,5,5.6),fur)

    # Facial features are expressed in local head radii.
    def face(x,y,a,rx,ry,rz,col,angle=0):
        oval((cx+x*h,y*h,cz+a*h), (rx*h,ry*h,rz*h), col, angle)

    face(0,0,0,1,.95,1,fur)
    if husky or wool:
        face(-.32,-.42,.07,.79,.58,.74,ear)
        face(-.24,-.63,-.29,.73,.44,.48,bib,12)
        face(-.69,-.65,.4,.19,.25,.49,bib,-14)
    if wool:
        for x, zz in [(-.64,.67),(-.26,.86),(.13,.83),(.53,.72)]:
            face(x,-.27,zz,.38,.60,.37,fur)
    if heavy or wool:
        for s in (1,-1):
            face(.47,s*.75,-.07,.46,.33,.85,ear,11)
            face(.35,s*1.01,.03,.23,.11,.59,'#a66742',8)
            if wool:
                face(.61,s*.9,-.48,.44,.31,.42,ear)
    else:
        top = 62 if husky else 59
        for x, y, dx in [(-.47,.25,-.39),(.4,-.36,.32)]:
            base = (cx+x*h,y*h,cz+.55*h)
            tip = (cx+(x+dx)*h,y*h,top)
            cone(base,tip,h*.50,.52,ear)
            cone((base[0],base[1]-h*.25,base[2]+.65),
                 (tip[0],tip[1]-h*.14,top-2),h*.29,.18,'#e5aa8b' if not husky else '#c8c2c6')

    muzzle = '#644338' if heavy else bib
    chin = '#49332e' if heavy else ('#e3b47d' if not husky and not wool else '#e9dbd2')
    face(-.82,-.11,-.51,.55,.53,.31,chin,5)
    face(-.91,-.23,-.27,.49,.53,.39 if heavy else .31,muzzle,5)
    face(-1.34,-.32,-.13,.21,.32,.18,ink)
    face(-1.40,-.57,-.06,.075,.07,.05,'#b1a5a0')
    path([(cx+h*x,-.75*h,cz+h*a) for x,a in [(-1.23,-.48),(-.88,-.55),(-.61,-.44)]],
         .58,ink)
    face(-.43,-1.09,.16,.233,.17,.246,ink)
    face(-.49,-1.26,.225,.082,.089,.083,white)
    face(-.40,-.81,.49,.20,.095,.074,'#efbf88' if not husky else white,13)
