from pathlib import Path
exec(Path('view.py').read_text(encoding='utf8').split("for f in (75")[0])
for t in [1.,0.,.5]:
 h['分件展开']=t
 h.update_tag(refresh={'OBJECT'})
 S.frame_set(int(t)+1)
 b.context.view_layer.update()
 g=h.children[0]
 print('DATA',h['分件展开'],g.name,g.location,g.evaluated_get(b.context.evaluated_depsgraph_get()).location, [(f.driver.is_valid, f.driver.expression,f.driver.variables[0].targets[0].data_path) for f in g.animation_data.drivers])
