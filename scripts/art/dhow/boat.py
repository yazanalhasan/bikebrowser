"""Orthographic coastal dhow. Equipment bits 1, 2, 4, 8 share one camera."""
import sys
from pathlib import Path
import bpy
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parent))
from geometry import rod, oval, cone, paint

dest=Path(sys.argv[sys.argv.index('--')+1])
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES'
s.cycles.device='CPU'
s.cycles.samples=5
s.cycles.max_bounces=0
s.cycles.use_denoising=False
s.render.film_transparent=True
s.render.resolution_x,s.render.resolution_y=320,288
s.render.resolution_percentage=100
s.render.filter_size=.6
s.view_settings.view_transform='Standard'
vec=Vector((.18,-1,.29)).normalized()
bpy.ops.object.camera_add(location=Vector((0,0,49))+vec*500)
cam=s.camera=bpy.context.object
cam.rotation_euler=(-vec).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO'
cam.data.ortho_scale=160
ink='#41241d'
wood='#97522e'
sun='#f9bd55'
milk='#ffe5a3'
cyan='#30bdb3'
sea='#234278'
red='#b83437'

def panel(points,c):
    mesh=bpy.data.meshes.new('paint')
    mesh.from_pydata(points,[],[tuple(range(len(points)))])
    mesh.materials.append(paint(c))
    obj=bpy.data.objects.new('panel',mesh)
    s.collection.objects.link(obj)

def box(x,y,z,a,b,h,c):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
    obj=bpy.context.object
    obj.scale=(a,b,h)
    obj.data.materials.append(paint(c))

stations=[(-68,16,10),(-48,17,2),(-18,20,0),(15,19,0),(48,13,4),(72,0,14)]
def hull(f):
    return [(x*(.78+.22*f), w*(.34+.66*f),-5+f*25+rise*f) for x,w,rise in stations]
def band(lo,hi,c):
    a,b=hull(lo),hull(hi)
    for side in [-1,1]:
        for i in range(len(a)-1):
            panel([(x,w*side,z) for x,w,z in [a[i],a[i+1],b[i+1],b[i]]],c)
    panel([(x,w*t,z) for (x,w,z),t in [(a[0],1),(a[0],-1),(b[0],-1),(b[0],1)]],c)
for lo,hi,c in [(0,.22,ink),(.22,.39,wood),(.39,.68,sea),(.68,.78,milk),(.78,.94,red),(.94,1,sun)]:
    band(lo,hi,c)
panel(hull(1)+[(x,-w,z) for x,w,z in reversed(hull(1)[:-1])],wood)
for side in [-1,1]:
    pts=[(x,w*side,z) for x,w,z in hull(1)]
    for a,b in zip(pts,pts[1:]): rod(a,b,1.2,milk)
# Tall square stern cabin and recurved prow
box(-47,0,33,32,29,16,milk)
box(-47,0,42,37,32,4,sea)
box(-47,0,45,38,33,2,sun)
for x in [-58,-49,-40]:
    box(x,-15,34,6,2,8,ink)
    box(x,-16,35,4,1,5,cyan)
for k in range(3):
    rod((53+k*6,0,30+k*4),(59+k*6,0,34+k*5),2.4,wood)
oval((71,0,45),(3,3,3),sun)
cone((15,0,20),(8,0,114),2,1.1,wood)
rod((8,0,108),(65,0,35),.65,ink)
rod((8,0,106),(-53,0,45),.6,ink)
panel([(8,0,106),(33,0,112),(8,0,116)],red)
groups={}
def start():
    return set(s.objects)
def finish(bit,before):
    groups[bit]=set(s.objects)-before

def lerp(a,b,t): return tuple(i*(1-t)+j*t for i,j in zip(a,b))
def sail(A,B,C,colors):
    for (lo,_),(hi,c) in zip(colors,colors[1:]):
        panel([lerp(A,B,lo),lerp(A,B,hi),lerp(A,C,hi),lerp(A,C,lo)],c)
    rod(A,B,1.4,wood)
    rod(B,C,.7,ink)
    rod(C,A,.8,ink)

sail((-12,-1,108),(57,-1,39),(-19,-1,44),[(0,''),(.24,sun),(.33,red),(.82,milk),(.90,sun),(1,red)])
before=start()
cone((-43,0,44),(-46,0,96),1.6,1,wood)
sail((-60,-2,102),(-18,-2,54),(-54,-2,50),[(0,''),(.22,red),(.70,milk),(.81,sun),(1,red)])
rod((-46,0,94),(8,0,108),.8,wood)
finish(1,before)
before=start()
for f in [.29,.57]:
    pts=[(x,-w-1,z) for x,w,z in hull(f)]
    for a,b in zip(pts,pts[1:]): rod(a,b,1.7,sun)
for x in range(-46,41,12):
    box(x,-19+max(0,abs(x)-17)*.17,7,3,2,10,milk)
finish(2,before)
before=start()
rod((60,-7,31),(60,-7,60),1.3,ink)
box(60,-8,60,12,10,14,sun)
box(60,-14,61,8,2,10,'#fffbc6')
for z in [52,68]: box(60,-8,z,15,12,3,sea)
oval((60,-8,70),(3,3,3),red)
finish(4,before)
before=start()
# Low hatch, cross-braced tea crate and a strapped chest.
box(-6,-10,24,46,20,5,ink)
box(-6,-10,26,46,20,2,wood)
box(-17,-10,36,19,17,18,wood)
for x in [-25,-9]:
    box(x,-19,36,2,2,18,sun)
for z in [28,44]:
    box(-17,-19,z,18,2,2,sun)
rod((-25,-20,28),(-9,-20,44),1.5,sun)
rod((-25,-20,44),(-9,-20,28),1.5,sun)
box(5,-11,32,22,18,12,wood)
box(5,-11,39,23,19,5,red)
for x in [-3,13]:
    box(x,-21,34,2.6,2,15,sun)
    box(x,-11,42,2.6,19,1.5,sun)
box(5,-22,37,5,2,5,milk)
finish(8,before)
for mask in range(16):
    for bit,objects in groups.items():
        for obj in objects: obj.hide_render=bool(mask&1) if bit==-1 else not bool(mask&bit)
    s.render.filepath=str(dest/f'coastal_dhow_{mask:02}.png')
    bpy.ops.render.render(write_still=True)
