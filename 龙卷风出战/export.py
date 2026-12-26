import bpy as b,json,struct,base64,sys
from collections import defaultdict
from pathlib import Path

from mathutils import Matrix, Vector

s=b.context.scene
transform='--transform' in sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else False
s.frame_set(s.frame_end if transform else 1)
dg=b.context.evaluated_depsgraph_get()
def v(q):return [q.x,q.z,-q.y]
def joint(o):
 while o and o.name not in parts:o=o.parent
 return o.name if o else None
parts={o.name:[v(o.matrix_world.translation),None,bytearray()] for o in s.objects if o.type=='EMPTY' and (
 o.get('游戏变形关节') if transform else
 o.name.startswith('总控') or o.name in ['腰轴','颈部旋转'] or o.name[1:] in ['肩关节','肘关节','腕关节','髋关节','膝关节','旋翼刀','风扇转轴']
)}
low=20
for o in s.objects:
 if o.type not in ['MESH','CURVE','FONT'] or o.hide_render or not joint(o):continue
 a=o.evaluated_get(dg);m=a.to_mesh()
 if not m:continue
 m.calc_loop_triangles();w=a.matrix_world;N=w.to_3x3().inverted_safe().transposed()
 vs=[v(w@p.co) for p in m.vertices];ns=[v((N@n.vector).normalized()) for n in m.corner_normals]
 if vs:low=min(low,min(p[1] for p in vs))
 colors=[]
 for t in m.materials:
  k=list(t.diffuse_color[:3])
  if t.use_nodes:
   bs=next((p for p in t.node_tree.nodes if p.type=='BSDF_PRINCIPLED'),None)
   if bs:k=bs.inputs['Base Color'].default_value[:3]
  colors.append([round(min(max(u,0),1)**.454545*255) for u in k])
 for f in m.loop_triangles:
  for i in (f.loops if w.to_3x3().determinant()>0 else reversed(f.loops)):
   parts[joint(o)][2].extend(struct.pack('<hhhbbbBBB',*[round(x*1800) for x in vs[m.loops[i].vertex_index]],*[round(x*127) for x in ns[i]],*(colors[f.material_index] if colors else [200]*3)))
 a.to_mesh_clear()
for n,g in parts.items():
 g[1]=joint(s.objects[n].parent);print(n,len(g[2])//36);g[2]=base64.b64encode(g[2]).decode()
print('base',low)
asset=[low,parts]
if transform:
 # Each packed mesh is in its pivot's world-aligned bind space. Convert the
 # evaluated Blender hierarchy to that same space before encoding local TRS.
 basis=Matrix(((1,0,0,0),(0,0,1,0),(0,-1,0,0),(0,0,0,1)))
 back=basis.inverted()
 bind={n:s.objects[n].matrix_world.inverted_safe() @ Matrix.Translation(s.objects[n].matrix_world.translation)
       for n in parts}
 samples=defaultdict(bytearray)
 prior={}
 for frame in range(s.frame_start,s.frame_end+1):
  s.frame_set(frame)
  world={n:basis @ s.objects[n].matrix_world @ bind[n] @ back for n in parts}
  for n,(_,parent,_) in parts.items():
   local=world[parent].inverted_safe() @ world[n] if parent else world[n]
   location,rotation,scale=local.decompose()
   if n in prior and rotation.dot(prior[n])<0:
    rotation.negate()
   prior[n]=rotation
   samples[n].extend(struct.pack('<10f',*location,rotation.x,rotation.y,rotation.z,rotation.w,*scale))
 asset.append({'fps':s.render.fps,'length':s.frame_end-s.frame_start+1,'tracks':{
  n:base64.b64encode(data).decode() for n,data in samples.items()
 }})
 out=Path(__file__).resolve().parent/'hero-transform.json'
else:
 out=Path('hero.json')
with out.open('w',encoding='utf-8') as handle:
 json.dump(asset,handle,ensure_ascii=False,separators=(',',':'))
