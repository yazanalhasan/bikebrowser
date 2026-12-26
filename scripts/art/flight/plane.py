"""Highland plane with four independent upgrade layers."""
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
vec=Vector((.52,-1,.41)).normalized()
bpy.ops.object.camera_add(location=Vector((0,0,44))+vec*500)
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



groups={}
def start(): return set(s.objects)
def finish(bit,before): groups[bit]=set(s.objects)-before
navy='#19364c'
white='#fff4c9'
teal='#007d83'
# Tapered tail, fin, cockpit, engine and stopped propeller.
cone((-69,0,43),(13,0,39),5,18,teal)
oval((22,0,39),(36,18,18),teal)
oval((21,0,46),(34,18,13),white)
oval((13,0,54),(22,15,13),navy)
oval((13,-1,57),(20,15,10),cyan)
rod((14,-17,51),(13,-13,64),1.7,navy)
rod((13,-13,64),(13,0,67),1.7,navy)
rod((28,-14,52),(23,-13,64),1.5,white)
rod((23,-13,64),(20,0,67),1.5,white)
panel([(-68,0,44),(-74,0,74),(-62,0,74),(-42,0,43)],red)
rod((-73,0,74),(-61,0,74),2,sun)
box(-58,0,45,18,48,3,sun)
cone((46,0,40),(57,0,40),15,12,red)
cone((57,0,40),(60,0,40),11,10,sun)
for d in [-1,1]:
    rod((63,0,40),(63,d*13,40+d*29),2.6,navy)
    rod((63,d*12,40+d*27),(63,d*14,40+d*31),2.6,sun)
oval((65,0,40),(7,6,6),red)
# Low wing with coloured tips and a fixed wheel axis.
for d in [-1,1]:
    panel([(-6,d*8,35),(28,d*8,35),(12,d*79,39),(-10,d*79,39)],sun)
    rod((28,d*8,35),(12,d*79,39),2,wood)
    box(1,d*77,39,23,8,4,red)
    rod((20,d*16,32),(21,d*21,9),2,navy)
    cone((21,d*19,9),(21,d*23,9),6,6,navy)
    oval((21,d*23,9),(3,1,3),milk)
rod((-52,0,40),(-56,0,26),1.7,navy)
oval((-56,0,25),(4,3,4),navy)
before=start()
rod((1,0,62),(1,0,74),2,navy)
oval((1,0,75),(13,9,7),sea)
oval((1,0,78),(12,9,6),white)
rod((-7,-7,77),(8,-7,77),1.4,cyan)
finish(1,before)
before=start()
for d in [-1,1]:
    for x in [-6,10]:
        rod((x,d*11,37),(x,d*72,42),1.8,wood)
        rod((x,d*11,38),(x,d*72,43),1.1,milk)
    for y in [22,40,58,69]:
        rod((-7,d*y,38+y*.08),(11,d*y,38+y*.08),1.6,teal)
finish(2,before)
before=start()
box(-25,-9,42,30,8,17,wood)
box(-25,-14,42,28,3,14,red)
for x in [-35,-16]:box(x,-16,42,3,2,16,milk)
box(-25,-16,42,7,2,6,sun)
finish(4,before)
before=start()
for d in [-1,1]:
    cone((21,d*17,9),(21,d*25,9),11,11,navy)
    cone((21,d*25,9),(21,d*27,9),6,6,sun)
    oval((21,d*27,9),(3,1,3),red)
    rod((14,d*21,24),(20,d*21,14),2.5,red)
finish(8,before)


for mask in range(16):
    for bit,objects in groups.items():
        for obj in objects: obj.hide_render=not bool(mask&bit)
    s.render.filepath=str(dest/f'highland_plane_{mask:02}.png')
    bpy.ops.render.render(write_still=True)
