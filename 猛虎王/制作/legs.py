"""猛虎王·髋至脚掌的甲片和关节。角度坐标从正前依次向外侧、正后展开。"""
from shape import *
from math import exp, tanh

def marks(ob, name, surface, knots, density, depth=.008):
    # The two sides of the stripe use the same shell coordinates. Widths along
    # each spline are sampled separately so the tiger markings taper to a point.
    rows=[]
    for a,b in zip(knots,knots[1:]):
        d=max(2,math.ceil(math.hypot(b[0]-a[0],b[1]-a[1])*density))
        rows.extend(tuple(u+(v-u)*k/d for u,v in zip(a,b)) for k in range(d))
    rows.append(knots[-1])
    rings=[]
    for x,z,w in rows:
        rings.append([surface(x,z+w*f,depth) for f in [-1,-.5,0,.5,1]]+
                     [surface(x,z+w*f,-.008) for f in [1,.5,0,-.5,-1]])
    strips(ob,name,rings,'black')

def hip_thigh(hip,s):
    def at(x,y=0,z=3.87):return s*x,y,z
    cyl(hip,'胯侧 · 内轴',at(.53),at(1.19),.214,'joint',.026)
    orb(hip,'髋节 · 圆球',at(.93),(.363,.364,.364),'joint')
    lathe(hip,'髋节 · 防尘圈',at(.751),[(-.05,.26),(-.033,.327),(.002,.347),(.032,.34),(.04,.309)],'plum',.004,(s,0,0))
    for sign in S:
        def p(y):return at(.898,y*sign)
        cyl(hip,'髋销 · 垫圈',p(.327),p(.372),.113,'dark',.006)
        cyl(hip,'髋销 · 六角栓',p(.351),p(.386),.079,'silver',.008,6)
        cyl(hip,'髋销 · 内孔',p(.375),p(.387),.041,'steel',.002,6)

    # The shell is oval on its outer face and draws in at the rear of the knee.
    # u,v lie on a unit disc and warp towards the front at the lowest section.
    def surface(u,v,depth=0,side=1):
        r2=u*u+v*v
        w=.523*max(0,1-r2)**.444
        if side>0:
            rad=sqrt(((u+.12)/.551)**2+((v-.046)/.598)**2)
            w+=.019*(1-tanh((rad-.929)*22))-.009*exp(-((rad-.995)/.044)**2)
        x=1.426-.154*v+side*(w+depth)
        y=.756*u-.022+.081*v-.282*min(0,v)**2
        z=3.476+1.087*v+.13*u*max(-v,0)+.039*u
        return at(x,y,z)
    n=84
    def ring(a,side):
        return [surface(a*cos(t),a*sin(t),0,side) for t in (2*pi*k/n for k in range(n))]
    shells=[ring(sin(j*pi/40),-1) for j in range(1,21)]
    shells.extend(ring(a,1) for a in [.999,.996,.989,.98,.968,.95,.928,.90,.866,.83,.79,.75])
    shells.extend(ring(j*.012,1) for j in range(60,29,-1))
    shells.extend(ring(a,1) for a in [.327,.295,.251,.201,.142,.08,.025])
    strips(hip,'股甲 · 橙漆卵形罩',shells,'orange')
    for knots in [
        [(.045,.918,.003),(.172,.888,.021),(.295,.828,.037),(.455,.72,.039),(.575,.595,.023),(.64,.474,.003)],
        [(-.256,.734,.003),(-.144,.764,.022),(.002,.755,.041),(.145,.713,.046),(.261,.624,.053),(.4,.566,.061),(.49,.49,.05),(.55,.37,.037),(.625,.262,.003)],
        [(-.623,.266,.004),(-.51,.305,.033),(-.35,.384,.045),(-.222,.404,.06),(-.06,.361,.066),(.081,.305,.092),(.28,.246,.084),(.401,.152,.045),(.55,.081,.039),(.673,.075,.034),(.782,.001,.013),(.838,-.043,.002)],
        [(-.16,-.202,.003),(.035,-.221,.025),(.205,-.267,.041),(.393,-.369,.028),(.529,-.439,.003)],
        [(-.615,-.31,.003),(-.371,-.322,.033),(-.193,-.337,.047),(-.052,-.368,.066),(.161,-.463,.053),(.287,-.522,.042),(.412,-.59,.012),(.461,-.623,.003)]
    ]:
        marks(hip,'股甲 · 曲面虎纹',surface,knots,49,.007)

