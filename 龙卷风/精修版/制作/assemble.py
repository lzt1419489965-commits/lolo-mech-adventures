import bpy as b,bmesh,math,os,sys
from math import sin,cos,pi,radians as R
from mathutils import Vector as V,Quaternion
D=os.path.dirname(os.path.abspath(__file__))
b.ops.wm.read_factory_settings(use_empty=True)
S=b.context.scene
def coll(n):
 global C
 C=b.data.collections.new(n);S.collection.children.link(C)
def mat(n,c,m=.12,r=.285):
 a=b.data.materials.new(n);a.use_nodes=True
 a.diffuse_color=tuple((v/255)**2.2 for v in bytes.fromhex(c))+(1,)
 p=a.node_tree.nodes.get('Principled BSDF').inputs
 p['Base Color'].default_value=a.diffuse_color;p['Metallic'].default_value=m;p['Roughness'].default_value=r
 return a
O=mat('救援橙','e7570e');A=mat('橙色高光','ef5a0e');B=mat('深橙','b6380e');W=mat('珍珠白','e7eeef');G=mat('座舱玻璃','21252a',.38,.16);K=mat('石墨','24222a',.38);T=mat('钛合金','8b929c',.73);L=mat('拉丝银','d4e2e9',.55,.23);Y=mat('警戒黄','ffce10');H=mat('信号红','bd0422');E=mat('琥珀','ffe443');E.node_tree.nodes.get('Principled BSDF').inputs['Emission Color'].default_value=(1,.55,.02,1);E.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value=.8
def node(n,pos,p=None,data=None):
 a=b.data.objects.new(n,data);C.objects.link(a);a.location=pos
 if p:a.parent=p
 if not data:a.empty_display_type='PLAIN_AXES';a.empty_display_size=.15
 return a
def mesh(n,p,v,f,m,d=0,loc=(0,0,0),smooth=False):
 me=b.data.meshes.new(n);me.from_pydata(v,[],f)
 bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(me);bm.free()
 a=node(n,loc,p,me);me.materials.append(m)
 for q in me.polygons:q.use_smooth=smooth or d>0
 if d:
  mod=a.modifiers.new('注塑圆角','BEVEL');mod.width=d;mod.segments=3;mod.harden_normals=True
  a.modifiers.new('面板法线','WEIGHTED_NORMAL')
 return a
def loft(n,p,rows,m,d=.025,loc=(0,0,0),smooth=False):
 k=len(rows[0]);f=[list(range(k)),list(range(k*(len(rows)-1),k*len(rows)))]
 for j in range(len(rows)-1):
  for i in range(k):
   x=j*k+i;y=j*k+(i+1)%k;f.append([x,y,y+k,x+k])
 return mesh(n,p,sum(rows,[]),f,m,d,loc,smooth)
def shell(n,p,pos,sections,m,d=.035):
 rows=[]
 for z,w,l,c,y in sections:
  x=w/2;a=l/2
  rows.append([(i,y+j,z) for i,j in [(-x+c,-a),(x-c,-a),(x,-a+c),(x,a-c),(x-c,a),(-x+c,a),(-x,a-c),(-x,-a+c)]])
 return loft(n,p,rows,m,d,pos)
def box(n,p,pos,dims,m,d=.025):
 w,l,h=dims
 return shell(n,p,pos,[(z,w,l,min(w,l)*.06,0) for z in [-h/2,h/2]],m,d)
def panel(n,p,pts,m,th=.04,axis=1,d=.012):
 return loft(n,p,[pts,[tuple(v+(th if i==axis else 0) for i,v in enumerate(a)) for a in pts]],m,d)
def front(n,p,y,pts,m,th=.04,d=.012):
 return panel(n,p,[(x,y,z) for x,z in pts],m,th,1,d)
def side(n,p,x,pts,m,th=.04,d=.012):
 return panel(n,p,[(x,y,z) for y,z in pts],m,th,0,d)
def ring(z,r,q=40):
 return [(r*cos(i*2*pi/q),r*sin(i*2*pi/q),z) for i in range(q)]
def cyl(n,p,pos,r,h,m,axis=2,d=.018,r2=None):
 a=loft(n,p,[ring(-h/2,r),ring(h/2,r2 or r)],m,d,pos)
 if axis==0:a.rotation_euler.y=pi/2
 if axis==1:a.rotation_euler.x=pi/2
 return a
def ball(n,p,pos,sz,m):
 a=loft(n,p,[ring(sin(t),cos(t),28) for t in [i*pi/20 for i in range(-10,11)]],m,0,pos,True);a.scale=sz;return a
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
coll('02 头部 · 消防盔与面甲')
head=node('颈部旋转',(0,-.23,3.49),body)

