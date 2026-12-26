from pathlib import Path
import bpy as b,bmesh,sys,math
from mathutils import Vector as V
from math import pi,sin,cos,radians
D=Path(__file__).resolve().parent
S=b.context.scene
h=b.data.objects['颈部旋转']
body=h.parent
C=h.users_collection[0]
args=sys.argv[sys.argv.index('--')+1:]
if 'build' in args:exec((D/'sculpt.py').read_text(encoding='utf8'))
for f in (75,1,45,110):
 S.frame_set(f)
 print('HEAD',f,tuple(h.rotation_quaternion))
for o in (h,b.data.objects['颈部轴套'],b.data.objects['颈部底座'],b.data.objects['颈部球轴'],b.data.objects['锁骨平台']):
 print('NECK',o.name,tuple(o.location),tuple(o.scale),tuple(o.dimensions),o.parent.name)
for o in h.children:
 bm=bmesh.new();bm.from_mesh(o.data)
 if any(not e.is_manifold for e in bm.edges):print('BAD',o.name)
 bm.free()
print('CHECK',S.name,len(S.timeline_markers),len(h.children))
S.frame_set(1)
S.timeline_markers.clear()
cam=S.camera
S.render.resolution_percentage=100
S.cycles.device='CPU'
S.cycles.samples=12 if 'final' in args else 4
S.cycles.use_denoising=True
S.render.image_settings.file_format='PNG'
if 'lights' in args:
 for o in S.objects:
  if o.type=='LIGHT':
   o.data.specular_factor=.29
   if o.name in ('补光','主灯'):o.visible_glossy=False
S.render.image_settings.color_mode='RGBA'
for label,ang,el,z,shift,dist,width,rx,ry in [('reach',22,1,.039,.81,12,6.19,1128,564),('guard',0,1,.102,.061,14,5.32,873,540),('turn',-4,-5,-.04,.24,14,5.3,786,510),('tilt',-11,2,.15,-.01,14,4.22,789,429),('ref',5,4,.065,.365,11,3.15,682,600),('portrait',-9,3,.246,0,12,3.065,930,680),('left',-20,4,-.032,.34,12.4,5.84,936,580),('low',24,-15,-.107,.318,13.3,8.75,1104,622),('face',0,1,.56,0,9,1.625,600,570),('side',51,6,.56,0,8,1.67,600,570),('back',176,4,.56,0,8,1.645,600,570),('front',12,5,.13,0,11,4.4,1100,760),('pose',2,1,.28,0,8,3.36,730,510),('profile',87,0,.54,0,9,1.8,600,570),('iso',-36,16,.52,0,9,1.85,600,570)]:
 if label not in args:continue
 S.frame_set(75 if label in ('pose','reach') else (45 if label=='guard' else 1))
 if label in ('turn','guard','tilt','reach'):
  from mathutils import Euler
  if h.animation_data:h.animation_data_clear()
  h.rotation_quaternion=Euler(tuple(map(radians,{'reach':(5,0,22),'turn':(-11,0,46),'guard':(7,0,0),'tilt':(7,0,12)}[label]))).to_quaternion()
 elif not h.animation_data:
  from mathutils import Euler
  h.rotation_quaternion=Euler((-.139 if label=='pose' else .015,0,.014)).to_quaternion()
 iso=label in ('side','back','face','profile','iso')
 for o in S.objects:
  if o.type in ('MESH','CURVE','FONT') and o.parent!=h :
   if iso:o.hide_render=True
 S.render.film_transparent=iso
 ang=radians(ang);el=radians(el)
 target=h.matrix_world.translation+V((cos(ang)*shift,sin(ang)*shift-.045,z))
 cam.location=target+V((sin(ang)*cos(el),-cos(ang)*cos(el),sin(el)))*dist
 cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.type='PERSP';cam.data.sensor_width=36;cam.data.sensor_fit='HORIZONTAL';cam.data.lens=dist*36/width
 mult=(1.5 if not iso else 1.65) if 'final' in args else 1
 S.render.resolution_x=round(rx*mult);S.render.resolution_y=round(ry*mult)
 S.render.filepath=str(D/(('old-' if 'old' in args else '')+label+'.png'))
 b.ops.render.render(write_still=True)

