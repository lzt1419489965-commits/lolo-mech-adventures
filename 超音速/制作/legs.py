"""超音速的两侧腿甲。以视频中的站姿为基准，独立的髋、膝、踝物体轴。"""
import math, bpy, bmesh
from math import sin,cos,pi,sqrt
from mathutils import Vector

def sp(x,p):
    return math.copysign(abs(x)**p,x)
def rbox(a,b,k=0.36,n=48):
    return [(a*sp(cos(2*pi*i/n),k), b*sp(sin(2*pi*i/n),k)) for i in range(n)]
def interp(table,z):
    if z<=table[0][0]: return table[0][1:]
    for a,b in zip(table,table[1:]):
        if z<=b[0]:
            t=(z-a[0])/(b[0]-a[0])
            return [i+t*(j-i) for i,j in zip(a[1:],b[1:])]
    return table[-1][1:]

def build(root,M):
    col=bpy.data.collections.new('下肢 · 髋膝与足甲')
    bpy.context.scene.collection.children.link(col)
    for side in (-1,1):
        tag='左' if side==1 else '右'
        def pivot(name,parent,pos,base):
            ob=bpy.data.objects.new(tag+name,None)
            col.objects.link(ob)
            ob.parent=parent
            ob.empty_display_size=.12
            ob['pivot']=list(pos)
            ob.empty_display_type='PLAIN_AXES'
            ob.location=Vector(pos)-Vector(base)
            return ob
        hip=(side*1.05,0,4.72)
        knee=(side*1.24,0,3.39)
        ankle=(side*1.56,0,.96)
        thigh=pivot('髋 · 大腿总成',root,hip,(0,0,0))
        shin=pivot('膝 · 胫甲总成',thigh,knee,hip)
        shoe=pivot('踝 · 足部总成',shin,ankle,knee)
        base=hip
        group=thigh
        def loc(x,y,z):
            if group==thigh: cx=1.05+.13*(4.72-z)
            elif group==shin: cx=1.24+.1317*(3.39-z)
            else: cx=1.56-.084*y
            return Vector((side*(cx+x),y,z))-Vector(base)
        def mesh(name,mat,vs,fs,smooth=True,bevel=0):
            me=bpy.data.meshes.new(tag+name)
            pts=[loc(*v) for v in vs]
            c=sum(pts,Vector())/len(pts)
            me.from_pydata([p-c for p in pts],[],fs)
            me.materials.append(M[mat])
            bm=bmesh.new()
            bm.from_mesh(me)
            bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
            for f in bm.faces: f.smooth=smooth and len(f.verts)<6
            bm.to_mesh(me)
            bm.free()
            me.update()
            ob=bpy.data.objects.new(tag+name,me)
            col.objects.link(ob)
            ob.parent=group
            ob.location=c
            if bevel:
                mod=ob.modifiers.new('装甲倒圆','BEVEL')
                mod.width=bevel
                mod.segments=3
                mod.harden_normals=True
                mod.limit_method='ANGLE'
                mod.angle_limit=.45
            return ob
        def loft(name,mat,rings,smooth=True,bevel=0):
            n=len(rings[0])
            vs=[v for ring in rings for v in ring]
            fs=[(j+i,j+(i+1)%n,j+(i+1)%n+n,j+i+n)
                for j in range(0,len(vs)-n,n) for i in range(n)]
            fs+=[tuple(reversed(range(n))),tuple(range(len(vs)-n,len(vs)))]
            return mesh(name,mat,vs,fs,smooth,bevel)
        def ball(name,mat,c,r,k=1):
            x,y,z=c
            a,b,h=r
            rings=[]
            for i in range(-12,13):
                t=i/12*1.545
                rings.append([(x+u,y+v,z+h*sp(sin(t),k)) for u,v in rbox(a*cos(t)**k,b*cos(t)**k,k)])
            return loft(name,mat,rings)
        def plate(name,mat,contour,bot,top,mapfn,bevel=.012):
            return loft(name,mat,[[mapfn(u,v,d) for u,v in contour] for d in (bot,top)],False,bevel)
        # 大腿的前后甲壳弯折处留出膝盖的球面。
        ball('股骨轴套','dark',(-.474,0,4.72),(.303,.352,.352))
        plate('髋部衬环','steel',rbox(.344,.344,1,40),-.568,-.506,lambda u,v,d:(d,u,v+4.72),.016)
        sections=[(3.395,.444,.416,.213),(3.4,.483,.471,.209),
          (3.425,.512,.510,.195),(3.493,.538,.543,.168),(3.744,.55,.56,.045),
          (4.05,.556,.565,0),(4.55,.56,.566,0),(4.952,.556,.564,0),
          (5.081,.543,.549,0),(5.185,.515,.512,0),(5.235,.477,.465,0),
          (5.255,.417,.401,0),(5.26,.33,.332,0)]
        rings=[]
        for z,a,b,d in sections:
            rings.append([(x,y,z+d*(max(0,1-(x/.50)**2)**1.48)) for x,y in rbox(a,b,.43,64)])
        loft('大腿 · 白瓷护甲','white',rings)
        def face(u,z,d):
            a,b=interp(sections,z)[:2]
            return (u,-b*(1-(abs(u)/a)**(2/.43))**(.43/2)-d,z)
        def inset(name,cont,mapping,mat='gray',bd=.90):
            u0=sum(p[0] for p in cont)/len(cont)
            z0=sum(p[1] for p in cont)/len(cont)
            # 薄型曲面镶嵌，沿本体截面法线方向包覆；疏采样的长边需加点。
            pts=[]
            for i,a in enumerate(cont):
                b=cont[(i+1)%len(cont)]
                n=max(1,math.ceil(math.dist(a,b)/.078))
                pts.extend([(a[0]+j*(b[0]-a[0])/n,a[1]+j*(b[1]-a[1])/n) for j in range(n)])
            def layer(label,color,radii):
                loft(label,color,[
                  [mapping(u0+(x-u0)*k,z0+(z-z0)*k,d) for x,z in pts] for k,d in radii])
            layer(name+' · 缝','black',[(1,-.058),(1,.002),(.986,.008),(.92,.008),(.72,.008),(.45,.008),(.25,.008),(.05,.008)])
            layer(name,mat,[(bd,-.021),(bd,.011),(bd*.976,.016),(bd*.93,.017),(bd*.83,.017),(bd*.71,.017),(bd*.54,.017),(bd*.33,.017),(bd*.14,.017),(bd*.028,.017)])
        cont=[(-.152,5.118),(.152,5.118),(.115,4.594),(-.115,4.594)]
        inset('大腿 · 上嵌条',cont,face,'gray',.934)
        inset('大腿 · 下嵌条',[(-.154,3.631),(.154,3.631),(.152,3.77),(.119,3.878),(-.119,3.878),(-.152,3.77)],face,'steel')
        def outer(u,z,d):
            a,b=interp(sections,z)[:2]
            return (a*(1-(abs(u)/b)**(2/.43))**(.43/2)+d,u,z)
        inset('大腿 · 外侧长板',[(u,v+4.32) for u,v in rbox(.371,.781,.135,32)],outer,'gray',.972)
        def back(u,z,d):
            x,y,z=face(u,z,d)
            return (x,-y,z)
        for sg in [-1,1]:
            for z0 in [3.962,4.401]:
                inset('后甲 · 方窗',[(sg*.289+u,z0+v) for u,v in rbox(.148,.091,.14,16)],back,'gray',.91)
        plate('后甲 · 定位孔', 'steel', [(u,v+4.998) for u,v in rbox(.111,.111,1,32)],-.055,.008,back,.008)
        plate('后甲 · 孔芯', 'dark', [(u,v+4.998) for u,v in rbox(.080,.080,1,32)],-.005,.014,back,.003)
        def vent(x,y,d): return x,y,d+.119*y+.067*x
        plate('髋顶 · 风口垫片','steel',rbox(.395,.488,.34),5.12,5.28,vent,.02)
        plate('髋顶 · 橙色风口','orange',rbox(.383,.513,.34),5.154,5.329,vent,.024)
        for dx in [-.205,0,.205]:
            plate('髋顶 · 风槽','groove',[(x+dx,y) for x,y in rbox(.025,.426,.36,20)],5.31,5.334,vent,.005)
        ball('膝关节 · 球芯','dark',(.0,0,3.391),(.468,.467,.458))
        group=shin
        base=knee
        # 白色胫甲，以角度和高度为参数，便于让弧形分件严密贴合。
        shell=[(.909,.426,.438),(.929,.489,.501),(.978,.557,.566),(1.066,.631,.642),
          (1.186,.701,.72),(1.339,.761,.803),(1.562,.808,.885),(1.84,.838,.935),
          (2.13,.844,.951),(2.4,.836,.946),(2.64,.805,.905),(2.883,.757,.83),
          (3.075,.692,.739),(3.216,.612,.635),(3.325,.527,.53),(3.36,.475,.461),(3.37,.427,.427)]
        def polar(t,z,d=0):
            a,b=interp(shell,z)
            return ((a+d)*sin(t),-(b+d)*cos(t),z)
        def endline(t):
            t=abs((t+pi)%(pi*2)-pi)
            if t<.345: return 1.579
            if t<.807: return 1.257+.322*sqrt(max(0,1-((t-.345)/.462)**2))
            if t<2.31:return 1.257
            if t<2.78:return 1.257+.318*sqrt(max(0,1-((t-2.78)/.47)**2))
            return 1.575
        n=96
        angles=[i*2*pi/n for i in range(n)]
        def ring(fn):return [polar(t,*fn(t)) for t in angles]
        low=[ring(lambda t:(z,0)) for z in [.909,.929,.978,1.066,1.186]]
        for p in [.38,.68,.91]:
            low.append(ring(lambda t:(1.186+p*(endline(t)-.029-1.186),0)))
        for dz,dr in [(-.029,0),(-.023,-.002),(-.019,-.009),(-.018,-.022)]:
            low.append(ring(lambda t:(endline(t)+dz,dr)))
        loft('胫甲 · 下盖','white', low)
        seam=[ring(lambda t:(endline(t)+dz,dr)) for dz,dr in [(-.028,-.02),(-.023,-.007),(.023,-.007),(.028,-.02)]]
        seam.extend(ring(lambda t:(endline(t)+dz,-.048)) for dz in (.028,-.028))
        mesh('胫甲 · 环形蓝饰线','cyan',[v for r in seam for v in r],
            [(i+j*n,(i+1)%n+j*n,(i+1)%n+((j+1)%len(seam))*n,i+((j+1)%len(seam))*n)
            for j in range(len(seam)) for i in range(n)])
        upper=[ring(lambda t:(endline(t)+dz,dr)) for dz,dr in [(.018,-.021),(.019,-.009),(.023,-.002),(.029,0)]]
        for p in [.20,.43,.69,.87,1]:
            upper.append(ring(lambda t:((endline(t)+.029)*(1-p)+1.84*p,0)))
        # 后膝避让槽。两侧白色护耳向上包裹球轴，中央让位给黑色转轴。
        for z,a,b in shell[8:]:
            def top_profile(t):
                u=abs(t-pi)
                gap=max(0,min(1,(.603-u)/.128))
                d=max(0,z-3.06)*(.75*abs(cos(t))**4 if cos(t)>0 else .24*abs(cos(t))**3+.73*gap)
                return (a*sin(t),-b*cos(t),z-d)
            upper.append([top_profile(t) for t in angles])
        loft('胫甲 · 白色主壳','white',upper)
        def socket(x,y,z):
            return x,y,z-.242*(y-.452)
        plate('膝后 · 银灰凹座','steel',[(u,.488+v) for u,v in rbox(.231,.131,.17,24)],3.034,3.128,socket,.01)
        plate('膝后 · 轴承环','silver',[(u,.402+v) for u,v in rbox(.143,.143,1,32)],3.082,3.156,socket,.015)
        plate('膝后 · 轴芯','dark',[(u,.401+v) for u,v in rbox(.086,.086,1,28)],3.134,3.363,socket,.01)
        for sg in [-1,1]:
            plate('膝后 · 转轴支架','black',[(u+.081*sg,.433+v) for u,v in rbox(.021,.068,.18,16)],3.139,3.457,socket,.009)
        ball('膝后 · 铰链','dark',(0,.472,3.268),(.082,.055,.067))
        for shift in [0,pi]:
            loft('胫甲 · 中缝','gray',[[polar(t+shift,z,d) for t,d in [(-.010,-.009),(-.009,.004),(.009,.004),(.01,-.009)]] for z in [.922,.978,1.066,1.186,1.339,1.562,1.62]])
        # 胫甲正面水滴形罩，截面逐渐收窄，中央窗口嵌银色弧形件。
        tip=[(1.273,.105,.786,.04),(1.291,.172,.811,.067),(1.335,.244,.855,.106),
          (1.431,.312,.922,.153),(1.572,.369,.986,.195),(1.774,.434,1.042,.243),
          (1.996,.488,1.085,.29),(2.243,.531,1.10,.323),(2.487,.553,1.097,.348),
          (2.715,.551,1.077,.363),(2.914,.536,1.036,.371),(3.036,.498,.978,.374),
          (3.139,.427,.895,.353),(3.199,.344,.812,.313),(3.238,.232,.72,.244),
          (3.25,.119,.622,.176),(3.253,.047,.565,.115)]
        tip=[(z+.036*(z-1.273),a,b,r) for z,a,b,r in tip]
        rings=[]
        for z,a,b,r in tip:
            rings.append([(x,y-b+r,z) for x,y in rbox(a,r,.839,56)])
        loft('胫甲 · 钴蓝护罩','blue',rings)
        def tipsurf(u,z,d):
            a,b,r=interp(tip,z)
            return (u,-b+r-r*(1-min(.999,abs(u/a))**(2/.839))**(.839/2)-d,z)
        def overlay(name,mat,contour,profile,fn):
            rings=[]
            for mult,d in profile:
                rings.append([fn(u*mult,v*mult,d) for u,v in contour])
            return loft(name,mat,rings)
        overlay('胫甲 · 深色内圈','dark',rbox(.267,.48,.533),
             [(1,-.09),(1,.001),(.986,.015),(.936,.022),(.88,.023),(.73,.025),(.45,.026),(.18,.027),(.025,.027)],
             lambda u,v,d:tipsurf(u,2.49+v,d))
        overlay('胫甲 · 银色舱盖','gray',rbox(.223,.411,.58),
             [(1,-.035),(1,.029),(.984,.041),(.934,.059),(.825,.079),(.67,.097),(.48,.113),(.26,.123),(.05,.127)],
             lambda u,v,d:tipsurf(u,2.49+v,d))
        badge=[(-.168,1.746),(-.081,1.723),(0,1.716),(.081,1.723),(.168,1.746),(.203,1.571),(.181,1.519),(.06,1.429),(0,1.409),(-.06,1.429),(-.181,1.519),(-.203,1.571)]
        plate('胫甲 · 冰蓝小盾','cyan',badge,-.11,.065,tipsurf,.018)
        # 两侧的圆弧散热盖
        for sg in [-1,1]:
            def sidecap(t,z,d):
                return polar(sg*pi/2+t,z+2.137,d)
            overlay('胫甲 · 侧盖底缝','dark',rbox(.72,.745,.75,64),
                    [(1,-.064),(1,.004),(.93,.007),(.67,.007),(.35,.007),(.01,.007)],sidecap)
            overlay('胫甲 · 蓝色侧盖','blue',rbox(.71,.734,.75,64),
                    [(1,-.064),(1,.009),(.978,.025),(.938,.04),(.81,.056),(.655,.063),(.43,.072),(.22,.078),(.018,.081)],sidecap)
            for k in [-2,-1,0,1,2]:
                a=.151*k
                rings=[]
                for q in [1,.976,.938,.81,.72,.697]:
                    b=-.734*q*max(.001,1-(abs(a)/(.71*q))**(2/.75))**(.75/2)
                    d=interp([(.65,.064),(.81,.056),(.938,.04),(.978,.025),(1,.009)],q)[0]+.0027
                    w=.008
                    rings.append([sidecap(a+t,b,dr) for t,dr in [(-w,d-.013),(-w,d),(w,d),(w,d-.013)]])
                loft('侧盖 · 散热缝','dark',rings)
        # 后垂尾
        def yz(y,z,x): return x,y,z
        fin=[(.805,2.497),(1.90,1.843),(1.961,1.422),(1.796,1.374),(1.52,1.313),(1.192,1.282),(.748,1.247),(.653,1.285)]
        plate('小腿 · 垂直尾翼','blue',fin,-.086,.086,yz,.033)
        for t0,t1 in [(0,.28),(.289,.433),(.442,1)]:
            def fp(t,u):return (.805+1.095*t-.14*u,2.497-.654*t+u)
            p=[fp(t0,-.006),fp(t1,-.006),fp(t1,.26),fp(t0,.26)]
            plate('小腿 · 橙色翼缘','orange',p,-.086,.086,yz,.012)
        ball('踝关节 · 轴承','dark',(0,0,.95),(.467,.481,.394))
        group=shoe
        base=ankle
        # 鞋壳沿前后方向放样，白色条带顺应趾尖曲面。
        # 纵剖面从趾尖绕经脚背、后跟和鞋底。第三列是白带的半宽。
        shoe_curve=[
            (-1.235,.296,.231),(-1.219,.401,.234),(-1.181,.48,.239),
            (-1.117,.552,.249),(-1.033,.613,.260),(-.905,.684,.274),
            (-.743,.745,.293),(-.516,.814,.315),(-.282,.86,.325),
            (-.08,.887,.325),(.148,.904,.31),(.317,.894,.282),
            (.437,.852,.256),(.528,.780,.234),(.594,.688,.224),
            (.637,.569,.221),(.651,.42,.22),(.649,.234,.22),
            (.635,.115,.22),(.604,.056,.22),(.555,.022,.221),(.469,.006,.221),
            (.268,0,.22),(-.433,0,.228),(-.765,.003,.23),(-.933,.012,.23),
            (-1.058,.042,.23),(-1.133,.081,.23),(-1.185,.136,.23),
            (-1.223,.219,.23)]
        def boot_ring(k,shrink):
            return [(k*w,-.226+(y+.226)*shrink,.412+(z-.412)*shrink)
                   for y,z,w in shoe_curve]
        rings=[boot_ring(k,t) for k,t in ((-1,.980),(-1,.995),(-.983,.999),(-.93,1),(.93,1),(.983,.999),(1,.995),(1,.980))]
        loft('足部 · 白色覆带','white',rings)
        for sg in [-1,1]:
            rings=[boot_ring(sg*k,q) for k,q in [(.938,.940),(.993,.972),(1,.982),(1.012,.988)]]
            # 分段收束，脚背稍高于白带。外侧为掌宽，鞋尖圆弧收窄。
            for a,q in [(.034,.988),(.092,.987),(.187,.977),(.296,.955),(.421,.914),(.527,.842),(.623,.73),(.71,.596),(.765,.445),(.797,.301),(.813,.162),(.815,.035)]:
                ring=[]
                for y,z,w in shoe_curve:
                    midy=-.20
                    h=(z-.404)*q
                    dy=(y-midy)*q
                    x=w+( .712-w)*a/.815
                    toe=max(0,-y-.37)
                    z2=.405+h-.058*a*a+.109*a*q*max(0,z-.5)
                    z2=max(.002,z2)
                    ring.append((sg*x,midy+dy-.019*toe*a*q,z2))
                rings.append(ring)
            loft('足部 · 蓝色侧壳', 'blue',rings)
