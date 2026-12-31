"""Draws quick pictures of the world, to judge the shapes before the slow light bake.
blender -b --factory-startup --python world/look.py -- shop kitchen town"""
import math
import sys
import time
from pathlib import Path

import bpy
from mathutils import Vector

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
import kit  # noqa: E402

VIEWS = {"shop": ((-3.4, -13.6, 2.9), (0, 0, 2.55), 33), "kitchen": ((-0.3, -5.6, 2.35), (0.05, 2.4, 1.55), 44), "town": ((-15, -21, 17), (0, 2.6, 0.6), 34),
         "window": ((-1.0, -4.6, 2.2), (-1.0, 0.4, 1.85), 34), "sign": ((-1.6, -6.5, 3.6), (-0.6, 0, 3.4), 24), "door": ((4.6, -6.0, 2.4), (1.6, 0, 1.7), 36), "book": ((-5.0, -9.6, 2.95), (-3.95, -5.45, 0.95), 26)}


def paint_material():
    mat = bpy.data.materials.new("paint")
    mat.use_nodes = True
    tree = mat.node_tree
    shader = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
    colour = tree.nodes.new("ShaderNodeVertexColor")
    colour.layer_name = "Color"
    tree.links.new(colour.outputs["Color"], shader.inputs["Base Color"])
    shader.inputs["Roughness"].default_value = 0.75
    return mat


def daylight(scene):
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy, sun.data.angle, sun.data.color = 3.3, math.radians(2.2), (1, 0.93, 0.82)
    sun.rotation_euler = Vector((0.52, 0.62, -0.78)).to_track_quat("-Z", "Y").to_euler()  # morning sun, from the front left
    scene.collection.objects.link(sun)
    scene.world = bpy.data.worlds.new("sky")
    scene.world.use_nodes = True
    back = next(n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND")
    back.inputs["Color"].default_value, back.inputs["Strength"].default_value = (0.55, 0.78, 1.0, 1), 0.85


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    import bakery
    bakery.build()
    mat = paint_material()
    for items in kit.GROUPS.values():
        for item in items:
            item.data.materials.append(mat)
    daylight(bpy.context.scene)
    return mat


if __name__ == "__main__":
    start = time.time()
    fresh()
    print("SHAPES", {g: sum(len(p.vertices) - 2 for i in items for p in i.data.polygons) for g, items in kit.GROUPS.items() if not g.startswith(("lamp", "pane"))}, f"{time.time() - start:.0f}s")
    scene = bpy.context.scene
    for name, (x, y, size) in {"van": (-6.5, -2.9, 1), "robot": (-1.35, 0.95, 1.35), "person_a": (2.2, -1.2, 1.35), "person_c": (2.9, -1.4, 1.35), "person_d": (3.6, -1.3, 1.35), "person_b": (-6.4, -1.2, 1.35), "person_e": (-0.3, -1.35, 1.35)}.items():
        for item in kit.GROUPS[name]:
            item.location, item.scale = (x, y, 0.12), (size,) * 3
    for item in kit.GROUPS["cloud"]:
        item.location = (-8, 12, 9)
    scene.render.engine, scene.cycles.samples, scene.cycles.use_denoising, scene.cycles.device = "CYCLES", 20, True, "CPU"
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x, scene.render.resolution_y = 960, 600
    scene.render.threads_mode, scene.render.threads = "FIXED", 8
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else list(VIEWS)
    for name in args:
        at, to, angle = VIEWS[name]
        cam.location, cam.data.angle = at, math.radians(angle * 1.35)
        cam.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
        for item in kit.GROUPS["front"] + [i for g, items in kit.GROUPS.items() if g.startswith("bread_") for i in items]:
            item.hide_render = name == "kitchen"
        scene.render.filepath = str(HERE.parent / "tests" / "out" / f"look-{name}.png")
        bpy.ops.render.render(write_still=True)
        print("DREW", name, f"{time.time() - start:.0f}s")
