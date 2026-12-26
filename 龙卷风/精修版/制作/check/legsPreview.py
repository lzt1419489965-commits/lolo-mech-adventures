from pathlib import Path
cd=Path(__file__).resolve().parent
P=cd.parents[2].joinpath("建模.py").read_text('utf-8')
exec(P[:P.index("coll('01")])
coll('test');root=node('root',(0,0,0))
exec('for s in [-1,1]:\n tag="左" if s>0 else "右"\n'+cd.parent.joinpath("legs.py").read_text('utf-8')+'\n thigh.rotation_euler.y=-s*.106\n')
exec(P[P.index("coll('08"):P.index("b.context.preferences")])
S.render.resolution_x=880;S.render.resolution_y=680;S.cycles.samples=3;S.cycles.max_bounces=3
for i,x in enumerate([(1,-30,8),(30,2,9)]):
 cam.location=x;aim(cam,(0,.4,2.28));cam.data.ortho_scale=7.0;S.render.filepath=str(cd/("legsR"+str(i)+".png"));b.ops.render.render(write_still=True)

