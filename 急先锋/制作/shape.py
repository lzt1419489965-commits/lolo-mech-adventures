import bpy,bmesh,math
from math import sin,cos,sqrt,pi,atan2,radians
from mathutils import Vector,Matrix
from pathlib import Path
B=Path(__file__).resolve().parent.parent
sc=bpy.context.scene
S=(-1,1)
def rgb(hex):
    return tuple(((int(hex[i:i+2],16)/255+.055)/1.055)**2.4 for i in [0,2,4])
def paint(id,label,c,met=0,rough=.32,glow=0):
    m=bpy.data.materials.new(label);m.diffuse_color=(*rgb(c),1)
    m.metallic=met;m.roughness=rough;m.use_nodes=True
    bs=m.node_tree.nodes.get("Principled BSDF")
    for k,v in {'Base Color':m.diffuse_color,'Metallic':met,'Roughness':rough,'Coat Weight':.22 if met<.5 else .08,'Coat Roughness':.23,'Emission Color':m.diffuse_color,'Emission Strength':glow}.items():
        bs.inputs[k].default_value=v
    M[id]=m
    return m
M={}
def init():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global sc
    sc=bpy.context.scene
    for p in [
      ('blue','01 · 钴蓝烤漆','103AB1',.225,.253),('white','02 · 珍珠白','F6F7F4',.07,.31),
      ('orange','03 · 琥珀橙','FFAC0A',.197,.295),('gold','04 · 金黄','FFD10C',.29,.27),
      ('gray','05 · 钛灰','87909A',.415,.384),('silver','06 · 亮铝','AAB5C2',.574,.335),
      ('dark','07 · 球关节','20293C',.17,.38),('black','08 · 沟槽','0D1320',.15,.44),
      ('cyan','09 · 湖蓝','078EDA',.22,.26),('steel','10 · 枪铁灰','535D6D',.55,.29),
      ('lens','11 · 光学黄','FFD311',.04,.22,.76),('copper','12 · 橘红','FF750D',.18,.29),
      ('navy','13 · 靛蓝','0E287E',.29,.275),('ivory','14 · 护面陶白','FFFAE9',.035,.36),
      ('badge','15 · 队徽银白','E6EFF7',.31,.28),('groove','16 · 暗铜','913714',.25,.4),
      ('graphite','17 · 石墨','162032',.49,.24),('ground','影棚 · 灰蓝','B6C3D5',0,.65)]:
        paint(*p)
    paint('red','18 · 警示灯红','ED1425',.11,.213,.06)
    paint('rubber','19 · 胎面','16171D',.046,.532)
    paint('text','20 · 墨黑','121317',0,.516)
    paint('lamp','21 · 前照灯','E5E8DB',.55,.197,.042)
    paint('mirror','22 · 冷锻银','D1D9E4',.86,.202)
    paint('signal','23 · 琥珀灯','FF8916',.24,.219,.29)
    paint('optic','24 · 护目金','EF8E00',.18,.25,.25)
    paint('smoke','25 · 进气口','333846',.36,.34)
def collection(n):
    c=bpy.data.collections.new(n);sc.collection.children.link(c);return c
def group(n,c,parent=None,p=(0,0,0)):
    ob=bpy.data.objects.new(n,None);c.objects.link(ob);ob.empty_display_type='PLAIN_AXES';ob.empty_display_size=.13
    ob.parent=parent;ob.location=Vector(p)-Vector(parent.get('pivot',(0,0,0)) if parent else (0,0,0))
    ob['pivot']=list(p)
    return ob
def put(parent,o,q):
    parent.users_collection[0].objects.link(o);o.parent=parent
    o.location=Vector(q)-Vector(parent['pivot'])
    return o
