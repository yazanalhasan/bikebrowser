"""Original short-wheelbase desert wagon. Blender background script."""
import sys
from math import pi, sin, cos
from pathlib import Path
import bpy
from mathutils import Vector, Matrix
sys.path.insert(0, str(Path(__file__).resolve().parent))
from geometry import paint, cone, rod, oval, path

ink, rubber, steel, pale = '#292333', '#44404b', '#8096a1', '#e1e6db'
amber, yellow, deep = '#fa8034', '#ffbb44', '#ad4429'
cream, blue, pane, glare = '#fff0be', '#136581', '#225270', '#7ed9e0'


def box(x,y,z,w,d,h,c,b=0,tilt=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x,y,z))
    o=bpy.context.object
    for v in o.data.vertices:
        v.co.x*=w
        v.co.y*=d
        v.co.z*=h
    o.data.materials.append(paint(c))
    if b:
        edge=o.modifiers.new('Round corners','BEVEL')
        edge.width=b
        edge.segments=3
    o.rotation_euler[1]=tilt
    return o


def wheel(x,y,sand):
    side=1 if y>0 else -1
    width=16 if sand else 12
    face=y+side*width/2
    def disc(rad,depth,c):
        cone((x,y,16),(x,face+side*depth,16),rad,rad,c)
    disc(15 if sand else 14,0,ink)
    disc(12,.3,rubber)
    disc(10,.6,ink)
    disc(8.8,1,yellow if sand else steel)
    disc(6.6,1.4,deep if sand else pale)
    disc(4.5,1.8,ink)
    disc(2.6,2.1,cream)
    for k in range(6):
        a=k*pi/3
        box(x+5.7*sin(a),face+side*1.55,16+5.7*cos(a),1.8,.9,1.8,ink)
    if sand:
        for k in range(16):
            a=k*pi/8
            box(x+15*sin(a),y,16+15*cos(a),3.8,width+1,2.3,'#544951',.45,a)


