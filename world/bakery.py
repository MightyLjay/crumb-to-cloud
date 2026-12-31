"""Crumb: the shop, the kitchen behind its wall, and the town around it.

Groups that never move get their light baked in: "site" (town, kitchen, shop) and "front" (the wall that slides away).
Everything else stays separate, because the browser moves it or switches it on:
bread_*  won in the shop's games      lamp_*  a finished room in the kitchen      pane_*  a finished lesson in the town
"""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from kit import arch, blob, box, lathe, pill, place, rand, slab, tube, words  # noqa: E402

FONT = str(Path(__file__).parent.parent / "node_modules/@fontsource-variable/gabarito/files/gabarito-latin-wght-normal.woff2")
W, D, H = 7.0, 5.0, 3.3  # the shop: wide, deep, high


def ring(r, z, n, start=0):
    return [(r * math.cos(start + 2 * math.pi * i / n), r * math.sin(start + 2 * math.pi * i / n), z) for i in range(n)]


# ---------- the breads ----------

def cuts(group, length, width, top, n, tilt=0.35):
    for i in range(n):
        x = (i - (n - 1) / 2) * length / n
        tube([(x - tilt * width, -width * 0.6, top - 0.035), (x, 0, top + 0.008), (x + tilt * width, width * 0.6, top - 0.035)], [0.008, 0.024, 0.008], "crumb", group, seg=8)


def pretzel(g):
    pts = []
    for i in range(64):
        t = i / 63 * 2 - 1
        a = t * math.pi * 1.22
        pull = max(0, abs(t) - 0.62) / 0.38
        pts.append((0.2 * math.sin(a) * (1 - 0.25 * pull) , 0.05 * math.sin(t * 9) * pull - 0.02, 0.25 - 0.17 * math.cos(a) + 0.03 * pull))
    tube(pts, [0.026 + 0.022 * (1 - abs(i / 31.5 - 1)) for i in range(64)], "crust2", g, seg=12)
    r = rand(3)
    for i in range(16):
        x, y, z = pts[r.randrange(8, 56)]
        box((0.014, 0.014, 0.014), (x + r.uniform(-0.02, 0.02), y - 0.042, z), "milk", g, r=0.003, seg=1)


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
    cuts(g, 0.34, 0.16, 0.252, 3)


def baguette(g):
    n = 24
    tube([((i / (n - 1) - 0.5) * 0.92, 0, 0.07) for i in range(n)], [0.012 + 0.062 * (1 - (abs(i / (n - 1) - 0.5) * 2) ** 4) for i in range(n)], "crust", g, seg=16)
    cuts(g, 0.72, 0.075, 0.138, 5, tilt=1.1)


BREADS = {"web": pretzel, "html": toast, "css": bun, "js": croissant, "ts": tin, "server": bagel, "sql": rye, "ship": baguette}


# ---------- small things ----------

def plant(group, seed=0, pot="guava"):
    lathe([(0, 0), (0.11, 0), (0.15, 0.2), (0.17, 0.2), (0.17, 0.24), (0.13, 0.24), (0.12, 0.2), (0, 0.2)], (0, 0, 0), pot, group, seg=20)
    r = rand(seed)
    for i in range(5):
        blob(r.uniform(0.09, 0.14), (r.uniform(-0.09, 0.09), r.uniform(-0.09, 0.09), 0.32 + 0.07 * i), "leaf" if i % 2 else "leaf2", group, rough=0.5, seed=seed + i, detail=2)


def tree(group, seed):
    r = rand(seed)
    h = r.uniform(0.7, 1.15)
    lathe([(0, 0), (0.15, 0), (0.09, 0.12), (0.07, h), (0, h)], (0, 0, 0), "wood2", group, seg=12)
    for i in range(6):
        a, d = i * 1.25 + r.random(), 0.0 if i == 5 else r.uniform(0.24, 0.36)
        blob(r.uniform(0.34, 0.48), (d * math.cos(a), d * math.sin(a), h + (0.62 if i == 5 else r.uniform(0.05, 0.4))), "leaf", group, squash=(1, 1, 0.86), rough=0.42, seed=seed * 9 + i,
             shade=lambda p: ("leaf2", (p.z - 1.2) * 1.1))


