from pathlib import Path
from bpy_extras.object_utils import world_to_camera_view
out=Path(D).parent
testing='--final' not in sys.argv
if testing:out=Path(D)/'check'
coll('08 摄影棚')
S.world=b.data.worlds.new('中性漫反射');S.world.use_nodes=True
w=S.world.node_tree.nodes.get('Background')
w.inputs[0].default_value=(.589,.68,.749,1);w.inputs[1].default_value=.488
def aim(a,t):a.rotation_euler=(V(t)-a.location).to_track_quat('-Z','Y').to_euler()
def lamp(name,loc,target,power,sx,sy,color):
 light=b.data.lights.new(name,'AREA');light.energy=power;light.shape='RECTANGLE';light.size=sx;light.size_y=sy;light.color=color
 a=node(name,loc,None,light);aim(a,target)
lamp('主灯',(-4.84,-5.45,11.2),(0,0,5.67),918,4.5,6.2,(.88,.952,1))
lamp('主灯反光条',(-9,-1.7,9.5),(0,0,5.1),440,1.4,7,(.887,.953,1))
lamp('补光',(6.46,-7.6,7.9),(0,0,5),484,3.1,5.1,(1,.906,.829))
lamp('右侧暖光',(7.75,3.32,8.1),(0,0,6.4),679,2.4,5,(1,.48,.276))
lamp('顶光',(.78,4.1,14),(0,0,5.8),1090,6,3,(1,.897,.787))
lamp('背景暖光',(7.15,4.23,5.5),(6,8,5.2),1248,3.55,6,(1,.223,.073))
lamp('反光卡',(-6,3,6),(-6,7,5),373,6,4,(.871,.928,1))
bgmat=mat('暖灰 · 无缝纸','b7afa7',0,.721)
sweep=[(-38,-.052),(4,-.052)]+[(4+4.5*sin(i*pi/64),4.448-4.5*cos(i*pi/64)) for i in range(1,33)]+[(8.5,39)]
floor=mesh('弧形无缝影棚',None,[(x,y,z) for y,z in sweep for x in [-50,50]],[(j,j+1,j+3,j+2) for j in range(0,2*len(sweep)-2,2)],bgmat,0,smooth=True)
cam=node('参考视角',(0,-18,8),None,b.data.cameras.new('玩具摄影'));S.camera=cam
S.render.engine='CYCLES';S.cycles.samples=4 if testing else 10;S.cycles.use_denoising=True;S.cycles.max_bounces=5;S.cycles.sample_clamp_indirect=5
S.render.resolution_percentage=50 if testing else 100
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=-.218
b.context.preferences.filepaths.save_version=0
def base_level():
 return min((piece.matrix_world@v.co).z for piece in b.data.objects if piece.type=='MESH' and piece.name.startswith(('橙色滑橇','滑橇前端','滑橇侧轮','流线尾翼','小腿主壳')) for v in piece.data.vertices)
def view(frame,loc,focus,lens,width,height):
 S.frame_set(frame)
 floor.rotation_euler.z=atan2(loc[0],-loc[1])
 floor.location.x,floor.location.y=((-4.821,-4.821) if loc[1]>0 else (0,0))
 floor.location.z=base_level()+.052-(.405 if frame==75 else 0)
 cam.location=loc;aim(cam,focus);cam.data.lens=lens;cam.data.sensor_width=36;cam.data.sensor_fit='HORIZONTAL'
 S.render.resolution_x=width;S.render.resolution_y=height
 b.context.view_layer.update()
def hero():view(75,(1.133,-16.685,6.603),(.151,0,4.185),44.39,1334,1134)
hero()
for ob in C.objects:ob.hide_set(True)
for area in b.context.screen.areas:
 if area.type=='VIEW_3D':
  sp=area.spaces.active;sp.overlay.show_overlays=False;sp.shading.color_type='MATERIAL';sp.shading.light='STUDIO';sp.shading.show_cavity=True;sp.shading.cavity_type='WORLD';sp.shading.curvature_ridge_factor=1.2
  sp.region_3d.view_location=(0,0,4.9);sp.region_3d.view_distance=18;sp.region_3d.view_rotation=cam.rotation_euler.to_quaternion();sp.region_3d.view_perspective='CAMERA';sp.region_3d.view_camera_zoom=9
