"""Build the 6–19 second helicopter-to-robot shot on the project's model."""
import math
from pathlib import Path
import sys

import bpy
from mathutils import Euler, Matrix, Quaternion, Vector


HERE = Path(__file__).resolve().parent
SOURCE = HERE.parent / "精修版" / "拇指校正版" / "龙卷风·拇指校正版.blend"
FPS = 24
LAST_FRAME = 13 * FPS + 1
bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
scene = bpy.context.scene
scene.frame_set(1)
objects = scene.objects
root = objects["总控 · 龙卷风"]
waist = objects["腰轴"]
neck = objects["颈部旋转"]
chassis = objects["座舱总成"]
V = Vector


def curve(t, a, b):
    f = min(1.0, max(0.0, (t - a) / (b - a)))
    return f * f * (3.0 - 2.0 * f)


def rotation(x=0, y=0, z=0):
    return Euler(tuple(math.radians(a) for a in (x, y, z)), "XYZ").to_quaternion()


def pivot(name, parent, position, collection):
    node = bpy.data.objects.new(name, None)
    collection.objects.link(node)
    node.parent = parent
    node.location = position
    node.empty_display_type = "PLAIN_AXES"
    node.empty_display_size = 0.16
    return node


def reparent(obj, parent):
    matrix = obj.matrix_world.copy()
    obj.parent = parent
    obj.matrix_world = matrix


cockpit = pivot("座舱翻转轴", waist, (0, -0.03, 1.34), chassis.users_collection[0])
bpy.context.view_layer.update()
for part in list(chassis.children):
    if part.name.startswith(("上侧舷窗", "下侧舷窗", "前舱下护板", "正面挡风玻璃",
                             "直升机座舱壳", "红色胸徽", "舱体刻字", "前舱玻璃")):
        reparent(part, cockpit)


def make_bay_door(side, sign, shin):
    collection = shin.users_collection[0]
    hinge = pivot(side + "起落架舱盖轴", shin, (0, -.97, -1.12), collection)
    outline = [(-.243, .01), (.043, .01), (.158, -1.30), (.13, -1.33),
               (-.38, -1.33), (-.416, -1.29)]
    verts = [(sign*x, y + .108*z, z) for y in (-.032, .032) for x, z in outline]
    n = len(outline)
    faces = [tuple(range(n)), tuple(range(2*n-1, n-1, -1))]
    faces += [(i, i+n, (i+1) % n+n, (i+1) % n) for i in range(n)]
    if sign > 0:
        faces = [tuple(reversed(face)) for face in faces]
    mesh = bpy.data.meshes.new(side + "起落架舱盖")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    orange = objects[side + "胫部总成"].children[0].active_material
    if orange:
        mesh.materials.append(orange)
    cover = bpy.data.objects.new(mesh.name, mesh)
    collection.objects.link(cover)
    cover.parent = hinge
    bevel = cover.modifiers.new("舱盖圆边", "BEVEL")
    bevel.width = .035
    bevel.segments = 3
    cover.modifiers.new("舱盖法线", "WEIGHTED_NORMAL")
    return hinge


def setup_side(side, sign):
    suffixes = {
        "shoulder": "肩关节", "elbow": "肘关节", "wrist": "腕关节",
        "wing": "机翼折轴", "pod": "肩炮俯仰", "blade": "旋翼刀",
        "hip": "髋关节", "knee": "膝关节", "skid": "滑橇转轴",
        "gear": "起落架收放轴", "tail": "尾部风扇座", "fan": "风扇转轴",
    }
    parts = {key: objects[side + suffix] for key, suffix in suffixes.items()}
    parts["door"] = make_bay_door(side, sign, objects[side + "胫部总成"])
    parts["fingers"] = [
        part for part in parts["wrist"].children_recursive
        if part.type == "EMPTY" and ("屈伸" in part.name or "拇指" in part.name)
    ]
    parts["sign"] = sign
    return parts


sides = [setup_side("右", -1), setup_side("左", 1)]
animated = [root, waist, neck, cockpit]
for side in sides:
    animated.extend(value for value in side.values() if isinstance(value, bpy.types.Object))
    animated.extend(side["fingers"])

scene.frame_set(140)
open_fingers = {
    finger: finger.rotation_quaternion.copy()
    for side in sides for finger in side["fingers"]
}
scene.frame_set(1)
neutral = {}
for obj in animated:
    q = obj.rotation_quaternion.copy() if obj.rotation_mode == "QUATERNION" else obj.rotation_euler.to_quaternion()
    neutral[obj] = obj.location.copy(), q, obj.scale.copy()
    obj.animation_data_clear()
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = q
    obj["游戏变形关节"] = True


def pose(obj, location=None, quat=None):
    base_location, base_quat, _ = neutral[obj]
    obj.location = base_location if location is None else location
    obj.rotation_quaternion = base_quat if quat is None else quat


def offset(obj, location=(0, 0, 0), x=0, y=0, z=0):
    base_location, base_quat, _ = neutral[obj]
    pose(obj, base_location + V(location), base_quat @ rotation(x, y, z))


