"""Original illustrated lab gallery, card 626. All coordinates in native pixels."""
import math
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[3]
RNG = Random(626)
INK, DARK, GOLD, BRASS, WHITE = '#332019', '#214148', '#ffc856', '#b66730', '#fff2c4'
MINT, TEAL, JADE = '#99f1ce', '#399d91', '#165860'
ROSE, PEACH, RUST = '#d9553e', '#ff9971', '#803934'
GRASS, LIME, STEM = '#71ad3d', '#ccdf58', '#306339'
OCEAN, SKY, ICE = '#286f92', '#54bed6', '#c6f9f3'


class Panel:
    def __init__(self, width=160, height=128):
        self.im = Image.new('RGBA', (width, height))
        self.d = ImageDraw.Draw(self.im)

    def rect(self, x,y,w,h,c,border=None,r=0):
        self.d.rounded_rectangle((x,y,x+w-1,y+h-1), radius=r, fill=c, outline=border)

    def dot(self, x,y,rx,ry,c,border=None):
        self.d.ellipse((x-rx,y-ry,x+rx,y+ry), fill=c, outline=border)

    def line(self, points, c, w=1):
        self.d.line(points, c, w, joint='curve')

    def gem(self, x,y,r,c,shine):
        self.dot(x,y,r,r,c,INK)
        self.dot(x-r//3,y-r//3,r//2,r//2,shine)
        self.dot(x-r//3,y-r//3,1,1,WHITE)

    def export(self, folder, name, backdrop=False):
        image=self.im.crop(self.im.getbbox())
        if backdrop:
            image=image.convert('RGB').resize((1920,1080),Image.Resampling.NEAREST)
        dest=ROOT/'public/assets/game/act1'/folder/('lab_'+name+'.png')
        dest.parent.mkdir(parents=True,exist_ok=True)
        image.save(dest)

    def plant(self,x,y,size=1,red=False):
        green,mid,lit=(RUST,ROSE,PEACH) if red else (STEM,GRASS,LIME)
        self.line([(x,y),(x,y-size*23)],green,2*size)
        for i,(u,v) in enumerate([(-13,-10),(12,-12),(-10,-19),(10,-22),(0,-29)]):
            a,b=x+u*size,y+v*size
            w,h=(5,9) if not u else (8,5)
            self.line([(x,b+7*size),(a,b)],green,2*size)
            self.dot(a,b,w*size,h*size,green,INK)
            self.dot(a-size,b-size,w*size-2,h*size-2,mid)
            self.line([(a-w*size//2,b-size),(a,b-h*size//2),(a+w*size//2,b-h*size//2)],lit,size)
        self.rect(x-11*size,y,22*size,14*size,RUST,INK,3)
        self.rect(x-9*size,y+2,14*size,12*size-4,ROSE,None,2)
        self.rect(x-13*size,y-2,26*size,5*size,PEACH,INK,2)
        self.rect(x-8*size,y+4*size,3*size,6*size,PEACH)

    def plaque(self,x,y,w):
        self.rect(x,y,w,11,JADE,INK,3)
        self.rect(x+2,y+1,w-4,6,TEAL,None,2)
        self.line([(x+3,y+1),(x+w-4,y+1)],MINT)
        for a in (x+5,x+w-6):
            self.dot(a,y+5,2,2,GOLD,INK)

    def glass(self,x,y,w,h):
        self.rect(x,y,w,h,JADE,INK,10)
        self.rect(x+2,y+2,w-4,h-5,SKY,ICE,8)
        self.rect(x+5,y+5,w-10,h-10,OCEAN,DARK,6)
        self.rect(x+7,y+7,w-14,h//2,'#338fab',None,5)
        self.line([(x+8,y+17),(x+8,y+11),(x+12,y+8),(x+18,y+8)],ICE,2)
        self.line([(x+w-9,y+h-12),(x+w-9,y+h-21)],SKY,2)

    def lamp(self,x,y):
        self.rect(x-11,y-5,23,6,BRASS,INK,2)
        self.rect(x-8,y-6,16,3,GOLD,INK)
        for w,c in ((6,INK),(3,'#a6beb5')):
            self.line([(x,y-6),(x+6,y-30),(x-7,y-48)],c,w)
        self.gem(x+6,y-30,5,BRASS,GOLD)
        self.dot(x-14,y-44,6,7,WHITE,INK)
        self.d.polygon([(x-23,y-47),(x-15,y-56),(x-6,y-55),(x-3,y-42)],GOLD,INK)
        self.line([(x-17,y-51),(x-13,y-54),(x-8,y-53)],WHITE,2)

    def can(self,x,y):
        self.dot(x+10,y-12,9,9,TEAL,INK)
        self.dot(x+10,y-12,5,5,WHITE,INK)
        self.d.polygon([(x,y-12),(x-20,y-21),(x-22,y-17),(x-8,y-3)],TEAL,INK)
        self.line([(x-25,y-17),(x-19,y-24)],INK,5)
        self.line([(x-25,y-17),(x-19,y-24)],GOLD,3)
        self.rect(x-12,y-20,24,21,JADE,INK,3)
        self.rect(x-10,y-18,16,16,TEAL,None,2)
        self.rect(x-12,y-21,24,5,MINT,INK,2)
        self.rect(x-8,y-15,3,10,MINT)

    def bottle(self,x,y):
        self.rect(x-10,y-23,21,24,BRASS,INK,4)
        self.rect(x-8,y-21,14,18,GOLD,None,3)
        self.rect(x-6,y-29,13,8,TEAL,INK,2)
        self.rect(x-8,y-31,17,6,MINT,INK,2)
        self.rect(x-9,y-16,19,11,WHITE,INK)
        self.dot(x,y-11,4,3,GRASS,STEM)

    def dial(self,x,y,colour):
        self.dot(x,y,10,10,BRASS,INK)
        self.dot(x,y,8,8,WHITE,INK)
        self.d.arc((x-6,y-6,x+6,y+6),180,340,colour,width=2)
        self.line([(x,y+2),(x+3,y-4)],DARK,2)
        self.dot(x,y+2,2,2,INK)

    def desk(self):
        for x in (12,124):
            self.rect(x,95,24,31,'#774137',INK,2)
            self.rect(x+2,100,6,23,'#bd6a39')
            self.rect(x+9,108,12,10,'#503538',INK)
        self.rect(30,100,99,18,'#804139',INK,2)
        for x in (38,81):
            self.rect(x,101,40,14,'#cf7837',INK,2)
            self.rect(x+13,105,14,5,GOLD,INK,2)
        self.rect(3,84,153,19,'#924932',INK,4)
        self.rect(4,85,151,12,'#efaf51','#693634',3)
        for i in range(36):
            x,y=RNG.randint(9,141),RNG.randint(87,94)
            self.line([(x,y),(x+RNG.randint(1,8),y)],'#d48643')
        self.line([(6,97),(152,97)],WHITE)
        self.dot(78,90,61,4,'#ae6338')

def module(i):
    p=Panel()
    p.desk()
    if i==0:
        # Keep the crown clear of the top edge without moving the desk baseline.
        larger = Panel(160,144)
        larger.im.paste(p.im, (0,16))
        p = larger
        p.can(37,107)
        p.plant(80,78,2)
        p.lamp(134,104)
        p.bottle(114,109)
    elif i==1:
        p.glass(25,8,111,80)
        p.dot(71,47,32,32,BRASS,INK)
        p.dot(71,47,30,30,GOLD,WHITE)
        p.dot(71,47,27,27,'#123455',INK)
        for x,y in [(55,37),(75,28),(88,54),(73,68),(80,31),(52,58)]:
            p.dot(x,y,1,1,ICE)
        for x,y,r,col in [(64,47,10,MINT),(80,39,6,PEACH),(80,57,7,LIME)]:
            for a in range(0,360,45):
                dx=round(math.sin(math.radians(a))*(r+2))
                dy=round(math.cos(math.radians(a))*(r+2))
                p.dot(x+dx,y+dy,1,1,col)
            p.gem(x,y,r,col,ICE)
            p.dot(x+2,y+2,2,2,TEAL)
        p.plaque(21,81,118)
        for y,c in [(24,PEACH),(47,TEAL),(70,OCEAN)]:
            p.dial(116,y,c)
        p.rect(25,25,9,42,JADE,INK,3)
        p.rect(27,29,5,34,ICE,SKY,2)
    elif i==2:
        p.glass(19,15,122,76)
        pts=[(32,48),(42,34),(57,30),(71,38),(83,54),(95,67),(111,63),(122,49),
             (111,35),(96,33),(85,43),(70,59),(55,69),(42,64),(32,48)]
        p.line(pts,INK,7)
        p.line(pts,WHITE,3)
        for j,(x,y) in enumerate(pts):
            p.gem(x,y,6,[ROSE,GOLD,MINT][j%3],WHITE)
        p.plaque(15,82,129)
    elif i==3:
        p.glass(23,8,112,81)
        p.dot(70,45,31,31,TEAL,INK)
        p.dot(70,45,28,28,ICE,MINT)
        p.dot(70,45,24,24,SKY,OCEAN)
        p.gem(65,41,10,JADE,MINT)
        for x,y in [(79,55),(59,57),(74,30),(85,44),(52,46)]:
            p.dot(x,y,3,2,WHITE,OCEAN)
        p.dial(116,34,GOLD)
        p.dial(116,61,TEAL)
        p.plaque(20,81,119)
    elif i==4:
        p.glass(22,10,115,80)
        for x in range(35,130,10):
            for y in [41,58]:
                p.line([(x-2,y),(x-2,50)],WHITE,2)
                p.line([(x+2,y),(x+2,50)],WHITE,2)
                p.gem(x,y,5,GOLD,WHITE)
        for x in [62,98]:
            p.rect(x-7,33,15,34,TEAL,INK,5)
            p.rect(x-2,33,5,34,JADE)
        for j,(x,y) in enumerate([(40,26),(51,22),(80,31),(62,51),(80,72),(104,72),(112,26)]):
            p.gem(x,y,4,PEACH if j%2 else MINT,WHITE)
        p.plaque(19,82,122)
    elif i==5:
        p.glass(16,10,129,80)
        p.rect(22,74,116,10,'#f8c472',BRASS,3)
        for x,y in [(64,24),(77,33),(112,38),(35,35),(110,54),(106,44)]:
            p.dot(x,y,2,2,OCEAN,ICE)
        for x,y,c in [(43,74,LIME),(66,76,ROSE),(90,75,PEACH),(124,75,MINT)]:
            h=43 if c==ROSE else 29
            for w,v in [(9,INK),(7,c),(2,WHITE)]:
                p.line([(x,y),(x,y-h)],v,w)
                for d in (1,-1):
                    z=y-h//2+d*5
                    p.line([(x,z+6),(x+9*d,z),(x+9*d,z-9)],v,w)
        p.plaque(13,82,134)
    elif i==6:
        p.glass(27,5,106,85)
        p.plant(72,65,1,True)
        for x,y,col in [(50,43,ROSE),(86,37,PEACH),(81,27,ROSE),(62,31,RUST)]:
            p.dot(x,y,7,10,col,INK)
            p.line([(x-2,y-6),(x-2,y+3)],WHITE)
        p.dial(112,24,TEAL)
        for y,c in [(48,GRASS),(58,PEACH),(68,GOLD)]:
            p.rect(101,y,20,6,INK)
            p.rect(102,y+1,14,4,c)
        p.plaque(23,82,114)
    else:
        # Single portal badge pointing to the existing capstone, no duplicate bench.
        p.glass(20,10,119,80)
        p.rect(27,17,105,63,'#172844',None,5)
        for j in range(44):
            x,y=RNG.randint(31,126),RNG.randint(21,76)
            p.dot(x,y,1,1,choice_colour(j))
        p.dot(72,48,24,24,JADE,INK)
        p.dot(68,45,20,20,TEAL)
        p.dot(63,39,12,11,MINT)
        p.line([(36,64),(94,40),(109,33)],GOLD,4)
        p.line([(106,43),(117,32),(106,21)],WHITE,4)
        p.plaque(16,82,127)
    p.export('props',['life_needs','alpine','folding','cell','membrane','reef','thin_air','capstone_link'][i])


def choice_colour(i):
    return (ICE,GOLD,WHITE,SKY)[i%4]


def room():
    p=Panel(480,270)
    p.rect(0,0,480,270,'#d09961')
    for y in range(0,148,16):
        for x in range(-18 if y%32==0 else 0,480,36):
            p.rect(x,y,35,15,'#ffd795' if RNG.random()<.5 else '#fbd18e','#efb875',2)
    for j,y in enumerate(range(130,270,16)):
        for x in range(-24 if j%2 else 0,480,48):
            p.rect(x,y,47,15,RNG.choice(['#e79764','#d67a57','#d08854']),'#925439',2)
            p.line([(x+2,y+1),(x+43,y+1)],'#f6b77a')
    p.rect(0,121,480,13,RUST,INK)
    p.rect(0,122,480,5,BRASS)
    p.rect(122,1,236,114,JADE,INK,18)
    p.rect(127,6,226,104,GOLD,INK,15)
    p.rect(130,9,220,97,SKY,INK,12)
    p.dot(280,36,17,17,'#ffe798')
    for x,y in [(172,35),(226,25),(314,47)]:
        for j in range(4):
            p.dot(x+7*j,y,9,4+j%3*3,ICE)
    for y,col in [(50,'#dd9769'),(68,'#bd674e'),(83,'#844842')]:
        pts=[(x,round(y+8+8*math.sin(x/17+y)+RNG.random()*2)) for x in range(131,349)]
        p.d.polygon(pts+[(347,101),(132,101)],col)
    for x in (158,212,265,321):
        p.rect(x,10,5,96,JADE,INK)
    p.rect(130,54,220,4,JADE,INK)
    p.rect(115,103,250,10,BRASS,INK,2)
    p.rect(117,104,246,4,GOLD)
    for x in (13,368):
        p.rect(x,5,98,110,'#894930',INK,4)
        p.rect(x+5,10,88,98,'#553137')
        for y in (56,105):
            for j in range(6):
                height=RNG.randint(19,34)
                a=x+9+j*7
                p.rect(a,y-height,7,height,RNG.choice([ROSE,BRASS,TEAL,GRASS]),INK)
                p.line([(a+1,y-6),(a+5,y-6)],GOLD)
            p.rect(x-2,y,102,7,BRASS,INK,2)
            p.rect(x,y+1,98,2,GOLD)
            if y==56:
                p.bottle(x+72,y-1)
            else:
                p.plant(x+72,y-14)
    p.rect(0,0,480,6,'#613c29',INK)
    p.rect(0,1,480,2,BRASS)
    p.rect(52,152,376,103,JADE,INK,12)
    for j,c in [(3,MINT),(6,'#46867d'),(10,'#e6ac70'),(13,'#367571')]:
        p.rect(52+j,152+j,376-2*j,103-2*j,c,None,8)
    for x in range(73,415,12):
        for y in (160,246):
            p.d.polygon([(x-4,y),(x,y-2),(x+4,y),(x,y+2)],GOLD)
    p.export('grounds','gallery',True)


if __name__=='__main__':
    room()
    for index in range(8):
        module(index)
    for name,draw in [('plant',lambda p:p.plant(65,80,2)),('lamp',lambda p:p.lamp(65,80)),
                      ('watering_can',lambda p:p.can(65,80)),('bottle',lambda p:p.bottle(65,80)),
                      ('dial',lambda p:p.dial(65,80,ROSE)),('desk',lambda p:p.desk())]:
        panel=Panel()
        draw(panel)
        panel.export('props',name)
    lock=Panel(48,48)
    lock.rect(11,3,26,33,BRASS,INK,12)
    lock.rect(16,8,16,26,(0,0,0,0),INK,8)
    lock.rect(5,19,38,27,BRASS,INK,5)
    lock.rect(7,20,34,21,GOLD,WHITE,4)
    lock.dot(24,29,4,4,INK)
    lock.rect(22,30,5,8,INK)
    lock.export('ui','locked')
