"""The recipe book: a big pop-up book on a picnic table in the park, with one paper scene for each chapter.

The table, the cloth and the book itself belong to the town. The scenes are a file of their own (see bake_book.py),
so the browser only loads them when somebody opens the book.
"""

import math

import bmesh
from mathutils import Vector, noise

from bakery import FONT, bun, person, pretzel, robot, tin, van
from kit import arch, blob, box, lathe, pill, place, put, rand, slab, tube, words

SPOT, TOP = (-3.95, -5.5), 0.62  # the middle of the table, and how high its cloth is
WIDE, DEEP = 0.67, 0.45          # half a page spread: from the fold to the edge, and from the middle to the top
FLOOR = 0.079                    # the scenes stand this high above the cloth


def page_height(x):
    """The curve of an open page, from the fold outwards."""
    x = abs(x)
    return 0.02 + 0.06 * (1 - math.exp(-x / 0.045)) - 0.022 * (x / WIDE) ** 2


# ---------- what stands in the park ----------

def cloth(g):
    hx, hy, cell, cols, rows = 0.9, 0.56, 0.1, 21, 14

    def drape(u, v):
        ex, ey = max(0, abs(u) - hx), max(0, abs(v) - hy)
        fall, wave = max(ex, ey), 1 + 0.55 * math.sin((u if ey > ex else v) * 21)
        x = math.copysign(min(abs(u), hx) + ex * 0.26 * wave, u)
        y = math.copysign(min(abs(v), hy) + ey * 0.26 * wave, v)
        return Vector((x, y, -fall * 0.97 - (0.006 if fall else 0)))
    for tone in range(3):  # white, pink and red squares, like a picnic cloth
        bm, n = bmesh.new(), 3
        for i in range(cols):
            for j in range(rows):
                if (i % 2) + (j % 2) != tone:
                    continue
                u0, v0 = (i - cols / 2) * cell, (j - rows / 2) * cell
                grid = [[bm.verts.new(drape(u0 + cell * a / n, v0 + cell * b / n)) for b in range(n + 1)] for a in range(n + 1)]
                for a in range(n):
                    for b in range(n):
                        bm.faces.new([grid[a][b], grid[a + 1][b], grid[a + 1][b + 1], grid[a][b + 1]])
        put(bm, "guava" if tone == 2 else "milk", g, (0, 0, TOP), fine=True, sharp=80, gloss=0.0, shade=(lambda p: ("guava", 0.42)) if tone == 1 else None)


def closed_parts(g):
    """The covers and the paper under the open pages."""
    box((WIDE * 2 + 0.1, DEEP * 2 + 0.08, 0.022), (0, 0, TOP + 0.002), "pool", g, r=0.009, fine=True)
    steps = [i / 22 * WIDE for i in range(23)]
    for s in (-1, 1):
        outline = [(s * x, page_height(x)) for x in steps] + [(s * WIDE, 0.022), (0, 0.022)]
        slab(outline, DEEP * 2, (0, 0, TOP), "paper", g, r=0, fine=True)
        for k in range(3):  # the edges of the sheets
            box((0.004, DEEP * 2 - 0.02, 0.003), (s * (WIDE + 0.001), 0, TOP + 0.032 + k * 0.008), "crumb", g, r=0, fine=True)
    tube([(0.1, 0.42, page_height(0.1) + TOP), (0.1, 0.0, page_height(0.1) + TOP + 0.002), (0.1, -DEEP, page_height(0.1) + TOP + 0.002), (0.12, -DEEP - 0.05, TOP + 0.02), (0.13, -0.57, TOP - 0.02), (0.13, -0.6, TOP - 0.14)],
         0.011, "mango", g, seg=6)


def picnic(g="town"):
    with place(*SPOT):
        for k in range(5):
            box((1.8, 0.208, 0.045), (0, -0.436 + k * 0.218, TOP - 0.052), "wood", g, r=0.012)
        for x in (-0.62, 0.62):
            box((0.09, 1.0, 0.07), (x, 0, TOP - 0.12), "wood2", g, r=0.015)
            for s in (-1, 1):
                box((0.085, 0.085, TOP - 0.08), (x, s * 0.4, -0.02), "wood2", g, r=0.015, rot=(s * 13, 0, 0))
        box((1.24, 0.07, 0.07), (0, 0, 0.27), "wood2", g, r=0.015)
        cloth(g)
        closed_parts(g)
        for x, y, top in ((-1.28, 0.1, "mango"), (1.3, 0.22, "pool")):  # two stools
            lathe([(0, 0.34), (0.19, 0.34), (0.215, 0.36), (0.215, 0.4), (0.18, 0.43), (0, 0.435)], (x, y, 0), top, g, seg=26)
            for a in range(3):
                t = a * 2.094 + 0.5
                tube([(x + 0.11 * math.cos(t), y + 0.11 * math.sin(t), 0.35), (x + 0.19 * math.cos(t), y + 0.19 * math.sin(t), 0)], 0.022, "wood2", g, seg=8)


# ---------- small things the scenes share ----------

