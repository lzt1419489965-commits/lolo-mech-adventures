"""猛虎王头雕。参考原片 02:07–02:10 的拆装镜头，模型面向 -Y。"""
from shape import *
from math import exp

Y=-.21
Z=7.414

def surface(theta,h,off=0):
    rx=.618-.043*h-.067*h*h+off
    ry=.692-.023*h-.082*h*h+off
    return (rx*power(sin(theta),.91),Y-ry*power(cos(theta),.91),Z+h)

def joined(rows,closed=False):
    # Each row is an arc. A closed arc has no repeated terminal point.
    fs=[]
    for r,s in zip(rows,rows[1:]):
        for j in range(len(r) if closed else len(r)-1):
            k=(j+1)%len(r)
            fs.append((r[j],r[k],s[k],s[j]))
    return fs

def plate(g,name,v,back,f,mat,b=.006):
    borders={}
    for poly in f:
        for a,c in zip(poly,poly[1:]+poly[:1]):
            if (c,a) in borders: del borders[c,a]
            else: borders[a,c]=True
    n=len(v)
    walls=[(i,j,n+j,n+i) for i,j in borders]
    return mesh(g,'头盔 · '+name,v+back,f+walls+[tuple(n+j for j in reversed(face)) for face in f],mat,b,True)

def shell(g):
    # 连续成形的帽檐、面窗与腮甲，保持眼部开口，避免组件穿出外壳。
    v=[];back=[];rows=[];f=[]
    side_n=84;front_n=46
    for h,t in [(0,.323),(.118,.323),(.166,.335),(.209,.368),(.268,.436),(.32,.501),
                (.38,.58),(.435,.687),(.477,.798),(.498,.923),(.511,.987),(.535,1.018),(.574,1.036),
                (.629,1.039),(.703,1.036),(.747,1.027),(.782,1.011),(.804,.978),(.813,.939)]:
        ids=[]
        for j in range(side_n+1):
            a=t+(2*pi-2*t)*j/side_n
            ids.append(len(v));v.append(surface(a,h));back.append(surface(a,h,-.059))
        rows.append(ids)
    f+=joined(rows)
    crown=[]
    end=.939
    for h,shrink,dip,slope in [(.813,0,.111,0),(.870,0,.091,0),(.934,0,.066,.025),
                         (1.012,0,.041,.052),(1.097,0,.021,.082),(1.138,-.002,.009,.095),
                         (1.178,-.011,0,.106),(1.210,-.031,0,.113),(1.234,-.065,0,.116),
                         (1.249,-.124,0,.113),(1.255,-.176,0,.112)]:
        ids=[]
        for j in range(side_n+front_n):
            if j<=side_n:
                a=end+(2*pi-2*end)*j/side_n
                if h==.813:
                    ids.append(rows[-1][j]);continue
                lowering=0.
            else:
                a=end*(2*(j-side_n)/front_n-1)
                lowering=dip*exp(-((abs(a)/.383)**2.25))
            u=h-lowering
            x,y,z=surface(a,u,shrink)
            d=.059 if h<1.135 else .059*max(.065,(1.253-h)/.118)
            x2,y2,z2=surface(a,u,shrink-d)
            ids.append(len(v));v.append((x,y,z+slope*(y-Y)))
            back.append((x2,y2,z2+slope*(y2-Y)-max(0,.058-d)))
        crown.append(ids)
    f+=joined(crown,True);f.append(tuple(crown[-1]))
    plate(g,'虎橙面窗与顶冠',v,back,f,'orange',.012)
    # 顶部 T 形分件线
    for s in S:
        coords=[(s*x,Y+y,Z+1.255+.112*y+.0003) for x,y in [(0,.11),(.17,.11),(.201,.102),(.22,.076),(.226,.041),(.226,-.089)]]
        line(g,'头盔 · 顶盖分件线',coords,.005,'groove',8)
    line(g,'头盔 · 冠脊槽',[(0,Y+y,Z+1.255+.112*y+.0004) for y in [.11,-.342]],.0056,'groove',8)

    for mat,offset,width in [('plum',.008,.015),('purple',.022,0)]:
        v=[];back=[];rows=[]
        for h,theta in [(.081-width,1.121-width),(.271,1.138-width),(.32,1.154-width),
                          (.352,1.194-width),(.368,1.261-width),(.38,1.376-width),(.40,1.47-width),
                          (.451,1.523-width),(.606,1.584-width),(.677,1.621-width),
                          (.703,1.66-width),(.713+width,1.716-width),(.727+width,1.836)]:
            ids=[]
            for j in range(89):
                t=theta+(2*pi-2*theta)*j/88
                ids.append(len(v))
                v.append(surface(t,h,offset));back.append(surface(t,h,offset-.02))
            rows.append(ids)
        plate(g,'后颈护板' if mat=='purple' else '后颈护板缝',v,back,joined(rows),mat,.007)
    for s in S:
        for n,(q1,q2,h1,h2,h3,h4) in enumerate([
                (.547,.662,.248,.369,.28,.394),(.68,.904,.286,.402,.338,.447),(.922,1.063,.343,.45,.371,.461)]):
            v=[];back=[];rows=[]
            for j in range(9):
                k=j/8
                a=q1+(q2-q1)*k
                lo=h1+(h3-h1)*k;hi=h2+(h4-h2)*k
                ids=[]
                for i in range(6):
                    u=i/5
                    t=(a+.037*(u-.5))*s
                    h=lo+(hi-lo)*u
                    if n==0:h-=(1-k)**2*.072*u
                    ids.append(len(v))
                    v.append(surface(t,h,.0026));back.append(surface(t,h,-.009))
                rows.append(ids)
            plate(g,'颊侧排气槽',v,back,joined(rows),'black',.0034)

