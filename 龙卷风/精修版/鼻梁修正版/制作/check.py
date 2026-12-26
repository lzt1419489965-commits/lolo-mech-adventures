from pathlib import Path
import bpy as b
def collect():
 g=b.data.objects["03 白色面甲"]
 h=b.data.objects["颈部旋转"]
 s=b.context.scene
 print("HEAD",s.frame_current,len(s.timeline_markers),[i.name for i in h.children],len(g.children),h['分件展开'])
 return {o.name:(tuple(o.matrix_local[i][j] for i in range(4) for j in range(4)),hash(tuple(tuple(v.co) for v in o.data.vertices)) if o.type=="MESH" else 0) for o in s.objects if o not in g.children}
x=collect()
b.ops.wm.open_mainfile(filepath=str(Path('龙卷风·鼻梁修正版.blend').resolve()))
y=collect()
print('Delta',[(k) for k in set(x)|set(y) if x.get(k)!=y.get(k)])
h=b.data.objects["颈部旋转"]
for val in (1.,0.):
 h['分件展开']=val; h.update_tag(); b.context.view_layer.update()
 print('SLIDER',val, [round(o.location.x,3) for o in h.children],all(f.driver.is_valid for o in h.children for f in o.animation_data.drivers))

