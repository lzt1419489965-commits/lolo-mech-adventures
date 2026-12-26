import bpy as b, math, sys, itertools
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from pathlib import Path
s=b.context.scene
def detail(o):return o.name
def tree(o):
 if o not in trees:
  e=o.evaluated_get(dg);m=e.to_mesh()
  vs=[e.matrix_world@v.co for v in m.vertices]
  m.calc_loop_triangles()
  ts=[tuple(p.vertices) for p in m.loop_triangles]
  trees[o]=BVHTree.FromPolygons(vs,ts,all_triangles=True)
  e.to_mesh_clear()
 return trees[o]
def bounds(o):
 if o not in bbs:
  e=o.evaluated_get(dg);vs=[e.matrix_world@V(v) for v in e.bound_box]
  bbs[o]=[(min(t),max(t)) for t in zip(*vs)]
 return bbs[o]
def coll(x,y):
 if all(a<d and c<bb for (a,bb),(c,d) in zip(bounds(x),bounds(y))):
  return len(tree(x).overlap(tree(y)))
 return 0
def pick(ls):return sorted([o for o in ls if o.type=='MESH' and not o.hide_render],key=detail)
def skip(x,y):
 a=x.name[1:];b=y.name[1:]
 if x.parent==y.parent and x.parent.type=='EMPTY' and ('指' in x.parent.name):return True
 if a.startswith("腕") and b.startswith("腕"):return True
 return False
def short(x):return x.name.replace(' · ','').replace('护板','').replace('橙甲','甲').replace('末端内衬','衬').replace('关节','轴').replace('内骨','芯')

for f in [75]:
 s.frame_set(f);dg=b.context.evaluated_depsgraph_get();bbs={};trees={}
 for t in '左右':
  h=s.objects[t+'腕关节'];w=s.objects[t+'旋翼刀'];seg=pick(set(h.children_recursive)-set(w.children_recursive))
  pts=[h.matrix_world@(w.location+V((i/500,0,0))) for i in range(-280,281)]
  cl=sorted([(round(min(tree(o).find_nearest(p)[3] for p in pts)-.087,5),o.name) for o in seg])
  print(t,cl[:10])
  for suff in ['1 · 橙甲','2 · 橙甲','3 · 橙甲']:
   rng=[]
   for x in ['食指','中指','外指']:
    o=s.objects[t+x+suff].evaluated_get(dg)
    xx=[(h.matrix_world.inverted()@(o.matrix_world@v.co)).x for v in o.data.vertices]
    rng.append((min(xx),max(xx)))
   rng.sort()
   print(suff,[round(rng[i+1][0]-rng[i][1],6) for i in range(2)])
print('camera',s.camera.name)
for a in b.context.screen.areas:
 if a.type=='VIEW_3D':
  r=a.spaces.active.region_3d
  print('view',r.view_location,r.view_distance,r.view_rotation)
print(b.data.texts['使用说明'].as_string()[:360])
