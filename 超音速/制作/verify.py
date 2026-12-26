import bpy,bmesh, math, sys
from pathlib import Path
from mathutils import Vector
B=Path(__file__).resolve().parent.parent
print("Loaded",bpy.context.scene.name)
assert len(bpy.data.scenes)==2, list(bpy.data.scenes.keys())
for sc in bpy.data.scenes:
    bpy.context.window.scene=sc
    vl=bpy.context.view_layer;vl.update()
    obs=[ob for ob in sc.objects if ob.type=='MESH' and not ob.users_collection[0].name.startswith('90')]
    print(sc.name,len(obs),len(sc.objects),sc.camera.name,[(c.name,len(c.objects)) for c in sc.collection.children])
    print('visible mesh count',sum(int(o.visible_get()) for o in obs))
    assert len(obs)>300 and all(o.visible_get() for o in obs)
    v=[o.matrix_world@Vector(p) for o in obs for p in o.bound_box]
    print('bounds:', [(round(min(a),3),round(max(a),3)) for a in zip(*v)])
    for ob in obs:
        assert len(ob.data.polygons)>0 and ob.parent and ob.data.materials[0]
        bm=bmesh.new();bm.from_mesh(ob.data)
        if any(not e.is_manifold for e in bm.edges):print('open',ob.name)
        if bm.calc_volume(signed=True)<0: print('inverted',ob.name)
        bm.free()
    if sc.name.startswith('02'):
        grip=next(o for o in sc.objects if '握柄中点' in o.name)
        print('grip',grip.matrix_world.translation,grip.parent.name)
        assert grip.parent.name.startswith('右 · 腕')
        assert any('金色嵌片' in o.name for o in obs)
        if 'gltf' in sys.argv:
            bpy.ops.object.select_all(action='DESELECT')
            for o in sc.objects:
                if not o.users_collection[0].name.startswith('90'):o.select_set(True)
            bpy.ops.export_scene.gltf(filepath=str(B/'超音速·持剑.glb'),export_format='GLB',use_selection=True,export_apply=True,export_animations=False,export_yup=True,export_cameras=False,export_lights=False,export_extras=False)
    else:assert all('剑身' not in o.name for o in obs)
print('scenes verified')