def construct_helmet(h):
 # Unit height and widths measured on the 262 s head close-up.
 enamel=mat('头部 · 冷白陶瓷','d7e4e8',.17,.32)
 trim=mat('头部 · 银灰嵌边','a3b6be',.48,.285)
 dark=mat('眼窗 · 烟晶','170e12',.23,.23)
 seal=mat('面部 · 铜红包边','a7391d',.35,.3)
 alloy=mat('头盔 · 铝银耳罩','cfdbde',.58,.225)
 def dome(n,profiles,m,power=.70):
  rows=[]
  for z,w,r,y in profiles:
   def arc(x):return math.copysign(abs(x)**power,x)
   rows.append([(w*arc(cos(i*pi/32)),y+r*arc(sin(i*pi/32)),z) for i in range(64)])
  return loft(n,h,rows,m,0,smooth=True)
 def skin(n,profile,m,t=.043,bevel=.005):
  # Pairs of lower and upper edge points describe the angular steps.
  k=len(profile)
  points=[(x,y+offset,z) for offset in (0,t) for pair in profile for x,y,z in pair]
  f=[]
  for i in range(0,2*k-2,2):
   f.extend([(i,i+1,i+3,i+2),(i+k*2,i+2+k*2,i+3+k*2,i+1+k*2),
             (i,i+2,i+2+2*k,i+2*k),(i+1,i+3,i+3+k*2,i+1+k*2)])
  for i in (0,2*k-2):f.append((i,i+1,i+1+2*k,i+2*k))
  return mesh(n,h,points,f,m,bevel)
 def both_sides(profile):
  return [tuple((-x,y,z) for x,y,z in pair) for pair in profile[:0:-1]]+profile
 def plate(n,profile,m,t=.05,bevel=.004):
  return skin(n,both_sides([((x,y,l),(x,y,u)) for x,y,l,u in profile]),m,t,bevel)
 # Orange skull under the white lower jaw.
 dome('后脑 · 内壳',[(.007,.195,.217,.036),(.032,.279,.288,.028),(.18,.367,.366,.027),(.394,.409,.394,.033),(.629,.407,.436,.032),(.701,.346,.383,.035)],B,.83)
 shell('颧骨衬框',h,(0,.005,0),[(.028,.299,.43,.08,-.209),(.19,.746,.681,.118,-.111),(.302,.827,.7,.141,-.106),(.55,.833,.718,.136,-.096)],seal,.028)
 # Smoked wraparound visor with a small nasal notch, and recessed amber lenses.
 plate('护目镜 · 铜红下边',[(0,-.556,.408,.481),(.124,-.539,.361,.427),(.17,-.52,.376,.425),(.319,-.424,.472,.511),(.403,-.319,.483,.518)],seal,.088,.006)
 plate('护目镜 · 深色视窗',[(0,-.57,.44,.603),(.109,-.552,.387,.61),(.166,-.533,.399,.611),(.30,-.449,.48,.602),(.406,-.301,.501,.606),(.442,-.11,.493,.598)],dark,.129,.006)
 for s in [-1,1]:
  title='左' if s>0 else '右'
  for n,c,pad,dh in [('眼灯座',K,.011,.024),('琥珀镜片',E,0,.033)]:
   lens=[(.065-pad,.473),(.13,.498+pad),(.214+pad,.507+pad),(.203+pad,.478),(.167,.458-pad),(.106,.457-pad)]
   panel(title+n,h,[(s*x,-.561+(x-.06)*.369-dh,z) for x,z in lens],c,.042,1,.005)
 # Stepped cheek and jaw. The central respirator has four flat faces, the side
 # facets turn back around the cheek, with thin shadow lines between shells.
 profile=[((0,-.592,.012),(0,-.597,.414)),((.113,-.56,.042),(.139,-.554,.366)),((.31,-.414,.183),(.325,-.413,.492)),((.391,-.263,.211),(.4,-.25,.496)),((.412,-.115,.232),(.42,-.104,.508))]
 skin('面甲 · 钛灰接缝',both_sides(profile),trim,.135,.01)
 profile=[((0,-.635,.006),(0,-.644,.401)),((.082,-.613,.016),(.097,-.623,.369)),((.117,-.59,.033),(.132,-.568,.354)),((.14,-.562,.067),(.151,-.551,.342))]
 skin('面甲 · 中央折面',both_sides(profile),W,.134,.012)
 for s in [-1,1]:
  name='左' if s>0 else '右'
  def strip(n,points,m,t=.065,d=.007):
   skin(name+n,[((s*x,y,lo),(s*x,y,hi)) for x,y,lo,hi in points],m,t,d)
  strip('颊罩 · 斜面',[(.15,-.566,.093,.337),(.305,-.454,.222,.45),(.354,-.377,.234,.47),(.406,-.265,.235,.479),(.422,-.111,.24,.492)],enamel,.077,.008)
  strip('下颌 · 白色护边',[(.134,-.587,.044,.083),(.307,-.464,.181,.225),(.361,-.372,.18,.232),(.407,-.26,.181,.228),(.427,-.112,.184,.241)],W)
  strip('面罩 · 颞侧骨架',[(.304,-.471,.203,.469),(.351,-.408,.197,.492),(.376,-.353,.208,.491)],W,.058)
  strip('面罩 · 眼下斜边',[(.137,-.575,.334,.364),(.173,-.558,.343,.38),(.313,-.471,.449,.486),(.351,-.409,.459,.495)],W,.043,.005)
  # Inset ear bearing and stepped rectangular earphone.
  cyl(name+'听筒 · 垫圈',h,(s*.421,.016,.429),.192,.071,K,0,.01)
  cyl(name+'听筒 · 银色外筒',h,(s*.468,.016,.431),.175,.113,alloy,0,.025)
  cyl(name+'听筒 · 背盖',h,(s*.525,.016,.431),.126,.029,trim,0,.008)
  cyl(name+'听筒 · 中心圆钮',h,(s*.541,.016,.431),.092,.021,alloy,0,.011)
  box(name+'听筒 · 立板',h,(s*.441,-.129,.438),(.093,.122,.298),alloy,.016)
  box(name+'听筒 · 镶边',h,(s*.436,-.193,.445),(.042,.033,.231),trim,.007)
 # Fire helmet: rolled brim, rounded plates, and a raised tapered centre rib.
 dome('盔檐 · 深橙止口',[(.524,.391,.448,-.049),(.53,.437,.519,-.045),(.55,.448,.551,-.044),(.577,.436,.541,-.044)],B)
 dome('消防盔 · 弧形盔壳',[(.546,.422,.51,-.045),(.554,.449,.555,-.045),(.58,.456,.559,-.045),(.645,.453,.548,-.035),(.835,.411,.492,-.017),(.929,.381,.442,-.001),(.969,.35,.406,.001),(1.007,.275,.355,.003),(1.049,.186,.309,.006),(1.062,.118,.212,.006)],O)
 dome('头盔 · 中央高脊',[(.577,.065,.3,-.261),(.591,.104,.42,-.176),(.637,.123,.536,-.105),(.747,.131,.545,-.075),(.969,.162,.484,-.039),(1.087,.169,.385,-.01),(1.139,.131,.333,.004),(1.153,.092,.288,.007),(1.159,.039,.213,.013)],O,.459)
 for s in [-1,1]:
  skin(('左' if s>0 else '右')+'头盔导棱',[
   ((s*.087,-.576,.611),(s*.116,-.547,.621)),
   ((s*.108,-.615,.666),(s*.14,-.587,.671)),
   ((s*.143,-.519,.973),(s*.177,-.466,.964)),
   ((s*.163,-.433,1.044),(s*.186,-.413,1.024))],O,.149,.009)
construct_helmet(head)
head.location=(0,-.23,3.368)
coll('03 腰部 · 髋甲')
box('腰部支架',root,(0,0,4.433),(1.72,1.08,.717),O,.102)
for s in (-1,1):
 box('髋部白色旋套',root,(.769*s,-.01,4.337),(.96,1.19,.543),W,.116)
 cyl('髋承端面',root,(s*1.236,0,4.345),.265,.121,W,0,.045)
 cyl('髋承盖',root,(s*1.293,0,4.345),.207,.023,L,0,.01)
loft('腰部 · 分段折边围甲',root,[
 [(-1.167,-.642,5.058),(-.815,-.773,5.041),(-.553,-.932,4.85),(0,-.98,4.834),(.553,-.932,4.85),(.815,-.773,5.041),(1.167,-.642,5.058),(1.167,-.303,5.058),(-1.167,-.303,5.058)],
 [(-1.113,-.663,4.634),(-.81,-.814,4.613),(-.55,-.933,4.534),(0,-1.004,4.527),(.55,-.933,4.534),(.81,-.814,4.613),(1.113,-.663,4.634),(1.13,-.326,4.646),(-1.13,-.326,4.646)],
 [(-1.023,-.65,4.478),(-.702,-.811,4.047),(-.411,-.879,4.041),(0,-.923,4.033),(.411,-.879,4.041),(.702,-.811,4.047),(1.023,-.65,4.478),(1.023,-.34,4.478),(-1.023,-.34,4.478)]],O,.028)