def finish(ob,mat,bev=0,smooth=False,seg=3):
    me=ob.data;me.materials.append(M[mat] if isinstance(mat,str) else mat)
    if smooth:
        for p in me.polygons:p.use_smooth=True
        if hasattr(me,'set_sharp_from_angle'):me.set_sharp_from_angle(angle=radians(44))
    if bev:
        m=ob.modifiers.new('边缘倒圆','BEVEL');m.width=bev;m.segments=seg;m.limit_method='ANGLE';m.angle_limit=radians(29);m.harden_normals=True
        m=ob.modifiers.new('加权法线','WEIGHTED_NORMAL');m.keep_sharp=True;m.weight=45
    return ob
def mesh(par,n,v,f,mat,bev=0,smooth=False,seg=3):
    me=bpy.data.meshes.new(n)
    mid=sum(map(Vector,v),Vector())/len(v)
    me.from_pydata([Vector(a)-mid for a in v],[],f);me.update()
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(me);bm.free()
    ob=put(par,bpy.data.objects.new(n,me),mid)
    return finish(ob,mat,bev,smooth,seg)
def strips(par,n,rings,mat,bev=0,smooth=True,loop=False,seg=3):
    m=len(rings[0]);l=len(rings);f=[]
    for j in range(l if loop else l-1):
        a=j*m;b=((j+1)%l)*m
        f.extend((a+i,a+(i+1)%m,b+(i+1)%m,b+i) for i in range(m))
    if not loop:f+=[tuple(reversed(range(m))),tuple(range((l-1)*m,l*m))]
    return mesh(par,n,[p for ring in rings for p in ring],f,mat,bev,smooth,seg)
def ext(par,n,pts,a,b,mat,bev=.015,axis='y',smooth=False):
    def point(u,v,w):
        h=w(u,v) if callable(w) else w
        return {'y':(u,h,v),'x':(h,u,v),'z':(u,v,h)}[axis]
    return strips(par,n,[[point(x,z,y) for x,z in pts] for y in [a,b]],mat,bev,smooth)
def box(par,n,xyz,whd,mat,bev=.02,rot=None):
    a,b,c=xyz;x,y,z=[k/2 for k in whd]
    ob=ext(par,n,[(a-x,c-z),(a+x,c-z),(a+x,c+z),(a-x,c+z)],b-y,b+y,mat,bev)
    if rot:ob.rotation_euler=rot
    return ob
def lathe(par,n,pos,profile,mat,bev=0,axis=(0,0,1),N=48,smooth=True,loop=False):
    q=Vector(axis).normalized().to_track_quat('Z','Y')
    rr=[[Vector(pos)+q@Vector((r*cos(2*pi*i/N),r*sin(2*pi*i/N),z)) for i in range(N)] for z,r in profile]
    return strips(par,n,rr,mat,bev,smooth,loop)
def cyl(par,n,a,b,r,mat,bev=.008,N=40,r2=None):
    u=Vector(b)-Vector(a)
    return lathe(par,n,a,[(0,r),(u.length,r2 or r)],mat,bev,u,N,N>=14)
def orb(par,n,p,size,mat,N=40):
    return strips(par,n,[[(p[0]+size[0]*cos(t)*cos(i*2*pi/N),p[1]+size[1]*cos(t)*sin(i*2*pi/N),p[2]+size[2]*sin(t)) for i in range(N)] for t in [pi*(j/24-.5) for j in range(1,24)]],mat)
def power(x,n):
    return math.copysign(abs(x)**n,x)
def loft(par,n,sections,mat,bev=0,N=56,axis='z',warp=None):
    rings=[]
    for j,(h,rx,ry,cx,cy,expo) in enumerate(sections):
        ring=[]
        for i in range(N):
            t=i*2*pi/N;x=cx+rx*power(cos(t),expo);y=cy+ry*power(sin(t),expo)
            p={'z':(x,y,h),'y':(x,h,y),'x':(h,x,y)}[axis]
            if warp:p=warp(*p,j,t)
            ring.append(p)
        rings.append(ring)
    return strips(par,n,rings,mat,bev)
