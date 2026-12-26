import os
src=(D.parent.parent/'制作/assemble.py').read_text(encoding='utf8')
exec(src[src.index('def mat'):src.index('O=mat(')]+src[src.index('def node'):src.index('from mathutils import Euler')])
b.context.preferences.filepaths.save_version=0
for o in list(h.children):b.data.objects.remove(o,do_unlink=True)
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
def plastic(n,c,r=.33,f=.06):
 a=mat(n,c,f,r);p=a.node_tree.nodes.get('Principled BSDF').inputs
 p['Coat Weight'].default_value=.11;p['Coat Roughness'].default_value=.215
 return a
O=plastic('消防盔 · 琥珀橙','da5817',.312)
R=plastic('盔檐 · 暗橘','c45c1a',.38)
A=plastic('盔顶 · 迎光棱','e15f1c',.29)
W=plastic('口罩 · 瓷白','d7e5e8',.367)
W2=plastic('口罩 · 冷白','bfced3',.33)
W3=plastic('口罩 · 亮边','eff5f6',.3)
L=plastic('听筒 · 铝灰','c5d4d8',.34,.45)
T=plastic('听筒 · 暗银','809297',.37,.48)
K=plastic('头部 · 消光黑','20191a',.41)
G=plastic('眼框 · 墨黑','100d11',.365)
G.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value=.24
Q=plastic('下颚 · 陶土红','8b3319',.39)
E=plastic('眼灯 · 明黄','f5d708',.33)
p=E.node_tree.nodes.get('Principled BSDF').inputs
p['Emission Color'].default_value=(1,.79,.007,1);p['Emission Strength'].default_value=.145
p['Specular IOR Level'].default_value=.22
# Center the neck axis and broaden its connection under the skull.
h.location=(0,-.219,2.987)
h.scale=(.943,.949,.951)
joint=b.data.objects['颈部球轴']
joint.scale=(.148,.152,.177)
neck=joint.parent
for obj in neck.children:
 if obj.name.startswith('颈部 · 暗铜转轴'):
  obj.scale=(1.02,1.02,.4);obj.location.z-=.047
 elif obj.name.startswith('颈部 · 转轴止口'):
  obj.scale=(1.04,1.03,.6);obj.location.z-=.045
 elif obj.name=='颈部底座':obj.scale=(.47,.45,.454)
# Flat shell seat and recessed slot for the neck tongue, visible beneath the visor.
bronze=plastic('球头 · 古铜','67412a',.36,.49)
rows=[]
for z,w,yf,yr in [(.023,.285,-.18,.285),(.041,.318,-.192,.375),(.098,.346,-.201,.426),(.163,.36,-.205,.449),(.255,.371,-.217,.458),(.308,.375,-.223,.458),(.326,.364,-.225,.448),(.545,.363,-.225,.415),(.601,.363,-.216,.394)]:
 half=[(0,yf,z),(.43*w,yf,z),(.78*w,yf+.035,z),(.934*w,yf+.079,z),(w,-.079,z),(w,.047,z),(.976*w,yr*.48,z),(.919*w,yr*.68,z),(.8*w,yr*.84,z),(.62*w,yr*.95,z),(.31*w,yr*.992,z),(0,yr,z)]
 rows.append(half+[(-x,y,z) for x,y,z in half[-2:0:-1]])
jaw=loft('头壳 · 方槽颌座',h,rows,O,0)
jaw.data.materials.append(K)
for f in jaw.data.polygons:
 if f.index==0 or (f.index>=2 and 4<=(f.index-2)%22<=17):f.material_index=1
cut(jaw,(0,-.242,.122),(.168,.32,.262),.009);clean(jaw);finish(jaw,.008)
box('头壳 · 颈轴插片',h,(0,-.133,.126),(.134,.103,.224),bronze,.013)
box('头壳 · 颈轴连接块',h,(0,-.084,.02),(.132,.171,.039),bronze,.014)
# Brow follows the black visor and rises above each eye.
def brow(x):
 return .031*math.exp(-((abs(x)-.216)/.125)**2)-.011*(abs(x)/.454)**3-.009