def face(g):
    # 从内胆向外依次复合银色表层、眼窝及分立透镜。采用随面窗弧度变化的曲面。
    def rect(name,fcn,mat,n=56,m=12,depth=.035,b=.006):
        v=[];back=[];rows=[]
        for j in range(n+1):
            ids=[]
            for k in range(m+1):
                x,y,z=fcn((j/n-.5)*2,k/m)
                ids.append(len(v));v.append((x,y,z));back.append((x,y+depth,z))
            rows.append(ids)
        plate(g,name,v,back,joined(rows),mat,b)
    def chin(w,t):
        x=.276*w
        h=.003+(.236+.045*w*w)*t
        return (x,Y-.677+.657*x*x+.025*h,Z+h)
    rect('下颌座',chin,'black',32,4,.086,.012)
    def mask(w,t):
        a=1.14*w
        l=.147+.275*(1-exp(-6*w*w))
        h=l+(.857-l)*t
        x,y,z=surface(a,h,-.019)
        return (x,y-.021*exp(-4*w*w),z)
    rect('面部铬钢框',mask,'silver',80,17,.062,.008)
    def socket(w,t):
        a=.887*w
        l=.551+.035*exp(-6*w*w)+.106*abs(w)**12
        h=l+(.838-l)*t
        x,y,z=surface(a,h,-.003)
        return (x,y-.012*exp(-4*w*w),z)
    rect('钨钢眼眶',socket,'graphite',68,12,.044,.008)
    def inner(w,t):
        a=.736*w
        l=.605+.019*exp(-7*w*w)+.051*abs(w)**10
        h=l+(.83-l)*t
        x,y,z=surface(a,h,.004)
        return (x,y-.013*exp(-4*w*w),z)
    rect('目镜黑衬',inner,'black',64,10,.039,.007)
    for s in S:
        def lens(w,t):
            k=(w+1)/2
            h=.646+.012*k+.014*(1-k)**3
            h=h+(.706+.112*k-h)*t
            a=s*(.094+.462*k+.032*k*t)
            x,y,z=surface(a,h,.012)
            return (x,y-.017*exp(-4*a*a)-.011*sin(pi*k)*sin(pi*t),z)
        rect('赤瞳',lens,'lens',24,7,.034,.008)

    def guard(w,t):
        x=w*.333
        hi=.56+.047*exp(-4*w*w)
        lo=.177+.203*w*w
        h=lo+t*(hi-lo)
        y=Y-.703+.143*w*w+.18*(h-.40)**2
        return x,y,Z+h
    rect('口鼻上罩',guard,'silver',48,12,.104,.007)
    def grille(w,t):
        x=w*.313
        a=abs(w)
        hi=.458-.025*w*w-.101*a**4
        lo=.166+.166*w*w-.014*a**8
        h=lo+t*(hi-lo)
        y=Y-.735+.163*max(0,a-.313)+.018*w*w+.078*max(0,.30-h)
        return x,y,Z+h
    rect('银铬面甲',grille,'silver',64,14,.083,.006)
    for s in S:
        for j in range(2):
            def slat(w,t):
                m=((w+1)/2)*(.832 if j==0 else .761)
                u=.712-j*.239-.176*sin(m*3*pi)+.012*m
                x,y,z=grille(s*m,u+.077*t)
                return (x,y-.013+.008*t,z)
            rect('口罩导流纹',slat,'silver',32,3,.014,.0024)
    def band(w,t):
        x=.228*w;h=.113+.039*w*w+.008*t
        return (x,Y-.678+.657*x*x+.025*h,Z+h)
    rect('下颌刻线',band,'graphite',28,2,.004,.001)

def build(root):
    c=collection('01 ｜ 头雕')
    g=group('头部 · 颈球转轴',c,root,(0,-.15,7.32))
    orb(g,'头部 · 颈部球窝',(0,-.15,7.295),(.23,.23,.207),'joint')
    cyl(g,'头部 · 颈轴',(0,-.15,7.18),(0,-.15,7.49),.136,'dark',.017)
    loft(g,'头盔 · 暗色内胆',[(Z+h,rx,ry,0,Y,.92) for h,rx,ry in [
        (-.032,.422,.46),(-.02,.515,.58),(.009,.565,.653),(.205,.562,.644),
        (.459,.547,.631),(.693,.497,.577),(.81,.452,.536),(1.09,.375,.473)]],'black',.009,76)
    shell(g)
    face(g)
    return g