def aim_down(direction, roll=0):
    return V((0, 0, -1)).rotation_difference(direction.normalized()) @ rotation(z=roll)


def solve_arm(side, target, hand_direction, roll, reach):
    shoulder, elbow, wrist = (side[key] for key in ("shoulder", "elbow", "wrist"))
    s = side["sign"]
    start = shoulder.location.copy()
    upper, lower = neutral[elbow][0].length, neutral[wrist][0].length
    line = target - start
    distance = min(line.length, upper + lower - .015)
    axis = line.normalized()
    outward = V((s, -.55, -.35))
    pole = (outward - outward.dot(axis) * axis).normalized()
    projection = (upper**2 + distance**2 - lower**2) / (2 * distance)
    elbow_pos = start + projection * axis + math.sqrt(max(0, upper**2 - projection**2)) * pole
    end = start + axis * distance
    arm_q = aim_down(elbow_pos - start, -12*s)
    fore_q = aim_down(end - elbow_pos, 14*s)
    hand_q = aim_down(hand_direction, roll)
    shoulder.rotation_quaternion = shoulder.rotation_quaternion.slerp(arm_q, reach)
    elbow.rotation_quaternion = elbow.rotation_quaternion.slerp(arm_q.inverted() @ fore_q, reach)
    wrist.rotation_quaternion = wrist.rotation_quaternion.slerp(fore_q.inverted() @ hand_q, reach)


HUB = V((0, 2.28, 2.26))


def rotor_angle(t):
    rate = 14 * math.pi / 2.44
    spin = min(t, 2.76)
    if spin <= 2.12:
        return spin * rate
    u = (spin - 2.12) / .64
    return rate * (2.12 + .64 * (u - u*u/2))


def model_pose(t):
    unfold = curve(t, 1.19, 1.78)
    touchdown = curve(t, 9.68, 11.0)
    release = curve(t, 6.70, 7.18)
    finish = curve(t, 11.9, 13)
    strike = curve(t, 9.21, 10.98)
    flair = math.sin(math.pi * curve(t, 8.52, 10.36))
    pitch = 79 * (1 - curve(t, .78, 1.68)) + 27 * (strike - touchdown)
    lift = 3.7 * (1 - touchdown) + 1.15 * flair
    spin = -720 * curve(t, 10.40, 12.26)
    pose(root, V((0, 4.22*math.sin(math.radians(pitch)),
                  lift + 4.22*(1-math.cos(math.radians(pitch))))), rotation(pitch) @ rotation(z=spin))
    offset(waist, x=8*flair - 13*(strike - finish), y=9*flair)
    chest = curve(t, 3.78, 4.36)
    offset(cockpit, (0, .27*(1-chest), .4*(1-chest)), x=63*(1-chest))
    head_out = curve(t, 7.34, 8.07)
    offset(neck, (0, .34*(1-head_out), -1.02*(1-head_out)),
           x=65*(1-head_out) - 13*flair)

    rotor_q = Quaternion((0, 1, 0), rotor_angle(t))
    for side in sides:
        s = side["sign"]
        leg_shift = 1 - unfold
        hip, knee, skid, gear, tail, fan, door = (
            side[key] for key in ("hip", "knee", "skid", "gear", "tail", "fan", "door")
        )
        bracing = curve(t, 9.65, 11.0) - curve(t, 12.05, 13)
        offset(hip, (-s*.19*leg_shift, .40*leg_shift, .43*leg_shift),
               x=-62*leg_shift + bracing*(-19 if s < 0 else 17), y=s*8*bracing)
        offset(knee, x=76*leg_shift + 21*bracing)
        offset(skid, x=-14*leg_shift)
        offset(tail, x=-13*leg_shift, y=s*10*leg_shift)
        offset(fan, x=math.degrees(t * 8 * s) * (1 - curve(t, 1.1, 2.0)))
        retract = curve(t, .19 + .11*(s > 0), .75 + .11*(s > 0))
        close = curve(t, .55 + .10*(s > 0), 1.05 + .10*(s > 0))
        offset(gear, (0, .065*retract, .06*retract), x=68*retract)
        offset(door, x=-94*(1-close))

        shoulder, elbow, wrist, wing, pod, blade = (
            side[key] for key in ("shoulder", "elbow", "wrist", "wing", "pod", "blade")
        )
        shoulder_open = curve(t, 2.57, 3.04)
        hands = curve(t, 4.68 + .08*(s < 0), 5.41 + .08*(s < 0))
        palm = curve(t, 5.10, 5.52) - curve(t, 6.04, 6.59)
        grip = curve(t, 5.68, 6.67) - curve(t, 7.26, 7.92)
        salute = (curve(t, 7.56, 8.72) - curve(t, 9.42, 10.1)) * (1 if s < 0 else .39)
        sweep = strike - curve(t, 11.59, 12.98)
        offset(shoulder, (-s*.44*(1-shoulder_open), .28*(1-shoulder_open), 0),
               x=14*(1-shoulder_open) - 46*salute - 48*sweep, y=-s*(17*shoulder_open + 18*sweep))
        offset(elbow, x=-42*hands*(1-grip)*(1-finish) - 62*salute + 17*sweep)
        offset(wrist, (0, 0, .97*(1-hands)), x=-14*palm, z=18*s*palm)
        offset(wing, x=78*(1-shoulder_open), y=s*(27*(1-shoulder_open) - 18*salute))
        offset(pod, x=-85*(1-curve(t, 7.75, 8.56)), z=8*s*(1-shoulder_open))
        for finger in side["fingers"]:
            pose(finger, quat=neutral[finger][1].slerp(open_fingers[finger], palm))

        blade_spread = .58 + .09*release
        dock_grip = HUB + rotor_q @ V((s * blade_spread, 0, 0))
        hand_direction = V((-s*.20, .92, .36))
        hand_q = aim_down(hand_direction, -s*100)
        blade_handle = neutral[blade][0]
        wrist_target = dock_grip - hand_q @ blade_handle
        solve_arm(side, wrist_target, hand_direction, -s*100, grip)
        bpy.context.view_layer.update()
        # The same blade leaves the hub and stays with the hand during the strike.
        target = waist.matrix_world @ dock_grip
        mounted_q = waist.matrix_world.to_quaternion() @ rotor_q
        hand_world = wrist.matrix_world
        hand_target = hand_world @ blade_handle
        hand_rotation = hand_world.to_quaternion() @ neutral[blade][1]
        local = hand_world.inverted()
        pose(blade, local @ target.lerp(hand_target, release),
             hand_world.to_quaternion().inverted() @ mounted_q.slerp(hand_rotation, release))


