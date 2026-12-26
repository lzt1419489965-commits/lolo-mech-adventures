import bpy as b,bmesh,math,os,sys
from math import sin,cos,pi,radians as R
from mathutils import Vector as V,Quaternion,Euler
from pathlib import Path
D=Path(__file__).resolve().parent
S=b.context.scene
out=D.parent/'指节校正版'
out.mkdir(exist_ok=True)
src=(D/'assemble.py').read_text(encoding='utf8')
exec(src[src.index("def coll"):src.index("O=mat(")]+src[src.index("def node("):src.index("from mathutils import Euler,Matrix")])
O=b.data.materials['救援橙'];K=b.data.materials['石墨'];T=b.data.materials['钛合金']
steel=mat('手指 · 枪灰内骨','505359',.45,.34)
joint=mat('手腕 · 黑色球销','171921',.38,.24)
fire=mat('掌侧暗橙','b94311',.2,.3)
def key(a,field,f,val):
 setattr(a,field,val);a.keyframe_insert(field,frame=f)
def pose(a,angles,rest):
 for f in [1,45,75,110,140]:
  key(a,'rotation_euler',f,tuple(R(t) for t in (rest if f==140 else angles)))
def digit(p,n,w,l,tip=False):
 # Octagonal casing, inset undersurface and a chamfered fingertip.
 def row(z,width,front,back,cut):
  r=width/2
  return [(x,y,z) for x,y in [(-r+cut,front),(r-cut,front),(r,front+cut),(r,back-cut),(r-cut,back),(-r+cut,back),(-r,back-cut),(-r,front+cut)]]
 rows=[row(-.012,w*.971,-.044,.086,.018),row(-.037,w,-.052,.102,.021)]
 if tip:
  rows.extend([row(-l+.098,w*.997,-.054,.102,.022),row(-l+.064,w*.955,-.052,.101,.022),row(-l+.033,w*.806,-.049,.092,.021),row(-l+.012,w*.572,-.041,.08,.018),row(-l+.003,w*.351,-.029,.066,.014)])
 else:rows.extend([row(-l+.056,w,-.052,.102,.021),row(-l+.011,w*.967,-.043,.089,.02)])
 loft(n+' · 橙甲',p,rows,O,.013)
 if tip:
  loft(n+' · 末端内衬',p,[row(-.019,w*.809,-.071,.002,.014),row(-l+.075,w*.809,-.071,.002,.015),row(-l+.031,w*.645,-.058,.005,.013),row(-l+.016,w*.422,-.052,.006,.009)],steel,.012)
 else:box(n+' · 内骨',p,(0,-.027,-l*.481),(w*.838,.088,l*.847),steel,.016)
 cyl(n+' · 关节',p,(0,0,0),.071,w*.839,steel,0,.009)
