"""Draws quick pictures of the scenes in the recipe book, to judge the shapes before the light bake.
blender -b --factory-startup --python world/look_book.py -- 1 2 3      (nothing: all thirteen)"""
import math
import sys
import time
from pathlib import Path

import bpy
from mathutils import Vector

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
import kit  # noqa: E402
import look  # noqa: E402


def open_scene(number):
    """The table with one scene open on it, in the middle of nowhere."""
    import book
    kit.GROUPS.clear()
    with kit.place(-book.SPOT[0], -book.SPOT[1]):
        book.picnic("table")
    with kit.place(0, 0, book.TOP + book.FLOOR):
        book.SCENES[number - 1]()


if __name__ == "__main__":
    start = time.time()
    asked = [int(n) for n in sys.argv[sys.argv.index("--") + 1:]] if "--" in sys.argv else []
    for number in asked or range(1, 14):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        open_scene(number)
        mat = look.paint_material()
        for items in kit.GROUPS.values():
            for item in items:
                item.data.materials.append(mat)
        scene = bpy.context.scene
        look.daylight(scene)
        scene.render.engine, scene.cycles.samples, scene.cycles.use_denoising, scene.cycles.device = "CYCLES", 16, True, "CPU"
        scene.view_settings.view_transform = "Standard"
        scene.render.resolution_x, scene.render.resolution_y = 560, 460
        scene.render.threads_mode, scene.render.threads = "FIXED", 12
        cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
        scene.collection.objects.link(cam)
        scene.camera = cam
        cam.location, cam.data.angle = (-0.5, -3.3, 2.55), math.radians(27)
        cam.rotation_euler = (Vector((0, 0.05, 0.85)) - cam.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(HERE.parent / "tests" / "out" / f"book-{number:02}.png")
        bpy.ops.render.render(write_still=True)
        print("DREW", number, sum(len(p.vertices) - 2 for i in kit.GROUPS["pop"] for p in i.data.polygons), "triangles", f"{time.time() - start:.0f}s", flush=True)