def street_lamp(group):
    lathe([(0, 0), (0.1, 0), (0.1, 0.05), (0.035, 0.1), (0.028, 1.7), (0, 1.7)], (0, 0, 0), "ink", group, seg=12)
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
    box((0.03, 0.68, 0.34), (0.735, 0, 0.71), "ink", g, r=0.012, rot=(0, -29, 0))
    for y in (-0.3, 0.3):
        lathe(pill(0.07, 0.04, 0.6), (0.985, y, 0.36), "mango2", g, seg=16, rot=(0, 90, 0))
    for x in (-0.58, 0.6):
        for y in (-0.44, 0.34):
            lathe(pill(0.2, 0.11, 0.5), (x, y + 0.11, 0.2), "ink", g, seg=24, rot=(90, 0, 0))
            lathe(pill(0.09, 0.13, 0.4), (x, y + 0.12, 0.2), "steel", g, seg=16, rot=(90, 0, 0))
    words("Crumb", (-0.28, -0.435, 0.86), 0.3, "pool", g, deep=0.006, fat=0.006, font=FONT)
    words("Crumb", (-0.28, 0.435, 0.86), 0.3, "pool", g, deep=0.006, fat=0.006, rot=(0, 0, 180), font=FONT)


def person(g, shirt, skin, hat=None):
    lathe([(0, 0), (0.13, 0), (0.15, 0.03), (0.135, 0.3), (0.085, 0.46), (0.05, 0.5), (0, 0.5)], (0, 0, 0), shirt, g, seg=20)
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
    box((0.3, 0.02, 0.26), (0, -0.258, 0.2), "guava", g, r=0.01)


# ---------- the kitchen ----------

