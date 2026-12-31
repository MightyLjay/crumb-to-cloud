"""The cache: a fridge next to the cook. Run it with
blender --background --factory-startup --python models/fridge.py
"""

import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
import lab

lab.new_scene("data")

# Cabinet, standing on four dark feet
lab.soft_box("Cabinet", "K", (1.5, .98, 2.4), (0, .08, .16), radius=.24)
for x in (-.5, .5):
    for y in (-.24, .4):
        lab.soft_box("Foot", "ink", (.2, .2, .24), (x, y, 0), radius=.04, steps=1, inner=(-1, 1))

# Two doors with round corners that curve outwards a little, and a gap between them
lab.soft_box("Small door", "K", (1.46, .24, .74), (0, -.45, 1.79), radius=(.2, .09, .2), bulge=.06)
lab.soft_box("Big door", "K", (1.46, .24, 1.54), (0, -.45, .2), radius=(.2, .09, .2), bulge=.06)

# Handles you could grab
for low, high in ((1.95, 2.3), (1.0, 1.56)):
    lab.tube("Handle", "white", [(-.48, -.56, low), (-.48, -.74, low), (-.48, -.74, high), (-.48, -.56, high)], radius=.055)

# One saved answer, held up by a magnet. Its bottom edge curls towards you.
top, curl = 1.46, .08
lab.sheet("Note", "white", .44, .54, (.22, -.636, top), curl=curl, tilt=-.07)
for down, width in ((.2, .28), (.3, .28), (.4, .16)):
    forward = curl * (down / .54) ** 3 + .008
    lab.sheet("Writing", "steel", width, .04, (.22 - down * .07 - (.28 - width) / 2, -.636 - forward, top - down), tilt=-.07, steps=1)
lab.ball("Magnet", "pink2", .08, (.22, -.65, top - .04), squash=(1, .55, 1))

lab.export("fridge", small=("Handle", "Note", "Writing", "Magnet"))
lab.save("fridge")
