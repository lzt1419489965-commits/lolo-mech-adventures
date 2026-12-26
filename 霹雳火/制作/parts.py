from shape import *

def wheel(parent,pos,axis,r):
    d=Vector(axis).normalized()
    g=group('车轮 · 轮轴',parent.users_collection[0],parent,pos)
    def spin(name,profile,mat,N=48):
        return lathe(g,name,pos,[(r*z,r*rad) for z,rad in profile],mat,axis=d,N=N,loop=True)
    section=[(.001,1),(.18,1),(.19,.981),(.213,.981),(.224,.998),(.39,.988),(.45,.969),(.496,.925),(.52,.858),(.52,.78),(.50,.744),(.44,.734)]
    spin('轮胎 · 双环胎沟',section+[(-z,y) for z,y in reversed(section)],'tire',64)
    spin('轮胎 · 内沿',[(.482,.74),(.507,.742),(.52,.716),(.501,.69),(.46,.69)],'black')
    lathe(g,'轮毂 · 暗衬',pos,[(r*z,r*rad) for z,rad in [(-.48,.744),(-.34,.79),(.405,.79),(.434,.712)]],'rim',axis=d,N=40)
    spin('轮圈',[(.42,.755),(.47,.755),(.497,.729),(.491,.666),(.445,.654)],'hub')
    q=d.to_track_quat('Z','Y')
    def cart(a,u,h):
        return Vector(pos)+q@Vector((cos(a)*u*r,sin(a)*u*r,h*r))
    ve=[];fa=[]
    def block(profile):
        j=len(ve)
        ve.extend(cart(*p) for p in profile)
        fa.extend(tuple(j+n for n in f) for f in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
    for i in range(12):
        a=i*2*pi/12
        for step in [-1,1]:
            A=a+step*.121
            block([(p,rad,z) for b in [0,1] for p,rad,z in [(A-.123,.174,.422 if not b else .51),(A+.123,.174,.422 if not b else .51),(A+.102,.704,.42 if not b else (.54 if step<0 else .494)),(A-.102,.704,.42 if not b else (.494 if step<0 else .54))]])
    mesh(g,'轮毂 · 十二瓣涡扇',ve,fa,'hub',.004)
    lathe(g,'轴盖',pos,[(r*z,r*rad) for z,rad in [(.421,.24),(.532,.24),(.558,.202)]],'white',axis=d,N=28)
    ve=[];fa=[]
    for i in range(26):
        a=i*pi/13
        for side in (-1,1):
            block([(a+phi,rad+inset,side*z) for inset in [-.018,.003] for phi,z,rad in [(0,.26,.997),(.024,.26,.997),(.082,.413,.983),(.047,.413,.983)]])
    mesh(g,'胎肩斜纹',ve,fa,'black')
    return g