scene.frame_start = 1
scene.frame_end = LAST_FRAME
scene.render.fps = FPS
scene.render.fps_base = 1.0
scene.name = "龙卷风 · 直升机变形"
scene.timeline_markers.clear()
for seconds, name in (
    (0, "06.00 起落架外露"), (.2, "06.20 收轮"), (1.21, "07.21 下放双腿"),
    (2.55, "08.55 机翼与侧舱翻开"), (3.78, "09.78 座舱翻转"),
    (4.68, "10.68 手掌伸出"), (5.68, "11.68 伸手抓旋翼"), (6.70, "12.70 双刀脱离"),
    (7.34, "13.34 头部升出"), (8.56, "14.56 机甲锁定"),
    (9.65, "15.65 举刀俯冲"), (10.40, "16.40 旋斩"), (13, "19.00 收势"),
):
    scene.timeline_markers.new(name, frame=1 + round(seconds * FPS))

previous = {}
for frame in range(1, LAST_FRAME + 1):
    model_pose((frame-1)/FPS)
    for obj in animated:
        quat = obj.rotation_quaternion.copy()
        if obj in previous and quat.dot(previous[obj]) < 0:
            quat.negate()
            obj.rotation_quaternion = quat
        previous[obj] = quat
        obj.keyframe_insert("location", frame=frame, group="机械变形")
        obj.keyframe_insert("rotation_quaternion", frame=frame, group="机械变形")
for obj in animated:
    for layer in obj.animation_data.action.layers:
        for strip in layer.strips:
            for channel in strip.channelbags:
                for fcurve in channel.fcurves:
                    for key in fcurve.keyframe_points:
                        key.interpolation = "LINEAR"

for obj in bpy.data.objects:
    if obj.type == "MESH" and "影棚" in obj.name:
        obj.animation_data_clear()
        obj.hide_render = True
        obj.hide_set(True)

bpy.ops.mesh.primitive_plane_add(size=100, location=(0, 0, -.82))
floor = bpy.context.object
floor.name = "变形预览地面"
floor.data.materials.append(bpy.data.materials["暖灰 · 无缝纸"])

camera = scene.camera
camera.location = (18, -28, 16)
camera.rotation_euler = (V((0, 0, 6.5)) - camera.location).to_track_quat("-Z", "Y").to_euler()
camera.data.type = "ORTHO"
camera.data.ortho_scale = 18
scene.render.resolution_x = 1440
scene.render.resolution_y = 900
scene.render.resolution_percentage = 100
scene["参考片段"] = "BV1Vu411w78N  00:06.000–00:19.000"
scene["时间映射"] = "原片时间 = 6 + (Blender 帧 - 1) / 24"
scene.frame_set(1)
for obj in bpy.context.view_layer.objects:
    obj.select_set(False)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == "VIEW_3D":
            area.spaces.active.region_3d.view_perspective = "CAMERA"
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(HERE / "龙卷风·变形.blend"), compress=True)

if "--glb" in sys.argv:
    model = {root, *root.children_recursive}
    for obj in bpy.context.view_layer.objects:
        obj.select_set(obj in model)
    bpy.ops.export_scene.gltf(
        filepath=str(HERE / "龙卷风·变形.glb"),
        use_selection=True,
        export_format="GLB",
        export_animation_mode="SCENE",
        export_anim_scene_split_object=False,
        export_anim_slide_to_zero=True,
        export_yup=True,
        export_cameras=False,
        export_lights=False,
    )