def stage(paint, w=1.06, d=0.5, y=0.12):
    """The card a scene is glued to."""
    slab([(x * w / 2, z * d / 2) for x, z in ((-1, -0.8), (-0.93, -1), (0.93, -1), (1, -0.8), (1, 0.8), (0.93, 1), (-0.93, 1), (-1, 0.8))], 0.014, (0, y, 0.007), paint, "pop", r=0.004, rot=(-90, 0, 0), fine=True)


def star(r, inner=0.5, n=5):
    return [((r if i % 2 == 0 else r * inner) * math.sin(math.pi * i / n), (r if i % 2 == 0 else r * inner) * math.cos(math.pi * i / n)) for i in range(2 * n)]


def heart(r, n=30):
    out = []
    for i in range(n):
        t = 2 * math.pi * i / n
        if 0.02 < abs(math.sin(t)) < 0.45:
            continue  # next to the tip and the dip the points lie so close together that a soft edge would fold over
        out.append((r * 16 * math.sin(t) ** 3 / 17, r * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 17))
    return out


def disc(r, n=28):
    return [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n)) for i in range(n)]


def gear(r, teeth, at, paint, turn=0.0):
    out = []
    for i in range(teeth):
        a = 2 * math.pi * i / teeth + turn
        w = math.pi / teeth
        for da, k in ((-w * 0.95, 0.82), (-w * 0.55, 0.84), (-w * 0.38, 1), (w * 0.38, 1), (w * 0.55, 0.84)):
            out.append((r * k * math.cos(a + da), r * k * math.sin(a + da)))
    slab(out, 0.05, at, paint, "pop", r=0.006, fine=True)
    lathe(pill(r * 0.3, 0.075, 0.3), (at[0], at[1] + 0.037, at[2]), "milk", "pop", seg=18, rot=(90, 0, 0))


def dots(points, r, paint):
    for p in points:
        blob(r, p, paint, "pop", rough=0, detail=2)


def arc(a, b, high, n, lean=0.0):
    """Points on a bow from a to b."""
    out = []
    for i in range(n):
        t = i / (n - 1)
        out.append(tuple(p + (q - p) * t for p, q in zip(a, b)))
        out[-1] = (out[-1][0], out[-1][1] + lean * math.sin(math.pi * t), out[-1][2] + high * math.sin(math.pi * t))
    return out


def little_shop(w, h, wall, trim, sign=None):
    """A tiny Crumb, front at y = 0."""
    d = w * 0.62
    box((w, d, h), (0, d / 2, 0), wall, "pop", r=0.008, fine=True)
    box((w + 0.026, d + 0.026, 0.026), (0, d / 2, h), trim, "pop", r=0.008, fine=True)
    box((w * 0.5, 0.012, h * 0.4), (-w * 0.17, -0.001, h * 0.2), "ink", "pop", r=0.004, fine=True)
    box((w * 0.44, 0.014, h * 0.32), (-w * 0.17, -0.003, h * 0.24), "mango2", "pop", r=0.003, fine=True)
    slab(arch(w * 0.24, h * 0.6), 0.016, (w * 0.3, -0.001, 0), trim, "pop", r=0.004, fine=True)
    n = 6
    for i in range(n):
        box((w * 1.04 / n, 0.085, 0.012), ((i - (n - 1) / 2) * w * 1.04 / n, -0.036, h * 0.7), "guava" if i % 2 else "milk", "pop", r=0.004, rot=(24, 0, 0), fine=True)
    if sign:
        box((w * 0.72, 0.02, h * 0.24), (0, -0.008, h * 0.86), trim, "pop", r=0.006, fine=True)
        words(sign, (0, -0.02, h * 0.98), h * 0.2, "mango", "pop", deep=0.005, fat=0.002, font=FONT)


def little_house(w, d, h, wall, roof):
    box((w, d, h), (0, 0, 0), wall, "pop", r=0.006, cuts=[("z", h * 0.12), ("z", h * 0.5), ("z", h * 0.86)], fine=True)
    slab([(-w / 2 - 0.014, 0), (w / 2 + 0.014, 0), (0.012, w * 0.55), (-0.012, w * 0.55)], d + 0.03, (0, 0, h - 0.004), roof, "pop", r=0.005, cuts=[("z", w * 0.12), ("z", w * 0.4), ("y", 0)], fine=True)
    for x in (-w * 0.22, w * 0.22):
        for z in (h * 0.24, h * 0.62):
            box((w * 0.2, 0.01, h * 0.2), (x, -d / 2 - 0.002, z), "mango2", "pop", r=0.003, fine=True)


# ---------- the thirteen scenes ----------

