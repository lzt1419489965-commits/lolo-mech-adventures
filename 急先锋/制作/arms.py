"""急先锋的双臂、警车门、前后车轮与三指握手。"""
from shape import *

def wheel(parent,s,center,scale=1,tilt=0.0):
    """以三辐轮毂向外，轴向略向上。胎宽 .872，半径 .575。"""
    o = group(('左' if s>0 else '右')+'轮轴',parent.users_collection[0],parent,center)
    q=Vector(center)
    def rotor(label,profile,mat,loop=True,N=64):
        return lathe(o,label,q,profile,mat,0,(s,0,0),N,True,loop)
    # Each tread cut continues around the rounded shoulder of the tyre.
    tyre=[(.00,.575,0),(.085,.575,0),(.092,.572,0),(.097,.557,0),
          (.110,.557,0),(.115,.572,0),(.126,.574,0),(.14,.572,0),
          (.145,.560,0),(.155,.560,0),(.16,.572,0),(.17,.573,.3),
          (.20,.573,1),(.30,.567,1),(.35,.555,1),(.39,.535,1),(.414,.507,1),
          (.429,.474,.8),(.436,.439,0),(.433,.405,0),(.423,.392,0),(.380,.388,0)]
    cuts=(0, .002,.018, .03, .232)
    rings=[]
    for u,r,k in [(-u,r,k) for u,r,k in reversed(tyre[1:])]+tyre:
        ring=[]
        for j in range(28):
            for dl,dr in [(0,0),(.10,0),(.116,.011),(.153,.011),(.169,0),(.595,0)]:
                angle=2*pi/28*(j+dl+.21*k)
                radius=r-k*dr
                ring.append(q+Vector((u*s,radius*cos(angle),radius*sin(angle))))
        rings.append(ring)
    strips(o,'胎体 · 双槽与横纹',rings,'rubber',loop=True)
    rotor('轮辋 · 内法兰',[(-.392,.345),(-.391,.40),(-.326,.407),(.376,.407),(.381,.36)],'black',False)
    rotor('轮辋 · 外圈',[(.36,.336),(.414,.343),(.43,.369),(.431,.389),(.423,.399),(.366,.405)],'badge')
    rotor('制动盘',[(.343,.367),(.389,.367),(.396,.345),(.396,.239),(.389,.229),(.372,.225)],'silver',False)
    rotor('盘心 · 亮边',[(.386,.234),(.398,.238),(.402,.241),(.399,.248),(.38,.25)],'badge')
    # Recessed circular vents in one grouped mesh.
    vv=[];ff=[]
    for j in range(45):
        a=2*pi*j/45
        start=len(vv)
        for x in [.393,.397]:
            for i in range(8):
                t=i*pi/4
                vv.append(q+Vector((s*x,.292*cos(a)+.0103*cos(t),.292*sin(a)+.0103*sin(t))))
        for i in range(8):
            k=(i+1)%8;ff.append((start+i,start+k,start+8+k,start+8+i))
        ff+=[tuple(range(start,start+8)),tuple(range(start+8,start+16))]
    mesh(o,'盘面 · 散热孔',vv,ff,'steel')
    # A continuous three-spoke star with rolled concave valleys.
    star=[]
    for j in range(3):
        t=2*pi/3*j+.49
        for u,v in [(.19,-.1),(.37,-.092),(.385,-.04),(.387,0),(.385,.04),(.37,.092),
                    (.19,.1),(.145,.11),(.097,.145)]:
            star.append((q.y+u*cos(t)-v*sin(t),q.z+u*sin(t)+v*cos(t)))
    ext(o,'轮毂 · 三辐',star,q.x+.37*s,q.x+.436*s,'badge',.009,'x')
    rotor('轴盖',[(.427,.103),(.452,.105),(.468,.092)],'badge',False,40)
    o.rotation_euler.y=-s*math.atan(tilt)
    o.scale=(scale,)*3
    return o

