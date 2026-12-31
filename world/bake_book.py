"""Works out the light of the recipe book: every scene on its points, and its shadow on the pages in a small picture.

blender -b --factory-startup --python world/bake_book.py -- quick|full [scene ...]
Writes world/out/book.glb and world/out/pages.rgb (sixteen small pictures in one: the empty book, then the thirteen scenes).
With numbers of scenes, only those are baked again.
"""

import sys
from pathlib import Path

import bpy
import numpy as np

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
import bake  # noqa: E402
import book  # noqa: E402
import kit  # noqa: E402
import look  # noqa: E402
from denoise import clean  # noqa: E402

W, H = 512, 344  # one spread
AT = (0, 0, book.TOP + book.FLOOR)


def shadow_on(sheet, paint):
    """The light that falls on the two pages, as a picture."""
    image = bpy.data.images.new("sheet", W, H, float_buffer=True, is_data=True)
    mat = paint.copy()
    node = mat.node_tree.nodes.new("ShaderNodeTexImage")
    node.image = image
    mat.node_tree.nodes.active = node
    sheet.data.materials.clear()
    sheet.data.materials.append(mat)
    bake.bake(sheet, "IMAGE_TEXTURES")
    data = np.empty(W * H * 4, np.float32)
    image.pixels.foreach_get(data)
    light = np.clip(clean(bake.spread(data.reshape(H, W, 4)[::-1, :, :3].copy())) * 0.5, 0, 1)
    return (np.where(light <= 0.0031308, light * 12.92, 1.055 * np.power(light, 1 / 2.4) - 0.055) * 255 + 0.5).astype(np.uint8)


def main():
    bake.OUT.mkdir(exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    kit.GROUPS.clear()
    with kit.place(-book.SPOT[0], -book.SPOT[1]):
        book.picnic("table")
    book.sheet()
    for i, scene in enumerate(book.SCENES, 1):
        with kit.place(*AT):
            scene()
        kit.GROUPS[f"pop_{i}"] = kit.GROUPS.pop("pop")
    paint, scene = look.paint_material(), bpy.context.scene
    look.daylight(scene)
    scene.render.engine, scene.cycles.device = "CYCLES", "CPU"
    scene.cycles.max_bounces, scene.cycles.diffuse_bounces, scene.cycles.use_adaptive_sampling = 5, 4, False
    scene.cycles.sample_clamp_indirect = 4
    scene.render.threads_mode, scene.render.threads = "FIXED", 14 if bake.FULL else 10
    things = {name: bake.join(name, items) for name, items in list(kit.GROUPS.items())}
    for thing in things.values():
        thing.data.materials.clear()
        thing.data.materials.append(paint)
    bpy.data.objects.remove(bpy.data.objects.new("none", None))
    ground = bpy.data.objects.new("ground", bpy.data.meshes.new("ground"))
    ground.data.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)])
    bpy.context.collection.objects.link(ground)
    pops = [things[f"pop_{i}"] for i in range(1, len(book.SCENES) + 1)]
    for pop in pops:
        pop.hide_render = True
    file, colours = bake.OUT / "pages.rgb", {}
    pages = np.full((4 * H, 4 * W, 3), 255, np.uint8)
    if bake.ONLY and file.exists():
        pages = np.frombuffer(file.read_bytes(), np.uint8).reshape(pages.shape).copy()
    for i in range(len(pops) + 1):
        if i:
            pop = pops[i - 1]
            pop.hide_render = False
            bake.drop_hidden([pop], bake.inside([pop]))
            sheet_was, things["sheet"].hide_render = things["sheet"].hide_render, True  # it lies on the paper of the table piece
            colours[pop.name] = bake.light_points(pop, bake.inside([pop]))
            things["sheet"].hide_render = sheet_was
        if not bake.ONLY or str(i) in bake.ONLY or f"pop_{i}" in bake.ONLY:
            y, x = divmod(i, 4)
            pages[y * H:(y + 1) * H, x * W:(x + 1) * W] = shadow_on(things["sheet"], paint)
        if i:
            pops[i - 1].hide_render = True
        bake.say("scene", i)
    file.write_bytes(pages.tobytes())

    keep = {t.name: t for t in [*pops, things["sheet"]]}
    white = bpy.data.materials.new("book")
    for name, thing in keep.items():
        thing.hide_render = False
        bake.finish(thing, colours.get(name))
        thing.data.materials.clear()
        thing.data.materials.append(white)
    for item in list(bpy.data.objects):
        item.select_set(item.name in keep)
    bpy.ops.export_scene.gltf(filepath=str(bake.OUT / "book.glb"), use_selection=True, export_format="GLB", export_yup=True, export_apply=False, export_normals=True, export_texcoords=True,
                              export_materials="PLACEHOLDER", export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_animations=False)
    bake.say("done", sum(len(p.vertices) - 2 for t in keep.values() for p in t.data.polygons), "triangles")


if __name__ == "__main__":
    main()
