def setup():
    sc.name='01 ｜ 超音速 · 标准站姿'
    sc.render.engine='CYCLES'
    sc.cycles.samples=15
    sc.cycles.use_denoising=True
    sc.cycles.max_bounces=5
    sc.cycles.diffuse_bounces=2
    sc.cycles.glossy_bounces=3
    sc.cycles.sample_clamp_indirect=3.0
    sc.cycles.use_adaptive_sampling=True
    sc.cycles.adaptive_threshold=.068
    sc.cycles.device='CPU'
    if 'gpu' in args:
        try:
            cp=bpy.context.preferences.addons['cycles'].preferences
            cp.compute_device_type='CUDA';cp.refresh_devices()
            for d in cp.devices:
                d.use=d.type=='CUDA'
                if d.use:sc.cycles.device='GPU'
        except Exception as err:print(err)
    sc.world.use_nodes=True
    bg=sc.world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value=(.64,.72,.89,1);bg.inputs[1].default_value=.42
    sc.render.film_transparent=False
    sc.view_settings.view_transform='Khronos PBR Neutral'
    sc.view_settings.exposure=-.403
    rig=group('静物棚',studio)
    # Soft, seamless curved backdrop for both front and rear lenses.
    profile=[(-.009,-41.0),(-.009,6.9)]
    for j in range(1,16):
        a=pi*j/30
        profile.append((-.009+6*(1-cos(a)),6.9+6*sin(a)))
    profile.append((25,12.9))
    ring=[[(-52,r,z),(52,r,z)] for z,r in profile]
    f=[(j*2,j*2+1,j*2+3,j*2+2) for j in range(len(ring)-1)]
    o=mesh(rig,'无缝背景纸',[v for q in ring for v in q],f,'ground',0,True)
    o.visible_shadow=False
    def soft(n,p,at,pow,size,color,sy=None):
        l=bpy.data.lights.new(n,'AREA');l.shape='RECTANGLE' if sy else 'DISK'
        l.size=size;l.energy=pow;l.color=color
        if sy:l.size_y=sy
        ob=bpy.data.objects.new(n,l);studio.objects.link(ob)
        ob.location=p;aim(ob,at)
    soft('主光 · 柔光箱',(-5.6,-6.6,12.8),(0,0,5.1),1070,5.8,(1,.93,.848),4.5)
    soft('柔光 · 右前',(6.78,-4.26,8.06),(0,0,4.95),610,3.1,(.88,.933,1),6.5)
    soft('顶光 · 银边',(-2.8,4.58,12.47),(0,.38,5.58),1368,4.5,(.83,.933,1),2.65)
    soft('轮廓 · 冷蓝',(6.75,3.32,6.18),(0,.21,4.2),802,2.21,(.403,.681,1),5.65)
    soft('眼神光',(-.6,-8.3,5.1),(0,0,5.12),132,4.18,(1,.985,.935),1.13)
    studio.hide_viewport=True
    for ab in bpy.data.screens:
        for a in ab.areas:
            if a.type=='VIEW_3D':
                s=a.spaces.active
                s.overlay.show_overlays=False
                s.clip_start=.015;s.clip_end=900
                s.shading.type='SOLID';s.shading.light='STUDIO';s.shading.studio_light='paint.sl';s.shading.color_type='MATERIAL'
                s.shading.show_cavity=True;s.shading.cavity_type='BOTH';s.shading.cavity_ridge_factor=.45;s.shading.cavity_valley_factor=.52
                s.shading.show_specular_highlight=True
                s.shading.background_type='VIEWPORT';s.shading.background_color=(.123,.163,.215)
                rv=s.region_3d;rv.view_perspective='ORTHO';rv.view_distance=14.65;rv.view_location=(0,.08,4.64)
                rv.view_rotation=Vector((-.082,1,-.085)).to_track_quat('-Z','Y')
    shot(0,8.15,11.26,(0,.08,4.484),30,False,1960,1860)
def with_sword():
    alt=sword.posed(sc,root,blade)
    alt.camera.location=(12.28,-36.7,11.36)
    aim(alt.camera,(-.16,-.15,6.669))
    alt.camera.data.lens=36*39/15.82
    alt.render.resolution_x=1560;alt.render.resolution_y=1940
    return alt
def alt_img(s,path):
    s.render.filepath=str(path)
    s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB'
    bpy.ops.render.render(write_still=True,scene=s.name)
setup()
pose=with_sword()
pose.use_fake_user=True
sc.use_fake_user=True
print('Created',[(s.name,s.users) for s in bpy.data.scenes],flush=True)
# Keep the accessory exclusively in scene 02.
for ob in list(bladeco.objects):
    bpy.data.objects.remove(ob,do_unlink=True)
bpy.data.collections.remove(bladeco,do_unlink=True)
for ob in sc.objects:
    if '腕轴' in ob.name:
        ob.rotation_euler.z=.358 if ob.name.startswith('右') else -.358
for ob in pose.objects:
    if '腕轴' in ob.name and ob.name.startswith('左'):
        ob.rotation_euler.z=-.358
for scene in [sc,pose]:
    for o in scene.objects:
        if '翼 · 主轴' in o.name:
            o.scale=(.971,1.0,.982)
        elif o.name.startswith('头部 · 转轴'):
            o.scale=(.985,.996,.965)
            o.location.z-=.013
        elif o.name.startswith('躯干 · 胸甲'):
            o.scale.z=.994
    scene.view_layers[0].update()
if 'draft' in args:
    studio.hide_render=True
    for sub in pose.collection.children:
        if sub.name.startswith('90'): sub.hide_render=True
    draft()
    pose.render.engine='BLENDER_WORKBENCH';pose.display.shading.color_type='MATERIAL';pose.display.shading.light='STUDIO';pose.display.shading.studio_light='paint.sl'
    pose.view_settings.view_transform='Standard'
    pose.render.resolution_percentage=58
    alt_img(pose,D/'grip.png')
    shot(0,9.25,11.13,(0,.08,4.49),30,False,1120,1060)
    render(D/'front2.png')
elif 'light' in args:
    sc.render.resolution_percentage=54;sc.cycles.samples=5
    render(D/'light.png')
elif 'export' in args:
    save()
elif 'photos' in args:
    for name,a in [('正面',(0,8.15,11.26,(0,.08,4.484),30,False,1960,1860)),('斜前',(28,10,11.64,(0,.27,4.437),31,False,1940,1910)),('背面',(194,10,11.77,(0,.76,4.62),32,False,1820,1750)),('头胸特写',(-15,13,4.16,(0,-.18,6.713),13,False,1730,1430))]:
        if name in args:continue
        bpy.data.objects['静物棚'].rotation_euler.z=radians(a[0]);shot(*a);render(B/'预览'/(name+'.png'))
    alt_img(pose,B/'预览'/'持剑.png')

