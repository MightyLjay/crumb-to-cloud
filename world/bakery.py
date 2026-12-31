"""Crumb: the shop, the kitchen behind its wall, and the town around it.

Pieces that never move: "town", "shop", "kitchen", and "front" (the wall that sinks away).
Everything else stays separate, because the browser moves it or switches it on:
bread_*  won in the shop's games      lamp_*  a finished room in the kitchen      pane_*  a finished lesson in the town
"""

import math
import sys
from pathlib import Path

import bmesh

sys.path.insert(0, str(Path(__file__).parent))
from kit import PIVOTS, arch, blob, box, lathe, pill, place, put, rand, slab, tube, words  # noqa: E402

FONT = str(Path(__file__).parent / "fonts" / "gabarito.woff2")  # a short path: Windows cannot open very long ones
W, D, H = 7.0, 5.0, 3.3  # the shop: wide, deep, high


def ring(r, z, n, start=0):
    return [(r * math.cos(start + 2 * math.pi * i / n), r * math.sin(start + 2 * math.pi * i / n), z) for i in range(n)]


# ---------- the breads ----------

def cuts(group, length, reach, skin, n, tilt, r=0.013):
    """Slashes in the crust. `skin(x, y)` is how high the bread is there, so each one follows its curve."""
    for i in range(n):
        x = (i - (n - 1) / 2) * length / n
        steps = [k / 4 - 1 for k in range(9)]
        tube([(x + tilt * s * reach, s * reach, skin(x + tilt * s * reach, s * reach) - r * 0.45) for s in steps], [r * (1 - abs(s) ** 3 * 0.75) for s in steps], "crumb", group, seg=8)


def pretzel(g):
    size, pts, thick = 0.082, [], []
    for i in range(97):
        t = (i / 96 * 2 - 1) * 4
        far = abs(t)
        x, z = (3.3 - 0.4 * t * t) * math.sin(t) * size, (2.5 - (2.5 - 0.3 * t * t) * math.cos(t)) * size
        cross = max(0, min(1, (far - 2.2) / 0.94))
        cross *= cross * (3 - 2 * cross)
        end = max(0, (far - math.pi) / (4 - math.pi))
        deep = (-0.032 - 0.014 * end) if t > 0 else (0.032 - 0.078 * end)  # one arm passes in front, and both ends rest on the ring
        pts.append((x, deep * cross, z + 0.045))
        thick.append(0.02 + 0.024 * math.cos(math.pi / 2 * far / 4) ** 0.7 if far < 4 else 0.014)
    tube(pts, thick, "crust2", g, seg=12, gloss=0.35)
    r = rand(3)
    for i in range(26):
        k = r.randrange(26, 71)
        x, y, z = pts[k]
        box((0.013, 0.013, 0.013), (x + r.uniform(-0.02, 0.02), y - thick[k] * 0.94, z + r.uniform(-0.018, 0.01)), "milk", g, r=0.003, seg=1, rot=(r.uniform(0, 90), 0, 45))


def toast(g):
    shape = [(-0.17, 0), (0.17, 0), (0.18, 0.2), (0.215, 0.25), (0.2, 0.33), (0.12, 0.37), (0, 0.375), (-0.12, 0.37), (-0.2, 0.33), (-0.215, 0.25), (-0.18, 0.2)]
    slab(shape, 0.09, (0, 0, 0), "crust", g, r=0.028, seg=4)
    slab([(x * 0.86, 0.022 + z * 0.88) for x, z in shape], 0.1, (0, 0, 0), "crumb", g, r=0.01)


def bun(g):
    lathe([(0, 0), (0.15, 0.005), (0.2, 0.05), (0.205, 0.11), (0.17, 0.18), (0.1, 0.225), (0, 0.24)], (0, 0, 0), "crust", g)
    lathe([(0.185, 0.135), (0.193, 0.15), (0.172, 0.195), (0.1, 0.24), (0, 0.256)], (0, 0, 0), "icing", g)
    lathe(pill(0.032, 0.055, 1), (0, 0, 0.25), "guava2", g, seg=16)


def croissant(g):
    for i in range(9):
        t = (i - 4) / 4
        a = t * 1.2
        r = 0.035 + 0.075 * (1 - t * t) ** 0.8
        lathe([(0, -0.055), (r * 0.72, -0.055), (r * 0.98, -0.02), (r, 0.015), (r * 0.8, 0.05), (0, 0.055)], (0.24 * math.sin(a), 0.16 - 0.24 * math.cos(a) + 0.04, r * 0.92), "crust" if i % 2 else "crust2", g, seg=20, rot=(0, 90, math.degrees(a)))


def tin(g):
    box((0.46, 0.2, 0.15), (0, 0, 0), "crust2", g, r=0.03, seg=3)
    for i in range(4):
        blob(0.092, (-0.165 + i * 0.11, 0, 0.16), "crust", g, squash=(0.78, 1.05, 0.85), rough=0.03, seed=i)


def bagel(g):
    tube(ring(0.13, 0.075, 40), 0.075, "crust", g, seg=18, closed=True, rot=(0, 0, 0))
    r = rand(5)
    for _ in range(46):
        a, b = r.uniform(0, 6.28), r.uniform(-0.9, 0.9)
        d = 0.13 + 0.076 * math.sin(b)
        lathe(pill(0.007, 0.018, 1, 2), (d * math.cos(a), d * math.sin(a), 0.074 + 0.073 * math.cos(b)), "seed", g, seg=6, rot=(80, 0, r.uniform(0, 360)))


def rye(g):
    blob(0.2, (0, 0, 0.12), "crust2", g, squash=(1.18, 0.86, 0.66), rough=0.04, shade=lambda p: ("crumb", 0.0))
    cuts(g, 0.34, 0.1, lambda x, y: 0.12 + 0.132 * math.sqrt(max(0, 1 - (x / 0.236) ** 2 - (y / 0.172) ** 2)), 3, 0.3, r=0.016)


