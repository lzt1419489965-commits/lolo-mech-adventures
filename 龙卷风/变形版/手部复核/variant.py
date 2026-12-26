from pathlib import Path
import bpy,sys,json
P=Path(__file__).resolve().parent
old=P.parents[1]/'精修版/拇指校正版/制作'
s=bpy.context.scene
def record():
 out={}
 for f in (1,135,140,172,221,313):
  s.frame_set(f)
  for t in '左右':
   for n in ('腕关节','旋翼刀','拇指 · 对掌','食指1 · 屈伸','外指1 · 屈伸'):
    a=s.objects[t+n];w=s.objects[t+'腕关节']
    out[str(f)+t+n]=[round(v,5) for row in (a.matrix_world if n in ['腕关节','旋翼刀'] else w.matrix_world.inverted()@a.matrix_world) for v in row]
 return out
before=record()
exec((old/'fix.py').read_text(encoding='utf-8-sig').split('s.frame_set(75)')[0])
after=record()
for k,v in before.items():
 if k.endswith(('腕关节','旋翼刀')): assert v==after[k]
 else: assert abs(after[k][3]+v[3])<.0001
(P/'核对.json').write_text(json.dumps([before,after],ensure_ascii=False),encoding='utf8')
s.frame_set(1)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(P/'龙卷风·拇指换边.blend'),compress=True)
root=s.objects['总控 · 龙卷风']
HERE=P
exec(('if True:'+ (P.parent/'animate.py').read_text(encoding='utf-8-sig').split('if "--glb" in sys.argv:')[1]).replace('龙卷风·变形.glb','龙卷风·拇指换边.glb'))
exec((P.parents[2]/'龙卷风出战/export.py').read_text(encoding='utf-8-sig'))