def first_order():
    stage("mint")
    with place(0.27, 0.12):
        little_shop(0.4, 0.42, "milk", "pool", "Crumb")
    with place(-0.36, 0.1, 0, -14):  # a phone, standing up
        box((0.19, 0.026, 0.36), (0, 0, 0.012), "ink", "pop", r=0.012, seg=4, fine=True)
        box((0.165, 0.01, 0.315), (0, -0.011, 0.034), "sky", "pop", r=0.004, fine=True)
        box((0.12, 0.012, 0.11), (0, -0.014, 0.2), "milk", "pop", r=0.005, fine=True)
        with place(0, -0.022, 0.222, 0, 0.17):
            pretzel("pop")
        box((0.12, 0.014, 0.04), (0, -0.015, 0.07), "guava", "pop", r=0.006, fine=True)
        for k in range(2):
            box((0.12 - k * 0.04, 0.012, 0.014), (-k * 0.02, -0.014, 0.165 - k * 0.026), "milk", "pop", r=0.003, fine=True)
    way = arc((-0.34, 0.06, 0.42), (0.2, 0.1, 0.56), 0.13, 12)
    dots(way[:5] + way[7:], 0.0105, "guava")
    with place(way[5][0] + 0.025, 0.06, way[5][2] - 0.045):  # the order, on its way in an envelope
        slab([(-0.075, 0), (0.075, 0), (0.075, 0.1), (-0.075, 0.1)], 0.016, (0, 0, 0), "milk", "pop", r=0.005, rot=(0, -8, 0), fine=True)
        tube([(-0.07, -0.009, 0.105), (0.007, -0.011, 0.05), (0.075, -0.009, 0.085)], 0.0045, "guava", "pop", seg=6)
    dots(arc((0.06, -0.02, 0.05), (-0.22, -0.03, 0.05), 0.1, 6), 0.009, "mango")
    with place(-0.08, -0.05, 0.1, 10, 0.4):
        bun("pop")


def the_menu():
    stage("mango2")
    for x in (-0.27, 0.27):
        tube([(x, 0.19, 0), (x * 0.9, 0.225, 0.64)], 0.016, "wood2", "pop", seg=8)
    with place(0, 0.12, 0.09):
        slab([(-0.33, 0), (0.33, 0), (0.33, 0.52), (-0.33, 0.52)], 0.04, (0, 0, 0), "wood", "pop", r=0.012, rot=(-6, 0, 0), fine=True)
        slab([(-0.295, 0.035), (0.295, 0.035), (0.295, 0.485), (-0.295, 0.485)], 0.046, (0, 0, 0), "ink", "pop", r=0.004, rot=(-6, 0, 0), fine=True)
        words("Menu", (0, 0.018, 0.42), 0.125, "milk", "pop", deep=0.006, fat=0.003, rot=(-6, 0, 0), font=FONT)
        box((0.2, 0.012, 0.2), (-0.155, -0.006, 0.09), "sky", "pop", r=0.006, rot=(-6, 0, 0), fine=True)
        with place(-0.155, -0.02, 0.135, 0, 0.36):
            pretzel("pop")
        for k in range(3):
            z = 0.27 - k * 0.08
            lathe(pill(0.013, 0.012, 0.8), (0.0, -0.0 + z * 0.09 - 0.014, z), ("guava", "mango", "mint")[k], "pop", seg=14, rot=(84, 0, 0))
            box((0.2 - k * 0.035, 0.01, 0.022), (0.135 - k * 0.0175, -0.018 + z * 0.09, z - 0.011), "milk", "pop", r=0.004, rot=(-6, 0, 0), fine=True)
    for text, side, z, paint in (("h1", -1, 0.5, "guava"), ("img", -1, 0.27, "pool"), ("ul", 1, 0.35, "berry")):  # the tag of every piece
        x = side * 0.42
        slab([(-0.08, 0), (0.08, 0), (0.08, 0.085), (-0.08, 0.085)] if side < 0 else [(-0.065, 0), (0.065, 0), (0.065, 0.085), (-0.065, 0.085)], 0.02, (x, 0.1, z), paint, "pop", r=0.008, fine=True)
        words(text, (x, 0.087, z + 0.043), 0.075, "milk", "pop", deep=0.004, fat=0.0025, font=FONT)
        tube([(x - side * 0.06, 0.11, z + 0.04), (side * 0.31, 0.12, z + 0.04)], 0.006, paint, "pop", seg=6)


