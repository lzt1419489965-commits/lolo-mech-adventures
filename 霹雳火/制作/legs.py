"""Car quarters in standing orientation. Local (u,v,h) = out, back, up."""
from shape import *
from mathutils.geometry import delaunay_2d_cdt


def patch(g, name, poly, fn, mat, size, bevel=.0):
    """Tessellate both skins before bending. Keep the paint on the same surface as the fender."""
    corners=[Vector(p) for p in poly]
    points=[]
    for a,b in zip(corners,corners[1:]+corners[:1]):
        steps=max(1,math.ceil((b-a).length/size))
        points.extend(a.lerp(b,i/steps) for i in range(steps))
    n=len(points)
    low=[min(p[i] for p in poly) for i in (0,1)]
    high=[max(p[i] for p in poly) for i in (0,1)]
    r=0
    while low[1]+(r+.5)*size<high[1]:
        y=low[1]+(r+.5)*size
        x=low[0]+(.5+.5*(r%2))*size
        while x<high[0]:
            if min((x-p[0])**2+(y-p[1])**2 for p in points[:n])>(size*.57)**2:
                points.append(Vector((x,y)))
            x+=size
        r+=1
    pts,_,tris,*_=delaunay_2d_cdt(points,[],[list(range(n))],1,.00001)
    ids=sorted({i for f in tris for i in f})
    idx={k:i for i,k in enumerate(ids)}
    k=len(ids)
    vv=[fn(*pts[j],out) for out in (0,1) for j in ids]
    ff=[]
    open_edges=set()
    for tri in tris:
        a,b,c=[idx[i] for i in tri]
        ff.extend([(c,b,a),(a+k,b+k,c+k)])
        for x,y in ((a,b),(b,c),(c,a)):
            if (y,x) in open_edges:open_edges.remove((y,x))
            else:open_edges.add((x,y))
    ff.extend((a,b,b+k,a+k) for a,b in sorted(open_edges))
    return mesh(g,name,vv,ff,mat,bevel,True,2)


def leg(thigh,shin,s):
    # The seam down the front sits below both white flanges.
    def cx(z):return .805+.185*(3.98-z)/1.45
    def thigh_block(name,pts,z0,z1,color,b=.024):
        strips(thigh,name,[[(s*(cx(z)+x),y,z) for x,y in pts] for z in [z0,z1]],color,b,False)
    thigh_block('腿芯 · 凹槽',[(-.31,-.284),(.31,-.284),(.31,.28),(-.31,.28)],2.585,3.787,'gray')
    thigh_block('大腿 · 包边',[(-.35,-.37),(-.106,-.37),(-.106,-.257),(.106,-.257),(.106,-.37),(.35,-.37),(.35,.305),(.311,.355),(.192,.355),(.116,.268),(-.116,.268),(-.192,.355),(-.311,.355),(-.35,.305)],2.555,3.784,'white',.028)
    ext(thigh,'膝弯 · 后封板',[(s*(cx(z)+x),z) for x,z in [(-.293,2.57),(-.211,2.587),(-.13,2.769),(.13,2.769),(.211,2.587),(.293,2.57),(.293,3.76),(-.293,3.76)]],.259,.358,'white',.012)
    cyl(thigh,'大腿 · 上插销',(s*.815,0,3.726),(s*.8,0,3.967),.255,'black',.01,24)
    cyl(shin,'膝 · 纵轴',(s*.99,0,2.435),(s*.99,0,2.647),.204,'black',.012,20)
    cyl(shin,'膝 · 万向销',(s*.897,.154,2.553),(s*1.074,.154,2.553),.112,'dark',.014,20)
    cyl(shin,'膝 · 后滑扣',(s*.99,.267,2.549),(s*.99,.363,2.549),.096,'black',.008,20)


