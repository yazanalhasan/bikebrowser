"""Pixel-scale workshop parts. Run with Blender in background mode."""
import bpy, math, sys
from mathutils import Vector
from pathlib import Path
from math import radians
from functools import lru_cache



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
    dot.inputs[1].default_value=Vector((-.32,-.64,.74)).normalized()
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
