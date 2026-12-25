"""Visitors: people looking at your shop on their phones. Run it with
blender --background --factory-startup --python models/people.py
"""

import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
import lab

lab.new_scene("client")



def visitor(at, shirt, skin, hair, turn, size, style):
    """One person. They look towards you, at the phone in their hand."""
    parts = [
        lab.turned("Body", shirt, [(0, 0), (.25, 0), (.235, .4), (.2, .72), (.09, .86), (0, .86)], (0, 0, 0), sides=14, cut=.1),
        lab.ball("Head", skin, .2, (0, 0, 1.0), rings=8, sides=14),
        lab.hair("Hair", hair, .214, (0, .006, 1.004), down=2.05 if style == "long" else 1.7, lean=.95, rings=6 if style == "long" else 5),
        lab.tube("Arm", shirt, [(.17, .02, .66), (.22, -.14, .48), (.08, -.26, .56)], radius=.055, sides=6, bend=2),
        lab.ball("Hand", skin, .058, (.07, -.28, .57), rings=5, sides=8),
        lab.soft_box("Phone", "ink", (.15, .035, .24), (.05, -.32, .53), radius=.016, steps=1, inner=(-1, 1)),
    ]
    if style == "bun":
        parts.append(lab.ball("Hair", hair, .085, (0, .1, 1.21), rings=5, sides=10))
    lab.move(parts, (*at, 0), turn, size)


visitor((0, 0), "sun", "skinA", "dark", 0, 1.02, "short")
visitor((.74, -.1), "pink2", "skinB", "hair", .25, 1.0, "long")
visitor((-.74, -.16), "white", "skinC", "hair", -.3, .98, "short")
visitor((.36, .66), "em", "skinB", "dark", .1, 1.04, "short")
visitor((-.4, .6), "violet", "skinA", "dark", -.15, 1.0, "bun")
visitor((.34, -.76), "blue", "skinC", "wood", .2, .97, "bun")
visitor((-.36, -.84), "em2", "skinB", "hair", -.1, 1.0, "long")

lab.export("people", small=("Phone",))
lab.save("people")
