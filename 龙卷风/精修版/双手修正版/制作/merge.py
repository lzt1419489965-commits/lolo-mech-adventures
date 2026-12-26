import bpy as b,math,sys
from pathlib import Path
from mathutils import Vector as V,Quaternion
base=Path(__file__).resolve().parent
srcdir=base.parents[1]/'制作'
# Rebuild from the original finger-corrected source against the face revision.
recipe=(srcdir/'proportion.py').read_text(encoding='utf-8-sig')
recipe=recipe[:recipe.index("fast='--draft'")].replace('D=Path(__file__).resolve().parent','D=srcdir').replace("out=D.parent/'指节校正版'","out=base")
assert '分件展开' in b.context.scene.objects['颈部旋转']
exec(compile(recipe,str(srcdir/'proportion.py'),'exec'))
def bevel_joint(o,at_z,inward,amount,upper):
 bm=bmesh.new()
 bm.from_mesh(o.data)
 sep=.0035
 normal=(V(inward)*amount+V((0,0,1 if upper else -1))).normalized()
 plane=V((0.,0.,at_z+(-sep if upper else sep)))
 r=bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],dist=.000005,plane_co=plane,plane_no=normal,clear_outer=True)
 border=[e for e in bm.edges if e.is_boundary]
 if border:bmesh.ops.holes_fill(bm,edges=border,sides=0)
 bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
 assert all(e.is_manifold for e in bm.edges),o.name
 bm.to_mesh(o.data);bm.free()
def joint_pair(a,d,l,inward,degrees):
 slope=math.tan(R(degrees/2))
 bevel_joint(a,-l,inward,slope,False)
 bevel_joint(d,0,inward,slope,True)
def trim(tag,s):
 # Mitred undersides retain the outside profile and open up around the recessed pivot.
 for digit in ['外指','食指','中指']:
  a,d,e=[S.objects[tag+digit+str(i)+' · 橙甲'] for i in (1,2,3)]
  joint_pair(a,d,.24,(0,-1,0),59)
  joint_pair(d,e,.235,(0,-1,0),75)
  # Palm ends at the underside of the first hinge.
  bevel_joint(a,-.029,(0,-1,0),1.14,True)
 a,d,e=[S.objects[tag+'拇指'+i+' · 橙甲'] for i in ('根','中节','末节')]
 joint_pair(a,d,.248,(s,0,0),66)
 joint_pair(d,e,.216,(s,0,0),34)
 ball=S.objects[tag+'腕球']
 bm=bmesh.new();bm.from_mesh(ball.data)
 bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.00001)
 bm.to_mesh(ball.data);bm.free()
def keys(o,path):
 for fc in o.animation_data.action.layers[0].strips[0].channelbags[0].fcurves:
  if fc.data_path==path:yield fc
for tag,s in [('左',1),('右',-1)]:
 trim(tag,s)
 h=S.objects[tag+'腕关节'];blade=S.objects[tag+'旋翼刀']
 S.frame_set(75)
 thumb=S.objects[tag+'拇指 · 对掌']
 thumb.location.z+=.026
 oppose=(Quaternion((0,1,0),R(-s*13.6))@thumb.rotation_euler.to_quaternion()).to_euler('XYZ')
 for f in (1,45,75,110):
  key(thumb,'rotation_euler',f,oppose)
 # Lead with thumb abduction so the fingers can lift clear of it.
 key(thumb,'rotation_euler',118,(R(-95),R(s*4),R(-s*17)))
 key(thumb,'rotation_euler',126,(R(-57),R(s*34),R(-s*10)))
 # Make the hilt round in wrist space even where the prop's blade is scaled.
 grip=S.objects[tag+'握把']
 grip.scale.x=1/blade.scale.z
 # Retain the donor's wrist orientation for back-mounted rotors and the open pose.
 old={}
 for f in (1,45,75,110,140):
  S.frame_set(f)
  old[f]=(h.rotation_quaternion.copy(),blade.rotation_quaternion.copy(),h.location.copy(),blade.location.copy())
 prev=None
 for f in (45,1,75,110,140):
  q,w,hl,wl=old[f]
  if f<110:
   # Roll around the grip for socket clearance. The guard stays at the same end during interpolation.
   a={1:0,45:-22 if s>0 else -19,75:-15 if s>0 else 0}[f]
   corr=Quaternion((1,0,0),R(a))
   if f==1:corr @= Quaternion((0,0,1),pi)
   q=q@corr
   w=corr.inverted()@w
   w.w=0;w.x=0;w.normalize()
   hl.z-={1:0,45:.073 if s>0 else .072,75:.049 if s>0 else 0}[f]
   wl=V((0,-.092,-.668))
  if f==45:
   S.frame_set(f)
   localup=h.parent.matrix_world.to_quaternion().inverted()@V((0,0,1))
   q=Quaternion(localup,R(-11.7))@q
   prev=(q,w)
  elif f<110:
   if q.dot(prev[0])<0:q.negate()
   if w.dot(prev[1])<0:w.negate()
   if f==1 and s*q.z<0:q.negate()
   if f==75 and s<0 and q.z>0:q.negate()
  key(h,'rotation_quaternion',f,q)
  key(blade,'rotation_quaternion',f,w)
  key(h,'location',f,hl)
  key(blade,'location',f,wl)
 if s>0:
  key(h,'location',32,(0,0,-2.065))
 if s<0:
  key(h,'location',58,(0,0,-2.065))
  S.frame_set(28)
  ax=h.parent.matrix_world.to_quaternion().inverted()@V((1,0,0))
  key(h,'rotation_quaternion',28,Quaternion(ax,R(7))@h.rotation_quaternion)
 for ob in (h,blade):
  for path in ('location','rotation_quaternion'):
   for fc in keys(ob,path):
    for k in fc.keyframe_points:
     if k.co.x>=75:k.interpolation='CONSTANT'
    fc.update()
S.frame_set(75)
S.camera=S.objects["参考视角"]
b.context.view_layer.update()
# The opening view uses the original full-body camera, with both hilts visible.
for ar in b.context.screen.areas:
 if ar.type=='VIEW_3D':
  ar.spaces.active.region_3d.view_perspective='CAMERA'
  ar.spaces.active.region_3d.view_camera_zoom=1
  ar.spaces.active.region_3d.view_camera_offset=(0,0)
  ar.spaces.active.overlay.show_overlays=False
note.clear()
note.write('左右手分别位于 09 号集合。每手有三根分节手指及独立拇指。选择对应的屈伸、对掌和弯曲节点可调整指节。\n第 75 帧为横刀突进。第 110 帧旋翼转到背部，手指保持握拳。第 140 帧为展掌特写。\n握刀时刀柄沿腕关节的局部 X 轴，握持中心位于 (0, -0.092, -0.668)。')
guide=b.data.texts['使用说明']
txt=guide.as_string().replace('\\n','\n').replace('110 背负旋翼。','110 背负旋翼 ｜ 140 展掌。')
guide.clear();guide.write(txt)
p=base/'trial.blend' if '--final' not in sys.argv else base.parent/'龙卷风·双手修正版.blend'
b.ops.wm.save_as_mainfile(filepath=str(p),compress=True,copy=True)
