import sys,os
from pathlib import Path
D=Path(__file__).resolve().parent
sys.path.insert(0,str(D.parent))
import shape
shape.init()
from shape import *
import head
root=group('总控',collection('root'))
head.build(root)
sc.world=bpy.data.worlds.new('world')
sc.world.color=(.13,.16,.19)
sc.view_settings.view_transform='Standard'
sc.render.engine='BLENDER_WORKBENCH'
s=sc.display.shading
s.light='STUDIO';s.studio_light='paint.sl';s.color_type='MATERIAL'
s.show_cavity=True;s.cavity_type='BOTH';s.cavity_ridge_factor=.48;s.cavity_valley_factor=.63
sc.display.render_aa='5'
cam=bpy.data.cameras.new('cam')
camera=bpy.data.objects.new('cam',cam)
sc.collection.objects.link(camera);sc.camera=camera
sc.render.resolution_percentage=100;sc.render.resolution_x=640;sc.render.resolution_y=640
cam.lens=89
for name,a,e in [('front',0,3),('quarter',-33,11),('side',83,13),('back',165,22)]:
    a=radians(a);e=radians(e)
    d=Vector((sin(a)*cos(e),-cos(a)*cos(e),sin(e)))
    camera.location=Vector((0,-.21,8.04))+4.6*d
    camera.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
    sc.render.filepath=str(D/(name+'.png'));bpy.ops.render.render(write_still=True)
bpy.context.view_layer.update()
for o in sc.objects:
    if o.type!='MESH':continue
    bm=bmesh.new();bm.from_mesh(o.data)
    if any(not e.is_manifold for e in bm.edges):print('nonmanifold',o.name)
    if bm.calc_volume(signed=True)<0: print('inverted',o.name)
    if min(f.calc_area() for f in bm.faces)<1e-10:print('zero',o.name)
    bm.free()