def fresh_paint():
    stage("sky")
    with place(-0.08, 0.14):
        lathe([(0, 0), (0.29, 0), (0.29, 0.015), (0.06, 0.02), (0.05, 0.09), (0.3, 0.1), (0.3, 0.112), (0, 0.112)], (0, 0, 0), "steel", "pop", seg=40)
        for r, z, h, paint in ((0.25, 0.112, 0.17, "guava"), (0.175, 0.282, 0.14, "mango"), (0.105, 0.422, 0.11, "pool2")):
            rows = [(0, 0), (r, 0)] + [(r, h * k / 9) for k in range(1, 9)] + [(r - 0.012, h), (0, h)]
            lathe(rows, (0, 0, z), "chalk", "pop", seg=72, shade=lambda p, paint=paint: (paint, (p.x + 0.075 + 0.02 * math.sin(p.z * 70)) * 60))
            for i in range(18):  # icing drips, only where it is painted already
                a = -math.pi / 2 + math.pi * (i + 0.5) / 18
                if i % 2:
                    blob(0.015, (r * math.cos(a), r * math.sin(a), z + h - 0.012 - 0.012 * (i % 4)), "milk", "pop", squash=(1, 1, 1.7), rough=0, detail=2)
        blob(0.036, (0, 0, 0.56), "guava2", "pop", rough=0)
        tube([(0, 0, 0.59), (0.012, 0, 0.625), (0.035, 0, 0.645)], 0.004, "leaf3", "pop", seg=6)
    with place(0.4, 0.05):  # a pot of paint and the brush
        lathe([(0, 0), (0.085, 0), (0.09, 0.008), (0.09, 0.15), (0.096, 0.158), (0.082, 0.158), (0.08, 0.13), (0, 0.13)], (0, 0, 0), "steel", "pop")
        lathe([(0, 0), (0.081, 0), (0, 0.004)], (0, 0, 0.134), "guava", "pop")
        blob(0.03, (0.03, -0.088, 0.12), "guava", "pop", squash=(1, 0.5, 1.9), rough=0, detail=2)
        tube([(-0.02, 0.0, 0.13), (-0.06, 0, 0.24)], [0.03, 0.034], "guava", "pop", seg=12)
        tube([(-0.058, 0, 0.235), (-0.078, 0, 0.29)], [0.035, 0.026], "steel2", "pop", seg=12)
        tube([(-0.078, 0, 0.29), (-0.12, 0, 0.4), (-0.17, 0, 0.53)], [0.02, 0.024, 0.012], "wood", "pop", seg=12)
    for k, paint in enumerate(("guava", "mango", "pool2", "berry")):
        lathe(pill(0.034, 0.012, 0.6), (-0.46 + k * 0.004, -0.08 + k * 0.105, 0.012), paint, "pop", seg=22)


def the_mixer():
    stage("icing")
    for s in (-1, 1):  # curly braces: the machine is code
        bend = [(-0.075, 0.27), (-0.02, 0.262), (0.004, 0.225), (0.004, 0.12), (0.012, 0.05), (0.052, 0.012), (0.062, 0)]
        line = bend + [(x, -z) for x, z in reversed(bend[:-1])]
        tube([(s * (0.41 + x), 0.24, 0.32 + z) for x, z in line], 0.026, "pool", "pop", seg=14)
        for z in (0.59, 0.05):
            blob(0.026, (s * (0.41 - 0.075), 0.24, z), "pool", "pop", rough=0, detail=2)
    with place(-0.03, 0.14, 0, 0, 1.0):
        box((0.42, 0.24, 0.05), (0, 0, 0), "guava", "pop", r=0.022, seg=4, fine=True)
        box((0.12, 0.16, 0.36), (0.14, 0, 0.03), "guava", "pop", r=0.045, seg=5, fine=True)
        lathe([(0, 0), (0.05, 0.004), (0.082, 0.03), (0.09, 0.1), (0.088, 0.26), (0.07, 0.34), (0.03, 0.375), (0, 0.378)], (0.2, 0, 0.42), "guava", "pop", seg=30, rot=(0, -90, 0))
        lathe(pill(0.032, 0.02, 0.6), (-0.178, 0, 0.42), "steel", "pop", seg=20, rot=(0, 90, 0))
        lathe([(0, 0), (0.05, 0), (0.05, 0.012), (0.095, 0.05), (0.118, 0.12), (0.12, 0.165), (0.112, 0.165), (0.1, 0.13), (0, 0.12)], (-0.09, 0, 0.05), "steel", "pop", seg=34)
        blob(0.092, (-0.09, 0, 0.175), "crumb", "pop", squash=(1, 1, 0.42), rough=0.12, seed=4)
        tube([(-0.09, 0, 0.35), (-0.09, 0, 0.27)], 0.014, "steel2", "pop")
        for a in range(4):
            t = a * math.pi / 4
            c, s = math.cos(t), math.sin(t)
            tube([(-0.09, 0, 0.28), (-0.09 + 0.045 * c, 0.045 * s, 0.24), (-0.09 + 0.04 * c, 0.04 * s, 0.2), (-0.09, 0, 0.175), (-0.09 - 0.04 * c, -0.04 * s, 0.2), (-0.09 - 0.045 * c, -0.045 * s, 0.24), (-0.09, 0, 0.28)], 0.004, "steel", "pop", seg=6)
        lathe(pill(0.03, 0.02, 0.6), (0.14, -0.078, 0.27), "mango", "pop", seg=20, rot=(90, 0, 0))
        tube([(0.14, -0.09, 0.27), (0.14, -0.1, 0.31)], 0.007, "ink", "pop", seg=8)
    gear(0.085, 10, (0.31, 0.1, 0.12), "mango")
    gear(0.062, 8, (0.33, 0.1, 0.262), "pool2", 0.3)


