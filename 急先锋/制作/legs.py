"""急先锋 · 车尾对开下肢。以 Y 负向为正面，所有顶点按标准站姿定位。"""
from shape import *

def recess(body,tool):
    # 将轮拱、膝关节槽直接烘焙进外壳。拆件时不依赖隐藏切割物。
    mod=body.modifiers.new('内凹轮廓','BOOLEAN')
    mod.object=tool
    mod.operation='DIFFERENCE'
    mod.solver='EXACT'
    bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get()
    baked=bpy.data.meshes.new_from_object(body.evaluated_get(dg))
    old=body.data
    body.modifiers.clear()
    body.data=baked
    bpy.data.meshes.remove(old)
    bpy.data.objects.remove(tool,do_unlink=True)
    baked.materials.clear()
    baked.materials.append(M['blue'])
    for face in baked.polygons:
        face.material_index=0
        face.use_smooth=True
    baked.set_sharp_from_angle(angle=radians(35))

def upper(p,s):
    # 双前筋、窄槽与略凸的后缘一体成形
    outline=[(-.382,-.408),(-.133,-.408),(-.108,-.351),(.108,-.351),(.133,-.408),(.382,-.408),
             (.394,-.36),(.394,.235),(.353,.348),(.276,.4),(-.276,.4),(-.353,.348),(-.394,.235),(-.394,-.36)]
    def section(z,k,dy):
        c=.74+.14*(3.62-z)/1.47
        return [(s*(c+x*k),y*k+dy*max(0,(y+.02)/.42),z+.096*x) for x,y in outline]
    top=[(2.304,.945,-.11),(2.34,1.,-.087),(2.485,1.,-.032),(2.50,.983,-.033),
         (2.514,1.,-.025),(2.74,1.,.026),(2.94,1.,.04),(3.27,1.,.017),(3.575,.99,-.014),(3.62,.94,-.04)]
    strips(p,'股甲 · 双纵肋',[section(*r) for r in top],'white',.013,False)
    cyl(p,'髋下连杆',(s*.74,0,3.5),(s*.74,0,3.91),.29,'black',.018)
    cyl(p,'膝上衬套',(s*.885,0,2.12),(s*.86,0,2.38),.327,'black',.018)

def rolling(p,s,y,z):
    try:
        from arms import wheel
    except ImportError:
        cyl(p,'后轮',(s*1.15,y,z),(s*2.016,y,z),.575,'rubber',.06)
        cyl(p,'后轮盖',(s*1.94,y,z),(s*2.03,y,z),.40,'silver',.012)
        return
    wheel(p,s,(s*1.559,y,z))