for tag,s in [('左',1),('右',-1)]:
 h=S.objects[tag+'腕关节'];blade=S.objects[tag+'旋翼刀']
 for obj in list(h.children):
  if obj==blade:continue
  for sub in list(obj.children_recursive):b.data.objects.remove(sub,do_unlink=True)
  b.data.objects.remove(obj,do_unlink=True)
 coll('09 '+tag+'手 · 三指与拇指')
 ball(tag+'腕球',h,(0,0,.035),(.175,.175,.175),joint)
 cyl(tag+'腕球连杆',h,(0,0,-.087),.105,.175,joint)
 cyl(tag+'腕窝压圈',h,(0,.022,-.118),.174,.075,steel,2,.011)
 shell(tag+'手掌',h,(0,0,0),[(-.831,.781,.182,.034,.101),(-.738,.795,.211,.038,.114),(-.338,.776,.261,.051,.099),(-.157,.68,.248,.068,.071),(-.108,.495,.231,.062,.065)],O,.024)
 shell(tag+'手背护板',h,(0,0,0),[(-.829,.78,.086,.025,.162),(-.738,.792,.104,.028,.164),(-.307,.78,.131,.038,.164),(-.187,.722,.13,.042,.145),(-.121,.594,.125,.039,.13),(-.091,.43,.107,.038,.126)],O,.02)
 for a in (-1,1):
  shell(tag+'掌根斜面',h,(s*a*.171,0,0),[(-.491,.243,.137,.034,.037),(-.288,.305,.176,.044,-.008),(-.183,.209,.158,.034,-.016),(-.152,.133,.11,.026,.013)],O,.022)
 for j in range(3):
  p=h
  loc=(s*(j-1)*.264,.062,-.851)
  for k,(length,bend) in enumerate(zip([.24,.235,.201 if j==1 else .196],[-90,-59,-75])):
   n=tag+['食指','中指','外指'][j]+str(k+1)
   p=node(n+' · 屈伸',loc,p)
   pose(p,(bend,0,0),([-1,-.8,-1.5][k],s*(1-j)*.55 if k==0 else 0,0))
   digit(p,n,.252,length,k==2)
   loc=(0,0,-length)
 # A separate opposing thumb extends diagonally when the palm opens.
 p=node(tag+'拇指 · 对掌',(-s*.304,.006,-.323),h)
 pose(p,(-78,s*14,-s*4),(-14,s*48,0))
 digit(p,tag+'拇指根',.211,.248)
 q=node(tag+'拇指 · 弯曲',(0,0,-.248),p)
 pose(q,(0,-s*66,0),(-8,-s*51,0))
 digit(q,tag+'拇指中节',.208,.216)
 u=node(tag+'拇指 · 指尖',(0,0,-.216),q)
 pose(u,(0,-s*34,0),(-5,-s*8,0))
 digit(u,tag+'拇指末节',.198,.201,True)
 for f in (1,45,75):
  S.frame_set(f)
  old=h.rotation_quaternion.copy()
  bo=blade.rotation_quaternion.copy()
  axis=bo@V((1,0,0))
  shift=V((1 if axis.x>0 else -1,0,0)).rotation_difference(axis)
  new=old@shift
  if old.dot(new)<0:new.negate()
  key(h,'rotation_quaternion',f,new)
  key(blade,'rotation_quaternion',f,shift.inverted()@bo)
  key(blade,'location',f,(0,-.091,-.684))
S.frame_end=140
S.frame_set(140)
for tag in ('左','右'):
 wrist=S.objects[tag+'腕关节']; weapon=S.objects[tag+'旋翼刀']
 q=wrist.matrix_world.to_quaternion().inverted()@Quaternion((0,0,1),0)
 key(wrist,'rotation_quaternion',140,wrist.rotation_quaternion@q)
 key(weapon,'rotation_quaternion',140,q.inverted()@weapon.rotation_quaternion)
 key(weapon,'location',140,q.inverted()@weapon.location)
 for ob in (wrist,weapon):
  for layer in ob.animation_data.action.layers:
   for strip in layer.strips:
    for bag in strip.channelbags:
     for fc in bag.fcurves:
      for k in fc.keyframe_points:
       if k.co.x==110:k.interpolation='CONSTANT'
floor=S.objects['弧形无缝影棚']
key(floor,'rotation_euler',140,(0,0,0))
key(floor,'location',140,(0,0,floor.location.z))
S.frame_set(140)
h=S.objects['左腕关节']
M=h.matrix_world.copy()
p=V((-.076,-.006,-.668))
pos=V((.71,-4,-1.12))
cam=node('镜头 · 掌心',M@(p+pos),None,b.data.cameras.new('展掌特写'))
cam.rotation_euler=(M.to_quaternion()@(-pos).to_track_quat('-Z','Y')).to_euler()
cam.data.lens=58
cam.hide_set(True)
S.timeline_markers.new('展掌 · 分节手指',frame=140).camera=cam
S.frame_set(140)
S.camera=cam
S.objects['弧形无缝影棚'].hide_set(True)
S.frame_set(75)
S.camera=S.objects["参考视角"]
note=b.data.texts.new('手部修复说明')
note.write('75 帧双刀握持，110 帧背负旋翼并握拳，140 帧展掌。左右手分别放在 09 号集合中。旋转各手指屈伸节点即可微调指节。')
b.context.preferences.filepaths.save_version=0
fast='--draft' in sys.argv
if fast:out=D/'check'/'指节';out.mkdir(exist_ok=True)
b.ops.wm.save_as_mainfile(filepath=str(out/'龙卷风·指节校正.blend'),compress=True)
S.cycles.samples=3 if fast else 6
S.render.resolution_percentage=50 if fast else 100
def shot(n,w=1100,hgt=956):
 S.render.resolution_x=w;S.render.resolution_y=hgt
 S.render.filepath=str(out/(n+'.png'));b.ops.render.render(write_still=True)
