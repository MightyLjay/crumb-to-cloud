"""A server: a cook behind a counter, who makes whatever is ordered. Run it with
blender --background --factory-startup --python models/cook.py
"""

import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
import lab

lab.new_scene("compute")

# The counter, with a dark worktop
lab.soft_box("Base", "ink", (1.94, .8, .16), (0, -.27, 0), radius=.03, steps=1, inner=(-1, 1))
lab.soft_box("Counter", "K", (2.1, .94, .76), (0, -.3, .08), radius=.07, steps=2)
lab.soft_box("Worktop", "ink", (2.24, 1.08, .11), (0, -.3, .81), radius=.05, steps=2)

# An oven and a cupboard
front = -.775
lab.soft_box("Oven", "ink", (.82, .1, .52), (.48, front, .17), radius=(.08, .03, .08), steps=2, inner=(-1, 1))
lab.soft_box("Window", "steel", (.5, .04, .2), (.48, front - .045, .25), radius=(.06, .015, .06), steps=2, inner=(-1, 1))
lab.tube("Bar", "steel", [(.2, front, .58), (.2, front - .11, .58), (.76, front - .11, .58), (.76, front, .58)], radius=.03, sides=6)
lab.soft_box("Cupboard", "K2", (.82, .08, .56), (-.48, front, .15), radius=(.08, .03, .08), steps=2, inner=(-1, 1))
lab.ball("Knob", "steel", .05, (-.17, front - .06, .45), rings=5, sides=8)

# The cook: jacket, scarf, head and a puffy hat
x, y = -.42, .42
lab.turned("Jacket", "white", [(0, 0), (.33, 0), (.31, .7), (.29, 1.2), (.17, 1.36), (0, 1.38)], (x, y, 0), cut=.12, bend=3)
lab.turned("Scarf", "em", [(.1, 1.28), (.235, 1.29), (.225, 1.4), (.1, 1.42)], (x, y, 0), cut=.05)
lab.ball("Head", "skinB", .235, (x, y, 1.58), rings=9, sides=16)
lab.hair("Hair", "hair", .246, (x, y + .008, 1.58), down=1.8, lean=1.1)
lab.turned("Hat band", "white", [(.18, 1.69), (.222, 1.7), (.215, 1.94), (.1, 1.96)], (x, y, 0), cut=.02)
lab.turned("Hat", "white", [(.18, 1.9), (.31, 1.93), (.31, 2.15), (.17, 2.27), (0, 2.27)], (x, y, 0), sides=22, cut=.12, bend=3)

# Stirring the soup
pot = (.5, -.2)
lab.turned("Pot", "steel", [(0, .91), (.26, .91), (.28, 1.26), (.245, 1.26), (.235, 1.17), (0, 1.17)], (*pot, 0), sides=18, cut=.03)
lab.turned("Soup", "pink2", [(.245, 1.18), (.2, 1.2), (0, 1.2)], (*pot, 0), sides=18, bend=0)
for side in (-1, 1):
    at = pot[0] + side * .26
    lab.tube("Pot handle", "ink", [(at, pot[1] - .08, 1.12), (at + side * .1, pot[1] - .08, 1.14), (at + side * .1, pot[1] + .08, 1.14), (at, pot[1] + .08, 1.12)], radius=.025, sides=6, bend=2)
lab.tube("Sleeve", "white", [(x + .18, y, 1.2), (x + .42, y - .1, 1.12), (x + .66, y - .36, 1.42)], radius=.085)
lab.ball("Hand", "skinB", .085, (x + .7, y - .4, 1.47), rings=6, sides=10)
lab.tube("Spoon", "wood", [(x + .7, y - .4, 1.62), (pot[0] - .04, pot[1], 1.16)], radius=.028, sides=6)

# A plate that is ready to go
plate = (-.5, -.46)
lab.tube("Sleeve", "white", [(x - .18, y, 1.2), (x - .34, y - .2, 1.04), (x - .22, y - .5, 1.04)], radius=.085)
lab.ball("Hand", "skinB", .085, (x - .2, y - .56, 1.04), rings=6, sides=10)
lab.turned("Plate", "white", [(0, .92), (.16, .92), (.27, .985), (.25, .995), (.15, .95), (0, .95)], (*plate, 0), sides=20, cut=.02)
lab.ball("Food", "em", .12, (*plate, .98), squash=(1, 1, .8), rings=6, sides=12)
lab.ball("Food", "pink2", .055, (plate[0] + .12, plate[1] - .06, .99), rings=5, sides=8)

lab.export("cook", small=("Bar", "Knob", "Window", "Pot handle", "Spoon"))
lab.save("cook")