front('腹部盾甲',root,-1.089,[(-.662,4.809),(0,4.78),(.662,4.809),(.659,4.669),(.509,4.29),(.22,3.91),(-.22,3.91),(-.509,4.29),(-.659,4.669)],K,.207,.027)
box('腹甲银条',root,(0,-1.109,4.184),(.168,.065,.514),L,.013)
def podoutline(r,zmin,zshoulder,ztop):
 # Rounded crown of the six-port launcher.
 return [(-r+.036,zmin),(r-.036,zmin),(r,zmin+.045),(r,zshoulder)]+[(r*cos(pi*i/22),zshoulder+(ztop-zshoulder)*sin(pi*i/22)**.62) for i in range(1,23)]+[(-r,zmin+.045)]
def shoulder(n,p,y,h,r,z1,z2,zt,m,d):
 return front(n,p,y,podoutline(r,z1,z2,zt),m,h,d)
def bladeWing(p,sign):
 # Vary the section and camber continuously to form the rounded tip.
 def station(t):
  return 2.478*sin(t), .867*cos(t)**.97, -.637+.226*sin(t)+.194*(sin(t)**3)
 def shellrow(t):
  x,a,z=station(t);row=[]
  for j in range(56):
   u=j*pi/28
   yy=math.copysign(abs(sin(u))**.355,sin(u))
   row.append((sign*x,.142*yy*(a/.867)**.64,z+a*cos(u)))
  return row
 loft('机翼 · 弧形注塑翼壳',p,[shellrow(i*pi/2/48) for i in range(48)]+[shellrow(pi/2-.002)],O,0,smooth=True)
 def sample(x,z,lift):
  _,h,c=station(math.asin(x/2.478))
  w=max(.01,1-((z-c)/h)**2)
  return (sign*x,-.142*w**.1775*(h/.867)**.64-lift,z)
 for j in [0,.054]:
  wire('机翼 · 平行压线',p,[sample(.033+k*.05,-.677+k*.0083+j,-.0034) for k in range(49)],gap,.0074)
 for x in [.706,.762,1.409,1.466]:
  _,h,c=station(math.asin(x/2.478));zt=-.677+x*.166
  wire('翼面接缝',p,[sample(x,zt+(c-h+.071-zt)*j/15,-.003) for j in range(16)],gap,.0071)
 # Conform the stencil edges to the foiled surface.
 logo=badge(p,0,0,0,.571,W)
 b.context.view_layer.update()
 me=b.data.meshes.new_from_object(logo.evaluated_get(b.context.evaluated_depsgraph_get()))
 for v in me.vertices:
  a=v.co;v.co=sample(1.087+sign*a.x,-.399+a.y,.012+a.z)
 b.data.objects.remove(logo,do_unlink=True);node('翼面白色移印',(0,0,0),p,me)
 for j in [-1,1]:
  loopmesh('翼根 · 圆形轴盖',p,(.105*sign,j*.174,.014),.249,.218,W,1,.168,.019)
  cyl('翼铰内圈',p,(.105*sign,j*.166,.014),.171,.078,L,1,.009)
  cyl('翼铰凹底',p,(.105*sign,j*.197,.014),.152,.033,W,1,.008)
