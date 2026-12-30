"""Build the 24 original station models with Blender in background mode."""
import sys
from pathlib import Path
from math import sin, cos, pi
import bpy
from mathutils import Vector
sys.path.insert(0, str(Path(__file__).resolve().parent))
from shapes import paint, cone, rod, path, oval

black, blue, metal, white = '#2a303b', '#11687d', '#87a6b5', '#fff8d8'
mint, red, gold, wood = '#4de8c9', '#f04d31', '#ffb52f', '#b46234'
keys = """flat_tire brakes true_wheel battery_swap cargo_rack brake_cable
air_filter chain_tension bleed_brakes coolant brake_pads ev_conversion
caulk sail hull_patch outboard propeller fuel_service tire_brake wing_patch
oil_change heat_tile propellant_line life_support""".split()


def box(x,y,z,w,d,h,c,b=1,angle=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
    o=bpy.context.object
    for v in o.data.vertices:
        v.co.x*=w
        v.co.y*=d
        v.co.z*=h
    o.data.materials.append(paint(c))
    if b:
        bevel=o.modifiers.new('Edges','BEVEL')
        bevel.width=b
        bevel.segments=3
    o.rotation_euler[1]=angle


def disc(x,y,z,r,c,d=2):
    cone((x,y+d/2,z),(x,y-d/2,z),r,r,c)


def ring(x,y,z,r,t,c):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,major_segments=48,
        minor_segments=12,location=(x,y,z),rotation=(pi/2,0,0))
    bpy.context.object.data.materials.append(paint(c))


def blade(x,y,z,r):
    for i in range(3):
        a=i*2*pi/3
        oval((x+r*.55*cos(a),y,z+r*.55*sin(a)),(r*.52,3,r*.23),gold,i*120+22)
    disc(x,y-3,z,r*.24,metal,8)
    disc(x,y-8,z,r*.13,black)


def jug(x,c):
    box(x,0,25,28,19,41,c,4)
    box(x-5,0,48,12,12,7,black)
    box(x,0,25,29,20,17,white,2)
    oval((x,-11,24),(5,2,5),blue)
    cone((x,-11,24),(x,-11,33),5,0,blue)


