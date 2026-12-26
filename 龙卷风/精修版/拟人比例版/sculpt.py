import os
src=(D.parent/'制作/assemble.py').read_text(encoding='utf8')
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
R=plastic('盔檐 · 暗橘','a73510',.38)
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
h.location=(0,-.219,2.994)
h.scale=(1.002,.969,1.058)
joint=b.data.objects['颈部球轴']
joint.scale=(.19,.194,.198)
neck=joint.parent
for obj in neck.children:
 if obj.name.startswith('颈部 · 暗铜转轴'):
  obj.scale=(1.35,1.29,.46);obj.location.z-=.047
 elif obj.name.startswith('颈部 · 转轴止口'):
  obj.scale=(1.22,1.18,.7);obj.location.z-=.045
 elif obj.name=='颈部底座':obj.scale=(.565,.534,.454)
# Flat shell seat and recessed slot for the neck tongue, visible beneath the visor.
bronze=plastic('球头 · 古铜','775031',.31,.43)
rows=[]
for z,w,yf,yr in [(.064,.261,-.253,.244),(.082,.286,-.269,.336),(.132,.319,-.29,.405),(.222,.354,-.305,.445),(.314,.371,-.321,.459),(.355,.376,-.325,.459),(.379,.357,-.297,.447),(.625,.356,-.292,.446),(.689,.36,-.258,.426)]:
 half=[(0,yf,z),(.43*w,yf,z),(.78*w,yf+.035,z),(.934*w,yf+.11,z),(w,-.079,z),(w,.047,z),(.976*w,yr*.48,z),(.919*w,yr*.68,z),(.8*w,yr*.84,z),(.62*w,yr*.95,z),(.31*w,yr*.992,z),(0,yr,z)]
 rows.append(half+[(-x,y,z) for x,y,z in half[-2:0:-1]])
jaw=loft('头壳 · 方槽颌座',h,rows,O,0)
jaw.data.materials.append(K)
for f in jaw.data.polygons:
 if f.index==0 or (f.index>=2 and 5<=(f.index-2)%22<=16):f.material_index=1
cut(jaw,(0,-.242,.122),(.174,.324,.298),.009);clean(jaw);finish(jaw,.008)
box('头壳 · 颈轴插片',h,(0,-.194,.145),(.136,.141,.22),bronze,.013)
box('头壳 · 颈轴连接块',h,(0,-.104,.05),(.132,.238,.055),bronze,.014)
# Brow follows the black visor and rises above each eye.
def brow(x):
 return .045*math.exp(-((abs(x)-.216)/.134)**2)-.019*(abs(x)/.454)**3-.006
rows=[]
for z,w,back,front,down,wave in [(.526,.43,.484,.563,.394,1),(.531,.445,.496,.593,.391,1),(.542,.45,.5,.607,.379,1),(.566,.45,.501,.61,.339,.95),(.632,.444,.499,.59,.24,.72),(.705,.434,.493,.559,.124,.44),(.813,.407,.47,.521,.027,.21),(.911,.373,.439,.467,0,.05),(.948,.351,.425,.435,0,0),(.971,.328,.402,.413,0,0),(1.001,.264,.37,.367,0,0),(1.028,.188,.314,.296,0,0),(1.049,.138,.209,.207,0,0),(1.054,.062,.138,.131,0,0)]:
 row=[]
 for i in range(160):
  t=i*pi/80;u=arc(sin(t),.69);k=max(0,min(1,(u+.105)/.43));k=k*k*(3-2*k)
  x=(w-.029*k*down/.394)*arc(cos(t),.785)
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
 for i,(x,z,y) in enumerate([(.164,.816,.39),(.127,.249,.452),(.127,.191,.452)]):
  cut(helmet,(s*x,y+.066,z),(.151,.132,.034),.007)
  box(name+'后盔 · 通气槽'+str(i),h,(s*x,y+.006,z),(.15,.014,.033),K,.004)
