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
for o in h.children_recursive:
 if o.type!="MESH":continue
 bm=bmesh.new();bm.from_mesh(o.data)
 if any(not e.is_manifold for e in bm.edges):print('BAD',o.name)
 bm.free()
print('CHECK',S.name,len(S.timeline_markers),len(h.children))
S.frame_set(1)
S.timeline_markers.clear()
cam=S.camera
S.render.resolution_percentage=100
S.cycles.device='CPU'
S.cycles.samples=9 if 'final' in args else 3
S.cycles.use_denoising=True
S.render.image_settings.file_format='PNG'
if 'lights' in args:
 for o in S.objects:
  if o.type=='LIGHT':
   o.data.specular_factor=.29
   if o.name in ('补光','主灯'):o.visible_glossy=False
S.render.image_settings.color_mode='RGBA'
for label,ang,el,z,shift,dist,width,rx,ry in [('body',7,5,-3.55,0,23,16.9,960,710),('bust',-9,2,-.385,0,14,5.59,780,530),('reach',22,1,.039,.81,12,6.19,1128,564),('guard',0,1,.102,.061,14,5.32,873,540),('turn',-4,-5,-.04,.24,14,5.3,786,510),('tilt',-11,2,.15,-.01,14,4.22,789,429),('ref',7,4,.07,.37,11,3.15,728,640),('portrait',-10,3,.294,0,12,3.28,930,680),('left',-20,4,-.032,.34,12.4,5.84,936,580),('low',24,-15,-.107,.318,13.3,8.75,1104,622),('front',12,5,.13,0,11,4.4,1100,760),('under',67,-26,.4,0,8,1.88,600,570),('detail',88,-10,.419,-.314,12,.644,592,480),('nose',86,-10,.437,-.241,12,.744,592,480),('match',88,-11,.297,.078,12,1.78,514,654),('parts',0,2,.5,0,14,2.97,1000,640),('bare',-5,1,.396,0,8,1.88,540,540),('eyes',-5,-3,.396,0,8,1.88,540,540),('white',5,2,.396,0,8,1.88,540,540),('face',0,2,.4,0,9,1.88,600,570),('side',46,0,.4,0,8,1.88,600,570),('rear',203,-6,.4,0,8,1.88,600,570),('back',174,-4,.396,0,8,1.88,600,570),('profile',72,1,.4,0,9,1.88,600,570),('iso',128,-10,.4,0,9,1.88,600,570)]:
 if label not in args:continue
 S.frame_set(75 if label in ('pose','reach') else (45 if label=='guard' else 1))
 if label in ('turn','guard','tilt','reach'):
  from mathutils import Euler
  if h.animation_data:h.animation_data_clear()
  h.rotation_quaternion=Euler(tuple(map(radians,{'reach':(5,0,22),'turn':(-11,0,46),'guard':(7,0,0),'tilt':(7,0,12)}[label]))).to_quaternion()
 elif not h.animation_data:
  from mathutils import Euler
  h.rotation_quaternion=Euler((-.139 if label=='pose' else .015,0,.014)).to_quaternion()
 iso=label in ('detail','nose','match','side','rear','back','face','profile','iso','parts','bare','eyes','white','under')
 if '分件展开' in h:
  h['分件展开']=float(label=='parts');h.update_tag();b.context.view_layer.update()
  print('PARTS',label,[(o.name,round(o.location.x,3)) for o in h.children])
 for o in S.objects:
  if o.type in ('MESH','CURVE','FONT') and o not in h.children_recursive :
   if iso:o.hide_render=True
  if o in h.children_recursive and o.type=='MESH' and iso:
   o.hide_render=int(o.parent.name[:2])>dict(under=1,bare=1,eyes=2,white=3).get(label,5) if o.parent!=h else False
 S.render.film_transparent=iso
 ang=radians(ang);el=radians(el)
 target=h.matrix_world.translation+V((cos(ang)*shift,sin(ang)*shift-.045,z))
 cam.location=target+V((sin(ang)*cos(el),-cos(ang)*cos(el),sin(el)))*dist
 cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
 if label in ('match','nose','detail'):cam.rotation_euler.rotate_axis('Z',radians(9.7))
 cam.data.type='PERSP';cam.data.sensor_width=36;cam.data.sensor_fit='HORIZONTAL';cam.data.lens=dist*36/width
 mult=(1.18 if not iso else 1.29) if 'final' in args else 1
 S.render.resolution_x=round(rx*mult);S.render.resolution_y=round(ry*mult)
 S.render.filepath=str(D/(('old-' if 'old' in args else '')+label+'.png'))
 b.ops.render.render(write_still=True)

