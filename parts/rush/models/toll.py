"""A load balancer: toll booths, where every car goes to a lane that is open. Run it with
blender --background --factory-startup --python models/toll.py
"""

import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
import lab

lab.new_scene("edge")
flat = dict(steps=1, inner=(-1, 1))  # small and flat parts need few points

for i, x in enumerate((-1.15, 0, 1.15)):
    shut = i == 2
    lab.soft_box("Island", "line", (.66, 1.3, .1), (x, -.05, 0), radius=(.12, .12, .03), **flat)
    # The booth, with a window on three sides
    lab.soft_box("Booth", "white", (.52, .8, .56), (x, .06, .09), radius=.05, **flat)
    lab.soft_box("Window", "glass", (.46, .74, .46), (x, .06, .62), radius=.05, **flat)
    lab.soft_box("Frame", "white", (.52, .8, .1), (x, .06, 1.04), radius=.04, **flat)
    for side in (-1, 1):
        lab.tube("Corner", "white", [(x + side * .225, -.31, .6), (x + side * .225, -.31, 1.08)], radius=.035, sides=5, bend=0)
    # The barrier: up when the lane is open, down when it is shut
    post = (x + .36, -.5)
    lab.soft_box("Post", "ink", (.15, .15, .62), (*post, .08), radius=.035, **flat)
    lift = (.62, .02) if shut else (.36, .52)
    for part in range(4):
        a, b = part / 4, (part + 1) / 4
        lab.tube("Barrier", "white" if part % 2 else "red", [(post[0] + lift[0] * t, post[1] - .1, .6 + lift[1] * t) for t in (a, b)], radius=.045, sides=6, bend=0)
    lab.turned("Hinge", "ink", [(.09, 0), (.08, .09), (0, .1)], (post[0], post[1] - .07, .6), sides=10, bend=0, front=True)
    lab.turned("Light", "red" if shut else "em", [(.1, -.04), (.16, 0), (.15, .07), (0, .09)], (x, -.8, 1.66), sides=16, bend=0, front=True)

for x in (-1.62, 1.76):
    for y in (-.55, .5):
        lab.tube("Pillar", "steel", [(x, y, 0), (x, y, 1.55)], radius=.06, sides=8, bend=0)
lab.soft_box("Roof", "K", (3.8, 1.7, .32), (.07, 0, 1.5), radius=(.12, .12, .1), steps=2, inner=(-1, 0, 1))
lab.soft_box("Roof top", "K2", (3.4, 1.3, .1), (.07, 0, 1.8), radius=(.1, .1, .05), steps=2, inner=(-1, 1))

lab.export("toll", small=("Corner", "Barrier", "Light", "Hinge"))
lab.save("toll")
