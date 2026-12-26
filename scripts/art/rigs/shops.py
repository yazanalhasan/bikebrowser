"""Draw eight workshop backplates: one room per region, three blank benches.

The benches stay at x 80, 240 and 400 so the stations line up in every room.
The wall, the openings, the roof, the floor and the dressing differ per room.
restyle.py adds the Act 1 surface texture afterwards.
"""
from pathlib import Path
from random import Random
from PIL import Image, ImageDraw
from math import sin

out=Path(__file__).resolve().parents[3]/'public/game/rigs'
shops=['bicycle','ebike','motorcycle','car','dhow','motorboat','airplane','spaceship']
colors=[
    ('#386c60','#68ad91','#70cbea','#ffd48a','#76aa61'),
    ('#5f5450','#9a8878','#67a3d6','#ffe1a6','#ab7750'),
    ('#6b4a32','#a77b4e','#93d0db','#ffdfa0','#c6ac54'),
    ('#964939','#e19145','#e9956b','#ffe8a1','#fff1cc'),
    ('#6a4a34','#a5794f','#66bbe6','#ffda9b','#3498ad'),
    ('#126562','#54c9ae','#61d4e3','#fff7be','#18779e'),
    ('#4a5966','#8799a6','#85b3cb','#eef6cc','#7eab72'),
    ('#364369','#596d95','#142037','#44356d','#788aaa')]
ink,brass,glow,wood,white='#2e2130','#d78440','#ffd77c','#8e4732','#fff5da'