joints=[]
for s in [-1,1]:
 tag='左' if s>0 else '右'
 coll('04 '+tag+'肩 · 六联肩炮')
 box(tag+'肩架白色横梁',body,(s*1.488,0,3.285),(.825,.908,.198),W,.043)
 box(tag+'肩架橙色承托',body,(s*1.542,.007,3.128),(.96,.925,.166),B,.036)
 side(tag+'黑色炮架',body,s*1.129-.081,[(-.208,3.334),(-.19,4.023),(-.147,4.138),(.047,4.19),(.19,4.152),(.22,3.606),(.309,3.37)],K,.162,.028)
 cyl('炮架旋转销',body,(s*1.273,.013,3.978),.177,.317,K,0)
 pod=node(tag+'肩炮俯仰',(1.824*s,0,3.375),body)
 cyl('活动铰链',pod,(-s*.467,0,.61),.214,.227,W,0)
 box('圆角白色整流罩',pod,(0,-.061,.648),(.888,2.356,1.004),W,.15)
 cyl('尾部横向涡轮',pod,(0,.981,.551),.524,1.039,W,0,.07)
 cyl('涡轮内衬',pod,(s*.505,.981,.551),.424,.042,T,0)
 loopmesh('侧风口圆边',pod,(s*.516,.981,.551),.457,.078,W,0,.365,.022)
 cyl('侧排气口',pod,(s*.526,.981,.551),.369,.038,G,0,.011)
 cyl('侧排气口底',pod,(s*.54,.981,.551),.31,.023,K,0,.007)
 for i in range(10):box('整流罩出气缝',pod,(s*.443,.023+i*.037,.746),(.009,.013,.158),L,.003)
 shoulder('炮体后盖',pod,-1.141,.253,.464,-.443,1.05,1.207,K,.023)
 shoulder('黄色止口',pod,-1.242,.148,.472,-.48,1.068,1.232,Y,.019)
 shoulder('六联肩炮 · 橙色底罩',pod,-1.904,.677,.47,-.504,1.112,1.258,O,.033)
 shoulder('六联肩炮 · 内嵌面板',pod,-1.917,.088,.385,.143,1.016,1.17,G,.012)
 for j in range(3):
  for k in (-1,1):
   x=k*.182;z=.34+j*.31
   loopmesh('发射管黑色压圈',pod,(x,-1.921,z),.135,.044,K,1,.107,.006)
   ball('六联弹头',pod,(x,-1.929,z),(.107,.122,.112),H)
 pod.rotation_euler.x=-.024
 pod.rotation_euler.y=s*.041
 coll('05 '+tag+'臂 · 机翼与旋翼刀')
 arm=node(tag+'肩关节',(s*2.291,.026,3.226),body)
 cyl('肩膀枢轴',body,(s*1.898,.033,3.216),.303,.702,W,0,.049)
 ball('肩轴',arm,(0,0,0),(.341,.386,.369),T)
 box('上臂主体',arm,(0,0,-.401),(.667,.794,1.291),O,.073)
 box('上臂矩形闩',arm,(0,-.416,-.779),(.408,.213,.487),O,.038)
 box('上臂盖板',arm,(0,.401,-.323),(.531,.123,.749),B,.046)
 box('上臂黄色底板',arm,(0,0,-1.079),(.657,.704,.103),Y,.029)
 cyl('肘上黄环',arm,(0,0,-1.135),.236,.119,Y)
 cyl('连接柱',arm,(0,0,-1.216),.121,.294,T)
 wing=node(tag+'机翼折轴',(s*.45,.01,-.097),arm)
 cyl('机翼支轴',arm,(s*.389,.02,-.095 if s>0 else .025),.161,.58 if s>0 else .317,W,0,.012)
 bladeWing(wing,s)
 # 03:41 屈肘，06:30 刀柄分叉，06:49 握拳正面。
 fore=node(tag+'肘关节',(0,0,-1.342),arm)
 def make_forearm(parent,side_name):
  def turned(label,profile,paint):
   nr=64
   rows=[ring(z,r,nr) for r,z in profile]
   fs=[(i*nr+j,i*nr+(j+1)%nr,((i+1)%len(rows))*nr+(j+1)%nr,((i+1)%len(rows))*nr+j) for i in range(len(rows)) for j in range(nr)]
   return mesh(side_name+label,parent,sum(rows,[]),fs,paint,0,smooth=True)
  ball(side_name+'肘部黑球',parent,(0,0,.02),(.209,.208,.206),K)
  cyl(side_name+'肘球颈套',parent,(0,0,-.139),.241,.167,T,2,.017,.191)
  cyl(side_name+'肘轴心',parent,(0,0,-.185),.289,.087,K,2,.009)
  cyl(side_name+'肘部活动销',parent,(0,0,-.028),.085,.409,T,0,.008)
  # Yellow inner collar with the shallow front cutaway of the hinged socket.
  nr=80
  rims=[]
  for r,z,factor in [(.3,-.26,0),(.405,-.26,0),(.405,-.166,1),(.391,-.13,1),(.332,-.128,1),(.309,-.158,1)]:
   path=[]
   for i in range(nr):
    t=i*2*pi/nr
    bend=max(0,min(1,(abs(sin(t))-.666)*6))
    path.append((cos(t)*r,sin(t)*r,z-factor*.1*bend))
   rims.append(path)
  fs=[(i*nr+j,i*nr+(j+1)%nr,((i+1)%len(rims))*nr+(j+1)%nr,((i+1)%len(rims))*nr+j) for i in range(len(rims)) for j in range(nr)]
  mesh(side_name+'肘部黄环',parent,sum(rims,[]),fs,Y,.007)
  # Tapered shell with smooth rolled edges and inset concentric wrist bearing.
  turned('前臂外筒',[(.34,-.249),(.376,-.237),(.402,-.243),(.419,-.277),(.453,-.536),(.489,-.915),(.529,-1.378),(.555,-1.707),(.554,-1.751),(.548,-1.78),(.533,-1.798),(.507,-1.807),(.361,-1.808),(.329,-1.798),(.322,-1.777),(.319,-1.721),(.291,-1.43),(.28,-.345),(.297,-.263)],W)
  cyl(side_name+'腕座凹腔',parent,(0,0,-1.761),.323,.077,K,2,.012)
  turned('腕座银边',[(.214,-1.787),(.311,-1.786),(.312,-1.818),(.304,-1.835),(.28,-1.839),(.215,-1.833)],L)
  cyl(side_name+'腕部转轴',parent,(0,0,-1.838),.214,.186,T,2,.022)
  cyl(side_name+'腕部活动缝',parent,(0,0,-1.885),.22,.033,K,2,.005)
 make_forearm(fore,tag)
 hand=node(tag+'腕关节',(0,0,-1.984),fore)
 def make_fist(parent,side_name,sign):
  ball(side_name+'腕部球头',parent,(0,0,.043),(.21,.206,.196),T)
  cyl(side_name+'手腕端盖',parent,(0,0,-.077),.234,.148,L,2,.015,.209)
  shell(side_name+'手背甲',parent,(0,0,0),[(-.758,.834,.578,.105,.026),(-.663,.878,.633,.103,.038),(-.275,.854,.611,.107,.034),(-.144,.757,.55,.094,.049),(-.086,.524,.432,.079,.059)],O,.045)
  # Three folded digits. Each stone-grey strip turns around the blade
  # and carries its own orange knuckle and a separate orange fingertip.
  for j in range(3):
   pivot=node(side_name+'手指轴'+str(j+1),((j-1)*.291,-.163,-.4),parent)
   side('银灰指骨',pivot,-.124,[(-.108,.307),(-.202,.266),(-.255,.137),(-.26,-.095),(-.221,-.225),(-.136,-.315),(.055,-.286),(.074,.218)],T,.248,.021)
   side('上指甲',pivot,-.134,[(.049,.337),(-.143,.353),(-.195,.309),(-.216,.241),(-.153,.216),(.039,.19)],O,.268,.019)
   side('橙色中指节',pivot,-.134,[(-.199,.121),(-.265,.112),(-.277,-.098),(-.24,-.122),(-.154,-.093),(-.128,.113)],O,.268,.019)
   side('弯折指尖',pivot,-.131,[(-.181,-.263),(-.137,-.347),(.084,-.399),(.163,-.392),(.164,-.253)],O,.262,.019)
   cyl('指端枢轴',pivot,(0,-.097,-.28),.061,.269,L,0,.009)
  # Thumb braces at the inboard edge underneath the fingers, leaving both
  # ends of the hilt clear so the blade can turn about its mount.
  thumb=node(side_name+'握刀拇指',(-sign*.387,.071,-.32),parent)
  thumb.rotation_euler.x=-.35
  box('拇指甲',thumb,(0,0,-.08),(.223,.314,.301),O,.054)
  box('拇指关节',thumb,(0,-.055,-.235),(.198,.226,.127),T,.025)
  box('拇指尖',thumb,(0,-.136,-.351),(.216,.257,.212),O,.055)
 make_fist(hand,tag,s)
 blade=node(tag+'旋翼刀',(0,-.185,-.4),hand)
 def make_saber(parent,side_name,sign):
  cyl(side_name+'握把',parent,(0,0,0),.087,1.081,K,0,.009)
  cyl(side_name+'握把堵头',parent,(-sign*.506,0,0),.102,.078,T,0,.012)
  cyl(side_name+'刀根黑挡环',parent,(sign*.546,0,0),.173,.061,G,0,.012)
  box(side_name+'刀身插榫',parent,(sign*.631,0,0),(.167,.113,.233),K,.009)
  # Narrow bevel along both edges of the flat blade. Outer end is raked,
  # the long edge is the upper edge of a blade in the spread stance.
  profile=[(-.003,-.21),(-.042,-.152),(-.046,.146),(-.011,.21),(.011,.21),(.046,.146),(.042,-.152),(.003,-.21)]
  near=[(sign*.661,y,z) for y,z in profile]
  tip=[(sign*(5.41+.14*z/.21),y*.85,z*1.036) for y,z in profile]
  loft(side_name+'银白旋翼刃',parent,[near,tip],L,.004)
  for direction in [-1,1]:
   def inlay(label,coords,color,offset):
    front(label,parent,offset*direction-.006,[(sign*(.636+(i-.636)*.74),j) for i,j in coords],color,.012,.003)
   inlay('橙色刀根',[(.636,.161),(.899,.173),(2.745,.113),(2.891,-.072),(.636,-.162)],O,.049)
   inlay('翼刃黄线',[(2.692,.111),(2.747,.114),(2.903,-.073),(2.848,-.075)],Y,.055)
   for z,length in [(.047,.445),(-.054,.347)]:
    box('黑色双叉刀夹',parent,(sign*(.561+length*.5),direction*.061,z),(length,.033,.055),K,.006)
 make_saber(blade,tag,s)
 coll('06 '+tag+'腿 · 机尾与起落架')
 thigh=node(tag+'髋关节',(s*.693,0,4.239),root)
 cyl('髋关节白色轴承',thigh,(0,0,.003),.312,.758,W,0,.041)
 cyl('髋盖外缘',thigh,(s*.38,0,.003),.267,.035,W,0,.011)
 cyl('髋盖中心',thigh,(s*.395,0,.003),.223,.024,W,0,.011)
 # The front of the thigh is D-shaped. Rear strake and hem are separate pieces.
 def legD(z,w,frontY,aftY):
  return [(w*cos(pi*i/20),frontY*sin(pi*i/20),z) for i in range(21)]+[(-w,aftY-.081,z),(-w+.07,aftY,z),(w-.07,aftY,z),(w,aftY-.081,z)]
 loft('大腿弧面整流罩',thigh,[legD(*args) for args in [(-.124,.285,-.297,.318),(-.35,.332,-.345,.341),(-1.087,.451,-.481,.429)]],O,.027)
 loft('大腿翻边',thigh,[legD(*args) for args in [(-1.043,.457,-.49,.436),(-1.094,.501,-.526,.471),(-1.115,.497,-.526,.464)]],O,.01)
 box('大腿后铰板',thigh,(0,.407,-.682),(.531,.127,.78),O,.048)
 box('大腿铰板加强筋',thigh,(0,.487,-.693),(.21,.066,.655),A,.021)
 cyl('膝铰底盖',thigh,(0,-.042,-1.098),.317,.605,O,0,.042)
 cyl('膝轴承杆',thigh,(0,.002,-1.294),.137,.404,T)
 knee=node(tag+'膝关节',(0,0,-1.326),thigh)
 ball('膝球',knee,(0,0,-.066),(.223,.234,.213),K)
 cyl('膝球后部紧固环',knee,(0,0,-.193),.273,.116,B,2,.025)
 # Opening is part of the shin mesh. Interior is separated by material slots.
 def shinSection(z,iz,oz,frontY,backY,inside,outside,splitL,splitR):
  outline=[(splitL,frontY),(splitR,frontY),(outside*.58,frontY),(outside*.763,frontY+.027),(outside*.899,frontY+.088),(outside*.966,frontY+.171),(outside,frontY+.319),(outside,backY-.113),(outside-.052,backY),(-inside+.054,backY),(-inside,backY-.07),(-inside,frontY+.236),(-inside+.02,frontY+.109),(-inside+.064,frontY)]
  heights=[z,z,z,z,z,z,iz,oz,oz,oz,oz,iz,z,z]
  return [(s*x,y,h) for (x,y),h in zip(outline,heights)]
 shinRows=[shinSection(*a) for a in [
   (-2.537,-2.55,-2.599,-1.104,.376,.591,.952,-.414,.163),
   (-2.442,-2.454,-2.495,-1.091,.376,.589,.938,-.417,.164),
   (-1.151,-1.147,-1.165,-.957,.376,.561,.76,-.251,.041),
   (-1.027,-1.011,-1.042,-.946,.376,.556,.746,-.238,.031),
   (-.232,-.256,-.325,-.267,.376,.492,.592,-.21,.046)]]
 q=len(shinRows[0]);vShin=sum(shinRows,[])
 fShin=[list(range(q)),list(range(q*4,q*5))]
 for h in range(4):
  for j in range(q):
   if h==1 and j==0:continue
   i0=h*q+j;i1=h*q+(j+1)%q;fShin.append((i0,i1,i1+q,i0+q))
 lip=[q,q+1,2*q+1,2*q]
 for depth in [.037,.484]:
  pos=len(vShin);vShin.extend([(x,y+depth,z) for x,y,z in [vShin[j] for j in lip]])
  for j in range(4):fShin.append((lip[j],lip[(j+1)%4],pos+(j+1)%4,pos+j))
  lip=list(range(pos,pos+4))
 fShin.append(lip)
 fairing=mesh('小腿主壳 · 内凹起落架舱',knee,vShin,fShin,O,.017)
 fairing.data.materials.append(G)
 for poly in fairing.data.polygons:
  if min(poly.vertices)>=q*5:poly.material_index=1
 # Rise of the knee ridge tapers towards the flat lower face.
 def hoodSection(z,x,y,w,depth):
  return [(s*(x+w*cos(pi*i/18)),y-depth*sin(pi*i/18),z) for i in range(19)]+[(s*(x-w),y+.145,z),(s*(x+w),y+.145,z)]
 loft('膝盖隆起整流筋',knee,[hoodSection(*args) for args in [
  (-1.024,-.074,-.935,.224,.014),(-.907,-.071,-.853,.241,.134),
  (-.678,-.061,-.654,.279,.309),(-.455,-.044,-.457,.317,.406),
  (-.314,-.023,-.326,.339,.398),(-.226,-.015,-.221,.33,.411),
  (-.158,-.012,-.151,.277,.385),(-.119,-.007,-.128,.18,.298)]],O,.022)
 for k in [-1,1]:
  cyl('膝座沉孔',knee,(k*.37,.163,-.303),.055,.062,B,2,.009)
  cyl('膝座销',knee,(k*.37,.163,-.272),.031,.012,T,2,.003)
 axle=node(tag+'起落架收放轴',(-s*.108,-.778,-1.328),knee)
 cyl('起落架上轴',axle,(0,0,0),.056,.405,K,0,.011)
 cyl('起落架上套筒',axle,(0,0,0),.116,.105,T,0,.013)
 box('起落架扁杆',axle,(0,-.064,-.424),(.059,.087,.831),T,.017).rotation_euler.x=-.166
 for k in [-1,1]:
  box('轮叉',axle,(k*.088,-.117,-.784),(.045,.096,.23),T,.014).rotation_euler.x=-.106
 cyl('起落架轮轴',axle,(0,-.134,-.841),.064,.267,T,0,.01)
 ball('起落架灰轮',axle,(0,-.154,-.844),(.15,.143,.205),L)
 # Thin articulated skid and paired toe wheels.
 skid=node(tag+'滑橇转轴',(-s*.083,-.398,-2.598),knee)
 side('橙色滑橇',skid,-.178,[(-1.191,-.196),(-.48,.009),(.517,.032),(.649,-.02),(.771,-.219),(-1.233,-.288)],O,.356,.017)
 side('滑橇前端斜尖',skid,-.133,[(-1.347,-.273),(-1.021,-.15),(-.789,-.134),(-.891,-.266),(-1.361,-.295)],O,.266,.009)
 for u,r in [(-.862,.092),(.21,.124)]:
  cyl('滑橇轴',skid,(0,u,-.151),r*.54,.475,T,0,.009)
  for k in [-1,1]:
   cyl('滑橇侧轮',skid,(k*.201,u,-.15),r,.059,T,0,.009)
   cyl('轮盖',skid,(k*.232,u,-.15),r*.64,.018,L,0,.003)
 fan=node(tag+'尾部风扇座',(0,1.396,-1.445),knee)
 # D-section duct: flat leading flange, circular bore, radiused inlet on both sides.
 ductN=80
 def airfoil(i,blend):
  t=2*pi*i/ductN; y=.976*cos(t); z=1.056*sin(t)
  if 20<i<=30:y,z=-(i-20)*.099,1.056+.024*(i-20)/10
  if 30<i<=50:y,z=-.99,1.08-(i-30)*.11
  if 50<i<=60:y,z=-.99+(i-50)*.099,-1.12+(i-50)*.0064
  return ((1-blend)*cos(t)+blend*y,(1-blend)*sin(t)+blend*z)
 def ductContour(x,r,blend):
  return [(x,r*a,r*h) for a,h in [airfoil(i,blend) for i in range(ductN)]]
 rings=[ductContour(*params) for params in [
   (-.532,.687,0),(-.549,.725,0),(-.554,.825,.36),(-.541,.925,.88),(-.518,.985,1),
   (-.478,1,1),(.487,1,1),(.518,.992,1),(.545,.962,.94),(.557,.91,.71),
   (.566,.778,.16),(.553,.727,.04),(.536,.701,0),(.505,.681,0),(.457,.67,0),
   (-.467,.67,0),(-.505,.674,0)]]
 ductFaces=[]
 for j in range(len(rings)):
  for i in range(ductN):
   h=j*ductN;k=((j+1)%len(rings))*ductN
   ductFaces.append((h+i,h+(i+1)%ductN,k+(i+1)%ductN,k+i))
 duct=mesh('尾风道 · 圆唇整流罩',fan,sum(rings,[]),ductFaces,O,0,smooth=True)
 box('前接板弹性接缝',fan,(0,-1.005,-.016),(.909,.069,2.142),B,.018)
 rotor=node(tag+'风扇转轴',(0,0,0),fan)
 cyl('风扇轮毂',rotor,(0,0,0),.21,.516,T,0,.026)
 for k in [-1,1]:
  cyl('轮毂止推环',rotor,(k*.251,0,0),.192,.067,K,0,.013)
  cyl('轮毂端盖',rotor,(k*.292,0,0),.165,.052,L,0,.016)
 for i in range(5):
  fanBlade=node(tag+'扇叶轴',(0,0,0),rotor);fanBlade.rotation_euler.x=((i+.19)*2*pi/5)*s
  sections=[]
  for rad,chord,slip,twist in [(.161,.109,0,.65),(.27,.13,.001,.49),(.473,.16,.014,.373),(.62,.188,.021,.336),(.65,.13,.024,.315)]:
   pts=[]
   for t in range(16):
    a=t*pi/8; v=chord*cos(a);w=.022*sin(a)+.011*sin(a)**2
    pts.append((w*cos(twist)-v*sin(twist),s*(slip+v*cos(twist)),rad))
   sections.append(pts)
  loft('五叶扭转叶片',fanBlade,sections,T,.005)
 # Twin swept tail fins and painted white flashes, both inset into the duct lips.
 fanTail=[(-.081,1.022),(.193,1.033),(.461,.982),(.724,.855),(1.067,.59),(1.412,.254),(1.747,-.117),
          (1.972,-.373),(2.093,-.633),(2.148,-.939),(.245,-1.034),(.133,-.826),(.54,-.645),(.742,-.361),(.79,-.093),(.75,.237),(.593,.576),(.245,.84)]
 for k in [-1,1]:
  side('流线尾翼',fan,k*.416-.054,fanTail,O,.108,.024)
  if k==s:
   flash=[(.872,.439),(1.151,.26),(1.486,-.023),(1.724,-.281),(1.817,-.413),(1.894,-.46),(2.076,-.533),(2.108,-.625),(1.917,-.565),(1.792,-.543),(1.68,-.545),(1.487,-.584),(1.288,-.636),(.759,-.716),(.577,-.718),(.816,-.359),(.876,.035)]
   side('救援白色尾翼涂装',fan,k*.469-.008,flash,W,.02,.006)
 joints.append((s,arm,fore,hand,blade,thigh,knee,wing,pod))