def knee_cap(knee,s):
    def p(x):return (s*(1.61+x),-.04,2.52)
    # Clocked pins on both sides of the spherical joint.
    orb(knee,'膝节 · 中心球',p(0),(.416,.418,.419),'joint')
    lathe(knee,'膝节 · 轴套',p(0),[(-.203,.347),(-.155,.394),(-.138,.414),(.138,.414),(.155,.394),(.203,.347)],'joint',.005,(s,0,0))
    for d in S:
        cyl(knee,'膝节 · 圆座',p(d*.338),p(d*.397),.149,'plum',.015)
        cyl(knee,'膝节 · 沉孔',p(d*.389),p(d*.414),.113,'black',.007)
        cyl(knee,'膝节 · 六角帽',p(d*.404),p(d*.43),.085,'silver',.007,6)
        cyl(knee,'膝节 · 机芯',p(d*.42),p(d*.431),.043,'steel',.001,6)
        cyl(knee,'膝节 · 轴心',p(d*.426),p(d*.435),.027,'silver',.002,24)

def shank(knee,s):
    # Bell-shaped hollow gaiter, longer towards the heel.
    def surf(a,h,off=0):
        u=sin(a);v=-cos(a)
        rx=.77-.234*h-.04*h**6+off
        ry=.848-.16*h-.098*h**7+off
        x=1.742-.126*h+rx*u
        y=.006-.059*h+ry*v
        bottom=1.041-.183*tanh(1.78*v)-.038*u
        top=2.401+.033*v-.049*u
        z=bottom*(1-h)+top*h
        return (s*x,y,z)
    def section(h,off=0):
        return [surf(i*2*pi/80,h,off) for i in range(80)]
    rings=[section(h,d) for h,d in [(.018,-.116),(.006,-.104),(.0,-.083),(.0,-.041),(.005,-.018),(.016,-.005),(.034,0)]]
    rings.extend(section(i/22) for i in range(1,22))
    rings.extend(section(h,d) for h,d in [(.975,0),(.991,-.009),(1,-.028),(1,-.071),(.99,-.105),(.972,-.12),(.87,-.12),(.70,-.12),(.48,-.12),(.23,-.12),(.05,-.12)])
    strips(knee,'胫甲 · 斜缘筒壳',rings,'orange',loop=True)
    for d in S:
        def stripe(a,h,z):return surf(d*a,h,z)
        for knots in [
            [(0,.419,.044),(.38,.42,.045),(.54,.417,.055),(.79,.392,.053),(.93,.363,.069),(1.07,.34,.068),(1.24,.295,.098),(1.45,.274,.095),(1.72,.228,.09),(1.85,.215,.08),(2.18,.099,.004)],
            [(.993,.562,.004),(1.22,.511,.047),(1.45,.451,.076),(1.56,.41,.082),(1.74,.273,.091),(1.84,.212,.046)],
            [(.082,.963,.002),(.296,.937,.028),(.503,.886,.046),(.694,.802,.065),(.827,.754,.071),(.934,.696,.071),(1.039,.642,.069),(1.208,.636,.069),(1.402,.584,.081),(1.61,.518,.082),(1.853,.486,.048),(2.147,.441,.018),(2.301,.432,.002)],
            [(1.023,.989,.006),(1.14,.901,.036),(1.327,.846,.055),(1.48,.772,.057),(1.727,.683,.062),(1.925,.613,.038),(2.234,.55,.003)],
            [(1.777,.974,.003),(1.977,.923,.032),(2.155,.843,.044),(2.32,.74,.044),(2.451,.639,.027),(2.555,.555,.002)]
        ]:
            marks(knee,'胫甲 · 锯齿虎纹',stripe,knots,22,.0075)
    # Convex front buckle and a V-shaped plate set below the rear calf.
    def gauge(back):
        def edge(u,v,raise_):
            if back:return surf(pi+.472*u,.218+v*.134-.041*(1-u*u),raise_)
            return surf(.487*u,.393+v*.184,raise_)
        contour=fillet([(-1,-1),(1,-1),(1,1),(-1,1)],.177,5)
        def hoop(k,dep):
            return [edge(x*k,z*k,dep) for x,z in contour]
        layers=[hoop(i/5,-.027) for i in [.1,1,2,3,4,5]]
        layers.extend(hoop(k,d) for k,d in [(1,.031),(.981,.049),(.945,.06),(.842,.072),(.743,.079),(.634,.082),(.486,.083),(.312,.084),(.163,.084),(.01,.084)])
        strips(knee,'胫甲 · 后扣' if back else '胫甲 · 翡翠方扣',layers,'jade')
    gauge(False);gauge(True)
    cyl(knee,'胫甲 · 内支柱',(s*1.618,-.04,2.4),(s*1.746,0,1.015),.265,'groove',.015)
    cyl(knee,'踝节 · 滑动轴',(s*1.73,0,1.34),(s*1.74,0,.892),.235,'gold',.009,12)
    orb(knee,'踝节 · 连接球',(s*1.74,0,1.042),(.378,.378,.346),'joint')

