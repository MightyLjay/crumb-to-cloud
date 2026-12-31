# Design of the front door

## The idea
Front end, back end and scale are one building seen three ways.
- **The shop** is the street side: what every visitor sees.
- **The kitchen** is behind the wall: the wall slides away and shows the machines.
- **The town** is the view from above: streets, more branches, vans, a queue.

The camera is the only navigation. It moves from the street, through the wall, up over the roofs.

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
- Words and buttons: Gabarito (already the voice of the course), self-hosted.
- Code only: JetBrains Mono.

## Motion
One authored moment: the wall slides away when you go from the shop to the kitchen. Everything else is small and slow. With reduced motion the camera cuts instead of flying.

## How the model is made
Blender scripts in `world/` build everything from code, bake the sunlight and soft shadows into one texture, and export one compressed file. The browser adds only what moves.
