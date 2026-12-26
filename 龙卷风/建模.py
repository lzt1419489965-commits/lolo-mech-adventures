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
O=mat('救援橙','ed5919');A=mat('橙色高光','ff7225');B=mat('深橙','b7320d');W=mat('珍珠白','f3f7fc');G=mat('座舱玻璃','111927',.38,.16);K=mat('石墨','24222a',.38);T=mat('钛合金','8b929c',.73);L=mat('拉丝银','d4e2e9',.55,.23);Y=mat('警戒黄','ffcd21');H=mat('信号红','ca1930');E=mat('琥珀','ffe443');E.node_tree.nodes.get('Principled BSDF').inputs['Emission Color'].default_value=(1,.55,.02,1);E.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value=.8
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
def badge(p,x,y,z,w,m):
 for pts in [[(-.45,.45),(-.23,.41),(0,.53),(.23,.41),(.45,.45),(.4,.26),(0,.2),(-.4,.26)],[(-.37,-.23),(.37,-.23),(.28,-.42),(0,-.53),(-.28,-.42)]]+ [[(s*a,h) for a,h in [(0,.25),(.45,.3),(.49,.15),(.4,-.18),(.045,-.188),(.09,-.07),(.32,-.05),(.33,.02),(.1,0),(.09,.075),(.35,.12),(.37,.18),(.0,.1)]] for s in (-1,1)]:
  front('机车族徽章',p,y,[(x+i*w,z+j*w) for i,j in pts],m,.019,.002)
 box('徽章中脊',p,(x,y+.008,z),(.17*w,.019,.56*w),m,.002)
coll('01 机体 · 救援座舱')
root=node('总控 · 龙卷风',(0,0,0));body=node('腰轴',(0,0,4.85),root)
shell('机身主壳',body,(0,0,0),[(.04,1.48,1.32,.23,.14),(.67,2.08,1.94,.36,.16),(2.99,2.63,2.09,.3,.18),(3.32,2.58,1.92,.27,.16)],O,.076)
shell('前舱下护板',body,(0,0,0),[(.26,1.02,.85,.12,-.39),(.8,2.04,1.52,.27,-.52)],O)
shell('黄黑防撞条',body,(0,0,0),[(.76,2.09,1.82,.32,-.45),(.89,2.15,1.84,.32,-.45)],Y)
shell('驾驶舱白色框架',body,(0,0,0),[(.87,2.17,2.04,.41,-.35),(1.98,2.96,2.16,.54,-.395),(3.06,2.96,2.12,.54,-.415),(3.18,2.63,1.98,.4,-.485)],W,.045)
panel('正面风挡',body,[(-.88,-1.51,1.93),(.88,-1.51,1.93),(.61,-1.399,.946),(-.61,-1.399,.946)],G,.045,1,.021)
badge(body,0,-1.508,2.58,.62,H)
for s in (-1,1):
 for h in [2.28,2.91]:ball('面板铆钉',body,(s*.519,-1.484,h),(.047,.029,.047),W)
 for coords in [[(1,-1.456,2.06),(1,-1.456,3.05),(1.464,-.992,2.72),(1.464,-.992,2.19)],[(.989,-1.456,1.94),(1.445,-.983,2.05),(1.074,-.986,.95),(.721,-1.344,.95)]]:
  panel('侧风挡',body,[(s*(x+.02),y-.025,z) for x,y,z in coords],G,.035,1,.01)
 box('舱侧标牌',body,(s*1.272,-.29,2.02),(.39,.84,1.98),W,.056)
 t=b.data.curves.new('RESCUE','FONT');t.body='RESCUE';t.align_x='CENTER';t.align_y='CENTER';t.size=.35;t.extrude=.007;t.offset=.009;t.materials.append(H)
 a=node('救援标识',(s*1.476,-.32,2.06),body,t);a.rotation_euler=(0,-pi/2,pi if s>0 else 0)
