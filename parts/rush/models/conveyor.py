"""A queue: a conveyor belt. Put a parcel on it and leave, somebody takes it off later. Run it with
blender --background --factory-startup --python models/conveyor.py
"""

import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
import lab

lab.new_scene("async")
flat = dict(steps=1, inner=(-1, 1))  # small and flat parts need few points

for x in (-1.4, 0, 1.4):
    for y in (-.42, .42):
        lab.tube("Leg", "steel", [(x, y, .03), (x, y, .3), (x, y, .56)], radius=.06, sides=6, bend=0)
        lab.turned("Foot", "ink", [(.13, 0), (.1, .06), (0, .06)], (x, y, 0), sides=10, bend=0)
    lab.tube("Brace", "steel", [(x, -.42, .24), (x, .42, .24)], radius=.035, sides=6, bend=0)

for side in (-1, 1):
    lab.soft_box("Rail", "K", (3.6, .12, .27), (0, side * .52, .5), radius=.045, steps=2, inner=(-1, 1))
# The belt runs around a roller at each end
lab.soft_box("Belt", "belt", (3.72, .92, .25), (0, 0, .52), radius=(.12, .02, .12), steps=3, inner=(-1, 0, 1))
for i in range(9):
    lab.add("Slat", "steel", [(-1.525 + i * .375 + dx, y, .776) for dx, y in ((0, -.42), (.05, -.42), (.05, .42), (0, .42))], [(0, 1, 2, 3)])
for x in (-1.72, 1.72):
    for side in (-1, 1):
        lab.move([lab.turned("Roller", "steel", [(.1, 0), (.1, .05), (.08, .07), (0, .07)], (0, 0, 0), sides=12, bend=0, front=True)], (x, side * .55, .645), 0 if side < 0 else 3.14159)
lab.turned("Go", "em", [(0, 0), (.07, 0), (.06, .04), (0, .05)], (-1.42, -.58, .635), sides=12, cut=.015, front=True)
lab.turned("Stop", "red", [(0, 0), (.07, 0), (.06, .04), (0, .05)], (-1.2, -.58, .635), sides=12, cut=.015, front=True)

lab.export("conveyor", small=("Slat", "Brace"))
lab.save("conveyor")
