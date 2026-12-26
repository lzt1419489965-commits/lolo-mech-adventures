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

Flist=sys.argv[sys.argv.index('--')+1:]
frames=[int(i) for i in Flist] if Flist else list(range(1,141))
wings={}
pools={}
for t in '左右':
 h=s.objects[t+'腕关节'];w=s.objects[t+'旋翼刀']
 hand=pick(set(h.children_recursive)-set(w.children_recursive))
 weapon=pick(w.children_recursive)
 body=pick(set(s.objects)-set(hand)-set(weapon))
 palm=[o for o in hand if '腕' not in o.name]
 thumb=[o for o in hand if '拇指' in o.name]
 fingers=[[o for o in hand if i+'指' in o.name] for i in '食中外']
 pools[t]=[hand,weapon,body,palm,thumb,fingers,h,w]
 wings[t]=weapon
def cluster(ls):
 return [(min(i[0] for i in p),max(i[1] for i in p)) for p in zip(*(bounds(o) for o in ls))]
def broad(bb,o):return all(a<d and c<bb1 for (a,bb1),(c,d) in zip(bb,bounds(o)))
results={}
def report(n,pairs):
 for x,y in pairs:
  if coll(x,y):
   k=(n,short(x),short(y))
   results.setdefault(k,[]).append(f)
for f in frames:
 s.frame_set(f);dg=b.context.evaluated_depsgraph_get();bbs={};trees={}
 for t in '左右':
  hand,weapon,body,palm,thumb,fingers,h,w=pools[t]
  neighbors=[o for o in body if o not in wings['左']+wings['右']]
  bh=cluster(hand)
  report('刀/手',itertools.product(weapon,hand))
  report('手/身',itertools.product(palm,[o for o in neighbors if broad(bh,o)]))
  if f<110:
   bw=cluster(weapon)
   report('刀/身',itertools.product(weapon,[o for o in neighbors if broad(bw,o)]))
   if t=='左':report('刀/刀',itertools.product(weapon,wings['右']))
  if f in frames:
   for i,u in enumerate([thumb]+fingers):
    for v in fingers[i:]:report('指/指',itertools.product(u,v))
   for same in [thumb]+fingers:report('同指甲片',itertools.combinations([o for o in same if '橙甲' in o.name],2))
   report('掌/指甲',itertools.product([o for o in palm if '指' not in o.name],[o for o in palm if '指1 · 橙甲' in o.name]))
   report('指/掌',itertools.product([o for o in palm if '指' not in o.name],[o for o in palm if '指' in o.name and '指1' not in o.name and '指根' not in o.name]))
print('Checked',len(frames),'frames',len(results),'intersecting pairs')
for k,v in results.items():print(*k,' '.join(str(i) for i in v[:20]),'...' if len(v)>20 else '')

if not Flist:
 Path(__file__).with_name("mesh_report.txt").write_text('模型文件 '+Path(b.data.filepath).name+'\n逐帧检查 '+str(len(frames))+' 帧\n检查范围为手与刀、各指之间、同指相邻橙甲、掌面和指尖、手掌及各指与机身，握刀阶段另检查双刀之间及刀与机身。\n固定插接的腕球、轴套、指节内骨等装配接触不计入。\n检出相交组合 '+str(len(results))+'\n'+'\n'.join(str(k)+str(v) for k,v in results.items()),encoding='utf-8')
 assert not results

