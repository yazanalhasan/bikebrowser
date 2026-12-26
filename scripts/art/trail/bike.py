"""Trail motorcycle with four independent upgrade layers."""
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
vec=Vector((.13,-1,.15)).normalized()
bpy.ops.object.camera_add(location=Vector((0,0,42))+vec*500)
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


from math import sin,cos,pi
def ring(x,y,z,r,t,c):
    bpy.ops.mesh.primitive_torus_add(major_segments=48,minor_segments=10,
        major_radius=r,minor_radius=t,location=(x,y,z),rotation=(pi/2,0,0))
    bpy.context.object.data.materials.append(paint(c))
silver='#b8cdd2'
tire='#282438'
blue='#274964'
groups={}
def start(): return set(s.objects)
def finish(bit,before): groups[bit]=set(s.objects)-before

for x in (-46,46):
    ring(x,0,4,20,4,tire)
    ring(x,0,4,16,1.7,silver)
    for i in range(10):
        t=i*pi/5
        cone((x,0,4),(x+16*cos(t),0,4+16*sin(t)),.65,.45,silver)
    cone((x,-6,4),(x,6,4),5,5,blue)
    oval((x,-6,4),(3,2,3),sun)
    before=start()
    for i in range(20):
        t=i*pi/10
        box(x+23*cos(t),0,4+23*sin(t),4.8,11,3,'#474354')
        bpy.context.object.rotation_euler[1]=pi/2-t
    groups.setdefault(2,set()).update(set(s.objects)-before)
for a,b in [((-46,-4,4),(-6,-4,7)),((-45,0,6),(-25,0,37)),((-6,0,7),(26,0,44)),
            ((-6,0,7),(-28,0,39)),((-49,0,41),(26,0,44))]:
    rod(a,b,3,sea)
for y in (-6,6):
    rod((46,y,4),(24,y,56),2.6,silver)
    rod((45,y,7),(38,y,25),3.1,sun)
    rod((25,y,55),(15,y,64),1.8,blue)
    rod((15,y,64),(12,y*2,64),2.2,tire)
for x in (-46,46):
    for i in range(10):
        a=.63+i*.20
        rod((x+29*cos(a),0,4+29*sin(a)),(x+29*cos(a+.2),0,4+29*sin(a+.2)),2.3,red)
oval((34,0,49),(7,9,8),blue)
oval((39,-3,50),(4,7,6),milk)
oval((-28,0,42),(24,10,5),tire, -4)
box(-50,0,41,27,14,3,blue)
box(-62,0,42,5,14,5,red)
oval((5,0,39),(19,11,9),red,8)
oval((4,-10,40),(8,1,3),milk,8)
box(2,0,21,20,16,23,blue)
for z in range(15,31,4): box(2,-9,z,21,3,2,silver)
cone((-7,-12,13),(-7,10,13),10,10,blue)
oval((-7,-13,13),(7,2,7),silver)
rod((-13,-9,12),(-53,-9,21),2.8,ink)
cone((-56,-9,24),(-23,-9,15),5,4,silver)
oval((-55,-10,24),(2,4,4),ink)
before=start()
oval((6,-1,44),(20,13,14),sun,8)
oval((6,-14,45),(12,1,4),red,8)
box(7,0,58,9,7,3,blue)
finish(1,before)
before=start()
for y in [-8,8]:
    rod((33,y,55),(26,y,83),1.4,blue)
panel([(33,-8,54),(26,-8,83),(34,8,81),(43,8,57)],cyan)
rod((26,-8,83),(34,8,81),1.4,silver)
rod((30,-9,77),(36,5,76),1.1,milk)
finish(4,before)
before=start()
cone((-62,0,54),(-34,0,54),9,9,wood)
for x in [-58,-40]:
    cone((x,0,54),(x+4,0,54),10,10,milk)
    box(x+2,-10,54,5,2,5,sea)
finish(8,before)

for mask in range(16):
    for bit,objects in groups.items():
        for obj in objects: obj.hide_render=not bool(mask&bit)
    s.render.filepath=str(dest/f'trail_motorcycle_{mask:02}.png')
    bpy.ops.render.render(write_still=True)
