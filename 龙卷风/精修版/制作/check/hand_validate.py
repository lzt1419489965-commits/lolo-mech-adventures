from pathlib import Path
P=Path(__file__).parent
base=(P.parents[2]/'建模.py').read_text(encoding='utf8')
part=(P.parent/'hands.py').read_text(encoding='utf8')
code=base[:base.index("coll('01")]+"""
coll('Arm')
for s in [1]:
 tag='测试'
 arm=node('arm',(0,0,1.342))
"""+part+"\n"+base[base.index("coll('08"):base.index("b.context.preferences")]
exec(code)
S.render.resolution_x=804;S.render.resolution_y=698
S.cycles.samples=4
for a in C.objects:
 if a.type=='LIGHT':
  aim(a,(0,0,-1.916))
floor.hide_render=True
for n,eye,ang,k,at in [('p',(1.1,-13,-5),1.51,1.96,(0,0,-2.336)),('a',(-.97,-13,-2),0,4.05,(0,0,-1.4)),('k',(1,-14,.9),0,6.83,(2.56,0,-2.08))]:
 blade.rotation_euler.x=ang
 cam.location=eye;cam.data.ortho_scale=k;aim(cam,at)
 S.render.filepath=str(P/('hand_'+n+'.png'))
 b.ops.render.render(write_still=True)

