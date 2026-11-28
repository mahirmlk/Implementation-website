"""Convert the user-supplied Sketchfab Blender 3.6 model without remodelling it.
Run with Blender 4.2+ in background mode. The pose is an authored first pass;
review the hand silhouette before publishing.
"""
import argparse
import math
import re
import sys
import tempfile
import zipfile
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

parser = argparse.ArgumentParser()
parser.add_argument("archive", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
archive, output = args.archive.resolve(), args.output.resolve()

def key_pose(rig, frame):
    # Do not call frame_set here: the existing action would reset the authored pose.
    for bone in rig.pose.bones:
        bone.keyframe_insert(data_path="location", frame=frame, group=bone.name)
        bone.keyframe_insert(data_path="rotation_quaternion", frame=frame, group=bone.name)
        bone.keyframe_insert(data_path="scale", frame=frame, group=bone.name)

def aim(bone, direction):
    """Rotate a bone in armature space while preserving its position and length."""
    bpy.context.view_layer.update()
    current = bone.matrix.copy()
    v = current.to_3x3() @ Vector((0, 1, 0))
    rotation = v.normalized().rotation_difference(Vector(direction).normalized())
    target = rotation.to_matrix().to_4x4() @ current
    target.translation = current.translation
    bone.matrix = target
    bpy.context.view_layer.update()

def chain(bones, prefix, direction):
    for index in (1, 2, 3):
        aim(bones[f"{prefix}.{index:02d}.R"], direction)

with tempfile.TemporaryDirectory(prefix="gojo-source-") as directory:
    folder = Path(directory)
    with zipfile.ZipFile(archive) as z:
        sources = [n for n in z.namelist() if n.lower().endswith(".blend")]
        if len(sources) != 1:
            raise RuntimeError("Expected exactly one Blender source in the archive")
        for name in z.namelist():
            target = (folder / name).resolve()
            if not target.is_relative_to(folder):
                raise RuntimeError("Unsafe archive path")
        z.extractall(folder)
    bpy.ops.wm.open_mainfile(filepath=str(folder / sources[0]), load_ui=False, use_scripts=False)
    rig = bpy.data.objects.get("Satoru Gojo Rig")
    if rig is None or rig.type != "ARMATURE":
        raise RuntimeError("Expected the uploaded Satoru Gojo Rig")
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH" and any(m.type == "ARMATURE" and m.object == rig for m in o.modifiers)]
    if not meshes:
        raise RuntimeError("No meshes bound to the source rig")
    print("Source meshes:", [o.name for o in meshes])
    # The original ZIP has three externally supplied hair maps. Other source
    # textures may be packed or generated; preserve those rather than replacing them.
    relink = {"hair": "gojo_hair.png", "backhair": "gojo_back_hair.png", "sideburns": "gojo_sideburns.png"}
    for image in bpy.data.images:
        if image.packed_file or image.source != "FILE":
            continue
        normalized = re.sub(r"[^a-z]", "", image.name.lower())
        if normalized in relink:
            match = folder / "textures" / relink[normalized]
            if match.is_file():
                image.filepath = str(match)
                image.reload()
                image.pack()
                continue
        if image.filepath and Path(bpy.path.abspath(image.filepath)).is_file():
            image.pack()
        elif image.filepath:
            raise RuntimeError("Missing external texture: " + image.name + " / " + image.filepath)

    bones = rig.pose.bones
    required = ["upper_arm.R", "forearm.R", "hand.R"] + [f"{f}.{i:02d}.R" for f in ("f_index", "f_middle", "f_ring", "f_pinky", "thumb") for i in (1,2,3)]
    missing = [name for name in required if name not in bones]
    if missing:
        raise RuntimeError("Source rig missing bones: " + ", ".join(missing))

    # Capture the artist's saved pose, including the left arm and legs. No new mesh
    # or material is created. Convert rotation representations without changing pose.
    bpy.context.view_layer.update()
    saved = {b.name: b.matrix_basis.copy() for b in bones}
    rig.animation_data_clear()
    for b in bones:
        b.rotation_mode = "QUATERNION"
        b.matrix_basis = saved[b.name]
    scene = bpy.context.scene
    scene.render.fps = 30
    scene.frame_start, scene.frame_end = 1, 75
    key_pose(rig, 1)
    scene.frame_set(54)

    # Source rig coordinates: +Z up, -Y toward camera, character right is -X.
    # Keep elbow near the torso; bring wrist to face height. Pose is approximate
    # until the source skin deformation can be reviewed in Blender.
    aim(bones["upper_arm.R"], (-0.30, -0.39, -0.87))
    aim(bones["forearm.R"], (0.20, -0.49, 0.85))
    aim(bones["hand.R"], (0.04, -0.10, 1.0))
    # Establish palm facing forward: local cross-palm direction should lie
    # approximately along X; twist only about the hand's longitudinal axis.
    hand = bones["hand.R"]
    axis = (hand.matrix.to_3x3() @ Vector((0, 1, 0))).normalized()
    cross = bones["f_index.01.R"].head - bones["f_pinky.01.R"].head
    projected = cross - axis * cross.dot(axis)
    desired = Vector((-1, 0, 0)); desired -= axis * desired.dot(axis)
    if projected.length > 1e-5 and desired.length > 1e-5:
        projected.normalize(); desired.normalize()
        twist = math.atan2(axis.dot(projected.cross(desired)), projected.dot(desired))
        matrix = hand.matrix.copy()
        target = Matrix.Rotation(twist, 4, axis) @ matrix
        target.translation = matrix.translation
        hand.matrix = target
        bpy.context.view_layer.update()

    # Aim the two extended fingers across each other, separated in depth.
    index, middle = bones["f_index.01.R"], bones["f_middle.01.R"]
    sign = 1 if middle.head.x > index.head.x else -1
    chain(bones, "f_index", (sign * .34, -.13, 1))
    chain(bones, "f_middle", (-sign * .29, .12, 1))
    for finger in ("f_ring", "f_pinky"):
        aim(bones[f"{finger}.01.R"], (0, -.88, .48))
        aim(bones[f"{finger}.02.R"], (0, -.35, -.94))
        aim(bones[f"{finger}.03.R"], (0, .77, -.64))
    aim(bones["thumb.01.R"], (0.74, -.45, .49))
    aim(bones["thumb.02.R"], (0.82, -.15, .35))
    aim(bones["thumb.03.R"], (0.55, .18, -.25))
    final = {b.name: b.matrix_basis.copy() for b in bones}
    key_pose(rig, 54)
    scene.frame_set(75)
    for b in bones:
        b.matrix_basis = final[b.name]
    key_pose(rig, 75)
    action = rig.animation_data.action
    if action is None:
        raise RuntimeError("Failed to author the animation")
    action.name = "DomainExpansion"
    scene.frame_set(1)

    bpy.ops.object.select_all(action="DESELECT")
    rig.select_set(True)
    for mesh in meshes:
        mesh.hide_set(False)
        mesh.select_set(True)
    bpy.context.view_layer.objects.active = rig
    output.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(output), export_format="GLB", use_selection=True,
        export_yup=True, export_animations=True, export_animation_mode="ACTIONS",
        export_force_sampling=True, export_frame_range=True,
        export_skins=True, export_all_influences=False, export_materials="EXPORT",
        export_image_format="AUTO",
    )
    if not output.is_file():
        raise RuntimeError("GLB export failed")
    print("Exported", output, output.stat().st_size, "bytes")
