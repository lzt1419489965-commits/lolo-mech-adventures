import bpy as b
from pathlib import Path
p=Path(__file__).resolve().parents[2]
for src,f in [(p/'精修版/拇指校正版/龙卷风·拇指校正版.blend',75),(p/'变形版/龙卷风·变形.blend',313)]:
 b.ops.wm.open_mainfile(filepath=str(src))
 s=b.context.scene;s.frame_set(f)
 for t in '左右':
  w=s.objects[t+'腕关节']
  for k in ['腕关节','拇指 · 对掌','食指1 · 屈伸','外指1 · 屈伸','旋翼刀']:
   a=s.objects[t+k];m=w.matrix_world.inverted()@a.matrix_world
   print(f,t+k,tuple(round(v,3) for v in m.translation),tuple(round(v,2) for v in m.to_quaternion()),tuple(round(v,2) for v in a.matrix_world.translation))