box('锁骨平台',body,(0,-.02,3.25),(2.96,1.34,.14),B)
cyl('颈座',body,(0,0,3.37),.61,.12,Y)
ball('颈球',body,(0,0,3.53),(.28,.28,.29),K)
coll('02 头部 · 护目镜与分面面罩')
head=node('颈部旋转',(0,-.23,3.49),body)
ball('头盔内衬',head,(0,0,.48),(.505,.466,.54),B)
shell('下颌',head,(0,0,0),[(.01,.47,.58,.11,-.099),(.24,.875,.9,.16,-.055),(.57,.899,.94,.14,-.047)],W)
front('黑色眼罩',head,-.563,[(-.46,.61),(.46,.61),(.3,.37),(0,.411),(-.3,.37)],K,.16)
for s in [-1,1]:
 front('金色眼灯',head,-.579,[(s*x,z) for x,z in [(.056,.477),(.133,.533),(.32,.541),(.244,.479),(.114,.453)]],E,.024,.008)
 panel('分面口罩',head,[(0,-.646,.439),(s*.175,-.603,.356),(s*.425,-.476,.426),(s*.38,-.47,.24),(s*.13,-.559,.031),(0,-.612,.018)],W,.086)
 cyl('耳罩',head,(s*.492,-.04,.483),.203,.156,L,0)
 cyl('耳盖',head,(s*.571,-.04,.483),.15,.026,W,0,.008)
shell('消防盔',head,(0,0,0),[(.587,1.01,1.126,.18,-.05),(.856,.91,.963,.212,-.017),(1.031,.667,.76,.177,0),(1.09,.38,.54,.13,0)],O,.073)
shell('中线凸筋',head,(0,0,0),[(.593,.209,1.19,.045,-.074),(.986,.285,1.01,.067,-.051),(1.168,.245,.685,.063,0)],A,.05)