def kitchen(g="site"):
    back = D - 0.2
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
    with place(0.55, 1.55, 0.15):
        box((3.3, 1.05, 0.1), (0, 0, 0.82), "wood", g, r=0.035, seg=3)
        box((3.0, 0.8, 0.06), (0, 0, 0.25), "wood2", g, r=0.02)
        for x in (-1.5, 1.5):
            for y in (-0.4, 0.4):
                box((0.12, 0.12, 0.84), (x, y, 0), "wood2", g, r=0.03)
        for i in range(4):  # sacks of flour under it
            blob(0.24, (-1.1 + i * 0.7, 0, 0.52), "chalk" if i % 2 else "mint", g, squash=(1, 0.9, 1.05), rough=0.22, seed=i + 20)
        with place(-1.15, 0, 0.92):  # the mixer
            box((0.5, 0.34, 0.08), (0, 0, 0), "guava", g, r=0.035, seg=3)
            box((0.15, 0.2, 0.55), (0.18, 0, 0.05), "guava", g, r=0.05, seg=3)
            box((0.56, 0.22, 0.2), (-0.02, 0, 0.5), "guava", g, r=0.09, seg=5)
            lathe([(0, 0.02), (0.08, 0.0), (0.15, 0.08), (0.18, 0.24), (0.19, 0.25), (0.17, 0.25), (0.13, 0.1), (0, 0.06)], (-0.12, 0, 0.09), "steel", g)
            tube([(-0.12, 0, 0.5), (-0.12, 0, 0.22)], 0.018, "steel2", g)
        for i in range(6):  # dough, waiting in rows
            lathe([(0, 0), (0.09, 0), (0.115, 0.04), (0.09, 0.1), (0, 0.13)], (-0.35 + (i % 3) * 0.3, -0.16 + (i // 3) * 0.32, 0.92), "crumb", g, seg=20)
        box((0.72, 0.62, 0.035), (0.95, 0, 0.92), "milk", g, r=0.015)
        lathe([(0, 0), (0.025, 0), (0.03, 0.1), (0.065, 0.13), (0.065, 0.55), (0.03, 0.58), (0.025, 0.68), (0, 0.68)], (0.62, 0.05, 1.03), "wood", g, seg=18, rot=(0, 90, 20))
    # Orders on a rail: every ticket is a request
    tube([(-0.9, 1.1, 2.5), (2.2, 1.1, 2.5)], 0.02, "steel2", g)
    for x in (-0.9, 2.2):
        tube([(x, 1.1, 2.5), (x, 1.1, 3.2)], 0.012, "steel2", g, seg=6)
    for i in range(7):
        x = -0.65 + i * 0.44
        box((0.22, 0.012, 0.32), (x, 1.095, 2.16), "milk", g, r=0.004, seg=1, rot=(0, (i * 37) % 9 - 4, 0))
        box((0.06, 0.03, 0.05), (x, 1.095, 2.46), "guava" if i % 3 else "mango", g, r=0.008, seg=1)
        for k in range(3):
            box((0.14 - 0.03 * (k == 2), 0.004, 0.014), (x, 1.085, 2.38 - k * 0.06), "steel2", g, r=0, seg=1)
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

def shop(g="site"):
    t = 0.18
    box((W + 0.5, D + 0.5, 0.14), (0, D / 2, 0), "stone", g, r=0.05)
    for x in (-W / 2 + t / 2, W / 2 - t / 2):
        box((t, D, H), (x, D / 2, 0.1), "milk", g, r=0.02)
        for j in range(3):  # side windows
            y, out = 1.0 + j * 1.5, 0.1 if x > 0 else -0.1
            box((0.06, 0.9, 1.2), (x + out, y, 1.2), "pool", g, r=0.02)
            box((0.07, 0.76, 1.06), (x + out * 1.1, y, 1.27), "sky", g, r=0.01)
    box((W, t, H), (0, D - t / 2, 0.1), "milk", g, r=0.02)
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
        slab([(-2.75, 0), (2.75, 0), (2.62, 0.16), (0.14, 1.3), (-0.14, 1.3), (-2.62, 0.16)], 3.9, (0, 0.2, 2.08), "guava", g, r=0.05, seg=3)
        for k in range(6):  # tiles in rows, as thin steps on both sides of the roof
            f = k / 6
            for s in (-1, 1):
                box((0.52, 3.96, 0.05), (s * (2.42 - f * 2.35), 0.2, 2.22 + f * 1.08), "guava2" if k % 2 else "guava", g, r=0.02, rot=(0, s * 24.7, 0))
        box((0.5, 0.5, 1.2), (1.5, 1.0, 2.5), "milk", g, r=0.04)
        box((0.6, 0.6, 0.1), (1.5, 1.0, 3.7), "stone2", g, r=0.03)
    for i in range(23):  # the balcony's rail
        box((0.045, 0.045, 0.5), (-3.3 + i * 0.3, 0.12, top), "milk", g, r=0.01, seg=1)
    box((6.75, 0.09, 0.06), (0, 0.12, top + 0.5), "pool", g, r=0.02)
    for i, x in enumerate((-2.9, -2.35, 2.35, 2.9)):
        with place(x, 0.6, top, size=1.25):
            plant(g, i * 11, ("pool", "mango")[i % 2])


def front(g="front"):
    """The street wall. In the browser it slides up when you go into the kitchen."""
    wall, t, sill = 0.09, 0.18, 0.95
    box((W, t, 0.85), (0, wall, 0.1), "milk", g, r=0.02)  # under the window
    box((W, t, 0.62), (0, wall, H - 0.52), "milk", g, r=0.02)  # above it
    for x, w in ((-3.3, 0.4), (1.28, 0.36), (3.18, 0.64)):
        box((w, t, H - 1.2), (x, wall, 0.8), "milk", g, r=0.02)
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
    # The door
    with place(2.18, 0, 0.1):
        slab(arch(1.5, 2.62), 0.2, (0, 0.08, 0), "guava", g, r=0.03)
        slab(arch(1.26, 2.46), 0.22, (0, 0.075, 0.03), "pool", g, r=0.02)
        slab(arch(0.94, 1.5), 0.25, (0, 0.07, 0.82), "sky", g, r=0.02)
        box((0.04, 0.27, 1.46), (0, 0.07, 0.82), "pool", g, r=0.01, seg=1)
        tube([(0.5, -0.06, 0.75), (0.5, -0.15, 0.78), (0.5, -0.15, 1.12), (0.5, -0.06, 1.15)], 0.024, "mango", g)
        box((1.8, 0.7, 0.09), (0, -0.3, -0.08), "stone", g, r=0.03)
        with place(-0.3, -0.075, 1.5):  # the open sign
            box((0.4, 0.03, 0.2), (0, 0, 0), "milk", g, r=0.02)
            words("open", (0, -0.022, 0.108), 0.17, "guava2", g, deep=0.004, fat=0.004, font=FONT)
    # The awning: striped cloth that sags a little, with a scalloped edge
    n, w = 14, (W + 0.1) / 14
    for i in range(n):
        x, paint = -W / 2 - 0.05 + w * (i + 0.5), "guava" if i % 2 else "milk"
        cloth = [(-0.02, 2.98), (-0.35, 2.84), (-0.7, 2.73), (-1.05, 2.655), (-1.24, 2.63)]
        for (y0, a), (y1, b) in zip(cloth, cloth[1:]):
            box((w, math.hypot(y0 - y1, a - b) + 0.03, 0.045), (x, (y0 + y1) / 2, (a + b) / 2), paint, g, r=0.012, rot=(math.degrees(math.atan2(a - b, y0 - y1)), 0, 0))
        slab([(-w / 2, 0.16), (w / 2, 0.16)] + [(w / 2 * math.cos(a), -0.12 * math.sin(a) + 0.02) for a in (math.pi * k / 10 for k in range(11))], 0.04, (x, -1.26, 2.5), paint, g, r=0.012)
    for x in (-3.3, 3.3):
        tube([(x, -0.02, 2.2), (x, -1.2, 2.6)], 0.022, "ink", g, seg=8)
    # The name
    box((3.7, 0.12, 0.82), (-0.6, -0.08, 3.02), "pool", g, r=0.1, seg=5)
    words("Crumb", (-0.6, -0.16, 3.42), 0.82, "mango", g, deep=0.045, fat=0.012, font=FONT)
    for x in (-2.0, -0.6, 0.8):  # small lights over it
        tube([(x, -0.05, 3.86), (x, -0.4, 4.02), (x, -0.52, 3.92)], 0.018, "ink", g, seg=8)
        lathe([(0, 0.1), (0.04, 0.1), (0.11, 0), (0, 0.02)], (x, -0.53, 3.82), "ink", g, seg=16)


def shelves():
    """The eight breads, standing in the window."""
    for i, (name, make) in enumerate(BREADS.items()):
        with place(-2.62 + (i % 4) * 1.08, 0.36, 1.055 + (i // 4) * 0.82, size=1.42):
            make(f"bread_{name}")


def lamps():
    for i in range(15):
        x, y = -2.6 + (i % 5) * 1.3, 0.95 + (i // 5) * 1.35
        tube([(x, y, 3.3), (x, y, 2.98)], 0.01, "ink", "site", seg=6)
        lathe([(0, 0.17), (0.03, 0.17), (0.05, 0.13), (0.16, 0.03), (0.17, 0), (0.15, 0.0), (0.04, 0.1), (0, 0.11)], (x, y, 2.83), "pool", "site", seg=24)
        blob(0.062, (x, y, 2.845), "milk", f"lamp_{i}", rough=0, detail=2)


# ---------- the town ----------

def house(i, w, d, h, wall, roof, kind, g="site"):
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


def branch(g="site"):
    """Another Crumb: what growing looks like."""
    box((2.7, 2.1, 1.9), (0, 0, 0.1), "milk", g, r=0.03)
    box((2.86, 2.26, 0.16), (0, 0, 1.98), "pool", g, r=0.04)
    box((1.4, 0.1, 0.9), (-0.42, -1.05, 0.5), "guava", g, r=0.03)
    box((1.26, 0.12, 0.76), (-0.42, -1.055, 0.57), "sky", g, r=0.01)
    slab(arch(0.62, 1.2), 0.1, (0.86, -1.06, 0.12), "pool", g, r=0.02)
    for i in range(8):
        box((0.34, 0.62, 0.04), (-1.19 + i * 0.34, -1.32, 1.5), "guava" if i % 2 else "milk", g, r=0.01, rot=(16, 0, 0))
    box((1.5, 0.08, 0.36), (0, -1.12, 2.16), "pool", g, r=0.05)
    words("Crumb", (0, -1.17, 2.33), 0.36, "mango", g, deep=0.02, fat=0.006, font=FONT)


# x, y, turn, wide, deep, high, wall, roof, kind. The first stands closest to the shop.
HOUSES = [
    (-6.6, 1.5, 0, 2.2, 2.2, 2.5, "guava", "ink", "gable"), (6.7, 1.4, 0, 2.6, 2.2, 3.5, "blue", "mango", "garden"),
    (-6.4, 5.4, 0, 2.6, 2.4, 3.6, "mango", "pool", "tank"), (6.6, 5.3, 0, 2.2, 2.3, 2.4, "milk", "guava", "gable"),
    (-2.6, 9.4, 0, 2.5, 2.2, 3.5, "pool2", "guava2", "gable"), (2.9, 9.5, 0, 2.6, 2.2, 4.6, "icing", "berry", "garden"),
    (-10.6, 1.6, 0, 2.6, 2.2, 3.5, "leaf2", "leaf3", "gable"), (10.8, 5.5, 0, 2.6, 2.4, 4.6, "mint", "pool", "tank"),
    (-10.4, 9.5, 0, 2.3, 2.2, 2.5, "icing", "guava2", "gable"), (10.6, 9.6, 0, 2.4, 2.2, 3.4, "mango2", "wood2", "gable"),
    (-6.5, 9.6, 0, 2.2, 2.2, 4.6, "berry", "mango", "garden"), (6.7, 9.6, 0, 2.3, 2.2, 3.4, "guava", "milk", "tank"),
]


def town(g="site"):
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
    box((W + 1.2, 1.75, 0.1), (0, -1.0, 0), "stone", g, r=0.04)
    for i in range(16):
        for j in range(3):
            box((0.47, 0.5, 0.03), (-3.75 + i * 0.5, -1.55 + j * 0.54, 0.09), "chalk" if (i * 5 + j * 3) % 4 else "stone", g, r=0.01, seg=1)
    for i, (x, y, turn, w, d, h, wall, roof, kind) in enumerate(HOUSES):
        with place(x, y, 0, turn):
            house(i, w, d, h, wall, roof, kind)
    for x, y in ((10.7, 1.5), (-10.5, 5.5)):
        with place(x, y):
            branch()
    r = rand(11)
    spots = [(-8.6, 0.4), (8.7, 0.6), (-12.7, 0.2), (12.9, 0.5), (-12.8, 4.3), (13.0, 3.6), (-8.5, 4.0), (8.8, 4.2), (-12.8, 11.6), (12.9, 11.8), (-8.4, 11.9), (8.6, 12.0), (0, 11.6), (-4.6, 11.4),
             (4.8, 11.6), (-12.6, -5.2), (-8.4, -5.4), (-4.4, -5.3), (12.7, -5.2), (8.3, -5.4), (0.1, 6.0), (-2.9, 6.0), (2.8, 6.0), (4.9, -5.6)]
    for i, (x, y) in enumerate(spots):
        with place(x + r.uniform(-0.2, 0.2), y + r.uniform(-0.2, 0.2), 0, r.uniform(0, 360), r.uniform(0.85, 1.25)):
            tree(g, i + 1)
    for x, y in ((-3.6, -1.6), (3.7, -1.6), (-8.0, -4.5), (0.0, -4.5), (8.0, -4.5), (-8, 6.25), (8, 6.25)):
        with place(x, y):
            street_lamp(g)
    for x, y, turn in ((-1.9, -0.75, 0), (-10.4, -5.2, 180), (10.3, -5.2, 180)):
        with place(x, y, 0.1, turn):
            bench(g)
    for i, (x, y) in enumerate(((1.15, -0.62), (3.25, -0.62), (-3.25, -0.75))):
        with place(x, y, 0.1, size=1.5):
            plant(g, 40 + i, ("mango", "guava", "pool")[i])


def moving():
    van("van")
    for name, shirt, skin, hat in (("a", "mango", "skinA", None), ("b", "guava", "skinB", "ink"), ("c", "blue", "skinC", None), ("d", "leaf", "skinB", "mango"), ("e", "berry", "skinA", "milk")):
        person(f"person_{name}", shirt, skin, hat)
    robot("robot")
    for i, (r, x, y, z) in enumerate(((0.8, 0, 0, 0), (0.6, 0.85, 0.1, -0.12), (0.55, -0.85, -0.1, -0.14), (0.5, 0.35, -0.3, 0.32), (0.4, 1.4, 0, -0.22), (0.38, -1.4, 0, -0.22))):
        blob(r, (x, y, z), "milk", "cloud", squash=(1, 0.8, 0.72), rough=0.16, seed=i, detail=3)


def build():
    town()
    shop()
    kitchen()
    lamps()
    front()
    shelves()
    moving()