def right_tin():
    stage("sky")
    with place(0, 0.2):
        slab([(-0.47, 0), (0.47, 0), (0.47, 0.4), (-0.47, 0.4)], 0.05, (0, 0, 0), "wood", "pop", r=0.02, seg=3, fine=True)
        slab([(-0.44, 0.03), (0.44, 0.03), (0.44, 0.37), (-0.44, 0.37)], 0.056, (0, 0, 0), "crumb", "pop", r=0.006, fine=True)
        shapes = ((-0.29, star(0.12)), (0.0, heart(0.115)), (0.29, disc(0.105)))
        for x, outline in shapes:
            slab([(a * 1.1, b * 1.1) for a, b in outline], 0.02, (x, -0.024, 0.205), "ink", "pop", r=0.003, fine=True)
            tube([(a * 1.13, 0, b * 1.13) for a, b in outline], 0.0085, "steel", "pop", seg=6, closed=True, at=(x, -0.034, 0.205))
    slab(heart(0.105), 0.045, (0, 0.165, 0.205), "guava", "pop", r=0.012, seg=3, cuts=[("z", -0.05), ("z", 0), ("z", 0.03), ("x", 0.045), ("x", -0.045)], fine=True)
    slab(star(0.11), 0.05, (-0.27, 0.03, 0.225), "mango", "pop", r=0.012, seg=3, rot=(0, 10, 12), fine=True)
    tube([(-0.28, 0.06, 0.22), (-0.29, 0.14, 0.21)], 0.004, "steel2", "pop", seg=6)
    with place(0.34, -0.04):  # a square does not fit in a round hole
        slab([(-0.085, 0), (0.085, 0), (0.085, 0.17), (-0.085, 0.17)], 0.05, (0, 0, 0.004), "pool2", "pop", r=0.014, seg=3, rot=(-14, 0, 0), fine=True)
        for s in (-1, 1):
            box((0.13, 0.02, 0.024), (0, -0.006, 0.078), "milk", "pop", r=0.006, rot=(-14, s * 45, 0), fine=True)