coll('03 腰部 · 髋甲')
box('胯部白色底座',root,(0,0,4.35),(2.29,1.28,.59),W,.16)
front('腰甲',root,-.768,[(-1.16,4.99),(-.78,4.99),(-.55,4.84),(.55,4.84),(.78,4.99),(1.16,4.99),(1.008,4.39),(.602,4.06),(-.602,4.06),(-1.008,4.39)],O,1.36,.059)
front('腹部黑色盾甲',root,-.9,[(-.65,4.77),(.65,4.77),(.6,4.43),(.257,3.964),(-.257,3.964),(-.6,4.43)],K,.2,.048)
box('银条',root,(0,-.916,4.21),(.156,.078,.46),L)
joints=[]
for s in [-1,1]:
 tag='左' if s>0 else '右'
 coll('04 '+tag+'肩 · 六联肩炮')
 pod=node(tag+'肩炮俯仰',(1.893*s,0,3.287),body)
 cyl('承力轴',pod,(-s*.503,0,0),.304,.703,W,0)
 box('黑色支架',pod,(-s*.598,0,.442),(.169,.33,.844),K)
 cyl('连接销',pod,(-s*.518,0,.704),.185,.365,K,0)
 box('炮体外壳',pod,(0,-.115,.642),(.897,2.46,1.026),W,.153)
 cyl('尾部横向涡轮',pod,(0,.916,.553),.51,1.03,W,0,.061)
 for r,h,m in [(.404,.055,L),(.348,.069,K),(.296,.076,G)]:
  cyl('侧排气口',pod,(s*.505,.916,.553),r,h,m,0,.011)
 for i in range(7):box('散热栅',pod,(s*.448,.07+i*.044,.726),(.01,.014,.167),L,.002)
 for yy,t,m in [(-1.174,.139,Y),(-1.556,.681,O)]:
  shell('肩炮罩',pod,(0,yy,0),[(-.444,.931,t,.062,.0),(.116,.974,t,.072,0),(1.144,.974,t,.071,0),(1.284,.845,t,.068,0)],m,.051)
 box('六联发射面板',pod,(0,-1.908,.65),(.788,.078,1.092),G,.065)
 for j in range(3):
  for k in (-1,1):
   pos=(k*.185,-1.962,.302+j*.335)
   cyl('弹舱内衬',pod,pos,.145,.059,K,1,.012)
   ball('红色弹头',pod,(pos[0],-1.996,pos[2]),(.108,.133,.108),H)
 coll('05 '+tag+'臂 · 翼片及手指')
 arm=node(tag+'肩关节',(s*1.994,.013,3.184),body)
 ball('肩轴',arm,(0,0,0),(.395,.384,.402),L)
 box('上臂',arm,(0,0,-.449),(.638,.764,1.225),O,.083)
 box('上臂护盖',arm,(0,-.392,-.748),(.477,.18,.467),A,.047)
 cyl('肘上黄环',arm,(0,0,-1.066),.321,.105,Y)
 cyl('轴杆',arm,(0,0,-1.217),.135,.298,T)
 wing=node(tag+'机翼折轴',(s*.316,.08,-.057),arm)
 pts=[]
 for i in range(41):
  t=pi*i/40;pts.append((s*2.366*sin(t),-.626+.883*cos(t)+.337*sin(t)))
 front('流线翼片',wing,-.125,pts,O,.264,.064)
 for j in [0,.051]:
  front('翼板刻线',wing,-.13,[(s*x,z+j) for x,z in [(.064,-.58),(2.309,-.29),(2.309,-.305),(.064,-.595)]],B,.01,.002)
 for x in [.67,1.391]:
  box('翼板纵缝',wing,(s*x,-.127,-.777),(.014,.011,.613 if x<1 else .414),B,.003)
 badge(wing,s*1.041,-.151,-.444,.531,W)
 for r,y,m in [(.24,-.144,W),(.178,-.214,L),(.139,-.231,W)]:cyl('翼根端盖',wing,(s*.116,y,.071),r,.126,m,1)
 fore=node(tag+'肘关节',(0,0,-1.342),arm)
 ball('肘部球关节',fore,(0,0,0),(.218,.218,.218),K)
 cyl('内套',fore,(0,0,-.21),.266,.19,T)
 cyl('前臂黄环',fore,(0,0,-.226),.392,.113,Y)
 cyl('锥形前臂',fore,(0,0,-1.025),.529,1.568,W,2,.068,.396)
 cyl('手腕轴',fore,(0,0,-1.813),.277,.192,L)
 hand=node(tag+'腕关节',(0,0,-1.984),fore)
 ball('手腕球',hand,(0,0,.041),(.201,.212,.207),T)
 box('掌甲',hand,(0,.055,-.318),(.764,.536,.627),O,.106)
 for i in range(3):
  x=(i-1)*.237
  box('指节底座',hand,(x,-.242,-.353),(.22,.21,.527),T,.039)
  for j in range(2):box('握拳指节',hand,(x,-.311,-.208-.282*j),(.204,.194,.214),O,.027)
 box('拇指',hand,(-s*.385,-.109,-.211),(.229,.376,.361),A,.051)
 blade=node(tag+'旋翼刀',(0,-.121,-.369),hand)
 cyl('刀柄',blade,(0,0,0),.089,1.182,K,0)
 cyl('刀柄端帽',blade,(-s*.556,0,0),.114,.102,T,0)
 front('旋翼刀身',blade,-.06,[(s*x,z) for x,z in [(.53,.098),(3.962,.237),(3.69,-.253),(.53,-.092)]],L,.119,.014)
 for y in [-.075,.059]:
  front('刀背橙色镶条',blade,y,[(s*x,z) for x,z in [(.53,.092),(2.104,.161),(2.19,-.047),(.535,-.058)]],O,.017,.003)
  front('黄色警示',blade,y,[(s*x,z) for x,z in [(2.103,.161),(2.18,.164),(2.265,-.048),(2.19,-.047)]],Y,.017,.002)
 coll('06 '+tag+'腿 · 涵道风扇与滑橇')
 thigh=node(tag+'髋关节',(s*.693,0,4.239),root)
 ball('髋球',thigh,(0,0,0),(.334,.355,.328),T)
 cyl('大腿甲',thigh,(0,0,-.644),.488,1.072,O,2,.04,.316)
 cyl('大腿翻边',thigh,(0,0,-1.154),.507,.078,A)
 knee=node(tag+'膝关节',(0,0,-1.326),thigh)
 ball('膝轴',knee,(0,0,0),(.338,.354,.305),B)
 cyl('膝盖销',knee,(0,0,0),.154,.69,T,0)
 shell('小腿主装甲',knee,(0,0,0),[(-2.567,1.42,1.384,.199,-.356),(-.91,1.239,1.188,.226,-.254),(-.111,.936,.887,.17,-.123)],O,.04)
 shell('膝前凸甲',knee,(0,0,0),[(-1.033,.527,.383,.119,-.703),(-.793,.606,.461,.164,-.717),(-.157,.354,.33,.118,-.491)],A,.068)
 panel('起落架暗槽',knee,[(-.118,-.906,-1.203),(.118,-.906,-1.203),(.266,-1.072,-2.466),(-.266,-1.072,-2.466)],G,.049)
 cyl('起落架支柱',knee,(0,-1.024,-1.83),.049,1.09,T).rotation_euler.x=-.124
 ball('起落架轮',knee,(0,-1.102,-2.212),(.147,.127,.219),L)
 side('底部滑橇',knee,-.148,[(-1.588,-2.894),(-.822,-2.594),(.187,-2.598),(.3,-2.819)],O,.296,.022)
 cyl('足轮轴',knee,(0,-.866,-2.714),.135,.502,T,0)
 fan=node(tag+'尾部风扇座',(0,1.274,-1.391),knee)
 # Annular duct, open through the centre
 rows=[[(x,y,z) for y,z,_ in ring(0,r,64)] for x,r in [(-.524,.942),(.524,.942),(.524,.698),(-.524,.698)]]
 faces=[(j*64+i,j*64+(i+1)%64,((j+1)%4)*64+(i+1)%64,((j+1)%4)*64+i) for j in range(4) for i in range(64)]
 mesh('贯通风道',fan,sum(rows,[]),faces,O,.048)
 side('风道前接板',fan,-.495,[(-.946,.935),(.041,.941),(-.792,.465),(-.74,-.547),(.032,-.936),(-.946,-.957)],O,.99,.044)
 rotor=node(tag+'风扇转轴',(0,0,0),fan)
 cyl('轮毂',rotor,(0,0,0),.225,.524,T,0)
 for k in [-1,1]:cyl('轮毂盖',rotor,(k*.274,0,0),.171,.051,L,0)
 for i in range(5):
  a=node('扇叶轴',(0,0,0),rotor);a.rotation_euler.x=i*2*pi/5
  bladelet=side('扇叶',a,-.042,[(-.064,.14),(.122,.176),(.263,.60),(-.049,.688)],T,.088)
  bladelet.rotation_euler.z=.49
 for k in [-1,1]:
  side('尾翼',fan,k*.412-.062,[(0,.92),(.478,.829),(1.67,-.38),(1.729,-.792),(.104,-.89),(.708,-.555),(.89,-.041),(.66,.584)],O,.124)
  side('白色尾翼饰板',fan,k*.49-.012,[(.864,.21),(1.561,-.481),(1.698,-.612),(.664,-.665),(.919,-.21)],W,.024)
 arm.rotation_euler.y=-s*.163;thigh.rotation_euler.y=-s*.106;fore.rotation_euler.x=-.19
 blade.rotation_euler.y=-s*.235
 joints.append((s,arm,fore,hand,blade,thigh,knee,wing))

