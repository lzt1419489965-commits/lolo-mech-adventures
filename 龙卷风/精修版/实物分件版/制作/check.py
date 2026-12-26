import bpy as b
s=b.context.scene;h=b.data.objects['颈部旋转']
print('START',s.frame_current,b.context.view_layer.objects.active.name,h['分件展开'],[(m.name,m.frame) for m in s.timeline_markers])
for x in [0.,1.,.5,0.]:
 h['分件展开']=x;h.update_tag();b.context.view_layer.update()
 print('STATE',x,[round(o.location.x,3) for o in h.children],all(f.driver.is_valid for o in h.children for f in o.animation_data.drivers))
