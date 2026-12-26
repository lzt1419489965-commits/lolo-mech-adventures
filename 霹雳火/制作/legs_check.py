import sys
from pathlib import Path
D=Path(__file__).resolve().parent
sys.path.insert(0,str(D))
import shape
shape.init()
from shape import *
import legs
root=group('腿部复核',collection('总控'))
legs.build(root)
bpy.context.view_layer.update()
sc.render.engine='BLENDER_WORKBENCH'
sh=sc.display.shading;sh.light='STUDIO';sh.color_type='MATERIAL';sh.show_cavity=True
sh.cavity_type='BOTH';sh.cavity_ridge_factor=.45;sh.cavity_valley_factor=.57
sh.show_specular_highlight=True;sh.studio_light='paint.sl'
sc.display.render_aa='5'
sc.view_settings.view_transform='Standard'
sc.world=bpy.data.worlds.new('背景')
sc.world.color=(.27,.312,.362)
cam=bpy.data.cameras.new('审阅')
o=bpy.data.objects.new('镜头',cam);sc.collection.objects.link(o);sc.camera=o
sc.render.resolution_x=832;sc.render.resolution_y=814;sc.render.resolution_percentage=100
cam.type='ORTHO'
cam.ortho_scale=4.85
sc.render.image_settings.file_format='PNG'
dg=bpy.context.evaluated_depsgraph_get()
for ob in list(sc.objects):
    if ob.type=='MESH':
        me=ob.evaluated_get(dg).data
        bm=bmesh.new();bm.from_mesh(me)
        bad=sum(not edge.is_manifold for edge in bm.edges)
        if bad or abs(bm.calc_volume())<1e-8:print('bad',ob.name,bad,bm.calc_volume())
        bm.free()
for n,a,e in [('front',0,6),('side',83,3),('back',180,9),('quarter',40,15)]:
    a=radians(a);e=radians(e);t=Vector((0,.11,1.913))
    o.location=t+18*Vector((sin(a)*cos(e),-cos(a)*cos(e),sin(e)))
    o.rotation_euler=(t-o.location).to_track_quat('-Z','Y').to_euler()
    sc.render.filepath=str(D/('legs_'+n+'.png'))
    bpy.ops.render.render(write_still=True)
