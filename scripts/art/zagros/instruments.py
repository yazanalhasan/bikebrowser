"""Native-pixel instrument face and matching equipment buttons, no lettering."""
from pathlib import Path
from math import sin,cos,radians
from PIL import Image, ImageDraw

OUT=Path(__file__).resolve().parents[3]/'public/game/zagros'
ink='#2a1a14'
dark='#253249'
brass='#e19c42'
gold='#ffce69'
paper='#fff3c7'
silver='#aac0c4'
aqua='#4de1d1'


def gauge(state,angle):
    im=Image.new('RGBA',(128,80))
    d=ImageDraw.Draw(im)
    def tip(a,r):
        return (round(64+cos(radians(a))*r),round(64+sin(radians(a))*r))
    for rad,col in [(63,ink),(61,brass),(59,gold),(56,ink),(54,dark)]:
        d.pieslice((64-rad,64-rad,64+rad,64+rad),180,360,col)
        d.rectangle((64-rad,63,64+rad,66+(rad-54)),col)
    for start,end,c in [(185,239,'#56baff'),(244,296,'#87dc85'),(301,355,'#ff7452')]:
        d.arc((14,14,114,114),start,end,c,10)
    for a in range(190,351,10):
        d.line((tip(a,39),tip(a,34 if a%20 else 36)),paper,2)
    for a in range(0,180,60):
        x,y=round(cos(radians(a))*6),round(sin(radians(a))*6)
        d.line((38-x,50-y,38+x,50+y),'#9deaff',2)
    if state != '_optimal':
        d.line([(58,38),(62,42),(70,34)],'#aceaa3',3)
    d.polygon([(83,54),(83,49),(87,44),(87,49),(92,41),(96,50),(95,54),(90,57)],'#ff7854')
    d.polygon([(87,54),(91,48),(92,55)],gold)
    if angle is not None:
        d.polygon([tip(angle,48),tip(angle+90,4),tip(angle+180,6),tip(angle-90,4)],ink)
        d.line((tip(angle,46),(64,64)),'#fffdf0',3)
    for r,c in [(7,ink),(5,brass),(3,paper)]:
        d.ellipse((64-r,64-r,64+r,64+r),c)
    if state == '_optimal':
        d.ellipse((54,52,74,72),ink)
        d.line([(58,61),(62,66),(70,57)],'#aceaa3',3)
    for x in (8,120):
        d.ellipse((x-2,66,x+2,70),ink)
        d.point((x,67),paper)
    im.save(OUT/('temperature_gauge'+state+'.png'))


def icon(part):
    im=Image.new('RGBA',(48,48))
    d=ImageDraw.Draw(im)
    def box(rect,c,r=2):
        d.rounded_rectangle(rect,r,c,ink,2)
    def disc(r,c):
        d.ellipse((24-r,24-r,24+r,24+r),c,ink,2)
    if part=='cooling_system':
        box((3,3,44,44),'#148c99',5)
        disc(18,dark)
        for a in range(0,360,72):
            def pos(u,v):
                return round(24+u*cos(radians(a))-v*sin(radians(a))),round(24+u*sin(radians(a))+v*cos(radians(a)))
            d.polygon([pos(2,0),pos(10,-7),pos(14,-5),pos(15,1),pos(7,2)],aqua)
        disc(5,gold)
        for x in (7,40):
            for y in (7,40):
                d.rectangle((x-1,y-1,x+1,y+1),paper)
    elif part=='sand_tires':
        disc(20,dark)
        for a in range(0,360,20):
            def p(t,r):
                return round(24+r*cos(radians(t))),round(24+r*sin(radians(t)))
            d.polygon([p(a,17),p(a,22),p(a+12,22),p(a+12,17)],'#61594e',ink)
        disc(13,brass)
        disc(10,gold)
        disc(5,dark)
        for a in range(0,360,60):
            x,y=p(a,7)
            d.rectangle((x-1,y-1,x+1,y+1),ink)
    elif part=='water_tank':
        box((17,2,30,9),paper)
        box((8,7,39,45),'#178cca',5)
        for y in (12,36):
            box((6,y,41,y+5),silver)
        d.polygon([(24,18),(18,26),(18,30),(21,33),(27,33),(30,30),(30,26)],'#aaf6ff')
        d.line((21,27,21,30),paper,2)
    else:
        box((5,12,42,32),'#df5635',5)
        box((6,9,41,17),'#ff8741',4)
        for x in (11,31):
            box((x,8,x+5,31),gold)
            box((x,32,x+5,41),silver)
        box((2,29,45,35),silver)
        for x in (3,22,41):
            box((x,23,x+3,33),dark)
    im.save(OUT/('desert_'+part+'.png'))


if __name__=='__main__':
    for state,a in [('',None),('_cold',212),('_optimal',270),('_hot',328)]:
        gauge(state,a)
    for part in ['cooling_system','sand_tires','water_tank','roof_rack']:
        icon(part)