def one_mould():
    stage("mango2")
    box((0.92, 0.38, 0.05), (0, 0.13, 0.07), "steel2", "pop", r=0.02, seg=3, fine=True)
    for x in (-0.42, 0.42):
        box((0.05, 0.3, 0.075), (x, 0.13, 0), "steel2", "pop", r=0.012, fine=True)
    tops = ("guava", "mango", "berry", "pool2", "icing", "leaf2", "blue", "guava2")
    for i in range(8):
        x, y = -0.33 + (i % 4) * 0.22, 0.04 + (i // 4) * 0.18
        up = 0.15 if i == 2 else 0
        with place(x, y, 0.1 + up):
            waves = [(0.058 if k % 2 else 0.066, 0) for k in range(2)]
            lathe([(0, 0), (waves[0][0], 0), (0.08, 0.075), (0.074, 0.08), (0, 0.08)], (0, 0, 0), "milk", "pop", seg=22)
            for k in range(11):
                a = 2 * math.pi * k / 11
                tube([(0.0605 * math.cos(a), 0.0605 * math.sin(a), 0.002), (0.0805 * math.cos(a), 0.0805 * math.sin(a), 0.075)], 0.0055, tops[i], "pop", seg=5)
            lathe([(0, 0), (0.088, 0.0), (0.097, 0.018), (0.082, 0.05), (0.046, 0.075), (0.02, 0.09), (0, 0.094)], (0, 0, 0.076), tops[i], "pop", seg=24)
            blob(0.02, (0, 0, 0.175), "milk" if i % 2 else "guava2", "pop", rough=0, detail=2)
    slab([(-0.24, 0), (0.24, 0), (0.24, 0.11), (-0.24, 0.11)], 0.018, (0, -0.105, 0.004), "pool", "pop", r=0.01, rot=(-12, 0, 0), fine=True)
    words("<Muffin />", (0, -0.107, 0.06), 0.082, "milk", "pop", deep=0.004, fat=0.002, rot=(-12, 0, 0), font=FONT)


def every_version():
    stage("mint")
    y = 0.14
    trunk = [(-0.47 + i * 0.047, y, 0.17 + 0.07 * math.sin(i * 0.24)) for i in range(21)]
    tube(trunk, 0.017, "pool", "pop", seg=12)
    side = [(-0.24, y, 0.215), (-0.2, y, 0.25), (-0.16, y, 0.34), (-0.1, y, 0.41), (0.0, y, 0.43), (0.09, y, 0.42), (0.17, y, 0.37), (0.21, y, 0.27), (0.25, y, 0.205)]
    tube(side, 0.014, "guava", "pop", seg=12)
    for x, z in ((-0.42, 0.18), (-0.24, 0.215), (0.02, 0.235), (0.25, 0.2), (0.42, 0.165)):
        blob(0.045, (x, y, z), "mango", "pop", rough=0)
        tube([(x, y, z - 0.03), (x, y, 0)], 0.007, "wood2", "pop", seg=6)
    for x, z in ((-0.1, 0.41), (0.09, 0.42)):
        blob(0.045, (x, y, z), "guava", "pop", rough=0)
    tube([(0.42, y, 0.2), (0.42, y, 0.42)], 0.008, "wood", "pop", seg=8)
    slab([(0, 0), (0.15, 0.045), (0, 0.1)], 0.014, (0.425, y, 0.315), "guava", "pop", r=0.004, fine=True)
    for x, back, paint in ((-0.34, 0.02, "milk"), (-0.02, -0.02, "chalk"), (0.3, 0.02, "milk")):  # saved recipe cards
        slab([(-0.085, 0), (0.085, 0), (0.085, 0.115), (-0.085, 0.115)], 0.012, (x, back - 0.02, 0.0), paint, "pop", r=0.006, rot=(-16, 0, 0), fine=True)
        box((0.13, 0.008, 0.016), (x, back - 0.018, 0.082), "guava", "pop", r=0.003, rot=(-16, 0, 0), fine=True)
        for k in range(2):
            box((0.13 - k * 0.04, 0.008, 0.009), (x - k * 0.02, back - 0.024, 0.055 - k * 0.022), "steel", "pop", r=0.002, rot=(-16, 0, 0), fine=True)


def the_hatch():
    stage("sky")
    with place(0, 0.2):
        slab([(-0.46, 0), (0.46, 0), (0.46, 0.6), (-0.46, 0.6)], 0.05, (0, 0.09, 0), "pool", "pop", r=0.012, fine=True)
        slab([(x, 0.1 + z) for x, z in arch(0.6, 0.45)], 0.056, (0, 0.09, 0), "mint", "pop", r=0.004, fine=True)
        tube([(x, 0, 0.1 + z) for x, z in arch(0.61, 0.455)[1:] + [(-0.305, 0)]], 0.014, "milk", "pop", seg=8, at=(0, 0.06, 0))
    with place(0, 0.17, 0.02, 0, 0.42):
        robot("pop")
    box((0.94, 0.2, 0.03), (0, 0.07, 0.165), "wood", "pop", r=0.01, seg=3, fine=True)
    box((0.9, 0.16, 0.165), (0, 0.08, 0), "guava", "pop", r=0.006, fine=True)
    for i in range(6):
        box((0.012, 0.006, 0.13), (-0.375 + i * 0.15, -0.001, 0.018), "guava2", "pop", r=0.002, fine=True)
    with place(-0.33, 0.05, 0.195):  # the bell
        lathe([(0, 0), (0.058, 0), (0.06, 0.008), (0.056, 0.012), (0.046, 0.04), (0.02, 0.058), (0, 0.06)], (0, 0, 0), "mango", "pop", seg=26, gloss=0.6)
        blob(0.0105, (0, 0, 0.066), "ink", "pop", rough=0, detail=2)
    with place(0.31, 0.04, 0.195):
        lathe([(0, 0), (0.06, 0), (0.092, 0.012), (0.094, 0.017), (0.05, 0.012), (0, 0.012)], (0, 0, 0), "milk", "pop", seg=28)
        with place(0, 0, 0.012, 0, 0.36):
            bun("pop")
    slab([(-0.15, 0), (0.15, 0), (0.15, 0.1), (-0.15, 0.1)], 0.018, (0, -0.06, 0.004), "milk", "pop", r=0.01, rot=(-14, 0, 0), fine=True)
    words("200 OK", (0, -0.066, 0.053), 0.078, "leaf3", "pop", deep=0.004, fat=0.0022, rot=(-14, 0, 0), font=FONT)


def the_drawers():
    stage("icing")
    with place(-0.1, 0.2):
        box((0.7, 0.24, 0.56), (0, 0, 0.02), "pool", "pop", r=0.016, seg=3, fine=True)
        box((0.74, 0.28, 0.026), (0, 0, 0.575), "wood", "pop", r=0.009, fine=True)
        for r in range(4):
            for c in range(4):
                x, z = -0.255 + c * 0.17, 0.05 + r * 0.131
                pulled = 0.15 if (r, c) == (1, 2) else 0
                paint = ("mint", "mint", "mango", "mint", "guava", "mint", "mint")[(r * 4 + c * 3) % 7]
                if pulled:
                    paint = "mango"
                    box((0.135, pulled, 0.085), (x, -0.12 - pulled / 2 + 0.01, z + 0.01), "wood", "pop", r=0.003, fine=True)
                    for k in range(5):
                        box((0.1, 0.01, 0.1), (x, -0.135 - k * 0.022, z + 0.03 + (k % 2) * 0.012), ("milk", "crumb", "guava", "milk", "crumb")[k], "pop", r=0.003, fine=True)
                box((0.152, 0.024, 0.114), (x, -0.118 - pulled, z), paint, "pop", r=0.009, seg=3, fine=True)
                box((0.07, 0.01, 0.034), (x, -0.13 - pulled, z + 0.062), "milk", "pop", r=0.003, fine=True)
                blob(0.0105, (x, -0.138 - pulled, z + 0.036), "steel2", "pop", rough=0, detail=2)
        with place(-0.2, 0, 0.6, 0, 0.4):
            tin("pop")
    with place(0.4, 0.04, 0.22, -8):  # the looking glass
        tube([(0.115 * math.cos(2 * math.pi * k / 36), 0, 0.115 * math.sin(2 * math.pi * k / 36)) for k in range(36)], 0.016, "guava", "pop", seg=10, closed=True)
        lathe(pill(0.108, 0.01, 0.5), (0, 0.005, 0), "sky", "pop", seg=36, rot=(90, 0, 0))
        tube([(-0.02, 0, -0.125), (-0.045, 0, -0.215)], [0.018, 0.022], "ink", "pop", seg=12)


def lock_up():
    stage("haze")
    shield = [(-0.27, 0.6), (-0.14, 0.61), (0, 0.66), (0.14, 0.61), (0.27, 0.6), (0.275, 0.4), (0.25, 0.25), (0.17, 0.12), (0, 0.02), (-0.17, 0.12), (-0.25, 0.25), (-0.275, 0.4)]
    with place(0, 0.26):
        slab(shield, 0.04, (0, 0, 0), "milk", "pop", r=0.012, seg=3, fine=True)
        slab([(x * 0.88, 0.04 + z * 0.885) for x, z in shield], 0.05, (0, 0, 0), "pool2", "pop", r=0.006, fine=True)
    with place(0, 0.1):
        tube([(-0.105, 0, 0.2), (-0.105, 0, 0.36)] + [(0.105 * math.cos(math.pi - math.pi * k / 14), 0, 0.37 + 0.105 * math.sin(math.pi * k / 14)) for k in range(15)] + [(0.105, 0, 0.36), (0.105, 0, 0.2)], 0.027, "steel", "pop", seg=14)
        box((0.33, 0.13, 0.26), (0, 0, 0), "mango", "pop", r=0.04, seg=5, fine=True)
        lathe(pill(0.034, 0.012, 0.4), (0, -0.06, 0.155), "ink", "pop", seg=22, rot=(90, 0, 0))
        slab([(-0.013, 0.062), (0.013, 0.062), (0.018, 0.0), (-0.018, 0.0)], 0.02, (0, -0.062, 0.078), "ink", "pop", r=0.003, fine=True)
    with place(0.37, 0.0, 0.0, -24):  # the key, leaning on nothing but itself
        tube([(0.055 * math.cos(2 * math.pi * k / 24), 0, 0.265 + 0.055 * math.sin(2 * math.pi * k / 24)) for k in range(24)], 0.017, "guava", "pop", seg=10, closed=True)
        tube([(0, 0, 0.21), (0, 0, 0.012)], 0.0155, "guava", "pop", seg=12)
        for z, w in ((0.03, 0.06), (0.075, 0.045)):
            box((w, 0.024, 0.024), (w / 2, 0, z), "guava", "pop", r=0.005, fine=True)
    for k in range(4):  # a password nobody can read
        lathe(pill(0.019, 0.012, 0.6), (-0.46 + k * 0.057, -0.06, 0.016), "mango", "pop", seg=18)
    box((0.27, 0.085, 0.017), (-0.375, -0.06, 0), "ink", "pop", r=0.006, fine=True)


def open_to_all():
    stage("mint")

    def land(p):
        return "leaf", (noise.noise(p * 5.2 + Vector((3.1, 0.4, 1.7))) - 0.13) * 26
    with place(0, 0.16):
        lathe([(0, 0), (0.17, 0), (0.18, 0.012), (0.15, 0.03), (0.04, 0.05), (0.028, 0.09), (0, 0.09)], (0, 0, 0), "wood2", "pop", seg=32)
        tube([(0.275 * math.cos(a), 0, 0.355 + 0.275 * math.sin(a)) for a in (math.radians(-90 + 23 + k * 10) for k in range(19))], 0.012, "mango", "pop", seg=8)
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=5, radius=0.245)
        put(bm, "blue", "pop", (0, 0, 0.355), sharp=80, shade=land, fine=True, gloss=0.5)
        for a, b, paint in ((-62, 18, "guava"), (-118, 34, "mango"), (-95, -14, "berry")):  # a flag for every city that can open it
            a, b = math.radians(a), math.radians(b)
            way = Vector((math.cos(a) * math.cos(b), math.sin(a) * math.cos(b), math.sin(b)))
            foot = Vector((0, 0, 0.355)) + way * 0.24
            tip = foot + way * 0.03 + Vector((0, 0, 0.09))
            tube([foot, tip], 0.0045, "milk", "pop", seg=6)
            slab([(0, 0), (0.055, 0.017), (0, 0.036)], 0.007, (tip.x, tip.y, tip.z - 0.037), paint, "pop", r=0.002, fine=True)
    with place(0.4, 0.06, 0.0, 12, 0.2):
        van("pop")
    with place(-0.37, 0.08, 0.43, 0, 1.35):  # a paper plane carries the page away
        for s in (-1, 1):
            slab([(-0.1, 0), (0.1, 0.02), (-0.1, 0.075 * 1)], 0.005, (0, s * 0.002, 0), "milk" if s > 0 else "chalk", "pop", r=0, rot=(s * 62, -14, 0), fine=True)
    dots([(-0.24 - 0.012 * k * k, 0.09, 0.44 - 0.045 * k) for k in range(-1, 4)][1:], 0.008, "guava")


