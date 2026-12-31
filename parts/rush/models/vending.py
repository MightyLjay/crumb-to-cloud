"""A CDN: a vending machine around the corner. It has the popular things, so you skip the trip to the shop. Run it with
blender --background --factory-startup --python models/vending.py
"""

import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
import lab

lab.new_scene("edge")
flat = dict(steps=1, inner=(-1, 1))  # small and flat parts need few points

lab.soft_box("Feet", "ink", (1.66, 1.06, .12), (0, 0, 0), radius=.03, **flat)
lab.soft_box("Machine", "K", (1.86, 1.24, 2.5), (0, 0, .08), radius=.12, steps=2)
lab.soft_box("Sign", "white", (1.92, 1.34, .36), (0, -.02, 2.46), radius=.1, steps=2, inner=(-1, 1))
lab.soft_box("Stripe", "em", (.9, .03, .07), (-.2, -.695, 2.62), radius=.012, **flat)

# The window, with twelve cans on three shelves
front = -.62
lab.soft_box("Frame", "white", (1.28, .08, 1.72), (-.2, front, .74), radius=(.08, .03, .08), steps=2, inner=(-1, 1))
lab.soft_box("Inside", "ink", (1.12, .04, 1.56), (-.2, front - .035, .82), radius=(.05, .012, .05), **flat)
colours = ("em", "pink2", "white", "kraft", "red")
for row in range(3):
    z = .86 + row * .52
    lab.soft_box("Shelf", "steel", (1.1, .2, .05), (-.2, front - .1, z - .04), radius=.015, **flat)
    for i in range(4):
        lab.turned("Can", colours[(i + row * 2) % 5], [(0, 0), (.09, 0), (.1, .03), (.1, .27), (.075, .32), (0, .32)], (-.605 + i * .27, front - .11, z), sides=10, bend=0)
lab.soft_box("Flap", "ink", (1.12, .06, .3), (-.2, front, .3), radius=(.05, .02, .05), **flat)
lab.soft_box("Flap edge", "steel", (.96, .05, .05), (-.2, front - .03, .5), radius=.015, **flat)

# Where you pay
lab.soft_box("Pay panel", "ink", (.32, .06, .62), (.68, front, 1.42), radius=(.05, .02, .05), **flat)
lab.soft_box("Screen", "em", (.22, .04, .16), (.68, front - .03, 1.8), radius=(.025, .012, .025), **flat)
for r in range(3):
    for c in range(2):
        lab.ball("Key", "white", .034, (.63 + c * .1, front - .035, 1.52 + r * .09), rings=4, sides=6)
lab.soft_box("Coin slot", "steel", (.14, .05, .22), (.68, front, 1.1), radius=(.03, .015, .03), **flat)

lab.export("vending", small=("Key", "Stripe", "Flap edge"))
lab.save("vending")
