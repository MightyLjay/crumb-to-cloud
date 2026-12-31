# Design

## The idea
Front end, back end and scale are one building seen three ways.
- **The shop** is the street side: what every visitor sees.
- **The kitchen** is behind the wall: it sinks into the pavement and shows the machines.
- **The town** is the view from above: streets, more branches, vans, a queue.
- **The recipe book** lies on a table in the park. It tells the whole story in thirteen chapters, one paper scene each.

The camera is the only navigation. It moves from the street, through the wall, up over the roofs.

## The order rail
The menu is the kitchen's order rail: a steel bar with four tags. The one sentence and the one button are an order ticket that hangs under the tag you picked, and swings when it changes. On a phone the rail sits low, near the thumb.

Bread you have not won yet is still pale dough on its shelf.

## Progress is part of the model, never a bar
- Breads you win appear in the shop window (8).
- Lamps in the kitchen light up for finished rooms (15).
- Windows in the town light up for finished lessons (12).

## Scene and light
A small table model in clear morning sun, looked at on a phone on the bus or on a laptop at a desk. So: light, high contrast, saturated paint. Not cream, not brown, not lamplight.

## Colours (paint names used in Blender and in CSS)
| Name | Hex | Where |
|---|---|---|
| sky | #8fd3ff | background, top |
| haze | #dff3ff | background, horizon |
| pool | #0e7c86 | the shop's tiles and doors |
| guava | #ff5d73 | awning, main button |
| mango | #ffb81c | signs, lamps that are on |
| leaf | #3fae5a | trees, the ground |
| crust | #d98a3d | bread only |
| ink | #12303a | words |
| milk | #ffffff | walls, sentence card |

## Type
- Titles and buttons: Gabarito (already the voice of the course).
- Longer text: Atkinson Hyperlegible Next, made for people who find reading hard.
- Code only: JetBrains Mono.

All three come from this site itself (`public/look/`).

## One look for all places
`src/look/common.css` holds what they share; `shop.css`, `kitchen.css` and `town.css` fit it to each place.
- One ink (#12303a), one main button (guava with dark words), corners of 14 pixels, soft shadows, no hard black lines.
- The teal sign top left always leads back: to the place you left, or to the chapter you came from.
- Day is the start for everybody. The switch for night counts in every place.
- The pictures inside the lessons keep their own colours, because lessons talk about them.

## Motion
One authored moment: the wall sinks into the pavement when you go from the shop to the kitchen. Everything else is small and slow. Pages of the book turn, and its scene unfolds. With reduced motion the camera cuts instead of flying, and pages change at once.

## How the model is made
Blender scripts in `world/` build everything from code and work out the sunlight and soft shadows once. Flat pieces keep their light in four pictures (town, shop, kitchen, front wall); round and moving pieces keep it on their points. The browser shows that light with one small material (`src/paint.js`), and adds only what moves and what shines.
