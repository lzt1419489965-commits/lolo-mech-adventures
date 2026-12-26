import bpy,sys,os,pathlib,math
from mathutils import Vector
p=pathlib.Path(__file__).resolve().parent
sys.path.insert(0,str(p))
import legs
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
colors={'blue':'1143cf','white':'F7F7F4','orange':'ffa120','gold':'FFD617','steel':'545974','silver':'adb2b8','gray':'89909a','dark':'202338','black':'080D1A','cyan':'158ECC'}
M={}
for k,h in colors.items():
    m=bpy.data.materials.new(k)
    m.diffuse_color=[(int(h[i:i+2],16)/255)**2.2 for i in [0,2,4]]+[1]
    M[k]=m
legs.build(None,M)
print('total polys',sum(sum(len(f.vertices)-2 for f in o.data.polygons) for o in s.objects if o.type=='MESH'))
import bmesh
from mathutils.bvhtree import BVHTree
for o in s.objects:
    if o.type!='MESH' or '左' not in o.name:continue
    bm=bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    bm.faces.ensure_lookup_table()
    bvh=BVHTree.FromBMesh(bm)
    overlaps=[(i,j) for i,j in bvh.overlap(bvh) if i<j and not set(bm.faces[i].verts)&set(bm.faces[j].verts)]
    if overlaps or bm.calc_volume(signed=True)<=0 or any(not e.is_manifold for e in bm.edges):
        print(o.name,len(overlaps),round(bm.calc_volume(signed=True),8),sum(not e.is_manifold for e in bm.edges))
    bm.free()
s.render.engine='BLENDER_WORKBENCH' 
sh=s.display.shading
sh.light='STUDIO'
sh.color_type='MATERIAL'
sh.show_cavity=True
sh.cavity_type='BOTH'
sh.cavity_ridge_factor=.7
sh.show_specular_highlight=True
sh.studio_light='paint.sl'
s.display.render_aa='5'
s.view_settings.view_transform='Standard'
s.world=bpy.data.worlds.new('BG')
s.world.color=(.29,.35,.40)
cam=bpy.data.cameras.new('test')
c=bpy.data.objects.new('cam',cam)
s.collection.objects.link(c)
cam.type='ORTHO'
s.camera=c
for idx,a in enumerate([0,.88,2.57,1.57]):
    t=Vector((0,0,2.66))
    v=Vector((math.sin(a),-math.cos(a),(.077,.23,.2,.04)[idx]))
    c.location=t+v*16
    c.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler()
    cam.ortho_scale=5.9
    s.render.resolution_x=s.render.resolution_y=1024
    s.render.filepath=str(p/f'legs{idx}.png')
    bpy.ops.render.render(write_still=True)