coll('07 后背 · 旋翼挂架')
for s in [-1,1]:
 shell('白色背舱',body,(s*1.636,.877,0),[(1.206,.24,.32,.095,.24),(1.64,.672,.8,.19,.126),(2.98,.737,1.001,.185,0)],W,.091)
 box('舱侧识别条',body,(s*2.007,.924,2.33),(.033,.121,.473),O)
 box('白色吊臂',body,(s*.91,1.096,3.199),(1.193,.547,.442),W,.083)
box('背部机匣',body,(0,1.303,2.349),(1.043,.66,1.706),O,.084)
cyl('挂架轴',body,(0,1.711,2.693),.252,.651,K,1)
box('旋翼挂架',body,(0,2,2.693),(.853,.277,.354),W)
cyl('挂架插销',body,(0,2.04,2.693),.164,.784,L)
for s,arm,fore,hand,blade,thigh,knee,wing in joints:
 for a in (arm,fore,hand,blade,thigh,knee,wing):a.keyframe_insert('rotation_euler',frame=1)
 arm.rotation_euler.y=-s*.247;fore.rotation_euler.x=-1.43+s*.092;hand.rotation_euler.x=1.43-s*.092;blade.rotation_euler.y=-s*(pi-.831)
 thigh.rotation_euler.y=-s*.378;knee.rotation_euler.y=s*.268;wing.rotation_euler.y=s*.26
 for a in (arm,fore,hand,blade,thigh,knee,wing):a.keyframe_insert('rotation_euler',frame=45)
 arm.rotation_euler.y=-s*.24;arm.rotation_euler.x=-1.32 if s>0 else -.12
 fore.rotation_euler.x=-.34 if s>0 else -.51
 hand.rotation_euler.x=1.66 if s>0 else .63
 blade.rotation_euler.y=-2.748 if s>0 else -.77
 thigh.rotation_euler.y=-s*.08;thigh.rotation_euler.x=-.21 if s>0 else -.19
 knee.rotation_euler.y=0;knee.rotation_euler.x=.31 if s>0 else 1.31
 wing.rotation_euler= (arm.rotation_euler.to_quaternion().inverted() @ Quaternion((0,1,0),-.487 if s>0 else .068)).to_euler()
 for a in (arm,fore,hand,blade,thigh,knee,wing):a.keyframe_insert('rotation_euler',frame=75)
