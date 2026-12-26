import bpy as b
from mathutils import Vector
S=b.context.scene
assert S.frame_current==75
print('loaded',S.name,len(S.objects))
for f in [1,45,75,110,140]:
 S.frame_set(f);b.context.view_layer.update()
 print(f,S.camera.name)
 for tag in '左右':
  h=S.objects[tag+'腕关节'];bl=S.objects[tag+'旋翼刀']
  if f in [1,45,75]:
   assert abs(bl.matrix_local.col[0].xyz.normalized().x)>.999
  else:assert abs(bl.matrix_world.translation.y-2.213)<.001
  if f==140:
   for n in ['食指','中指','外指']:
    cs=[S.objects[tag+n+str(i)+' · 屈伸'] for i in [1,2,3]]
    ls=[-c.location.z for c in cs[1:]]+[-min(v.co.z for v in S.objects[tag+n+'3 · 橙甲'].data.vertices)]
    print(tag+n,[round(t,4) for t in ls])
    assert .98<ls[0]/ls[1]<1.05 and .77<ls[2]/ls[1]<.9
  if f!=75:continue
  distances=[]
  for ob in h.children_recursive:
   if ob.type!='MESH' or ob in bl.children_recursive: continue
   M=h.matrix_world.inverted()@ob.matrix_world
   vert=[M@v.co-bl.location for v in ob.data.vertices]
   best=99
   for e in ob.data.edges:
    a,c=[vert[j].yz for j in e.vertices]
    d=c-a
    t=max(0,min(1,-a.dot(d)/max(d.length_squared,1e-10)))
    best=min(best,(a+t*d).length)
   distances.append((round(best-.087,5),ob.name))
  print('handle clearance',sorted(distances)[:7])
print('DONE')