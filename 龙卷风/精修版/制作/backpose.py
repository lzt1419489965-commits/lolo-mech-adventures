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