coll('07 后背 · 主旋翼挂架')
for s in [-1,1]:
 shell('白色背舱',body,(s*1.609,.812,0),[(1.123,.24,.281,.095,.247),(1.325,.561,.626,.171,.162),(1.824,.75,.937,.208,.051),(2.928,.778,1.034,.209,0),(3.024,.641,.878,.159,0)],W,.075)
 box('舱侧识别条',body,(s*1.998,.864,2.379),(.041,.099,.436),O,.017)
 box('背舱色带',body,(s*1.619,1.323,1.826),(.381,.035,.072),O,.014)
 for k in range(5):box('背舱散热片',body,(s*1.663,1.336,2.435+k*.056),(.171,.028,.026),L,.005)
 box('白色吊臂',body,(s*.899,1.074,3.089),(1.334,.611,.523),W,.084)
 cyl('背舱吊臂端帽',body,(s*.604,1.399,3.064),.167,.159,K,1)
box('背部机匣',body,(0,1.26,2.367),(1.104,.776,1.462),O,.099)
shell('背部挂架底板',body,(0,1.632,0),[(1.696,.663,.219,.058,0),(2.014,.803,.239,.054,0),(3.043,.888,.263,.084,0)],B,.035)
cyl('挂架轴',body,(0,1.792,2.66),.227,.649,K,1)
cyl('挂架定位圈',body,(0,2.034,2.66),.284,.216,L,1,.035)
box('旋翼挂架',body,(0,2.132,2.661),(.841,.27,.34),W,.038)
loopmesh('旋翼刀插槽',body,(0,2.192,2.661),.177,.759,W,2,.095,.012)
for s in [-1,1]:
 box('挂架限位齿',body,(s*.386,2.25,2.655),(.112,.245,.322),W)
 cyl('挂架紧固螺栓',body,(s*.267,2.277,2.654),.056,.038,T,1,.004)