def baguette(g):
    n = 24
    tube([((i / (n - 1) - 0.5) * 0.92, 0, 0.07) for i in range(n)], [0.012 + 0.062 * (1 - (abs(i / (n - 1) - 0.5) * 2) ** 4) for i in range(n)], "crust", g, seg=16)
    def skin(x, y):
        r = 0.012 + 0.062 * (1 - (abs(x / 0.92) * 2) ** 4)
        return 0.07 + math.sqrt(max(0, r * r - y * y))
    cuts(g, 0.74, 0.05, skin, 5, 1.3, r=0.012)


BREADS = {"web": pretzel, "html": toast, "css": bun, "js": croissant, "ts": tin, "server": bagel, "sql": rye, "ship": baguette}


# ---------- small things ----------

def plant(group, seed=0, pot="guava"):
    lathe([(0, 0), (0.11, 0), (0.15, 0.2), (0.17, 0.2), (0.17, 0.24), (0.13, 0.24), (0.12, 0.2), (0, 0.2)], (0, 0, 0), pot, group, seg=20)
    r = rand(seed)
    for i in range(22):
        a, lean, long = i * 2.4 + r.uniform(-0.3, 0.3), r.uniform(0.12, 0.62) * (1 - i / 40), r.uniform(0.26, 0.42)
        pts = [(lean * long * 1.5 * f ** 1.5, 0, 0.18 + i * 0.008 + long * 1.25 * (f - 0.42 * lean * f * f * 1.6)) for f in (k / 7 for k in range(8))]
        leaf(pts, r.uniform(0.045, 0.07), ("leaf", "leaf2", "leaf3")[i % 3], group, math.degrees(a))


def leaf(points, wide, paint, group, turn):
    """One blade: a thin strip that is widest in the middle and bends down at the tip."""
    n, c, s = len(points) - 1, math.cos(math.radians(turn)), math.sin(math.radians(turn))
    bm, rows = bmesh.new(), []
    for i, (x, y, z) in enumerate(points):
        w = wide * math.sin(math.pi * min(1, 0.12 + 0.88 * i / n)) ** 0.7 if i < n else 0.002
        rows.append([bm.verts.new((x * c - v * s, x * s + v * c, z + up)) for v, up in ((-w, 0.012), (0, 0), (w, 0.012), (0, -0.01))])
    for a, b in zip(rows, rows[1:]):
        for k in range(4):
            bm.faces.new([a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]])
    bm.faces.new(rows[0])
    bm.faces.new(rows[-1])
    put(bm, paint, group, sharp=70)


def tree(group, seed):
    r = rand(seed)
    h = r.uniform(0.7, 1.15)
    lathe([(0, 0), (0.15, 0), (0.09, 0.12), (0.07, h), (0, h)], (0, 0, 0), "wood2", group, seg=12)
    big, up = r.uniform(0.62, 0.74), h + 0.42
    blob(big * 0.86, (0, 0, up), "leaf3", group, rough=0.1, seed=seed, detail=3)
    for i in range(46):  # spread evenly over the crown
        z = 1 - 2 * (i + 0.5) / 46
        a, flat = i * 2.39996, math.sqrt(1 - z * z)
        blob(big * r.uniform(0.27, 0.36), (big * 0.78 * flat * math.cos(a), big * 0.78 * flat * math.sin(a), up + big * 0.74 * z), "leaf" if z < 0.35 else "leaf2", group, squash=(1, 1, 0.82), rough=0.2, seed=seed * 50 + i, detail=2)


def street_lamp(group):
    lathe([(0, 0), (0.1, 0), (0.1, 0.1), (0.05, 0.15), (0.035, 0.2), (0.033, 0.6), (0.03, 1.1), (0.028, 1.7), (0, 1.7)], (0, 0, 0), "ink", group, seg=12)
    lathe([(0, 0), (0.05, 0), (0.12, 0.1), (0.13, 0.13), (0.03, 0.2), (0, 0.22)], (0, 0, 1.68), "mango", group, seg=16)


def bench(group):
    for i in range(3):
        box((1.0, 0.1, 0.035), (0, -0.12 + i * 0.12, 0.28), "wood", group, r=0.012)
    for i in range(2):
        box((1.0, 0.035, 0.1), (0, 0.2, 0.42 + i * 0.13), "wood", group, r=0.012)
    for x in (-0.4, 0.4):
        box((0.05, 0.34, 0.28), (x, 0, 0), "ink", group, r=0.015)
        box((0.05, 0.05, 0.66), (x, 0.24, 0), "ink", group, r=0.015)


def van(g):
    side = [(-0.95, 0.2), (0.98, 0.2), (1.0, 0.55), (0.86, 0.68), (0.62, 1.12), (0.5, 1.2), (-0.88, 1.2), (-0.98, 1.1)]
    slab(side, 0.86, (0, 0, 0), "milk", g, r=0.07, seg=4)
    slab([(-0.99, 0.42), (1.02, 0.42), (1.02, 0.54), (-0.99, 0.54)], 0.885, (0, 0, 0), "guava", g, r=0.01)
    slab([(0.66, 0.7), (0.82, 0.7), (0.64, 1.05), (0.4, 1.05), (0.4, 0.7)], 0.88, (0, 0, 0), "ink", g, r=0.015)
    box((0.03, 0.7, 0.4), (0.853, 0, 0.695), "ink", g, r=0.012, rot=(0, -28.6, 0))
    for y in (-0.3, 0.3):
        lathe(pill(0.07, 0.04, 0.6), (0.985, y, 0.36), "mango2", g, seg=16, rot=(0, 90, 0))
    for x in (-0.58, 0.6):
        for y in (-0.44, 0.34):
            lathe(pill(0.2, 0.11, 0.5), (x, y + 0.11, 0.2), "ink", g, seg=24, rot=(90, 0, 0))
            lathe(pill(0.09, 0.13, 0.4), (x, y + 0.12, 0.2), "steel", g, seg=16, rot=(90, 0, 0))
    words("Crumb", (-0.28, -0.44, 0.86), 0.3, "pool", g, deep=0.006, fat=0.0075, font=FONT)
    words("Crumb", (-0.28, 0.44, 0.86), 0.3, "pool", g, deep=0.006, fat=0.0075, rot=(0, 0, 180), font=FONT)


