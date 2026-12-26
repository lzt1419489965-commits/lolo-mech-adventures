import os
src=(D.parent.parent/'制作/assemble.py').read_text(encoding='utf8')
exec(src[src.index('def mat'):src.index('O=mat(')]+src[src.index('def node'):src.index('from mathutils import Euler')])
b.context.preferences.filepaths.save_version=0
g=b.data.objects['03 白色面甲']
W=b.data.objects['面甲 · 折角护罩'].data.materials[0]
W3=b.data.objects['面甲 · 折角护罩'].data.materials[2]
W2=b.data.objects['面甲 · 折角护罩'].data.materials[1].copy()
W2.name='脸罩 · 阴面冷白'
W2.diffuse_color=(.50,.553,.632,1)
W2.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=W2.diffuse_color
K=b.data.materials['石墨']
for o in list(g.children):b.data.objects.remove(o,do_unlink=True)
orig=set(h.children)
def finish(o,d,angle=23):
 m=o.modifiers.new('圆角','BEVEL');m.width=d;m.segments=4;m.harden_normals=True;m.angle_limit=radians(angle)
 o.modifiers.new('面板法线','WEIGHTED_NORMAL')
 return o
def apply(o,m):
 b.context.view_layer.objects.active=o
 b.ops.object.modifier_apply(modifier=m.name)
def cut(o,loc,dims,r):
 a=box('槽模',h,loc,dims,K,r)
 for m in list(a.modifiers):apply(a,m)
 m=o.modifiers.new('开槽','BOOLEAN');m.operation='DIFFERENCE';m.object=a
 apply(o,m)
 b.data.objects.remove(a,do_unlink=True)
def clean(a):
 bm=bmesh.new();bm.from_mesh(a.data)
 bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.00004)
 bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(a.data);bm.free()
def arc(t,p):return math.copysign(abs(t)**p,t)
def dome(n,prof,m,p=.7):
 return loft(n,h,[[(w*arc(cos(i*pi/48),p),y+r*arc(sin(i*pi/48),p),z) for i in range(96)] for z,w,r,y in prof],m,0,smooth=True)
def mirror(cols):return [[(-x,y,z) for x,y,z in col] for col in cols[:0:-1]]+cols
def mask(n,cols,m,d=.005,th=.09):
 rows=[c+[(x,y+th,z) for x,y,z in reversed(c)] for c in cols]
 return loft(n,h,rows,m,d)
# The side of the mask has one folded return, with a nearly vertical diagonal in profile.
# bottom, break line, eye rim. The lower panel meets the upper panel at an offset fillet.
guides=[
((0,-.476,.012),(0,-.524,.17),(0,-.514,.406)),
((.06,-.47,.014),(.06,-.519,.158),(.06,-.507,.389)),
((.112,-.465,.027),(.113,-.507,.145),(.112,-.498,.366)),
((.132,-.46,.032),(.135,-.497,.123),(.135,-.49,.36)),
((.147,-.451,.036),(.155,-.473,.106),(.157,-.479,.362)),
((.159,-.436,.04),(.177,-.456,.091),(.18,-.465,.38)),
((.17,-.415,.042),(.206,-.441,.127),(.212,-.444,.409)),
((.174,-.394,.04),(.245,-.412,.171),(.255,-.415,.446)),
((.18,-.368,.041),(.29,-.382,.218),(.294,-.389,.471)),
((.184,-.35,.04),(.313,-.364,.237),(.313,-.373,.484)),
((.192,-.314,.039),(.345,-.325,.236),(.349,-.33,.489)),
((.204,-.27,.038),(.373,-.25,.231),(.381,-.251,.487)),
((.222,-.239,.036),(.387,-.177,.223),(.394,-.165,.483)),
((.25,-.2,.033),(.394,-.134,.212),(.395,-.114,.471)),
((.283,-.17,.036),(.395,-.099,.202),(.394,-.084,.452))]
cols=[]
for i,(a,c,d) in enumerate(guides):
 a,c,d=map(V,(a,c,d))
 k=min(1,max(0,(i-3)/2))
 if i>=10: k*=1-(i-10)*.15
 n=V((min(1,i/9),-max(.18,1-i/15),0)).normalized()
 inset=V((min(1,i/7),-max(.19,1-i/14),0)).normalized()*.028*k
 edge=c-inset

 face=c.lerp(d,.53)+n*.005
 col=[a,a.lerp(edge,.23)+n*.006,edge.lerp(a,.125),edge.lerp(a,.044),c+V((0,0,.006*k)),c.lerp(d,.065)+n*.005,face,c.lerp(d,.84)+n*.003,d.lerp(c,.047)+n*.004,d]
 cols.append([tuple(v) for v in col])
rows=[]
for col in mirror(cols):
 rows.append(col+[(x*.862,y+.061,z+.004) for x,y,z in col[::-1]])
faces=[]
for a in (0,(len(rows)-1)*20):
 for j in range(9):faces.append((a+j,a+j+1,a+18-j,a+19-j))
for a in range(0,(len(rows)-1)*20,20):
 for j in range(20):
  u=a+j;v=a+(j+1)%20;faces.append((u,v,v+20,u+20))
plate=mesh('面甲 · 一体折边白甲',h,sum(rows,[]),faces,W,0)
plate.data.materials.append(W2);plate.data.materials.append(W3)
for f in plate.data.polygons:
 if f.index<18:continue
 a,j=divmod(f.index-18,20);i=max(a-14,13-a)
 if i>=5 and j<=3:f.material_index=1
 if i>=4 and j in (4,5,7,8):f.material_index=2
 if j in (9,19):f.material_index=1
for i in range(-2,3):
 x=i*.022+.00008
 cut(plate,(x,-.528,.212),(.006,.026,.057-.007*abs(i)),0)
 box('面甲 · 通气槽底',h,(x,-.516,.212),(.0058,.003,.056-.007*abs(i)),W2,.0006)
clean(plate);finish(plate,.004,20)
for o in set(h.children)-orig:
 o.parent=g;o.location-=g.location
b.context.view_layer.objects.active=h
b.context.view_layer.update()
if 'save' in args:b.ops.wm.save_as_mainfile(filepath=str(D/'龙卷风·脸罩精修版.blend'),compress=True,copy=True)
from mathutils.bvhtree import BVHTree
for o in g.children:
 if len(o.data.vertices)<150:continue
 for obj in (o,o.evaluated_get(b.context.evaluated_depsgraph_get())):
  me=obj.data
  me.calc_loop_triangles()
  tri=[tuple(t.vertices) for t in me.loop_triangles]
  tree=BVHTree.FromPolygons([v.co for v in me.vertices],tri,all_triangles=True)
  bad=[(i,j) for i,j in tree.overlap(tree) if i<j and not set(tri[i])&set(tri[j])]
  print('CHECK',o.name,len(bad),len(tri),o.location,g.location)
  if obj==o:
   for i,j in bad[:12]:
    print('PAIR',i,j, list(map(lambda k:tuple(round(x,3) for x in me.vertices[k].co),tri[i]+tri[j])))


