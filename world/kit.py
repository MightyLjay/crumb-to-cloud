"""Tools for building the world in Blender from code.

Blender's axes: x goes right, y goes away from you, z goes up. Fronts face -y.
Every shape carries its paint as a colour on its points, so a whole street is drawn in one go.
Shapes go into groups. A group becomes one mesh in the browser.
"""

import math
import random
from contextlib import contextmanager

import bmesh
import bpy
from mathutils import Matrix, Vector, noise
from mathutils.geometry import delaunay_2d_cdt

PAINT = {
    "sky": "#8fd3ff", "haze": "#dff3ff", "pool": "#0e7c86", "pool2": "#17a2a8", "mint": "#9fe0d0", "guava": "#ff5d73", "guava2": "#d93f58",
    "mango": "#ffb81c", "mango2": "#ffd666", "leaf": "#3fae5a", "leaf2": "#66c56b", "leaf3": "#2c8a4b", "grass": "#7fd06a", "ink": "#12303a",
    "milk": "#ffffff", "chalk": "#e9f1f3", "stone": "#c3d0d6", "stone2": "#93a5ae", "road": "#56707c", "steel": "#a9bac2", "steel2": "#6f838d",
    "wood": "#c98d56", "wood2": "#9c6237", "crust": "#d98a3d", "crust2": "#a85a21", "crumb": "#f8dca4", "seed": "#fff3cf", "icing": "#ff9fbe",
    "butter": "#ffefc9", "paper": "#fff8e8", "berry": "#7b4bd1", "blue": "#2f7de1", "glow": "#ffb347", "skinA": "#8a5a3c", "skinB": "#c98f66", "skinC": "#f0c8a4", "hair": "#3a2a26",
}
# How much a paint shines. It travels in the fourth number of each colour.
GLOSS = {"steel": 0.55, "steel2": 0.4, "sky": 1.0, "pool": 0.3, "pool2": 0.35, "mint": 0.25, "guava": 0.22, "guava2": 0.2, "mango": 0.2, "ink": 0.25, "blue": 0.2, "berry": 0.2, "chalk": 0.18, "milk": 0.1, "icing": 0.35}
MAPPED = ("town", "shop", "kitchen", "front")  # these keep their light in a picture; everything else keeps it on its points
GROUPS = {}
TURNED = []  # which shapes had to be turned right side out
PIVOTS = {}  # the point a moving group turns and grows around
_here = [Matrix.Identity(4)]


def lin(code):
    c = [int(code[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c] + [1.0]


@contextmanager
def place(x=0, y=0, z=0, turn=0, size=1):
    """Everything made inside is moved, turned (degrees, seen from above) and scaled together."""
    _here.append(_here[-1] @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, "Z") @ Matrix.Scale(size, 4))
    try:
        yield
    finally:
        _here.pop()


def turned(rot):
    return Matrix.Rotation(math.radians(rot[2]), 4, "Z") @ Matrix.Rotation(math.radians(rot[1]), 4, "Y") @ Matrix.Rotation(math.radians(rot[0]), 4, "X")


def put(bm, paint, group, at=(0, 0, 0), rot=(0, 0, 0), sharp=38, shade=None, fine=False, gloss=None):
    """Turns a finished shape into an object of a group. `shade(point)` can return a second paint and how much of it."""
    if fine and group in MAPPED:
        group += "_fine"  # round shapes have plenty of points, so the light can live there
    bm.transform(_here[-1] @ Matrix.Translation(at) @ turned(rot))
    bm.normal_update()  # turning a shape does not turn its stored directions, and the next line trusts them
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if all(e.is_manifold for e in bm.edges) and bm.calc_volume(signed=True) < 0:  # that step sometimes picks the wrong side, and the shape is inside out
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
        TURNED.append((group, paint))
    mesh = bpy.data.meshes.new(group)
    local = [v.co.copy() for v in bm.verts]
    bm.to_mesh(mesh)
    bm.free()
    base, colours, shine = lin(PAINT[paint]), [], GLOSS.get(paint, 0.0) if gloss is None else gloss
    for p in local:
        c = base
        if shade:
            other, much = shade(p)
            c = [a + (b - a) * max(0, min(1, much)) for a, b in zip(base, lin(PAINT[other]))]
        colours.extend((*c[:3], shine))
    layer = mesh.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
    layer.data.foreach_set("color", colours)
    mesh.shade_smooth()
    mesh.set_sharp_from_angle(angle=math.radians(sharp))
    item = bpy.data.objects.new(group, mesh)
    bpy.context.collection.objects.link(item)
    GROUPS.setdefault(group, []).append(item)
    return item


def cut(bm, cuts):
    """Extra rings of points, at (axis, place). Light is kept on points: a wall with points only under its roof and in the ground would be black."""
    for axis, at in cuts:
        side = Vector([float(axis == "xyz"[k]) for k in range(3)])
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-5, plane_co=side * at, plane_no=side)


