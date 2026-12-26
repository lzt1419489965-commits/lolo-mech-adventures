import bpy as b,sys,math
from mathutils import Vector as V
from pathlib import Path
D=Path(__file__).parent
S=b.context.scene
C=next(c for c in b.data.collections if c.name.startswith('02 '))
h=b.data.objects['颈部旋转']
print('HEAD',h.matrix_world,[(o.name,o.active_material.name) for o in h.children])
if '精修版.blend' in b.data.filepath and (D/'fix.py').exists():exec((D/'fix.py').read_text(encoding='utf8'))
import bmesh
for ob in h.children:
 bm=bmesh.new();bm.from_mesh(ob.data)
 if any(not e.is_manifold for e in bm.edges):print('MAT manifold',ob.name)
 bm.free()
print('INFO',len(h.children),len(S.timeline_markers),S.frame_current)
S.frame_set(1)
S.timeline_markers.clear()
for o in S.objects:
 if o.type=='MESH' or o.type=='FONT':o.hide_render=o.parent!=h
cam=S.camera
cam.data.type='ORTHO';cam.data.ortho_scale=1.45
S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=12;S.cycles.use_denoising=True
S.render.resolution_x=S.render.resolution_y=680;S.render.resolution_percentage=100
S.render.film_transparent=True
for i,ang in enumerate([0,54,174]):
 v=math.radians(ang)
 cam.location=h.matrix_world@V((6*math.sin(v),-6*math.cos(v),.95))
 cam.rotation_euler=(h.matrix_world@V((0,-.055,.57))-cam.location).to_track_quat('-Z','Y').to_euler()
 S.render.filepath=str(D/(str(i)+'.png'));b.ops.render.render(write_still=True)