clean(helmet);finish(helmet,.0025)
# Continuous crest, with narrow raised flanges running along the edges.
sections=[(-.586,.61,.05,0),(-.614,.626,.087,3),(-.636,.658,.110,8),(-.635,.723,.119,13),(-.613,.817,.13,17),(-.579,.927,.143,22),(-.542,1.014,.151,28),(-.501,1.075,.153,40),(-.458,1.116,.15,55),(-.397,1.143,.147,72),(-.324,1.155,.144,86),(-.147,1.159,.14,90),(.124,1.15,.133,95),(.222,1.131,.125,109),(.29,1.096,.115,124),(.336,1.043,.102,145),(.36,.986,.085,159),(.372,.941,.068,167)]
def crest_pt(sec,frac,depth):
 y,z,w,a=sec;t=radians(a)
 return (frac*w*(.945-.111*max(0,min(1,(z-.68)/.37))),y+depth*cos(t)+.018*max(0,1-abs(a-32)/42),z-depth*sin(t))
cross=[(-.94,.165),(-1,.076),(-.998,.059),(-.94,.039),(-.79,.026),(-.714,.012),(-.65,.004),(-.56,.001),(0,0),(.56,.001),(.65,.004),(.714,.012),(.79,.026),(.94,.039),(.998,.059),(1,.076),(.94,.165)]
crest=loft('头盔 · 梯形中脊',h,[[crest_pt(sec,x,d) for x,d in cross] for sec in sections],O,0,smooth=True)
for s in (-1,1):
 pts=[]
 for j,sec in enumerate(sections[1:-2]):
  r=min(1,.38+j*.36,.35+(len(sections)-4-j)*.26)
  pts.append([crest_pt(sec,s*(1.02+f*r),.05+d*r) for f,d in [(-.26,.041),(-.20,-.024),(-.145,-.037),(-.074,-.041),(-.028,-.038),(.009,-.031),(.118,.007),(.182,.055)]])
 loft(('左' if s>0 else '右')+'盔脊 · 纵向凸棱',h,pts,A,0,smooth=True)

# Compress upper forehead and round off the back of the skull while preserving vents.
def shape(pt):
 x,y,z=pt
 back=min(1,max(0,(y+.092)/.41))
 lower=min(1,max(0,(.67-z)/.56))
 z=.597+(z-.526)*.893-back*lower*.042
 x*=1-.038*(1-min(1,max(0,(z-.55)/.4))) - .052*back*lower
 return V((x,y*(.963+back*.062)+.016*back*(1-lower),z))
for o in list(h.children):
 if not any(n in o.name for n in ('盔脊','头盔','通气槽')):continue
 p=o.location.copy()
 for v in o.data.vertices:v.co=shape(v.co+p)-p
# Layered black eye sockets and the ochre rim below the eyes.
cols=[];lip=[]
for x,y,z in [(0,-.553,.541),(.033,-.552,.532),(.064,-.547,.51),(.104,-.537,.483),(.159,-.524,.477),(.196,-.502,.482),(.248,-.473,.498),(.288,-.431,.536),(.322,-.381,.545),(.337,-.341,.552)]:
 y+=.028
 cols.append([(x,y+.015,.405+.012*abs(x)),(x,y,z-.016),(x,y-.002,.639)])
 lip.append([(x,y-.004,z-.03),(x,y-.004,z-.01)])
mask('颧骨 · 眼下密封线',mirror(lip),R,.003,.015)
mask('眼眶 · 烟黑护镜',mirror(cols),G,.006,.099)
box('眼眶 · 插接底座',h,(0,-.341,.511),(.45,.15,.2),K,.012)
# Almond-shaped facets, upper lid and inset optics.
amber=plastic('眼灯 · 琥珀倒边','bf7615',.28,.28)
for s in (-1,1):
 name='左' if s>0 else '右'
 for n,m,sw,sh,dy in [('眼眶内圈',K,1.155,1.42,.004),('琥珀灯框',amber,1.038,1.12,.012),('金色眼灯',E,1,1,.018)]:
  contour=[(.062,.54),(.088,.556),(.119,.573),(.164,.586),(.21,.588),(.235,.583),(.223,.557),(.194,.54),(.162,.528),(.122,.527),(.087,.532)]
  pts=[]
  for x,z in contour:
   x=(x-.15)*sw+.15;z=(z-.554)*sh*.92+.551
   pts.append((s*x,-.529+1.191*x*x-dy,z))
  panel(name+n,h,pts,m,.024,1,.0031)
 for n,x,r,w,m,d in [('耳座',.4,.161,.069,T,.008),('耳筒',.431,.161,.059,L,.01),('耳圈',.463,.158,.029,W3,.006),('内嵌环',.477,.133,.021,T,.004)]:
  cyl(name+n,h,(s*x,.003,.482),r,w,m,0,d)
 cap=cyl(name+'耳盖 · 双孔',h,(s*.49,.003,.482),.119,.036,W2,0,0)
 for yy in (-.029,.029):
  cut(cap,(s*.505,.003+yy,.441),(.034,.028,.041),.004)
  box(name+'耳盖 · 双孔底',h,(s*.489,.003+yy,.441),(.007,.027,.039),T,.003)
 clean(cap);finish(cap,.003)
 for j in range(4):
  a=pi/4+j*pi/2
  t=box(name+'耳圈 · 分缝',h,(s*.468,.003+.146*cos(a),.482+.146*sin(a)),(.021,.031,.009),K,.0015)
  t.rotation_euler.x=a
