"""The database: a safe that looks after the only real copy. Run it with
blender --background --factory-startup --python models/safe.py
"""

import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
import lab

lab.new_scene("data")

# The body, on four dark feet
lab.soft_box("Body", "K", (2.1, 1.46, 2.02), (0, 0, .17), radius=.2, steps=4)
for x in (-.74, .74):
    for y in (-.46, .46):
        lab.soft_box("Foot", "ink", (.3, .3, .26), (x, y, 0), radius=.05, steps=1, inner=(-1, 1))

# A thick door: a dark edge with a lighter panel on top
lab.soft_box("Door", "K2", (1.7, .26, 1.64), (-.02, -.74, .36), radius=(.2, .08, .2))
lab.soft_box("Panel", "K", (1.38, .14, 1.32), (-.02, -.85, .52), radius=(.15, .05, .15), bulge=.02)
for z in (.62, 1.44):
    lab.turned("Hinge", "steel", [(0, 0), (.085, 0), (.085, .34), (0, .34)], (.9, -.8, z), sides=12, cut=.03)

# The wheel that opens it. Its spokes stick out, so you could turn it.
x, z = -.14, 1.18
lab.turned("Hub", "steel", [(0, 0), (.15, 0), (.12, .2), (0, .22)], (x, -.9, z), cut=.05, front=True)
lab.ring("Wheel", "white", .34, .055, (x, -1.06, z))
for i in range(3):
    a = lab.math.pi * (i * 2 / 3 + 1 / 2)
    dx, dz = lab.math.cos(a) * .48, lab.math.sin(a) * .48
    lab.tube("Spoke", "white", [(x, -1.06, z), (x + dx, -1.06, z + dz)], radius=.045)
    lab.ball("Grip", "white", .08, (x + dx, -1.06, z + dz), rings=6, sides=10)

# The dial for the secret number
lab.turned("Dial", "ink", [(0, 0), (.13, 0), (.11, .09), (0, .1)], (.46, -.9, 1.58), cut=.03, front=True)
lab.soft_box("Mark", "white", (.025, .02, .08), (.46, -1.0, 1.6), radius=.008, steps=1, inner=(-1, 1))

lab.export("safe", small=("Wheel", "Spoke", "Grip", "Mark"))
lab.save("safe")
