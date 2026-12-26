import bpy as b
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector
S=b.context.scene
print(len(S.objects),len(b.data.meshes),len(b.data.materials),len(b.data.collections),S.frame_current,[(m.name,m.frame,m.camera.name if m.camera else '无') for m in S.timeline_markers])
print("Active", S.camera.name, "view",[(a.spaces.active.region_3d.view_perspective,a.spaces.active.camera.name if a.spaces.active.camera else None) for a in b.context.screen.areas if a.type=='VIEW_3D'])
for f in [75,1,45,110,75]:
 S.frame_set(f);b.context.view_layer.update()
 floor=S.objects['弧形无缝影棚']
 print(f,'camera',S.camera.name,tuple(round(a,2) for a in S.camera.location),S.camera.data.lens,'floor',tuple(round(a,2) for a in floor.location),round(floor.rotation_euler.z,2),'blades',tuple(tuple(round(p,3) for p in S.objects[t+'旋翼刀'].matrix_world.translation) for t in ['左','右']))
 proj=S.camera.calc_matrix_camera(b.context.evaluated_depsgraph_get(),x=S.render.resolution_x,y=S.render.resolution_y)@S.camera.matrix_world.inverted()
 onscreen=[]
 for ob in S.objects:
  if ob.type!='MESH' or ob==floor:continue
  mvp=proj@ob.matrix_world
  for v in ob.data.vertices:
   p=mvp@v.co.to_4d()
   onscreen.append((p.x/p.w*.5+.5,p.y/p.w*.5+.5))
 print('bounds', [(round(min(a),4),round(max(a),4)) for a in zip(*onscreen)])
 assert all(0<min(a)<max(a)<1 for a in zip(*onscreen))
 assert S.camera==next(m.camera for m in S.timeline_markers if m.frame==f)
 assert abs(floor.rotation_euler.z - __import__('math').atan2(S.camera.location.x,-S.camera.location.y))<.0001
assert not b.data.libraries
assert len([ob for ob in S.objects if ob.name.startswith('六联弹头')])==12
assert len([ob for ob in S.objects if ob.name.startswith('五叶扭转叶片')])==10
assert len([ob for ob in S.objects if ob.name.startswith('上侧舷窗') or ob.name.startswith('下侧舷窗')])==4
print('all checks passed')