def boot(knee,ankle,s):
    # 从后保险杠至座舱切面沿车身长度取样。前部斜窗沿同一曲面生成。
    levels=[(.055,1.37,.22),(.077,1.475,.032),(.125,1.574,-.212),(.20,1.674,-.37),
            (.28,1.753,-.50),(.40,1.834,-.679),(.56,1.899,-.873),(.68,1.93,-1.027),
            (.785,1.958,-1.138),(.92,1.98,-1.171),(1.18,1.995,-1.198),(1.47,1.99,-1.217),
            (1.73,1.974,-1.227),(1.926,1.944,-1.234),(2.,1.922,-1.235)]
    def yz(x,z,w,front):
        if x<=1.074:
            return front+.035*((x-.158)/.916)**2
        t=(x-1.074)/(w-1.074)
        return front+.035+(.35+.065*(z-1.0))*t+.24*t*t
    def contour(z,w,f):
        a=[(.16,f),(.57,f+.007),(.875,f+.021),(1.074,f+.035)]
        a += [(x,yz(x,z,w,f)) for x in (1.074+i*(w-1.074)/14 for i in range(1,11))]
        x0,y0=a[-1]
        p0=Vector((x0,y0))
        p1=Vector((w,y0+.235))
        p2=Vector((w,.54+.22*(1-z/2)))
        for i in range(1,13):
            t=i/12
            a.append(tuple(p0*(1-t)**2+2*(1-t)*t*p1+t*t*p2))
        a.extend([(w-.008,.855),(w-.034,1.016),(w-.081,1.113),(w-.163,1.165),
                  (w-.295,1.185),(.16,1.185)])
        return [(s*x,y,z) for x,y in a]
    form=strips(ankle,'后半车壳 · 整体翼子板',[contour(*row) for row in levels],'blue')
    cy=1.107
    cz=1.072
    recess(form,cyl(ankle,'轮拱刀',(s*1.055,cy,cz),(s*2.31,cy,cz),.63,'blue',0,64))
    cut=ext(ankle,'关节槽刀',side(fillet([(.237,-.55),(1.496,-.55),(1.496,1.32),(.237,1.32)],.105,5),s),1.862,2.21,'blue',0,'z')
    recess(form,cut)
    mod=form.modifiers.new('车缘小圆角','BEVEL')
    mod.width=.018
    mod.segments=3
    mod.angle_limit=radians(29)
    mod.harden_normals=True
    form.modifiers.new('车壳法线','WEIGHTED_NORMAL').keep_sharp=True
    ext(ankle,'膝槽内衬',side(fillet([(.268,-.51),(1.455,-.51),(1.455,1.164),(.268,1.164)],.087,4),s),1.843,1.874,'navy',.01,'z')
    box(ankle,'底盘纵梁',(s*.822,.527,1.876),(.986,1.317,.136),'blue',.027)
    box(ankle,'底盘侧缘',(s*1.399,.788,1.956),(.846,1.068,.13),'blue',.028)
    box(ankle,'底盘护角',(s*1.454,1.236,1.944),(.79,.164,.30),'blue',.035)
    cyl(ankle,'轮轴',(s*.914,cy,cz),(s*1.525,cy,cz),.202,'steel',.014)
    rolling(ankle,s,cy,cz)
    # 车窗沿翼子板曲率收至圆尖，压入深色胶条中
    def shell(x,z):
        x=abs(x)
        for (a,w1,f1),(b,w2,f2) in zip(levels,levels[1:]):
            if z<=b:
                k=(z-a)/(b-a)
                return (1-k)*yz(x,z,w1,f1)+k*yz(x,z,w2,f2)
        return -1.235
    wnd=[(1.068,1.994),(1.671,1.994),(1.64,1.803),(1.575,1.498),
         (1.495,1.18),(1.410,.952),(1.34,.827),(1.263,.759),(1.185,.74),(1.115,.791),(1.087,.935)]
    border=fillet(wnd,.055,5)
    cx,cz=1.316,1.498
    panel(ankle,'侧窗 · 胶条',side(border,s),lambda x,z:shell(x,z)-.024,'navy',.073,.011,
          center=(s*cx,cz),bulge=.011,sub=12)
    glass=[(cx+(x-cx)*.933,cz+(z-cz)*.966) for x,z in border]
    panel(ankle,'侧窗 · 琥珀',side(glass,s),lambda x,z:shell(x,z)-.039,'orange',.041,.009,
          center=(s*cx,cz),bulge=.017,sub=12)
    # 斜置后风挡、后灯及接地点的保险杠
    def screen(x,y):
        for (z1,_,y1),(z2,_,y2) in zip(levels,levels[1:]):
            if y>=y2:
                k=(y-y1)/(y2-y1)
                return z1+(z2-z1)*k+.038*(abs(x)-.16)**2
        return .801
    rear=fillet([(.158,-1.026),(1.016,-1.026),(1.129,-.902),(1.126,-.474),(1.039,-.318),(.158,-.318)],
                [.02,.139,.121,.157,.151,.02],5)
    panel(ankle,'后风挡 · 窗框',side(rear,s),lambda x,y:screen(x,y)-.026,'navy',.052,.01,'z',sub=10)
    panel(ankle,'后风挡 · 琥珀',side([(.16+(x-.16)*.965,(y+.67)*.938-.67) for x,y in rear],s),
          lambda x,y:screen(x,y)-.044,'orange',.039,.011,'z',sub=10)
    lamp=fillet([(.733,.249),(1.444,.157),(1.467,.485),(.71,.491)],.059,5)
    def lower(x,y):
        return .055+max(0,abs(x)-1.1)**2*.236
    panel(ankle,'尾灯 · 灯槽',side(lamp,s),lambda x,y:lower(x,y)-.01,'navy',.086,.009,'z')
    panel(ankle,'尾灯 · 红透镜',side([(1.086+.94*(x-1.086),.32+.895*(y-.32)) for x,y in lamp],s),
          lambda x,y:lower(x,y)-.042,'red',.065,.018,'z',bulge=.008)
    bumper=fillet([(.16,.706),(1.524,.655),(1.593,.715),(1.56,1.138),(1.427,1.238),(.16,1.238)],
                  [.035,.146,.113,.162,.142,.035],5)
    ext(ankle,'后保险杠 · 足跟',side(bumper,s),0,.204,'blue',.029,'z')
    # 尾翼展开为前足、薄弧边与转轴
    hinge=(s*.639,-1.131,.807)
    toe=group(('左' if s>0 else '右')+'脚 · 趾轴',ankle.users_collection[0],ankle,hinge)
    cyl(toe,'尾翼轴',(s*.29,-1.135,.81),(s*.991,-1.135,.81),.09,'navy',.007)
    ribs=[]
    for i in range(13):
        u=i/12
        z=.866*(1-u)
        y=-1.254-.016*u-.229*u*u
        a=.173-.033*u
        b=1.109+.048*u
        ribs.append([(s*a,y,z),(s*b,y,z),(s*b,y+.082,z),(s*a,y+.082,z)])
    strips(toe,'足尖 · 弧形尾翼',ribs,'blue',.018)

def build(root):
    for s,idx,n in [(1,'05','左'),(-1,'06','右')]:
        c=collection(f'{idx} ｜ {n}腿')
        hip=group(n+'髋轴',c,root,(s*.74,0,3.90))
        upper(hip,s)
        knee=group(n+'膝轴',c,hip,(s*.88,0,2.148))
        box(knee,'膝盖 · 圆角套筒',(s*.88,-.01,2.114),(.909,.848,.454),'black',.119)
        cyl(knee,'膝盖 · 轴芯',(s*.419,0,2.115),(s*1.341,0,2.115),.188,'black',.019)
        ankle=group(n+'踝轴',c,knee,(s*.88,0,1.941))
        boot(knee,ankle,s)
        ankle.rotation_euler.z=radians(5.0*s)