def paw(ankle,s):
    # Three connected ridges form the swept paw silhouette, each one rising to
    # a corresponding arch on the separate purple armour cuff.
    def loc(x,y,z):
        a=.118
        return s*(1.753+cos(a)*x-sin(a)*y),sin(a)*x+cos(a)*y,z
    def peaks(t,power=.74):
        a=abs(t)
        def tent(center,width):
            return max(0,1-abs(a-center)/width)**power
        return tent(0,.646),tent(1.147,.621)
    angles=[(i-60)*pi/60 for i in range(120)]
    def point(t,scale,flare,z):
        mid,outer=peaks(t)
        r=scale+flare*(.447*mid+.39*outer)
        x=r*sin(t);y=-.133-r*cos(t)*1.099
        return loc(x,y,z)
    rows=[[point(t,r,d,h) for t in angles] for h,r,d in [
        (0,.684,.302),(.008,.734,.85),(.036,.774,.955),(.071,.781,1),(.118,.783,.982),(.238,.786,.742),(.376,.777,.451),(.513,.756,.215),(.644,.715,.073),(.783,.659,.0),(.867,.53,0)]]
    strips(ankle,'足掌 · 三联趾爪',rows,'purple')
    def cuff(t,h,d):
        a=abs(t)
        mid,outer=peaks(t,1.57)
        scallop=.49+.19*cos(2*pi*a/1.206) if a<=1.19 else .675-.337*(.5-.5*cos(min((a-1.19)*2.62,pi))) 
        if a>1.19:scallop=.678-.421*(.5-.5*cos(min((a-1.19)*2.93,pi)))
        top=1.031-.12*tanh(-1.61*cos(t))-.025*sin(t)
        z=scallop*(1-h)+top*h
        rr=.827-.1*h+.023*sin(pi*h)+d
        return loc(rr*sin(t),-.109*(1-h)-rr*1.066*cos(t),z)
    rows=[[cuff(t,h,d) for t in angles] for h,d in [
        (.052,-.127),(.011,-.1),(0,-.065),(0,-.033),(.013,-.014),(.039,-.002),(.102,0),(.217,0),(.34,0),(.474,0),(.6,0),(.73,0),(.86,0),(.951,0),(.982,-.009),(.996,-.024),(1,-.05),(.999,-.123),(.996,-.226),(.956,-.271),(.856,-.28),(.48,-.205)]]
    strips(ankle,'足甲 · 拱形护趾',rows,'purple',loop=True)
    # Slightly recessed central sole grip.
    def pad(t,rad,z):return loc(rad*cos(t),-.105+rad*sin(t)*1.04,z)
    rows=[[pad(t,r,z) for t in angles] for z,r in [(.0,.41),(.004,.425),(.017,.438),(.04,.442)]]
    # Embed the lower face in the foot and leave the rim tangent to the floor.
    for row in rows[:1]:
        for i,(x,y,z) in enumerate(row):row[i]=(x,y,.0001)

def build(root):
    for s,tag,number in [(1,'左','06'),(-1,'右','07')]:
        co=collection(number+' ｜ '+tag+'腿')
        hip=group(tag+' · 髋轴',co,root,(s*.93,0,3.87))
        knee=group(tag+' · 膝轴',co,hip,(s*1.61,-.04,2.52))
        ankle=group(tag+' · 踝轴',co,knee,(s*1.74,0,1.13))
        hip_thigh(hip,s)
        knee_cap(knee,s)
        shank(knee,s)
        paw(ankle,s)