def draw(i,key):
    dark,trim,sky,sun,land=colors[i]
    rng=Random(477+i)

    # The view outside is painted once, then shown through this room's openings.
    view=Image.new('RGB',(480,270),sky)
    v=ImageDraw.Draw(view)
    if i==7:
        for _ in range(220):
            x,y=rng.randrange(480),rng.randrange(8,96)
            v.rectangle((x,y,x,y),white)
        v.ellipse((214,30,266,82),'#699fff')
        v.ellipse((226,26,272,72),sky)
        v.arc((196,46,284,66),10,170,'#c9b4ff',2)
    else:
        for _ in range(10):
            x,y=rng.randrange(438),rng.randrange(24,56)
            v.rectangle((x,y,x+rng.randrange(8,50),y+1),sun)
        v.ellipse((356,24,382,50),sun)
        for x in range(-40,540,60):
            h=rng.randrange(34,62) if i in (1,6) else rng.randrange(8,30)
            v.polygon([(x-50,85),(x,85-h),(x+61,85)],'#7d9bb0' if i in (1,6) else '#6f9a8c')
            v.polygon([(x,85-h),(x+61,85),(x+12,80)],'#5b7890' if i in (1,6) else '#55806f')
            if i in (1,6):
                v.polygon([(x,85-h),(x+17,99-h),(x+5,95-h),(x-1,100-h),(x-15,99-h)],white)
        for x in range(480):
            top=68 if i in (3,4,5) else int(70+6*sin(x/36))
            v.line((x,top,x,100),land)
        for _ in range(90):
            x,y=rng.randrange(475),rng.randrange(74,94)
            v.rectangle((x,y,x+rng.randrange(2,15),y),sun)
    if i in (4,5):
        for x in (96,232,404):
            v.polygon([(x-16,80),(x+17,80),(x+10,86),(x-8,86)],wood)
            v.polygon([(x,52),(x,77),(x-16,77)],white)
            v.line((x,52,x,80),ink,2)
    if i==0:
        for x in (48,190,430):
            v.rectangle((x,58,x+5,92),wood)
            for dx,dy,r in [(-7,58,10),(9,62,9),(1,49,11)]:
                v.ellipse((x+dx-r,dy-r,x+dx+r,dy+r),'#518150','#3c6340')
    if i==3:
        for x in (60,210,372):
            v.rectangle((x,70,x+52,80),'#3f8c9c',ink)
            v.polygon([(x+9,70),(x+16,62),(x+33,62),(x+43,70)],'#8fd0d8',ink)
            v.line((x+25,62,x+25,70),ink)
            for u in (x+8,x+38): v.ellipse((u,76,u+10,86),ink)

    img=Image.new('RGB',(480,270),dark)
    d=ImageDraw.Draw(img)
    def box(x,y,w,h,c,edge=None):
        d.rectangle((x,y,x+w-1,y+h-1),c,edge)
    def bolt(x,y):
        box(x-2,y-2,5,5,ink)
        box(x-1,y-1,3,3,'#889497')
        box(x-1,y-1,2,1,white)
    def window(shape,*xy,radius=0,frame=brass):
        mask=Image.new('L',(480,270),0)
        m=ImageDraw.Draw(mask)
        if shape=='oval': m.ellipse(xy,255)
        elif shape=='poly': m.polygon(list(xy),255)
        else: m.rounded_rectangle(xy,radius,255)
        img.paste(view,(0,0),mask)
        if shape=='oval':
            d.ellipse(xy,None,ink,6); d.ellipse(xy,None,frame,3)
        elif shape=='poly':
            d.line(list(xy)+[xy[0]],ink,6); d.line(list(xy)+[xy[0]],frame,3)
        else:
            d.rounded_rectangle(xy,radius,None,ink,6); d.rounded_rectangle(xy,radius,None,frame,3)

    # Wall material.
    if i in (0,4,5):  # planks
        for x in range(0,480,20):
            box(x,0,19,223,trim,ink)
            box(x+2,0,15,223,dark)
    elif i in (1,3):  # stone blocks in the Andes, painted brick on the salt flat
        h,w=(16,34) if i==1 else (10,26)
        for row,y in enumerate(range(0,223,h)):
            for x in range(-(row%2)*w//2,480,w):
                box(x,y,w,h,trim if rng.random()<.3 else dark,ink)
    elif i==2:  # felt and lattice of a steppe workshop
        box(0,0,480,223,'#c8b291')
        for x in range(-224,480,28):
            d.line((x,0,x+223,223),dark,3)
            d.line((x+223,0,x,223),dark,3)
    elif i==6:  # corrugated hangar sheet
        for x in range(0,480,8):
            box(x,0,4,223,trim)
            box(x+4,0,4,223,dark)
    else:  # hull panels
        for y in range(0,223,44):
            for x in range(0,480,60):
                box(x,y,60,44,dark,ink)
                for u,w2 in ((5,5),(53,5),(5,37),(53,37)): box(x+u,y+w2,2,2,trim)

    # Openings.
    if i==0:     # wide garage window with glazing bars
        window('rect',24,22,455,92,radius=3)
        for x in (132,240,348): box(x-2,24,4,67,ink)
    elif i==1:   # three stone arches
        for x in (80,240,400): window('rect',x-58,20,x+58,96,radius=34,frame='#c9b49a')
    elif i==2:   # one low door flap in the middle and two small windows
        window('poly',(176,96),(196,26),(284,26),(304,96),frame='#b5482f')
        for x in (80,400): window('rect',x-36,40,x+36,84,radius=4,frame='#b5482f')
    elif i==3:   # raised roll-up door
        window('rect',56,34,423,96,frame='#d9d2c4')
        for y in range(14,34,5): box(56,y,368,4,'#c9c2b4',ink)
    elif i==4:   # open boatshed, leaning posts and a tarred beam
        window('poly',(20,96),(34,24),(446,24),(460,96),frame=wood)
        for x in (157,317): d.line((x-8,96,x+8,24),ink,9); d.line((x-8,96,x+8,24),wood,5)
    elif i==5:   # dock: open rail under a striped awning
        window('rect',0,34,479,94,frame=white)
        for x in range(0,480,32):
            d.polygon([(x,14),(x+16,14),(x+16,32),(x+8,38),(x,32)],'#e8604a',ink)
            d.polygon([(x+16,14),(x+32,14),(x+32,32),(x+24,38),(x+16,32)],white,ink)
        box(0,76,480,4,white)
        for x in range(12,480,40): box(x,76,4,19,white,ink)
    elif i==6:   # one great hangar mouth under an arched roof
        window('rect',40,20,439,97,radius=72,frame='#d8dde0')
        for x in range(60,440,76): d.line((240,4,x,22),ink,3)
    else:        # three portholes, the planet whole in the middle one
        window('oval',34,24,126,94,frame='#8fa3c8')
        window('oval',180,8,300,100,frame='#8fa3c8')
        window('oval',354,24,446,94,frame='#8fa3c8')

    # Floor.
    box(0,215,480,55,ink)
    if i in (1,3,6):   # slabs and concrete
        for row,y in enumerate(range(223,270,16)):
            for x in range(-(row%2)*30,480,60):
                box(x,y,59,15,{1:'#8d7a68',3:'#b9a58c',6:'#6f7a80'}[i],ink)
        if i==6: d.line((0,250,479,250),'#ffcf4a',4)
    elif i==2:         # woven rug
        box(0,223,480,47,'#8f3b2e')
        for x in range(0,480,24):
            d.polygon([(x,246),(x+12,234),(x+24,246),(x+12,258)],'#d9a24a',ink)
        for y in (226,265): box(0,y,480,3,'#e9d6b0')
    elif i==7:         # deck grating
        box(0,223,480,47,'#283252')
        for x in range(0,480,12):
            for y in range(226,270,9): box(x,y,9,6,'#4a5a82')
    else:              # boards
        for y in range(223,270,9):
            box(0,y,480,9,wood,ink)
            box(0,y+1,480,1,brass)
            for x in range((y%2)*40,480,82): box(x,y,1,8,ink)

    top={1:'#b9a58c',2:'#d9a866',3:'#cfd3d6',6:'#cfd3d6',7:'#aeb9d6'}.get(i,'#ffc779')
    board={1:'#c2a27e',2:'#9c6a40',3:'#d8c3a0',6:'#aab4b9',7:'#66779f'}.get(i,'#d19a66')
    for x in (80,240,400):
        box(x-64,102,128,84,ink)
        box(x-61,105,122,79,board)
        if i==4:       # slatted timber rack
            for y in range(110,182,12): box(x-60,y,120,2,wood)
        elif i==2:     # hung cloth with a stitched border
            d.rectangle((x-56,109,x+55,179),None,'#e9d6b0')
        else:          # pegboard
            for u in range(x-54,x+56,9):
                for y in range(111,178,9): box(u,y,2,2,ink if i==7 else '#8a6a58')
        for u in (-62,62):
            for y in (105,179): bolt(x+u,y)
        for u in (-52,51):
            box(x+u-2,119,5,25,ink)
            box(x+u-1,120,3,14,'#ced3bc')
            box(x+u-3,134,7,13,trim if u>0 else '#d84930',ink)
        # A lamp that suits the room.
        for u in (-13,13): box(x+u,0,2,14,ink)
        if i in (2,4):   # hanging lanterns
            box(x-1,0,2,16,ink)
            d.rounded_rectangle((x-9,14,x+9,34),6,glow,ink,2)
            box(x-10,12,21,4,brass,ink)
        elif i==7:       # light strip
            box(x-34,4,69,8,'#c6f3ff',ink)
        else:
            d.polygon([(x-20,10),(x+20,10),(x+28,20),(x-28,20)],brass,ink)
            box(x-24,21,48,3,glow)
        for u in (-55,48):
            box(x+u,199,10,48,ink)
            box(x+u+1,200,6,45,'#7d868c' if i in (3,6,7) else wood)
        box(x-61,197,122,36,ink)
        for u in (-58,1):
            box(x+u,200,57,28,dark)
            box(x+u,200,57,3,trim)
            box(x+u+19,208,19,6,ink)
            box(x+u+20,209,17,2,glow)
        d.polygon([(x-64,173),(x+64,173),(x+72,191),(x-72,191)],top,ink)
        box(x-72,191,145,10,wood if i not in (3,6,7) else '#59636b',ink)
        box(x-71,192,143,3,brass if i not in (3,6,7) else '#d9dee2')
        for u in (-65,65): bolt(x+u,196)

    # Dressing in the gaps between benches.
    for x in (160,320):
        if i==0:       # spare wheel
            d.ellipse((x-13,112,x+13,138),None,ink,4); d.line((x-11,125,x+11,125),white); d.line((x,114,x,136),white)
        elif i==1:     # charger with cable
            box(x-9,120,18,26,'#2f4a52',ink); box(x-5,126,10,3,'#4de8c9'); d.arc((x-10,140,x+10,170),0,180,ink,3)
        elif i==2:     # saddle blanket
            box(x-10,108,20,44,'#b5482f',ink)
            for y in range(114,150,9): box(x-10,y,20,3,'#e9d6b0')
        elif i==3:     # stacked tyres
            for y in (196,208,220): d.rounded_rectangle((x-13,y,x+13,y+13),5,'#2a303b',ink)
        elif i==4:     # coiled rope
            for r in (13,9,5): d.ellipse((x-r,132-r,x+r,132+r),None,'#d9b375',3)
        elif i==5:     # life ring
            d.ellipse((x-13,112,x+13,138),None,white,7); d.arc((x-13,112,x+13,138),20,80,'#e8604a',7); d.arc((x-13,112,x+13,138),200,260,'#e8604a',7)
        elif i==6:     # spare propeller blade on a hook
            d.ellipse((x-5,108,x+5,156),wood,ink); box(x-4,129,8,8,'#cfd3d6',ink)
        else:          # air tank
            d.rounded_rectangle((x-9,108,x+9,160),8,'#dfe6f2',ink,2); box(x-9,126,18,6,'#4de8c9',ink)
    img.resize((1920,1080),Image.Resampling.NEAREST).save(out/('workshop_'+key+'.png'))


if __name__=='__main__':
    for i,key in enumerate(shops): draw(i,key)
