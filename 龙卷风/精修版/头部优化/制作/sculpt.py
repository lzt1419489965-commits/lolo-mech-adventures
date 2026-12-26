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
# Raise and centre the original rotating joint. Recess the socket into a yellow plate.
h.location=(0,-.218,2.987);h.scale=(.943,.949,.951)
balljoint=b.data.objects['颈部球轴'];balljoint.location=(0,-.218,3.457);balljoint.scale=(.158,.16,.177);balljoint.data.materials[0]=K
axis=b.data.objects['颈部轴套'];base=b.data.objects['颈部底座']
axis.scale=(.475,.45,.88);axis.location=(0,-.218,3.32);axis.data.materials[0]=R
base.scale=(.478,.455,.507);base.location=(0,-.218,3.359)
Y=plastic('领甲 · 暖黄','f0ca32',.38)
neck=base.parent
shell('颈部 · 黄色安装板',neck,(0,-.09,3.314),[(-.041,2.34,1.397,.183,0),(.03,2.34,1.397,.183,0),(.051,2.272,1.33,.159,0)],Y,.011)
for s in (-1,1):
 box('颈座 · 两端嵌条',neck,(s*.798,-.462,3.368),(.48,.296,.016),R,.007)
 box('颈座 · 两端扣板',neck,(s*.798,-.46,3.375),(.438,.25,.019),b.data.materials['救援橙'],.007)
cyl('颈部 · 暗铜转轴',neck,(0,-.218,3.483),.148,.258,K,2,.024)
cyl('颈部 · 转轴止口',neck,(0,-.218,3.517),.164,.045,Q,2,.009)
# Underjaw, visible burnt-orange side cheeks. Shorter charcoal nape.
# Segmented jaw and black rear gasket use a common edge loop below the ear.
rows=[]
for z,w,yfront,yrear,seam in [(.014,.269,-.469,.32,-.115),(.025,.307,-.49,.369,-.099),(.069,.347,-.503,.409,-.074),(.155,.393,-.512,.46,-.018),(.192,.401,-.514,.465,-.003),(.293,.408,-.508,.456,.014),(.413,.412,-.497,.437,.03),(.541,.405,-.48,.438,.032)]:
 half=[(0,yfront,z),(.51*w,yfront+.034,z),(.824*w,yfront+.1,z),(.964*w,yfront+.188,z),(.991*w,seam-.049,z),(w,seam,z),(.998*w,seam+.074,z),(.975*w,yrear*.51,z),(.9*w,yrear*.746,z),(.743*w,yrear*.891,z),(.49*w,yrear*.962,z),(.253*w,yrear*.992,z),(0,yrear,z)]
 rows.append(half+[(-x,y,z) for x,y,z in half[-2:0:-1]])
jaw=loft('下颌 · 分色包边与后颈垫',h,rows,Q,.015)
jaw.data.materials.append(K)
for f in jaw.data.polygons:
 if f.index==0 or (f.index>=2 and 5<=(f.index-2)%24<=18): f.material_index=1
# Brow follows the black visor and rises above each eye.
def brow(x):
 return .026*math.exp(-((abs(x)-.212)/.123)**2)-.014*(abs(x)/.454)**3
rows=[]
for z,w,back,front,down,wave in [(.526,.43,.484,.563,.394,1),(.531,.445,.496,.593,.391,1),(.542,.45,.5,.607,.379,1),(.566,.45,.501,.61,.339,.95),(.632,.444,.499,.59,.24,.72),(.705,.434,.493,.559,.124,.44),(.813,.407,.47,.521,.027,.21),(.911,.373,.439,.467,0,.05),(.948,.351,.425,.435,0,0),(.971,.328,.402,.413,0,0),(1.001,.264,.37,.367,0,0),(1.028,.188,.314,.296,0,0),(1.049,.138,.209,.207,0,0),(1.054,.062,.138,.131,0,0)]:
 row=[]
 for i in range(160):
  t=i*pi/80;u=arc(sin(t),.69);k=max(0,min(1,(u+.105)/.43));k=k*k*(3-2*k)
  x=(w-.024*k*down/.394)*arc(cos(t),.69)
  row.append((x,u*(back if u>0 else front),z-down*k+brow(x)*wave*min(1,max(0,-u*2.3))))
 rows.append(row)