# Keep the new casing proportions independent of the articulated joints.
chassis=node('座舱总成',(0,0,0),body)
for obj in list(body.children):
 if obj is chassis or obj is head or any(obj in (joint[1],joint[-1]) for joint in joints):continue
 obj.parent=chassis
for obj in list(root.children):
 if obj.name.startswith(('腰部 · 分段','腹部盾甲','腹甲银条')):obj.location.z+=.136
chassis.scale=(.927,1,.85)
head.location.x=.048
head.location.z=3.368*.85-.049
head.scale=(.945,.998,1.014)
for s,arm,fore,hand,blade,thigh,knee,wing,pod in joints:
 arm.location.x=2.213*s
 arm.location.z=3.226*.874
 pod.location.x=s*1.61+.062
 pod.location.z=3.375*.874+.106
 pod.scale=(.924,1,.957)
 wing.location.x=.631 if s>0 else -.458
 wing.scale.x=1.012 if s>0 else .932
 wing.scale.z=.946
 if s<0:wing.location.z=.025
 blade.scale.x=1.125 if s>0 else 1.109
 blade.scale.z=1.087
 fore.scale=(1,1,1)
 for main,child in [(thigh,knee),(knee,None)]:
  bundle=node(('左' if s>0 else '右')+('胫部总成' if main==knee else '大腿总成'),(0,0,0),main)
  for item in list(main.children):
   if item!=bundle and item!=child:item.parent=bundle
  if main==knee:
   bundle.scale=(1.156,1.045,1.218)
   fan=b.data.objects[('左' if s>0 else '右')+'尾部风扇座']
   fan.scale.y=1.116;fan.location.y+=.119
  else:bundle.scale=(1.017,1,1.274)
 knee.location.z=-1.326*1.238+.081