def the_queue():
    stage("stone")
    for x, wall, trim in ((-0.35, "icing", "guava2"), (0, "milk", "pool"), (0.35, "mango2", "blue")):
        with place(x, 0.2):
            little_shop(0.3, 0.34, wall, trim, "Crumb" if x == 0 else None)
    looks = (("a", "mango", "skinA", None), ("b", "guava", "skinB", "ink"), ("c", "blue", "skinC", None), ("d", "leaf", "skinB", "mango"), ("e", "berry", "skinA", "milk"), ("f", "pool", "skinC", "guava"))
    for i, (x, y) in enumerate(((-0.27, 0.05), (-0.43, -0.03), (0.02, 0.04), (0.15, -0.06), (0.34, 0.05), (0.47, -0.03))):
        with place(x, y, 0.012, 160 + i * 9, 0.27):
            person("pop", *looks[i][1:])
    with place(0, 0.16, 0.42):  # the one who shows the way: three arrows
        for x, lean in ((-0.2, 34), (0, 0), (0.2, -34)):
            slab([(0, 0), (0.045, 0.06), (0.014, 0.06), (0.014, 0.11), (-0.014, 0.11), (-0.014, 0.06), (-0.045, 0.06)], 0.016, (x, 0, 0.03), "guava", "pop", r=0.004, rot=(0, lean, 0), cuts=[("z", 0.03), ("z", 0.058), ("z", 0.085)], fine=True)


