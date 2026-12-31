"""Works out all light and shadow once, so the browser only has to show it.

blender -b --factory-startup --python world/bake.py -- quick|full [piece ...]
Writes world/out/world.glb (shapes and paint) and one light picture for each big piece.
With names of pieces, only those are baked again; the others keep their light from last time.
"""

import hashlib
import json
import math
import sys
import time
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).parent
OUT = HERE / "out"
sys.path.insert(0, str(HERE))
import kit  # noqa: E402
import look  # noqa: E402
from denoise import clean  # noqa: E402

FULL = "full" in sys.argv
SIZES = {"town": 2048, "shop": 2048, "kitchen": 2048, "front": 1024} if FULL else {"town": 1024, "shop": 1024, "kitchen": 1024, "front": 512}
SAMPLES, POINT_SAMPLES = (96, 256) if FULL else (24, 48)  # the denoiser does the rest
ONLY = sys.argv[sys.argv.index("--") + 2:]
START = time.time()


def same(thing, kind):
    """Is this piece exactly the one that was baked last time? Then its light can be used again. Remembers the new shape."""
    mesh = thing.data
    data = np.empty(len(mesh.vertices) * 3, np.float32)
    mesh.vertices.foreach_get("co", data)
    faces = np.empty(len(mesh.loops), np.int32)
    mesh.loops.foreach_get("vertex_index", faces)  # which points make a face, and which way it looks
    look = [np.round(data, 4), faces]
    if mesh.uv_layers.get("light"):
        data = np.empty(len(mesh.loops) * 2, np.float32)
        mesh.uv_layers["light"].data.foreach_get("uv", data)
        look.append(np.round(data, 5))
    now, file = hashlib.sha1(b"".join(a.tobytes() for a in look)).hexdigest(), OUT / f"{kind}-{thing.name}.shape"
    was = file.read_text() if file.exists() else ""
    file.write_text(now)
    return bool(ONLY) and thing.name not in ONLY and was == now


def say(*what):
    print("BAKE", f"{time.time() - START:5.0f}s", *what, flush=True)


def join(name, items):
    """One mesh for a whole group."""
    whole = bmesh.new()
    for item in items:
        whole.from_mesh(item.data)
    mesh = bpy.data.meshes.new(name)
    whole.to_mesh(mesh)
    whole.free()
    for item in items:
        bpy.data.objects.remove(item)
    thing = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(thing)
    return thing


def inside(among):
    """Returns a test: is this spot, just off a surface that faces `n`, buried in another shape?"""
    points, faces = [], []
    for thing in among:
        base = len(points)
        points += [v.co.copy() for v in thing.data.vertices]
        faces += [[base + i for i in p.vertices] for p in thing.data.polygons]
    tree = BVHTree.FromPolygons(points, faces)
    ways = [Vector((0.31, 0.12, 0.2)), Vector((-0.2, 0.27, -0.13)), Vector((0.05, -0.33, 0.24))]

    def buried(p, n):
        votes = 0
        for way in ways:
            d = (n + way).normalized()
            _, normal, _, _ = tree.ray_cast(p, d)
            votes += normal is not None and normal.dot(d) > 0
        return votes >= 2
    return buried


def drop_hidden(things, buried):
    """Removes faces buried inside other shapes: nobody can see them, and they would waste light picture and download."""
    gone = 0
    for thing in things:
        bm = bmesh.new()
        bm.from_mesh(thing.data)
        dead = []
        for f in bm.faces:
            n, mid = f.normal, f.calc_center_median()
            lift = n * 0.0015
            if buried(mid + lift, n) and all(buried(mid + (v.co - mid) * 0.94 + lift, n) for v in f.verts):
                dead.append(f)
        gone += len(dead)
        bmesh.ops.delete(bm, geom=dead, context="FACES")
        bm.to_mesh(thing.data)
        bm.free()
    return gone