def build(bits):
    # Low chassis, terracotta sill, citrus body, ivory floating roof.
    box(0,0,17,114,47,9,ink,3)
    box(-1,0,27,121,50,16,deep,4)
    box(-1,0,35,120,51,14,amber,4)
    box(-12,0,43,95,51,4,yellow,1.8)
    box(-19,0,53,73,47,24,amber,4)
    box(-20,0,66,77,51,5,cream,2.3)
    # Raked windshield meets the roof rail and cowl. Close the quarter glass.
    box(24,0,53,31,47,4,ink,1.4,.89)
    box(25.6,0,54.5,26,42,2,pane,.7,.89)
    for y,w in [(-11,4),(-6,1.5),(15,2)]:
        box(26.6,y,55.25,23,w,.7,glare,0,.89)
    for sign in (-1,1):
        y=sign*23.8
        mesh=bpy.data.meshes.new('quarter')
        mesh.from_pydata([(14,y,43),(33,y,43),(14,y,65)],[],[(0,1,2)])
        panel=bpy.data.objects.new('quarter',mesh)
        bpy.context.collection.objects.link(panel)
        mesh.materials.append(paint(pane))
        rod((15,y,64),(33,y,42),1.6,amber)
        rod((15,y,64),(15,y,43),1.25,deep)
        rod((-52,y,64),(15,y,64),1,deep)
    box(46,0,41,27,48,5,yellow,2)
    for s in (-1,1):
        for x,w in [(-37,26),(-3,30)]:
            box(x,s*23.6,54,w,2,18,ink,1)
            box(x,s*24.5,54,w-4,1.5,14,pane,.6)
            box(x,s*25.4,49,w-5,.5,2,blue)
            for offset,ww in [(-4,3),(1,1.3)]:
                box(x+offset,s*25.45,54,ww,.5,13,glare,0,.39)
        box(-1,s*25.4,29,32,1,3,cream)
        box(-17,s*25.6,34,1,.8,17,deep)
        box(-10,s*26,39,7,1.8,2,ink,.6)
        box(17,s*27,49,6,6,5,ink,1.3)
        box(17,s*30,49,5,1,3,steel)
        box(-58,s*25,36,5,2,7,'#dc302b')
        box(0,s*27,18,40,6,3,steel,1)
        for x in (-39,39):
            wheel(x,s*23,bits&2)
            path([(x-18,s*27,21),(x-14,s*27,31),(x-10,s*27,34),
                  (x+10,s*27,34),(x+15,s*27,30),(x+18,s*27,21)],2.2,ink)
            rod((x-10,s*27,35),(x+9,s*27,35),1,steel)
    box(59,0,33,4,46,14,ink,1.9)
    for z in (29,33,37):
        box(61.3,0,z,1,22,1.2,steel)
    box(61,0,21,7,56,7,rubber,2)
    box(64.5,0,19,2,29,5,steel,.9)
    for s in (-1,1):
        for r,x,c in [(6,62,rubber),(4.8,63,yellow),(3.6,64,'#fff4b5')]:
            cone((58,s*17,34),(x,s*17,34),r,r,c)
        box(64,s*20,22,2,6,2,amber)
    if bits&1:
        # Hood-mounted electric extractor fan on a raised shroud.
        box(46,0,45,25,39,6,'#194f60',2)
        for r,z,c in [(13,49,'#22cbc5'),(11,50,ink)]:
            cone((46,0,46),(46,0,z),r,r,c)
        for i in range(5):
            a=i*2*pi/5
            o=box(46+6*cos(a),6*sin(a),50.5,8,5,1.5,'#93fff0',.5)
            o.rotation_euler[2]=a+.5
        oval((46,0,52),(3,3,1.5),yellow)
        for y in [-15,15]:
            box(46,y,49,19,3,2,'#adfff6')
    if bits&4:
        # Independent drinking-water canister mounted on the rear quarter.
        box(-39,-29,48,22,10,27,ink,3)
        box(-39,-31,48,20,10,25,'#119ed4',3)
        box(-39,-31,62,9,6,4,cream,1)
        for z in (39,57):
            box(-39,-31,z,22,12,2.6,pale,.8)
        oval((-39,-36,46),(4,1.5,3.8),'#caffff')
        cone((-39,-36,46),(-39,-36,54),4,0,'#caffff')
    if bits&8:
        for x in (-47,-18,9):
            box(x,0,70,3,46,5,ink)
        box(-19,0,73,70,46,3,steel,1)
        box(-29,0,79,37,34,11,'#ba4934',2)
        box(-29,0,84,37,34,3,'#f87541',1)
        for x in (-40,-19):
            box(x,0,80,4,35,12,cream,1)
        cone((3,-17,80),(3,17,80),6,6,'#51ad84')
        for y in (-22,22):
            for x in (-53,-21,15):
                rod((x,y,73),(x,y,79),1.3,ink)
            rod((-53,y,79),(15,y,79),1.5,ink)


scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.device='CPU'
scene.cycles.samples=5
scene.cycles.use_denoising=False
scene.cycles.max_bounces=0
scene.render.film_transparent=True
scene.render.resolution_x=320
scene.render.resolution_y=224
scene.render.resolution_percentage=100
scene.render.image_settings.color_mode='RGBA'
scene.render.filter_size=.6
scene.view_settings.view_transform='Standard'
args=sys.argv[sys.argv.index('--')+1:]
for bits in (list(map(int,args[1:])) or range(16)):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    build(bits)
    direction=Vector((.51,-1,.39))
    bpy.ops.object.camera_add(location=Vector((0,0,44.5 if bits&2 else 47.5))+direction*450)
    cam=scene.camera=bpy.context.object
    # A screen-up axis normal to the axle-to-axle vector keeps both contacts level.
    back=direction.normalized()
    up=back.cross(Vector((1,0,0))).normalized()
    cam.rotation_euler=Matrix((up.cross(back),up,back)).transposed().to_euler()
    cam.data.type='ORTHO'
    cam.data.ortho_scale=168
    cam.data.clip_end=900
    scene.render.filepath=str(Path(args[0]).resolve()/('desert_car_%02d.png'%bits))
    bpy.ops.render.render(write_still=True)
