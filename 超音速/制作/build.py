import sys,bpy,os,math
from pathlib import Path
D=Path(__file__).resolve().parent
sys.path.insert(0,str(D))
import shape
shape.init()
from shape import *
import arms,legs,body
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
root=group('超音速 ｜ 总控',collection('00 ｜ 总控'))
root['参考']='BV1yRqRB9EuE · 时光再现机 | 03:26.5'
root['说明']='数字比例模型 · 未标定实物尺寸。各分区采用独立零件。'
body.head(root);body.body(root)
if (D/'wings.py').exists():
    import wings
    wings.build(root)
arms.build(root,M)
legs.build(root,M)
bpy.context.view_layer.update()
subject=[o for o in sc.objects if o.type in ('EMPTY','MESH','CURVE')]
if (D/'sword.py').exists():
    import sword
    blade=sword.build(root)
    bladeco=blade.users_collection[0]
    bladeco.hide_render=True;bladeco.hide_viewport=True
studio=collection('90 ｜ 摄影棚')
sc.unit_settings.system='NONE'
sc.world=bpy.data.worlds.new('冷灰 · 环境')
sc.world.color=(.32,.373,.435)
cam=bpy.data.cameras.new('定焦')
camera=bpy.data.objects.new('主镜头',cam);studio.objects.link(camera);sc.camera=camera
def aim(obj,target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def shot(a=0,e=5,span=11.1,t=(0,.18,4.49),distance=31,ortho=False,w=1100,h=1060):
    sc.render.resolution_percentage=100;sc.render.resolution_x=w;sc.render.resolution_y=h
    a=radians(a);e=radians(e)
    camera.location=Vector(t)+Vector((sin(a)*cos(e),-cos(a)*cos(e),sin(e)))*distance
    aim(camera,t)
    cam.type='ORTHO' if ortho else 'PERSP'
    cam.ortho_scale=span
    cam.lens=36*distance/span
    cam.clip_end=500
def draft():
    sc.render.engine='BLENDER_WORKBENCH'
    sh=sc.display.shading;sh.light='STUDIO';sh.color_type='MATERIAL';sh.show_cavity=True
    sh.cavity_type='BOTH';sh.cavity_ridge_factor=.7;sh.show_specular_highlight=True;sh.studio_light='paint.sl'
    sc.display.render_aa='5'
    sc.view_settings.view_transform='Standard'
def render(path):
    sc.render.image_settings.file_format='PNG'
    sc.render.image_settings.color_mode='RGB'
    sc.render.filepath=str(path)
    bpy.ops.render.render(write_still=True)
def save():
    print('meshes:',len([o for o in subject if o.type=='MESH']),flush=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in subject:o.select_set(True)
    bpy.context.view_layer.objects.active=root
    bpy.ops.export_scene.gltf(filepath=str(B/'超音速.glb'),export_format='GLB',use_selection=True,export_apply=True,export_animations=False,export_yup=True,export_cameras=False,export_lights=False,export_extras=False)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(B/'超音速.blend'),compress=True)
if 'test' in args:
    draft()
    for n,a in [('front',(0,5.5,10.98,(0,.04,4.47),31,False)),('angled',(35,12,11.26)),('back',(199,13,11.65)),('face',(12,12,3.05,(0,-.27,6.78),12,False,970,990)),('side',(90,3,10.25,(0,.42,4.48),34,True,710,1180))]:
        shot(*a);render(D/(n+'.png'))
elif (D/'studio.py').exists():
    exec((D/'studio.py').read_text(encoding="utf-8-sig"))

