"""从成品 .blend 取正交三视图，三张图片的像素比例相同。"""
import bpy,math
from pathlib import Path
from mathutils import Vector
B=Path(__file__).resolve().parent.parent
p=B/'预览'/'正交三视图'
p.mkdir(exist_ok=True)
sc=bpy.context.scene
sc.render.engine='BLENDER_WORKBENCH'
sc.view_settings.view_transform='Standard'
sc.view_settings.exposure=0
for c in sc.collection.children:
    if c.name.startswith('90'):c.hide_render=True
sc.render.film_transparent=True
sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA'
sc.display.render_aa='16'
sh=sc.display.shading;sh.light='STUDIO';sh.color_type='MATERIAL';sh.studio_light='paint.sl';sh.show_specular_highlight=True;sh.show_cavity=True;sh.cavity_type='BOTH';sh.cavity_ridge_factor=.42;sh.cavity_valley_factor=.63
sc.camera.data.type='ORTHO'
sc.render.resolution_percentage=100;sc.render.resolution_y=2000
bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get()
def bounds(lst):
    v=[]
    for obj in lst:
        o=obj.evaluated_get(dg)
        v.extend([o.matrix_world@p.co for p in o.data.vertices])
    print('mmult',[(round(min(a),5),round(max(a),5)) for a in zip(*v)])
for o in sc.objects:
    if o.name.startswith('头部 · 转轴'):bounds([ob for ob in o.children_recursive if ob.type=='MESH'])
bounds([ob for ob in sc.objects if ob.type=='MESH' and not ob.users_collection[0].name.startswith('90')])
for name,ang,w in [('正视',0,2200),('左侧',90,1100),('后视',180,2200)]:
    sc.render.resolution_x=w
    sc.camera.data.ortho_scale=max(w,2000)/200
    a=math.radians(ang)
    v=Vector((math.sin(a),-math.cos(a),0))
    sc.camera.location=Vector((0,.675,4.51))+v*33
    sc.camera.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler()
    sc.render.filepath=str(p/(name+'.png'))
    bpy.ops.render.render(write_still=True)

