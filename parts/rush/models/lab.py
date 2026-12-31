"""Helpers for drawing the lab's objects in Blender and putting them into the page.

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
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).parent
PAGE = HERE.parent / "src" / "js" / "app" / "meshes.js"  # then "npm run build" puts it into index.html
# The light theme, so the .blend file looks like the lab.
COLOURS = {"sun": "#ffd04a", "blue": "#5b9bff", "violet": "#a08bff", "dark": "#35313d", "ink": "#45514c", "white": "#ffffff", "line": "#b9bcb5", "steel": "#cbcfca", "em": "#56bd94",
           "pink": "#ffdbe4", "pink2": "#f5a9bd", "wood": "#cda985", "hair": "#6b5140",
           "red": "#ee8287", "em2": "#a5dfc8", "kraft": "#dfbd92", "glass": "#cfeae8", "belt": "#68766f",
           "skinA": "#9a6b4d", "skinB": "#d0a07a", "skinC": "#f2d0b1"}
CATEGORIES = {"data": ("#56bd94", "#3aa079"), "compute": ("#fdfdfb", "#dfe1db"), "client": ("#5b6b64", "#7d8c85"),
              "edge": ("#ffdbe4", "#f6bccb"), "async": ("#5b6b64", "#7d8c85")}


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


def new_scene(category):
    """An empty scene. The category decides what "K" and "K2" look like in the .blend file."""
    COLOURS["K"], COLOURS["K2"] = CATEGORIES[category]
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


def move(parts, at=(0, 0, 0), turn=0.0, size=1.0):
    """Resize parts, turn them around the z axis and put them somewhere else."""
    spot = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Scale(size, 4)
    for part in parts:
        part.data.transform(spot)


# ---------- Shapes ----------

def soften(path, cut, bend=3):
    """Replace every corner of a path with a small curve that starts "cut" away from it. Without a bend, the points stay as they are."""
    path = [Vector(p) for p in path]
    if not bend:
        return path
    points, last = [path[0]], len(path) - 1
    for i in range(1, last):
        a, b, c = path[i - 1], path[i], path[i + 1]
        before = min(cut, (a - b).length / (1 if i == 1 else 2))
        after = min(cut, (c - b).length / (1 if i == last - 1 else 2))
        start, end = b + (a - b).normalized() * before, b + (c - b).normalized() * after
        for j in range(bend + 1):
            t = j / bend
            points.append(start * (1 - t) ** 2 + b * 2 * t * (1 - t) + end * t ** 2)
    return points + [path[-1]]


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
    points = soften(path, radius * 2.2, bend)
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


def turned(name, colour, outline, at, sides=16, cut=.04, bend=2, front=False):
    """A round shape, like pottery on a wheel. "outline" goes from the bottom to the top as (radius, height).
    "front" points the top towards you."""
    points = [(max(p.x, 0), p.y) for p in soften(outline, cut, bend)] if bend else outline
    verts, faces, rows = [], [], []
    for radius, height in points:
        row = []
        for s in range(sides if radius > 1e-5 else 1):
            a = 2 * math.pi * s / sides
            x, y, z = radius * math.cos(a), radius * math.sin(a), height
            row.append(len(verts))
            verts.append(tuple(at[i] + v for i, v in enumerate((x, -z, y) if front else (x, y, z))))
        rows.append(row)
    for low, high in zip(rows, rows[1:]):
        for s in range(sides):
            quad = [low[s % len(low)], low[(s + 1) % len(low)], high[(s + 1) % len(high)], high[s % len(high)]]
            quad = list(dict.fromkeys(quad))
            if len(quad) > 2:
                faces.append(quad)
    return add(name, colour, verts, faces)


def ring(name, colour, radius, thickness, at, sides=24, round_=8):
    """A ring that faces you."""
    verts, faces = [], []
    for s in range(sides):
        a = 2 * math.pi * s / sides
        for t in range(round_):
            b = 2 * math.pi * t / round_
            wide = radius + thickness * math.cos(b)
            verts.append((at[0] + wide * math.cos(a), at[1] - thickness * math.sin(b), at[2] + wide * math.sin(a)))
            n, m = (s + 1) % sides * round_, (t + 1) % round_
            faces.append((s * round_ + t, n + t, n + m, s * round_ + m))
    return add(name, colour, verts, faces)


def hair(name, colour, radius, at, down=1.75, lean=.6, rings=5, sides=14):
    """A cap of hair on a round head: it reaches "down" radians from its top, and leans to the back."""
    verts, faces = [(0, 0, radius)], []
    for r in range(1, rings + 1):
        a = down * min(1, r / (rings - 1))
        out = radius * (1 if r < rings else .8)  # the edge turns straight into the head
        for s in range(sides):
            b = 2 * math.pi * s / sides
            verts.append((out * math.sin(a) * math.cos(b), out * math.sin(a) * math.sin(b), out * math.cos(a)))
    faces = [(0, 1 + s, 1 + (s + 1) % sides) for s in range(sides)]
    for r in range(rings - 1):
        for s in range(sides):
            a, b = 1 + r * sides + s, 1 + r * sides + (s + 1) % sides
            faces.append((a, a + sides, b + sides, b))
    lean = Matrix.Rotation(-lean, 3, "X")
    return add(name, colour, [lean @ Vector(v) + Vector(at) for v in verts], faces)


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
    """Pack every object in the scene into one small mesh and write it into src/js/app/meshes.js.
    "small" parts get soft shadows but don't cast them: they would leave smudges on a big plain side."""
    verts, tris, casting = [], [], []  # vert: position, normal, palette name
    for item in bpy.context.scene.objects:
        mesh = item.data
        mesh.calc_loop_triangles()
        offset = len(verts)
        colour = mesh.materials[0].name
        # Big faces count more, so flat sides stay flat next to a soft edge.
        facing = [Vector() for _ in mesh.vertices]
        for face in mesh.polygons:
            for i in face.vertices:
                facing[i] += face.normal * face.area
        verts += [(v.co.copy(), facing[v.index].normalized(), colour) for v in mesh.vertices]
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

    # Leave out what nobody can see: faces buried inside another part. The corners can be hidden while the middle is in plain sight, so look there too.
    def in_sight(t):
        if max(light[i] for i in t) > .12:
            return True
        a, b, c = (verts[i][0] for i in t)
        normal = (b - a).cross(c - a)
        if normal.length < 1e-9:
            return False
        # The longer the face, the more spots: a gap can be as narrow as .06.
        n = min(24, max(3, math.ceil(max((b - a).length, (c - b).length, (a - c).length) / .06)))
        spots = (a * (i / n) + b * (j / n) + c * ((n - i - j) / n) for i in range(1, n) for j in range(1, n - i))
        return any(soft_shadow(tree, p, normal.normalized(), rays[:40], reach) > .12 for p in spots)

    tris = [t for t in tris if in_sight(t)]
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
    print(f"{name}: {len(used)} points, {len(tris)} triangles, {len(line) // 1024} KB in {PAGE.name}")


def save(name):
    """Keep the scene as a .blend file, coloured and ready to look at."""
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                area.spaces.active.shading.type = "MATERIAL"
            for space in area.spaces:  # leaves the folders of this computer out of the file
                if space.type == "FILE_BROWSER" and space.params:
                    space.params.directory = b"-" * 500  # first over the whole old path, because only its start is replaced
                    space.params.directory = b"//"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE / f"{name}.blend"))
