"""Pixel-scale animal models. Run with Blender in background mode."""
import bpy, math, sys
from mathutils import Vector
from pathlib import Path
from math import radians
from functools import lru_cache
sys.path.insert(0,str(Path(__file__).resolve().parent))
sys.modules['rig']=sys.modules[__name__]

@lru_cache(None)
def paint(color):
    m=bpy.data.materials.new(color)
    m.use_nodes=True
    tree=m.node_tree
    tree.nodes.clear()
    node=lambda key:tree.nodes.new('ShaderNode'+key)
    link=tree.links.new
    normal=node('NewGeometry')
    dot=node('VectorMath')
    dot.operation='DOT_PRODUCT'
    dot.inputs[1].default_value=Vector((-.38,-.45,.8)).normalized()
    link(normal.outputs['Normal'],dot.inputs[0])
    scale=node('Math')
    scale.operation='MULTIPLY_ADD'
    scale.inputs[1].default_value=.62
    scale.inputs[2].default_value=.58
    link(dot.outputs['Value'],scale.inputs[0])
    light=node('Emission')
    light.inputs[0].default_value=[((int(color[i:i+2],16)/255+.055)/1.055)**2.4 for i in (1,3,5)]+[1]
    link(scale.outputs[0],light.inputs[1])
    link(light.outputs[0],node('OutputMaterial').inputs['Surface'])
    return m

def coat(color):
    obj=bpy.context.object
    obj.data.materials.append(paint(color))
    for f in obj.data.polygons:
        f.use_smooth=len(f.vertices)<=4
    return obj

def oval(center,radii,color,angle=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,location=center)
    obj=coat(color)
    obj.scale=radii
    obj.rotation_euler[1]=-radians(angle)
    return obj

def cone(start,end,r1,r2,color):
    a,b=Vector(start),Vector(end)
    bpy.ops.mesh.primitive_cone_add(vertices=20,radius1=r1,radius2=r2,depth=(b-a).length,location=(a+b)/2)
    obj=coat(color)
    obj.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler()
    return obj

def rod(start,end,radius,color):
    path([start,end],radius,color)

def path(points,radius,color):
    for p in points:
        oval(p,(radius,)*3,color)
    for a,b in zip(points,points[1:]):
        cone(a,b,radius,radius,color)

def render():
    folder,module,*keys=sys.argv[sys.argv.index('--')+1:]
    out=Path(folder)
    out.mkdir(exist_ok=True,parents=True)
    build=__import__(module).build
    sc=bpy.context.scene
    sc.render.engine='CYCLES'
    sc.cycles.device='CPU'
    sc.cycles.samples=5
    sc.cycles.use_denoising=False
    sc.cycles.max_bounces=0
    sc.render.film_transparent=True
    sc.render.resolution_percentage=100
    sc.render.image_settings.file_format='PNG'
    sc.render.image_settings.color_mode='RGBA'
    sc.view_settings.view_transform='Standard'
    sc.render.filter_size=.6
    for name in keys:
        for action in (False,True):
            bpy.ops.object.select_all(action='SELECT')
            bpy.ops.object.delete(use_global=False)
            build(name,action)
            sc.render.resolution_x=320
            sc.render.resolution_y=224
            bpy.ops.object.camera_add(location=(0,-500,36),rotation=(math.pi/2,0,0))
            cam=sc.camera=bpy.context.object
            cam.data.type='ORTHO'
            cam.data.ortho_scale=160
            cam.data.clip_end=800
            sc.render.filepath=str(out/(name+('_idle' if not action else '_action' if name.startswith('dog_') else '_act')+'.png'))
            bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    render()
