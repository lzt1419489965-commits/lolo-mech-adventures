import bpy as b,bmesh
from pathlib import Path
from mathutils import Vector as V
D=Path(__file__).resolve().parent
def snap():
 s=b.context.scene
 h=s.objects['颈部旋转']
 objs=[h]+list(h.children_recursive)
 names={o.name for o in objs}
 geo={o.name:tuple(tuple(v.co) for v in o.data.vertices) for o in objs if o.type=='MESH'}
 transforms={}
 for f in (1,45,75,110):
  s.frame_set(f)
  transforms[f]={o.name:tuple(round(k,5) for row in o.matrix_world for k in row) for o in objs}
 return names,geo,transforms
s=b.context.scene
print('Original',Path(b.data.filepath).name)
initial=snap()
b.ops.wm.open_mainfile(filepath=str(D.parent/'龙卷风·双手修正版.blend'))
s=b.context.scene
print('Saved',len(s.objects),s.frame_current,s.camera.name)
assert s.frame_current==75 and s.camera.name=='参考视角'
assert len(s.timeline_markers)==5 and s.frame_end==140
assert snap()==initial
print('head unchanged',len(initial[0]),len(initial[1]))
h=s.objects['颈部旋转']
assert len(h.children)==5 and h['分件展开']==0
pos=[]
for val in (0.,1.,0.):
 h['分件展开']=val;h.update_tag();b.context.view_layer.update()
 pos.append([tuple(o.location) for o in h.children])
 assert all(d.driver.is_valid for o in h.children for d in o.animation_data.drivers)
assert pos[0]==pos[2] and pos[0]!=pos[1]
print('5-piece slider ok')
s.frame_set(75)
dg=b.context.evaluated_depsgraph_get()
for t in '左右':
 w=s.objects[t+'腕关节'];d=s.objects[t+'旋翼刀']
 assert not any('手指轴' in o.name or '握刀拇指' in o.name or '手背甲' in o.name for o in w.children_recursive)
 col=b.data.collections['09 '+t+'手 · 三指与拇指']
 assert set(w.children_recursive)-{d}-set(d.children_recursive)==set(col.objects)-{s.objects['镜头 · 掌心']}
 meshes=[o for o in col.objects if o.type=='MESH']
 print(t,len(meshes))
 for o in meshes:
  for m in [o.data,o.evaluated_get(dg).data]:
   bm=bmesh.new();bm.from_mesh(m)
   assert all(e.is_manifold for e in bm.edges),o.name
   bm.free()
for f in range(1,141):
 s.frame_set(f)
 for t in '左右':
  d=s.objects[t+'旋翼刀']
  if f<110:
   assert d.matrix_local.col[0].xyz.normalized().x<-.999999
   assert (d.location-V((0,-.092,-.668))).length<1e-5
  else:
   assert abs(d.matrix_world.translation.y-2.213)<1e-4
  if f in (75,110,140):
   for i in '食中外':
    for k in '123':
     r=s.objects[t+i+'指'+k+' · 屈伸'].rotation_euler
     assert abs(r.x)<.04 if f==140 else abs(r.x)>1
 if f in (1,45,75,110,140):print('frame',f,s.camera.name)
print('All passed')