# Single wraparound mask with a sloping nasal plane, raised cheeks, and a broad short chin.
# Each row guides one vertical path from the bottom to the top of the mask.
columns=[
[(0,-.542,.01),(0,-.578,.033),(0,-.595,.09),(0,-.585,.146),(0,-.605,.209),(0,-.608,.258),(0,-.648,.353),(0,-.636,.408),(0,-.597,.483),(0,-.577,.524)],
[(.068,-.536,.011),(.072,-.566,.034),(.083,-.583,.09),(.088,-.577,.149),(.09,-.594,.207),(.088,-.6,.257),(.071,-.617,.352),(.058,-.611,.403),(.046,-.59,.475),(.04,-.578,.501)],
[(.127,-.514,.038),(.135,-.537,.065),(.145,-.55,.108),(.15,-.547,.161),(.15,-.563,.206),(.147,-.568,.265),(.13,-.585,.341),(.122,-.575,.393),(.105,-.566,.436),(.106,-.553,.466)],
[(.162,-.476,.068),(.17,-.503,.087),(.179,-.521,.119),(.184,-.523,.17),(.174,-.543,.222),(.172,-.555,.286),(.175,-.562,.342),(.172,-.556,.398),(.162,-.553,.434),(.159,-.531,.451)],
[(.212,-.431,.103),(.217,-.453,.128),(.227,-.476,.162),(.234,-.483,.2),(.234,-.507,.255),(.231,-.53,.312),(.237,-.536,.362),(.237,-.526,.414),(.222,-.516,.449),(.212,-.498,.467)],
[(.259,-.363,.146),(.265,-.39,.164),(.276,-.421,.195),(.283,-.437,.224),(.283,-.466,.283),(.29,-.488,.341),(.296,-.49,.395),(.289,-.475,.441),(.279,-.464,.477),(.271,-.448,.502)],
[(.281,-.305,.171),(.294,-.332,.193),(.303,-.362,.216),(.313,-.377,.25),(.325,-.407,.302),(.337,-.429,.367),(.339,-.424,.425),(.334,-.416,.474),(.321,-.409,.51),(.312,-.396,.539)],
[(.299,-.224,.196),(.313,-.257,.211),(.324,-.283,.241),(.336,-.308,.277),(.35,-.331,.32),(.369,-.36,.381),(.37,-.359,.44),(.362,-.35,.491),(.355,-.338,.531),(.349,-.327,.558)],
[(.313,-.159,.23),(.325,-.181,.244),(.336,-.192,.261),(.351,-.208,.287),(.364,-.235,.334),(.389,-.258,.395),(.395,-.259,.448),(.391,-.25,.499),(.386,-.24,.531),(.382,-.229,.554)],
[(.325,-.086,.266),(.335,-.099,.273),(.349,-.112,.289),(.358,-.121,.314),(.371,-.129,.347),(.393,-.147,.401),(.4,-.15,.45),(.398,-.15,.498),(.395,-.148,.525),(.391,-.145,.547)]]
# The lower lateral fold is thicker than the web above the jaw.
for i,col in enumerate(columns):
 for j,(x,y,z) in enumerate(col):
  k=min(1,max(0,(i-2)/4))
  y+=(.07-.041*min(1,z/.49))*(1-.77*k)
  if i>=3:
   # trace a break from the chin into the horizontal cheek panel
   zmin=[.08,.127,.188,.211,.228,.234,.249,.255][i-3]
   zfold=[.145,.191,.24,.278,.286,.285,.29][i-3]
   if j==0:z=zmin
   if j==1:z=(zmin+zfold)*.5
   if j==2:z=zfold-.006
   if j==3:z=zfold+.021
   if j==4:z=zfold+.06
   if j==5:z=max(z,zfold+.088)
   if j==6:z=max(z,zfold+.111)
   if j in (0,1,2):y+=.027*k;x-=.014*k
   if j in (3,4,5):y-=.014*k;x+=.008*k
   if i>6:y-=.014*(i-6)
  col[j]=(x,y,z)