S.timeline_markers.new('横刀突进',frame=75)
S.frame_end=75;S.timeline_markers.new('双刀展开',frame=1);S.timeline_markers.new('交叉架刀',frame=45);S.frame_set(1)

coll('08 摄影棚')
S.world=b.data.worlds.new('柔光');S.world.use_nodes=True;S.world.node_tree.nodes['Background'].inputs[0].default_value=(.52,.58,.68,1)
floor=box('影棚地面',None,(0,0,-.091),(200,200,.1),mat('雾蓝灰','788394',0,.77))
def aim(a,t):a.rotation_euler=(V(t)-a.location).to_track_quat('-Z','Y').to_euler()
for pos,power,size,col in [((-6,-8,14),1700,7,(1,.87,.79)),((8,-5,10),1120,6,(.82,.902,1)),((2,5,13),2220,5,(1,.84,.66)),((-7,2,7),760,4,(.77,.86,1))]:
 l=b.data.lights.new('柔光箱','AREA');l.energy=power;l.shape='DISK';l.size=size;l.color=col;a=node('柔光箱',pos,None,l);aim(a,(0,0,5))
cam=node('产品摄影',(8,-32,12),None,b.data.cameras.new('正交镜头'));cam.data.type='ORTHO';cam.data.ortho_scale=15.9;aim(cam,(0,0,4.92));S.camera=cam
S.render.engine='CYCLES';S.cycles.samples=9;S.cycles.use_denoising=True;S.cycles.max_bounces=4
S.render.resolution_x=1152;S.render.resolution_y=864;S.render.resolution_percentage=100
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast'
for ob in C.objects:ob.hide_set(True)
for area in b.context.screen.areas:
 if area.type=='VIEW_3D':
  sp=area.spaces.active;sp.overlay.show_overlays=False;sp.shading.color_type='MATERIAL';sp.shading.show_cavity=True;sp.shading.cavity_type='WORLD';sp.region_3d.view_location=(0,0,4.89);sp.region_3d.view_distance=18;sp.region_3d.view_rotation=cam.rotation_euler.to_quaternion();sp.region_3d.view_perspective='ORTHO'
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=D+'/龙卷风.blend')
def render(name,loc,scale,target=(0,0,4.9)):
 cam.location=loc;aim(cam,target);cam.data.ortho_scale=scale;S.render.filepath=D+'/'+name+'.png';b.ops.render.render(write_still=True)
S.frame_set(75)
render('横刀突进',(3,-32,9),14)
if '--all' not in sys.argv:sys.exit(0)
S.frame_set(1)
render('正面双刀',(6,-32,11),15.8)
render('背部结构',(23,25,14),15.6)
S.frame_set(45)
render('交叉架刀',(-4,-31,10),14)