def rt(x=0,y=0,z=0):
 return Euler((x,y,z),'XYZ').to_quaternion()
def pointDown(x,y,z):
 return V((0,0,-1)).rotation_difference(V((x,y,z)).normalized())
def ani(a,q,frame):
 a.rotation_mode='QUATERNION'
 if a.rotation_quaternion.dot(q)<0:q.negate()
 a.rotation_quaternion=q
 a.keyframe_insert('rotation_quaternion',frame=frame)
def pose(f):
 for s,arm,fore,hand,blade,thigh,knee,wing,pod in joints:
  arm.location.z=3.226*.874+(.525 if f==75 and s>0 else 0)
  arm.keyframe_insert('location',frame=f)
  if f in (1,110):
   # Standing neutral with outward blades.
   armQ=pointDown(s*.242,-.109,-1)
   foreQ=pointDown(s*.312,-.275,-1)
   handQ=rt(-.04,-s*.33,-s*.13)
   bladeQ=rt(.24,-s*.387,s*.384)
   wingQ=rt(.03,-s*.196,s*.094)
   thighQ=rt(-.077,-s*.103)
   kneeQ=rt(-.007,-s*.155)
  if f==110:
   armQ=pointDown(s*.138,-.14,-1)
   foreQ=pointDown(s*.081,-.123,-1)
   handQ=rt(0,-s*.12,-s*1.337)
   wingQ=rt(.155,-s*.093,-s*.09)
   bladeQ=rt(0,-1.17,0)
   thighQ=rt(-.044,-s*.146)
   kneeQ=rt(-.01,-s*.075)
  if f==45:
   armQ=pointDown(s*.245,-.46,-1)
   foreQ=pointDown(-s*.31,-1,-.069+s*.08)
   handQ=rt(-.18,s*.568,0)
   bladeQ=rt(.213,-s*(pi-.538),.095)
   wingQ=rt(.081,-s*.138,s*.093)
   thighQ=rt(-.487,-s*.537)
   kneeQ=rt(.134,-s*.186)
  if f==75:
   if s>0:
    armQ=pointDown(1.133,-2.842,-1)@rt(0,0,-.319)
    foreQ=pointDown(.333,-1,-.287)
    handQ=rt(-.242,.069,.05)
    bladeQ=rt(1.58,-pi+.125,.174)
    wingQ=rt(.391,-.241,-.016)
    thighQ=rt(-.102,-.083)
    kneeQ=rt(-.173,-.098)
   else:
    armQ=pointDown(.364,-.905,-1)@rt(0,0,-.117)
    foreQ=pointDown(-.033,-.558,-1)
    handQ=rt(.225,.314,1.268)
    bladeQ=rt(-.193,-.486,-.473)
    wingQ=rt(.096,-.177,-.171)
    thighQ=rt(.248, .111)
    kneeQ=rt(1.035,-.094)
  for obj,q in [(arm,armQ),(fore,armQ.inverted()@foreQ),(hand,foreQ.inverted()@handQ),(blade,handQ.inverted()@bladeQ),(wing,armQ.inverted()@wingQ),(thigh,thighQ),(knee,thighQ.inverted()@kneeQ)]:
   ani(obj,q,f)
  if f==110:
   origin=body.location+arm.location+armQ@fore.location+foreQ@hand.location
   mount=V((0,2.213,4.85+.85*2.661))
   blade.location=handQ.inverted()@(mount+bladeQ@V((s*.53,0,0))-origin)
  else:blade.location=(0,-.185,-.4)
  blade.keyframe_insert('location',frame=f)
  ani(pod,rt(-.113 if f==75 else -.033,s*.027 if f==75 else s*.037,0),f)
 ani(head,rt(-.139 if f==75 else .015,0,.014),f)
for f,name in [(1,'双刀展开'),(45,'交叉架刀'),(75,'横刀突进'),(110,'背负旋翼')]:
 pose(f);S.timeline_markers.new(name,frame=f)
# Change from handheld to back-mounted as a display switch.
for s,arm,fore,hand,blade,thigh,knee,wing,pod in joints:
 for part in [arm,fore,hand,blade,thigh,knee,wing,pod,head]:
  for layer in part.animation_data.action.layers:
   for strip in layer.strips:
    for bag in strip.channelbags:
     for fc in bag.fcurves:
      for key in fc.keyframe_points:
       if key.co.x>=75:key.interpolation='CONSTANT'
S.frame_end=110;S.frame_set(75)
from pathlib import Path
from bpy_extras.object_utils import world_to_camera_view
out=Path(D).parent
testing='--final' not in sys.argv
if testing:out=Path(D)/'check'
coll('08 摄影棚')
S.world=b.data.worlds.new('中性漫反射');S.world.use_nodes=True
w=S.world.node_tree.nodes.get('Background')
w.inputs[0].default_value=(.589,.68,.749,1);w.inputs[1].default_value=.488
def aim(a,t):a.rotation_euler=(V(t)-a.location).to_track_quat('-Z','Y').to_euler()
def lamp(name,loc,target,power,sx,sy,color):
 light=b.data.lights.new(name,'AREA');light.energy=power;light.shape='RECTANGLE';light.size=sx;light.size_y=sy;light.color=color
 a=node(name,loc,None,light);aim(a,target)
lamp('主灯',(-4.84,-5.45,11.2),(0,0,5.67),918,4.5,6.2,(.88,.952,1))
lamp('主灯反光条',(-9,-1.7,9.5),(0,0,5.1),440,1.4,7,(.887,.953,1))
lamp('补光',(6.46,-7.6,7.9),(0,0,5),484,3.1,5.1,(1,.906,.829))
lamp('右侧暖光',(7.75,3.32,8.1),(0,0,6.4),679,2.4,5,(1,.48,.276))
lamp('顶光',(.78,4.1,14),(0,0,5.8),1090,6,3,(1,.897,.787))
lamp('背景暖光',(7.15,4.23,5.5),(6,8,5.2),1248,3.55,6,(1,.223,.073))
lamp('反光卡',(-6,3,6),(-6,7,5),373,6,4,(.871,.928,1))
bgmat=mat('暖灰 · 无缝纸','b7afa7',0,.721)
sweep=[(-38,-.052),(4,-.052)]+[(4+4.5*sin(i*pi/64),4.448-4.5*cos(i*pi/64)) for i in range(1,33)]+[(8.5,39)]
floor=mesh('弧形无缝影棚',None,[(x,y,z) for y,z in sweep for x in [-50,50]],[(j,j+1,j+3,j+2) for j in range(0,2*len(sweep)-2,2)],bgmat,0,smooth=True)
cam=node('参考视角',(0,-18,8),None,b.data.cameras.new('玩具摄影'));S.camera=cam
S.render.engine='CYCLES';S.cycles.samples=4 if testing else 10;S.cycles.use_denoising=True;S.cycles.max_bounces=5;S.cycles.sample_clamp_indirect=5
S.render.resolution_percentage=50 if testing else 100
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=-.218
b.context.preferences.filepaths.save_version=0
def base_level():
 return min((piece.matrix_world@v.co).z for piece in b.data.objects if piece.type=='MESH' and piece.name.startswith(('橙色滑橇','滑橇前端','滑橇侧轮','流线尾翼','小腿主壳')) for v in piece.data.vertices)
