"""Four original pixel landscapes, drawn in depth order on a 480 x 270 grid."""
from math import sin, cos
from pathlib import Path
from random import Random
from PIL import Image, ImageDraw, ImageColor

OUT = Path(__file__).resolve().parents[3] / 'public/game/zagros'


def mix(a,b,t):
    return tuple(round(x+(y-x)*min(1,max(0,t))) for x,y in
                 zip(a if isinstance(a,tuple) else ImageColor.getrgb(a),ImageColor.getrgb(b)))


def landscape(kind,seed):
    rng=Random(seed)
    rand,choice=rng.randint,rng.choice
    im=Image.new('RGB',(480,270))
    d=ImageDraw.Draw(im)
    salt=kind=='salt_desert'
    steep=kind=='steep_road'
    high=kind=='mountain_pass'
    gravel=kind=='gravel_road'
    zenith,horizon,light,far,mid,shadow,deep,earth,track,edge=('#15789b #ffedbc #ffdda2 #d59d92 #ac706e #734d66 #433f55 #efd9b7 #ffd893 #bb7755' if salt else
        '#4e5186 #ffba6c #ffa251 #cb7170 #aa4552 #75354d #412845 #c76640 #f9ac57 #ae492e' if steep else
        '#254e81 #afedee #eefaff #84abc9 #577caa #354970 #202c4c #70939c #a9adab #546177' if high else
        '#2e88ad #fce3a1 #ffcf79 #c09d93 #a97466 #714448 #423042 #d58a53 #e0ac76 #925446').split()
    d.rectangle((0,145,479,269),shadow)
    for y in range(155):
        d.line((0,y,480,y),mix(zenith,horizon,(y//4*4/140)**.82))
    sunx,suny,r=(340,57,22) if salt else (110,93,34) if steep else (235,48,14) if high else (370,55,19)
    for j in range(r+11,r,-1):
        d.ellipse((sunx-j,suny-j,sunx+j,suny+j),mix(zenith,horizon,suny/140+.37*(1-(j-r)/12)))
    d.ellipse((sunx-r,suny-r,sunx+r,suny+r),'#fff7cd')
    for i in range(15):
        x,y=rand(-40,469),rand(16,108)
        w=rand(9,36)
        col=mix(horizon,'#fff5d5',choice([.24,.65,.86]))
        for j in range(5):
            t=rand(-w,w)
            u=rand(2,10)
            d.ellipse((x+t-u,y-u,x+t+u,y+1),col)
        d.rectangle((x-w-9,y,x+w+12,y+2),col)
        d.line((x-w-4,y+3,x+w+1,y+3),light)
        d.line((x-w-22,y+5,x+w-8,y+5),col)
    for x,y,w in [(275,48,5),(289,42,3),(301,49,3)]:
        d.line([(x-w,y-2),(x,y),(x+w,y-2)],shadow)
    # The two sides of each folded ridge share a crest, with broken light
    # planes on the west face and narrow strata just below the crest.
    def mountains(peaks,base,lit,dark,snow=False):
        for x,y,w in peaks:
            profile=[]
            for a in range(-w,w+1):
                f=abs(a/w)
                z=round(y+(base-y)*f**.88+(2*sin(a*.34)+4*sin(a*.13)+rand(-1,1))*(1-f))
                profile.append((x+a,z))
            d.polygon(profile+[(x+w,base+4),(x-w,base+4)],dark)
            ridge=[(x+int(w*.21*sin(j*.7)-w*j*.025),int(y+(base-y)*j/10)) for j in range(11)]
            d.polygon(profile[:w+1]+ridge+[(x-w,base)],lit)
            for j in range(25):
                a=rand(-w+2,w-3)
                xx,yy=profile[a+w]
                dx=rand(4,19)*(-1 if a<0 else 1)
                d.polygon([(xx,yy),(xx+3,yy+3),(xx+dx,min(base,yy+rand(6,30)))],
                          mix(lit,dark,choice([.22,.51,.77])))
            if snow:
                n=int(.37*w)
                crest=profile[w-n:w+n+1]
                skirt=[(u,v+int((1-abs(u-x)/n)*rand(8,25))) for u,v in crest]
                d.polygon(crest+skirt[::-1],'#e8f5fb')
                for u,v in skirt[::3]:
                    d.line((u,v,u-4,v+7),'#b9d4e9')
    mountains([(i,rand(64,103) if not high else rand(35,86),rand(57,119))
               for i in range(-20,580,61)],149,mix(far,horizon,.36),far,high)
    if high:
        mountains([(75,11,140),(340,37,129),(440,9,122)],166,mid,shadow,True)
    elif salt:
        mountains([(0,72,128),(111,109,94),(388,96,115),(484,80,91)],148,light,mid)
    elif steep:
        mountains([(0,72,129),(178,116,108),(361,53,124),(471,33,120)],166,mid,shadow)
    else:
        mountains([(20,67,131),(150,113,96),(281,103,107),(462,68,125)],154,mid,shadow)
    # Tilted folds descend toward the valley. Break the crest with ledges
    # and scree, and keep shadow planes continuous down to the talus.
    def spur(x,y,w,h,side):
        def point(u,v):
            return x+round(side*w*u),y+round(h*v)
        def face(points,c):
            d.polygon([point(u,v) for u,v in points],c)
        crest=[(-.32,.37),(-.11,.08),(0,0),(.13,.03),(.22,.16),(.34,.22),
               (.43,.39),(.6,.47),(.68,.64),(.86,.75),(1,.95)]
        face(crest+[(1.05,1.17),(-.55,1.17)],shadow)
        face(crest+[(.89,.98),(.62,.82),(.46,.7),(.35,.58),(.12,.36),(-.21,.21)],mid)
        face([(-.1,.1),(.08,.05),(.22,.19),(.32,.24),(.41,.39),(.2,.26)],
             mix(mid,light,.58))
        face([(.15,.33),(.47,.65),(.72,.85),(.44,.77)],mix(shadow,mid,.52))
        face([(-.2,.27),(.11,.48),(.23,.71),(.43,.88),(.02,.67)],deep)
        face([(.47,.45),(.62,.55),(.7,.69),(.54,.57)],mix(mid,light,.55))
        for u,v in [(-.14,.25),(.16,.47),(.27,.64),(.42,.73),(.58,.8)]:
            coords=[point(u+i*.04,v+i*.036+.014*sin(i)) for i in range(rand(3,7))]
            d.line(coords,mix(light,mid,.62),rand(1,2))
        if high:
            face(crest[1:6]+[(.23,.2),(.12,.14),(.06,.18),(-.08,.1)],light)
        for _ in range(54):
            u=rand(-25,96)/100
            xx,yy=point(u,.74+max(0,u)*.25+rand(0,23)/100)
            k=rand(2,9)
            d.polygon([(xx-k,yy),(xx-k//3,yy-k),(xx+2,yy-k+1),(xx+k,yy)],
                      choice([shadow,mid,deep]))
            d.line((xx-k,yy,xx-k//3,yy-k),mix(light,mid,.47))
    if gravel:
        spur(22,78,125,85,1)
        spur(448,69,151,98,-1)
        spur(485,104,93,68,-1)
    if high:
        spur(3,69,109,102,1)
        spur(469,60,113,115,-1)
    # The foreground ribbon follows a consistent driving line. Terrain
    # texture and shoulder props grow with depth towards the camera.
    def floor(x):
        if steep: return round(196-.247*x+6*sin(x/83))
        return (145 if salt else 162 if high else 155)+round(3*sin(x/53))
    def road(x):
        if steep: return 242-.257*x+5*sin(x/88)
        return 211+9*sin(x/94+.7) if high else 214+5*cos(x/86)
    for x in range(480):
        y=floor(x)
        d.line((x,y,x,269),earth)
        d.line((x,y,x,y+3),light if not high else '#dbefff')
        for j in range(6):
            yy=y+rand(4,78)
            d.line((x,yy,x+rand(1,10),yy),mix(earth,light,.39))
    if salt:
        for y in range(148,270,7):
            for x in range(-20,501,29):
                u=x+rand(-3,4)+(14 if y%2 else 0)
                v=y+rand(0,2)
                d.polygon([(u-15,v),(u-6,v-4),(u+8,v-4),(u+15,v),(u+7,v+4),(u-9,v+4)],
                          choice(['#fff9db','#ffeec9','#ecf5ef','#fffefa','#f8e6cf']))
    for x in range(480):
        y=round(road(x))
        half=round(39-.045*x) if steep else 31
        for j in range(-half-4,half+5):
            if abs(j)>half+rand(-2,2): c=edge
            elif abs(j)>=half-2: c=light
            elif abs(abs(j)-half*.58)<2: c=mix(track,edge,.32)
            else: c=track
            d.point((x,y+j),c)
    for i in range(1900 if gravel else 730):
        x=rand(0,479)
        y=round(road(x))+rand(-24,24)
        w=rand(1,4 if gravel else 8)
        d.line((x,y,x+w,y-(1 if steep else 0)),mix(track,choice([edge,light,'#fff8c7']),.42))
        if gravel and i%6==0:
            d.line((x,y+1,x+w-1,y+1),edge)
    def rock(x,y,w):
        a=rand(3,7)*w//10
        d.ellipse((x-w,y-2,x+2*w,y+2),edge)
        d.polygon([(x-w,y),(x-w//2,y-a),(x+w//3,y-a-1),(x+w,y-1),(x+w//2,y+1)],shadow)
        d.polygon([(x-w,y),(x-w//2,y-a),(x+w//3,y-a-1),(x,y-2)],mid)
        d.line((x-w//2,y-a,x+w//3,y-a-1),light,2)
    for i in range(84 if not salt else 12):
        x=rand(0,479)
        y=round(road(x))-rand(32,47)
        if y>=floor(x):
            rock(x,y,rand(2,10))
    for x in range(18,480,83 if not steep else 57):
        y=round(road(x)-(41-.045*x if steep else 32))
        d.rectangle((x-2,y-15,x+2,y),deep)
        d.rectangle((x-1,y-14,x+1,y-5),'#fff2c8')
        d.rectangle((x-1,y-10,x+1,y-8),'#e66332')
        d.line((x,y,x+9,y+1),edge)
    if high:
        for x in [12,30,55,79,128,360,381,393,430,461]:
            y=round(road(x)-34)
            h=rand(22,63)
            d.rectangle((x-2,y-h,x+2,y),deep)
            for j in range(3):
                z=y-h+j*h//5
                w=h//7+2*j
                d.polygon([(x,z),(x-w,z+h//3),(x+w,z+h//3)],deep)
                d.polygon([(x,z),(x-w,z+h//3),(x-1,z+h//4)],'#477780')
                d.line((x,z,x-w,z+h//3),'#e8fcff',2)
    for i in range(42):
        x=rand(0,479)
        y=round(road(x))+rand(38,83)
        if y>283: continue
        if not salt or i%6==0: rock(x,y,rand(4,22))
        if gravel or steep:
            for j in range(9):
                dx=rand(-9,9)
                d.line((x,y,x+dx,y-rand(4,16)),choice(['#565333','#827434','#c29d44']),2)
    im.resize((1920,1080),Image.Resampling.NEAREST).save(OUT/(kind+'.png'))


if __name__=='__main__':
    for seed,name in enumerate(['salt_desert','steep_road','gravel_road','mountain_pass']):
        landscape(name,4770+seed)