def door(par,s):
    p=(2.77*s,.015,5.996)
    d=group(('左' if s>0 else '右')+'门板 · 旋钮',par.users_collection[0],par,p)
    lathe(par,'门板 · 转接轴',p,[(-.28,.162),(-.059,.162),(-.056,.118),(.061,.118),(.067,.166),(.125,.166)],'white',.009,(s,0,0),32)
    lathe(par,'门板 · 阻尼环',p,[(-.041,.135),(.034,.135)],'gray',.009,(s,0,0),32)
    def curve(y,z):
        return 3.015+.063*(6.21-z)+.108*(6.21-z)**2-.087*(y+.12)**2
    def shell(n,y0,y1,mat,th,up):
        rings=[]
        for i in range(21):
            z=6.222-1.347*i/20
            cross=fillet([(y0,-th),(y0,up),(y1,up),(y1,-th)],.056,4)
            rings.append([(s*(curve(y,z)+r),y,z) for y,r in cross])
        return strips(d,n,rings,mat,.014,True)
    shell('车门 · 海蓝窗沿',-.538,-.098,'blue',.14,0)
    shell('车门 · 白色主板',-.100,.531,'white',.14,.011)
    shell('车门 · 分色压线',-.125,-.098,'navy',.078,.010)
    crest=sym([(0,.46),(.22,.39),(.22,.34),(.47,.37),(.42,.20),(.28,.135),(.50,.15),(.445,-.19),(.32,-.245),(.365,-.28),(.295,-.38),(.19,-.41),(.14,-.46),(0,-.48)])
    def plate(n,pts,a,b,mat):
        body=[(.218-v*.543,5.55+s*u*.543) for u,v in pts]
        ext(d,n,body,lambda y,z:s*(curve(y,z)+a),lambda y,z:s*(curve(y,z)+b),mat,.0015,'x')
    plate('门徽 · 红色盾面',crest,.006,.025,'red')
    for sign in S:
        for pts in [[(.105,.04),(.365,.097),(.30,.006),(.14,-.015)],[(.085,-.138),(.334,-.109),(.318,-.164),(.112,-.185)],[(.12,-.255),(.39,-.22),(.37,-.27),(.105,-.297)]]:
            plate('门徽 · 镂纹',side(pts,sign),.020,.032,'white')
    # Convert the lettering to solid, curved meshes before export.
    face=bpy.data.curves.new('车门字样','FONT')
    face.body='police';face.resolution_u=6;face.extrude=.012
    font=Path('C:/Windows/Fonts/impact.ttf')
    if font.is_file():face.font=bpy.data.fonts.load(str(font),check_existing=True)
    ob=put(d,bpy.data.objects.new('标记',face),p)
    bpy.context.view_layer.update()
    me=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob,do_unlink=True);bpy.data.curves.remove(face)
    lo=[min(v.co[i] for v in me.vertices) for i in range(3)];hi=[max(v.co[i] for v in me.vertices) for i in range(3)]
    for v in me.vertices:
        u,vv,w=[(v.co[i]-lo[i])/(hi[i]-lo[i])-.5 for i in range(3)]
        y=-.276-.22*vv;z=5.535+s*.973*u
        v.co=(s*(curve(y,z)+.005+.018*w)-p[0],y-p[1],z-p[2])
    bm=bmesh.new();bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00003)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(me);bm.free();me.update()
    finish(put(d,bpy.data.objects.new('车门 · police',me),p),'white')
    return d

def shoulder(par,s):
    def c(x,y,z):return (s*x,y,z)
    cyl(par,'肩关节 · 轴芯',c(1.55,0,6.36),c(2.15,0,6.36),.173,'steel')
    lathe(par,'肩关节 · 内环',c(1.73,0,6.36),[(-.042,.236),(.036,.236),(.047,.201),(.128,.20)],'black',.016,(s,0,0))
    orb(par,'肩球',c(1.87,0,6.36),(.244,.276,.276),'black',26)
    # Slight outward splay in the shoulder frame and the white shell.
    sh=group(('左' if s>0 else '右')+'肩 · 外壳',par.users_collection[0],par,c(2.235,0,6.1))
    sh.rotation_euler.y=-s*.060
    chassis=[(2.71,6.79),(1.94,6.79),(1.85,6.766),(1.79,6.707),(1.77,6.64),(1.77,5.87),(1.79,5.82),(1.83,5.80),(2.27,5.80)]
    line(sh,'肩轮 · 支架',[c(x,0,z) for x,z in chassis],.082,'black',20)
    cyl(sh,'肩轮 · 轴套',c(2.469,.0,6.782),c(2.839,.0,6.8),.142,'black',.014)
    line(sh,'门板 · 支架',[c(1.794,0,5.955),c(1.794,.355,5.955),c(1.813,.414,5.955),c(1.87,.443,5.955),c(2.565,.443,5.955),c(2.635,.415,5.955),c(2.675,.352,5.955),c(2.675,.0,5.955)],.077,'black',16)
    pts=[(1.80,6.71),(2.665,6.71),(2.665,5.425),(2.497,5.425),(2.497,5.955),(1.973,5.955),(1.973,5.425),(1.80,5.425)]
    ext(sh,'上臂 · 白色肩罩',side(pts,s),-.458,.448,'white',.043)
    box(sh,'上臂 · 关节槽',c(2.235,-.016,5.67),(.542,.929,.567),'black',.052)
    box(sh,'上臂 · 蓝色嵌块',c(2.235,-.465,5.673),(.46,.14,.50),'blue',.041)
    door(sh,s)
    wheel(par,s,c(3.046,.0,6.878),1,.174)
    box(par,'肘关节 · 连杆',c(2.321,0,5.336),(.436,.43,.713),'black',.064,(0,-s*.126,0))
    for z,x in [(5.392,2.314),(5.111,2.347)]:
        cyl(par,'肘关节 · 铆钉',c(x,-.17,z),c(x,-.229,z),.075,'dark',.008,28)
    cyl(par,'肘关节 · 横轴',c(2.086,0,5.10),c(2.61,0,5.10),.203,'dark',.014)


