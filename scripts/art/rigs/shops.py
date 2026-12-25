"""Draw eight workshop backplates with blank benches and region views."""
from pathlib import Path
from random import Random
from PIL import Image, ImageDraw
from math import sin

out=Path(__file__).resolve().parents[3]/'public/game/rigs'
shops=['bicycle','ebike','motorcycle','car','dhow','motorboat','airplane','spaceship']
colors=[
    ('#386c60','#68ad91','#70cbea','#ffd48a','#76aa61'),
    ('#6d4050','#bd6545','#67a3d6','#ffe1a6','#ab7750'),
    ('#40555b','#84a199','#93d0db','#ffdfa0','#c6ac54'),
    ('#964939','#e19145','#e9956b','#ffe8a1','#fff1cc'),
    ('#175266','#3d99a5','#66bbe6','#ffda9b','#3498ad'),
    ('#126562','#54c9ae','#61d4e3','#fff7be','#18779e'),
    ('#345487','#7096b3','#85b3cb','#eef6cc','#7eab72'),
    ('#364369','#596d95','#142037','#44356d','#788aaa')]
ink,brass,glow,wood,white='#2e2130','#d78440','#ffd77c','#8e4732','#fff5da'


def draw(i,key):
    dark,trim,sky,sun,land=colors[i]
    img=Image.new('RGB',(480,270),dark)
    d=ImageDraw.Draw(img)
    rng=Random(477+i)
    def box(x,y,w,h,c,edge=None):
        d.rectangle((x,y,x+w-1,y+h-1),c,edge)
    def bolt(x,y):
        box(x-2,y-2,5,5,ink)
        box(x-1,y-1,3,3,'#889497')
        box(x-1,y-1,2,1,white)
    for x in range(0,480,20):
        box(x,0,19,223,trim,ink)
        box(x+2,0,15,223,dark)
    box(0,18,480,76,sky)
    for j in range(10):
        box(rng.randrange(438),rng.randrange(24,70),rng.randrange(8,50),2,sun)
    if i==7:
        for j in range(135):
            box(rng.randrange(480),rng.randrange(21,77),1,1,white)
        d.ellipse((306,20,364,78),'#699fff')
        d.ellipse((321,15,373,72),sky)
    else:
        d.ellipse((342,29,370,57),sun)
        for x in range(-40,490,60):
            h=rng.randrange(27,58) if i in (1,6) else rng.randrange(8,32)
            d.polygon([(x-50,85),(x,85-h),(x+61,85)],trim)
            d.polygon([(x,85-h),(x+61,85),(x+12,80)],dark)
            if i in (1,6):
                d.polygon([(x,85-h),(x+17,99-h),(x+5,95-h),(x-1,100-h),(x-15,99-h)],white)
    for x in range(480):
        y=72 if i in (3,4,5) else int(70+6*sin(x/36))
        d.line((x,y,x,94),land)
    for j in range(90):
        box(rng.randrange(475),rng.randrange(77,91),rng.randrange(2,15),1,sun if i!=7 else dark)
    if i in (4,5):
        for x in (140,292,391):
            d.polygon([(x-12,77),(x+13,77),(x+8,81),(x-6,81)],wood)
            d.polygon([(x,55),(x,75),(x-12,75)],white)
            d.line((x,55,x,77),ink,2)
    if i==0:
        for x in (26,64,133,291,412):
            box(x,60,5,29,wood)
            for dx,dy,r in [(-6,61,9),(8,64,8),(0,54,10)]:
                d.ellipse((x+dx-r,dy-r,x+dx+r,dy+r),'#518150',dark)
    for y in (13,91,215):
        box(0,y,480,10,ink)
        box(0,y+1,480,4,trim)
    box(0,0,480,14,ink)
    for x in (0,157,317,473):
        box(x,12,7,209,ink)
        box(x+2,13,3,206,brass)
    for y in range(223,270,9):
        box(0,y,480,9,wood,ink)
        box(0,y+1,480,1,brass)
        for x in range((y%2)*40,480,82):
            box(x,y,1,8,ink)
    for x in (80,240,400):
        box(x-64,102,128,84,ink)
        box(x-61,105,122,79,'#f1c481')
        box(x-60,106,120,77,'#d19a66')
        for u in range(x-54,x+56,9):
            for y in range(111,178,9):
                box(u,y,2,2,'#ad7654')
        for u in (-62,62):
            for y in (105,179): bolt(x+u,y)
        for u in (-52,51):
            box(x+u-2,119,5,25,ink)
            box(x+u-1,120,3,14,'#ced3bc')
            box(x+u-3,134,7,13,trim if u>0 else '#d84930',ink)
        # Hammered brass pendant and two suspension lines.
        for u in (-13,13): box(x+u,3,2,24,ink)
        d.polygon([(x-20,26),(x+20,26),(x+31,38),(x-31,38)],brass,ink)
        box(x-32,37,65,5,ink)
        box(x-26,38,52,3,glow)
        box(x-19,40,38,2,white)
        for u in (-55,48):
            box(x+u,199,10,48,ink)
            box(x+u+1,200,6,45,wood)
        box(x-61,197,122,36,ink)
        for u in (-58,1):
            box(x+u,200,57,28,dark)
            box(x+u,200,57,3,trim)
            box(x+u+19,208,19,6,ink)
            box(x+u+20,209,17,2,glow)
        d.polygon([(x-64,173),(x+64,173),(x+72,191),(x-72,191)],'#ffc779',ink)
        box(x-72,191,145,10,wood,ink)
        box(x-71,192,143,3,brass)
        for u in (-65,65): bolt(x+u,196)
    img.resize((1920,1080),Image.Resampling.NEAREST).save(out/('workshop_'+key+'.png'))


if __name__=='__main__':
    for i,key in enumerate(shops): draw(i,key)
