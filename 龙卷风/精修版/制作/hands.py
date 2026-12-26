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
