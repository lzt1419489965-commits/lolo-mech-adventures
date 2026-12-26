from mathutils import Euler,Matrix
from math import sqrt,acos,atan2
for m,r,coat in [(O,.26,.25),(A,.255,.19),(B,.3,.21),(W,.29,.15),(H,.21,.31),(G,.17,.49),(K,.38,.18)]:
 p=m.node_tree.nodes.get('Principled BSDF').inputs
 p['Roughness'].default_value=r;p['Coat Weight'].default_value=coat;p['Coat Roughness'].default_value=r*.57
 if m in [O,B,W,A]:p['Metallic'].default_value=.055
ruby=mat('深红熏玻璃','2c0e10',.086,.245)
ruby.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value=.029
gap=mat('分模暗线','953a18',.045,.37)
def loopmesh(n,p,a,r,h,m,axis,inner,bevel=.012):
 pts=sum([ring(z,r0,52) for z,r0 in [(-h/2,r),(h/2,r),(h/2,inner),(-h/2,inner)]],[])
 f=[(j*52+i,j*52+(i+1)%52,((j+1)%4)*52+(i+1)%52,((j+1)%4)*52+i) for j in range(4) for i in range(52)]
 ob=mesh(n,p,pts,f,m,bevel,a)
 if axis==0:ob.rotation_euler.y=pi/2
 if axis==1:ob.rotation_euler.x=pi/2
 return ob
def wire(n,p,pts,m,r=.009):
 cr=b.data.curves.new(n,'CURVE');cr.dimensions='3D';cr.resolution_u=2;cr.bevel_depth=r;cr.bevel_resolution=2;cr.use_fill_caps=True
 spl=cr.splines.new('POLY');spl.points.add(len(pts)-1)
 for pt,co in zip(spl.points,pts):pt.co=(*co,1)
 cr.materials.append(m);return node(n,(0,0,0),p,cr)
def badge(p,x,y,z,w,m,rot=0):
 # Contour traced from the insignia on the nose panel.
 path=[(447,208),(460,212),(460,215.6),(474,214),(472,224.5),(456,228),(456,230.1),(472,227.3),(476,231.2),(471,250),(456,249.4),(456,252.1),(468,252.6),(466,258),(464,258),(463,262.5),(452,268),(443,268),(431,262.5),(430,258),(428,258),(426,252.6),(438,252.1),(438,249.4),(423,250),(418.6,231.2),(422.3,227.3),(438,230.1),(438,228),(422,224.5),(420,214),(434,215.6),(434,212)]
 c=b.data.curves.new('机车族 · 镂空移印','CURVE');c.dimensions='2D';c.resolution_u=2;c.fill_mode='BOTH';c.extrude=.0036
 for line in [path]+[[(447+s*u,v) for u,v in points] for s in [-1,1] for points in [[(6.6,236.6),(20.5,234.7),(16.7,239.4),(8,239.4)],[(7.2,242.4),(17.8,242.8),(15.7,245.7),(6.9,245.1)]]]:
  sp=c.splines.new('POLY');sp.points.add(len(line)-1)
  for pt,(u,v) in zip(sp.points,line):pt.co=((u-447)/60*w,(238-v)/60*w,0,1)
  sp.use_cyclic_u=True
 c.materials.append(m)
 a=node('白色翼徽' if m==W else '红色胸徽',(x,y,z),p,c);a.rotation_euler=(pi/2,rot,0)
 return a
coll('01 机体 · 救援座舱')
root=node('总控 · 龙卷风',(0,0,0));body=node('腰轴',(0,0,4.85),root)
shell('机身主壳',body,(0,0,0),[(.04,1.72,1.82,.23,.171),(.66,2.074,2.1,.28,.231),(2.87,2.712,2.343,.36,.236),(3.239,2.45,2.022,.243,.19)],O,.081)
cyl('腰部回转轴',body,(0,0,.109),.624,.343,T)
shell('前舱下护板',body,(0,0,0),[(.174,.987,1.087,.164,-.417),(.715,2.037,1.66,.331,-.522)],O,.031)
shell('缓冲胶垫',body,(0,0,0),[(.71,2.047,1.779,.331,-.485),(.9,2.14,1.879,.373,-.432)],K,.018)
shell('黄色警戒带',body,(0,0,0),[(.745,2.082,1.83,.335,-.47),(.854,2.144,1.875,.369,-.448)],Y,.016)
# Front and side panes share the same changing angles as the white shell.
layers=[(.889,.709,1.074,-1.383,-.714,.617),(1.94,.935,1.428,-1.527,-.749,.636),(3.055,.935,1.428,-1.527,-.749,.636),(3.143,.907,1.371,-1.497,-.724,.622)]
rows=[]
for z,f,w,y,corner,rear in layers:
 rows.append([(x,yy,z) for x,yy in [(-f,y),(f,y),(w,corner),(w,rear-.153),(w-.174,rear),(-w+.174,rear),(-w,rear-.153),(-w,corner)]])
loft('直升机座舱壳',body,rows,W,.032)
panel('正面挡风玻璃',body,[(-.838,-1.547,1.887),(.838,-1.547,1.887),(.602,-1.415,.955),(-.602,-1.415,.955)],G,.046,1,.019)
badge(body,0,-1.533,2.48,.573,H)
for s in (-1,1):
 for h in [2.26,2.855]:ball('舱盖铆钉',body,(s*.498,-1.523,h),(.054,.031,.054),W)
 def cornerpt(u,z):
  t=max(0,min(1,(1.94-z)/1.051))
  return (s*((.935-.226*t)*(1-u)+(1.428-.354*t)*u+.015),(-1.527+.144*t)*(1-u)+(-.749+.035*t)*u-.018,z)
 for name,pts,m in [('上侧舷窗',[(.054,2.023),(.054,3.001),(.962,2.68),(.962,2.191)],ruby),('下侧舷窗',[(.061,1.899),(.97,2.095),(.97,.952),(.061,.952)],G)]:
  points=[cornerpt(u,z) for u,z in pts]
  lift=.031 if name=='下侧舷窗' else .004
  loft(name,body,[[(x+s*lift,y-lift*.59,z) for x,y,z in points],[(x-s*.041,y+.048,z) for x,y,z in points]],m,.012)
 # Flush lettering on the flat waist of the cabin, sloped like its lower half.
 t=b.data.curves.new('RESCUE','FONT');t.body='RESCUE';t.align_x='CENTER';t.align_y='CENTER';t.size=.365;t.extrude=.004;t.offset=.009;t.materials.append(H)
 a=node('救援标识',(s*1.438,-.257,2.032),body,t);a.rotation_euler=(0,-pi/2,pi if s>0 else 0)
 b.context.view_layer.update()
 me=b.data.meshes.new_from_object(a.evaluated_get(b.context.evaluated_depsgraph_get()))
 am=a.matrix_basis.copy()
 for v in me.vertices:
  w=am@v.co;w.x-=s*max(0,1.94-w.z)*.337;v.co=w
 b.data.objects.remove(a,do_unlink=True);node('舱侧 RESCUE',(0,0,0),body,me)
box('锁骨平台',body,(0,-.02,3.196),(3.397,1.757,.146),B,.029)
cyl('颈部轴套',body,(0,-.096,3.301),.637,.088,Y)
cyl('颈部底座',body,(0,-.096,3.34),.536,.073,K)
ball('颈部球轴',body,(0,-.16,3.437),(.231,.241,.271),T)