# underside is divided into bands so the helmet can be opened over the face
def ringMesh(n,rows,m):
 k=len(rows[0]);v=sum(rows,[]);f=[]
 for j in range(len(rows)-1):
  for i in range(k):
   a=j*k+i;c=j*k+(i+1)%k;f.append([a,c,c+k,a+k])
 for i in range(k//2):
  f.append(list(dict.fromkeys([i,(i+1)%k,(-1-i)%k,(-i)%k])))
 f.append(list(range(len(v)-k,len(v))))
 return mesh(n,h,v,f,m,0,smooth=True)
helmet=ringMesh('头盔 · 弧形眉檐与后壳',rows,O)
for s in (-1,1):
 name='左' if s>0 else '右'
 for i,(x,z,y) in enumerate([(.164,.816,.412),(.127,.249,.452),(.127,.191,.452)]):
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
# Continuous eye band, slim warm lower piping and golden optics
cols=[];seal=[]
for x,y,low in [(0,-.574,.453),(.047,-.569,.442),(.111,-.556,.410),(.139,-.55,.403),(.175,-.532,.419),(.244,-.493,.464),(.314,-.438,.497),(.365,-.366,.501),(.405,-.26,.499),(.42,-.145,.468)]:
 cols.append([(x,y,low),(x,y,.616)])
 seal.append([(x,y+.003,low-.061),(x,y+.002,low+.021)])
mask('眼窗 · 橘色密封线',mirror(seal),R,.004,.11)
mask('眼窗 · 一体黑色眼罩',mirror(cols),G,.005,.115)
for s in [-1,1]:
 name='左' if s>0 else '右'
 for n,m,pad,dy in [('眼窝',K,1.22,.002),('金色眼灯',E,1,.009)]:
  pts=[(.066,.472),(.091,.486),(.122,.499),(.166,.506),(.21,.507),(.218,.502),(.202,.484),(.181,.472),(.154,.464),(.116,.464),(.082,.466)]
  points=[]
  for x,z in pts:
   x=(x-.144)*pad+.144;z=(z-.489)*pad+.489
   points.append((s*x,-.579+.917*x*x-dy,z))
  panel(name+n,h,points,m,.029,1,.003)
 # Two stepped discs with a shallow inset cap and dark gasket
 for n,x,r,w,m,d in [('耳座',.417,.166,.057,T,.009),('耳筒',.464,.159,.104,L,.013),('耳圈',.509,.164,.039,W2,.009),('凹环',.529,.14,.018,T,.005),('耳盖',.54,.126,.03,L,.012)]:
  cyl(name+n,h,(s*x,-.004,.422),r,w,m,0,d)
 box(name+'耳座 · 上锁片',h,(s*.455,-.014,.575),(.071,.121,.035),L,.006)
# Cheeks and the central respirator share a ridge under the visor
cols=[]
for x,y,lo,step,hi in [(0,-.607,.008,.157,.431),(.082,-.596,.02,.163,.401),(.124,-.578,.043,.174,.385),(.151,-.559,.055,.194,.383),(.171,-.545,.082,.226,.394),(.26,-.487,.166,.276,.454),(.304,-.454,.186,.305,.49),(.348,-.393,.197,.302,.502),(.377,-.33,.198,.309,.5),(.402,-.251,.201,.31,.495),(.412,-.117,.224,.318,.492)]:
 cols.append([(x,y-.004,lo),(x,y-.013,step-.055),(x,y-.019,step-.035),(x,y-.049,step-.01),(x,y-.05,step+.005),(x,y-.033,hi-.062),(x,y-.045,hi-.035),(x,y-.043,hi-.014),(x,y-.026,hi)])
cheek=mask('口罩 · 双层颊甲',mirror(cols),W,.006,.143)
cheek.data.materials.append(W2);cheek.data.materials.append(W3)
for f in cheek.data.polygons:
 idx=(f.index-2)%18
 if idx in [0,1]:f.material_index=1
 if idx in [3,5,6]:f.material_index=2
# Faceted nose and a shallow, nearly flush grille
cols=[]
for x,y,lo,hi in [(0,-.666,.004,.435),(.056,-.659,.005,.418),(.108,-.644,.029,.393),(.139,-.621,.044,.382),(.154,-.607,.059,.38),(.169,-.576,.083,.387)]:
 w=x*1.047
 cols.append([(w,y+.023,lo),(w,y+.006,lo+.029),(x,y,.194),(x,y+.004,.294),(x,y+.012,hi-.041),(x,y+.017,hi-.012),(x,y+.032,hi)])
chin=mask('口罩 · 菱形中甲',mirror(cols),W,0,.13)
for i in range(-2,3):
 x=i*.023;z=.198
 cut(chin,(x,-.675+abs(x)*.129,z),(.007,.031,.05-.006*abs(i)),.0015)
 box('口罩 · 竖槽内衬',h,(x,-.661+abs(x)*.081,z),(.0067,.0034,.049-.006*abs(i)),W2,.0008)
clean(chin);finish(chin,.004)
for s in (-1,1):
 name='左' if s>0 else '右'
 mask(name+'面罩 · 颞部护板',[[(s*x,y,lo),(s*x,y-.006,hi)] for x,y,lo,hi in [(.308,-.486,.187,.472),(.335,-.46,.183,.493),(.374,-.39,.184,.507),(.396,-.338,.187,.503),(.411,-.268,.201,.499),(.414,-.161,.208,.499),(.41,-.093,.235,.49)]],W,.007,.085)
 panel(name+'面罩 · 侧压条',h,[(s*x,y,z) for x,y,z in [(.344,-.45,.218),(.355,-.43,.217),(.355,-.43,.41),(.344,-.45,.424)]],W2,.022,1,.003)
 side(name+'耳侧 · 斜切暗槽',h,s*.411,[(-.251,.21),(-.164,.203),(-.094,.259),(-.105,.475),(-.248,.49)],K,s*.017,.004)
 side(name+'耳侧 · 垂直护板',h,s*.399,[(-.298,.197),(-.222,.183),(-.157,.21),(-.145,.272),(-.172,.481),(-.269,.499),(-.293,.477)],W3,s*.041,.008)
 side(name+'耳侧 · 铰链银片',h,s*.429,[(-.178,.267),(-.115,.277),(-.092,.448),(-.171,.466)],L,s*.022,.005)
# Keep the original pose animation and cameras
b.context.view_layer.objects.active=h
b.context.view_layer.update()
if 'save' in args:b.ops.wm.save_as_mainfile(filepath=str(D/'龙卷风·精修版·头部优化.blend'),compress=True,copy=True)