if '--full' in sys.argv:shot('横刀突进',1334,1134)
S.frame_set(140)
if '--full' in sys.argv:shot('展掌实装',1200,1020)
S.frame_set(75)
for m in S.timeline_markers:m.camera=None
cam=S.objects['参考视角'];S.camera=cam
h=S.objects['左腕关节']
for o in S.objects:
 if o.type in ('MESH','CURVE') and o not in h.children_recursive:o.hide_render=True
for o in S.objects:
 if o.type=='LIGHT':o.hide_render=True
S.world.node_tree.nodes['Background'].inputs[0].default_value=(.28,.293,.326,1)
S.world.node_tree.nodes['Background'].inputs[1].default_value=.67
for f,n,pos,up in [(140,'手背对照',(.77,4,2.345),True),(110,'握拳侧面',(-3.4,-1.21,-.52),False),(140,'掌心结构',(.72,-4,-.87),True),(140,'手背结构',(.38,4,-.75),True),(75,'握刀细节',(-1,-4,-.75),False)]:
 if '--ref' in sys.argv and n!='手背对照':continue
 S.frame_set(f);S.camera=cam
 M=h.matrix_world.copy()
 t=V((-.07,0,-.674 if up else -.411))
 cam.location=M@(t+V(pos));cam.rotation_euler=(M.to_quaternion()@(-V(pos)).to_track_quat('-Z','Y')).to_euler();cam.data.lens=66 if up else 70
 if up:cam.rotation_euler.rotate_axis('Z',pi+(R(60.2) if n=='手背对照' else 0))
 for i,(xyz,power,size) in enumerate([((-2,-2,2),125,2),((2,-2,-1),62,2),((1,2,2),142,2.2),((-1,2,-1),42,1)]):
  a=list(o for o in S.objects if o.type=='LIGHT')[i];a.hide_render=False;a.data.energy=power;a.data.size=size;a.data.size_y=size;a.data.color=(1,.96,.935)
  a.location=M@V(xyz);a.rotation_euler=(M@t-a.location).to_track_quat('-Z','Y').to_euler()
 if n=='手背对照':
  cam.data.type='ORTHO';cam.data.ortho_scale=1.888
  cam.location+=M.to_quaternion()@V((-.032,0,-.103))+cam.rotation_euler.to_quaternion()@V((.13,-.022,0))
  for ob in h.children_recursive:
   if '腕球' in ob.name:ob.hide_render=True
  shot(n,1120,956)
  clay=mat('对照 · 素模','e0d8d4',.02,.46)
  under=mat('对照 · 内节','a39c9a',.06,.52)
  orig=[]
  for ob in h.children_recursive:
   if ob.type=='MESH':
    orig.append((ob,ob.data.materials[0]))
    ob.data.materials[0]=under if ob.data.materials[0]==steel and '腕' not in ob.name else clay
  table=box('素模台面',h,(0,-.285,-.56),(8,.093,8),mat('暖灰','bebab8',0,.54),.012)
  for i,power in enumerate((6,5,39,46)):
   a=list(o for o in S.objects if o.type=='LIGHT')[i];a.data.energy=power
  shot('素模对照',1120,956)
  for ob,material in orig:ob.data.materials[0]=material
  table.hide_render=True
  cam.data.type='PERSP'
  for ob in h.children_recursive:
   if '腕球' in ob.name:ob.hide_render=False
 else:shot(n)
