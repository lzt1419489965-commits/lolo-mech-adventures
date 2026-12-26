import bpy as b,sys
from pathlib import Path
D=Path(__file__).resolve().parent
s=b.context.scene
groups=[]
for t,u in [('左','右'),('右','左')]:
 for k in ('拇指 · 对掌','食指1 · 屈伸','外指1 · 屈伸'):
  o=s.objects[t+k]
  groups.append((o,u,[o]+list(o.children_recursive)))
for o,u,ls in groups:
 o.parent=s.objects[u+'腕关节']
 c=b.data.collections['09 '+u+'手 · 三指与拇指']
 for item in ls:
  item.users_collection[0].objects.unlink(item)
  c.objects.link(item)
  item.name='TEMP'+item.name
  if item.animation_data:item.animation_data.action.name='TMP'+item.animation_data.action.name
for o,u,ls in groups:
 for item in ls:
  item.name=u+item.name[5:]
  if item.animation_data:item.animation_data.action.name=item.name+'Action'
s.frame_set(75)
b.context.view_layer.update()
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(D.parent/'龙卷风·拇指校正版.blend' if 'final' in sys.argv else D/'trial.blend'),compress=True,copy=True)