def boot(g,s,wheel):
    # A slight toe-out is baked into the points, keeping polar joint axes straight for posing.
    ang=.118
    def pos(x,y,z):
        return (s*(.99+cos(ang)*(x-.99)-sin(ang)*y),cos(ang)*y+sin(ang)*(x-.99),z)
    def stamp(name,pts,y0,y1,col,bevel=.024):
        return strips(g,name,[[pos(x,y,z) for x,z in pts] for y in (y0,y1)],col,bevel,False)
    def profile(name,pts,x0,x1,col,bevel=.024):
        return strips(g,name,[[pos(x,y,z) for y,z in pts] for x in (x0,x1)],col,bevel,False)
    # Upper yellow block has a hollow front on its inner end.
    cap=[(.467,2.083),(.50,2.449),(1.471,2.49),(1.52,2.131),(1.39,2.048),(.64,2.035)]
    stamp('膝甲 · 横梁',cap,-.352,.397,'gold',.04)
    hole=[(.471,2.082),(.467,2.448),(.897,2.503),(.90,2.047)]
    smaller=[(.539,2.148),(.536,2.394),(.830,2.431),(.831,2.119)]
    strips(g,'膝甲 · 前框',[[pos(x,y,z) for x,z in seq] for y,seq in [(-.315,hole),(-.546,hole),(-.546,smaller),(-.315,smaller)]],'gold',.014,False,True,2)
    stamp('膝甲 · 槽底',smaller,-.366,-.327,'gold',.008)
    stamp('膝甲 · 座舌',[(.713,1.23),(.713,2.235),(1.362,2.235),(1.362,1.23)],.075,.514,'gold',.026)
    stamp('膝甲 · 承力座',[(.783,1.785),(.783,2.132),(1.268,2.132),(1.268,1.785)],-.279,.279,'gold',.026)
    lug=[(1.055,1.907),(1.055,2.066)]+[(1.242-.187*cos(i*pi/14),2.066+.181*sin(i*pi/14)) for i in range(1,15)]+[(1.429,1.907)]
    stamp('膝甲 · 半圆销',lug,-.947,-.273,'gold',.023)

    # Rear valance and the swept rear window were measured in the side view at 3.5 s.
    # A shallow double curvature keeps the lower edge of the glass off the flared lip.
    def front(x,z):
        return -.41-.369*z-.132*(1-(z-1.22)**2)+.088*(x-.50)**2
    def h(x):return 1.913+.098*(x-.463)**1.65
    def core(x):
        f=lambda z:front(x,z)
        top=h(x)
        outline=[(-.768,.008),(-.795,.023),(-.796,.062),(-.753,.105),(-.658,.178),(-.617,.240),(-.596,.312),(-.596,.354),(-.616,.415)]
        outline+=[(f(z),z) for z in [.47+(top-.47)*i/15 for i in range(16)]]
        outline+=[(-.85,top),(-.61,top-.007),(-.34,top-.018),(-.032,1.884),(.233,1.77),(.233,1.48),(.484,1.48),(.484,1.163),(.937,1.163),(.937,.69),(1.229,.672),(1.255,.605),(1.187,.438),(1.077,.279),(.885,.142),(.557,.052),(.279,.015),(-.198,.004),(-.29,.0),(-.548,.0)]
        return [pos(x,y,z) for y,z in outline]
    strips(g,'后车体 · 一体尾翼踏板',[core(.463+1.10*i/10) for i in range(11)],'red',.029,True,False,3)
    # Use a recessed dark surround and a domed, separately selectable pane.
    win=[(.481,.794),(.481,1.834),(1.517,1.909),(1.556,.852)]
    def glass(name,edge,offset,mat):
        rim=fillet([(1.018+(x-1.018)*edge,1.344+(z-1.344)*edge) for x,z in win],.025,3)
        patch(g,name,rim,lambda x,z,o:pos(x,front(x,z)-offset+(1-o)*.035,z),mat,.117,.003)
    glass('后窗 · 深色胶圈',1,.013,'navy')
    glass('后窗 · 蓝玻璃',.965,.028,'blue')

    # Door-side contour. Its arch conforms to the moving wheel, with a separate inner bearing.
    cy,cz=1.113,1.199
    def surface(y,z):
        return 1.994-.099*(z-1.19)**2-.063*(y-.39)**2-.239*max(-y,0)**2
    def inner(y,z):
        return min(surface(y,z)-.084,1.301+.071*max(-y,0))
    arch=[(cy+.647*cos(t),cz+.647*sin(t)) for t in [2.446+(4.856-2.446)*i/31 for i in range(32)]]
    # Rounded side fins run higher than the deck at the ankle.
    sidepoly=[(-1.086,2.385),(-.907,2.375),(-.634,2.312),(-.308,2.21),(.06,2.075),(.392,1.924),(.544,1.814)]+arch
    sidepoly+=[(1.166,.403),(1.074,.267),(.922,.154),(.693,.077),(.377,.045),(.012,.044),(-.208,.076),(-.384,.10),(-.47,.086),(-.575,.048),(-.629,.024),(-.692,.07),(-.643,.144),(-.561,.217),(-.528,.301),(-.526,.352),(-.548,.419)]
    sidepoly +=[(front(1.55,z)+.011,z) for z in [.476+(2.144-.476)*i/17 for i in range(18)]]
    sidepoly+=[(-1.112,2.247),(-1.111,2.338)]
    patch(g,'叶子板 · 轮眉',sidepoly,lambda y,z,o:pos(surface(y,z) if o else inner(y,z),y,z),'red',.111,.022)
    axle=pos(1.672,cy,cz)
    unit=(s*cos(ang),sin(ang),0)
    cyl(g,'后轮 · 轴承',pos(1.164,cy,cz),pos(1.535,cy,cz),.167,'dark',.016,24)
    cyl(g,'后轮 · 轮毂座',pos(1.20,cy,cz),pos(1.395,cy,cz),.338,'deep',.011,28)
    profile('后轮 · 车架',[(.263,.83),(.268,1.743),(.553,1.717),(1.242,1.392),(1.276,.922),(.858,.457)],1.13,1.324,'red',.035)
    wheel(g,axle,unit,.60)
    # Inset side windows and two individually traced flame transfers.
    def transfer(name,pts,mat,top=.011,thick=.022,bev=.002,step=.076):
        patch(g,name,pts,lambda y,z,o:pos(surface(y,z)+top-(1-o)*thick,y,z),mat,step,bev)
    tri=fillet([(-.755,1.807),(-.526,1.774),(-.289,1.701),(-.088,1.574),(-.102,1.414),(-.179,1.14),(-.328,.992),(-.456,1.025),(-.606,1.233),(-.735,1.511)],.118,3)
    transfer('后三角窗 · 压条',tri,'navy',.016,.045,.006)
    transfer('后三角窗 · 玻璃',[(-.39+(y+.39)*.928,1.412+(z-1.412)*.93) for y,z in tri],'blue',.031,.046,.004)
    # Original 1080p side frame, cropped by 305 pixels vertically.
    def from_frame(points):return [((518-x)*.007905,(1008-z)*.00793) for x,z in points]
    high=[(440,808),(449,802),(458,800),(465,801),(471,804),(478,814),(488,823),(480,820),(472,815),(468,810),(465,810),(466,815),(472,822),(485,826),(492,833),(496,843),(489,836),(481,832),(482,838),(492,848),(498,855),(500,865),(494,856),(487,851),(476,842),(471,835),(473,842),(484,852),(490,864),(490,879),(487,870),(483,861),(476,855),(470,853),(475,863),(475,872),(469,860),(463,856),(461,861),(456,856),(452,853),(449,837),(444,821)]
    low=[(451,873),(468,885),(477,893),(484,907),(485,923),(481,938),(474,952),(475,928),(472,916),(466,911),(462,917),(461,930),(465,944),(477,962),(479,969),(470,1000),(468,983),(463,968),(455,959),(450,962),(449,972),(457,999),(447,991),(436,974),(433,965),(437,947),(436,937),(431,939),(427,944),(423,968),(417,978),(418,959),(411,946),(413,932),(430,917),(441,904),(448,887)]
    for label,points in [('上焰',high),('下焰',low)]:
        transfer('火焰纹 · '+label,fillet(from_frame(points),.026,2),'flame',.011,.017,0,.068)
    tail=fillet([(-.122,.408),(-.028,.376),(.133,.261),(.119,.067),(.015,.029),(-.119,.049)],.043,3)
    transfer('尾灯 · 玛瑙座',tail,'deep',.054,.101,.011)
    transfer('尾灯 · 银白透镜',fillet([(-.116,.392),(-.021,.35),(-.015,.061),(-.115,.053)],.03,3),'silver',.089,.086,.007)
    # Return hose seen beneath the wheel in the rear view at 45 s.
    hose=[]
    for z,r,y,x in [(.24,.165,1.24,.762),(.264,.194,1.25,.762),(.399,.206,1.273,.776),(.694,.221,1.285,.801),(1.02,.221,1.244,.837),(1.24,.209,1.139,.866),(1.358,.178,1.028,.877),(1.394,.139,.963,.89)]:
        hose.append([pos(x+r*power(cos(t),.83),y+r*power(sin(t),.83),z) for t in [i*2*pi/22 for i in range(22)]])
    strips(g,'后跟 · 弧形白筒',hose,'white',.008)
    cyl(g,'后跟 · 接头',pos(.891,.482,1.441),pos(.884,1.065,1.31),.144,'white',.027,22)
    cyl(g,'后跟 · 暗口',pos(.762,1.24,.237),pos(.762,1.24,.255),.101,'gray',.004,20)


def build(root):
    from parts import wheel
    for s in S:
        tag='R' if s<0 else 'L'
        c=collection('06 ｜ 右腿 · 后车体' if s<0 else '07 ｜ 左腿 · 后车体')
        thigh=group('Thigh'+tag,c,root,(s*.805,0,3.98))
        shin=group('Shin'+tag,c,thigh,(s*.99,0,2.53))
        leg(thigh,shin,s)
        boot(shin,s,wheel)
