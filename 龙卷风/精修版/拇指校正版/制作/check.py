import bpy as b
s=b.context.scene
assert s.frame_current==75
for t,j in [('左',1),('右',-1)]:
 p=s.objects[t+'拇指 · 对掌']
 assert p.parent==s.objects[t+'腕关节'] and p.location.x*j>0
 print(t,p.location.x,len(p.children_recursive))
 for o in [p]+list(p.children_recursive):
  assert o.name.startswith(t) and o.users_collection[0].name.startswith('09 '+t)
 assert s.objects[t+'食指1 · 屈伸'].location.x*j>0
 print(p.animation_data.action.name)
assert not any(o.name.startswith('TEMP') for o in s.objects)
