"""A replica: a bookshelf with a copy of every book, for reading only. Run it with
blender --background --factory-startup --python models/shelf.py
"""

import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
import lab

lab.new_scene("data")
flat = dict(steps=1, inner=(-1, 1))  # small and flat parts need few points

lab.soft_box("Back", "K2", (2.06, .08, 2.4), (0, .36, .06), radius=.03, **flat)
for side in (-1, 1):
    lab.soft_box("Side", "K", (.14, .82, 2.56), (side * 1.04, 0, 0), radius=.05, steps=1, inner=(-1, 0, 1))
for i in range(4):
    lab.soft_box("Board", "K", (2.0, .78, .11), (0, 0, .06 + i * .79), radius=.03, **flat)

colours = ("white", "pink2", "ink", "kraft", "white", "em2", "pink", "ink", "white")
for row in range(3):
    x = -.9
    for i in range(9):
        wide, tall = .14 + (i * 7 + row * 5) % 4 * .035, .42 + (i * 5 + row * 3) % 4 * .06
        if x + wide > .95:
            break
        colour = colours[(i + row * 4) % 9]
        if (i + row * 4) % 10 != 9:
            book = [lab.soft_box("Book", colour, (wide, .5, tall), (0, 0, 0), radius=(.035, .04, .02), **flat)]
            if (i + row) % 3 == 0:  # some have a label on the back
                w, z = wide * .3, tall * .62
                book.append(lab.add("Label", "white" if colour != "white" else "em", [(-w, -.254, z), (w, -.254, z), (w, -.254, z + .09), (-w, -.254, z + .09)], [(0, 1, 2, 3)]))
            lab.move(book, (x + wide / 2, -.08, .17 + row * .79))
        x += wide + .02

lab.export("shelf", small=("Label",))
lab.save("shelf")