def cut_grid(thing, step):
    """Cuts a shape into small pieces along a grid, so light kept on points has enough of them."""
    bm = bmesh.new()
    bm.from_mesh(thing.data)
    for axis in range(3):
        side = Vector([float(axis == k) for k in range(3)])
        low, high = min(v.co[axis] for v in bm.verts), max(v.co[axis] for v in bm.verts)
        for i in range(1, int((high - low) / step) + 1):
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-5, plane_co=side * (low + i * step), plane_no=side)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bm.to_mesh(thing.data)
    bm.free()


def choose(thing):
    for other in bpy.context.selected_objects:
        other.select_set(False)
    thing.select_set(True)
    bpy.context.view_layer.objects.active = thing


def unwrap(thing):
    choose(thing)
    thing.data.uv_layers.new(name="light")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(58), island_margin=1.6 / SIZES[thing.name], margin_method="FRACTION")
    bpy.ops.object.mode_set(mode="OBJECT")


def bake(thing, target):
    choose(thing)
    scene = bpy.context.scene
    scene.cycles.samples = SAMPLES if target == "IMAGE_TEXTURES" else POINT_SAMPLES
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, target=target, margin=6, margin_type="EXTEND", use_clear=True)


def spread(light):
    """Empty spots and spots buried in another shape are pure black. They take the light next to them, so no black creeps over an edge."""
    known = light.sum(axis=2) > 1e-4
    average = light[known].mean(axis=0)
    for _ in range(20):
        total, times = np.zeros_like(light), np.zeros(known.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            near = np.roll(known, (dy, dx), (0, 1))
            total += np.roll(light, (dy, dx), (0, 1)) * near[..., None]
            times += near
        new = ~known & (times > 0)
        light[new] = total[new] / times[new][:, None]
        known |= new
    light[~known] = average
    return light


def light_picture(thing, paint):
    """Bakes into a picture. Half the light is kept, so sunlit white has room above 1."""
    size = SIZES[thing.name]
    file = OUT / f"{thing.name}.rgb"
    if same(thing, "picture") and file.exists() and file.stat().st_size == size * size * 3:
        return size
    image = bpy.data.images.new(thing.name, size, size, float_buffer=True, is_data=True)
    mat = paint.copy()
    node = mat.node_tree.nodes.new("ShaderNodeTexImage")
    node.image = image
    mat.node_tree.nodes.active = node
    thing.data.materials.clear()
    thing.data.materials.append(mat)
    bake(thing, "IMAGE_TEXTURES")
    data = np.empty(size * size * 4, dtype=np.float32)
    image.pixels.foreach_get(data)
    light = np.clip(clean(spread(data.reshape(size, size, 4)[::-1, :, :3].copy())) * 0.5, 0, 1)
    srgb = np.where(light <= 0.0031308, light * 12.92, 1.055 * np.power(light, 1 / 2.4) - 0.055)
    file.write_bytes((srgb * 255 + 0.5).astype(np.uint8).tobytes())
    return size


def light_points(thing, buried):
    """Bakes onto the points and mixes it with the paint there."""
    mesh = thing.data
    file = OUT / f"points-{thing.name}.npy"
    if same(thing, "points") and file.exists():
        return np.load(file)
    if mesh.color_attributes.get("light"):
        mesh.color_attributes.remove(mesh.color_attributes["light"])
    layer = mesh.color_attributes.new("light", "FLOAT_COLOR", "CORNER")
    mesh.color_attributes.active_color = layer
    bake(thing, "VERTEX_COLORS")
    count = len(mesh.loops)
    light, which, normal = np.empty(count * 4, np.float32), np.empty(count, np.int32), np.empty(count * 3, np.float32)
    mesh.color_attributes["light"].data.foreach_get("color", light)
    mesh.loops.foreach_get("vertex_index", which)
    mesh.corner_normals.foreach_get("vector", normal)
    light = light.reshape(-1, 4)[:, :3]
    # Corners that share a point and face the same way get the same light: smoother, and fewer points to send
    key = np.column_stack((which, np.round(normal.reshape(-1, 3) * 12).astype(np.int32)))
    _, back, times = np.unique(key, axis=0, return_inverse=True, return_counts=True)
    back = back.reshape(-1)
    mean = np.stack([np.bincount(back, light[:, i]) / times for i in range(3)], axis=1)[back]
    # A point inside another shape is black, and would smear a dark seam. It borrows the light of its neighbours instead.
    dark = np.array([buried(v.co + v.normal * 0.004, v.normal) for v in mesh.vertices])
    lamp = np.stack([np.bincount(which, mean[:, i], len(dark)) / np.maximum(1, np.bincount(which, minlength=len(dark))) for i in range(3)], axis=1)
    pairs = np.empty(len(mesh.edges) * 2, np.int32)
    mesh.edges.foreach_get("vertices", pairs)
    a, b = pairs.reshape(-1, 2).T
    known = ~dark
    for _ in range(6):
        total, times = np.zeros_like(lamp), np.zeros(len(dark))
        for p, q in ((a, b), (b, a)):
            ok = known[q]
            np.add.at(total, p[ok], lamp[q[ok]])
            np.add.at(times, p[ok], 1)
        new = ~known & (times > 0)
        lamp[new] = total[new] / times[new][:, None]
        known |= new
    mean = np.where(dark[which][:, None], lamp[which] * 0.8, mean)
    paint = np.empty(len(mesh.vertices) * 4, np.float32)
    mesh.color_attributes["Color"].data.foreach_get("color", paint)
    paint = paint.reshape(-1, 4)[which]
    light = np.column_stack((np.clip(paint[:, :3] * mean * 0.5, 0, 1), paint[:, 3]))
    np.save(file, light)
    return light


def finish(thing, colours):
    """Stores the final colour as its square root, which keeps dark shades smooth when it is packed into bytes."""
    mesh = thing.data
    if colours is None:
        paint, which = np.empty(len(mesh.vertices) * 4, np.float32), np.empty(len(mesh.loops), np.int32)
        mesh.color_attributes["Color"].data.foreach_get("color", paint)
        mesh.loops.foreach_get("vertex_index", which)
        colours = paint.reshape(-1, 4)[which]
    colours = np.column_stack((np.sqrt(colours[:, :3]), colours[:, 3])).astype(np.float32)
    for layer in list(mesh.color_attributes):
        mesh.color_attributes.remove(layer)
    done = mesh.color_attributes.new("Color", "FLOAT_COLOR", "CORNER")
    done.data.foreach_set("color", colours.ravel())
    mesh.color_attributes.active_color = done
    mesh.color_attributes.render_color_index = 0


def panel(name, at, size, power, colour, down=True):
    data = bpy.data.lights.new(name, "AREA")
    data.shape, data.size, data.size_y, data.energy, data.color = "RECTANGLE", *size, power, colour
    item = bpy.data.objects.new(name, data)
    item.location = at
    if not down:
        item.rotation_euler = (math.radians(65), 0, 0)
    bpy.context.collection.objects.link(item)
    return item


def main():
    OUT.mkdir(exist_ok=True)
    paint = look.fresh()
    scene = bpy.context.scene
    scene.render.engine, scene.cycles.device = "CYCLES", "CPU"
    scene.cycles.max_bounces, scene.cycles.diffuse_bounces, scene.cycles.use_adaptive_sampling = 5, 4, False
    scene.cycles.sample_clamp_indirect = 4
    scene.render.threads_mode, scene.render.threads = "FIXED", 14 if FULL else 10

    things = {name: join(name, items) for name, items in list(kit.GROUPS.items())}
    for thing in things.values():
        thing.data.materials.clear()
        thing.data.materials.append(paint)
    say("joined", len(things), "pieces")
    still = [things[n] for n in ("town", "town_fine", "shop", "shop_fine", "kitchen", "kitchen_fine")]
    wall = [things["front"], things["front_fine"]]
    street, behind = inside(still[:4] + wall), inside(still)
    say("hidden faces removed:", drop_hidden(still[:4], inside(still[:4])) + drop_hidden(still[4:], behind), "+", drop_hidden(wall, inside(wall)))

    breads = [t for n, t in things.items() if n.startswith("bread_")]
    movers = [t for n, t in things.items() if n in ("van", "robot", "cloud", "props") or n.startswith("person_")]
    plain = [t for n, t in things.items() if n.startswith(("pane_", "lamp_"))]
    for thing in movers:
        alone = inside([thing])
        drop_hidden([thing], alone)
        if thing.name in ("van", "robot"):
            cut_grid(thing, 0.11)
        thing.hide_render = True

    # The street: morning sun, and small lights in the shop window
    window = [panel("case_top", (-1.0, 0.45, 2.66), (4.0, 0.3), 26, (1, 0.86, 0.66)), panel("case_low", (-1.0, 0.45, 1.79), (4.0, 0.3), 18, (1, 0.86, 0.66))]
    sizes = {}
    for name in ("kitchen", "kitchen_fine"):  # behind the closed wall; its frame would leave marks on the street side
        things[name].hide_render = True
    for name in ("town", "shop", "front"):
        unwrap(things[name])
        sizes[name] = light_picture(things[name], paint)
        say(name, "picture")
    colours = {t.name: light_points(t, street) for t in [things["town_fine"], things["shop_fine"], things["front_fine"]]}
    colours.update({t.name: light_points(t, inside([t])) for t in breads})
    say("street points")

    # The kitchen: the wall is gone, so the sun comes in, with warm lamps above and the fire in the oven
    for thing in wall + breads:
        thing.hide_render = True
    for name in ("kitchen", "kitchen_fine"):
        things[name].hide_render = False
    for light in window:
        light.hide_render = True
    indoor = [panel("room", (0, 2.3, 3.3), (5.4, 3.2), 120, (1, 0.94, 0.85)), panel("fire", (-1.6, 2.95, 1.35), (0.7, 0.3), 14, (1, 0.5, 0.16), down=False)]
    unwrap(things["kitchen"])
    sizes["kitchen"] = light_picture(things["kitchen"], paint)
    colours["kitchen_fine"] = light_points(things["kitchen_fine"], behind)
    say("kitchen")

    # Everything that moves is lit alone, on open ground
    for thing in still:
        thing.hide_render = True
    for light in indoor:
        light.hide_render = True
    ground = bpy.data.objects.new("ground", bpy.data.meshes.new("ground"))
    ground.data.from_pydata([(-20, -20, 0), (20, -20, 0), (20, 20, 0), (-20, 20, 0)], [], [(0, 1, 2, 3)])
    bpy.context.collection.objects.link(ground)
    for thing in movers:
        thing.hide_render = False
        ground.location.z = -3 if thing.name == "cloud" else -0.004
        colours[thing.name] = light_points(thing, inside([thing]))
        thing.hide_render = True
    say("moving things")

    bpy.data.objects.remove(ground)
    white = bpy.data.materials.new("world")
    for name, thing in things.items():
        thing.hide_render = False
        finish(thing, colours.get(name))
        thing.data.materials.clear()
        thing.data.materials.append(white)
        if name in kit.PIVOTS:
            at = Vector(kit.PIVOTS[name])
            thing.data.transform(Matrix.Translation(-at))
            thing.location = at
    for item in list(bpy.data.objects):
        item.select_set(item.name in things)
    bpy.ops.export_scene.gltf(filepath=str(OUT / "world.glb"), use_selection=True, export_format="GLB", export_yup=True, export_apply=False, export_normals=True, export_texcoords=True,
                              export_materials="PLACEHOLDER", export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_animations=False)
    count = {n: sum(len(p.vertices) - 2 for p in t.data.polygons) for n, t in things.items()}
    (OUT / "world.json").write_text(json.dumps({"sizes": sizes, "triangles": count}, indent=1))
    say("done", sum(count.values()), "triangles;", len(plain), "lamps and windows to switch on")


if __name__ == "__main__":
    main()
