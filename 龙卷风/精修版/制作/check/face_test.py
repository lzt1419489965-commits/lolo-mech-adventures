import os
P=os.path.abspath(os.path.dirname(__file__))
from pathlib import Path
base=(Path(P).parents[2]/'建模.py').read_text('utf-8')
headsrc=(Path(P).parent/'head.py').read_text('utf-8')
exec(base[:base.index("coll('02")]+'\n'+headsrc+'\n'+base[base.index("coll('08"):base.index('b.context.preferences.filepaths.save_version')])
S.render.resolution_x=640;S.render.resolution_y=560;S.cycles.samples=5;cam.data.ortho_scale=1.67
for name,loc in [('front',(0,-15,10.4)),('angled',(9,-12,10.2))]:
 cam.location=loc;aim(cam,(0,-.29,8.922))
 S.render.filepath=os.path.join(P,'face_'+name+'.png');b.ops.render.render(write_still=True)
