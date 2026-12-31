"""The email service: a mailbox. Drop a letter in, and somebody else delivers it. Run it with
blender --background --factory-startup --python models/mailbox.py
"""

import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
import lab

lab.new_scene("compute")
flat = dict(steps=1, inner=(-1, 1))  # small and flat parts need few points

lab.soft_box("Post", "wood", (.22, .22, 1.06), (0, 0, 0), radius=.04, **flat)
lab.soft_box("Shelf", "wood", (.74, 1.05, .1), (0, 0, 1.0), radius=.035, **flat)

# A box with a round roof
lab.soft_box("Box", "K", (1.04, 1.54, .56), (0, 0, 1.09), radius=(.05, .07, .05), steps=2, inner=(-1, 1))
lab.turned("Roof", "K", [(0, 0), (.52, 0), (.52, 1.54), (0, 1.54)], (0, .77, 1.6), sides=28, cut=.07, bend=2, front=True)
lab.turned("Rim", "K2", [(.44, 0), (.5, .01), (.5, .05), (0, .05)], (0, -.75, 1.6), sides=28, cut=.02, front=True)
lab.soft_box("Door", "K2", (1.0, .05, .46), (0, -.775, 1.14), radius=(.05, .02, .05), **flat)
lab.tube("Handle", "steel", [(-.1, -.8, 1.92), (-.1, -.88, 1.92), (.1, -.88, 1.92), (.1, -.8, 1.92)], radius=.026, sides=6, bend=2)

# A letter on its way in
lab.soft_box("Slot", "ink", (.74, .03, .09), (0, -.81, 1.5), radius=.014, **flat)
letter = [lab.soft_box("Letter", "white", (.62, .34, .035), (0, 0, 0), radius=.014, **flat),
          lab.soft_box("Stamp", "red", (.13, .1, .012), (.2, -.08, .031), radius=.004, **flat),
          lab.soft_box("Line", "line", (.26, .025, .01), (-.12, 0, .031), radius=.003, **flat),
          lab.soft_box("Line", "line", (.2, .025, .01), (-.15, -.06, .031), radius=.003, **flat)]
lab.move(letter, (0, -.93, 1.53))

# The flag is up: there is mail to take away
lab.turned("Bolt", "steel", [(0, 0), (.07, 0), (.07, .04), (0, .05)], (0, 0, 0), sides=10, cut=.015)
lab.tube("Flag pole", "red", [(-.565, .1, 1.5), (-.565, .1, 2.3)], radius=.04, sides=6, bend=0)
lab.soft_box("Flag", "red", (.07, .42, .28), (-.565, -.1, 2.04), radius=.03, **flat)

lab.export("mailbox", small=("Handle", "Letter", "Stamp", "Line", "Flag pole", "Slot"))
lab.save("mailbox")