def whole_town():
    stage("grass", d=0.56)
    rows = ((-0.42, 0.28, 0.15, 0.3, "pool2", "guava2"), (-0.24, 0.32, 0.14, 0.4, "icing", "berry"), (0.24, 0.32, 0.15, 0.36, "mint", "pool"), (0.42, 0.28, 0.15, 0.28, "mango", "wood2"), (-0.42, 0.06, 0.14, 0.19, "guava", "ink"), (0.42, 0.06, 0.14, 0.2, "blue", "mango"))
    for x, y, w, h, wall, roof in rows:
        with place(x, y):
            little_house(w, 0.13, h, wall, roof)
    with place(0, 0.1):
        little_shop(0.38, 0.32, "milk", "pool", "Crumb")
    with place(0, 0.22, 0.345):  # the crown of the town: a golden pretzel
        tube([(0, 0, 0), (0, 0, 0.09)], 0.012, "wood2", "pop", seg=8)
        with place(0, 0, 0.07, 0, 0.62):
            pretzel("pop")
    r = rand(5)
    for s in (-1, 1):  # flags from the shop to the houses
        line = [(s * (0.19 + 0.045 * k), 0.12 + 0.02 * k, 0.4 - 0.065 * math.sin(math.pi * k / 5) - 0.012 * k) for k in range(6)]
        tube(line, 0.003, "ink", "pop", seg=5)
        for k, (x, y, z) in enumerate(line[1:-1]):
            slab([(-0.02, 0), (0.02, 0), (0, -0.045)], 0.005, (x, y, z), ("guava", "mango", "berry", "leaf")[k], "pop", r=0.001, fine=True)
    for i in range(6):
        x, y = r.uniform(-0.3, 0.3), r.uniform(-0.1, 0.0)
        with place(x, y, 0.012, r.uniform(100, 260), 0.2):
            person("pop", ("mango", "guava", "blue", "leaf", "berry", "pool")[i], ("skinA", "skinB", "skinC")[i % 3], ("ink", None, "milk")[i % 3])
    for x, y in ((-0.29, 0.06), (0.29, 0.06)):
        tube([(x, y, 0), (x, y, 0.07)], 0.008, "wood2", "pop", seg=6)
        blob(0.05, (x, y, 0.115), "leaf", "pop", rough=0.2, seed=x * 9, detail=3)


def sheet():
    """The two open pages: words and drawings go on here in the browser. Its picture spans both pages."""
    bm, n = bmesh.new(), 48
    near = bm.loops.layers.uv.new("light")
    rows = [[bm.verts.new(((i / n * 2 - 1) * (WIDE - 0.004), y * (DEEP - 0.004), TOP + page_height((i / n * 2 - 1) * WIDE) + 0.0022)) for y in (-1, 1)] for i in range(n + 1)]
    for i in range(n):
        face = bm.faces.new([rows[i][0], rows[i + 1][0], rows[i + 1][1], rows[i][1]])
        for loop, (u, v) in zip(face.loops, ((i / n, 0), ((i + 1) / n, 0), ((i + 1) / n, 1), (i / n, 1))):
            loop[near].uv = (u, v)
    put(bm, "milk", "sheet", gloss=0.0)


# In the order of the chapters in src/story.js
SCENES = [first_order, the_menu, fresh_paint, the_mixer, right_tin, the_hatch, the_drawers, one_mould, every_version, open_to_all, the_queue, lock_up, whole_town]
