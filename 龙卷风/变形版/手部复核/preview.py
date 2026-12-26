import bpy as b,sys
from pathlib import Path
P=Path(__file__).resolve().parent
src=(P.parents[1]/'精修版/拇指校正版/制作/render.py').read_text(encoding='utf-8-sig')
src=src.replace('S.frame_set(f);S.camera=cam','''S.frame_set(140 if f==140 else 313);S.camera=cam
  w=S.objects[t+'腕关节']
  keep=set(w.children_recursive)
  if f==140:keep.difference_update(S.objects[t+'旋翼刀'].children_recursive)
  for mesh in S.objects:
   if mesh.type in ('MESH','CURVE','FONT'):mesh.hide_render=mesh not in keep''').replace("S.cycles.samples=4 if fina else 3","S.render.engine='CYCLES';S.cycles.samples=5").replace("S.render.resolution_percentage=100","S.render.resolution_percentage=100;S.render.film_transparent=False")
for model,tag in [(P/'龙卷风·拇指换边.blend','new')]:
 b.ops.wm.open_mainfile(filepath=str(model))
 sys.argv=['--',tag,'final','Rgrip','Lgrip','Ropen','Lopen']
 exec(src,dict(__file__=__file__))