def person(g, shirt, skin, hat=None):
    lathe([(0, 0), (0.13, 0), (0.15, 0.03), (0.135, 0.3), (0.085, 0.46), (0.05, 0.5), (0, 0.5)], (0, 0, 0), shirt, g, seg=20)
    for s in (-1, 1):
        tube([(s * 0.075, 0, 0.42), (s * 0.15, -0.02, 0.33), (s * 0.165, -0.06, 0.24)], [0.034, 0.034, 0.028], shirt, g, seg=8)
        blob(0.034, (s * 0.166, -0.07, 0.215), skin, g, rough=0, detail=2)
        blob(0.055, (s * 0.06, -0.06, 0.0), "ink", g, squash=(0.9, 1.4, 0.6), rough=0, detail=2)
    blob(0.115, (0, 0, 0.6), skin, g, rough=0, detail=3)
    if hat:
        lathe([(0, 0), (0.12, 0), (0.118, 0.05), (0.09, 0.09), (0, 0.11)], (0, 0, 0.635), hat, g, seg=20)
    else:
        blob(0.12, (0, 0.012, 0.622), "hair", g, squash=(1, 1, 0.85), rough=0.1, detail=2)
    for x in (-0.04, 0.04):
        lathe(pill(0.012, 0.01, 1, 2), (x, -0.106, 0.6), "ink", g, seg=8, rot=(90, 0, 0))


def robot(g):
    lathe([(0, 0), (0.2, 0), (0.23, 0.04), (0.23, 0.1), (0.17, 0.14), (0, 0.14)], (0, 0, 0), "ink", g)
    lathe([(0, 0.14), (0.2, 0.14), (0.26, 0.22), (0.27, 0.45), (0.22, 0.6), (0.09, 0.66), (0, 0.66)], (0, 0, 0), "mint", g)
    box((0.42, 0.34, 0.3), (0, 0, 0.7), "milk", g, r=0.1, seg=5)
    box((0.32, 0.04, 0.19), (0, -0.165, 0.755), "ink", g, r=0.05, seg=4)
    for x in (-0.07, 0.07):
        lathe(pill(0.028, 0.02, 1, 3), (x, -0.18, 0.86), "mango", g, seg=14, rot=(90, 0, 0))
    tube([(-0.05, -0.19, 0.805), (0, -0.192, 0.79), (0.05, -0.19, 0.805)], 0.008, "mango", g, seg=6)
    lathe([(0, 0), (0.15, 0), (0.155, 0.1), (0, 0.1)], (0, 0, 0.99), "milk", g)
    for i in range(6):
        blob(0.1, (0.1 * math.cos(i * 1.05), 0.1 * math.sin(i * 1.05), 1.13), "milk", g, rough=0.05, detail=2)
    for s in (-1, 1):
        tube([(s * 0.25, 0, 0.5), (s * 0.36, -0.04, 0.44), (s * 0.38, -0.18, 0.42)], 0.035, "ink", g)
        blob(0.055, (s * 0.38, -0.21, 0.42), "guava", g, rough=0)
    box((0.3, 0.03, 0.26), (0, -0.272, 0.2), "guava", g, r=0.012)


# ---------- the kitchen ----------

