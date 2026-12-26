import numpy as np
from scipy.spatial.transform import Rotation
from scipy.optimize import least_squares
from math import *
def rt(x=0,y=0,z=0):
 return Rotation.from_euler('xyz',(x,y,z)).as_matrix()
def down(x,y):
 v=np.array((x,y,-1));v=v/np.linalg.norm(v)
 cross=np.cross((0,0,-1),v)
 return Rotation.from_rotvec(cross*acos(-v[2])/np.linalg.norm(cross)).as_matrix()
x0=np.array([18,48,.17,4.52,.15,.028,1.0, 1.08,.119,1.79,-.078,  -.72,-.04, -.046,-.073, .15,.02,.82,-.02,  -.18,-.53,-.052,-.59,-.531,-.65, .47,-1.83,.133,-4.4,-2.96,.082, -.076,.07,-.605,.17, .019])
reg=np.array([6,15,.135,.23,.06,.045,.031, .06,.12,.067,.073,  .31,.048,.187,.03,.27,.06,.35,.09,  .26,.39,.21,.36,.23,.3,.36,.95,.13,1.48,.127,.228,.23,.19,.213,.124,.024])
x0[26]=-3.1;x0[28]=-5.9;x0[6]=.929;x0[9]=1.71;x0[23]=-.94;reg[28]=4.;reg[26]=2.65;x0[18]=-.05;x0[4]=.195;reg[7]=.064;x0[7]=1.115;reg[4]=.08
x0=np.r_[x0,.935,1.06,1.04,.122,-.69, -.09,.94]
reg=np.r_[reg,.035,.074,.06,.163,.242,.092,.038]
def cost(a,debug=False):
 D,lens,x0c,tc,e,az,bs,ls,raisePod,px,pxang,tx,ty,kx,ky,rti,rty,rki,rky,ax,ay,fx,fy,dby,dbz,lax,lay,lfx,lfy,lby,lbz,rwy,rwz,lwy,lwz,roll,xs,blen,alen,arise,omega,fyangle,cs=a
 m=rt(-e,0,az).T
 def proj(p):
  x,y,z=m@(np.array(p)-[x0c,0,tc])
  scale=667*lens/36/(D+y)
  return np.array([333.5+x*scale,283.5-z*scale])
 res=[]
 def check(lab,pt,ref,sd):
  xy=proj(pt);res.extend((xy-ref)/sd)
  if debug:print(lab, np.round(xy,2),ref)
 body=lambda p:np.array([0.,0.,4.85])+rt(0,roll,0)@(np.array(p)*[xs,1.,bs])
 check('top',body([0,-.372,3.368])+[0,0,1.159],[328,46],3.5)
 check('chin',body([0,-.852,3.37]),[326,106],3.5)
 check('badge',body([0,-1.53,2.55]),[317,145],2.7)
 check('glass',body([0,-1.41,.92]),[318,217],2.7)
 check('waist',[0,-1.089,3.91],[318,300],2.6)
 for s in (-1,1):
  l=s>0
  pod=lambda p:np.array([px*s,0,4.85+3.375*bs+raisePod])+rt(pxang,s*.017,0)@p
  check('crown',pod([0,-1.9,1.258]),[416,6] if l else [233,11],3.6)
  check('podbase',pod([0,-1.9,-.504]),[416,105] if l else [233,105],4.1)
  check('upperwindow',body([.944*s,-1.53,3.12]),[365,115] if l else [270,114],3.1)
  check('side',body([1.43*s,-.73,1.994]),[389,163] if l else [253,164],4.4)
  check('pelvis',[s*1.156,-.63,5.058],[377,233] if l else [261,235],4.5)
  thigh=rt(tx,ty) if l else rt(rti,rty)
  shin=rt(kx,ky) if l else rt(rki,rky)
  hip=np.array([s*.693,0,4.239])
  knee=hip+thigh@[0,0,-1.326*ls]
  calf=lambda p:knee+shin@(np.array(p)*[1.,1.,ls])
  check('thigh',hip+thigh@[0,-.487,-1.114*ls],[366,358] if l else [283,351],3.2)
  check('ridge',calf([0,-.946,-1.027]),[372,429] if l else [293,404],5)
  check('bottom',calf([s*.141,-1.104,-2.537]),[384,524] if l else [299,434],3.6)
  check('skid',calf([-s*.083,-1.754,-2.892]),[377,555] if l else [311,464],4.3)
  check('outer knee',calf([s*.952,-.8,-2.55]),[432,522] if l else [266,432],6)
  arm=down(lax,lay) if l else down(ax,ay)
  fore=down(lfx,lfy) if l else down(fx,fy)
  hand=rt(-.168,.086,.067) if l else rt(-.33,.337,-.25)
  blade=rt(1.46,lby,lbz) if l else rt(-.434,dby,dbz)
  start=body([s*2.291,.026,3.226])+[0,0,arise if l else 0]
  elbow=start+arm@[0,0,-1.342*alen]
  wrist=elbow+fore@[0,0,-1.984*alen]
  mid=wrist+hand@[0,-.185,-.4]
  check('elbow',elbow,[458,97] if l else [230,159],8.7)
  if not l:check('wrist',wrist,[217,246],6)
  check('hand',mid,[514,143] if l else [212,274],3.7)
  check('tip',mid+blade@[5.41*s*blen,0,0],[115,92] if l else [24,382],3.7)
  wing=rt(.40,lwy,lwz) if l else rt(.07,rwy,rwz)
  pivot=start+arm@rt(0,0,omega if l else fyangle)@[s*.403,.01,-.056]
  check('hinge',pivot+wing@[s*.105,-.25,.014],[475,73] if l else [185,115],5)
  check('wing',pivot+wing@[2.47*s,0,-.216],[593,43] if l else [94,151],4)
  check('wing insignia',pivot+wing@[s*1.087,-.155,-.4],[531,67] if l else [149,151],5)
 return np.r_[res,(a-x0)/reg]
fit=least_squares(cost,x0,max_nfev=38)
np.set_printoptions(suppress=True,precision=4)
print(fit.cost,fit.x)
cost(fit.x,True)
