import bpy as b
from mathutils import Vector as V
S=b.context.scene
print(S.frame_current,S.camera.name,len(S.objects))
assert S.frame_current==75
for f in [1,45,75,110,140]:
 S.frame_set(f)
 print(f,S.camera.name)
 for tag in ("左","右"):
  blade=S.objects[tag+'旋翼刀']
  pos=blade.matrix_world.translation
  print(tag,tuple(round(t,4) for t in pos),tuple(round(t,4) for t in blade.matrix_local.col[0][:3]))
  if f<110:
   assert abs(blade.matrix_local.col[0].xyz.normalized().x)>.999
  else:assert abs(pos.y-2.213)<.005
  for digit in ('食指','中指','外指'):
   for k in '123':
    v=S.objects[tag+digit+k+' · 屈伸'].rotation_euler.x
    assert abs(v)<.15 if f==140 else abs(v)>1
print('OK')