def save_release():
 S.cycles.device='CPU'
 # Camera markers preserve framing as the pose changes.
 for marker in S.timeline_markers:
  frame=marker.frame
  if frame==75:
   hero()
   marker.camera=cam
  else:
   if frame==1:pos,target,focal=(2.48,-27,8.9),(0,0,4.21),49.55
   if frame==45:pos,target,focal=(-1.459,-22.44,8.2),(0,0,4.39),52.6
   if frame==110:pos,target,focal=(19.91,15.411,11.267),(0,1.543,6.429),41
   view(frame,pos,target,focal,1334,1134)
   ob=node('镜头 · '+marker.name,pos,None,cam.data.copy())
   ob.rotation_euler=cam.rotation_euler;ob.hide_set(True)
   marker.camera=ob
  for key in ['location','rotation_euler']:floor.keyframe_insert(key,frame=frame)
 for layer in floor.animation_data.action.layers:
  for strip in layer.strips:
   for bag in strip.channelbags:
    for fc in bag.fcurves:
     for pt in fc.keyframe_points:pt.interpolation='CONSTANT'
 hero()
 S.camera=cam
 for area in b.context.screen.areas:
  if area.type=='VIEW_3D':area.spaces.active.camera=cam
 S.render.filepath='//输出/龙卷风_'
 S.name='龙卷风 · 机甲展示'
 note=b.data.texts.new('使用说明')
 note.write('时间轴 1 双刀展开 ｜ 45 交叉架刀 ｜ 75 横刀突进 ｜ 110 背负旋翼。各帧已绑定展示相机。\\n打开文件默认显示第 75 帧。按小键盘 0 退出相机视图，按 Alt+Z 切换透明显示。\\n模型按零件分组。转动各关节空物体可调整姿势，手握与背挂之间在第 110 帧切换。\\n由实拍视频和截图估算外形及比例，供造型展示。')
 b.ops.wm.save_as_mainfile(filepath=str(out/'龙卷风·精修版.blend'),compress=True)

def screen(p):
 xyz=world_to_camera_view(S,cam,V(p))
 return tuple(round(v,1) for v in (xyz.x*667,(1-xyz.y)*567))
def report():
 with open(Path(D)/'check'/'points.txt','w',encoding='utf8') as fp:
  def proj(n,p):print(n,screen(p),[round(x,2) for x in p],file=fp)
  for s,arm,fore,hand,blade,thigh,knee,wing,pod in joints:
   for ob,pt,n in [(pod,(0,-1.9,1.258),'炮顶'),(pod,(0,-1.9,-.504),'炮底'),(arm,(0,0,0),'肩'),(fore,(0,0,0),'肘'),(hand,(0,0,0),'腕'),(blade,(0,0,0),'刀柄'),(blade,(5.41*s,0,0),'刀尖'),(wing,(2.47*s,0,-.217),'翼尖'),(wing,(.105*s,-.2,.014),'轴'),(thigh,(0,0,0),'髋'),(knee,(0,-.4,0),'膝'),(knee,(0,-.88,-2.568),'小腿下缘'),(knee,(0,-1.706,-2.894),'足')]:
    proj(n,ob.matrix_world@V(pt))
  for ob,pt,n in [(head,(0,-.2,1.159),'头顶'),(head,(0,-.612,.02),'下巴'),(chassis,(0,-1.53,3.13),'胸顶'),(chassis,(0,-1.535,2.545),'胸标'),(chassis,(0,-1.421,.921),'窗底'),(root,(0,-1.089,3.911),'胯底')]:
   proj(n,ob.matrix_world@V(pt))
report()
def render(name):
 S.render.filepath=str(out/(name+'.png'));b.ops.render.render(write_still=True)
if '--saveonly' in sys.argv:save_release()
elif '--skip' not in sys.argv:render('横刀突进')
if '--all' in sys.argv or '--front' in sys.argv:
 view(1,(2.48,-27,8.9),(0,0,4.397),48.8,1696,1140);render('双刀展开')
 view(45,(-1.459,-22.44,8.2),(0,0,4.339),52.6,1380,1140);render('交叉架刀')
if '--all' in sys.argv:
 view(1,(19,20,12.66),(0,.228,4.398),52,1656,1220);render('背部结构')
if '--back' in sys.argv or '--all' in sys.argv:
 view(110,(19.91,15.411,11.267),(0,.879,6.429),56,1250,1500);render('背负旋翼')
if '--close' in sys.argv or '--front' in sys.argv:
 view(1,(.606,-16.9,7.04),(0,-.29,7.378),76,1590,1060);render('头部与座舱')
if '--close' in sys.argv:
 view(1,(16.22,-4.2,4.58),(0,1,1.382),76,1440,1080);render('起落架与风扇')
if '--saveonly' not in sys.argv and '--png-only' not in sys.argv and (not testing or '--testsave' in sys.argv):save_release()
