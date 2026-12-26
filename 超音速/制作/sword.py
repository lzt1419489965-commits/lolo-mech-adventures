from shape import *
def build(root):
    p=group('巨剑 · 握柄中点',collection('08 ｜ 巨剑 · 独立配件'),root)
    lathe(p,'剑柄 · 钴蓝',(0,0,0),[(-.944,.126),(-.785,.153),(-.452,.15),(-.432,.103),(.433,.103),(.468,.146),(.732,.157),(.803,.217)],'blue',.01)
    lathe(p,'柄尾 · 金锥',(0,0,0),[(-2.169,.009),(-1.426,.143),(-.965,.192),(-.868,.183),(-.835,.15)],'gold',.01)
    pts=fillet([(-.503,1.829),(-.46,1.563),(-.542,1.467),(-.514,1.062),(-.395,.814),(-.156,.654),(.156,.654),(.395,.814),(.514,1.062),(.542,1.467),(.46,1.563),(.503,1.829),(.361,1.777),(.224,1.692),(0,1.732),(-.224,1.692)],.053)
    ext(p,'剑格 · 盾形蓝座',pts,-.274,.274,'blue',.028)
    for s in S:
        ext(p,'剑格 · 深色镶边',fillet(sym([(0,1.603),(.316,1.52),(.377,1.247),(.282,1.015),(0,.81)]),.111),s*.266,s*.313,'navy',.02)
        ext(p,'剑格 · 蓝盾',fillet(sym([(0,1.585),(.295,1.502),(.356,1.245),(.26,1.038),(0,.844)]),.111),s*.306,s*.344,'blue',.014)
        emblem(p,0,s*.346,1.268,.481,'badge','blue',s)
    ext(p,'剑格 · 外护甲',fillet([(-.451,.521),(-.431,1.666),(-1.053,1.588),(-1.151,.51),(-1.038,.396),(-.986,.391)],.054),-.338,.338,'blue',.045)
    profile=[(.563,-1.105,-.64,.316),(.237,-1.074,-.65,.302),(-.071,-1.007,-.621,.286),(-.352,-.923,-.558,.241),(-.63,-.784,-.461,.207),(-.888,-.602,-.346,.159),(-1.129,-.358,-.187,.096),(-1.269,-.232,-.207,.028)]
    strips(p,'护手 · 弧形指弓',[[(u,y,z) for u,y in [(a+.039,-d),(b-.02,-d),(b,-d*.84),(b,d*.84),(b-.02,d),(a+.039,d),(a,.84*d),(a,-d*.84)]] for z,a,b,d in profile],'blue',.014)
    box(p,'护手 · 尾扣',(-.272,0,-.905),(.347,.244,.138),'blue',.024)
    # Flat white blade, with a bevelled raised spine and segmented gold cutting edges
    def bladepart(n,sections,mat,bev):
        rings=[]
        for z,w,d in sections:
            rings.append([(w*x,y*d,z) for x,y in [(-1,-.20),(-.821,-.786),(0,-1),(.821,-.786),(1,-.20),(1,.20),(.821,.786),(0,1),(-.821,.786)]])
        strips(p,n,rings,mat,bev,False)
    bladepart('剑身 · 珠白双刃',[(1.36,.406,.153),(1.726,.432,.153),(6.332,.206,.11),(6.456,.188,.109)],'white',.017)
    for s in S:
        edge=lambda z:.432-.0491*(z-1.726)
        for j in range(8):
            a=1.892+j*.551;b=a+.527
            pts=[(s*(edge(z)+d),z) for z,d in [(a,-.038),(a,.057),(b,.057),(b,-.038)]]
            ext(p,'剑刃 · 金色嵌片 %02d'%(1+j),pts,-.069,.069,'gold',.012)
    bladepart('剑尖 · 收口套环',[(6.319,.246,.149),(6.36,.273,.168),(6.902,.253,.153),(6.934,.211,.141)],'white',.013)
    bladepart('剑尖 · 菱形锋面',[(6.873,.167,.11),(7.083,.173,.112),(8.135,.016,.02)],'white',.012)
    return p

def posed(main,base,blade):
    # A second, purely static assembly. Mesh data remain linked for consistent editing.
    scene=main.copy();scene.name='02 ｜ 超音速 · 持剑'
    for c in list(scene.collection.children):scene.collection.children.unlink(c)
    O={}
    for c in main.collection.children:
        target=bpy.data.collections.new(c.name+' · 剑')
        scene.collection.children.link(target)
        for o in c.objects:
            cp=o.copy()
            target.objects.link(cp);O[o]=cp
            if o.type=='CAMERA':cp.data=o.data.copy();scene.camera=cp
            if c.name.startswith('90'):cp.hide_select=True;target.hide_viewport=True
    for src,cp in O.items():
        if src.parent:cp.parent=O[src.parent]
    sh,el,wr=[O[main.objects['右 · '+s+'轴']] for s in ['肩','肘','腕']]
    q1=Vector((-.36,-.04,-1.17)).rotation_difference(Vector((-.464,-.239,-1.112)))
    q2=Vector((-.43,-.26,-1.57)).rotation_difference(Vector((-.172,-1.628,-.093)))
    axis=Vector((.324826,-.943379,.067263)).normalized()
    up=Vector((-.041,0,1)).normalized()
    u=(Vector((0,0,1)).cross(axis)).normalized()
    rot=Matrix((u,axis.cross(u),axis)).transposed().to_quaternion()
    q3=Vector((0,0,1)).rotation_difference(up)@rot.inverted()
    for ob,q in [(sh,q1),(el,q1.inverted()@q2),(wr,q2.inverted()@q3)]:
        ob.rotation_mode='QUATERNION';ob.rotation_quaternion=q
    h=O[blade];h.parent=wr;h.location=(-.077817,-.061234,-.483032)
    h.rotation_mode='QUATERNION';h.rotation_quaternion=rot
    scene.view_layers[0].update()
    scene['说明']='右手握剑 · 静态姿态，网格与主场景共享。'
    return scene