def build(i):
    if i==0:
        # The tube is out of the tyre and off the wheel: a soft slack loop
        # with its valve, and the patch pressed onto it. Two levers lie by.
        loop=[(27*cos(a)+3*cos(2*a),0,31+21*sin(a)+3*sin(3*a))
              for a in [j*2*pi/48 for j in range(49)]]
        path(loop,4.6,'#4a5260')
        rod((-27,0,39),(-37,0,50),1.7,metal)
        rod((-37,0,50),(-39,0,53),2.2,black)
        box(17,-6,15,17,4,13,'#ff8a3d',3,-.42)
        box(17,-9,15,9,2,6,gold,1.5,-.42)
        for x in (-8,4):
            rod((x,-4,24),(x+9,-4,42),1.9,blue)
            box(x+10,-4,44,5,4,4,blue,1.5,-.45)
    elif i==1:
        # Side view of the wheel with the rim brake at the top: black tyre,
        # wide silver rim, and the red pad sitting on the rim, below the tyre.
        ring(0,0,32,27.5,4.2,black)
        for k in range(40):
            a=k*pi/20
            oval((20.4*cos(a),0,32+20.4*sin(a)),(2.6,1.2,2.6),metal)
        for k in range(12):
            a=k*pi/6+.13
            rod((0,0,32),(19*cos(a),0,32+19*sin(a)),.55,white)
        disc(0,-3,32,5,blue,5)
        disc(0,-7,32,2,gold,4)
        # One-piece caliper reaching over the tyre from its pivot.
        path([(0,-9,66),(-12,-9,61),(-12,-9,50)],2.4,blue)
        path([(0,-9,66),(10,-9,68),(14,-9,62)],2.2,blue)
        disc(0,-12,66,3.2,gold,3)
        box(-11.8,-11,48.8,10,6,4.6,red,1,-.61)
        # Brake cable from the lever side, clamped by the pinch bolt.
        path([(14,-9,62),(24,-9,70),(36,-9,66)],1.3,black)
        disc(14,-12,62,2.6,metal,3)
    elif i in (2,18):
        ring(0,0,35,27,8 if i==18 else 5,black)
        ring(0,-3,35,23,2,metal)
        if i==2:
            for j in range(12):
                a=j*pi/6
                rod((0,0,35),(23*cos(a),0,35+23*sin(a)),.84,white)
            disc(0,-2,35,6,red,14)
            for s in (-1,1):
                rod((s*33,0,3),(s*33,0,39),2.6,blue)
                box(s*30,-3,34,12,7,5,gold)
            box(0,0,2,74,14,5,blue)
        if i==18:
            # Show the internal rotor face-on, with the caliper inside the hub.
            disc(0,0,35,23,metal,10)
            disc(0,-6,35,19,black)
            disc(0,-8,35,15,'#c2d3d9')
            for j in range(8):
                a=j*pi/4
                disc(11*cos(a),-10,35+11*sin(a),1.55,blue)
            disc(0,-11,35,7,blue)
            disc(0,-13,35,4,gold)
            box(12,-13,35,9,7,17,red,2)
            box(13,-17,35,4,2,9,'#ff9963')
            # Ground chock. A wedge, with a gap to the tire silhouette.
            for k in range(10):
                h=13-k
                box(-40+1.8*k,0,h/2,2.2,14,h,gold,.25)
    elif i in (3,11):
        box(0,0,6,68,32,10,black,2)
        if i==3:
            box(0,0,26,50,26,31,blue,4)
            for s in (-1,1):
                box(21*s,0,25,6,28,31,metal)
                box(15*s,0,44,8,8,6,red if s>0 else black)
            box(0,-14,26,25,2,12,black)
            for x in (-7,0,7): box(x,-16,26,4,2,7,mint)
            path([(-8,0,41),(-8,0,51),(8,0,51),(8,0,41)],2,metal)
        else:
            for j in range(5):
                x=j*11-22
                box(x,0,22,10,25,24,mint if j%2 else blue)
                box(x,0,36,7,12,4,gold)
            path([(-23,-5,38),(-23,-20,44),(24,-20,44),(24,-5,38)],2,red)
    elif i==4:
        for s in (-1,1):
            y=15*s
            rod((-31,y,49),(31,y,49),2.5,blue)
            for x in (-26,26):
                rod((x,y,48),(0,y,4),2.1,metal)
            disc(0,y,5,5,gold)
        for x in range(-30,31,10): rod((x,-15,49),(x,15,49),1.9,blue)
        for x in (-29,29): box(x,-15,51,5,5,4,gold)
    elif i in (5,6,7,22):
        if i==5:
            for k in range(3): ring(-6,k*5,30,24,2.4,black)
            path([(17,0,31),(25,0,45),(34,0,54)],2.4,red)
            rod((34,0,54),(38,0,60),1.5,metal)
            box(-22,-3,12,12,8,8,gold)
        if i==6:
            box(0,0,31,60,17,49,red,4)
            box(0,-9,31,51,5,40,black)
            for x in range(-22,23,5): box(x,-13,31,3,7,35,gold)
        if i==7:
            for x,r in [(-21,14),(22,10)]:
                disc(x,0,26,r,metal,6)
                disc(x,-4,26,r*.65,blue)
                disc(x,-6,26,4,gold)
                ring(x,0,26,r+1,2,black)
            for j in range(11):
                for s in [-1,1]:
                    disc(-21+4*j,-2,26+s*(15-.4*j),2.6,black)
                    disc(-21+4*j,-4,26+s*(15-.4*j),1,white)
        if i==22:
            path([(-27,0,49),(-27,0,24),(-14,0,10),(17,0,10),(27,0,20),(27,0,40)],6,blue)
            for x,z in [(-27,49),(27,40)]:
                box(x,0,z,20,19,17,metal,4)
                box(x,0,z-4,22,21,5,gold,2)
                disc(x,-11,z+3,3,mint)
    elif i in (8,9,17,20):
        if i==9:
            box(0,0,29,64,16,48,black)
            for x in range(-27,28,4): box(x,-8,29,2,3,40,metal)
            box(0,0,54,67,18,7,blue)
            box(-15,0,61,16,14,7,gold)
            ring(8,-13,29,17,2,blue)
            blade(8,-14,29,15)
        else:
            jug(-15,[gold,red,blue][[8,17,20].index(i)])
            if i==8:
                path([(-16,0,51),(-16,0,63),(19,0,63),(25,0,13)],2,blue)
                rod((7,0,8),(35,0,8),5,black)
                rod((12,-6,27),(31,-6,10),2.5,metal)
            else:
                cone((18,0,4),(18,0,34),12,12,blue if i==20 else gold)
                for z in (6,32): cone((18,0,z),(18,0,z+3),13,13,metal)
                if i==17: path([(18,0,35),(18,0,51),(0,0,51)],2,black)
    elif i==10:
        disc(0,0,32,29,metal,5)
        disc(0,-3,32,14,black)
        for j in range(8): disc(21*cos(j*pi/4),-3,32+21*sin(j*pi/4),2,black)
        for x in [-25,25]:
            box(x,-7,33,16,11,34,red,4)
            box(x,-13,33,10,4,23,black)
    elif i in (12,14,19,21):
        if i==21:
            for x in (-15,15):
                for y in (-15,15): box(x,y,16,29,29,15,black,3)
            box(15,-15,31,28,28,10,gold,2)
            box(15,-15,37,19,19,2,red)
        else:
            for j in range(4):
                box(0,0,9+j*12,67,10,11,white if i==19 else wood,1)
            box(0,-6,27,6 if i==12 else 28,4,31,gold if i==12 else red,1)
            for z in (16,24,32,40):
                for x in (-11,11) if i!=12 else (0,):
                    disc(x,-9,z,1.6,white)
            if i==12: rod((-20,-8,60),(-2,-8,33),4,metal)
    elif i==13:
        rod((-20,0,3),(-20,0,72),2,wood)
        rod((-29,0,10),(36,0,10),2.5,wood)
        for j in range(27):
            w=51-j*1.9
            box(-17+w/2,0,14+j*2,w,4,2.2,red if 10<j<15 else white,.2)
        rod((-20,0,70),(34,0,11),1,gold)
    elif i==15:
        box(0,0,53,41,28,29,red,7)
        box(0,0,44,42,29,8,black,3)
        box(0,0,25,14,13,36,metal,3)
        rod((-4,0,11),(18,0,11),4,black)
        rod((-16,0,41),(-34,0,33),3,blue)
        blade(15,-6,12,10)
    elif i==16:
        blade(0,0,36,33)
    else:
        cone((0,0,7),(0,0,57),18,18,white)
        for z in [4,51]: cone((0,0,z),(0,0,z+9),21,21,blue)
        for x in (-9,0,9): box(x,-17,31,6,5,29,mint,2)
        cone((0,0,60),(0,0,67),10,10,gold)


scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.device='CPU'
scene.cycles.samples=4
scene.cycles.use_denoising=False
scene.cycles.max_bounces=0
scene.render.film_transparent=True
scene.render.resolution_x=208
scene.render.resolution_y=208
scene.render.resolution_percentage=100
scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='Standard'
stage=Path(sys.argv[sys.argv.index('--')+1]).resolve()
selected=sys.argv[sys.argv.index("--")+2:]
for i,key in enumerate(keys):
    if selected and key not in selected: continue
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    build(i)
    direction=Vector((.35,-1,.68 if i in (4,21) else .32))
    if i in (0,1,18): direction=Vector((0,-1,0))
    bpy.ops.object.camera_add(location=Vector((0,0,34))+direction*450)
    cam=scene.camera=bpy.context.object
    cam.rotation_euler=(-direction).to_track_quat('-Z','Y').to_euler()
    cam.data.type='ORTHO'
    cam.data.ortho_scale=96
    cam.data.clip_end=900
    scene.render.filepath=str(stage/('rig_'+key+'.png'))
    bpy.ops.render.render(write_still=True)