def box(size, at, paint, group, r=0.03, seg=2, rot=(0, 0, 0), cuts=(), **more):
    """A box with softened edges. `at` is the middle of its underside."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation((0, 0, size[2] / 2)) @ Matrix.Diagonal((*size, 1)))
    r = min(r, min(size) * 0.48)
    if r > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=seg, profile=0.5, affect="EDGES")
    cut(bm, cuts)
    return put(bm, paint, group, at, rot, **more)


def lathe(profile, at, paint, group, seg=28, rot=(0, 0, 0), **more):
    """A shape turned around its middle, from (radius, height) pairs."""
    bm, rings = bmesh.new(), []
    for r, z in profile:
        rings.append([bm.verts.new((0, 0, z))] if r <= 1e-5 else [bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for a in (2 * math.pi * i / seg for i in range(seg))])
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            if len(a) == 1 and len(b) == 1:
                break
            bm.faces.new([a[0], b[j], b[i]] if len(a) == 1 else [a[i], a[j], b[0]] if len(b) == 1 else [a[i], a[j], b[j], b[i]])
    for ring in (rings[0], rings[-1]):
        if len(ring) > 1:
            bm.faces.new(ring)
    return put(bm, paint, group, at, rot, fine=True, **more)


def pill(r, h, soft=0.25, n=5):
    """The outline of a cylinder with round edges, for lathe()."""
    s = min(soft, 1) * min(r, h / 2)
    low = [(r - s + s * math.sin(a), s - s * math.cos(a)) for a in (math.pi / 2 * i / n for i in range(n + 1))]
    return [(0, 0)] + low + [(x, h - z) for x, z in reversed(low)] + [(0, h)]


def tube(points, r, paint, group, seg=10, closed=False, at=(0, 0, 0), rot=(0, 0, 0), **more):
    """A pipe along points. `r` is one radius, or one for each point."""
    pts, radii = [Vector(p) for p in points], list(r) if isinstance(r, (list, tuple)) else [r] * len(points)
    if not closed:  # the ends are often stuck in something, where it is dark: a ring just outside keeps the rest light
        for i, j, back in ((0, 1, 0), (len(pts) - 1, len(pts) - 2, 1)) if len(pts) > 2 else ((0, 1, 0), (2, 1, 1)):
            j = min(j, len(pts) - 1)
            i = min(i, len(pts) - 1)
            long, reach = (pts[j] - pts[i]).length, radii[i] * 2.5
            if long > reach * 2:
                part = reach / long
                pts.insert(max(i, j), pts[i].lerp(pts[j], part))
                radii.insert(max(i, j), radii[i] + (radii[j] - radii[i]) * part)
    n = len(pts)
    bm, rings, side = bmesh.new(), [], None
    for i, p in enumerate(pts):
        before, after = pts[i - 1] if i or closed else p, pts[(i + 1) % n] if i < n - 1 or closed else p
        way = (after - before).normalized()
        if side is None:
            side = way.orthogonal().normalized()
        side = (side - way * side.dot(way)).normalized()
        up = way.cross(side)
        rings.append([bm.verts.new(p + radii[i] * (side * math.cos(a) + up * math.sin(a))) for a in (2 * math.pi * k / seg for k in range(seg))])
    if closed:  # turn the last ring so its points meet the first ones
        first, last = rings[0], rings[-1]
        off = min(range(seg), key=lambda k: (last[k].co - first[0].co).length)
        pairs = list(zip(rings, rings[1:])) + [(last[off:] + last[:off], first)]
    else:
        pairs = list(zip(rings, rings[1:]))
    for a, b in pairs:
        for k in range(seg):
            bm.faces.new([a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]])
    if not closed:
        bm.faces.new(rings[0])
        bm.faces.new(rings[-1])
    return put(bm, paint, group, at, rot, fine=True, **more)


def slab(outline, depth, at, paint, group, r=0.02, seg=2, rot=(0, 0, 0), cuts=(), **more):
    """A flat outline (x, z) given a thickness along y, with softened edges."""
    bm = bmesh.new()
    face = bm.faces.new([bm.verts.new((x, -depth / 2, z)) for x, z in outline])
    moved = [v for v in bmesh.ops.extrude_face_region(bm, geom=[face])["geom"] if isinstance(v, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=moved, vec=(0, depth, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if r > 0:
        bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > 0.5], offset=r, segments=seg, profile=0.5, affect="EDGES")
    cut(bm, cuts)
    return put(bm, paint, group, at, rot, **more)


def arch(w, h, n=14):
    """The outline of a doorway with a round top."""
    r = w / 2
    return [(-r, 0), (r, 0)] + [(r * math.cos(a), h - r + r * math.sin(a)) for a in (math.pi * i / n for i in range(n + 1))]


def blob(r, at, paint, group, squash=(1, 1, 1), rough=0.12, seed=0, detail=3, rot=(0, 0, 0), **more):
    """A soft lump: leaves, dough, clouds."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=detail, radius=r)
    for v in bm.verts:
        v.co *= 1 + rough * noise.noise(v.co * (1.7 / r) + Vector((seed * 7.3, seed * 3.1, 0)))
        v.co = Vector(a * b for a, b in zip(v.co, squash))
    return put(bm, paint, group, at, rot, sharp=80, fine=True, **more)


