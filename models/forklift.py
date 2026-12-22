"""A worker: a forklift that takes parcels away, one at a time. Run it with
blender --background --factory-startup --python models/forklift.py
"""

import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
import lab

lab.new_scene("compute")
flat = dict(steps=1, inner=(-1, 1))  # small and flat parts need few points

# The forklift looks to the right
lab.soft_box("Body", "K", (1.08, .86, .5), (-.3, 0, .3), radius=.09, steps=2)
lab.soft_box("Weight", "ink", (.42, .9, .66), (-.86, 0, .28), radius=(.14, .12, .14), steps=2, inner=(-1, 1))
lab.soft_box("Step", "ink", (.5, .94, .08), (-.24, 0, .24), radius=.03, **flat)
for x in (-.72, .12):
    for side in (-1, 1):
        parts = [lab.turned("Tyre", "ink", [(0, 0), (.24, 0), (.26, .03), (.26, .15), (.23, .18), (.15, .18), (.14, .14)], (0, 0, 0), sides=16, bend=0, front=True),
                 lab.turned("Hub", "steel", [(.14, .15), (.1, .17), (0, .18)], (0, 0, 0), sides=10, bend=0, front=True)]
        lab.move(parts, (x, side * .32, .26), 0 if side < 0 else 3.14159)

# The driver, with both hands on the wheel
x = -.42
lab.soft_box("Seat", "ink", (.4, .46, .14), (x, 0, .78), radius=.05, **flat)
lab.soft_box("Seat back", "ink", (.12, .46, .5), (x - .22, 0, .82), radius=.05, **flat)
lab.turned("Jacket", "em", [(0, .86), (.21, .86), (.2, 1.15), (.17, 1.4), (.08, 1.5), (0, 1.5)], (x, 0, 0), sides=14, cut=.08)
lab.ball("Head", "skinA", .185, (x, 0, 1.65), rings=7, sides=12)
lab.hair("Hair", "ink", .197, (x, .004, 1.654), down=1.7, lean=.9)
lab.tube("Wheel post", "ink", [(.08, 0, .78), (-.02, 0, 1.12)], radius=.035, sides=6, bend=0)
lab.move([lab.turned("Wheel", "ink", [(.12, 0), (.17, 0), (.17, .04), (.12, .04)], (0, 0, 0), sides=14, bend=0)], (-.03, 0, 1.12))
for side in (-1, 1):
    lab.tube("Arm", "em", [(x + .04, side * .19, 1.34), (x + .18, side * .24, 1.14), (x + .33, side * .14, 1.18)], radius=.055, sides=6, bend=1)
    lab.ball("Hand", "skinA", .06, (-.06, side * .13, 1.19), rings=5, sides=8)

# The cage that keeps the driver safe
for side in (-1, 1):
    lab.tube("Cage", "ink", [(-.8, side * .38, .85), (-.74, side * .38, 2.04), (.12, side * .38, 2.04), (.2, side * .38, .75)], radius=.045, sides=6, bend=2)
lab.soft_box("Cage roof", "ink", (.96, .84, .07), (-.31, 0, 2.03), radius=.03, **flat)

# The mast, the forks and a parcel
for side in (-1, 1):
    lab.soft_box("Mast", "steel", (.12, .1, 2.1), (.38, side * .3, .12), radius=.03, **flat)
    lab.soft_box("Fork", "steel", (.92, .14, .06), (.88, side * .24, .18), radius=.02, **flat)
for z in (.4, 1.2, 2.06):
    lab.soft_box("Mast bar", "steel", (.09, .6, .1), (.38, 0, z), radius=.03, **flat)
lab.soft_box("Parcel", "kraft", (.74, .82, .64), (.88, 0, .24), radius=.05, steps=2, inner=(-1, 1))
lab.soft_box("Tape", "white", (.15, .835, .655), (.88, 0, .232), radius=.045, **flat)

lab.export("forklift", small=("Cage", "Wheel", "Wheel post", "Tape"))
lab.save("forklift")