def sym(half):
    return half+[(-x,z) for x,z in reversed(half) if abs(x)>1e-7]
def side(pts,s):return [(x*s,z) for x,z in pts]
def ellipse(cx,cz,rx,rz,pow=.8,N=40,slope=0):
    return [(cx+rx*power(cos(t),pow)+slope*rz*power(sin(t),pow),cz+rz*power(sin(t),pow)) for t in [i*2*pi/N for i in range(N)]]
def fillet(pts,amount=.1,N=4):
    out=[]
    for i,p in enumerate(pts):
        a,b,c=map(Vector,(pts[i-1],p,pts[(i+1)%len(pts)]))
        d=amount if isinstance(amount,(float,int)) else amount[i]
        if d==0:out.append(tuple(p));continue
        q=b+(a-b).normalized()*min(d,(a-b).length*.48)
        r=b+(c-b).normalized()*min(d,(c-b).length*.48)
        for k in range(N+1):
            t=k/N;out.append(tuple(q*(1-t)**2+b*(2*(1-t)*t)+r*t*t))
    return out
def panel(par,n,pts,fn,mat,depth=.06,bevel=.025,axis='y',center=None,bulge=0,sub=7,sign=-1):
    # Closed shell following a curved casing, with a rolled lip along its perimeter.
    cx,cz=center or (sum(x for x,z in pts)/len(pts),sum(z for x,z in pts)/len(pts))
    def ring(k,b):
        v=[]
        for u,w in pts:
            x=cx+(u-cx)*k;z=cz+(w-cz)*k
            y=fn(x,z)+sign*(b+bulge*(1-k*k))
            v.append({'x':(y,x,z),'y':(x,y,z),'z':(x,z,y)}[axis])
        return v
    r=sum(math.hypot(u-cx,w-cz) for u,w in pts)/len(pts)
    t=bevel/r
    rings=[ring(.01,-depth)]+[ring(i/sub,-depth) for i in range(1,sub+1)]
    for j in range(5):
        b=j*pi/8
        rings.append(ring(1-t*(1-cos(b)),bevel*(sin(b)-1)))
    rings.extend(ring((1-t)*i/sub,0) for i in reversed(range(1,sub)))
    rings.append(ring(.006,0))
    return strips(par,n,rings,mat)
def line(par,n,pts,r,mat,N=8):
    rings=[]
    for j,p in enumerate(pts):
        d=(Vector(pts[min(len(pts)-1,j+1)])-Vector(pts[max(0,j-1)])).normalized()
        if j==0:a=d.orthogonal().normalized()
        b=d.cross(a).normalized();a=b.cross(d).normalized()
        rings.append([Vector(p)+r*(a*cos(i*2*pi/N)+b*sin(i*2*pi/N)) for i in range(N)])
    return strips(par,n,rings,mat)
def emblem(par,cx,y,z,width,mat,under,sg=-1,ang=0):
    # Wing, brow and jaw are individual raised pieces.
    def pts(arr):
        return [(cx+(x*cos(ang)-h*sin(ang))*width,z+(h*cos(ang)+x*sin(ang))*width) for x,h in arr]
    def plate(n,arr,b,d,m):
        ext(par,n,pts(arr),y+sg*b,y+sg*d,m,.004*width)
    crest=sym([(0,.46),(.22,.39),(.22,.34),(.47,.37),(.42,.20),(.28,.135),(.50,.15),(.445,-.19),(.32,-.245),(.365,-.28),(.295,-.38),(.19,-.41),(.14,-.46),(0,-.48)])
    plate('机车族徽 · 盾面',crest,.0,.017,mat)
    for s in S:
        for l in [[(.105,.04),(.365,.097),(.30,.006),(.14,-.015)],[(.085,-.138),(.334,-.109),(.318,-.164),(.112,-.185)],[(.12,-.255),(.39,-.22),(.37,-.27),(.105,-.297)]]:
            plate('机车族徽 · 镂纹',side(l,s),.015,.022,under)


