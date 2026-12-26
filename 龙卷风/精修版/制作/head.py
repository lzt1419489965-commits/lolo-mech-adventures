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

