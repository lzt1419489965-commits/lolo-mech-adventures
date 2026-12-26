"""Mirrored shoulder, elbow, bracer and articulated three-finger gauntlets."""
import bpy,bmesh
from math import sin,cos,sqrt,pi
from mathutils import Matrix,Vector as V
U=V((0,0,1))
I=Matrix.Identity(3)
S,E,W=map(V,((2.25,0,6.72),(2.61,-.04,5.55),(3.04,-.30,3.98)))

def basis(v):
    z=v.normalized()
    x=V((0,1,0)).cross(z).normalized()
    return Matrix((x,z.cross(x),z)).transposed()

def spin(a):return Matrix.Rotation(a,3,'Z')

class Arm:
    def __init__(self,sign,root,mats):
        self.mats=mats
        self.mirror=Matrix.Diagonal((float(sign),1.,1.))
        self.tag=('左' if sign>0 else '右')
        self.col=bpy.data.collections.new('臂部 · '+self.tag)
        bpy.context.scene.collection.children.link(self.col)
        self.node(root,'肩轴',S,V((0,0,0)),basis(S-E))
        self.shoulder()
        self.node(self.p,'肘轴',E,S,basis(E-W))
        self.bracer()
        self.node(self.p,'腕轴',W,E,basis(E-W)@spin(-.30))
        self.fist()

    def node(self,root,n,pos,prev,R):
        self.p=bpy.data.objects.new(self.tag+' · '+n,None)
        self.col.objects.link(self.p)
        self.p.empty_display_type='SPHERE'
        self.p.empty_display_size=.06
        self.p.parent=root
        self.p.location=self.mirror@(pos-prev)
        self.R=self.mirror@R
        self.off=V((0,0,0))
    
    def part(self,n,mat,verts,faces,bevel=0,smooth=True):
        name=self.tag+' · '+n
        me=bpy.data.meshes.new(name)
        mid=sum(verts,V((0,0,0)))/len(verts)
        me.from_pydata([self.R@(v-mid) for v in verts],[],faces)
        bm=bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        if bevel:
            bmesh.ops.bevel(bm,geom=list(bm.edges),offset=bevel,offset_type='OFFSET',segments=3,profile=.5,affect='EDGES',clamp_overlap=True)
            bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        for f in bm.faces:f.smooth=smooth
        for e in bm.edges:
            if e.is_manifold and e.calc_face_angle(0)>1.0:e.smooth=False
        bm.to_mesh(me)
        bm.free()
        me.update()
        me.materials.append(self.mats[mat])
        ob=bpy.data.objects.new(name,me)
        self.col.objects.link(ob)
        ob.parent=self.p
        ob.location=self.off+self.R@mid
        if bevel:
            wn=ob.modifiers.new('边缘法线','WEIGHTED_NORMAL')
            wn.weight=60
            wn.keep_sharp=True
        return ob

    def rows(self,n,m,rows,caps=True):
        N=len(rows[0]); L=len(rows)
        f=[]
        for j in range(L-1 if caps else L):
            s=j*N;t=(j+1)%L*N
            for i in range(N):
                k=(i+1)%N
                f.append((s+i,s+k,t+k,t+i))
        if caps:
            f.extend([tuple(range(N))[::-1],tuple(range((L-1)*N,L*N))])
        return self.part(n,m,[v for row in rows for v in row],f)

    def turn(self,n,m,profile,pos=(0,0,0),R=I,N=64):
        vs=[]
        for z,r in profile:
            vs.append([V(pos)+R@V((r*cos(t),r*sin(t),z)) for t in (i*2*pi/N for i in range(N))])
        return self.rows(n,m,vs)

    def ball(self,n,m,pos,r,N=36,L=20):
        return self.turn(n,m,[(r*sin(t),r*cos(t)) for t in (-pi*.499+pi*.998*i/L for i in range(L+1))],pos,N=N)
    
    def box(self,n,m,pos,size,b=.015,R=I):
        vs=[V(pos)+R@V((x*size[0]/2,y*size[1]/2,z*size[2]/2)) for x,y in ((1,1),(-1,1),(-1,-1),(1,-1)) for z in (-1,1)]
        return self.part(n,m,vs,[(0,2,4,6),(1,3,5,7)]+[(i,i+1,(i+3)%8,(i+2)%8) for i in range(0,8,2)],b)

    def shoulder(self):
        r=.7
        # Clipped spherical shell, annular seat at the bottom.
        a0=-.812
        self.turn('肩甲 · 球壳','white',[(-.526,.443),(-.523,.456),(-.518,.466)]+[(r*sin(t),r*cos(t)) for t in [a0+(pi*.499-a0)*i/42 for i in range(43)]],N=80)
        # Curved faceplate with a slight bulge on the two axial edges.
        def face(name,mat,levels):
            rows=[]
            for w,h in [(.007,-.045),(.072,-.045),(.161,-.045),(.228,-.045),(.28,-.045)]+levels:
                row=[]
                for i in range(80):
                    t=2*pi*i/80
                    q=(abs(cos(t))**5+abs(sin(t))**5)**(-.2)
                    x=w*cos(t)*q
                    z=w*sin(t)*q*(1+.062*max(0,1-(x/w*2.9)**2)**2.12)
                    y=-sqrt(r*r-x*x-z*z)-h
                    row.append(V((x,y,z)))
                rows.append(row)
            self.rows(name,mat,rows)
        face('肩甲 · 嵌槽','black',[(.332,-.037),(.338,.003),(.334,.012),(.319,.016),(.294,.016),(.251,.015),(.215,.015),(.169,.015),(.117,.015),(.063,.015),(.016,.015)])
        face('肩甲 · 护板','gray',[(.306,-.007),(.316,.016),(.311,.028),(.296,.042),(.279,.052),(.25,.058),(.218,.061),(.18,.064),(.148,.067),(.113,.069),(.073,.07),(.032,.071),(.007,.071)])
        for x in (-.354,.354):
            for z in (-.345,.345):
                n=V((x,-sqrt(r*r-x*x-z*z),z)).normalized()
                R=U.rotation_difference(n).to_matrix()
                self.turn('肩甲 · 铆座','silver',[(-.016,.07),(.003,.07),(.011,.064),(.014,.060)],n*r,R,N=28)
                self.turn('肩甲 · 铆钉','steel',[(.010,.056),(.016,.056),(.019,.051)],n*r,R,N=28)
        self.turn('上臂 · 密封垫','black',[(-.770,.438),(-.752,.458),(-.521,.46),(-.498,.439)])
        self.turn('上臂 · 橙色环','orange',[(-.736,.438),(-.733,.452),(-.72,.46),(-.688,.464),(-.584,.464),(-.558,.46),(-.545,.453),(-.542,.437)])
        # Throat with a raised arch that clears the elbow on both sides.
        rows=[]
        for z,r,amp in [(-.751,.425,0),(-.755,.451,0),(-.768,.464,0),(-.798,.466,0),(-1.057,.452,.190),(-1.082,.448,.203),(-1.099,.434,.209),(-1.106,.413,.21),(-1.106,.360,.21),(-1.097,.332,.203),(-1.062,.324,.192),(-.846,.317,0),(-.766,.317,0)]:
            row=[]
            for i in range(80):
                a=i*pi/40
                bump=max(0,1-(abs(cos(a))/.77)**2)**1.45
                row.append(V((cos(a)*r,sin(a)*r,z+amp*bump)))
            rows.append(row)
        self.rows('上臂 · 弧口外罩','blue',rows,False)
        self.turn('上臂 · 轴窝','black',[(-.938,.182),(-.899,.256),(-.830,.295),(-.79,.295)])
        self.ball('肘 · 旋转接头','dark',(0,0,-.964),.175)
        self.turn('肘 · 连接柱','steel',[(-1.334,.13),(-1.27,.14),(-1.211,.14),(-1.193,.108),(-1.082,.108),(-1.067,.142),(-1.042,.151)])
        self.turn('肘 · 轴箍','black',[(-1.217,.126),(-1.202,.151),(-1.163,.151),(-1.158,.128)])

    def bracer(self):
        self.turn('肘 · 黑色转台','dark',[(-.208,.314),(-.097,.354),(.018,.356),(.049,.350),(.064,.323),(.064,.21),(.072,.18)])
        pf=[(-1.426,.547),(-1.419,.568),(-1.402,.59),(-1.353,.613),(-1.314,.633),(-1.266,.650),(-1.210,.662),(-1.106,.673),(-.990,.679),(-.870,.682),(-.756,.682),(-.641,.677),(-.535,.666),(-.443,.651),(-.37,.632),(-.31,.611),(-.25,.580),(-.2,.546),(-.16,.507),(-.128,.468),(-.098,.424),(-.076,.372),(-.069,.306)]
        self.turn('前臂 · 珍珠白护筒','white',pf,N=80)
        self.turn('前臂 · 分模线','gray',[(-1.453,.53),(-1.444,.55),(-1.438,.557),(-1.419,.567),(-1.398,.57)])
        self.turn('前臂 · 收口','white',[(-1.554,.407),(-1.552,.444),(-1.542,.473),(-1.527,.506),(-1.498,.534),(-1.46,.556),(-1.441,.559),(-1.431,.547)])
        self.ball('腕 · 球形关节','dark',(0,0,-1.346),.455,48,28)
        def radius(z):
            for (a,p),(b,q) in zip(pf,pf[1:]):
                if a<=z<=b:return p+(q-p)*(z-a)/(b-a)
            raise ValueError(z)
        # The hatch is a curved inlay. Every inset sits on its own wrapped surface.
        def panel(n,m,cx,cz,w,h,off):
            A=max(4,int(w*23))
            B=max(3,int(h*24))
            vs=[];fs=[]
            for s in range(2):
                for j in range(B+1):
                    z=cz+h*(j/B-.5)
                    r=radius(z)+(off if s else -.016)
                    for i in range(A+1):
                        t=-.12+cx+w*(i/A-.5)
                        vs.append(V((r*cos(t),r*sin(t),z)))
            C=A+1;D=C*(B+1)
            for j in range(B):
                for i in range(A):
                    for d in (0,D):
                        u=d+j*C+i
                        fs.append((u,u+1,u+C+1,u+C))
            ring=[*range(A),*(C*j+A for j in range(B)),*(C*B+i for i in range(A,0,-1)),*(C*j for j in range(B,0,-1))]
            for u,v in zip(ring,ring[1:]+ring[:1]):fs.append((u,v,v+D,u+D))
            self.part(n,m,vs,fs)
        for n,x,z,w,h,d in [('曲面舱盖',0,-.776,1.42,.838,.007),('横列上槽',-.189,-.584,.715,.094,.028),('横列下槽',-.189,-.711,.715,.094,.028),('横梁',0,-.875,1.12,.058,.028),('前检修口',-.38,-1.043,.314,.179,.028),('后检修口',.38,-1.043,.314,.179,.028)]:
            panel('前臂 · '+n+'嵌线','gray',x,z,w,h,d)
            panel('前臂 · '+n,'white',x,z,w-.034,h-.022,d+.013 if not x and z>-.8 else d+.004)

    def fist(self):
        self.off+=self.R@V((-.055,0,-.49))
        self.turn('手 · 转腕芯','black',[(.272,.175),(.348,.19),(.432,.176),(.486,.14)],(.055,0,0),N=32)
        self.box('手 · 掌骨','blue',(.048,0,.238),(.487,.577,.205),.051)
        self.box('手 · 拳背','blue',(.220,0,.089),(.21,.605,.422),.043)
        self.box('手 · 橙纹','orange',(.238,0,.066),(.206,.627,.053),.018)
        self.box('手 · 压边','blue',(.242,0,-.002),(.202,.637,.075),.021)
        self.box('手 · 橙色拳峰','orange',(.235,0,-.101),(.222,.655,.130),.034)
        for j in range(3):
            y=(j-1)*.21
            self.box('手 · 指根 '+str(j+1), 'dark',(.076,y,-.208),(.352,.175,.139),.024, Matrix.Rotation(-.13,3,'Y'))
            self.box('手 · 指节 '+str(j+1), 'blue',(-.141,y,-.19),(.202,.201,.192),.023, Matrix.Rotation(.13,3,'Y'))
            self.box('手 · 指轴 '+str(j+1), 'black',(-.207,y,-.053),(.146,.163,.122),.018)
            self.box('手 · 指尖 '+str(j+1), 'blue',(-.223,y,.052),(.175,.193,.141),.022, Matrix.Rotation(.14,3,'Y'))
        # Machined grip lining, open on both sides to receive the sword.
        rows=[]
        for y,r in [(-.295,.139),(-.29,.164),(.29,.164),(.295,.139),(.295,.12),(.287,.112),(-.287,.112),(-.295,.12)]:
            rows.append([V((r*cos(i*pi/24),y,r*sin(i*pi/24))) for i in range(48)])
        self.rows('手 · 剑柄握孔','dark',rows,False)
        self.ball('手 · 拇指基座','dark',(.061,-.280,.231),.104,24,14)
        self.box('手 · 掌侧联轴','steel',(.108,-.34,.223),(.084,.089,.134),.010)
        self.box('手 · 拇指根','blue',(-.042,-.331,.220),(.229,.18,.184),.024,Matrix.Rotation(-.20,3,'Y'))
        self.box('手 · 拇指转轴','dark',(-.169,-.332,.18),(.113,.137,.154),.025)
        self.box('手 · 拇指尖','blue',(-.215,-.335,.097),(.173,.183,.208),.034,Matrix.Rotation(.32,3,'Y'))

def build(root,M):
    for sign in (-1,1):
        Arm(sign,root,M)

