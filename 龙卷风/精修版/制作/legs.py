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

