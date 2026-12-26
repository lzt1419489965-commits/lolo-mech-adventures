import bmesh,os
from math import sin,cos,pi
src=(D.parent/'制作/assemble.py').read_text(encoding='utf8')
exec(src[src.index('def node'):src.index('from mathutils import Euler')])
O,W,K,B,E,L,T=[b.data.materials[n] for n in ('救援橙','珍珠白','石墨','深橙','琥珀','头盔 · 铝银耳罩','头部 · 银灰嵌边')]
E=E.copy();E.name='眼灯 · 金黄'
bs=E.node_tree.nodes.get('Principled BSDF').inputs
bs['Emission Strength'].default_value=.38
bs['Base Color'].default_value=(1,.61,.005,1)
b.context.preferences.filepaths.save_version=0
def finish(o,d):
 m=o.modifiers.new('精修倒角','BEVEL');m.width=d;m.segments=4;m.harden_normals=True
 o.modifiers.new('法线','WEIGHTED_NORMAL')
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
for o in list(h.children):
 n=o.name
 if any(t in n for t in ('消防盔','盔檐','头盔导棱','面甲','颊罩','下颌','面罩','眼灯座','琥珀镜片','听筒','颧骨','后脑')):
  b.data.objects.remove(o,do_unlink=True)
 elif '高脊' in n:
  for v in o.data.vertices:
   v.co.x*=1.13
   if v.co.y<0:v.co.y*=1.034
def arc(t,p):return math.copysign(abs(t)**p,t)
def dome(n,prof,m,p=.7):
 return loft(n,h,[[(w*arc(cos(i*pi/64),p),y+r*arc(sin(i*pi/64),p),z) for i in range(128)] for z,w,r,y in prof],m,0,smooth=True)
dome('后脑 · 石墨保护圈',[(.013,.22,.26,.041),(.027,.297,.337,.04),(.055,.363,.395,.039),(.13,.407,.436,.033),(.18,.412,.435,.033),(.25,.38,.402,.022)],K)
dome('头部 · 内衬',[(.033,.258,.37,-.056),(.128,.337,.392,-.05),(.256,.388,.43,-.043),(.48,.405,.435,-.04),(.61,.388,.41,-.05)],b.data.materials["面部 · 铜红包边"])
# Continuous rear skirt and front peak
rows=[]
for z,w,back,front,down in [(.544,.43,.487,.566,.401),(.553,.45,.499,.601,.397),(.58,.456,.5,.605,.34),(.651,.45,.497,.584,.21),(.735,.435,.485,.553,.088),(.84,.412,.462,.512,0),(.924,.381,.439,.459,0),(.976,.343,.41,.41,0),(1.018,.279,.357,.362,0),(1.048,.21,.297,.294,0),(1.064,.135,.212,.208,0),(1.068,.072,.135,.138,0)]:
 row=[]
 for i in range(128):
  t=i*pi/64;u=arc(sin(t),.69);k=max(0,min(1,(u+.10)/.43));k=k*k*(3-2*k)
  row.append(((w-.021*k*down/.401)*arc(cos(t),.69),u*(back if u>0 else front),z-down*k))
 rows.append(row)
helmet=loft('消防盔 · 一体后护甲',h,rows,O,0,smooth=True)
for s in [-1,1]:
 name='左' if s>0 else '右'
 for i,(x,z,y) in enumerate([(.156,.808,.428),(.127,.249,.453),(.127,.191,.453)]):
  cut(helmet,(s*x,y+.063,z),(.162,.126,.035),.009)
  box(name+'散热孔内衬'+str(i),h,(s*x,y+.004,z),(.16,.013,.033),K,.004)
 for n,x,r,w,m,d in [('耳垫',.421,.19,.061,K,.009),('银色耳罩',.458,.177,.085,L,.019),('耳罩凹圈',.5,.144,.012,T,.004),('耳罩端盖',.51,.123,.027,L,.011)]:
  cyl(name+n,h,(s*x,.005,.439),r,w,m,0,d)
 for n,m,pad,dy in [('眼灯座',K,.013,.021),('琥珀镜片',E,0,.031)]:
  pts=[(.055-pad,.473),(.135,.501+pad),(.242+pad,.51+pad),(.216+pad,.476),(.171,.454-pad),(.106,.455-pad)]
  panel(name+n,h,[(s*x,-.566+(x-.06)*.369-dy,z) for x,z in pts],m,.04,1,.005)
finish(helmet,.003)
# Mask with a recessed diagonal step from the chin to the ears
def mirror(cols):return [[(-x,y,z) for x,y,z in col] for col in cols[:0:-1]]+cols
def mask(n,cols,m,d):
 rows=[]
 for col in cols:
  rows.append(col+[(x,y+.115,z) for x,y,z in reversed(col)])
 a=loft(n,h,rows,m,0)
 if d:finish(a,d)
 return a
cols=[]
for x,y,low,step,high in [(0,-.596,.013,.158,.409),(.118,-.566,.039,.17,.366),(.154,-.551,.064,.18,.364),(.29,-.467,.171,.283,.466),(.332,-.421,.19,.30,.497),(.38,-.344,.192,.303,.501),(.406,-.235,.197,.305,.506),(.414,-.133,.215,.311,.511)]:
 cols.append([(x,y,low),(x,y-.004,step-.03),(x,y-.032,step),(x,y-.032,high)])
mask('面甲 · 折线颊甲',mirror(cols),W,.009)
cols=[]
for x,y,low,high in [(0,-.655,.005,.415),(.079,-.643,.018,.391),(.125,-.61,.039,.365),(.158,-.574,.069,.357)]:
 cols.append([(x,y+.009,low),(x,y,.193),(x,y+.008,.287),(x,y+.032,high)])
chin=mask('面甲 · 中央呼吸器',mirror(cols),W,0)
for i in range(-2,3):
 x=i*.028;z=.207
 cut(chin,(x,-.66+abs(x)*.15,z),(.011,.036,.066-.008*abs(i)),.003)
 box('呼吸器 · 槽底',h,(x,-.642+abs(x)*.15,z),(.01,.004,.064-.008*abs(i)),T,.001)
bm=bmesh.new();bm.from_mesh(chin.data)
bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.00006)
bm.to_mesh(chin.data);bm.free()
finish(chin,.005)
for s in [-1,1]:
 name='左' if s>0 else '右'
 mask(name+'面罩侧板',[[(s*x,y,lo),(s*x,y,hi)] for x,y,lo,hi in [(.295,-.502,.192,.467),(.344,-.449,.188,.509),(.39,-.366,.191,.514),(.423,-.254,.196,.512),(.429,-.158,.215,.504)]],W,.008)
 panel(name+'侧板压线',h,[(s*x,y,z) for x,y,z in [(.356,-.434,.223),(.366,-.416,.217),(.366,-.416,.397),(.356,-.434,.411)]],T,.015,1,.003)
b.context.view_layer.objects.active=h
b.ops.wm.save_as_mainfile(filepath=str(D/'龙卷风·精修版·头部修复.blend'),compress=True,copy=True)



