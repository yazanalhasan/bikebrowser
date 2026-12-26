"""Orthographic reef sailing boat. Equipment bits 1, 2, 4, 8 share one camera."""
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
sea='#096877'
red='#df5431'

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

stations=[(-65,10,6),(-48,17,2),(-18,20,0),(15,19,0),(48,13,4),(72,0,14)]
def hull(f):
    return [(x*(.78+.22*f), w*(.34+.66*f),-5+f*25+rise*f) for x,w,rise in stations]
def band(lo,hi,c):
    a,b=hull(lo),hull(hi)
    for side in [-1,1]:
        for i in range(len(a)-1):
            panel([(x,w*side,z) for x,w,z in [a[i],a[i+1],b[i+1],b[i]]],c)
    panel([(x,w*t,z) for (x,w,z),t in [(a[0],1),(a[0],-1),(b[0],-1),(b[0],1)]],c)
for lo,hi,c in [(0,.22,ink),(.22,.39,wood),(.39,.68,red),(.68,.78,milk),(.78,.94,sea),(.94,1,sun)]:
    band(lo,hi,c)
panel(hull(1)+[(x,-w,z) for x,w,z in reversed(hull(1)[:-1])],wood)
for side in [-1,1]:
    pts=[(x,w*side,z) for x,w,z in hull(1)]
    for a,b in zip(pts,pts[1:]): rod(a,b,1.2,milk)
for x in [-50,-14,20,40]: box(x,0,22,6,25,2,sun)
rod((-61,0,23),(-70,-9,-1),1.8,wood)
cone((5,0,20),(5,0,111),2,1.1,wood)
rod((5,0,105),(65,0,30),.57,ink)
rod((5,0,96),(-58,0,26),.62,ink)
panel([(5,0,104),(27,0,109),(5,0,112)],red)
oval((5,0,112),(2,2,2),sun)
for x in (-37,-17,4,24,39):
    oval((x,-18+max(0,abs(x)-20)*.16,15+max(0,abs(x)-20)*.09),(1.7,1,1.7),sun)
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
before=start()
sail((-30,-2,89),(47,-2,36),(-40,-2,34),[(0,''),(.58,milk),(.63,sun),(.72,cyan),(.79,sea),(1,milk)])
finish(-1,before)
before=start()
sail((-53,-3,116),(58,-3,34),(-40,-3,30),[(0,''),(.18,red),(.23,sun),(.59,milk),(.67,cyan),(.73,sea),(.91,milk),(1,red)])
finish(1,before)
before=start()
pts=[(x,-w-1,z) for x,w,z in hull(.40)]
for a,b in zip(pts,pts[1:]): rod(a,b,1.65,milk)
for x in (-43,-34,-25,-16,-7,2,11,20,29,38):
    y=-13.8+max(0,abs(x)-14)*.078
    z=5+max(0,abs(x)-17)*.04
    rod((x,y,z-2),(x+1,y,z+2),.7,ink)
finish(2,before)
before=start()
panel([(-22,0,-2),(22,0,-2),(8,0,-18),(-15,0,-18)],sea)
rod((-15,0,-18),(8,0,-18),1.5,sun)
rod((8,0,-18),(22,0,-2),1.5,cyan)
finish(4,before)
before=start()
for x,z,c in [(-47,31,red),(-27,31,sun),(-37,46,'#bc6231')]:
    box(x,-10,z,19,14,14,c)
    for q in (-6,6): box(x+q,-10,z,2,15,15,ink)
    box(x,-10,z+6,20,15,2,milk)
    box(x,-18,z,6,1,5,cyan)
finish(8,before)
for mask in range(16):
    for bit,objects in groups.items():
        for obj in objects: obj.hide_render=bool(mask&1) if bit==-1 else not bool(mask&bit)
    s.render.filepath=str(dest/f'reef_boat_{mask:02}.png')
    bpy.ops.render.render(write_still=True)