def kitchen(g="kitchen"):
    back = D - 0.2
    for x in (-3.31, 3.31):  # the room's own walls and ceiling, so its light is separate from the street's
        box((0.02, D - 0.38, H), (x, D / 2, 0.1), "butter", g, r=0)
    box((W - 0.38, 0.02, H), (0, back - 0.005, 0.1), "butter", g, r=0)
    box((W - 0.38, D - 0.38, 0.02), (0, D / 2, H + 0.07), "milk", g, r=0)
    for x in (-3.397, 3.397):
        box((0.19, 0.185, H - 0.01), (x, 0.0975, 0.1), "milk", g, r=0)
    box((W + 0.23, 0.15, 0.264), (0, -0.06, H + 0.035), "milk", g, r=0)
    box((W + 0.31, 0.04, 0.076), (0, -0.142, H + 0.297), "pool", g, r=0)
    box((W - 0.38, 0.23, 0.063), (0, 0.085, 0.1), "stone", g, r=0)
    box((W - 0.38, D - 0.4, 0.022), (0, D / 2, 0.126), "stone", g, r=0)  # under the tiles
    for i in range(14):  # a floor of tiles
        for j in range(9):
            box((0.47, 0.5, 0.03), (-3.12 + i * 0.48, 0.42 + j * 0.51, 0.13), "pool" if (i + j) % 2 else "chalk", g, r=0.008, seg=1)
    for i in range(22):  # tiles on the back wall
        for j in range(5):
            if -2.75 < -3.15 + i * 0.3 < -0.5:
                continue
            box((0.285, 0.03, 0.285), (-3.15 + i * 0.3, back - 0.13, 0.95 + j * 0.3), "mint" if j < 4 else "pool2", g, r=0.01, seg=1)
    # The oven: a dome with a fire inside
    with place(-1.6, back - 0.75, 0.15):
        box((2.1, 1.3, 0.85), (0, 0, 0), "guava", g, r=0.08, seg=4)
        lathe([(0, 1.1), (0.4, 1.04), (0.75, 0.8), (0.95, 0.45), (1.0, 0.0), (0, 0)], (0, 0.05, 0.85), "guava", g, seg=48)
        slab(arch(0.98, 0.72), 0.12, (0, -0.86, 0.87), "milk", g, r=0.03)
        slab(arch(0.78, 0.6), 0.14, (0, -0.865, 0.88), "ink", g, r=0.01)
        slab(arch(0.66, 0.5), 0.15, (0, -0.868, 0.89), "glow", g, r=0.01)
        for i in range(3):
            blob(0.1, (-0.2 + i * 0.2, -0.95, 0.96), "crust", g, squash=(1, 0.8, 0.75), rough=0.05, detail=2, seed=i)
        box((1.2, 0.3, 0.06), (0, -0.95, 0.81), "steel", g, r=0.02)
        for i in range(3):
            lathe(pill(0.06, 0.05, 0.5), (-0.7 + i * 0.25, -0.64, 0.6), "mango", g, seg=16, rot=(90, 0, 0))
        lathe([(0, 0), (0.2, 0), (0.17, 0.15), (0.17, 1.6), (0, 1.6)], (0, 0.1, 1.8), "steel", g)
    # The pantry: every drawer has its label, like rows in a database
    with place(2.15, back - 0.42, 0.15):
        box((2.1, 0.62, 2.35), (0, 0, 0), "pool", g, r=0.05, seg=3)
        for i in range(4):
            for j in range(5):
                x, z = -0.75 + i * 0.5, 0.14 + j * 0.43
                box((0.45, 0.05, 0.38), (x, -0.315, z), "pool2" if (i * 3 + j) % 4 else "mango", g, r=0.02)
                box((0.2, 0.02, 0.09), (x, -0.345, z + 0.21), "milk", g, r=0.004, seg=1)
                lathe(pill(0.025, 0.05, 0.8, 3), (x, -0.34, z + 0.11), "steel", g, seg=12, rot=(90, 0, 0))
        for i, p in enumerate(("guava", "mango", "berry", "leaf", "blue")):  # jars on top
            with place(-0.8 + i * 0.4, 0, 2.35):
                lathe(pill(0.13, 0.3, 0.3), (0, 0, 0), p, g, seg=20)
                lathe(pill(0.1, 0.06, 0.3), (0, 0, 0.29), "wood", g, seg=20)
    # The table in the middle
    with place(0.95, 1.55, 0.15):
        box((3.3, 1.05, 0.1), (0, 0, 0.82), "wood", g, r=0.035, seg=3)
        box((3.0, 0.8, 0.06), (0, 0, 0.25), "wood2", g, r=0.02)
        for x in (-1.5, 1.5):
            for y in (-0.4, 0.4):
                box((0.12, 0.12, 0.84), (x, y, 0), "wood2", g, r=0.03)
        for i in range(4):  # sacks of flour under it
            with place(-1.1 + i * 0.7, 0, 0.31, turn=i * 40):
                lathe([(0, 0), (0.2, 0), (0.245, 0.05), (0.25, 0.16), (0.215, 0.29), (0.12, 0.37), (0.075, 0.4), (0.09, 0.43), (0.135, 0.49), (0.1, 0.485), (0, 0.44)], (0, 0, 0), ("crumb", "mango2", "seed", "crust")[i], g, seg=18, gloss=0)
                tube(ring(0.08, 0.4, 14), 0.018, "guava2", g, seg=6, closed=True, gloss=0)
        with place(1.2, 0, 0.92):  # the mixer
            box((0.5, 0.34, 0.08), (0, 0, 0), "guava", g, r=0.035, seg=3)
            box((0.15, 0.2, 0.55), (0.18, 0, 0.05), "guava", g, r=0.05, seg=3)
            box((0.56, 0.22, 0.2), (-0.02, 0, 0.5), "guava", g, r=0.09, seg=5)
            lathe([(0, 0.02), (0.08, 0.0), (0.15, 0.08), (0.18, 0.24), (0.19, 0.25), (0.17, 0.25), (0.13, 0.1), (0, 0.06)], (-0.12, 0, 0.09), "steel", g)
            tube([(-0.12, 0, 0.5), (-0.12, 0, 0.22)], 0.018, "steel2", g)
        for i in range(6):  # dough, waiting in rows
            lathe([(0, 0), (0.09, 0), (0.115, 0.04), (0.09, 0.1), (0, 0.13)], (-0.35 + (i % 3) * 0.3, -0.16 + (i // 3) * 0.32, 0.92), "crumb", g, seg=20)
        box((0.72, 0.62, 0.035), (-1.05, 0, 0.92), "milk", g, r=0.015)
        lathe([(0, 0), (0.025, 0), (0.03, 0.1), (0.065, 0.13), (0.065, 0.55), (0.03, 0.58), (0.025, 0.68), (0, 0.68)], (-1.38, 0.05, 1.03), "wood", g, seg=18, rot=(0, 90, 20))
    # Orders on a rail: every ticket is a request
    tube([(-0.45, 1.1, 2.5), (2.65, 1.1, 2.5)], 0.02, "steel2", g)
    for x in (-0.45, 2.65):
        tube([(x, 1.1, 2.5), (x, 1.1, 3.2)], 0.012, "steel2", g, seg=6)
    for i in range(7):
        x = -0.2 + i * 0.44
        box((0.22, 0.012, 0.32), (x, 1.095, 2.16), "milk", g, r=0.004, seg=1, rot=(0, (i * 37) % 9 - 4, 0))
        box((0.06, 0.03, 0.05), (x, 1.095, 2.46), "guava" if i % 3 else "mango", g, r=0.008, seg=1)
        for k in range(3):
            box((0.14 - 0.03 * (k == 2), 0.004, 0.014), (x, 1.085, 2.38 - k * 0.06), "steel2", g, r=0, seg=1)
    with place(-0.93, back - 0.12, 2.74):  # a clock
        lathe(pill(0.3, 0.08, 0.4), (0, 0, 0), "guava", g, seg=36, rot=(90, 0, 0))
        lathe(pill(0.25, 0.09, 0.2), (0, 0, 0), "milk", g, seg=36, rot=(90, 0, 0))
        box((0.022, 0.02, 0.17), (0, -0.1, 0), "ink", g, r=0.004, seg=1)
        box((0.022, 0.02, 0.12), (0, -0.1, 0), "ink", g, r=0.004, seg=1, rot=(0, 70, 0))
    tube([(3.22, 0.7, 2.1), (3.22, 2.9, 2.1)], 0.018, "steel2", g, seg=8)  # pans on the right wall
    for i, size in enumerate((0.2, 0.17, 0.23, 0.15)):
        with place(3.2, 0.95 + i * 0.55, 0):
            tube([(0, 0, 2.1), (-0.02, 0, 1.78)], 0.016, "steel2", g, seg=6)
            lathe([(0, 0), (size, 0), (size * 1.12, 0.07), (size * 1.05, 0.07), (size * 0.94, 0.015), (0, 0.015)], (-0.02, 0, 1.78 - size), ("steel", "mango2")[i % 2], g, seg=28, rot=(0, -90, 0))
    # A rack of trays, left
    with place(-2.95, 1.35, 0.15, turn=90):
        for x in (-0.55, 0.55):
            for y in (-0.22, 0.22):
                box((0.045, 0.045, 2.2), (x, y, 0), "steel2", g, r=0.01, seg=1)
        for k in range(5):
            box((1.1, 0.5, 0.03), (0, 0, 0.25 + k * 0.42), "steel", g, r=0.01, seg=1)
            for i in range(4):
                blob(0.1, (-0.39 + i * 0.26, 0, 0.34 + k * 0.42), ("crust", "crust2", "crumb")[(k + i) % 3], g, squash=(1, 1.5, 0.75), rough=0.05, detail=2, seed=k * 5 + i)


# ---------- the shop ----------

def shop(g="shop"):
    t = 0.18
    box((W + 0.5, D + 0.5, 0.14), (0, D / 2, 0), "stone", g, r=0.05)
    for x in (-W / 2 + t / 2 + 0.004, W / 2 - t / 2 - 0.004):
        box((t, D - t * 2 - 0.02, H), (x, D / 2, 0.1), "milk", g, r=0)
        for j in range(3):  # side windows
            y, out = 1.0 + j * 1.5, 0.1 if x > 0 else -0.1
            box((0.06, 0.9, 1.2), (x + out, y, 1.2), "pool", g, r=0.02)
            box((0.07, 0.76, 1.06), (x + out * 1.1, y, 1.27), "sky", g, r=0.01)
    box((W, t, H), (0, D - t / 2, 0.1), "milk", g, r=0)
    box((W + 0.24, D + 0.24, 0.2), (0, D / 2, H + 0.1), "milk", g, r=0.05)
    box((W + 0.3, D + 0.3, 0.07), (0, D / 2, H + 0.3), "pool", g, r=0.03)
    # Upstairs: the room above, set back behind a balcony
    top = H + 0.36
    with place(0, 3.0, top):
        box((4.9, 3.4, 2.1), (0, 0.2, 0), "mango2", g, r=0.05)
        for x in (-1.55, 0, 1.55):
            slab(arch(0.86, 1.42), 0.08, (x, -1.52, 0.3), "milk", g, r=0.03)
            slab(arch(0.68, 1.28), 0.1, (x, -1.525, 0.36), "pool", g, r=0.01)
            box((0.03, 0.12, 1.2), (x, -1.53, 0.4), "milk", g, r=0.005, seg=1)
            box((0.68, 0.12, 0.03), (x, -1.53, 0.95), "milk", g, r=0.005, seg=1)
            for s in (-1, 1):
                box((0.24, 0.05, 1.12), (x + s * 0.58, -1.53, 0.36), "pool", g, r=0.015)
                for k in range(7):
                    box((0.19, 0.03, 0.09), (x + s * 0.58, -1.56, 0.42 + k * 0.146), "pool2", g, r=0.01, seg=1, rot=(24, 0, 0))
        slab([(-2.75, 0), (2.75, 0), (2.62, 0.16), (0.14, 1.3), (-0.14, 1.3), (-2.62, 0.16)], 3.9, (0, 0.2, 2.08), "guava", g, r=0.05, seg=3)
        for k in range(6):  # tiles in rows, as thin steps on both sides of the roof
            f = k / 6
            for s in (-1, 1):
                box((0.52, 3.96, 0.05), (s * (2.42 - f * 2.35), 0.2, 2.22 + f * 1.08), "guava2" if k % 2 else "guava", g, r=0.02, rot=(0, s * 24.7, 0))
        box((0.3, 4.02, 0.09), (0, 0.2, 3.34), "guava2", g, r=0.04, seg=3)
        for y in (-1.8, 2.2):
            slab([(-2.86, 0), (-2.56, 0), (0, 1.18), (2.56, 0), (2.86, 0), (0, 1.36)], 0.09, (0, y, 2.06), "milk", g, r=0.02)
        box((0.5, 0.5, 1.2), (1.5, 1.0, 2.5), "milk", g, r=0.04)
        box((0.6, 0.6, 0.1), (1.5, 1.0, 3.7), "stone2", g, r=0.03)
    for i in range(23):  # the balcony's rail
        box((0.045, 0.045, 0.5), (-3.3 + i * 0.3, 0.12, top), "milk", g, r=0.01, seg=1)
    box((6.75, 0.09, 0.06), (0, 0.12, top + 0.5), "pool", g, r=0.02)
    for i, x in enumerate((-2.9, -2.35, 2.35, 2.9)):
        with place(x, 0.6, top, size=1.25):
            plant(g, i * 11, ("pool", "mango")[i % 2])


def front(g="front"):
    """The street wall. In the browser it sinks into the pavement when you go into the kitchen."""
    wall, t, sill = 0.09, 0.18, 0.95
    box((W, t, 0.85), (0, wall, 0.1), "milk", g, r=0)  # under the window
    box((W, t, 0.512), (0, wall, H - 0.41), "milk", g, r=0)  # above it
    for x, w in ((-3.3, 0.4), (1.28, 0.36), (3.2, 0.6)):
        box((w, t, H - 1.36), (x, wall, 0.95), "milk", g, r=0)
    for i in range(15):  # tiles under the window, one by one
        for j in range(3):
            x = -3.33 + i * 0.32
            if x > 1.3:
                continue
            box((0.305, 0.05, 0.235), (x, -0.02, 0.14 + j * 0.25), ("pool", "pool2", "pool")[(i * 2 + j) % 3], g, r=0.018)
    # The window, with a shelf for the breads you win
    x0, x1, z0, z1 = -3.1, 1.1, sill, 2.72
    for z in (z0, z1):
        box((x1 - x0 + 0.16, 0.26, 0.1), ((x0 + x1) / 2, 0.06, z - 0.05), "guava", g, r=0.03, seg=3)
    for x in (x0, (x0 + x1) / 2, x1):
        box((0.1, 0.22, z1 - z0), (x, 0.06, z0), "guava", g, r=0.03, seg=3)
    for z in (z0 + 0.06, z0 + 0.88):
        box((x1 - x0, 0.6, 0.045), ((x0 + x1) / 2, 0.42, z), "wood", g, r=0.015)
    box((x1 - x0, 0.03, z1 - z0), ((x0 + x1) / 2, 0.74, z0), "mint", g, r=0)  # behind the shelves
    for x in (x0 + 0.01, x1 - 0.01):
        box((0.03, 0.62, z1 - z0), (x, 0.43, z0), "mint", g, r=0)
    box((x1 - x0, 0.62, 0.03), ((x0 + x1) / 2, 0.43, z1 - 0.03), "milk", g, r=0)
    # The door
    with place(2.18, 0, 0.1):
        slab(arch(1.5, 2.62), 0.2, (0, 0.08, 0), "guava", g, r=0.03)
        slab(arch(1.26, 2.46), 0.22, (0, 0.075, 0.03), "pool", g, r=0.02)
        slab(arch(0.94, 1.5), 0.25, (0, 0.07, 0.82), "sky", g, r=0.02)
        box((0.04, 0.27, 1.46), (0, 0.07, 0.82), "pool", g, r=0.01, seg=1)
        tube([(0.5, -0.06, 0.75), (0.5, -0.15, 0.78), (0.5, -0.15, 1.12), (0.5, -0.06, 1.15)], 0.024, "mango", g)
        box((1.8, 0.7, 0.09), (0, -0.3, -0.08), "stone", "shop", r=0.03)
        with place(-0.3, -0.075, 1.5):  # the open sign
            box((0.4, 0.03, 0.2), (0, 0, 0), "milk", g, r=0.02)
            words("open", (0, -0.022, 0.108), 0.17, "guava2", g, deep=0.004, fat=0.0045, font=FONT)
    # The awning: striped cloth that sags a little, with a scalloped edge
    n, w = 14, (W + 0.1) / 14
    for i in range(n):
        x, paint = -W / 2 - 0.05 + w * (i + 0.5), "guava" if i % 2 else "milk"
        cloth = [(-0.02, 3.0), (-0.3, 2.9), (-0.6, 2.82), (-0.88, 2.775), (-1.02, 2.76)]
        for (y0, a), (y1, b) in zip(cloth, cloth[1:]):
            box((w, math.hypot(y0 - y1, a - b) + 0.03, 0.045), (x, (y0 + y1) / 2, (a + b) / 2), paint, g, r=0.012, rot=(math.degrees(math.atan2(a - b, y0 - y1)), 0, 0))
        slab([(-w / 2, 0.16), (w / 2, 0.16)] + [(w / 2 * math.cos(a), -0.12 * math.sin(a) + 0.02) for a in (math.pi * k / 10 for k in range(11))], 0.04, (x, -1.04, 2.63), paint, g, r=0.012)
    for x in (-3.3, 3.3):
        tube([(x, -0.02, 2.2), (x, -1.0, 2.72)], 0.022, "ink", g, seg=8)
    with place(-1.9, -0.75, 0.1):  # these go down with the wall, so nothing stands between you and the kitchen
        bench("props")
    for i, (x, y) in enumerate(((1.15, -0.62), (3.25, -0.62), (-3.25, -0.75))):
        with place(x, y, 0.1, size=1.5):
            plant("props", 40 + i, ("mango", "guava", "pool")[i])
    # The name
    box((3.7, 0.14, 0.82), (-0.6, -0.13, 3.02), "pool", g, r=0.06, seg=5)
    words("Crumb", (-0.6, -0.24, 3.42), 0.82, "mango", g, deep=0.045, fat=0.021, edge=0.009, font=FONT)
    for x in (-2.0, -0.6, 0.8):  # small lights over it
        tube([(x, -0.05, 3.86), (x, -0.4, 4.02), (x, -0.52, 3.92)], 0.018, "ink", g, seg=8)
        lathe([(0, 0.1), (0.04, 0.1), (0.11, 0), (0, 0.02)], (x, -0.53, 3.82), "ink", g, seg=16)


def shelves():
    """The eight breads, standing in the window."""
    for i, (name, make) in enumerate(BREADS.items()):
        pivot = PIVOTS[f"bread_{name}"] = (-2.62 + (i % 4) * 1.08, 0.36, 1.055 + (i // 4) * 0.82)
        with place(*pivot, size=1.42):
            make(f"bread_{name}")


def lamps():
    for i in range(15):
        x, y = -2.6 + (i % 5) * 1.3, 0.95 + (i // 5) * 1.35
        tube([(x, y, 3.3), (x, y, 2.98)], 0.01, "ink", "kitchen", seg=6)
        lathe([(0, 0.17), (0.03, 0.17), (0.05, 0.13), (0.16, 0.03), (0.17, 0), (0.15, 0.0), (0.04, 0.1), (0, 0.11)], (x, y, 2.83), "pool", "kitchen", seg=24)
        blob(0.062, (x, y, 2.845), "milk", f"lamp_{i}", rough=0, detail=2)


# ---------- the town ----------

def house(i, w, d, h, wall, roof, kind, g="town"):
    box((w + 0.1, d + 0.1, 0.16), (0, 0, 0), "stone", g, r=0.03)
    box((w, d, h), (0, 0, 0.1), wall, g, r=0.03)
    floors, cols = max(1, round((h - 0.3) / 1.15)), 2 if w < 2.3 else 3
    for f in range(floors):
        for c in range(cols):
            x, z = (c - (cols - 1) / 2) * w / cols, 0.55 + f * 1.12
            if f == 0 and c == 0:
                slab(arch(0.56, 1.04), 0.1, (x, -d / 2 - 0.02, 0.12), roof, g, r=0.02)
                lathe(pill(0.03, 0.03, 1, 3), (x + 0.17, -d / 2 - 0.07, 0.6), "mango", g, seg=10, rot=(90, 0, 0))
                box((0.8, 0.34, 0.1), (x, -d / 2 - 0.18, 0), "stone", g, r=0.02)
                continue
            box((0.56, 0.1, 0.72), (x, -d / 2 - 0.02, z), "milk", g, r=0.02)
            box((0.44, 0.02, 0.6), (x, -d / 2 - 0.075, z + 0.06), "milk", f"pane_{i}", r=0)
            box((0.03, 0.04, 0.6), (x, -d / 2 - 0.08, z + 0.06), "milk", g, r=0, seg=1)
            box((0.68, 0.16, 0.05), (x, -d / 2 - 0.07, z - 0.05), roof, g, r=0.012)
        for s in (-1, 1):  # windows on the sides
            box((0.06, 0.5, 0.66), (s * w / 2, 0, 0.6 + f * 1.12), "milk", g, r=0.015)
            box((0.08, 0.38, 0.54), (s * w / 2, 0, 0.66 + f * 1.12), "sky", g, r=0)
    top = h + 0.08
    if kind == "gable":
        slab([(-w / 2 - 0.18, 0), (w / 2 + 0.18, 0), (w / 2 + 0.16, 0.1), (0.05, w * 0.42), (-0.05, w * 0.42), (-w / 2 - 0.16, 0.1)], d + 0.36, (0, 0, top), roof, g, r=0.035)
        box((0.3, 0.3, 0.62), (w * 0.24, d * 0.2, top + w * 0.16), "milk", g, r=0.02)
        box((0.36, 0.36, 0.07), (w * 0.24, d * 0.2, top + w * 0.16 + 0.6), "stone2", g, r=0.015)
    else:
        box((w + 0.16, d + 0.16, 0.16), (0, 0, top), roof, g, r=0.04)
        box((w - 0.2, d - 0.2, 0.05), (0, 0, top + 0.14), "chalk", g, r=0.01)
        if kind == "tank":
            for a in range(4):
                box((0.05, 0.05, 0.42), (-0.25 + 0.5 * (a % 2), 0.1 + 0.5 * (a // 2), top + 0.16), "ink", g, r=0, seg=1)
            lathe(pill(0.4, 0.72, 0.3), (0, 0.35, top + 0.56), "steel", g, seg=28)
            lathe([(0, 0.24), (0.42, 0), (0, 0)], (0, 0.35, top + 1.26), roof, g, seg=28)
        else:
            for k in range(3):
                with place(-w * 0.3 + k * w * 0.3, 0.1, top + 0.18):
                    plant(g, i * 7 + k, "guava" if k % 2 else "pool")


def branch(g="town"):
    """Another Crumb: what growing looks like."""
    box((2.7, 2.1, 1.9), (0, 0, 0.1), "milk", g, r=0.03)
    box((2.86, 2.26, 0.16), (0, 0, 1.98), "pool", g, r=0.04)
    box((1.4, 0.1, 0.9), (-0.42, -1.05, 0.5), "guava", g, r=0.03)
    box((1.26, 0.12, 0.76), (-0.42, -1.055, 0.57), "sky", g, r=0.01)
    slab(arch(0.62, 1.2), 0.1, (0.86, -1.06, 0.12), "pool", g, r=0.02)
    for i in range(8):
        box((0.34, 0.62, 0.04), (-1.19 + i * 0.34, -1.32, 1.5), "guava" if i % 2 else "milk", g, r=0.01, rot=(16, 0, 0))
    box((1.5, 0.08, 0.36), (0, -1.12, 2.16), "pool", g, r=0.05)
    words("Crumb", (0, -1.17, 2.33), 0.36, "mango", g, deep=0.02, fat=0.009, font=FONT)


# x, y, turn, wide, deep, high, wall, roof, kind. The first stands closest to the shop.
HOUSES = [
    (-6.6, 1.5, 0, 2.2, 2.2, 2.5, "guava", "ink", "gable"), (6.7, 1.4, 0, 2.6, 2.2, 3.5, "blue", "mango", "garden"),
    (-6.4, 5.4, 0, 2.6, 2.4, 3.6, "mango", "pool", "tank"), (6.6, 5.3, 0, 2.2, 2.3, 2.4, "milk", "guava", "gable"),
    (-2.6, 9.4, 0, 2.5, 2.2, 3.5, "pool2", "guava2", "gable"), (2.9, 9.5, 0, 2.6, 2.2, 4.6, "icing", "berry", "garden"),
    (-10.6, 1.6, 0, 2.6, 2.2, 3.5, "leaf2", "leaf3", "gable"), (10.8, 5.5, 0, 2.6, 2.4, 4.6, "mint", "pool", "tank"),
    (-10.4, 9.5, 0, 2.3, 2.2, 2.5, "icing", "guava2", "gable"), (10.6, 9.6, 0, 2.4, 2.2, 3.4, "mango2", "wood2", "gable"),
    (-6.5, 9.6, 0, 2.2, 2.2, 4.6, "berry", "mango", "garden"), (6.7, 9.6, 0, 2.3, 2.2, 3.4, "guava", "milk", "tank"),
]


def town(g="town"):
    box((29, 21, 0.9), (0, 3.6, -0.95), "leaf3", g, r=0.42, seg=6)
    box((28.6, 20.6, 0.12), (0, 3.6, -0.11), "grass", g, r=0.06)
    roads = [((28.0, 1.9), (0, -2.9)), ((28.0, 1.5), (0, 7.4)), ((1.5, 11.4), (-4.55, 2.6)), ((1.5, 11.4), (4.55, 2.6))]
    for (w, d), (x, y) in roads:
        box((w + 0.5, d + 0.5, 0.06), (x, y, -0.02), "stone", g, r=0.03)
    for k, ((w, d), (x, y)) in enumerate(roads):
        box((w, d, 0.05), (x, y, 0.012 + k * 0.002), "road", g, r=0.01, seg=1)
    for i in range(20):  # lines on the main road
        if abs(-13.3 + i * 1.4) > 1.3:
            box((0.62, 0.08, 0.02), (-13.3 + i * 1.4, -2.9, 0.055), "milk", g, r=0, seg=1)
    for i in range(6):  # the crossing in front of the door
        box((0.24, 1.7, 0.02), (1.45 + i * 0.32 - 0.9, -2.9, 0.058), "milk", g, r=0, seg=1)
    box((W + 1.2, 1.75, 0.1), (0, -1.0, 0), "stone", "shop", r=0.04)
    for i in range(16):
        for j in range(3):
            box((0.47, 0.5, 0.03), (-3.75 + i * 0.5, -1.55 + j * 0.54, 0.09), "chalk" if (i * 5 + j * 3) % 4 else "stone", "shop", r=0.01, seg=1)
    for i, (x, y, turn, w, d, h, wall, roof, kind) in enumerate(HOUSES):
        with place(x, y, 0, turn):
            house(i, w, d, h, wall, roof, kind)
    for x, y in ((10.7, 1.5), (-10.5, 5.5)):
        with place(x, y):
            branch()
    r = rand(11)
    spots = [(-8.6, 0.4), (8.7, 0.6), (-12.7, 0.2), (12.9, 0.5), (-12.8, 4.3), (13.0, 3.6), (-8.5, 4.0), (8.8, 4.2), (-12.8, 11.6), (12.9, 11.8), (-8.4, 11.9), (8.6, 12.0), (0, 11.6), (-4.6, 11.4),
             (4.8, 11.6), (-12.6, -5.4), (-10.6, -6.0), (12.7, -5.2), (11.2, -6.0), (0.1, 6.0), (-2.9, 6.0), (2.8, 6.0)]
    for i, (x, y) in enumerate(spots):
        with place(x + r.uniform(-0.2, 0.2), y + r.uniform(-0.2, 0.2), 0, r.uniform(0, 360), r.uniform(0.85, 1.25)):
            tree(g, i + 1)
    for x, y in ((-3.95, -1.7), (3.95, -1.7), (-9.0, -4.5), (9.0, -4.5), (-8, 6.25), (8, 6.25)):
        with place(x, y):
            street_lamp(g)
    for x, y, turn in ((-7.6, -5.0, 180), (7.6, -5.0, 180)):
        with place(x, y, 0.1, turn):
            bench(g)


def park(g="town"):
    """The green across the road, kept low so the shop stays in view."""
    lathe([(0, 0), (1.5, 0), (1.5, 0.16), (1.36, 0.2), (1.28, 0.16), (1.28, 0.09), (0, 0.09)], (0, -5.3, 0), "stone", g, seg=48)
    lathe([(0, 0.012), (0.3, 0.012), (0.6, 0.012), (0.9, 0.012), (1.15, 0.012), (1.24, 0.012), (1.3, 0)], (0, -5.3, 0.12), "sky", g, seg=48)
    lathe([(0, 0), (0.2, 0), (0.12, 0.1), (0.1, 0.34), (0.42, 0.44), (0.46, 0.5), (0.4, 0.5), (0, 0.42)], (0, -5.3, 0.1), "stone", g, seg=32)
    r = rand(8)
    for s in (-1, 1):
        for k in range(3):
            x = s * (2.9 + k * 1.35)
            if s < 0 and k < 2:
                continue  # the picnic table stands here
            if s < 0:
                x -= 0.75
            box((1.1, 0.5, 0.12), (x, -5.3, 0), "wood2", g, r=0.04)
            for i in range(16):
                with place(x + r.uniform(-0.45, 0.45), -5.3 + r.uniform(-0.17, 0.17), 0.1):
                    h = r.uniform(0.12, 0.24)
                    tube([(0, 0, 0), (0.01, 0, h)], 0.01, "leaf3", g, seg=5)
                    lathe([(0, 0), (0.05, 0.02), (0.062, 0.05), (0.03, 0.06), (0, 0.045)], (0.01, 0, h - 0.01), ("guava", "mango", "milk", "berry")[(k * 2 + i // 5) % 4], g, seg=9)
        for i in range(17):  # a low fence, open where the table is
            x = s * (1.95 + i * 0.32)
            if -5.4 < x < -2.6:
                continue
            box((0.09, 0.04, 0.34), (x, -6.25, 0), "milk", g, r=0.015, seg=1)
        for x, long in ([(4.5, 5.3)] if s > 0 else [(-2.27, 0.8), (-6.28, 1.74)]):
            box((long, 0.03, 0.06), (x, -6.22, 0.17), "milk", g, r=0.01, seg=1)


def moving():
    van("van")
    for name, shirt, skin, hat in (("a", "mango", "skinA", None), ("b", "guava", "skinB", "ink"), ("c", "blue", "skinC", None), ("d", "leaf", "skinB", "mango"), ("e", "berry", "skinA", "milk")):
        person(f"person_{name}", shirt, skin, hat)
    robot("robot")
    for i, (r, x, y, z) in enumerate(((0.8, 0, 0, 0), (0.6, 0.85, 0.1, -0.12), (0.55, -0.85, -0.1, -0.14), (0.5, 0.35, -0.3, 0.32), (0.4, 1.4, 0, -0.22), (0.38, -1.4, 0, -0.22))):
        blob(r, (x, y, z), "milk", "cloud", squash=(1, 0.8, 0.72), rough=0.16, seed=i, detail=3)


def build():
    import book  # it borrows breads and people from here
    town()
    park()
    book.picnic()
    shop()
    kitchen()
    lamps()
    front()
    shelves()
    moving()