rows=[]
for col in mirror(columns):
 rows.append(col+[(x*.877,y+.072,z+.009) for x,y,z in reversed(col)])
plate=loft('面甲 · 一体式鼻梁与颊甲',h,rows,W,0)
plate.data.materials.append(W2);plate.data.materials.append(W3)
for f in plate.data.polygons:
 if f.index<2: continue
 i,j=divmod(f.index-2,20);i=max(i-9,8-i)
 if j in (0,1,2) and i>=3:f.material_index=1
 if j in (3,7,8) and i>=3:f.material_index=2
 if j in (9,19):f.material_index=1
for i in range(-2,3):
 x=i*.024
 cut(plate,(x,-.559+abs(x)*.12,.21),(.008,.032,.05-.006*abs(i)),.0015)
 box('面甲 · 换气槽衬',h,(x,-.543+abs(x)*.12,.21),(.0077,.003,.048-.006*abs(i)),T,.001)
clean(plate);finish(plate,.0055,19)
# Under the helmet sits the socket and the ball fixed to its base.
cyl('头壳 · 后颈短轴',h,(0,.009,.039),.112,.235,bronze,2,.014)
cyl('头壳 · 颈轴止口',h,(0,.009,.037),.144,.043,bronze,2,.009)
dome('头壳 · 颈部球头',[(-.115+.15*sin(j*pi/24),.153*cos(j*pi/24),.151*cos(j*pi/24),.009) for j in range(-11,12)],bronze,1)
for s in (-1,1):
 name='左' if s>0 else '右'
 cyl(name+'壳体 · 耳轴座',h,(s*.361,.003,.487),.138,.077,R,0,.008)
 cyl(name+'壳体 · 耳轴',h,(s*.405,.003,.487),.072,.046,T,0,.005)
 side(name+'壳体 · 颞侧护衬',h,s*.33,[(-.164,.322),(-.064,.312),(-.037,.347),(-.035,.538),(-.154,.574)],R,s*.042,.006)
 side(name+'壳体 · 耳下导棱',h,s*.315,[(-.154,.12),(-.107,.126),(-.034,.364),(-.083,.4)],O,s*.036,.009)
 # Side tab and narrow inset, integral to the faceplate in the exploded view.
 mask('面甲 · '+name+'颧侧立边',[[(s*x,y,z),(s*(x+.01),y-.009,.406),(s*(x+.002),y,zu)] for x,y,z,zu in [(.306,-.442,.258,.513),(.336,-.411,.25,.551),(.373,-.339,.246,.557),(.392,-.274,.253,.55),(.397,-.195,.266,.536)]],W3,.007,.067)
 panel('面甲 · '+name+'立边压线',h,[(s*x,y,z) for x,y,z in [(.341,-.413,.303),(.35,-.401,.303),(.356,-.405,.44),(.348,-.416,.453)]],W2,.018,1,.002)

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
 ('01 橙色头壳与颈球',(0,0,.53),(-.621,.02,.079),.55),
 ('02 黑金眼罩',(0,-.471,.558),(.624,.311,.081),0),
 ('03 白色面甲',(0,-.422,.28),(.624,.291,-.174),0),
 ('04 左耳盖',(.437,0,.487),(.459,-.14,.642),-1.36),
 ('05 右耳盖',(-.437,0,.487),(.792,-.14,.642),1.36)]:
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
if 'save' in args:b.ops.wm.save_as_mainfile(filepath=str(D/'龙卷风·拟人比例版.blend'),compress=True,copy=True)