def view(frame,loc,focus,lens,width,height):
 S.frame_set(frame)
 floor.rotation_euler.z=atan2(loc[0],-loc[1])
 floor.location.x,floor.location.y=((-4.821,-4.821) if loc[1]>0 else (0,0))
 floor.location.z=base_level()+.052-(.405 if frame==75 else 0)
 cam.location=loc;aim(cam,focus);cam.data.lens=lens;cam.data.sensor_width=36;cam.data.sensor_fit='HORIZONTAL'
 S.render.resolution_x=width;S.render.resolution_y=height
 b.context.view_layer.update()
def hero():view(75,(1.133,-16.685,6.603),(.151,0,4.185),44.39,1334,1134)
hero()
for ob in C.objects:ob.hide_set(True)
for area in b.context.screen.areas:
 if area.type=='VIEW_3D':
  sp=area.spaces.active;sp.overlay.show_overlays=False;sp.shading.color_type='MATERIAL';sp.shading.light='STUDIO';sp.shading.show_cavity=True;sp.shading.cavity_type='WORLD';sp.shading.curvature_ridge_factor=1.2
  sp.region_3d.view_location=(0,0,4.9);sp.region_3d.view_distance=18;sp.region_3d.view_rotation=cam.rotation_euler.to_quaternion();sp.region_3d.view_perspective='CAMERA';sp.region_3d.view_camera_zoom=9
def save_release():
 S.cycles.device='CPU'
 # Camera markers preserve framing as the pose changes.
 for marker in S.timeline_markers:
  frame=marker.frame
  if frame==75:
   hero()
   marker.camera=cam
  else:
   if frame==1:pos,target,focal=(2.48,-27,8.9),(0,0,4.21),49.55
   if frame==45:pos,target,focal=(-1.459,-22.44,8.2),(0,0,4.39),52.6
   if frame==110:pos,target,focal=(19.91,15.411,11.267),(0,1.543,6.429),41
   view(frame,pos,target,focal,1334,1134)
   ob=node('镜头 · '+marker.name,pos,None,cam.data.copy())
   ob.rotation_euler=cam.rotation_euler;ob.hide_set(True)
   marker.camera=ob
  for key in ['location','rotation_euler']:floor.keyframe_insert(key,frame=frame)
 for layer in floor.animation_data.action.layers:
  for strip in layer.strips:
   for bag in strip.channelbags:
    for fc in bag.fcurves:
     for pt in fc.keyframe_points:pt.interpolation='CONSTANT'
 hero()
 S.camera=cam
 for area in b.context.screen.areas:
  if area.type=='VIEW_3D':area.spaces.active.camera=cam
 S.render.filepath='//输出/龙卷风_'
 S.name='龙卷风 · 机甲展示'
 note=b.data.texts.new('使用说明')
 note.write('时间轴 1 双刀展开 ｜ 45 交叉架刀 ｜ 75 横刀突进 ｜ 110 背负旋翼。各帧已绑定展示相机。\\n打开文件默认显示第 75 帧。按小键盘 0 退出相机视图，按 Alt+Z 切换透明显示。\\n模型按零件分组。转动各关节空物体可调整姿势，手握与背挂之间在第 110 帧切换。\\n由实拍视频和截图估算外形及比例，供造型展示。')
 b.ops.wm.save_as_mainfile(filepath=str(out/'龙卷风·精修版.blend'),compress=True)

def screen(p):
 xyz=world_to_camera_view(S,cam,V(p))
 return tuple(round(v,1) for v in (xyz.x*667,(1-xyz.y)*567))
def report():
 with open(Path(D)/'check'/'points.txt','w',encoding='utf8') as fp:
  def proj(n,p):print(n,screen(p),[round(x,2) for x in p],file=fp)
  for s,arm,fore,hand,blade,thigh,knee,wing,pod in joints:
   for ob,pt,n in [(pod,(0,-1.9,1.258),'炮顶'),(pod,(0,-1.9,-.504),'炮底'),(arm,(0,0,0),'肩'),(fore,(0,0,0),'肘'),(hand,(0,0,0),'腕'),(blade,(0,0,0),'刀柄'),(blade,(5.41*s,0,0),'刀尖'),(wing,(2.47*s,0,-.217),'翼尖'),(wing,(.105*s,-.2,.014),'轴'),(thigh,(0,0,0),'髋'),(knee,(0,-.4,0),'膝'),(knee,(0,-.88,-2.568),'小腿下缘'),(knee,(0,-1.706,-2.894),'足')]:
    proj(n,ob.matrix_world@V(pt))
  for ob,pt,n in [(head,(0,-.2,1.159),'头顶'),(head,(0,-.612,.02),'下巴'),(chassis,(0,-1.53,3.13),'胸顶'),(chassis,(0,-1.535,2.545),'胸标'),(chassis,(0,-1.421,.921),'窗底'),(root,(0,-1.089,3.911),'胯底')]:
   proj(n,ob.matrix_world@V(pt))
report()
def render(name):
 S.render.filepath=str(out/(name+'.png'));b.ops.render.render(write_still=True)
if '--saveonly' in sys.argv:save_release()
elif '--skip' not in sys.argv:render('横刀突进')
if '--all' in sys.argv or '--front' in sys.argv:
 view(1,(2.48,-27,8.9),(0,0,4.397),48.8,1696,1140);render('双刀展开')
 view(45,(-1.459,-22.44,8.2),(0,0,4.339),52.6,1380,1140);render('交叉架刀')
if '--all' in sys.argv:
 view(1,(19,20,12.66),(0,.228,4.398),52,1656,1220);render('背部结构')
if '--back' in sys.argv or '--all' in sys.argv:
 view(110,(19.91,15.411,11.267),(0,.879,6.429),56,1250,1500);render('背负旋翼')
if '--close' in sys.argv or '--front' in sys.argv:
 view(1,(.606,-16.9,7.04),(0,-.29,7.378),76,1590,1060);render('头部与座舱')
if '--close' in sys.argv:
 view(1,(16.22,-4.2,4.58),(0,1,1.382),76,1440,1080);render('起落架与风扇')
if '--saveonly' not in sys.argv and '--png-only' not in sys.argv and (not testing or '--testsave' in sys.argv):save_release()