rows=[]
for z,w,back,front,down,wave in [(.526,.43,.484,.563,.382,1),(.531,.445,.496,.593,.378,1),(.542,.45,.5,.607,.367,1),(.566,.45,.501,.61,.339,.95),(.632,.444,.499,.59,.24,.72),(.705,.434,.493,.559,.124,.44),(.813,.409,.47,.544,.027,.21),(.911,.378,.439,.501,0,.05),(.948,.353,.425,.466,0,0),(.971,.331,.402,.437,0,0),(1.001,.264,.37,.367,0,0),(1.028,.188,.314,.296,0,0),(1.049,.138,.209,.207,0,0),(1.054,.062,.138,.131,0,0)]:
 row=[]
 for i in range(160):
  t=i*pi/80;u=arc(sin(t),.69);k=max(0,min(1,(u+.105)/.43));k=k*k*(3-2*k)
  x=(w-.019*k*down/.394)*arc(cos(t),.698)
  row.append((x,u*(back if u>0 else front),z-down*k+brow(x)*wave*min(1,max(0,-u*2.3))))
 rows.append(row)
# underside is divided into bands so the helmet can be opened over the face
def ringMesh(n,rows,m):
 k=len(rows[0]);v=sum(rows,[]);f=[]
 for j in range(len(rows)-1):
  for i in range(k):
   a=j*k+i;c=j*k+(i+1)%k;f.append([a,c,c+k,a+k])
 for j in range(k//2):
  i=k//4+j;a=k//4-j
  f.append(list(dict.fromkeys([i,(i+1)%k,(a-1)%k,a%k])))
 f.append(list(range(len(v)-k,len(v))))
 return mesh(n,h,v,f,m,0,smooth=True)
helmet=ringMesh('头盔 · 弧形眉檐与后壳',rows,O)
for s in (-1,1):
 name='左' if s>0 else '右'
 for i,(x,z,y) in enumerate([(.143,.856,.371),(.12,.238,.441),(.12,.189,.441)]):
  cut(helmet,(s*x,y+.066,z),(.151,.132,.032),.007)
  box(name+'后盔 · 通气槽'+str(i),h,(s*x,y+.006,z),(.15,.014,.031),K,.004)
clean(helmet);finish(helmet,.0025)
# Continuous crest, with narrow raised flanges running along the edges.
sections=[(-.59,.545,.05,0),(-.642,.556,.084,3),(-.658,.591,.11,8),(-.663,.673,.116,13),(-.631,.817,.124,17),(-.589,.927,.144,22),(-.557,1.014,.152,28),(-.501,1.075,.153,40),(-.458,1.116,.15,55),(-.397,1.143,.147,72),(-.324,1.155,.144,86),(-.147,1.159,.14,90),(.124,1.15,.133,95),(.222,1.131,.125,109),(.29,1.096,.115,124),(.336,1.043,.102,145),(.36,.986,.085,159),(.372,.941,.068,167)]
def crest_pt(sec,frac,depth):
 y,z,w,a=sec;t=radians(a)
 return (frac*w*(1.04-.054*max(0,min(1,(z-.68)/.37))),y+depth*cos(t)+.018*max(0,1-abs(a-32)/42),z-depth*sin(t))
cross=[(-.94,.165),(-1,.076),(-.998,.059),(-.94,.039),(-.79,.026),(-.714,.012),(-.65,.004),(-.56,.001),(0,0),(.56,.001),(.65,.004),(.714,.012),(.79,.026),(.94,.039),(.998,.059),(1,.076),(.94,.165)]
crest=loft('头盔 · 梯形中脊',h,[[crest_pt(sec,x,d) for x,d in cross] for sec in sections],O,0,smooth=True)
for s in (-1,1):
 pts=[]
 for j,sec in enumerate(sections[1:-2]):
  r=min(1,.38+j*.36,.35+(len(sections)-4-j)*.26)
  pts.append([crest_pt(sec,s*(1.02+f*r),.05+d*r) for f,d in [(-.26,.041),(-.20,-.024),(-.145,-.037),(-.074,-.041),(-.028,-.038),(.009,-.031),(.118,.007),(.182,.055)]])
 loft(('左' if s>0 else '右')+'盔脊 · 纵向凸棱',h,pts,A,0,smooth=True)

# Layered black eye sockets and the ochre rim below the eyes.
cols=[];lip=[]
for x,y,z in [(0,-.493,.429),(.044,-.488,.421),(.112,-.47,.393),(.147,-.459,.384),(.19,-.439,.401),(.226,-.415,.427),(.265,-.38,.462),(.292,-.349,.487),(.311,-.292,.483)]:
 cols.append([(x,y+.031,.314+.011*abs(x)),(x,y,z-.016),(x,y-.002,.554)])
 lip.append([(x,y-.006,z-.024),(x,y-.005,z+.002)])
mask('颧骨 · 眼下密封线',mirror(lip),R,.003,.015)
mask('眼眶 · 烟黑护镜',mirror(cols),G,.005,.093)
box('眼眶 · 插接底座',h,(0,-.286,.427),(.45,.15,.189),K,.012)
# Almond-shaped facets, upper lid and inset optics.
amber=plastic('眼灯 · 琥珀倒边','bf7615',.28,.28)
for s in (-1,1):
 name='左' if s>0 else '右'
 for n,m,sw,sh,dy in [('眼眶内圈',K,1.155,1.42,.004),('琥珀灯框',amber,1.038,1.12,.012),('金色眼灯',E,1,1,.018)]:
  contour=[(.066,.544),(.088,.556),(.119,.573),(.164,.586),(.22,.587),(.235,.58),(.223,.557),(.194,.54),(.162,.528),(.122,.527),(.087,.532)]
  pts=[]
  for x,z in contour:
   x=(x-.15)*sw*.91+.149;z=(z-.554)*sh*.806+.467
   for a,bb in zip(cols,cols[1:]):
    x1,y1,_=a[1];x2,y2,_=bb[1]
    if x1<=x<=x2:
     yy=y1+(y2-y1)*(x-x1)/(x2-x1)
     break
   pts.append((s*x,yy-.001-dy*.66,z))
  panel(name+n,h,pts,m,.024,1,.0031)
 for n,x,r,w,m,d in [('耳座',.42,.178,.069,T,.008),('耳筒',.457,.18,.071,L,.01),('耳圈',.491,.179,.032,W3,.006),('内嵌环',.505,.148,.021,T,.004)]:
  cyl(name+n,h,(s*x,.049,.437),r,w,m,0,d)
 cap=cyl(name+'耳盖 · 双孔',h,(s*.519,.049,.437),.133,.036,W2,0,0)
 for yy in (-.029,.029):
  cut(cap,(s*.534,.049+yy,.394),(.034,.028,.041),.004)
  box(name+'耳盖 · 双孔底',h,(s*.518,.049+yy,.394),(.007,.027,.039),T,.003)
 clean(cap);finish(cap,.003)
 for j in range(4):
  a=pi/4+j*pi/2
  t=box(name+'耳圈 · 分缝',h,(s*.497,.049+.164*cos(a),.437+.164*sin(a)),(.021,.031,.009),K,.0015)
  t.rotation_euler.x=a
# Coordinates of lower cheek, diagonal step and upper edge traced on the white faceplate.
fronts=[
 (0,-.543,.002,.19,.405),(.061,-.541,.014,.19,.389),(.115,-.526,.033,.19,.363),
 (.136,-.505,.049,.187,.354),(.151,-.472,.061,.184,.356),(.167,-.454,.072,.19,.364),
 (.218,-.418,.118,.222,.406),(.285,-.369,.167,.26,.458),(.311,-.326,.192,.27,.479),
 (.355,-.247,.207,.274,.486),(.361,-.186,.204,.28,.487),(.353,-.154,.201,.28,.474)]
columns=[]
for i,(x,y,z,t,hi) in enumerate(fronts):
 k=(0,0,.04,.12,.96,1,1,1,1,1,1,1)[i]
 top=(.031,.029,.017,.004,-.021,-.026,-.029,-.036,-.04,-.042,-.031,-.02)[i]
 columns.append([(x,y+.018,z),(x,y+.004,z+.029),(x,y+.046*k,t-.025),(x,y+.042*k,t-.013),(x,y-.006*k,t+.014),(x,y-.012*k,t+.033),(x,y+top-.006,hi-.049),(x,y+top-.004,hi-.026),(x,y+top+.009,hi)])
rows=[c+[(x*.91,y+.079,z+.006) for x,y,z in reversed(c)] for c in mirror(columns)]
plate=loft('面甲 · 折角护罩',h,rows,W,0)
plate.data.materials.append(W2);plate.data.materials.append(W3)
for f in plate.data.polygons:
 if f.index<2:continue
 i,j=divmod(f.index-2,18);i=max(i-11,10-i)
 if j in (0,1,2,3) and i>=4:f.material_index=1
 if j in (4,6,7):f.material_index=2
# Five fine vents on the nearly flat centre panel
for i in range(-2,3):
 x=i*.023+.0002
 cut(plate,(x,-.549,.198),(.006,.031,.057-.007*abs(i)),0)
 box('面甲 · 浅槽衬',h,(x,-.536,.198),(.0059,.004,.056-.007*abs(i)),W2,.0006)
clean(plate);finish(plate,.004,16)
cyl('头壳 · 颈杆',h,(0,0,-.067),.079,.205,bronze,2,.009)
cyl('头壳 · 颈轴止口',h,(0,0,-.005),.141,.047,bronze,2,.008)
dome('头壳 · 颈球',[(-.228+.147*sin(j*pi/24),.143*cos(j*pi/24),.143*cos(j*pi/24),0) for j in range(-11,12)],bronze,1)
for s in (-1,1):
 name='左' if s>0 else '右'
 cyl(name+'壳体 · 耳轴座',h,(s*.383,.049,.437),.149,.077,O,0,.008)
 cyl(name+'壳体 · 耳轴',h,(s*.42,.049,.437),.07,.046,T,0,.005)
 # Orange post and the rear cuff.
 rail=[]
 for zz,xx,yy in [(.043,.314,-.118),(.099,.346,-.104),(.183,.367,-.074),(.316,.38,-.023)]:
  rail.append([(s*(xx+u),yy+v,zz) for u,v in [(-.05,-.019),(-.001,-.019),(.009,-.009),(.01,.024),(-.004,.037),(-.05,.037)]])
 loft(name+'壳体 · 耳下立柱',h,rail,O,.005)
 # Underfold, with a continuous bevel from the angled lip to the back edge
 cols=[]
 for x0,y0,z0,x1,y1,z1 in [(.081,-.463,.019,.152,-.432,.154),(.136,-.423,.045,.214,-.393,.201),(.155,-.359,.055,.275,-.331,.224),(.166,-.283,.063,.328,-.253,.23),(.179,-.228,.061,.344,-.172,.231),(.199,-.208,.062,.358,-.137,.229)]:
  cols.append([(s*x0,y0,z0),(s*(x0+.018),y0-.008,z0+.017),(s*x1,y1,z1)])
 mask('面甲 · '+name+'颌下折返面',cols,W2,.005,.044)
 # vertical tab runs from the outside eye corner to the side fold
 mask('面甲 · '+name+'颧侧立边',[[(s*x,y,z),(s*x,y-.006,zu)] for x,y,z,zu in [(.294,-.417,.194,.468),(.319,-.398,.191,.494),(.354,-.335,.192,.496),(.387,-.244,.201,.49),(.397,-.145,.205,.487),(.395,-.093,.211,.487)]],W3,.008,.039)
 panel('面甲 · '+name+'立边压线',h,[(s*x,y,z) for x,y,z in [(.328,-.391,.224),(.34,-.37,.224),(.34,-.37,.367),(.328,-.391,.385)]],W2,.014,1,.002)
# The slide control drives only local presentation offsets. The animated neck remains intact.
h['分件展开']=0.0
h.id_properties_ui('分件展开').update(min=0.0,max=1.0,description='0 装配，1 分件展示')
parts=list(h.children)
def drive(ob,prop,idx,rest,amount):
 fc=ob.driver_add(prop,idx);dr=fc.driver;dr.type='SCRIPTED'
 v=dr.variables.new();v.name='spread';v.type='SINGLE_PROP';v.targets[0].id=h;v.targets[0].data_path='["分件展开"]'
 dr.expression=f'{rest:.6f}+({amount:.6f})*spread'
groups=[]
for title,piv,delta,yaw in [
 ('01 橙色头壳与颈球',(0,0,.53),(-.616,.02,.092),.46),
 ('02 黑金眼罩',(0,-.471,.558),(.624,.311,.163),0),
 ('03 白色面甲',(0,-.422,.28),(.624,.291,-.126),0),
 ('04 左耳盖',(.466,.049,.437),(.432,-.14,.625),-1.36),
 ('05 右耳盖',(-.466,.049,.437),(.815,-.14,.625),1.36)]:
 group=node(title,piv,h);group.empty_display_size=.061
 for k in range(3):drive(group,'location',k,piv[k],delta[k])
 drive(group,'rotation_euler',2,0,yaw);groups.append(group)
for o in parts:
 n=o.name
 i=0
 if any(kw in n for kw in ('护镜','眼眶','眼灯','琥珀灯框','密封线')):i=1
 if n.startswith('面甲'):i=2
 if '壳体' not in n and n.startswith(('左','右')) and any(kw in n for kw in ('耳座','耳筒','耳圈','内嵌环','耳盖')):i=3 if n.startswith('左') else 4
 o.parent=groups[i];o.location-=groups[i].location
for a in b.context.selected_objects:a.select_set(False)
h.select_set(True)
b.context.view_layer.objects.active=h
b.context.view_layer.update()
for area in b.context.screen.areas:
 if area.type=='PROPERTIES':area.spaces.active.context='OBJECT'
b.data.texts['使用说明'].write('\n头部按 5 组分件。选中 02 头部集合下的「颈部旋转」，在物体属性的自定义属性中拖动「分件展开」。0 为装配，1 为拆开陈列。推荐第 1 帧正面观察。')
if 'save' in args:b.ops.wm.save_as_mainfile(filepath=str(D/'龙卷风·实物分件版.blend'),compress=True,copy=True)


