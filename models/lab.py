"""Helpers for drawing the lab's objects in Blender and putting them into index.html.

Blender's axes: x goes right, y goes away from you, z goes up. Fronts face -y.
Materials are named after the lab's palette ("K" is the colour of the part's category), so the lab
can recolour an object for the light and dark theme. Only the shape and its soft shadows are exported.
"""

import base64
import math
import random
import re
import struct
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).parent
PAGE = HERE.parent / "index.html"
# The light theme, so the .blend file looks like the lab.
COLOURS = {"K": "#56bd94", "K2": "#3aa079", "ink": "#45514c", "white": "#ffffff", "line": "#b9bcb5",
           "steel": "#cbcfca", "pink": "#ffdbe4", "pink2": "#f5a9bd"}


def linear(hex_colour):
    channels = [int(hex_colour[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels] + [1.0]


def material(name):
    mat = bpy.data.materials.get(name)
    if not mat:
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        mat.diffuse_color = linear(COLOURS[name])
        shader = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        shader.inputs["Base Color"].default_value = linear(COLOURS[name])
        shader.inputs["Roughness"].default_value = 0.8
    return mat


def new_scene():
    bpy.ops.wm.read_factory_settings()
    for item in list(bpy.data.objects):
        bpy.data.objects.remove(item)


def add(name, colour, verts, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(material(colour))
    mesh.shade_smooth()
    item = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(item)
    return item


# ---------- Shapes ----------

def soft_box(name, colour, size, at, radius, steps=3, inner=(-1, -.8, 0, .8, 1), bulge=0.0):
    """A box with round edges. "at" is the middle of its underside, "radius" is one number or one per axis,
    and "bulge" curves the front outwards."""
    radius = radius if isinstance(radius, tuple) else (radius,) * 3
    half = [s / 2 for s in size]
    # Along each axis: the round part, the flat part, the round part again.
    # Each entry is (where on the flat part, how far round the corner).
    turn = [math.tan(math.pi / 4 * i / steps) for i in range(steps, 0, -1)]
    line = [(-1, -t) for t in turn] + [(i, 0) for i in inner] + [(1, t) for t in reversed(turn)]
    verts, faces, seen = [], [], {}

    def point(ids):
        if ids not in seen:
            spots = [line[i] for i in ids]
            out = Vector([s[1] for s in spots]).normalized()
            p = [s[0] * (half[a] - radius[a]) + out[a] * radius[a] for a, s in enumerate(spots)]
            if bulge and p[1] < 0:
                p[1] -= bulge * math.cos(math.pi / 2 * p[0] / half[0]) * math.cos(math.pi / 2 * p[2] / half[2])
            seen[ids] = len(verts)
            verts.append((p[0] + at[0], p[1] + at[1], p[2] + at[2] + half[2]))
        return seen[ids]

    last = len(line) - 1
    for axis in range(3):
        u, v = (axis + 1) % 3, (axis + 2) % 3
        for side in (0, last):
            for i in range(last):
                for j in range(last):
                    quad = []
                    for di, dj in ((0, 0), (1, 0), (1, 1), (0, 1)):
                        ids = [0, 0, 0]
                        ids[axis], ids[u], ids[v] = side, i + di, j + dj
                        quad.append(point(tuple(ids)))
                    faces.append(quad if side else quad[::-1])
    return add(name, colour, verts, faces)


def tube(name, colour, path, radius, sides=8, bend=3):
    """A round bar along a path, with soft corners and closed ends."""
    points = [Vector(path[0])]
    for a, b, c in zip(path, path[1:], path[2:]):
        a, b, c = Vector(a), Vector(b), Vector(c)
        start, end = b + (a - b).normalized() * radius * 2.2, b + (c - b).normalized() * radius * 2.2
        for i in range(bend + 1):
            t = i / bend
            points.append(start * (1 - t) ** 2 + b * 2 * t * (1 - t) + end * t ** 2)
    points.append(Vector(path[-1]))
    verts, faces = [], []
    side = None
    for i, p in enumerate(points):
        ahead = (points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]).normalized()
        side = (side or Vector((1, 0, 0)))
        side = (side - ahead * side.dot(ahead)).normalized()
        up = ahead.cross(side)
        for s in range(sides):
            angle = 2 * math.pi * s / sides
            verts.append(p + (side * math.cos(angle) + up * math.sin(angle)) * radius)
    for i in range(len(points) - 1):
        for s in range(sides):
            a, b = i * sides + s, i * sides + (s + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    faces += [tuple(range(sides))[::-1], tuple(range(len(verts) - sides, len(verts)))]
    return add(name, colour, verts, faces)


def ball(name, colour, radius, at, squash=(1, 1, 1), rings=7, sides=14):
    verts = [(at[0], at[1], at[2] - radius * squash[2])]
    for r in range(1, rings):
        a = math.pi * r / rings - math.pi / 2
        for s in range(sides):
            b = 2 * math.pi * s / sides
            p = (math.cos(a) * math.cos(b), math.cos(a) * math.sin(b), math.sin(a))
            verts.append(tuple(at[i] + p[i] * radius * squash[i] for i in range(3)))
    verts.append((at[0], at[1], at[2] + radius * squash[2]))
    faces = [(0, 1 + (s + 1) % sides, 1 + s) for s in range(sides)]
    for r in range(rings - 2):
        for s in range(sides):
            a, b = 1 + r * sides + s, 1 + r * sides + (s + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    top, ring = len(verts) - 1, 1 + (rings - 2) * sides
    faces += [(ring + s, ring + (s + 1) % sides, top) for s in range(sides)]
    return add(name, colour, verts, faces)


def sheet(name, colour, width, height, at, curl=0.0, tilt=0.0, steps=6):
    """A piece of paper on a front, held at the top, with its bottom edge curling towards you."""
    verts, faces = [], []
    for j in range(steps + 1):
        for i in range(2):
            x, z, t = (i - .5) * width, -j / steps * height, j / steps
            verts.append((at[0] + x * math.cos(tilt) - z * math.sin(tilt), at[1] - curl * t ** 3,
                          at[2] + x * math.sin(tilt) + z * math.cos(tilt)))
    faces = [(j * 2, j * 2 + 2, j * 2 + 3, j * 2 + 1) for j in range(steps)]
    return add(name, colour, verts, faces)


# ---------- Export ----------

def soft_shadow(tree, point, normal, rays, reach):
    """How open a spot is to the light around it: 1 in the open, 0 deep in a corner."""
    side = normal.orthogonal().normalized()
    up = normal.cross(side)
    start, free = point + normal * .004, 0.0
    for x, y, z in rays:
        hit = tree.ray_cast(start, side * x + up * y + normal * z, reach)[3]
        free += 1 if hit is None else (hit / reach) ** 1.5
    return free / len(rays)


def export(name, reach=.7, small=()):
    """Pack every object in the scene into one small mesh and write it into index.html.
    "small" parts get soft shadows but don't cast them: they would leave smudges on a big plain side."""
    verts, tris, casting = [], [], []  # vert: position, normal, palette name
    for item in bpy.context.scene.objects:
        mesh = item.data
        mesh.calc_loop_triangles()
        offset = len(verts)
        colour = mesh.materials[0].name
        verts += [(item.matrix_world @ v.co, v.normal.copy(), colour) for v in mesh.vertices]
        new = [tuple(offset + i for i in t.vertices) for t in mesh.loop_triangles]
        tris += new
        casting += [] if item.name.split(".")[0] in small else new

    # Soft shadows: look around from every point, with the floor in place.
    far = 20
    floor = [Vector((-far, -far, 0)), Vector((far, -far, 0)), Vector((far, far, 0)), Vector((-far, far, 0))]
    n = len(verts)
    tree = BVHTree.FromPolygons([v[0] for v in verts] + floor, casting + [(n, n + 1, n + 2), (n, n + 2, n + 3)])
    random.seed(1)
    rays = []
    for _ in range(160):
        a, r = random.random() * 2 * math.pi, random.random()
        rays.append((math.cos(a) * math.sqrt(r), math.sin(a) * math.sqrt(r), math.sqrt(1 - r)))
    light = [soft_shadow(tree, p, normal, rays, reach) for p, normal, _ in verts]

    # Leave out what nobody can see: faces buried inside another part.
    tris = [t for t in tris if max(light[i] for i in t) > .12]
    used = sorted({i for t in tris for i in t})
    place = {old: new for new, old in enumerate(used)}
    names = sorted({verts[i][2] for i in used})
    size = max(abs(c) for i in used for c in verts[i][0])

    # The lab's axes: y goes up and fronts face +z.
    swap = lambda v: (v.x, v.z, -v.y)
    data = struct.pack("<HHf", len(used), len(tris), size)
    for i in used:
        data += struct.pack("<3h", *(round(c / size * 32767) for c in swap(verts[i][0])))
    for t in tris:
        data += struct.pack("<3H", *(place[i] for i in t))
    for i in used:
        data += struct.pack("<3b", *(round(c * 127) for c in swap(verts[i][1])))
    data += bytes(round(light[i] * 255) for i in used) + bytes(names.index(verts[i][2]) for i in used)

    line = f"{name}:['{' '.join(names)}','{base64.b64encode(data).decode()}'],"
    page = PAGE.read_bytes().decode("utf-8")
    start, end = "// BLENDER MESHES (written by models/, do not edit)\n", "// END OF BLENDER MESHES"
    head, rest = page.split(start)
    old, tail = rest.split(end)
    kept = [x for x in old.splitlines() if x and not re.match(rf"{name}:\[", x)]
    PAGE.write_bytes((head + start + "\n".join(sorted(kept + [line])) + "\n" + end + tail).encode("utf-8"))
    print(f"{name}: {len(used)} points, {len(tris)} triangles, {len(line) // 1024} KB in index.html")


def save(name):
    """Keep the scene as a .blend file, coloured and ready to look at."""
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                area.spaces.active.shading.type = "MATERIAL"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE / f"{name}.blend"))