def words(text, at, size, paint, group, deep=0.04, fat=0.0, edge=0.0, rot=(0, 0, 0), font=None):
    """Letters with depth, facing -y. The font draws a letter as strokes that overlap, so they are merged into one outline first."""
    curve = bpy.data.curves.new("words", "FONT")
    curve.body, curve.size, curve.fill_mode, curve.resolution_u = text, size, "NONE", 6
    curve.align_x, curve.align_y = "CENTER", "CENTER"
    if font:
        curve.font = bpy.data.fonts.load(font, check_existing=True)
    item = bpy.data.objects.new("words", curve)
    bpy.context.collection.objects.link(item)
    bpy.context.view_layer.update()
    lines = bpy.data.meshes.new_from_object(item.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(item)
    # Each outline is a closed line. Its direction says whether it adds ink or cuts a hole.
    points, loops, after = [v.co.to_2d() for v in lines.vertices], [], {}
    for e in lines.edges:
        after.setdefault(e.vertices[0], []).append(e.vertices[1])
        after.setdefault(e.vertices[1], []).append(e.vertices[0])
    seen = set()
    for start in range(len(points)):
        if start in seen or start not in after:
            continue
        loop, here = [], start
        while here is not None and here not in seen:
            seen.add(here)
            loop.append(here)
            here = next((n for n in sorted(after[here], key=lambda n: n != here + 1) if n not in seen), None)
        loops.append(loop)
    ink = [math.copysign(1, sum(points[a].cross(points[b]) for a, b in zip(loop, loop[1:] + loop[:1]))) for loop in loops]
    loops = [loop if sign > 0 else loop[::-1] for loop, sign in zip(loops, ink)]  # the next step only understands one direction
    if fat > 0:  # bolder letters: a round pen of this size follows every outline
        for loop in list(loops):
            for a, b in zip(loop, loop[1:] + loop[:1]):
                p, q = points[a], points[b]
                lean = math.atan2(q.y - p.y, q.x - p.x)
                pen = [q + fat * Vector((math.cos(lean + math.pi * k / 6 - math.pi / 2), math.sin(lean + math.pi * k / 6 - math.pi / 2))) for k in range(7)]
                pen += [p + fat * Vector((math.cos(lean + math.pi * k / 6 + math.pi / 2), math.sin(lean + math.pi * k / 6 + math.pi / 2))) for k in range(7)]
                loops.append(range(len(points), len(points) + len(pen)))
                points += pen
                ink.append(100)
    spots, _, faces, _, _, origin = delaunay_2d_cdt(points, [], [list(loop) for loop in loops], 1, 1e-5)
    bm = bmesh.new()
    verts = [bm.verts.new((p.x, p.y, -deep)) for p in spots]
    for face, inside in zip(faces, origin):
        if sum(ink[k] for k in inside):
            bm.faces.new([verts[i] for i in face])
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bmesh.ops.dissolve_limit(bm, angle_limit=0.06, verts=bm.verts[:], edges=bm.edges[:])
    top = [v for v in bmesh.ops.extrude_face_region(bm, geom=bm.faces[:], use_keep_orig=True)["geom"] if isinstance(v, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=top, vec=(0, 0, 2 * deep))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if edge > 0:
        front = {v for v in top}
        rim = [e for e in bm.edges if e.verts[0] in front and e.verts[1] in front and e.calc_face_angle(0) > 0.8]
        bmesh.ops.bevel(bm, geom=rim, offset=edge, segments=2, profile=0.5, affect="EDGES", clamp_overlap=True)
    bm.transform(Matrix.Rotation(math.pi / 2, 4, "X"))  # stands up and faces -y
    return put(bm, paint, group, at, rot, fine=True)


def rand(seed):
    return random.Random(seed)
