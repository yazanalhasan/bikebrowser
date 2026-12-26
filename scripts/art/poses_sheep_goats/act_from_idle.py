"""The goat action frame, built from the idle frame (ChatGPT review of #434: rework the action on the idle model).

The goat grazes: body and legs are the idle frame's own pixels; the head and neck are the idle head and neck turned
down (8x nearest-neighbour rotation, one sample per pixel), with horns, beard and outline drawn on top.
Called by paint_pre_render.py, which then hard-alpha exports the result through Aseprite.
"""
from __future__ import annotations

from PIL import Image, ImageDraw

W, H = 56, 54  # H is the idle frame's height, so both frames share the ground line


def goat_grazing(idle: Image.Image) -> Image.Image:
    def mask(poly):
        m=Image.new('L',idle.size,0); ImageDraw.Draw(m).polygon(poly,fill=255); return m
    def part(poly):
        p=Image.new('RGBA',idle.size); p.paste(idle,(0,0),mask(poly)); return p
    def turn(p,deg,src,dst):
        # RotSprite-like: rotate at 8x with nearest neighbour, then take each cell's centre
        S=8
        big=Image.new('RGBA',(W*S*3,H*S*3))
        big.paste(p.resize((p.width*S,p.height*S),0),(W*S,H*S))
        big=big.rotate(-deg,resample=Image.NEAREST,center=((W+src[0])*S,(H+src[1])*S),translate=((dst[0]-src[0])*S,(dst[1]-src[1])*S))
        out=Image.new('RGBA',(W,H))
        for y in range(H):
            for x in range(W):
                out.putpixel((x,y),big.getpixel(((W+x)*S+S//2,(H+y)*S+S//2)))
        return out
    HEAD=[(30,0),(52,0),(52,17),(46,18),(42,16),(38,12),(30,13)]
    REMOVE=[(29,0),(52,0),(52,36),(45,36),(43,31),(40,28),(35,23),(31,20),(29,17)]
    body=Image.new('RGBA',(W,H)); b=idle.copy(); b.paste((0,0,0,0),(0,0),mask(REMOVE)); body.paste(b,(0,0))
    INK='#2a1a14'; EDGE='#4a231d'; HORN='#e3ccb0'; HORN_DARK='#b09072'; BEARD='#2a1a14'; BEARD_LIGHT='#8a5436'
    NECK=[(33,19),(38,13),(46,14),(47,24),(44,31),(37,30)]
    NECK_OUT=[(31,20),(36,24),(39,29),(44,35),(50,40),(52,43),(48,46),(43,44),(39,40),(38,36),(34,30)]
    tex=turn(part(NECK),88,(38,25),(43,31))
    m=Image.new('L',(W,H),0); ImageDraw.Draw(m).polygon(NECK_OUT,fill=255)
    neck=Image.new('RGBA',(W,H))
    for y in range(H):
        for x in range(W):
            if m.getpixel((x,y)):
                c=tex.getpixel((x,y))
                if not c[3]: c=idle.getpixel((22+x%9,24+y%8))
                neck.putpixel((x,y),c)
    head=turn(part(HEAD),58,(41,13),(45,40))
    img=body.copy()
    img.alpha_composite(neck)
    d=ImageDraw.Draw(img)
    d.line([(31,20),(36,24),(39,29),(44,35),(50,40)],fill=EDGE)   # crest
    d.line([(35,31),(38,36),(39,40),(43,44)],fill=EDGE)            # throat, apart from the shoulder
    img.alpha_composite(head)
    d=ImageDraw.Draw(img)
    def px(c,pts): 
        for q in pts: img.putpixel(q,tuple(bytes.fromhex(c[1:]))+(255,))
    # two swept-back ridged horns, clear above the neck line, with sky between them
    for pts in ([(51,40),(52,33),(51,28),(48,24),(45,23)],[(47,39),(46,32),(44,28),(41,25),(39,25)]):
        d.line(pts,fill=INK)
        d.line([(x-1,y) for x,y in pts[:3]],fill=INK)
        d.line([(x,y-1) for x,y in pts[1:]],fill=INK)
    px(HORN,[(46,34),(45,30),(42,26),(39,25)])
    px(HORN_DARK,[(52,35),(51,30),(49,26),(47,24)])
    d.polygon([(42,46),(44,47),(44,50),(43,51),(42,53),(40,53),(41,51),(40,48)],fill=BEARD)
    d.line([(42,47),(42,50),(41,52)],fill=BEARD_LIGHT)
    # one-pixel outline on the new silhouette, ahead of the untouched body
    src=img.copy()
    def empty(x,y): return not (0<=x<W and 0<=y<H) or src.getpixel((x,y))[3]==0
    for y in range(H):
        for x in range(33,W):
            if not empty(x,y) and (m.getpixel((x,y)) or head.getpixel((x,y))[3]) and any(empty(x+i,y+j) for i,j in ((1,0),(-1,0),(0,1),(0,-1))):
                img.putpixel((x,y),(42,26,20,255))
    return img.crop(img.getbbox())


PALE = (255, 242, 218, 255)  # flat fill left where the grazing sheep's neck was recomposed
FLEECE = (246, 238, 227, 255)


# Shading and outline of the same recomposed neck, mapped to the idle sheep's own colours.
OFF_IDLE = {
    (227, 182, 128, 255): (234, 194, 143, 255),
    (244, 211, 166, 255): (234, 194, 143, 255),
    (64, 33, 39, 255): (59, 6, 16, 255),
}


def patch_sheep_fleece(act: Image.Image) -> Image.Image:
    """Give the flat patch the fleece texture found 16 px further back on the same sheep."""
    out = act.copy()
    wool = {FLEECE, (246, 239, 228, 255), (234, 194, 143, 255)}
    for y in range(act.height):
        for x in range(act.width):
            if act.getpixel((x, y)) == PALE:
                src = act.getpixel((x - 16, y))
                out.putpixel((x, y), src if src in wool else FLEECE)
            elif act.getpixel((x, y)) in OFF_IDLE:
                out.putpixel((x, y), OFF_IDLE[act.getpixel((x, y))])
    return out
