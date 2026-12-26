from pathlib import Path
import bpy as b, math,sys
from mathutils import Vector as V
from math import pi
S=b.context.scene
D=Path(__file__).resolve().parent
args=sys.argv[sys.argv.index('--')+1:]
fina='final' in args
old='old' in args
S.frame_set(75)
cam=S.camera
src=cam.matrix_world.translation.copy()
S.timeline_markers.clear()
S.camera=cam
S.render.resolution_percentage=100
S.cycles.device='CPU'
S.cycles.samples=4 if fina else 3
S.cycles.use_denoising=True
S.render.image_settings.file_format='PNG'
S.render.image_settings.color_mode='RGB'
def shot(n,xy):
 S.render.resolution_x,S.render.resolution_y=xy
 S.render.filepath=str(D/(('before-' if old else 'final-' if fina else 'draft-')+n+'.png'))
 b.ops.render.render(write_still=True)
if 'full' in args:shot('full',(1726,1468) if fina else (760,650))
cam.data.type='PERSP';cam.data.sensor_fit='HORIZONTAL';cam.data.sensor_width=36
cam.data.shift_x=cam.data.shift_y=0
for t,side in [('右','R'),('左','L')]:
 for f,n,ang,z,width in [(75,side,'scene',-.5,1.76),(45,side+'45','scene',-.47,1.94),(1,side+'1','scene',-.47,1.90),(75,side+'grip','palm',-.495,1.62),(75,side+'end','end',-.48,1.65),(110,side+'fist','side',-.5,1.63),(140,side+'open','palm',-.78,2.12)]:
  if n not in args:continue
  S.frame_set(f);S.camera=cam
  h=S.objects[t+'腕关节']
  m=h.matrix_world.copy()
  cen=m@V((0,-.06,-.433)) if False else m@V((0,0 if f==140 else -.079,z))
  if ang=='scene':
   eye=src if f==75 else V((.1,-17,6.35))
  else:
   v={'palm':(-1.47,-6,-1.33),'end':(5,-2.65,-.96),'side':(-5,-2,-1.2)}[ang]
   eye=cen+m.to_quaternion()@V((v[0]*(1 if t=='左' else -1),v[1],v[2]))
  cam.location=eye
  cam.data.clip_start=(cen-eye).length-1.1
  cam.rotation_euler=((cen-eye).to_track_quat('-Z','Y') if ang=='scene' else m.to_quaternion()@(-V((v[0]*(1 if t=='左' else -1),v[1],v[2]))).to_track_quat('-Z','Y')).to_euler()
  if f==140:cam.rotation_euler.rotate_axis('Z',pi)
  cam.data.lens=(cen-eye).length*36/width
  shot(n,(620,508) if fina else (474,390))

