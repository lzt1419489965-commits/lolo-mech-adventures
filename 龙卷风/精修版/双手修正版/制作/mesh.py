import bpy as b,bmesh
s=b.context.scene
print('scene',s.name,s.frame_current,s.camera.name,s.render.resolution_x,s.render.resolution_y,s.render.resolution_percentage)
print('W',b.context.window.workspace.name)
for a in b.context.screen.areas:
 if a.type=='VIEW_3D':
  print('viewport',a.spaces.active.region_3d.view_perspective,a.spaces.active.region_3d.view_camera_zoom,a.spaces.active.shading.type,a.spaces.active.overlay.show_overlays)
print([o.name for o in b.data.collections])
print('texts',[x.name for x in b.data.texts])
dg=b.context.evaluated_depsgraph_get()
for t in '左右':
 for o in b.data.collections['09 '+t+'手 · 三指与拇指'].objects:
  if o.type!='MESH':continue
  m=bmesh.new();m.from_mesh(o.data)
  d=min(e.calc_length() for e in m.edges);bad=sum(not e.is_manifold for e in m.edges)
  m.free()
  v=o.evaluated_get(dg);m=bmesh.new();m.from_mesh(v.data)
  ev=sum(not e.is_manifold for e in m.edges)
  if bad+ev or t=='左' and ('食指' in o.name or '拇指' in o.name):
   print(o.name,len(o.data.vertices),len(m.verts),round(d,5),bad,ev)
  m.free()
